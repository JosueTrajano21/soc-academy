-- SOC Academy — Estrutura Modular de Lições (topic_lessons e lesson_progress)
-- Migração estritamente aditiva preservando 100% de topics, topic_contents, topic_progress e RLS.

create table public.topic_lessons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  topic_id uuid not null references public.topics(id) on delete restrict,
  slug text not null check (
    slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    and char_length(slug) >= 3
    and char_length(slug) <= 140
  ),
  title text not null check (char_length(trim(title)) >= 3 and char_length(trim(title)) <= 220),
  summary text not null default '',
  objective text not null default '',
  body_markdown text not null default '',
  key_takeaways jsonb not null default '[]'::jsonb check (jsonb_typeof(key_takeaways) = 'array'),
  estimated_minutes integer check (estimated_minutes is null or (estimated_minutes > 0 and estimated_minutes <= 240)),
  sort_order integer not null default 1 check (sort_order >= 1),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint topic_lessons_published_requires_timestamp check (status <> 'published' or published_at is not null),
  constraint topic_lessons_published_requires_body check (status <> 'published' or char_length(trim(body_markdown)) >= 100),
  constraint topic_lessons_archived_requires_timestamp check (status <> 'archived' or archived_at is not null),
  constraint topic_lessons_active_not_archived check (status = 'archived' or archived_at is null)
);

create index topic_lessons_user_id_idx on public.topic_lessons (user_id);
create index topic_lessons_topic_sort_idx on public.topic_lessons (topic_id, sort_order) where archived_at is null;
create unique index topic_lessons_unique_active_slug_idx
  on public.topic_lessons (topic_id, slug)
  where archived_at is null;

create trigger set_topic_lessons_updated_at
  before update on public.topic_lessons
  for each row
  execute function public.set_updated_at();

create function public.validate_topic_lesson_owner()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_topic_user_id uuid;
begin
  select t.user_id
    into v_topic_user_id
  from public.topics t
  where t.id = new.topic_id;

  if v_topic_user_id is null then
    raise exception 'Topico informado para a licao nao encontrado.' using errcode = '23503';
  end if;

  if v_topic_user_id <> new.user_id then
    raise exception 'Licao deve pertencer ao mesmo proprietario do topico.' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger validate_topic_lesson_owner_trigger
  before insert or update on public.topic_lessons
  for each row
  execute function public.validate_topic_lesson_owner();

create table public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  topic_id uuid not null references public.topics(id) on delete restrict,
  lesson_id uuid not null references public.topic_lessons(id) on delete restrict,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lesson_progress_unique_user_lesson unique (user_id, lesson_id),
  constraint lesson_progress_completed_ts_chk check (
    (completed = false and completed_at is null)
    or (completed = true and completed_at is not null)
  )
);

create index lesson_progress_user_id_idx on public.lesson_progress (user_id);
create index lesson_progress_topic_id_idx on public.lesson_progress (topic_id);
create index lesson_progress_lesson_id_idx on public.lesson_progress (lesson_id);

create trigger set_lesson_progress_updated_at
  before update on public.lesson_progress
  for each row
  execute function public.set_updated_at();

create function public.validate_lesson_progress_consistency()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_lesson_user_id uuid;
  v_lesson_topic_id uuid;
begin
  select l.user_id, l.topic_id
    into v_lesson_user_id, v_lesson_topic_id
  from public.topic_lessons l
  where l.id = new.lesson_id;

  if v_lesson_user_id is null then
    raise exception 'Licao informada no progresso nao encontrada.' using errcode = '23503';
  end if;

  if v_lesson_user_id <> new.user_id or v_lesson_topic_id <> new.topic_id then
    raise exception 'Progresso de licao deve corresponder ao mesmo proprietario e topico da licao.' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger validate_lesson_progress_consistency_trigger
  before insert or update on public.lesson_progress
  for each row
  execute function public.validate_lesson_progress_consistency();

alter table public.topic_lessons enable row level security;
alter table public.lesson_progress enable row level security;

revoke all on table public.topic_lessons from anon;
revoke all on table public.lesson_progress from anon;

create policy "topic_lessons_select_own"
  on public.topic_lessons for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "topic_lessons_insert_own"
  on public.topic_lessons for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "topic_lessons_update_own"
  on public.topic_lessons for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "lesson_progress_select_own"
  on public.lesson_progress for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "lesson_progress_insert_own"
  on public.lesson_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "lesson_progress_update_own"
  on public.lesson_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
