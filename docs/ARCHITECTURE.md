# Arquitetura de Software — SOC Academy

**Versão:** 1.7 (Roadmap v2 Progressivo e Publicação Web — `v0.4.0`)  
**Referência:** `SOC_Academy_Documento_Mestre_v1.0.pdf`, `docs/PROJECT_CONTEXT.md`, `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/DEPLOYMENT.md` e ADRs `0001`–`0007`

---

## 1. Visão Geral

A SOC Academy adota uma arquitetura de **monólito modular em Next.js 16 (App Router) com TypeScript estrito**, projetada para garantir fronteiras claras entre interface, domínio puro, validação, acesso a dados e segurança.

## 2. Separação em Camadas

| Camada | Diretórios | Responsabilidade | Estado Atual (`v0.4.0`) |
| :--- | :--- | :--- | :--- |
| **Interface e Design System** | `src/app/`, `src/components/ui/`, `src/components/layout/`, `src/components/shared/`, `src/styles/` | Tokens Dark/Light, primitivos reutilizáveis, App Shell oficial (Sidebar 9 módulos + Top Bar `Ctrl + K` + Perfil/Logout) e interfaces responsivas. | Dashboard integrado ao Roadmap (7 etapas / 43 tópicos) e conteúdos publicados, `/roadmap` (Espinha Dorsal Guiada progressiva + Mapa em 2 níveis com redução transitiva e Foco React Flow + CRUD), `/estudos/[slug]` (leitura editorial + TOC + editor Markdown), `/cursos`, `/biblioteca`, `/trilhas`, `/recursos` e `/configuracoes`. |
| **Aplicação / Domínio Puro** | `src/features/roadmaps/domain/`, `src/features/study/domain/`, `src/features/dashboard/mappers.ts`, `src/features/auth/`, `src/features/settings/` | Regras puras independentes do React: DAG anti-ciclo, redução transitiva macro (`deriveStageDependencyGraph`), ordenação topológica, máquina de estados dos tópicos, extração segura de TOC, validação de URL/publicação e projeção do Dashboard. | Motor de roadmaps v2 + motor de conteúdo/publicação e sanitização Markdown testados e sem duplicação de estado. |
| **Validação** | `src/features/*/schemas.ts`, `src/lib/env.ts` | Validação obrigatória de entrada no servidor e variáveis de ambiente com `Zod`. | `env.ts`, `auth/schemas.ts`, `settings/schemas.ts`, `roadmaps/schemas.ts` e `study/schemas.ts` ativos e testados. |
| **Dados e Server Actions** | `src/lib/supabase/`, `src/features/*/repositories/`, `src/features/*/actions.ts`, `src/types/database.types.ts` | Repositórios tipados e Server Actions autoritativas sob RLS. | 9 tabelas em `public` (`profiles`, `roadmaps`, `modules`, `topics`, `topic_dependencies`, `topic_progress`, `topic_contents`, `resources`, `topic_resources`) tipadas e protegidas (7 migrations sincronizadas). |
| **Autenticação e Segurança** | `src/proxy.ts`, `src/lib/auth/session.ts`, `src/lib/errors.ts`, `next.config.ts` | Sessão SSR por cookies (`getClaims()` + `getUser()`), trava anti-Open Redirect, tratamento seguro de erros e headers HTTP (`HSTS` + `CSP`). | Proteção em 3 camadas preservada e validada em HTTPS de produção + Markdown seguro sem HTML bruto/XSS. |
| **Qualidade, CI, Docs e Operação** | `.github/`, `tests/`, `scripts/`, `supabase/migrations/`, `docs/` | Pipeline CI, Dependabot, Vitest (unitário + UI `jsdom` + integração RLS), `ntfy`, portal HTML offline (`docs/project-guide/index.html`) e migrations versionadas. | CI verde, Ruleset obrigatório, 88 testes unitários/UI + 18 testes RLS passando, `ntfy` validado e deploy contínuo ativo na Vercel Hobby (`https://soc-academy-three.vercel.app`). |

