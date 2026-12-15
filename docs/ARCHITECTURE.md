# Arquitetura de Software — SOC Academy

**Versão:** 1.1 (Fase 2 — GitHub e Qualidade)  
**Referência:** `SOC_Academy_Documento_Mestre_v1.0.pdf` e `docs/ADR/0001-stack-and-architecture.md`

---

## 1. Visão Geral

A SOC Academy adota uma arquitetura de **monólito modular em Next.js 16 (App Router) com TypeScript estrito**, projetada para garantir fronteiras claras entre interface, regras de negócio, validação, acesso a dados e segurança.

## 2. Separação em Camadas

| Camada | Diretórios | Responsabilidade | Estado Atual (Fase 2) |
| :--- | :--- | :--- | :--- |
| **Interface (UI)** | `src/app/`, `src/components/`, `src/styles/` | Server Components por padrão, Client Components restritos à interatividade real e Design System Dark Mode. | Base fundacional (`layout.tsx`, `page.tsx`, `tokens.css`, `globals.css`); Design System oficial na Fase 4. |
| **Aplicação / Domínio** | `src/features/<domínio>/domain/`, `src/services/` | Regras puras e testáveis (grafo DAG anti-ciclo, estados de tópico, critérios de conclusão, progresso, correção de avaliações). | Estrutura reservada; implementação a partir da Fase 5. |
| **Validação** | `src/features/<domínio>/schemas/`, `src/lib/env.ts` | Validação obrigatória de entrada no servidor e variáveis de ambiente com `Zod`. | `src/lib/env.ts` migrado para `Zod` e coberto por testes unitários. |
| **Dados** | `src/features/<domínio>/repositories/`, `src/lib/supabase/`, `src/types/` | Acesso tipado ao PostgreSQL e Storage via `@supabase/ssr`. | Estrutura reservada; implementação na Fase 3. |
| **Autenticação e Segurança** | `src/proxy.ts`, `src/lib/auth/`, `src/lib/errors.ts`, `next.config.ts` | Sessão SSR por cookies, validação no servidor, tratamento seguro de erros e cabeçalhos HTTP. | `errors.ts` testado e headers HTTP básicos ativos; auth SSR na Fase 3. |
| **Qualidade, CI e Operação** | `.github/`, `tests/unit/`, `scripts/notify-ntfy.mjs`, `supabase/migrations/` | Pipeline CI (GitHub Actions), Dependabot, Vitest, notificações operacionais via `ntfy` e migrations versionadas. | CI (`ci.yml`), Dependabot, templates GitHub, Vitest (15 testes) e `notify-ntfy.mjs` ativos; migrations na Fase 3. |

## 3. Princípios Arquiteturais

1. **Regras de negócio fora de componentes visuais:** nenhuma lógica de progressão, cálculo de nota ou desbloqueio de pré-requisitos reside em componentes React.
2. **Fonte única de verdade para Roadmaps:** as visualizações guiada e gráfica (Fase 5) consumirão o mesmo modelo de domínio gerado no servidor a partir das mesmas tabelas.
3. **Defesa em profundidade:** proteção simultânea em borda (`proxy.ts`), servidor (`requireAuthenticatedUser()` + validação de entrada) e banco de dados (RLS em 100% das tabelas expostas).
4. **Tratamento seguro de erros:** falhas internas passam por `src/lib/errors.ts`, impedindo exposição de stack traces ou detalhes de banco ao navegador.
5. **Dependências sob demanda:** bibliotecas complementares (Zod, Vitest, Supabase, shadcn/ui, React Flow, Playwright) são instaladas apenas na fase em que passam a ser efetivamente utilizadas.

## 4. Endpoints Implementados na Fase 1

- `GET /`: página fundacional técnica indicando o estado real da plataforma (sem dados fictícios).
- `GET /api/health`: endpoint de verificação operacional retornando status JSON com `Cache-Control: no-store`.
