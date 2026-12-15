# Estratégia de Testes e Qualidade — SOC Academy

**Versão:** 1.2 (Fase 5 — `v0.2.0`)  
**Referência:** `SOC_Academy_Documento_Mestre_v1.0.pdf` (Seções 11 e 21)

---

## 1. Pirâmide de Testes e Estado Real

| Camada | Ferramenta | Diretório | Estado Atual (Fase 5 / `v0.2.0`) | Escopo |
| :--- | :--- | :--- | :--- | :--- |
| **Qualidade Estática** | Prettier, ESLint 9, TypeScript (`strict`) | Raiz / `src/` / `tests/` | **Implementado e no CI** | Formatação, regras Next.js 16 / React 19 / TS e verificação estrita de tipos. |
| **Testes Unitários e UI** | Vitest + Testing Library (`jsdom`) | `tests/unit/` | **65 testes em 14 arquivos (CI)** | Ambiente/Zod, erros, `/api/health`, `ntfy`, auth, settings, App Shell, Dashboard integrado ao Roadmap, motor DAG anti-ciclo, máquina de estados/progresso, Server Actions e visualizações Guiada + Gráfica (React Flow). |
| **Segurança de Dependências** | `npm audit` + Dependabot | CI / `.github/dependabot.yml` | **Implementado e no CI** | Detecção de vulnerabilidades `high`/`critical` em dependências e alertas automáticos. |
| **Testes de Integração e RLS** | Vitest (`vitest.integration.config.mts`) + Supabase | `tests/integration/` | **12 testes em 2 arquivos (live Supabase)** | Bloqueio `anon` em `profiles`, `roadmaps`, `modules`, `topics`, `topic_dependencies`, `topic_progress` e bloqueio de `auth.signUp()` não autorizado no banco. |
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

## 3. Cenários Cobertos na Suíte Atual (`v0.2.0`)

1. **`tests/unit/roadmap-dag.test.ts` (7 testes):** auto-dependência, duplicata, nós arquivados, ciclo direto e multi-saltos, aresta válida entre módulos, ordenação topológica determinística, ancestrais/descendentes e bloqueio de arquivamento com dependentes ativos.
2. **`tests/unit/roadmap-progress.test.ts` (6 testes):** fórmula oficial `(concluídos / ativos) × 100`, estados `locked`, `available`, `in_progress`, `awaiting_assessment` e `completed`, desbloqueio automático com dependências múltiplas, consistência entre Roadmap e Dashboard, liberação manual auditada, exclusão de itens arquivados com preservação de histórico e priorização de próximos passos.
3. **`tests/unit/roadmap-schemas.test.ts` (6 testes):** validação Zod de roadmaps, módulos, tópicos (exigindo ao menos 1 critério obrigatório), dependências (anti auto-dependência), liberação manual (justificativa >= 10 caracteres) e `slugifyText`.
4. **`tests/unit/roadmap-actions.test.ts` (5 testes):** proteção de sessão, conclusão de pré-requisito com desbloqueio automático de dependente e `revalidatePath`, rejeição server-side de ciclo, persistência auditada de liberação manual e arquivamento lógico seguro.
5. **`tests/unit/roadmap-ui.test.tsx` (4 testes — `jsdom`):** Visualização Guiada com filtros, Visualização Gráfica (React Flow) com legenda dos 5 estados e destaque de cadeia, sincronização de seleção entre Guiada/Gráfica/Gerenciar Estrutura, estado vazio de trilha planejada e `/trilhas`.
6. **`tests/unit/dashboard-ui.test.tsx` (4 testes — `jsdom`):** estado vazio sem dados fictícios, integração real do Roadmap Principal (`KpiMetricsRow`, `RoadmapPreviewCard`, `OverallProgressCard`, `NextStepsCard`) mantendo Cursos/Conquistas/Tempo de Estudo vazios, alternância de dicas editoriais.
7. **`tests/unit/app-shell-ui.test.tsx` (3 testes — `jsdom`):** 9 itens de navegação, atalho `Ctrl + K`, tema escuro/claro, menu de perfil com logout e notificações vazias.
8. **`tests/unit/settings-action.test.ts` (3 testes) & `settings-schema.test.ts` (3 testes):** persistência e validação do perfil.
9. **`tests/unit/auth-schemas.test.ts` (6 testes), `env.test.ts` (10 testes), `errors.test.ts` (3 testes), `health-route.test.ts` (1 teste), `notify-ntfy.test.ts` (4 testes):** fundação, segurança, saúde e notificações.
10. **`tests/integration/rls-profiles.test.ts` (4 testes) & `rls-roadmaps.test.ts` (8 testes):** verificação real contra o Supabase de bloqueio anônimo em `profiles`, `roadmaps`, `modules`, `topics`, `topic_dependencies` e `topic_progress`, além da trava de cadastro não autorizado.

## 4. Critérios de Aprovação (Quality Gate)

Nenhum Pull Request deve ser integrado à `main` sem:
- Formatação, lint, verificação de tipos, testes unitários e build aprovados localmente e no CI.
- Zero vulnerabilidades altas ou críticas pendentes em `npm audit`.
- Documentação correspondente atualizada para novas funcionalidades ou regras.
