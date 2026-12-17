# Arquitetura de Software — SOC Academy

**Versão:** 1.9 (Reestruturação Pedagógica Modular, 38 Lições e Mídia Real — `v0.6.0`)  
**Referência:** `SOC_Academy_Documento_Mestre_v1.0.pdf`, `docs/PROJECT_CONTEXT.md`, `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/DEPLOYMENT.md` e ADRs `0001`–`0007`

---

## 1. Visão Geral

A SOC Academy adota uma arquitetura de **monólito modular em Next.js 16 (App Router) com TypeScript estrito**, projetada para garantir fronteiras claras entre interface, domínio puro, validação, acesso a dados e segurança.

## 2. Separação em Camadas

| Camada | Diretórios | Responsabilidade | Estado Atual (`v0.6.0`) |
| :--- | :--- | :--- | :--- |
| **Interface e Design System** | `src/app/`, `src/components/ui/`, `src/components/layout/`, `src/components/shared/`, `src/styles/`, `public/images/` | Tokens Dark/Light, primitivos reutilizáveis, App Shell oficial (Sidebar 9 módulos + Top Bar com Busca Global `Ctrl + K` + Perfil/Logout), mídia técnica local com créditos (`CREDITS.md`) e interfaces responsivas. | Dashboard integrado ao Roadmap (7 etapas / 43 tópicos) e aos 5 cursos publicados, `/roadmap` (lista vertical ordenada `<ol>` por etapa + Mapa 2 níveis React Flow + CRUD), `/cursos` (lista vertical com filtros reais de estado do estudante), `/estudos/[slug]` (Visão Geral modular com Sumário de Lições), `/estudos/[slug]/[lessonSlug]` (Leitor focado de lição individual com figuras `<figure>` ampliáveis), `/biblioteca` (51 recursos), `/trilhas`, `/recursos` e `/configuracoes`. |
| **Aplicação / Domínio Puro** | `src/features/roadmaps/domain/`, `src/features/study/domain/`, `src/features/search/domain/`, `src/features/dashboard/mappers.ts`, `src/features/auth/`, `src/features/settings/` | Regras puras independentes do React: DAG anti-ciclo, redução transitiva macro (`deriveStageDependencyGraph`), ordenação topológica, máquina de estados dos tópicos, cálculo granular de progresso por lição (`lessons.ts`), sanitização estrita de imagens/links Markdown, motor de busca global (incluindo lições) e projeção do Dashboard. | Motor de roadmaps v2, motor de lições modulares (`lessons.ts`) e motor de busca global (`search-engine.ts`) testados e sem duplicação de estado. |
| **Validação** | `src/features/*/schemas.ts`, `src/lib/env.ts` | Validação obrigatória de entrada no servidor e variáveis de ambiente com `Zod`. | `env.ts`, `auth/schemas.ts`, `settings/schemas.ts`, `roadmaps/schemas.ts`, `study/schemas.ts` (incluindo `toggleLessonCompletionSchema`) e sanitização de busca ativos e testados. |
| **Dados e Server Actions** | `src/lib/supabase/`, `src/features/*/repositories/`, `src/features/*/actions.ts`, `src/types/database.types.ts` | Repositórios tipados, sincronizador DAG compartilhado (`progress-sync.ts`) e Server Actions autoritativas sob RLS. | **11 tabelas em `public`** (`profiles`, `roadmaps`, `modules`, `topics`, `topic_dependencies`, `topic_progress`, `topic_contents`, `topic_lessons`, `lesson_progress`, `resources`, `topic_resources`) tipadas e protegidas (**12 migrations sincronizadas**). |
| **Autenticação e Segurança** | `src/proxy.ts`, `src/lib/auth/session.ts`, `src/lib/errors.ts`, `next.config.ts` | Sessão SSR por cookies (`getClaims()` + `getUser()`), `HTTP 401` em rotas privadas `/api/*`, trava anti-Open Redirect, tratamento seguro de erros e headers HTTP (`HSTS` + `CSP`). | Proteção em 3 camadas preservada e validada em HTTPS de produção + Markdown seguro com imagens estritamente locais/HTTPS (zero HTML bruto/XSS, zero relaxamento de `CSP`). |
| **Qualidade, CI, Docs e Operação** | `.github/`, `tests/`, `scripts/`, `supabase/migrations/`, `docs/` | Pipeline CI, Dependabot, Vitest (unitário + UI `jsdom` + integração RLS), `ntfy`, portal HTML offline (`docs/project-guide/index.html`) e migrations versionadas. | CI verde, Ruleset obrigatório, **106 testes unitários/UI + 22 testes RLS passando**, `ntfy` validado e deploy contínuo ativo na Vercel Hobby (`https://soc-academy-three.vercel.app`). |

## 3. Princípios Arquiteturais

