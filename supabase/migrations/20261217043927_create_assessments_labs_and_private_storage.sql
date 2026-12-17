-- SOC Academy — Fase 7: Avaliações, Laboratórios Práticos e Storage Privado
-- Migração estritamente aditiva preservando 100% das tabelas, lições, progresso e RLS existentes.

-- ============================================================================
-- 1. public.activities (Laboratórios e Atividades Práticas)
-- ============================================================================
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  topic_id uuid not null references public.topics(id) on delete restrict,
  slug text not null check (
    slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    and char_length(slug) >= 3
    and char_length(slug) <= 140
  ),
  title text not null check (char_length(trim(title)) >= 3 and char_length(trim(title)) <= 220),
  description text not null default '',
  learning_objectives jsonb not null default '[]'::jsonb check (jsonb_typeof(learning_objectives) = 'array'),
  scenario text not null default '',
  prerequisites_notes jsonb not null default '[]'::jsonb check (jsonb_typeof(prerequisites_notes) = 'array'),
  tools_required jsonb not null default '[]'::jsonb check (jsonb_typeof(tools_required) = 'array'),
  environment_notes text not null default '',
  procedure_steps jsonb not null default '[]'::jsonb check (jsonb_typeof(procedure_steps) = 'array'),
  challenge_prompt text not null default '',
  evaluation_criteria jsonb not null default '[]'::jsonb check (jsonb_typeof(evaluation_criteria) = 'array'),
  submission_instructions text not null default '',
  required_evidences jsonb not null default '[]'::jsonb check (jsonb_typeof(required_evidences) = 'array'),
  estimated_minutes integer check (estimated_minutes is null or (estimated_minutes >= 5 and estimated_minutes <= 600)),
  difficulty text not null default 'beginner' check (difficulty in ('beginner', 'intermediate', 'advanced')),
  is_mandatory boolean not null default true,
  allow_resubmission boolean not null default true,
  sort_order integer not null default 1 check (sort_order >= 1),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activities_published_requires_timestamp check (status <> 'published' or published_at is not null),
  constraint activities_archived_requires_timestamp check (status <> 'archived' or archived_at is not null),
  constraint activities_active_not_archived check (status = 'archived' or archived_at is null)
);

create index activities_user_id_idx on public.activities (user_id);
create index activities_topic_id_idx on public.activities (topic_id);
create unique index activities_unique_active_slug_idx
  on public.activities (user_id, slug)
  where archived_at is null;

create trigger set_activities_updated_at
  before update on public.activities
  for each row
  execute function public.set_updated_at();

create function public.validate_activity_owner()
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
    raise exception 'Tópico informado para a atividade não encontrado.' using errcode = '23503';
  end if;

  if v_topic_user_id <> new.user_id then
    raise exception 'A atividade deve pertencer ao mesmo usuário proprietário do tópico.' using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger validate_activity_owner_trg
  before insert or update of user_id, topic_id on public.activities
  for each row
  execute function public.validate_activity_owner();

revoke all on table public.activities from public, anon;
grant select, insert, update on table public.activities to authenticated;

alter table public.activities enable row level security;

create policy activities_select_own on public.activities
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy activities_insert_own on public.activities
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy activities_update_own on public.activities
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ============================================================================
-- 2. public.activity_submissions (Entregas Práticas e Histórico)
-- ============================================================================
create table public.activity_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  activity_id uuid not null references public.activities(id) on delete restrict,
  topic_id uuid not null references public.topics(id) on delete restrict,
  submission_number integer not null default 1 check (submission_number >= 1),
  response_markdown text not null default '' check (char_length(trim(response_markdown)) >= 20),
  evidence_files jsonb not null default '[]'::jsonb check (jsonb_typeof(evidence_files) = 'array'),
  checklist_confirmations jsonb not null default '[]'::jsonb check (jsonb_typeof(checklist_confirmations) = 'array'),
  status text not null default 'submitted' check (status in ('submitted', 'under_review', 'approved', 'revision_requested')),
  evaluator_feedback text not null default '',
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activity_submissions_unique_number unique (user_id, activity_id, submission_number)
);

create index activity_submissions_user_id_idx on public.activity_submissions (user_id);
create index activity_submissions_activity_id_idx on public.activity_submissions (activity_id);
create index activity_submissions_topic_id_idx on public.activity_submissions (topic_id);

