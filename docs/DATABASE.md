# Modelagem e Governança de Banco de Dados — SOC Academy

**Versão:** 3.3 (Reestruturação Pedagógica Modular — 38 Lições + 51 Recursos Oficiais — `v0.6.0`)  
**Engine:** PostgreSQL 17 (Supabase dedicado `soc-academy`, região `sa-east-1` — São Paulo)

---

## 1. Princípios de Modelagem (DMP Seção 7)

1. **Identificadores `UUID`** em todas as entidades.
2. **Isolamento por Row Level Security (RLS)** obrigatório em 100% das tabelas expostas no schema `public`.
3. **Privilégio mínimo:** nenhuma política RLS é concedida à role `anon`; toda consulta/mutação exige usuário `authenticated` dono do registro (`(select auth.uid()) = user_id`).
4. **Preservação de histórico:** `ON DELETE RESTRICT` nas chaves estrangeiras e arquivamento lógico (`archived_at`) para nunca apagar registros de aprendizagem.
5. **Migrations versionadas:** toda alteração estrutural é aplicada e versionada em `supabase/migrations/` com timestamp sincronizado com o banco remoto.

---

## 2. Esquemas e Tabelas Implementadas

### 2.1. Schema `private` (não exposto na Data API)
- Privilégios revogados de `PUBLIC`, `anon` e `authenticated`.
- **`private.authorized_accounts`:** `email text primary key` (conta única autorizada do responsável).
- **`private.handle_new_user()` (trigger `on_auth_user_created` em `auth.users`):** `SECURITY DEFINER`, `SET search_path = ''`; bloqueia cadastros não autorizados (`SQLSTATE 42501`) e cria o registro em `public.profiles`.

### 2.2. Schema `public` — Identidade (Fase 3)
- **`public.profiles`:** `id uuid primary key references auth.users(id) on delete restrict`, `email`, `display_name`, `role_title`, `preferences_json`, `created_at`, `updated_at`.
  - RLS ativa (`profiles_select_own`, `profiles_insert_own`, `profiles_update_own`), sem `DELETE`.

### 2.3. Schema `public` — Motor de Roadmaps (Fase 5)

| Tabela | Colunas-Chave e Regras | Integridade e Triggers | Políticas RLS (`authenticated`) |
| :--- | :--- | :--- | :--- |
| **`public.roadmaps`** | `id`, `user_id`, `slug`, `title`, `description`, `status` (`active \| planned \| archived`), `is_primary`, `sort_order`, `archived_at` | `unique (user_id, slug)`, `roadmaps_primary_not_archived`, índice único parcial `roadmaps_one_primary_per_user_idx`, `set_updated_at` | `SELECT`, `INSERT`, `UPDATE` (`(select auth.uid()) = user_id`; sem `DELETE`) |
| **`public.modules`** | `id`, `user_id`, `roadmap_id`, `code`, `title`, `description`, `practical_focus`, `sort_order`, `archived_at` | `ON DELETE RESTRICT`, `unique (roadmap_id, code)`, índice parcial ativo `(roadmap_id, sort_order)`, `set_updated_at` | `SELECT`, `INSERT`, `UPDATE` (`(select auth.uid()) = user_id`; sem `DELETE`) |
| **`public.topics`** | `id`, `user_id`, `roadmap_id`, `module_id`, `code`, `slug`, `title`, `description`, `objective`, `difficulty`, `estimated_minutes`, `require_theory`, `require_activity`, `require_assessment`, `sort_order`, `archived_at` | `ON DELETE RESTRICT`, `unique (roadmap_id, code)`, `unique (roadmap_id, slug)`, trigger `validate_topic_module_consistency()`, `set_updated_at` | `SELECT`, `INSERT`, `UPDATE` (`(select auth.uid()) = user_id`; sem `DELETE`) |
| **`public.topic_dependencies`** | `id`, `user_id`, `roadmap_id`, `topic_id`, `prerequisite_topic_id`, `created_at` | `no_self_loop`, `unique (topic_id, prerequisite_topic_id)`, trigger `validate_topic_dependency()` com CTE recursivo anti-ciclo (`SQLSTATE 23514`) | `SELECT`, `INSERT`, `DELETE` (`(select auth.uid()) = user_id`) |
| **`public.topic_progress`** | `id`, `user_id`, `topic_id`, `status` (`locked \| available \| in_progress \| awaiting_assessment \| completed`), `theory_completed`, `activity_completed`, `assessment_passed`, `manual_unlock`, `manual_unlock_reason`, `manual_unlocked_by`, `manual_unlocked_at`, `manual_unlock_audit (jsonb)`, `started_at`, `completed_at` | `ON DELETE RESTRICT`, `unique (user_id, topic_id)`, constraint `topic_progress_manual_unlock_audit_chk` exigindo justificativa >= 10 chars + ator + data, `set_updated_at` | `SELECT`, `INSERT`, `UPDATE` (`(select auth.uid()) = user_id`; sem `DELETE`) |

