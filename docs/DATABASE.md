# Modelagem e Governança de Banco de Dados — SOC Academy

**Versão:** 1.0 (Fase 3 — Marco `v0.1.0`)  
**Engine:** PostgreSQL 17 (Supabase dedicado `soc-academy`, região `sa-east-1` — São Paulo)

---

## 1. Princípios de Modelagem (DMP Seção 7)

1. **Identificadores `UUID`** em todas as entidades.
2. **Isolamento por Row Level Security (RLS)** obrigatório em 100% das tabelas expostas no schema `public`.
3. **Privilégio mínimo:** a role `anon` tem privilégios explicitamente revogados em tabelas privadas.
4. **Preservação de histórico:** evitar `ON DELETE CASCADE` que apague histórico de aprendizagem; adotar `ON DELETE RESTRICT` e arquivamento lógico (`archived_at`) nas entidades de domínio.
5. **Migrations versionadas:** toda alteração estrutural é registrada em `supabase/migrations/` com timestamp oficial sincronizado com o banco.

---

## 2. Esquemas e Tabelas Implementadas (Fase 3)

### 2.1. Schema `private` (não exposto na Data API)
- Privilégios revogados de `PUBLIC`, `anon` e `authenticated`.
- **`private.authorized_accounts`:**
  - `email text primary key` (normalizado em minúsculas, contendo exclusivamente a conta autorizada do responsável).
  - `created_at timestamptz not null default now()`.
- **`private.handle_new_user()` (trigger `on_auth_user_created` em `auth.users`):**
  - Executa com `SECURITY DEFINER` e `SET search_path = ''`, fora do schema `public`, com `EXECUTE` revogado de `PUBLIC`, `anon` e `authenticated`.
  - Valida o e-mail contra `private.authorized_accounts`; rejeita qualquer cadastro não autorizado com `SQLSTATE 42501` e cria automaticamente o registro correspondente em `public.profiles`.

### 2.2. Schema `public`
- **`public.profiles`:**
  - `id uuid primary key references auth.users(id) on delete restrict`
  - `email text not null unique` (`lower(trim(email))`)
  - `display_name text not null` (`char_length(trim(display_name)) >= 2`)
  - `role_title text not null default 'Analista SOC em Formacao'`
  - `preferences_json jsonb not null default '{}'::jsonb`
  - `created_at timestamptz not null default now()`
  - `updated_at timestamptz not null default now()` (mantido pelo trigger `set_profiles_updated_at` -> `public.set_updated_at()`, `SECURITY INVOKER`).

### 2.3. Privilégios e Políticas RLS em `public.profiles`
- `REVOKE ALL ON TABLE public.profiles FROM public, anon;`
- `GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;` (sem `DELETE`).
- `ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;`
- Políticas ativas (usando `(select auth.uid())` para avaliação única por consulta):
  - `profiles_select_own`: `FOR SELECT TO authenticated USING ((select auth.uid()) = id)`
  - `profiles_insert_own`: `FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = id)`
  - `profiles_update_own`: `FOR UPDATE TO authenticated USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id)`

---

## 3. Histórico de Migrations

| Versão | Arquivo | Descrição | Advisors (`security` / `performance`) |
| :--- | :--- | :--- | :--- |
| `20261215034928` | `supabase/migrations/20261215034928_initial_schema_and_profiles.sql` | Schema `private`, trava de conta única `authorized_accounts`, `public.profiles`, triggers e políticas RLS. | `0` alertas de segurança / `0` alertas de performance |

---

## 4. Entidades Planejadas para Fases Futuras (Ainda Não Criadas)

As demais entidades previstas na Seção 7.1 do Documento Mestre serão adicionadas via migrations dedicadas nas fases correspondentes:
- **Fase 5 (Roadmaps):** `roadmaps`, `modules`, `topics`, `topic_dependencies`, `topic_progress`.
- **Fase 6 (Conteúdo e Biblioteca):** `topic_contents`, `resources`, `topic_resources`.
- **Fase 7 (Atividades e Avaliações):** `activities`, `activity_submissions`, `assessments`, `questions`, `question_options`, `assessment_attempts`, `attempt_answers` + bucket privado no Storage.
- **Fase 8 (Diário):** `study_sessions`.

Tipos TypeScript gerados diretamente do schema real ficam em `src/types/database.types.ts`.