create trigger set_activity_submissions_updated_at
  before update on public.activity_submissions
  for each row
  execute function public.set_updated_at();

create function public.validate_activity_submission_consistency()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_activity_user_id uuid;
  v_activity_topic_id uuid;
begin
  select a.user_id, a.topic_id
    into v_activity_user_id, v_activity_topic_id
  from public.activities a
  where a.id = new.activity_id;

  if v_activity_user_id is null then
    raise exception 'Atividade prática informada não encontrada.' using errcode = '23503';
  end if;

  if v_activity_user_id <> new.user_id then
    raise exception 'A entrega deve pertencer ao mesmo usuário proprietário da atividade.' using errcode = '42501';
  end if;

  if v_activity_topic_id <> new.topic_id then
    raise exception 'O tópico da entrega não corresponde ao tópico da atividade.' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger validate_activity_submission_consistency_trg
  before insert or update of user_id, activity_id, topic_id on public.activity_submissions
  for each row
  execute function public.validate_activity_submission_consistency();

revoke all on table public.activity_submissions from public, anon;
grant select, insert, update on table public.activity_submissions to authenticated;

alter table public.activity_submissions enable row level security;

create policy activity_submissions_select_own on public.activity_submissions
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy activity_submissions_insert_own on public.activity_submissions
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy activity_submissions_update_own on public.activity_submissions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ============================================================================
-- 3. public.assessments (Avaliações Teóricas por Tópico)
-- ============================================================================
create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  topic_id uuid not null references public.topics(id) on delete restrict,
  slug text not null check (
    slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    and char_length(slug) >= 3
    and char_length(slug) <= 140
  ),
  title text not null check (char_length(trim(title)) >= 3 and char_length(trim(title)) <= 220),
  description text not null default '',
  instructions text not null default '',
  passing_score_percent integer not null default 70 check (passing_score_percent >= 50 and passing_score_percent <= 100),
  estimated_minutes integer check (estimated_minutes is null or (estimated_minutes >= 5 and estimated_minutes <= 180)),
  is_mandatory boolean not null default true,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assessments_published_requires_timestamp check (status <> 'published' or published_at is not null),
  constraint assessments_archived_requires_timestamp check (status <> 'archived' or archived_at is not null),
  constraint assessments_active_not_archived check (status = 'archived' or archived_at is null)
);

create index assessments_user_id_idx on public.assessments (user_id);
create index assessments_topic_id_idx on public.assessments (topic_id);
create unique index assessments_unique_active_slug_idx
  on public.assessments (user_id, slug)
  where archived_at is null;

create trigger set_assessments_updated_at
  before update on public.assessments
  for each row
  execute function public.set_updated_at();

create function public.validate_assessment_owner()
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
    raise exception 'Tópico informado para a avaliação não encontrado.' using errcode = '23503';
  end if;

  if v_topic_user_id <> new.user_id then
    raise exception 'A avaliação deve pertencer ao mesmo usuário proprietário do tópico.' using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger validate_assessment_owner_trg
  before insert or update of user_id, topic_id on public.assessments
  for each row
  execute function public.validate_assessment_owner();

revoke all on table public.assessments from public, anon;
grant select, insert, update on table public.assessments to authenticated;

alter table public.assessments enable row level security;

create policy assessments_select_own on public.assessments
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy assessments_insert_own on public.assessments
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy assessments_update_own on public.assessments
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ============================================================================
-- 4. public.questions (Questões Objetivas — Múltipla Escolha e V/F)
-- ============================================================================
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  assessment_id uuid not null references public.assessments(id) on delete restrict,
  question_type text not null check (question_type in ('multiple_choice', 'true_false')),
  prompt text not null check (char_length(trim(prompt)) >= 10),
  explanation text not null default '',
  difficulty text not null default 'beginner' check (difficulty in ('beginner', 'intermediate', 'advanced')),
  points integer not null default 1 check (points >= 1 and points <= 10),
  sort_order integer not null default 1 check (sort_order >= 1),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index questions_user_id_idx on public.questions (user_id);
create index questions_assessment_sort_idx on public.questions (assessment_id, sort_order);

create trigger set_questions_updated_at
  before update on public.questions
  for each row
  execute function public.set_updated_at();

