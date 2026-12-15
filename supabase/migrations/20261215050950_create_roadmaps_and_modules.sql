create table public.roadmaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title text not null check (char_length(trim(title)) >= 3 and char_length(trim(title)) <= 160),
  description text not null default '',
  status text not null default 'active' check (status in ('active', 'planned', 'archived')),
  is_primary boolean not null default false,
  sort_order integer not null default 0 check (sort_order >= 0),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint roadmaps_user_slug_unique unique (user_id, slug),
  constraint roadmaps_primary_not_archived check (not is_primary or archived_at is null)
);

create index roadmaps_user_id_idx on public.roadmaps (user_id);
create index roadmaps_user_active_order_idx
  on public.roadmaps (user_id, sort_order)
  where archived_at is null;
create unique index roadmaps_one_primary_per_user_idx
  on public.roadmaps (user_id)
  where is_primary and archived_at is null;

create trigger set_roadmaps_updated_at
  before update on public.roadmaps
  for each row
  execute function public.set_updated_at();

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  roadmap_id uuid not null references public.roadmaps(id) on delete restrict,
  code text not null check (char_length(trim(code)) >= 2 and char_length(trim(code)) <= 16),
  title text not null check (char_length(trim(title)) >= 3 and char_length(trim(title)) <= 180),
  description text not null default '',
  practical_focus text not null default '',
  sort_order integer not null default 0 check (sort_order >= 0),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint modules_roadmap_code_unique unique (roadmap_id, code)
);

create index modules_user_id_idx on public.modules (user_id);
create index modules_roadmap_id_idx on public.modules (roadmap_id);
create index modules_roadmap_active_order_idx
  on public.modules (roadmap_id, sort_order)
  where archived_at is null;

create trigger set_modules_updated_at
  before update on public.modules
  for each row
  execute function public.set_updated_at();

alter table public.roadmaps enable row level security;
alter table public.modules enable row level security;

create policy "roadmaps_select_own"
  on public.roadmaps for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "roadmaps_insert_own"
  on public.roadmaps for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "roadmaps_update_own"
  on public.roadmaps for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "modules_select_own"
  on public.modules for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "modules_insert_own"
  on public.modules for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "modules_update_own"
  on public.modules for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