1. **Regras de negócio fora de componentes visuais:** detecção de ciclos, ordenação topológica, critérios de conclusão e desbloqueio automático residem em `src/features/roadmaps/domain/` e são aplicados autoritativamente no servidor.
2. **Fonte única de verdade para Roadmaps:** `buildRoadmapViewModel()` alimenta simultaneamente a Visualização Guiada, a Visualização Gráfica (`@xyflow/react`), o painel de gerenciamento e os indicadores do Dashboard.
3. **Defesa em profundidade:** proteção simultânea em borda (`proxy.ts`), servidor (`requireAuthenticatedUser()` + validação Zod) e banco de dados (RLS em 100% das tabelas expostas + triggers PostgreSQL anti-ciclo).
4. **Preservação do histórico:** nenhuma ação administrativa exclui registros de aprendizagem; o arquivamento lógico via `archived_at` remove itens do cálculo ativo mantendo o histórico intacto.
5. **Dependências sob demanda:** `@xyflow/react` foi instalada somente na Fase 5 para a visualização gráfica interativa; bibliotecas de fases posteriores permanecem desinstaladas até serem necessárias.

## 4. Rotas Operacionais Ativas

- `/`: Dashboard oficial integrado aos dados reais do Roadmap Principal (7 etapas / 43 tópicos) e à contagem real de conteúdos publicados (preservando estados vazios honestos para Fases 7–8).
- `/roadmap`: Motor de Roadmaps v2 com abas `Visualização Guiada` (espinha dorsal progressiva com lista vertical ordenada `<ol>` e progresso granular de lições), `Mapa e Dependências` (Mapa Macro 2 níveis + Foco React Flow) e `Gerenciar Estrutura`.
- `/estudos/[slug]`: Visão Geral do Curso modular (métricas reais, CTA contextual, Sumário vertical ordenado de lições, linha honesta de avaliação Fase 7, painel **Seu Progresso**, Objetivos Esperados, Pré-requisitos/Desbloqueios e Referências da Biblioteca).
- `/estudos/[slug]/[lessonSlug]`: Leitor focado de lição individual com sidebar esquerda (*Todas as lições*), figuras técnicas ampliáveis (fotos CC verificadas + diagramas SVG Dark Mode), comandos/logs copiáveis e conclusão explícita sincronizada com o DAG da Fase 5.
- `/cursos`: Catálogo vertical ordenado por etapa (`E01`–`E07`) com filtros reais de estado do estudante (`Todos`, `Disponíveis`, `Em andamento`, `Concluídos`, `Indisponíveis / Bloqueados`) e filtro opcional de conteúdos publicados (5 cursos / 38 lições).
- `/biblioteca`: Biblioteca de recursos com **51 referências oficiais verificadas (HTTP 200)** em 7 categorias (incluindo NIST SP 800-88 Rev. 2), **68 vínculos N:N**, pesquisa, filtros combinados e painel de gerenciamento.
- `/trilhas`, `/recursos` e `/configuracoes`: Gestão de trilhas, diretório rápido preservado e perfil autenticado em `public.profiles`.
- `GET /api/search`: Endpoint privado autenticado de **Busca Global (`Ctrl + K`)** consultando tópicos, conteúdos publicados, **38 lições modulares** (com link direto `/estudos/[slug]/[lessonSlug]` e snippet contextual), recursos da Biblioteca, etapas/cursos, trilhas e navegação (`401` + `Cache-Control: no-store` para anônimos).
- `GET /api/health`: Endpoint público de verificação operacional (`Cache-Control: no-store`).

## 5. Arquitetura de Hospedagem e Implantação Web (Decisão Permanente — ADR 0005)

- **Modelo de disponibilização:** aplicação publicada em endereço **HTTPS público** (`https://soc-academy-three.vercel.app`) com **acesso exclusivamente privado** à conta única autorizada, garantindo uso contínuo em desktop, trabalho, faculdade e celular sem depender de `localhost`.
- **Stack de hospedagem de custo zero:** **Vercel Hobby** (projeto `soc-academy`, região `gru1`, Node `24.x`, `ssoProtection: preview`) + **Supabase Free** (PostgreSQL 17, Auth e Storage em `sa-east-1`) + **GitHub Actions / integração Git** (deploy contínuo automático a partir da `main` protegida). Netlify permanece apenas como alternativa de contingência; VPS não é adotada.
- **Estado atual de implantação:** primeiro deploy controlado de produção concluído e ativo em `https://soc-academy-three.vercel.app` (`READY`, 0 erros de runtime, cabeçalhos `HSTS`/`CSP` e bloqueio `307 → /login` verificados), preservando backup/recuperação formal e E2E completos nas Fases 9 e 10 (`docs/DEPLOYMENT.md`). Nenhuma contratação paga é permitida sem aprovação expressa.
