# Arquitetura de Software — SOC Academy

**Versão:** 2.0 (Fase 7 — Avaliações, Laboratórios Práticos e Storage Privado — `v0.7.0`)  
**Referência:** `SOC_Academy_Documento_Mestre_v1.0.pdf`, `docs/PROJECT_CONTEXT.md`, `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/DEPLOYMENT.md` e ADRs `0001`–`0008`

---

## 1. Visão Geral

A SOC Academy adota uma arquitetura de **monólito modular em Next.js 16 (App Router) com TypeScript estrito**, projetada para garantir fronteiras claras entre interface, domínio puro, validação, acesso a dados e segurança.

## 2. Separação em Camadas

| Camada | Diretórios | Responsabilidade | Estado Atual (`v0.7.0`) |
| :--- | :--- | :--- | :--- |
| **Interface e Design System** | `src/app/`, `src/components/ui/`, `src/components/layout/`, `src/components/shared/`, `src/styles/`, `public/images/` | Tokens Dark/Light, primitivos reutilizáveis, App Shell oficial (Sidebar 9 módulos + Top Bar com Busca Global `Ctrl + K` + Perfil/Logout), mídia técnica local com créditos (`CREDITS.md`) e interfaces responsivas. | Dashboard integrado ao Roadmap (7 etapas / 43 tópicos), 5 cursos publicados e atividades recentes reais de avaliações/labs; `/roadmap`; `/cursos`; `/estudos/[slug]` e `/estudos/[slug]/[lessonSlug]` com links reais de provas/labs; `/avaliacoes`, `/avaliacoes/provas/[slug]` e `/avaliacoes/laboratorios/[slug]`; `/biblioteca` (51 recursos); `/trilhas`, `/recursos` e `/configuracoes`. |
| **Aplicação / Domínio Puro** | `src/features/roadmaps/domain/`, `src/features/study/domain/`, `src/features/assessments/domain/`, `src/features/search/domain/`, `src/features/dashboard/mappers.ts`, `src/features/auth/`, `src/features/settings/` | Regras puras independentes do React: DAG anti-ciclo, redução transitiva macro, máquina de estados dos tópicos, progresso granular por lição, motor de correção server-side e remoção de gabarito (`grading.ts`), validação de evidências/magic bytes/anti-IDOR (`evidence.ts`), sanitização Markdown e motor de busca global. | Motores de roadmaps, lições, avaliações/evidências e busca global testados em isolamento sem duplicação de estado. |
| **Validação** | `src/features/*/schemas.ts`, `src/lib/env.ts` | Validação obrigatória de entrada no servidor e variáveis de ambiente com `Zod`. | `env.ts`, `auth/schemas.ts`, `settings/schemas.ts`, `roadmaps/schemas.ts`, `study/schemas.ts`, `assessments/schemas.ts` e sanitização de busca ativos e testados. |
| **Dados, Storage e Server Actions** | `src/lib/supabase/`, `src/features/*/repositories/`, `src/features/*/actions.ts`, `src/app/api/evidences/`, `src/types/database.types.ts` | Repositórios tipados, sincronizador DAG compartilhado (`progress-sync.ts`), upload/download privado de evidências e Server Actions autoritativas sob RLS. | **18 tabelas em `public`** + **bucket privado `activity-evidences`** tipados e protegidos (**14 migrations sincronizadas**). |
| **Autenticação e Segurança** | `src/proxy.ts`, `src/lib/auth/session.ts`, `src/lib/errors.ts`, `next.config.ts` | Sessão SSR por cookies (`getClaims()` + `getUser()`), `HTTP 401` em rotas privadas `/api/*`, trava anti-Open Redirect, anti-IDOR em Storage privado, correção exclusivamente server-side, imutabilidade de tentativas e headers HTTP (`HSTS` + `CSP`). | Proteção em 3 camadas preservada e validada em HTTPS de produção + gabarito isolado + magic-bytes + URLs assinadas de 120s. |
| **Qualidade, CI, Docs e Operação** | `.github/`, `tests/`, `scripts/`, `supabase/migrations/`, `docs/` | Pipeline CI, Dependabot, Vitest (unitário + UI `jsdom` + integração RLS/Storage), `ntfy`, portal HTML offline (`docs/project-guide/index.html`) e migrations versionadas. | CI verde, Ruleset obrigatório, **121 testes unitários/UI + 32 testes RLS/Storage passando**, `ntfy` validado e deploy contínuo ativo na Vercel Hobby (`https://soc-academy-three.vercel.app`). |

## 3. Princípios Arquiteturais

1. **Regras de negócio fora de componentes visuais:** detecção de ciclos, ordenação topológica, critérios de conclusão e desbloqueio automático residem em `src/features/roadmaps/domain/` e são aplicados autoritativamente no servidor.
2. **Fonte única de verdade para Roadmaps:** `buildRoadmapViewModel()` alimenta simultaneamente a Visualização Guiada, a Visualização Gráfica (`@xyflow/react`), o painel de gerenciamento e os indicadores do Dashboard.
3. **Defesa em profundidade:** proteção simultânea em borda (`proxy.ts`), servidor (`requireAuthenticatedUser()` + validação Zod) e banco de dados (RLS em 100% das tabelas expostas + triggers PostgreSQL anti-ciclo).
4. **Preservação do histórico:** nenhuma ação administrativa exclui registros de aprendizagem; o arquivamento lógico via `archived_at` remove itens do cálculo ativo mantendo o histórico intacto.
5. **Dependências sob demanda:** `@xyflow/react` foi instalada somente na Fase 5 para a visualização gráfica interativa; bibliotecas de fases posteriores permanecem desinstaladas até serem necessárias.

