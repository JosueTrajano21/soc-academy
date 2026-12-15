# Arquitetura de Software — SOC Academy

**Versão:** 1.3 (Fase 4 — Design System e Interface Oficial `v0.1.1`)  
**Referência:** `SOC_Academy_Documento_Mestre_v1.0.pdf`, `docs/DATABASE.md`, `docs/SECURITY.md` e `docs/ADR/0003-design-system-and-official-ui.md`

---

## 1. Visão Geral

A SOC Academy adota uma arquitetura de **monólito modular em Next.js 16 (App Router) com TypeScript estrito**, projetada para garantir fronteiras claras entre interface, regras de negócio, validação, acesso a dados e segurança.

## 2. Separação em Camadas

| Camada | Diretórios | Responsabilidade | Estado Atual (Fase 4 / `v0.1.1`) |
| :--- | :--- | :--- | :--- |
| **Interface e Design System** | `src/app/`, `src/components/ui/`, `src/components/layout/`, `src/components/shared/`, `src/styles/` | Tokens Dark/Light, primitivos reutilizáveis, App Shell oficial (Sidebar 9 módulos + Top Bar `Ctrl + K` + Perfil/Logout) e composição responsiva do Dashboard oficial. | Design System, App Shell, Dashboard (estados vazios honestos), `/recursos` e `/configuracoes` implementados. |
| **Aplicação / Domínio** | `src/features/<domínio>/`, `src/services/` | Regras puras e testáveis (auth, settings, roadmaps, DAG anti-ciclo, critérios, progresso, avaliações). | `src/features/auth/`, `src/features/dashboard/` e `src/features/settings/` implementados; motor de roadmaps na Fase 5. |
| **Validação** | `src/features/<domínio>/schemas.ts`, `src/lib/env.ts` | Validação obrigatória de entrada no servidor e variáveis de ambiente com `Zod`. | `env.ts`, `features/auth/schemas.ts` e `features/settings/schemas.ts` implementados e testados. |
| **Dados** | `src/lib/supabase/`, `src/types/database.types.ts` | Acesso tipado ao PostgreSQL via `@supabase/ssr`. | Clientes browser/server/proxy e leitura/atualização de `public.profiles` ativos sob RLS. |
| **Autenticação e Segurança** | `src/proxy.ts`, `src/lib/auth/session.ts`, `src/lib/errors.ts`, `next.config.ts` | Sessão SSR por cookies (`getClaims()` + `getUser()`), trava anti-Open Redirect, tratamento seguro de erros e headers HTTP. | Proteção em 3 camadas (borda, servidor e banco) preservada em todas as novas rotas privadas. |
| **Qualidade, CI e Operação** | `.github/`, `tests/`, `scripts/notify-ntfy.mjs`, `supabase/migrations/` | Pipeline CI, Dependabot, Vitest (unitário + UI `jsdom` + integração RLS), `ntfy` e migrations versionadas. | CI ativo, Ruleset obrigatório, testes unitários/UI/integração passando e `ntfy` validado. |

## 3. Princípios Arquiteturais

1. **Regras de negócio fora de componentes visuais:** nenhuma lógica de progressão, cálculo de nota ou desbloqueio de pré-requisitos reside em componentes React.
2. **Fonte única de verdade para Roadmaps:** as visualizações guiada e gráfica (Fase 5) consumirão o mesmo modelo de domínio gerado no servidor a partir das mesmas tabelas.
3. **Defesa em profundidade:** proteção simultânea em borda (`proxy.ts`), servidor (`requireAuthenticatedUser()` + validação de entrada) e banco de dados (RLS em 100% das tabelas expostas).
4. **Tratamento seguro de erros:** falhas internas passam por `src/lib/errors.ts`, impedindo exposição de stack traces ou detalhes de banco ao navegador.
5. **Dependências sob demanda:** bibliotecas complementares (Zod, Vitest, Supabase, shadcn/ui, React Flow, Playwright) são instaladas apenas na fase em que passam a ser efetivamente utilizadas.

## 4. Endpoints Implementados na Fase 1

- `GET /`: página fundacional técnica indicando o estado real da plataforma (sem dados fictícios).
- `GET /api/health`: endpoint de verificação operacional retornando status JSON com `Cache-Control: no-store`.
