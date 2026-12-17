# ADR 0008 — Motor de Avaliações, Laboratórios Práticos e Storage Privado de Evidências (Fase 7)

- **Status:** Aceito e implementado (`v0.7.0`)
- **Data:** 2026-12-17
- **Referências normativas:** `SOC_Academy_Documento_Mestre_v1.0.pdf` (Seções 4.5, 4.6, 5.1, 7 e 14), `docs/ADR/0004-roadmap-engine-and-dag.md`, `docs/ADR/0006-educational-content-pilot-and-library.md` e `docs/ADR/0007-roadmap-v2-progressive-curriculum.md`

---

## 1. Contexto e Problema

Até a versão `v0.6.0`, a SOC Academy já contava com o motor DAG do Roadmap (`require_theory`, `require_activity`, `require_assessment` e a máquina de estados `locked -> available -> in_progress -> awaiting_assessment -> completed`), 5 cursos modulares somando 38 lições publicadas e a Biblioteca de 51 referências oficiais. Contudo, a rota `/avaliacoes` permanecia como placeholder e não existia estrutura persistida para:

1. Aplicar avaliações objetivas confiáveis (múltipla escolha e verdadeiro/falso) com nota mínima configurável, histórico imutável e sem vazar o gabarito antes do envio.
2. Conduzir laboratórios práticos seguros em ambiente externo controlado (sem executar máquinas virtuais dentro da plataforma web) com histórico de entregas, evidências privadas protegidas por usuário e fluxo de revisão/aprovação.
3. Conectar automaticamente a aprovação prática e teórica ao motor de conclusão e desbloqueio de dependentes do Roadmap (`syncRoadmapProgressStatuses`).

## 2. Decisões Arquiteturais

### 2.1. Modelagem Relacional Aditiva sob RLS Estrito (7 Novas Tabelas)
Criada a migration `20261217043927_create_assessments_labs_and_private_storage.sql` adicionando 7 entidades no schema `public` (elevando o total para **18 tabelas públicas**, todas com `ENABLE ROW LEVEL SECURITY`, `REVOKE ALL` de `anon`, políticas `TO authenticated` usando `(select auth.uid()) = user_id`, `ON DELETE RESTRICT` e índices explícitos em 100% das chaves estrangeiras):

1. `public.activities`: roteiros práticos vinculados a `topics(id)` (objetivos, cenário, pré-requisitos, ferramentas, procedimento em etapas, desafio, critérios de avaliação, instruções de entrega, evidências exigidas, `is_mandatory`, `allow_resubmission`, ciclo `draft | published | archived`).
2. `public.activity_submissions`: histórico numerado de entregas por atividade (`submission_number`), relato técnico (`response_markdown`), lista estruturada de anexos privados (`evidence_files jsonb`), status (`submitted | approved | revision_requested`) e `evaluator_feedback`.
3. `public.assessments`: avaliações teóricas vinculadas a `topics(id)` com `passing_score_percent` configurável (padrão `70%`), `is_mandatory`, tempo estimado e ciclo `draft | published | archived`.
4. `public.questions`: questões `multiple_choice` ou `true_false`, dificuldade, pontuação (`points > 0`), ordenação (`sort_order`) e explicação pedagógica (`explanation`).
5. `public.question_options`: alternativas identificadas por rótulo (`A`–`E` / `V`/`F`) com coluna `is_correct` nunca enviada ao cliente durante tentativa ativa.
6. `public.assessment_attempts`: tentativas numeradas por avaliação (`attempt_number`, `status = in_progress | submitted`), nota percentual, acertos, aprovação, duração em segundos e resumo de feedback.
7. `public.attempt_answers`: respostas por questão vinculadas à tentativa, com snapshots imutáveis de `is_correct` e `points_awarded` gravados no servidor no momento da submissão.