## 4. Rotas Operacionais Ativas

- `/`: Dashboard oficial integrado aos dados reais do Roadmap Principal (7 etapas / 43 tópicos), contagem real de conteúdos publicados e atividades recentes reais de avaliações/laboratórios (preservando estados vazios honestos para Tempo de Estudo e Conquistas).
- `/roadmap`: Motor de Roadmaps v2 com abas `Visualização Guiada` (espinha dorsal progressiva com lista vertical ordenada `<ol>` e progresso granular de lições), `Mapa e Dependências` (Mapa Macro 2 níveis + Foco React Flow) e `Gerenciar Estrutura`.
- `/estudos/[slug]`: Visão Geral do Curso modular (métricas reais, CTA contextual, Sumário vertical ordenado de lições, links reais de laboratórios práticos e avaliações teóricas vinculados ao tópico, painel **Seu Progresso**, Objetivos Esperados, Pré-requisitos/Desbloqueios e Referências da Biblioteca).
- `/estudos/[slug]/[lessonSlug]`: Leitor focado de lição individual com sidebar esquerda (*Todas as lições*), figuras técnicas ampliáveis (fotos CC verificadas + diagramas SVG Dark Mode), comandos/logs copiáveis e conclusão explícita sincronizada com o DAG da Fase 5.
- `/avaliacoes`: Central de Avaliações e Laboratórios Práticos com KPIs reais, retomada de tentativa em andamento, filtros combinados (tipo, etapa, status e busca), catálogo publicado, matriz de critérios por tópico e histórico recente imutável.
- `/avaliacoes/provas/[slug]`: Executor de avaliações objetivas com gabarito isolado no servidor durante tentativas ativas, salvamento por questão, confirmação explícita de envio, correção server-side, explicações pós-envio e histórico imutável de tentativas.
- `/avaliacoes/laboratorios/[slug]`: Roteiro estruturado de laboratório prático em ambiente externo controlado (10 seções), envio de relatório técnico + anexos privados no Storage, download por URL assinada de 120s, fluxo auditável de revisão/aprovação integrado ao DAG e histórico de entregas.
- `/cursos`: Catálogo vertical ordenado por etapa (`E01`–`E07`) com filtros reais de estado do estudante (`Todos`, `Disponíveis`, `Em andamento`, `Concluídos`, `Indisponíveis / Bloqueados`) e filtro opcional de conteúdos publicados (5 cursos / 38 lições).
- `/biblioteca`: Biblioteca de recursos com **51 referências oficiais verificadas (HTTP 200)** em 7 categorias (incluindo NIST SP 800-88 Rev. 2), **68 vínculos N:N**, pesquisa, filtros combinados e painel de gerenciamento.
- `/trilhas`, `/recursos` e `/configuracoes`: Gestão de trilhas, diretório rápido preservado e perfil autenticado em `public.profiles`.
- `POST /api/evidences` e `POST /api/evidences/signed-url`: Endpoints privados autenticados (`401` + `Cache-Control: no-store` para anônimos) para upload validado (MIME, extensão, 5 MB, magic bytes) e emissão de URLs assinadas efêmeras anti-IDOR do bucket `activity-evidences`.
- `GET /api/search`: Endpoint privado autenticado de **Busca Global (`Ctrl + K`)** consultando tópicos, conteúdos publicados, **38 lições modulares**, **avaliações e laboratórios publicados**, recursos da Biblioteca, etapas/cursos, trilhas e navegação (`401` + `Cache-Control: no-store` para anônimos).
- `GET /api/health`: Endpoint público de verificação operacional (`Cache-Control: no-store`).

## 5. Arquitetura de Hospedagem e Implantação Web (Decisão Permanente — ADR 0005)

- **Modelo de disponibilização:** aplicação publicada em endereço **HTTPS público** (`https://soc-academy-three.vercel.app`) com **acesso exclusivamente privado** à conta única autorizada, garantindo uso contínuo em desktop, trabalho, faculdade e celular sem depender de `localhost`.
- **Stack de hospedagem de custo zero:** **Vercel Hobby** (projeto `soc-academy`, região `gru1`, Node `24.x`, `ssoProtection: preview`) + **Supabase Free** (PostgreSQL 17, Auth e Storage em `sa-east-1`) + **GitHub Actions / integração Git** (deploy contínuo automático a partir da `main` protegida). Netlify permanece apenas como alternativa de contingência; VPS não é adotada.
- **Estado atual de implantação:** primeiro deploy controlado de produção concluído e ativo em `https://soc-academy-three.vercel.app` (`READY`, 0 erros de runtime, cabeçalhos `HSTS`/`CSP` e bloqueio `307 → /login` verificados), preservando backup/recuperação formal e E2E completos nas Fases 9 e 10 (`docs/DEPLOYMENT.md`). Nenhuma contratação paga é permitida sem aprovação expressa.