## 3. Princípios Arquiteturais

1. **Regras de negócio fora de componentes visuais:** detecção de ciclos, ordenação topológica, critérios de conclusão e desbloqueio automático residem em `src/features/roadmaps/domain/` e são aplicados autoritativamente no servidor.
2. **Fonte única de verdade para Roadmaps:** `buildRoadmapViewModel()` alimenta simultaneamente a Visualização Guiada, a Visualização Gráfica (`@xyflow/react`), o painel de gerenciamento e os indicadores do Dashboard.
3. **Defesa em profundidade:** proteção simultânea em borda (`proxy.ts`), servidor (`requireAuthenticatedUser()` + validação Zod) e banco de dados (RLS em 100% das tabelas expostas + triggers PostgreSQL anti-ciclo).
4. **Preservação do histórico:** nenhuma ação administrativa exclui registros de aprendizagem; o arquivamento lógico via `archived_at` remove itens do cálculo ativo mantendo o histórico intacto.
5. **Dependências sob demanda:** `@xyflow/react` foi instalada somente na Fase 5 para a visualização gráfica interativa; bibliotecas de fases posteriores permanecem desinstaladas até serem necessárias.

## 4. Rotas Operacionais Ativas

- `/`: Dashboard oficial integrado aos dados reais do Roadmap Principal (7 etapas / 43 tópicos) e à contagem real de conteúdos publicados (preservando estados vazios honestos para Fases 7–8).
- `/roadmap`: Motor de Roadmaps v2 com abas `Visualização Guiada` (espinha dorsal progressiva), `Mapa e Dependências` (Mapa Macro 2 níveis + Foco React Flow) e `Gerenciar Estrutura`, com acesso direto às páginas de estudo.
- `/estudos/[slug]`: Página editorial de leitura por tópico (índice lateral, objetivos, Markdown seguro, resumo, referências da Biblioteca, conclusão teórica integrada ao Roadmap e editor versionado).
- `/cursos`: Catálogo de conteúdos de estudo diferenciando conteúdos publicados (tópico piloto `SO2.1`) de tópicos em preparação.
- `/biblioteca`: Biblioteca de recursos SOC N1 com 7 categorias, pesquisa, filtros por tipo/nível/tópico/fonte oficial, vínculos N:N e painel de gerenciamento.
- `/trilhas`, `/recursos` e `/configuracoes`: Gestão de trilhas, diretório rápido preservado e perfil autenticado em `public.profiles`.
- `GET /api/health`: Endpoint de verificação operacional (`Cache-Control: no-store`).

## 5. Arquitetura de Hospedagem e Implantação Web (Decisão Permanente — ADR 0005)

- **Modelo de disponibilização:** aplicação publicada em endereço **HTTPS público** (`https://soc-academy-three.vercel.app`) com **acesso exclusivamente privado** à conta única autorizada, garantindo uso contínuo em desktop, trabalho, faculdade e celular sem depender de `localhost`.
- **Stack de hospedagem de custo zero:** **Vercel Hobby** (projeto `soc-academy`, região `gru1`, Node `24.x`, `ssoProtection: preview`) + **Supabase Free** (PostgreSQL 17, Auth e Storage em `sa-east-1`) + **GitHub Actions / integração Git** (deploy contínuo automático a partir da `main` protegida). Netlify permanece apenas como alternativa de contingência; VPS não é adotada.
- **Estado atual de implantação:** primeiro deploy controlado de produção concluído e ativo em `https://soc-academy-three.vercel.app` (`READY`, 0 erros de runtime, cabeçalhos `HSTS`/`CSP` e bloqueio `307 → /login` verificados), preservando backup/recuperação formal e E2E completos nas Fases 9 e 10 (`docs/DEPLOYMENT.md`). Nenhuma contratação paga é permitida sem aprovação expressa.
