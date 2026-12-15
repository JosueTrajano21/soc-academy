create table public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  roadmap_id uuid not null references public.roadmaps(id) on delete restrict,
  module_id uuid not null references public.modules(id) on delete restrict,
  code text not null check (char_length(trim(code)) >= 2 and char_length(trim(code)) <= 16),
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 140),
  title text not null check (char_length(trim(title)) >= 3 and char_length(trim(title)) <= 220),
  description text not null default '',
  objective text not null default '',
  difficulty text not null default 'beginner' check (difficulty in ('beginner', 'intermediate', 'advanced')),
  estimated_minutes integer not null default 60 check (estimated_minutes > 0 and estimated_minutes <= 2400),
  require_theory boolean not null default true,
  require_activity boolean not null default false,
  require_assessment boolean not null default false,
  sort_order integer not null default 0 check (sort_order >= 0),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint topics_roadmap_code_unique unique (roadmap_id, code),
  constraint topics_roadmap_slug_unique unique (roadmap_id, slug)
);

create index topics_user_id_idx on public.topics (user_id);
create index topics_roadmap_id_idx on public.topics (roadmap_id);
create index topics_module_id_idx on public.topics (module_id);
create index topics_module_active_order_idx
  on public.topics (module_id, sort_order)
  where archived_at is null;
create index topics_roadmap_active_idx
  on public.topics (roadmap_id, sort_order)
  where archived_at is null;

create trigger set_topics_updated_at
  before update on public.topics
  for each row
  execute function public.set_updated_at();

create function public.validate_topic_module_consistency()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_module_roadmap_id uuid;
  v_module_user_id uuid;
begin
  select m.roadmap_id, m.user_id
    into v_module_roadmap_id, v_module_user_id
  from public.modules m
  where m.id = new.module_id;

  if v_module_roadmap_id is null then
    raise exception 'Modulo informado nao encontrado.' using errcode = '23503';
  end if;

  if v_module_roadmap_id <> new.roadmap_id or v_module_user_id <> new.user_id then
    raise exception 'Topico deve pertencer ao mesmo roadmap e proprietario do modulo.' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger validate_topic_module_trigger
  before insert or update on public.topics
  for each row
  execute function public.validate_topic_module_consistency();

create table public.topic_dependencies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  roadmap_id uuid not null references public.roadmaps(id) on delete restrict,
  topic_id uuid not null references public.topics(id) on delete restrict,
  prerequisite_topic_id uuid not null references public.topics(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint topic_dependencies_no_self_loop check (topic_id <> prerequisite_topic_id),
  constraint topic_dependencies_unique_edge unique (topic_id, prerequisite_topic_id)
);

create index topic_dependencies_user_id_idx on public.topic_dependencies (user_id);
create index topic_dependencies_roadmap_id_idx on public.topic_dependencies (roadmap_id);
create index topic_dependencies_topic_id_idx on public.topic_dependencies (topic_id);
create index topic_dependencies_prereq_id_idx on public.topic_dependencies (prerequisite_topic_id);

create function public.validate_topic_dependency()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_topic_roadmap uuid;
  v_topic_user uuid;
  v_topic_archived timestamptz;
  v_prereq_roadmap uuid;
  v_prereq_user uuid;
  v_prereq_archived timestamptz;
  v_has_cycle boolean := false;
begin
  if new.topic_id = new.prerequisite_topic_id then
    raise exception 'Um topico nao pode depender de si mesmo.' using errcode = '23514';
  end if;

  select t.roadmap_id, t.user_id, t.archived_at
    into v_topic_roadmap, v_topic_user, v_topic_archived
  from public.topics t
  where t.id = new.topic_id;

  select t.roadmap_id, t.user_id, t.archived_at
    into v_prereq_roadmap, v_prereq_user, v_prereq_archived
  from public.topics t
  where t.id = new.prerequisite_topic_id;

  if v_topic_roadmap is null or v_prereq_roadmap is null then
    raise exception 'Topico ou pre-requisito nao encontrado.' using errcode = '23503';
  end if;

  if v_topic_roadmap <> new.roadmap_id
     or v_prereq_roadmap <> new.roadmap_id
     or v_topic_user <> new.user_id
     or v_prereq_user <> new.user_id then
    raise exception 'Dependencias devem ligar topicos do mesmo roadmap e proprietario.' using errcode = '23514';
  end if;

  if v_topic_archived is not null or v_prereq_archived is not null then
    raise exception 'Nao e permitido criar dependencias envolvendo topicos arquivados.' using errcode = '23514';
  end if;

  with recursive chain(node_id) as (
    select d.prerequisite_topic_id
    from public.topic_dependencies d
    where d.topic_id = new.prerequisite_topic_id
      and d.roadmap_id = new.roadmap_id
      and (tg_op = 'INSERT' or d.id <> new.id)
    union
    select d.prerequisite_topic_id
    from public.topic_dependencies d
    join chain c on d.topic_id = c.node_id
    where d.roadmap_id = new.roadmap_id
      and (tg_op = 'INSERT' or d.id <> new.id)
  )
  select exists (
    select 1 from chain where node_id = new.topic_id
  ) into v_has_cycle;

  if v_has_cycle then
    raise exception 'Dependencia circular detectada no grafo de topicos.' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger validate_topic_dependency_trigger
  before insert or update on public.topic_dependencies
  for each row
  execute function public.validate_topic_dependency();

create table public.topic_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  topic_id uuid not null references public.topics(id) on delete restrict,
  status text not null default 'locked' check (status in ('locked', 'available', 'in_progress', 'awaiting_assessment', 'completed')),
  theory_completed boolean not null default false,
  theory_completed_at timestamptz,
  activity_completed boolean not null default false,
  activity_completed_at timestamptz,
  assessment_passed boolean not null default false,
  assessment_passed_at timestamptz,
  manual_unlock boolean not null default false,
  manual_unlock_reason text,
  manual_unlocked_by uuid references public.profiles(id) on delete restrict,
  manual_unlocked_at timestamptz,
  manual_unlock_audit jsonb not null default '[]'::jsonb,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint topic_progress_user_topic_unique unique (user_id, topic_id),
  constraint topic_progress_manual_unlock_audit_check check (
    not manual_unlock
    or (
      manual_unlocked_by is not null
      and manual_unlocked_at is not null
      and char_length(trim(coalesce(manual_unlock_reason, ''))) >= 10
    )
  )
);

create index topic_progress_user_id_idx on public.topic_progress (user_id);
create index topic_progress_topic_id_idx on public.topic_progress (topic_id);
create index topic_progress_user_status_idx on public.topic_progress (user_id, status);
create index topic_progress_manual_unlocked_by_idx
  on public.topic_progress (manual_unlocked_by)
  where manual_unlocked_by is not null;

create trigger set_topic_progress_updated_at
  before update on public.topic_progress
  for each row
  execute function public.set_updated_at();

alter table public.topics enable row level security;
alter table public.topic_dependencies enable row level security;
alter table public.topic_progress enable row level security;

create policy "topics_select_own"
  on public.topics for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "topics_insert_own"
  on public.topics for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "topics_update_own"
  on public.topics for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "topic_dependencies_select_own"
  on public.topic_dependencies for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "topic_dependencies_insert_own"
  on public.topic_dependencies for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "topic_dependencies_delete_own"
  on public.topic_dependencies for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "topic_progress_select_own"
  on public.topic_progress for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "topic_progress_insert_own"
  on public.topic_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "topic_progress_update_own"
  on public.topic_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