### 2.2. Correção Exclusiva no Servidor, Isolamento de Gabarito e Imutabilidade
- **Zero vazamento de gabarito:** `stripAnswerKeyForActiveAttempt()` em `src/features/assessments/domain/grading.ts` projeta estritamente `PublicAssessmentQuestion` / `PublicAssessmentOption` (omitindo `is_correct` e `explanation`) enquanto `status = 'in_progress'`. A revisão comentada (`GradedQuestionReview`) só é montada para tentativas já finalizadas (`status = 'submitted'`).
- **Correção autoritativa no servidor:** `submitAssessmentAttemptAction` lê `questions`, `question_options` e `attempt_answers` diretamente do Supabase no servidor, recalcula `earned_points`, `max_points`, `score_percent` e `passed` com `gradeAssessmentSubmission()`, aplica trava otimista `.eq("status", "in_progress")` e nunca confia em pontuações ou flags do cliente.
- **Imutabilidade garantida no PostgreSQL:**
  - Índice único parcial `assessment_attempts_one_in_progress_idx` impede duas tentativas `in_progress` simultâneas na mesma avaliação.
  - Trigger `BEFORE UPDATE` `validate_assessment_attempt_integrity()` bloqueia com `SQLSTATE 23514` qualquer tentativa de alteração após `OLD.status = 'submitted'`.
  - Trigger `BEFORE INSERT OR UPDATE` `validate_attempt_answer_integrity()` impede gravar ou alterar respostas em tentativas já finalizadas e valida pertencimento cruzado entre questão e alternativa.

### 2.3. Bucket Privado de Evidências (`activity-evidences`) e Proteção Anti-IDOR
- Criado o bucket **`activity-evidences`** (`public = false`, limite de **5 MB**, 7 MIME types permitidos: `image/png`, `image/jpeg`, `image/webp`, `application/pdf`, `text/plain`, `text/markdown`, `application/json`).
- Políticas RLS em `storage.objects` (`SELECT`, `INSERT`, `UPDATE`, `DELETE` exclusivamente `TO authenticated`) restringindo operações ao prefixo do próprio proprietário: `(storage.foldername(name))[1] = (select auth.uid())::text`.
- **`POST /api/evidences`:** valida sessão SSR (`getAuthenticatedApiUser()`), verifica existência da atividade publicada e desbloqueio do tópico, confere extensão, MIME type, limite de 5 MB e **assinatura binária (magic bytes)** para PNG, JPEG, WebP e PDF, gera nome seguro `<userId>/<activityId>/<timestamp>-<uuid>.<ext>` e envia ao Storage privado.
- **`POST /api/evidences/signed-url`:** valida sessão e aplica trava anti-IDOR/anti-traversal (`isOwnedEvidencePath(path, userId)`) antes de emitir URL assinada efêmera (120 segundos) com `Cache-Control: no-store`.

### 2.4. Fluxo Auditável de Revisão de Laboratórios em Plataforma Individual
Por tratar-se de plataforma privada de usuário único sem papel administrativo externo separado, adotou-se um fluxo explícito em duas etapas auditáveis:
1. **`submitActivityAction`:** registra entrega numerada (`submission_number`), relato e evidências privadas (`status = 'submitted'`), preservando todas as entregas anteriores.
2. **`reviewActivitySubmissionAction`:** permite ao responsável registrar feedback estruturado com base nos critérios objetivos da atividade, marcando a entrega como **`approved`** (atualizando `topic_progress.activity_completed = true` e sincronizando o DAG) ou **`revision_requested`** (mantendo a entrega no histórico e habilitando nova submissão).

### 2.5. Estratégia Piloto Dupla (`SO2.1` + `F1.1`)
A especificação da Fase 7 priorizou `SO2.1` como piloto editorial, enquanto `SO2.1` encontrava-se em estado `locked` (dependendo de `F1.1` e `F1.3`) após o reset autorizado do progresso de testes na `v0.6.0`. Para atender integralmente ao piloto preferencial **e** permitir validação ponta a ponta imediata sem burlar pré-requisitos nem resetar o progresso real, a migration `20261217044057_seed_pilot_assessments_and_labs_so21_f11.sql` publicou laboratórios práticos completos e avaliações objetivas de 8 questões (`10 pts`, nota mínima `70%`, com explicações detalhadas) para **ambos `SO2.1` e `F1.1`**, ativando `require_activity = true` e `require_assessment = true` nesses dois tópicos. Os demais 41 tópicos mantêm arquitetura pronta e estado honesto `"Em preparação editorial"` até sua produção incremental.

## 3. Consequências e Trade-offs

- **Positivas:** fluxo pedagógico completo (`Estudo -> Laboratório Prático -> Avaliação Teórica -> Desbloqueio DAG`) real e verificável; segurança sólida em banco, servidor e Storage; zero execução insegura de VMs na aplicação web; busca global (`Ctrl + K`) e Dashboard integrados sem dados fictícios.
- **Limitações conscientes:** questões dissertativas com correção por IA permanecem fora do escopo do MVP; conteúdos práticos e provas dos 41 tópicos restantes serão produzidos progressivamente conforme a evolução do currículo.