create function public.validate_question_owner()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_assessment_user_id uuid;
begin
  select a.user_id
    into v_assessment_user_id
  from public.assessments a
  where a.id = new.assessment_id;

  if v_assessment_user_id is null then
    raise exception 'Avaliação informada para a questão não encontrada.' using errcode = '23503';
  end if;

  if v_assessment_user_id <> new.user_id then
    raise exception 'A questão deve pertencer ao mesmo usuário proprietário da avaliação.' using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger validate_question_owner_trg
  before insert or update of user_id, assessment_id on public.questions
  for each row
  execute function public.validate_question_owner();

revoke all on table public.questions from public, anon;
grant select, insert, update on table public.questions to authenticated;

alter table public.questions enable row level security;

create policy questions_select_own on public.questions
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy questions_insert_own on public.questions
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy questions_update_own on public.questions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ============================================================================
-- 5. public.question_options (Alternativas e Gabarito Server-Side)
-- ============================================================================
create table public.question_options (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  question_id uuid not null references public.questions(id) on delete restrict,
  label text not null check (char_length(trim(label)) >= 1 and char_length(trim(label)) <= 12),
  option_text text not null check (char_length(trim(option_text)) >= 1),
  is_correct boolean not null default false,
  sort_order integer not null default 1 check (sort_order >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint question_options_unique_label unique (question_id, label)
);

create index question_options_user_id_idx on public.question_options (user_id);
create index question_options_question_sort_idx on public.question_options (question_id, sort_order);

create trigger set_question_options_updated_at
  before update on public.question_options
  for each row
  execute function public.set_updated_at();

create function public.validate_question_option_owner()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_question_user_id uuid;
begin
  select q.user_id
    into v_question_user_id
  from public.questions q
  where q.id = new.question_id;

  if v_question_user_id is null then
    raise exception 'Questão informada para a alternativa não encontrada.' using errcode = '23503';
  end if;

  if v_question_user_id <> new.user_id then
    raise exception 'A alternativa deve pertencer ao mesmo usuário proprietário da questão.' using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger validate_question_option_owner_trg
  before insert or update of user_id, question_id on public.question_options
  for each row
  execute function public.validate_question_option_owner();

revoke all on table public.question_options from public, anon;
grant select, insert, update on table public.question_options to authenticated;

alter table public.question_options enable row level security;

create policy question_options_select_own on public.question_options
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy question_options_insert_own on public.question_options
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy question_options_update_own on public.question_options
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ============================================================================
-- 6. public.assessment_attempts (Histórico Imutável de Tentativas)
-- ============================================================================
create table public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  assessment_id uuid not null references public.assessments(id) on delete restrict,
  topic_id uuid not null references public.topics(id) on delete restrict,
  attempt_number integer not null default 1 check (attempt_number >= 1),
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted')),
  passing_score_percent integer not null default 70 check (passing_score_percent >= 50 and passing_score_percent <= 100),
  total_questions integer not null default 0 check (total_questions >= 0),
  correct_count integer not null default 0 check (correct_count >= 0),
  earned_points integer not null default 0 check (earned_points >= 0),
  max_points integer not null default 0 check (max_points >= 0),
  score_percent integer not null default 0 check (score_percent >= 0 and score_percent <= 100),
  passed boolean not null default false,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  feedback_summary text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assessment_attempts_unique_number unique (user_id, assessment_id, attempt_number),
  constraint assessment_attempts_submitted_requires_timestamp check (status <> 'submitted' or submitted_at is not null)
);

create index assessment_attempts_user_id_idx on public.assessment_attempts (user_id);
create index assessment_attempts_assessment_id_idx on public.assessment_attempts (assessment_id);
create index assessment_attempts_topic_id_idx on public.assessment_attempts (topic_id);
create unique index assessment_attempts_one_in_progress_idx
  on public.assessment_attempts (user_id, assessment_id)
  where status = 'in_progress';

create trigger set_assessment_attempts_updated_at
  before update on public.assessment_attempts
  for each row
  execute function public.set_updated_at();

create function public.validate_assessment_attempt_integrity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_assessment_user_id uuid;
  v_assessment_topic_id uuid;
