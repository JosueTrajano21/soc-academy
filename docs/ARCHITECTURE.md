# Arquitetura de Software — SOC Academy

**Versão:** 1.2 (Fase 3 — Marco `v0.1.0` Fundação)  
**Referência:** `SOC_Academy_Documento_Mestre_v1.0.pdf`, `docs/DATABASE.md` e `docs/SECURITY.md`

---

## 1. Visão Geral

A SOC Academy adota uma arquitetura de **monólito modular em Next.js 16 (App Router) com TypeScript estrito**, projetada para garantir fronteiras claras entre interface, regras de negócio, validação, acesso a dados e segurança.

## 2. Separação em Camadas

| Camada | Diretórios | Responsabilidade | Estado Atual (Fase 3 / `v0.1.0`) |
| :--- | :--- | :--- | :--- |
| **Interface (UI)** | `src/app/`, `src/components/`, `src/styles/` | Server Components por padrão, Client Components restritos à interatividade real e Design System Dark Mode. | Telas de autenticação (`/login`, `/auth/update-password`) e área privada `(platform)` ativas; Design System oficial na Fase 4. |
| **Aplicação / Domínio** | `src/features/<domínio>/`, `src/services/` | Regras puras e testáveis (auth, roadmaps, DAG anti-ciclo, critérios de conclusão, progresso, avaliações). | `src/features/auth/` implementado; motor de roadmaps na Fase 5. |
| **Validação** | `src/features/<domínio>/schemas.ts`, `src/lib/env.ts` | Validação obrigatória de entrada no servidor e variáveis de ambiente com `Zod`. | `env.ts` (incluindo Supabase) e `features/auth/schemas.ts` implementados e testados. |
| **Dados** | `src/lib/supabase/`, `src/types/database.types.ts` | Acesso tipado ao PostgreSQL via `@supabase/ssr`. | Clientes browser/server/proxy e tipos gerados de `public.profiles` ativos. |
| **Autenticação e Segurança** | `src/proxy.ts`, `src/lib/auth/session.ts`, `src/lib/errors.ts`, `next.config.ts` | Sessão SSR por cookies (`getClaims()` + `getUser()`), trava anti-Open Redirect, tratamento seguro de erros e headers HTTP. | Implementação completa da autenticação privada em 3 camadas (borda, servidor e RLS). |
| **Qualidade, CI e Operação** | `.github/`, `tests/`, `scripts/notify-ntfy.mjs`, `supabase/migrations/` | Pipeline CI, Dependabot, Vitest (unitário + integração RLS), `ntfy` e migrations versionadas. | CI ativo, Ruleset com status checks, 1ª migration aplicada sem alertas de advisors e `ntfy` validado. |

## 3. Princípios Arquiteturais

1. **Regras de negócio fora de componentes visuais:** nenhuma lógica de progressão, cálculo de nota ou desbloqueio de pré-requisitos reside em componentes React.
2. **Fonte única de verdade para Roadmaps:** as visualizações guiada e gráfica (Fase 5) consumirão o mesmo modelo de domínio gerado no servidor a partir das mesmas tabelas.
3. **Defesa em profundidade:** proteção simultânea em borda (`proxy.ts`), servidor (`requireAuthenticatedUser()` + validação de entrada) e banco de dados (RLS em 100% das tabelas expostas).
4. **Tratamento seguro de erros:** falhas internas passam por `src/lib/errors.ts`, impedindo exposição de stack traces ou detalhes de banco ao navegador.
5. **Dependências sob demanda:** bibliotecas complementares (Zod, Vitest, Supabase, shadcn/ui, React Flow, Playwright) são instaladas apenas na fase em que passam a ser efetivamente utilizadas.

## 4. Endpoints Implementados na Fase 1

- `GET /`: página fundacional técnica indicando o estado real da plataforma (sem dados fictícios).
- `GET /api/health`: endpoint de verificação operacional retornando status JSON com `Cache-Control: no-store`.
