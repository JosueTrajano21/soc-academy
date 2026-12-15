# Estratégia de Testes e Qualidade — SOC Academy

**Referência:** `SOC_Academy_Documento_Mestre_v1.0.pdf` (Seções 11 e 21)

---

## 1. Pirâmide de Testes e Estado Real

| Camada | Ferramenta | Diretório | Estado Atual (Fase 2) | Escopo |
| :--- | :--- | :--- | :--- | :--- |
| **Qualidade Estática** | Prettier, ESLint 9, TypeScript (`strict`) | Raiz / `src/` / `tests/` | **Implementado e no CI** | Formatação, regras Next.js/React/TS e verificação estrita de tipos. |
| **Testes Unitários** | Vitest (`vitest.config.mts`) | `tests/unit/` | **Implementado e no CI** | Validação de ambiente (`Zod`), tratamento seguro de erros, endpoint `/api/health` e guardas de segurança do `notify-ntfy.mjs`. Expandirá para motor de roadmaps, DAG anti-ciclo, critérios de conclusão e correção de avaliações nas Fases 5–8. |
| **Segurança de Dependências** | `npm audit` + Dependabot | CI / `.github/dependabot.yml` | **Implementado e no CI** | Detecção de vulnerabilidades `high`/`critical` em dependências e alertas automáticos. |
| **Testes de Integração e RLS** | Vitest (`vitest.integration.config.mts`) + Supabase | `tests/integration/` | **Implementado (Fase 3)** | Bloqueio de acesso `anon`, proteção RLS em `public.profiles` e bloqueio de cadastro não autorizado no banco. Expandirá nas Fases 5–8. |
| **Testes End-to-End (E2E)** | Playwright | `tests/e2e/` | **Planejado (Fase 9)** | Jornada completa: login, CRUD de roadmap/módulos/tópicos, pré-requisitos, estudo, biblioteca, atividade, avaliação, diário e dashboard. |

## 2. Comandos Disponíveis

| Comando | O que executa |
| :--- | :--- |
| `npm run format:check` | Verifica conformidade de formatação com Prettier. |
| `npm run lint` | Executa ESLint 9 (Next.js Core Web Vitals + TypeScript + Prettier). |
| `npm run typecheck` | Executa `tsc --noEmit` em modo estrito (`strict` + `noUncheckedIndexedAccess`). |
| `npm run test:unit` | Executa toda a suíte unitária em `tests/unit/` com Vitest. |
| `npm run test:integration` | Executa a suíte de integração/RLS contra o Supabase configurado em `.env.local`. |
| `npm run test:watch` | Executa Vitest em modo interativo durante o desenvolvimento. |
| `npm run build` | Compila e valida o bundle de produção Next.js. |
| `npm audit --audit-level=high` | Verifica vulnerabilidades altas ou críticas nas dependências travadas. |

## 3. Cenários Cobertos na Suíte Unitária Atual (Fase 2)

1. **`tests/unit/env.test.ts` (7 testes):**
   - Defaults seguros de `getPublicEnv()`.
   - Normalização e validação HTTP/HTTPS de `NEXT_PUBLIC_APP_URL` e bloqueio de esquemas perigosos (`javascript:`, `ftp:`).
   - Normalização de `NTFY_SERVER`, suporte a `NTFY_TOKEN` opcional, rejeição de tópicos previsíveis/curtos (`< 16` chars) e bloqueio de path traversal/caracteres inválidos.
2. **`tests/unit/errors.test.ts` (3 testes):**
   - Exposição controlada de `AppError` apenas quando `exposeMessage = true`.
   - Ocultação de mensagens internas sensíveis (`exposeMessage = false`).
   - Sanitização absoluta de erros desconhecidos sem vazamento de stack traces.
3. **`tests/unit/health-route.test.ts` (1 teste):**
   - Resposta `HTTP 200`, header `Cache-Control: no-store, max-age=0` e estrutura JSON válida de `GET /api/health`.
4. **`tests/unit/notify-ntfy.test.ts` (4 testes):**
   - Execução `--dry-run` com mascaramento completo do tópico e sanitização ASCII do título.
   - Bloqueio automático contra vazamento do nome do tópico na mensagem.
   - Bloqueio automático contra vazamento de `NTFY_TOKEN` na mensagem.
   - Rejeição de tópico curto (`< 16` chars) e prioridade inválida.
5. **`tests/unit/auth-schemas.test.ts` (6 testes):**
   - Validação Zod de `loginSchema`, `passwordRecoverySchema` e `updatePasswordSchema` (política de senha forte).
   - Validação de `sanitizeNextPath()` contra Open Redirect (`https://`, `//`, `/\`, CRLF).
6. **`tests/unit/settings-schema.test.ts` (3 testes):**
   - Validação Zod de `updateProfileSchema` e geração de iniciais em `getUserInitials()`.
7. **`tests/unit/settings-action.test.ts` (3 testes):**
   - Validação de campos, bloqueio de sessão expirada e atualização restrita ao `user.id` autenticado com revalidação de layout em `updateProfileAction`.
8. **`tests/unit/dashboard-ui.test.tsx` (3 testes — `jsdom` + Testing Library):**
   - Renderização completa do Dashboard oficial, verificação de ausência de dados fictícios (`85%`, `72%`, `62h`, etc.), alternância das dicas editoriais e projeção de estados futuros do `RoadmapPreviewCard`.
9. **`tests/unit/app-shell-ui.test.tsx` (3 testes — `jsdom` + Testing Library):**
   - 9 itens de navegação da Sidebar com `aria-current="page"`, pesquisa rápida via atalho `Ctrl + K` + filtro + `Escape`, switch funcional de Modo Escuro, menu de perfil com logout e popover de notificações sem dados inventados.
10. **`tests/integration/rls-profiles.test.ts` (4 testes — execução local com Supabase):**
   - Bloqueio de `SELECT`, `INSERT` e `UPDATE` anônimos em `public.profiles`.
   - Bloqueio de `auth.signUp()` por e-mail não autorizado via trigger no banco.

## 4. Critérios de Aprovação (Quality Gate)

Nenhum Pull Request deve ser integrado à `main` sem:
- Formatação, lint, verificação de tipos, testes unitários e build aprovados localmente e no CI.
- Zero vulnerabilidades altas ou críticas pendentes em `npm audit`.
- Documentação correspondente atualizada para novas funcionalidades ou regras.
