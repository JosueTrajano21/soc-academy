# Arquitetura de Software — SOC Academy

**Versão:** 1.5 (Fase 5 — Motor de Roadmaps `v0.2.0` + ADR 0005 de Hospedagem Web)  
**Referência:** `SOC_Academy_Documento_Mestre_v1.0.pdf`, `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/ADR/0003-design-system-and-official-ui.md`, `docs/ADR/0004-roadmap-engine-and-dag.md` e `docs/ADR/0005-public-https-private-access-hosting.md`

---

## 1. Visão Geral

A SOC Academy adota uma arquitetura de **monólito modular em Next.js 16 (App Router) com TypeScript estrito**, projetada para garantir fronteiras claras entre interface, domínio puro, validação, acesso a dados e segurança.

## 2. Separação em Camadas

| Camada | Diretórios | Responsabilidade | Estado Atual (Fase 5 / `v0.2.0`) |
| :--- | :--- | :--- | :--- |
| **Interface e Design System** | `src/app/`, `src/components/ui/`, `src/components/layout/`, `src/components/shared/`, `src/styles/` | Tokens Dark/Light, primitivos reutilizáveis, App Shell oficial (Sidebar 9 módulos + Top Bar `Ctrl + K` + Perfil/Logout) e interfaces responsivas. | Dashboard integrado ao Roadmap Principal, `/roadmap` (Guiada + Gráfica React Flow + CRUD), `/trilhas`, `/recursos` e `/configuracoes`. |
| **Aplicação / Domínio Puro** | `src/features/roadmaps/domain/`, `src/features/dashboard/mappers.ts`, `src/features/auth/`, `src/features/settings/` | Regras puras independentes do React: DAG anti-ciclo, ordenação topológica, máquina de estados dos tópicos, critérios de conclusão, fórmula canônica de progresso e projeção do Dashboard. | Motor de roadmaps completo e testado (`dag.ts`, `progress.ts`, `types.ts`); projeção única para Guiada, Gráfica e Dashboard. |
| **Validação** | `src/features/*/schemas.ts`, `src/lib/env.ts` | Validação obrigatória de entrada no servidor e variáveis de ambiente com `Zod`. | `env.ts`, `auth/schemas.ts`, `settings/schemas.ts` e `roadmaps/schemas.ts` ativos e testados. |
| **Dados e Server Actions** | `src/lib/supabase/`, `src/features/roadmaps/repositories/`, `src/features/roadmaps/actions.ts`, `src/types/database.types.ts` | Repositórios tipados e Server Actions autoritativas com recálculo automático de desbloqueios sob RLS. | 6 tabelas em `public` (`profiles`, `roadmaps`, `modules`, `topics`, `topic_dependencies`, `topic_progress`) tipadas e protegidas. |
| **Autenticação e Segurança** | `src/proxy.ts`, `src/lib/auth/session.ts`, `src/lib/errors.ts`, `next.config.ts` | Sessão SSR por cookies (`getClaims()` + `getUser()`), trava anti-Open Redirect, tratamento seguro de erros e headers HTTP. | Proteção em 3 camadas (borda, servidor e banco) preservada em todas as rotas privadas. |
| **Qualidade, CI e Operação** | `.github/`, `tests/`, `scripts/notify-ntfy.mjs`, `supabase/migrations/` | Pipeline CI, Dependabot, Vitest (unitário + UI `jsdom` + integração RLS), `ntfy` e migrations versionadas. | CI verde, Ruleset obrigatório, 65 testes unitários/UI + 12 testes RLS passando e `ntfy` validado. |

## 3. Princípios Arquiteturais

1. **Regras de negócio fora de componentes visuais:** detecção de ciclos, ordenação topológica, critérios de conclusão e desbloqueio automático residem em `src/features/roadmaps/domain/` e são aplicados autoritativamente no servidor.
2. **Fonte única de verdade para Roadmaps:** `buildRoadmapViewModel()` alimenta simultaneamente a Visualização Guiada, a Visualização Gráfica (`@xyflow/react`), o painel de gerenciamento e os indicadores do Dashboard.
3. **Defesa em profundidade:** proteção simultânea em borda (`proxy.ts`), servidor (`requireAuthenticatedUser()` + validação Zod) e banco de dados (RLS em 100% das tabelas expostas + triggers PostgreSQL anti-ciclo).
4. **Preservação do histórico:** nenhuma ação administrativa exclui registros de aprendizagem; o arquivamento lógico via `archived_at` remove itens do cálculo ativo mantendo o histórico intacto.
5. **Dependências sob demanda:** `@xyflow/react` foi instalada somente na Fase 5 para a visualização gráfica interativa; bibliotecas de fases posteriores permanecem desinstaladas até serem necessárias.

## 4. Rotas Operacionais Ativas

- `/`: Dashboard oficial integrado aos dados reais do Roadmap Principal (preservando estados vazios honestos para módulos de Fases 6–8).
- `/roadmap`: Motor de Roadmaps com abas `Visualização Guiada`, `Visualização Gráfica (DAG)` e `Gerenciar Estrutura`.
- `/trilhas`: Gerenciamento de roadmaps ativos, planejados e arquivados.
- `/recursos` e `/configuracoes`: Diretório técnico verificado e perfil autenticado em `public.profiles`.
- `GET /api/health`: Endpoint de verificação operacional (`Cache-Control: no-store`).

## 5. Arquitetura de Hospedagem e Implantação Web (Decisão Permanente — ADR 0005)

- **Modelo de disponibilização:** aplicação publicada em endereço **HTTPS público** (subdomínio gratuito da hospedagem inicialmente) com **acesso exclusivamente privado** à conta única autorizada, garantindo uso contínuo em desktop, trabalho, faculdade e celular sem depender de `localhost`.
- **Stack de hospedagem de custo zero:** **Vercel Hobby** (execução nativa de Next.js 16, App Router, `src/proxy.ts` e Server Actions) + **Supabase Free** (PostgreSQL 17, Auth e Storage em `sa-east-1`) + **GitHub Actions / integração Git** (deploy automático a partir da `main` protegida). Netlify permanece apenas como alternativa de contingência; VPS não é adotada.
- **Planejamento de implantação:** a implantação definitiva com hardening completo (`Fase 9`), backup, testes de restauração e monitoramento permanece alocada na **Fase 10**, admitindo deploy inicial controlado antes da Fase 10 somente mediante validação do checklist de segurança da ADR 0005 e autorização explícita do responsável. Nenhuma contratação paga é permitida sem aprovação expressa.