### 2.4. Schema `public` — Conteúdo Educacional e Biblioteca (Fase 6)

| Tabela | Colunas-Chave e Regras | Integridade e Triggers | Políticas RLS (`authenticated`) |
| :--- | :--- | :--- | :--- |
| **`public.topic_contents`** | `id`, `user_id`, `topic_id`, `status` (`draft \| published \| archived`), `version`, `summary`, `body_markdown`, `learning_objectives (jsonb)`, `key_takeaways (jsonb)`, `estimated_read_minutes`, `editorial_notes`, `published_at`, `archived_at` | `ON DELETE RESTRICT`, índice único parcial `topic_contents_one_active_per_topic_idx` (`archived_at IS NULL`), constraints exigindo `published_at` e `body_markdown >= 100` chars para `published`, trigger `validate_topic_content_owner()`, `set_updated_at` | `SELECT`, `INSERT`, `UPDATE` (`(select auth.uid()) = user_id`; sem `DELETE`) |
| **`public.resources`** | `id`, `user_id`, `title`, `description`, `url` (`^https?://`), `institution`, `source_label`, `category` (7 categorias oficiais), `material_type`, `level`, `language`, `is_official`, `archived_at` | `ON DELETE RESTRICT`, índice único parcial `resources_user_active_url_idx` (`archived_at IS NULL`), validação de esquema HTTP/HTTPS no banco, `set_updated_at` | `SELECT`, `INSERT`, `UPDATE` (`(select auth.uid()) = user_id`; sem `DELETE`) |
| **`public.topic_resources`** | `id`, `user_id`, `topic_id`, `resource_id`, `relation_role` (`primary_reference \| official_doc \| complementary \| practice_lab`), `sort_order`, `created_at` | `ON DELETE RESTRICT`, `unique (topic_id, resource_id)`, trigger `validate_topic_resource_owner()` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` (`(select auth.uid()) = user_id`) |
| **`public.topic_lessons`** | `id`, `user_id`, `topic_id`, `slug`, `title`, `summary`, `objective`, `body_markdown`, `key_takeaways (jsonb)`, `estimated_minutes`, `sort_order`, `status` (`draft \| published \| archived`), `published_at`, `archived_at` | `ON DELETE RESTRICT`, índice único parcial `(topic_id, slug)` ativo (`archived_at IS NULL`), trigger `validate_topic_lesson_owner()`, índices em `user_id` e `(topic_id, sort_order)`, `set_updated_at` | `SELECT`, `INSERT`, `UPDATE` (`(select auth.uid()) = user_id`; sem `DELETE`) |
| **`public.lesson_progress`** | `id`, `user_id`, `topic_id`, `lesson_id`, `completed`, `completed_at`, `created_at`, `updated_at` | `ON DELETE RESTRICT`, `unique (user_id, lesson_id)`, trigger `validate_lesson_progress_consistency()`, índices em `topic_id` e `lesson_id`, `set_updated_at` | `SELECT`, `INSERT`, `UPDATE` (`(select auth.uid()) = user_id`; sem `DELETE`) |

---

## 3. Carga Inicial Oficial (Seed Idempotente)

A migration `20261215051143_seed_official_soc_n1_roadmap.sql` provisionou a base inicial de 9 módulos/39 tópicos, posteriormente consolidada de forma não destrutiva pela migration `20261215133652_reorganize_roadmap_to_7_stages_43_topics.sql` (`ADR 0007`) para o estado atual:
- **Roadmap 1 (`formacao-soc-n1-blue-team-junior`, `active`, `is_primary = true`):** título **Formação em Computação, Infraestrutura e Analista de SOC N1**, com **7 Grandes Etapas (`E01`–`E07`)**, **43 tópicos ativos (`F1.1`–`AP7.5`)**, **81 dependências DAG acíclicas** (validadas pelo trigger CTE), ponto de entrada único `F1.1` (`available`), tópico piloto publicado preservado in-place em `SO2.1` (mesmo UUID, slug `m01-arquitetura-so-processos-memoria-permissoes` e 12 recursos vinculados), 3 módulos legados consolidados (`M05`, `M07`, `M08`) e 1 tópico agrupado (`7.2` → `IR6.5`) arquivados logicamente com `archived_at` sem perda de histórico.
- **Roadmap 2 (`transicao-soc-n2-blue-team-intermediario`, `planned`):** 0 módulos/tópicos.
- **Roadmap 3 (`certificacoes-e-empregabilidade-soc`, `planned`):** 0 módulos/tópicos.

---

## 4. Histórico de Migrations

| Versão | Arquivo | Descrição | Advisors (`security` / `performance`) |
| :--- | :--- | :--- | :--- |
| `20261215034928` | `supabase/migrations/20261215034928_initial_schema_and_profiles.sql` | Schema `private`, trava de conta única `authorized_accounts`, `public.profiles`, triggers e RLS. | `0` alertas em tabelas |
| `20261215050950` | `supabase/migrations/20261215050950_create_roadmaps_and_modules.sql` | Tabelas `public.roadmaps` e `public.modules`, índices parciais, unicidade de roadmap principal e RLS. | `0` alertas de segurança / `0` FKs sem índice |
| `20261215051028` | `supabase/migrations/20261215051028_create_topics_dependencies_and_progress.sql` | Tabelas `public.topics`, `public.topic_dependencies` (trigger CTE anti-ciclo) e `public.topic_progress` (auditoria de liberação manual), índices e RLS. | `0` alertas de segurança / `0` FKs sem índice |
| `20261215051143` | `supabase/migrations/20261215051143_seed_official_soc_n1_roadmap.sql` | Carga oficial dos 3 roadmaps (1 ativo com 9 módulos, 39 tópicos e 73 arestas DAG + 2 planejados). | Validado sem ciclos |
| `20261215060215` | `supabase/migrations/20261215060215_create_topic_contents_and_library_tables.sql` | Tabelas `public.topic_contents`, `public.resources` e `public.topic_resources`, constraints de publicação/URL, triggers de propriedade, índices e RLS. | `0` alertas de segurança / `0` FKs sem índice |
| `20261215060439` | `supabase/migrations/20261215060439_seed_pilot_topic_1_1_and_library_resources.sql` | Publicação idempotente do tópico piloto `1.1` (v1) + 25 recursos oficiais verificados (HTTP 200) nas 7 categorias e 35 vínculos N:N (`12` no piloto `1.1`). | Invariantes e RLS validados |
| `20261215133652` | `supabase/migrations/20261215133652_reorganize_roadmap_to_7_stages_43_topics.sql` | Consolidação não destrutiva para 7 Grandes Etapas (`E01`–`E07`), 43 tópicos ativos (`F1.1`–`AP7.5`) e 81 arestas DAG, preservando UUIDs/slugs, piloto `SO2.1`, progresso, 25 recursos e 35 vínculos (`ADR 0007`). | `0` alertas em tabelas / DAG acíclico validado |
| `20261216003703` | `supabase/migrations/20261216003703_seed_e01_contents_and_resources.sql` | Publicação idempotente dos 4 conteúdos da Etapa E01 (`F1.1`–`F1.4`) preservando integralmente `SO2.1` e progresso + 25 novas referências oficiais verificadas (HTTP 200) e vínculos N:N. | `0` alterações DDL / RLS e invariantes validados |
| `20261216004413` | `supabase/migrations/20261216004413_align_e01_cross_reference_codes.sql` | Alinhamento dos códigos de referência cruzada (`RD3.x` / `IR6.x`) em `F1.2`–`F1.4` e vínculo oficial MDN HTTP ao tópico `RD3.2` (total: 50 recursos / 67 vínculos). | `0` referências defasadas |
| `20261217034556` | `supabase/migrations/20261217034556_create_topic_lessons_and_lesson_progress.sql` | Criação das tabelas aditivas `public.topic_lessons` e `public.lesson_progress` com `ON DELETE RESTRICT`, triggers de propriedade/consistência, índices de FK e RLS estrito. | `0` alertas em tabelas / `0` FKs sem índice |
| `20261217034856` | `supabase/migrations/20261217034856_seed_f11_f12_modular_lessons_and_nist_800_88_r2.sql` | Adição da referência oficial **NIST SP 800-88 Rev. 2 (2025)** na Biblioteca (51 recursos / 68 vínculos), carga de 17 lições modulares (`F1.1`: 10 lições; `F1.2`: 7 lições) e substituição de diagramas ASCII por SVGs/fotos. | `0` diagramas ASCII / RLS validado |
| `20261217035502` | `supabase/migrations/20261217035502_seed_f13_f14_so21_modular_lessons_and_reset_test_progress.sql` | Carga das 21 lições restantes (`F1.3`: 7; `F1.4`: 7; `SO2.1`: 7 preservando log literal `Event ID 4688`), totalizando **38 lições publicadas**, limpeza de ASCII remanescente e reset autorizado do progresso de testes (`F1.1 = available`, `F1.2`–`AP7.5 = locked`). | `38` lições / `0` ASCII / `22` testes RLS verdes |

---

## 5. Entidades Planejadas para Fases Futuras (Ainda Não Criadas)

- **Fase 7 (Atividades e Avaliações):** `activities`, `activity_submissions`, `assessments`, `questions`, `question_options`, `assessment_attempts`, `attempt_answers` + bucket privado no Storage.
- **Fase 8 (Diário):** `study_sessions`.

Tipos TypeScript gerados diretamente do schema real estão versionados em `src/types/database.types.ts`.
