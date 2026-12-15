create table public.topic_contents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  topic_id uuid not null references public.topics(id) on delete restrict,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  version integer not null default 1 check (version >= 1),
  summary text not null default '',
  body_markdown text not null default '',
  learning_objectives jsonb not null default '[]'::jsonb check (jsonb_typeof(learning_objectives) = 'array'),
  key_takeaways jsonb not null default '[]'::jsonb check (jsonb_typeof(key_takeaways) = 'array'),
  estimated_read_minutes integer check (estimated_read_minutes is null or (estimated_read_minutes > 0 and estimated_read_minutes <= 600)),
  editorial_notes text not null default '',
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint topic_contents_published_requires_timestamp check (status <> 'published' or published_at is not null),
  constraint topic_contents_published_requires_body check (status <> 'published' or char_length(trim(body_markdown)) >= 100),
  constraint topic_contents_archived_requires_timestamp check (status <> 'archived' or archived_at is not null),
  constraint topic_contents_active_not_archived check (status = 'archived' or archived_at is null)
);

create index topic_contents_user_id_idx on public.topic_contents (user_id);
create index topic_contents_topic_id_idx on public.topic_contents (topic_id);
create index topic_contents_status_idx on public.topic_contents (user_id, status) where archived_at is null;
create unique index topic_contents_one_active_per_topic_idx
  on public.topic_contents (user_id, topic_id)
  where archived_at is null;

create trigger set_topic_contents_updated_at
  before update on public.topic_contents
  for each row
  execute function public.set_updated_at();

create function public.validate_topic_content_owner()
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
    raise exception 'Topico informado nao encontrado.' using errcode = '23503';
  end if;

  if v_topic_user_id <> new.user_id then
    raise exception 'Conteudo deve pertencer ao mesmo proprietario do topico.' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger validate_topic_content_owner_trigger
  before insert or update on public.topic_contents
  for each row
  execute function public.validate_topic_content_owner();

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  title text not null check (char_length(trim(title)) >= 3 and char_length(trim(title)) <= 200),
  description text not null default '',
  url text not null check (url ~ '^https?://' and char_length(url) <= 2048),
  institution text not null default '' check (char_length(institution) <= 140),
  source_label text not null default '' check (char_length(source_label) <= 100),
  category text not null check (
    category in (
      'official_docs',
      'security_tools',
      'technical_guides',
      'frameworks',
      'courses_platforms',
      'reference_articles',
      'labs_practice'
    )
  ),
  material_type text not null check (
    material_type in (
      'documentation',
      'guide',
      'framework',
      'tool',
      'course',
      'article',
      'lab',
      'video',
      'book',
      'repository'
    )
  ),
  level text not null default 'beginner' check (level in ('beginner', 'intermediate', 'advanced')),
  language text not null default 'en' check (language in ('pt-BR', 'en', 'es')),
  is_official boolean not null default true,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index resources_user_id_idx on public.resources (user_id);
create index resources_category_idx on public.resources (user_id, category) where archived_at is null;
create unique index resources_user_active_url_idx
  on public.resources (user_id, url)
  where archived_at is null;

create trigger set_resources_updated_at
  before update on public.resources
  for each row
  execute function public.set_updated_at();

create table public.topic_resources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  topic_id uuid not null references public.topics(id) on delete restrict,
  resource_id uuid not null references public.resources(id) on delete restrict,
  relation_role text not null default 'complementary' check (
    relation_role in ('primary_reference', 'official_doc', 'complementary', 'practice_lab')
  ),
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  constraint topic_resources_unique_pair unique (topic_id, resource_id)
);

create index topic_resources_user_id_idx on public.topic_resources (user_id);
create index topic_resources_topic_id_idx on public.topic_resources (topic_id, sort_order);
create index topic_resources_resource_id_idx on public.topic_resources (resource_id);

create function public.validate_topic_resource_owner()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_topic_user_id uuid;
  v_resource_user_id uuid;
begin
  select t.user_id into v_topic_user_id from public.topics t where t.id = new.topic_id;
  select r.user_id into v_resource_user_id from public.resources r where r.id = new.resource_id;

  if v_topic_user_id is null or v_resource_user_id is null then
    raise exception 'Topico ou recurso informado nao encontrado.' using errcode = '23503';
  end if;

  if v_topic_user_id <> new.user_id or v_resource_user_id <> new.user_id then
    raise exception 'Associacao deve vincular topico e recurso do mesmo proprietario.' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger validate_topic_resource_owner_trigger
  before insert or update on public.topic_resources
  for each row
  execute function public.validate_topic_resource_owner();

alter table public.topic_contents enable row level security;
alter table public.resources enable row level security;
alter table public.topic_resources enable row level security;

create policy "topic_contents_select_own"
  on public.topic_contents for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "topic_contents_insert_own"
  on public.topic_contents for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "topic_contents_update_own"
  on public.topic_contents for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "resources_select_own"
  on public.resources for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "resources_insert_own"
  on public.resources for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "resources_update_own"
  on public.resources for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "topic_resources_select_own"
  on public.topic_resources for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "topic_resources_insert_own"
  on public.topic_resources for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "topic_resources_update_own"
  on public.topic_resources for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "topic_resources_delete_own"
  on public.topic_resources for delete to authenticated
  using ((select auth.uid()) = user_id);
