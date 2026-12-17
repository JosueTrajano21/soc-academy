# Estratégia de Testes e Qualidade — SOC Academy

**Versão:** 1.6 (Fase 7 — Avaliações, Laboratórios Práticos e Storage Privado — `v0.7.0`)  
**Referência:** `SOC_Academy_Documento_Mestre_v1.0.pdf` (Seções 11 e 21)

---

## 1. Pirâmide de Testes e Estado Real

| Camada | Ferramenta | Diretório | Estado Atual (`v0.7.0`) | Escopo |
| :--- | :--- | :--- | :--- | :--- |
| **Qualidade Estática** | Prettier, ESLint 9, TypeScript (`strict`) | Raiz / `src/` / `tests/` | **Implementado e no CI** | Formatação, regras Next.js 16 / React 19 / TS e verificação estrita de tipos (0 erros, 0 warnings). |
| **Testes Unitários e UI** | Vitest + Testing Library (`jsdom`) | `tests/unit/` | **121 testes em 28 arquivos (CI)** | Fundação, auth, settings, App Shell, Dashboard integrado, motor DAG + progresso, lições modulares, sanitização XSS/Markdown/imagens, Biblioteca, Busca Global (`Ctrl + K`), motor de correção server-side, validação de evidências/magic bytes/anti-IDOR, rotas `/api/evidences*`, Server Actions da Fase 7 e UI de `/avaliacoes`, provas e laboratórios. |
| **Segurança de Dependências** | `npm audit` + Dependabot | CI / `.github/dependabot.yml` | **Implementado e no CI** | Detecção de vulnerabilidades `high`/`critical` (0 vulnerabilidades) e alertas automáticos. |
| **Testes de Integração, RLS e Storage** | Vitest (`vitest.integration.config.mts`) + Supabase | `tests/integration/` | **32 testes em 4 arquivos (live Supabase)** | Bloqueio `anon` em todas as **18 tabelas públicas** (`profiles`, 5 de roadmaps, 5 de conteúdo/lições/biblioteca e 7 de avaliações/laboratórios), bloqueio de `auth.signUp()` não autorizado e bloqueio anônimo de leitura/upload/listagem no bucket privado `activity-evidences`. |
| **Smoke Test HTTP de Produção** | Vercel HTTPS + Browser | Validação pré/pós-release | **Executado em `v0.7.0`** | Verifica `/api/health` (`200`, `0.7.0`), `/api/evidences*` (`401`), `307 → /login` em rotas privadas (incluindo `/avaliacoes`), cabeçalhos `HSTS` + `CSP` e 0 erros de runtime/console. |
| **Testes End-to-End (E2E)** | Playwright | `tests/e2e/` | **Planejado (Fase 9)** | Jornada completa ponta a ponta no navegador. |

## 2. Comandos Disponíveis

| Comando | O que executa |
| :--- | :--- |
| `npm run format:check` | Verifica conformidade de formatação com Prettier. |
| `npm run lint` | Executa ESLint 9 (Next.js Core Web Vitals + TypeScript + Prettier). |
| `npm run typecheck` | Executa `tsc --noEmit` em modo estrito (`strict` + `noUncheckedIndexedAccess`). |
| `npm run test:unit` | Executa toda a suíte unitária e de UI em `tests/unit/` com Vitest. |
| `npm run test:integration` | Executa a suíte de integração/RLS/Storage contra o Supabase configurado em `.env.local`. |
| `npm run test:watch` | Executa Vitest em modo interativo durante o desenvolvimento. |
| `npm run build` | Compila e valida o bundle de produção Next.js. |
| `npm audit --audit-level=high` | Verifica vulnerabilidades altas ou críticas nas dependências travadas. |

## 3. Cenários Cobertos na Suíte Atual (`v0.7.0`)

1. **Fase 7 — Avaliações, Laboratórios e Storage Privado (5 novos arquivos unitários + 1 de integração):**
   - `tests/unit/assessments-grading.test.ts` (4 testes): isolamento de gabarito (`stripAnswerKeyForActiveAttempt`), correção ponderada server-side com aprovação/reprovação, rejeição de envio incompleto e montagem de feedback comentado pós-envio.
   - `tests/unit/assessments-evidence.test.ts` (3 testes): validação de MIME/extensão/limite 5 MB, assinatura binária (magic bytes) rejeitando executável disfarçado de PNG/PDF e trava anti-IDOR/path-traversal `isOwnedEvidencePath`.
   - `tests/unit/evidences-route.test.ts` (2 testes): bloqueio `HTTP 401` para anônimos em `POST /api/evidences` e `POST /api/evidences/signed-url` e rejeição `403` contra IDOR em download assinado.
   - `tests/unit/assessments-actions.test.ts` (2 testes): jornada integrada completa no servidor (`submitActivity -> review revision_requested -> resubmit -> approve -> awaiting_assessment -> start/submit fail -> bloqueio de reenvio imutável -> nova tentativa aprovada -> completed -> desbloqueio automático de F1.2`) + bloqueio de operações em tópico `locked`.
   - `tests/unit/assessments-ui.test.tsx` (3 testes — `jsdom`): `/avaliacoes` com KPIs e filtros, executor de prova confirmando ausência de gabarito antes do envio e exibição pós-envio, e laboratório prático com histórico e revisão.
   - `tests/integration/rls-assessments-labs.test.ts` (10 testes — live Supabase): bloqueio `anon` nas 7 novas tabelas e bloqueio anônimo no bucket privado `activity-evidences`.
2. **Conteúdo Modular, Lições e Busca Global:** `lessons-domain.test.ts` (4), `study-markdown.test.ts` (5), `study-schemas.test.ts` (3), `study-actions.test.ts` (4), `study-ui.test.tsx` (6), `search-engine.test.ts` (8), `search-route.test.ts` (2), `command-search-ui.test.tsx` (2) e `rls-study-library.test.ts` (10).
3. **Motor de Roadmaps (DAG) e Dashboard:** `roadmap-dag.test.ts` (8), `roadmap-progress.test.ts` (6), `roadmap-schemas.test.ts` (6), `roadmap-actions.test.ts` (5), `roadmap-ui.test.tsx` (5), `dashboard-ui.test.tsx` (5) e `rls-roadmaps.test.ts` (8).
4. **Fundação, Auth, Perfil, Docs e Notificações:** `app-shell-ui.test.tsx` (3), `settings-action.test.ts` (3), `settings-schema.test.ts` (3), `auth-schemas.test.ts` (6), `env.test.ts` (10), `errors.test.ts` (3), `health-route.test.ts` (1), `notify-ntfy.test.ts` (4), `project-guide.test.ts` (5) e `rls-profiles.test.ts` (4).

## 4. Critérios de Aprovação (Quality Gate)

Nenhum Pull Request deve ser integrado à `main` sem:
- Formatação, lint, verificação de tipos, testes unitários e build aprovados localmente e no CI.
- Zero vulnerabilidades altas ou críticas pendentes em `npm audit`.
- Documentação correspondente atualizada para novas funcionalidades ou regras.
