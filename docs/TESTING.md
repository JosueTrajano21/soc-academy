# Estratégia de Testes e Qualidade — SOC Academy

**Versão:** 1.4 (Roadmap v2 & Prontidão de Produção — `v0.4.0`)  
**Referência:** `SOC_Academy_Documento_Mestre_v1.0.pdf` (Seções 11 e 21)

---

## 1. Pirâmide de Testes e Estado Real

| Camada | Ferramenta | Diretório | Estado Atual (`v0.4.0`) | Escopo |
| :--- | :--- | :--- | :--- | :--- |
| **Qualidade Estática** | Prettier, ESLint 9, TypeScript (`strict`) | Raiz / `src/` / `tests/` | **Implementado e no CI** | Formatação, regras Next.js 16 / React 19 / TS e verificação estrita de tipos. |
| **Testes Unitários e UI** | Vitest + Testing Library (`jsdom`) | `tests/unit/` | **83 testes em 18 arquivos (CI)** | Fundação, auth, settings, App Shell, Dashboard integrado, motor DAG anti-ciclo + redução transitiva macro, progresso, visualização Guiada progressiva + Mapa/Foco React Flow, Markdown seguro/TOC, ciclo de publicação, Biblioteca, filtros e vínculos N:N. |
| **Segurança de Dependências** | `npm audit` + Dependabot | CI / `.github/dependabot.yml` | **Implementado e no CI** | Detecção de vulnerabilidades `high`/`critical` em dependências e alertas automáticos. |
| **Testes de Integração e RLS** | Vitest (`vitest.integration.config.mts`) + Supabase | `tests/integration/` | **18 testes em 3 arquivos (live Supabase)** | Bloqueio `anon` em todas as 9 tabelas públicas (`profiles`, 5 tabelas de roadmaps e 3 tabelas de conteúdo/biblioteca) e bloqueio de `auth.signUp()` não autorizado. |
| **Smoke Test HTTP de Produção** | `next start` + `fetch` | Validação pré-release | **Executado em `v0.4.0`** | Verifica `/api/health` (`200`), `307 → /login` nas 8 rotas privadas e cabeçalhos `HSTS` + `CSP` sem `unsafe-eval`. |
| **Testes End-to-End (E2E)** | Playwright | `tests/e2e/` | **Planejado (Fase 9)** | Jornada completa ponta a ponta no navegador. |

## 2. Comandos Disponíveis

| Comando | O que executa |
| :--- | :--- |
| `npm run format:check` | Verifica conformidade de formatação com Prettier. |
| `npm run lint` | Executa ESLint 9 (Next.js Core Web Vitals + TypeScript + Prettier). |
| `npm run typecheck` | Executa `tsc --noEmit` em modo estrito (`strict` + `noUncheckedIndexedAccess`). |
| `npm run test:unit` | Executa toda a suíte unitária e de UI em `tests/unit/` com Vitest. |
| `npm run test:integration` | Executa a suíte de integração/RLS contra o Supabase configurado em `.env.local`. |
| `npm run test:watch` | Executa Vitest em modo interativo durante o desenvolvimento. |
| `npm run build` | Compila e valida o bundle de produção Next.js. |
| `npm audit --audit-level=high` | Verifica vulnerabilidades altas ou críticas nas dependências travadas. |

## 3. Cenários Cobertos na Suíte Atual (`v0.3.0`)

1. **`tests/unit/study-markdown.test.ts` (5 testes):** geração de âncoras PT-BR, extração de índice H2/H3 ignorando blocos de código, sanitização anti-XSS de URLs externas/Markdown, regra de publicação (`isContentPublished`) e estimativa fundamentada de leitura.
2. **`tests/unit/study-schemas.test.ts` (3 testes):** validação Zod de rascunho vs. publicação, bloqueio de URLs `javascript:` em recursos e validação de vínculos N:N.
3. **`tests/unit/study-actions.test.ts` (3 testes):** proteção de sessão, criação de rascunho, publicação com incremento de versão, arquivamento lógico sem apagar histórico, cadastro de recurso com vínculo N:N e desvinculação segura.
4. **`tests/unit/study-ui.test.tsx` (4 testes — `jsdom`):** renderização do tópico piloto com TOC, callouts, referências oficiais e sanitização XSS; confirmação de que abrir a página não conclui automaticamente; integração explícita com `toggleTheoryCompletionAction`; estado honesto de preparação para tópicos sem publicação; catálogo `/cursos` e filtros combinados da Biblioteca (`/biblioteca`).
5. **`tests/unit/roadmap-dag.test.ts` (7 testes), `roadmap-progress.test.ts` (6 testes), `roadmap-schemas.test.ts` (6 testes), `roadmap-actions.test.ts` (5 testes) e `roadmap-ui.test.tsx` (4 testes):** motor DAG anti-ciclo, progresso, Server Actions e visualizações Guiada + Gráfica (React Flow).
6. **`tests/unit/dashboard-ui.test.tsx` (5 testes — `jsdom`):** estado vazio sem dados fictícios, integração real do Roadmap Principal e contagem real de conteúdos publicados no KPI `Cursos`, mantendo Conquistas e Tempo de Estudo vazios.
7. **`tests/unit/app-shell-ui.test.tsx` (3 testes), `settings-action.test.ts` (3), `settings-schema.test.ts` (3), `auth-schemas.test.ts` (6), `env.test.ts` (10), `errors.test.ts` (3), `health-route.test.ts` (1) e `notify-ntfy.test.ts` (4):** fundação, segurança, saúde, App Shell e notificações.
8. **`tests/integration/rls-profiles.test.ts` (4), `rls-roadmaps.test.ts` (8) e `rls-study-library.test.ts` (6):** verificação ao vivo contra o Supabase de bloqueio anônimo nas 9 tabelas públicas e trava de cadastro não autorizado.

## 4. Critérios de Aprovação (Quality Gate)

Nenhum Pull Request deve ser integrado à `main` sem:
- Formatação, lint, verificação de tipos, testes unitários e build aprovados localmente e no CI.
- Zero vulnerabilidades altas ou críticas pendentes em `npm audit`.
- Documentação correspondente atualizada para novas funcionalidades ou regras.
