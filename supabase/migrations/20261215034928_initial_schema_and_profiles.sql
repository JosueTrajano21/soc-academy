-- SOC Academy — Migration inicial: schema privado de autorização e tabela public.profiles
-- Regra: uso privado individual, RLS obrigatório em 100% das tabelas expostas, zero privilégios para anon.

-- 1. Schema privado (não exposto na Data API) para lista de acesso autorizado e trigger de cadastro
create schema if not exists private;

revoke all on schema private from public, anon, authenticated;

create table if not exists private.authorized_accounts (
  email text primary key check (email = lower(trim(email)) and position('@' in email) > 1),
  created_at timestamptz not null default now()
);

revoke all on table private.authorized_accounts from public, anon, authenticated;

insert into private.authorized_accounts (email)
values ('josuedev.trajano@gmail.com')
on conflict (email) do nothing;

-- 2. Função genérica segura (SECURITY INVOKER) para manter updated_at atualizado
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 3. Tabela public.profiles (1:1 com auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  email text not null unique check (email = lower(trim(email)) and position('@' in email) > 1),
  display_name text not null check (char_length(trim(display_name)) >= 2),
  role_title text not null default 'Analista SOC em Formacao',
  preferences_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- 4. Privilégios explícitos e Row Level Security (RLS)
revoke all on table public.profiles from public, anon;
grant select, insert, update on table public.profiles to authenticated;

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 5. Trava de conta única e criação automática do perfil ao cadastrar usuário autorizado
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_email text;
  default_name text;
begin
  normalized_email := lower(trim(coalesce(new.email, '')));

  if not exists (
    select 1
    from private.authorized_accounts
    where email = normalized_email
  ) then
    raise exception 'Acesso restrito: cadastro nao autorizado para este e-mail.'
      using errcode = '42501';
  end if;

  default_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    'Josue Trajano'
  );

  insert into public.profiles (id, email, display_name)
  values (new.id, normalized_email, default_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function private.handle_new_user();