begin
  if tg_op = 'UPDATE' and old.status = 'submitted' then
    raise exception 'Tentativas de avaliação finalizadas são imutáveis.' using errcode = '23514';
  end if;

  select a.user_id, a.topic_id
    into v_assessment_user_id, v_assessment_topic_id
  from public.assessments a
  where a.id = new.assessment_id;

  if v_assessment_user_id is null then
    raise exception 'Avaliação informada para a tentativa não encontrada.' using errcode = '23503';
  end if;

  if v_assessment_user_id <> new.user_id then
    raise exception 'A tentativa deve pertencer ao mesmo usuário proprietário da avaliação.' using errcode = '42501';
  end if;

  if v_assessment_topic_id <> new.topic_id then
    raise exception 'O tópico da tentativa não corresponde ao tópico da avaliação.' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger validate_assessment_attempt_integrity_trg
  before insert or update on public.assessment_attempts
  for each row
  execute function public.validate_assessment_attempt_integrity();

revoke all on table public.assessment_attempts from public, anon;
grant select, insert, update on table public.assessment_attempts to authenticated;

alter table public.assessment_attempts enable row level security;

create policy assessment_attempts_select_own on public.assessment_attempts
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy assessment_attempts_insert_own on public.assessment_attempts
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy assessment_attempts_update_own on public.assessment_attempts
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ============================================================================
-- 7. public.attempt_answers (Respostas Registradas por Tentativa — Imutáveis Pós-Envio)
-- ============================================================================
create table public.attempt_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  attempt_id uuid not null references public.assessment_attempts(id) on delete restrict,
  question_id uuid not null references public.questions(id) on delete restrict,
  selected_option_id uuid not null references public.question_options(id) on delete restrict,
  is_correct boolean not null default false,
  points_awarded integer not null default 0 check (points_awarded >= 0),
  created_at timestamptz not null default now(),
  constraint attempt_answers_unique_question unique (attempt_id, question_id)
);

create index attempt_answers_user_id_idx on public.attempt_answers (user_id);
create index attempt_answers_attempt_id_idx on public.attempt_answers (attempt_id);
create index attempt_answers_question_id_idx on public.attempt_answers (question_id);
create index attempt_answers_selected_option_id_idx on public.attempt_answers (selected_option_id);

create function public.validate_attempt_answer_integrity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_attempt_user_id uuid;
  v_attempt_assessment_id uuid;
  v_attempt_status text;
  v_question_assessment_id uuid;
  v_option_question_id uuid;
begin
  select att.user_id, att.assessment_id, att.status
    into v_attempt_user_id, v_attempt_assessment_id, v_attempt_status
  from public.assessment_attempts att
  where att.id = new.attempt_id;

  if v_attempt_user_id is null then
    raise exception 'Tentativa informada para a resposta não encontrada.' using errcode = '23503';
  end if;

  if v_attempt_user_id <> new.user_id then
    raise exception 'A resposta deve pertencer ao mesmo usuário da tentativa.' using errcode = '42501';
  end if;

  if v_attempt_status <> 'in_progress' then
    raise exception 'Não é permitido alterar respostas de uma tentativa já finalizada.' using errcode = '23514';
  end if;

  select q.assessment_id
    into v_question_assessment_id
  from public.questions q
  where q.id = new.question_id
    and q.user_id = new.user_id;

  if v_question_assessment_id is null or v_question_assessment_id <> v_attempt_assessment_id then
    raise exception 'A questão informada não pertence à avaliação desta tentativa.' using errcode = '23514';
  end if;

  select o.question_id
    into v_option_question_id
  from public.question_options o
  where o.id = new.selected_option_id
    and o.user_id = new.user_id;

  if v_option_question_id is null or v_option_question_id <> new.question_id then
    raise exception 'A alternativa selecionada não pertence à questão informada.' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger validate_attempt_answer_integrity_trg
  before insert or update on public.attempt_answers
  for each row
  execute function public.validate_attempt_answer_integrity();

revoke all on table public.attempt_answers from public, anon;
grant select, insert, update on table public.attempt_answers to authenticated;

alter table public.attempt_answers enable row level security;

create policy attempt_answers_select_own on public.attempt_answers
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy attempt_answers_insert_own on public.attempt_answers
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy attempt_answers_update_own on public.attempt_answers
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ============================================================================
-- 8. Supabase Private Storage Bucket para Evidências de Laboratórios
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'activity-evidences',
  'activity-evidences',
  false,
  5242880,
  array[
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/pdf',
    'text/plain',
    'text/markdown',
    'application/json'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy activity_evidences_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'activity-evidences'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy activity_evidences_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'activity-evidences'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy activity_evidences_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'activity-evidences'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'activity-evidences'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy activity_evidences_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'activity-evidences'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
