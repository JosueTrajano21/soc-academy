# Changelog

Todas as alterações relevantes da SOC Academy são registradas neste arquivo.
O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o versionamento adota [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Unreleased]

## [0.7.0] - 2026-12-17

### Added
- **Fase 7 — Motor de Avaliações, Laboratórios Práticos e Storage Privado de Evidências (`ADR 0008`):**
  - Migrations versionadas e aditivas (`supabase/migrations/20261217043927_create_assessments_labs_and_private_storage.sql` e `supabase/migrations/20261217044057_seed_pilot_assessments_and_labs_so21_f11.sql`) criando **7 novas tabelas sob RLS estrito** (`public.activities`, `public.activity_submissions`, `public.assessments`, `public.questions`, `public.question_options`, `public.assessment_attempts`, `public.attempt_answers`), elevando o banco para **18 tabelas em `public` / 14 migrations sincronizadas**, com `ON DELETE RESTRICT`, índices em 100% das FKs, índice único parcial impedindo tentativas simultâneas e triggers PostgreSQL bloqueando mutações em tentativas já finalizadas (`SQLSTATE 23514`).
  - **Bucket Privado no Supabase Storage (`activity-evidences`):** `public = false`, limite de `5 MB`, 7 MIME types permitidos (`PNG`, `JPEG`, `WebP`, `PDF`, `TXT`, `MD`, `JSON`) e políticas RLS em `storage.objects` restritas ao prefixo `<userId>/*` para usuários `authenticated`.
  - **Endpoints Privados de Evidências:** `POST /api/evidences` (validação de sessão, tópico desbloqueado, MIME, extensão, tamanho e **magic bytes** binários antes do upload privado) e `POST /api/evidences/signed-url` (trava anti-IDOR/anti-traversal `isOwnedEvidencePath` e emissão de URL assinada de curta duração `120s` com `Cache-Control: no-store`).
  - **Motor Puro de Correção e Domínio (`src/features/assessments/`):** separação estrita entre tipos de servidor e payload público (`stripAnswerKeyForActiveAttempt` garante **zero vazamento** de `is_correct` ou `explanation` antes do envio), correção autoritativa server-side (`gradeAssessmentSubmission`), revisão pós-submissão e 5 Server Actions integradas ao `syncRoadmapProgressStatuses()` do motor DAG (`startAssessmentAttemptAction`, `saveAttemptAnswerAction`, `submitAssessmentAttemptAction`, `submitActivityAction`, `reviewActivitySubmissionAction`).
  - **Conteúdo Piloto Completo (`SO2.1` + `F1.1`):** 2 laboratórios práticos orientados para execução segura em ambiente externo controlado (`lab-so21-triagem-processos-tokens-4688` e `lab-f11-auditoria-hardware-uefi-higienizacao`) e 2 avaliações teóricas objetivas com 8 questões cada (6 múltipla escolha + 2 verdadeiro/falso = `10 pts`, nota mínima `70%`, explicações detalhadas incluindo `Event ID 4688` e **NIST SP 800-88 Rev. 2 [2025]**), com `require_activity = true` e `require_assessment = true` ativos em `F1.1` e `SO2.1`.
  - **Interfaces Oficiais em Dark Mode:**
    - `/avaliacoes` (`AssessmentsHubWorkspace`): central substituindo o placeholder com KPIs reais, banner de retomada de tentativa em andamento, filtros por tipo/etapa/status/busca, catálogo de provas e laboratórios, matriz de critérios por tópico e histórico recente imutável.
    - `/avaliacoes/provas/[slug]` (`AssessmentRunnerWorkspace`): executor de prova objetiva com salvamento por questão, mapa de navegação, confirmação explícita de envio, gabarito comentado pós-envio e seletor de histórico imutável de tentativas.
    - `/avaliacoes/laboratorios/[slug]` (`ActivityLabWorkspace`): roteiro completo em 10 seções com aviso de ambiente externo isolado, formulário de entrega + upload privado com download via URL assinada, painel auditável de revisão/aprovação conectado ao Roadmap e histórico completo de entregas.
  - **Integrações Transversais:**
    - Menu lateral (`Avaliações`) ativado em `navigation-config.ts`.
    - `/estudos/[slug]` (`CourseOverviewView`) e `/estudos/[slug]/[lessonSlug]` (`LessonReaderWorkspace`) exibindo laboratórios e avaliações reais vinculados ao tópico (ou estado honesto `"Em preparação editorial"` nos tópicos ainda sem avaliação publicada).
    - **Busca Global (`Ctrl + K` / `GET /api/search`)** indexando avaliações e laboratórios publicados (`kind: "assessment"` e `kind: "activity"`).
    - **Dashboard (`/`):** `Atividades Recentes` alimentado por tentativas de avaliação e entregas reais de laboratório (permanecendo vazio quando não houver registros) e `Próximos Passos` direcionando tópicos `awaiting_assessment` para `/avaliacoes`.
  - **Testes Expandidos:** **121 testes unitários/UI (28 arquivos)** + **32 testes de integração RLS e Storage privado ao vivo (4 arquivos)** + `npm audit` com **0 vulnerabilidades**.

## [0.6.0] - 2026-12-17

### Added
- **Reestruturação Pedagógica Modular (38 Lições em 5 Cursos Publicados):**
  - Migrations aditivas e versionadas (`20261217034556_create_topic_lessons_and_lesson_progress.sql`, `20261217034856_seed_f11_f12_modular_lessons_and_nist_800_88_r2.sql` e `20261217035502_seed_f13_f14_so21_modular_lessons_and_reset_test_progress.sql`) criando `public.topic_lessons` e `public.lesson_progress` sob RLS estrito (`authenticated` dono apenas, `anon` revogado, `ON DELETE RESTRICT`, triggers de integridade e índices em todas as FKs).
  - Decomposição pedagógica dos 5 tópicos publicados em **38 lições granulares sequenciais**, incorporando integralmente os temas do material base do responsável sem fragmentação artificial:
    - **`F1.1` (10 lições, ~90 min):** inclusão de **Von Neumann vs. Harvard**, **estruturas específicas de CPU (CISC/RISC/GPU/FPGA/ASIC/SoC)**, **tipos de memória (SRAM/DRAM/ROM/Flash)** e **Remanescência e Higienização de Dados conforme NIST SP 800-88 Rev. 2 (2025)** (`https://csrc.nist.gov/pubs/sp/800/88/r2/final` adicionada à Biblioteca — total **51 recursos / 68 vínculos**).
    - **`F1.2` (7 lições, ~60 min)**, **`F1.3` (7 lições, ~65 min)**, **`F1.4` (7 lições, ~65 min)** e **`SO2.1` (7 lições, ~37 min — preservando 100% do piloto aprovado, log literal `Event ID 4688`, cenário de triagem N1, comandos defensivos e 12 referências)**.
- **Estratégia Visual Real sem Diagramas ASCII (`public/images/`):**
  - **6 fotografias técnicas reais de hardware** com licenças abertas verificadas (CC0/Public Domain/CC-BY/CC-BY-SA, Wikimedia Commons) hospedadas localmente em `public/images/lessons/` (placa-mãe ATX, die de CPU, DDR4 DIMM, pratos de HDD, SSD SATA vs. M.2 NVMe e tela UEFI).
  - **19 diagramas técnicos vetoriais SVG** originais em Dark Mode oficial da SOC Academy (`public/images/diagrams/`), eliminando 100% dos diagramas em texto ASCII sem afrouxar a `CSP` (`img-src 'self'`).
  - Registro completo de autoria, fontes e licenças em `public/images/CREDITS.md` + renderização `<figure><img /><figcaption>` com sanitização estrita de `src` (`sanitizeMarkdownImageSrc`) e ampliação modal (*click-to-zoom* com `Esc`) em `SafeMarkdownRenderer`.
- **Nova Experiência Modular de Estudo (Referência LetsDefend em Dark Mode SOC Academy):**
  - **`/estudos/[slug]` (`CourseOverviewView`):** banner do curso com métricas reais (`X Lições`, `~Y min`, `Z Referências`, `Avaliação: Fase 7`), CTA contextual (`Iniciar curso` / `Continuar na lição N` / `Revisar`), **Sumário Vertical Ordenado das Lições** com linha honesta da avaliação prevista para a Fase 7, painel lateral **Seu Progresso** (distinguindo conclusão curricular de progresso granular por lição), **Objetivos Esperados** e **Pré-requisitos/Desbloqueios**.
  - **`/estudos/[slug]/[lessonSlug]` (`LessonReaderWorkspace`):** leitor dedicado focado em uma única lição por vez com sidebar esquerda fixa (*"Todas as lições"*, `< Voltar ao curso`, `< >` anterior/próxima e checklist de progresso), corpo com imagens/SVGs/tabelas/comandos copiáveis, pontos-chave e botão explícito **"Concluir lição e ir para a próxima"** / **"Reabrir lição"** integrado ao motor DAG da Fase 5 (sem conclusão automática ao abrir; completar 100% das lições conclui o tópico e desbloqueia dependentes automaticamente).
- **Busca Global Atualizada (`GET /api/search`):** indexação das 38 lições modulares publicadas (`kind: "lesson"`) com trechos contextuais e redirecionamento direto para `/estudos/[slug]/[lessonSlug]`.
- **Testes Expandidos:** **106 testes unitários/UI (23 arquivos)** + **22 testes de integração RLS ao vivo (3 arquivos)** cobrindo `topic_lessons`, `lesson_progress`, sanitização anti-XSS de imagens, filtros reais de `/cursos` e fluxo de desbloqueio granular.

### Changed
- **Listas Verticais Ordenadas em `/roadmap` e `/cursos`:**
  - `/roadmap` (`GuidedRoadmapView`): grade de 2 colunas substituída por **lista vertical ordenada (`<ol>`)** numerada dentro de cada etapa exibindo contagem granular de lições (`X/Y lições`) e pré-requisitos.
  - `/cursos` (`CoursesCatalogWorkspace`): removido o bloco superior de 2 colunas que misturava tópicos bloqueados; adotada **lista vertical ordenada por Etapa (`E01`–`E07`)** com filtros reais de estado do estudante (**`Todos`**, **`Disponíveis`**, **`Em andamento`**, **`Concluídos`**, **`Indisponíveis / Bloqueados`**) + filtro opcional *"Apenas com conteúdo publicado"*.
- **Reset Autorizado do Progresso de Testes:** conforme autorização explícita do responsável para iniciar a nova jornada modular do zero, o progresso de teste em `F1.1` foi resetado para `available` (`0/10` lições concluídas) e os 42 tópicos dependentes (`F1.2`–`AP7.5`) retornaram a `locked`, preservando integralmente usuários, perfil, UUIDs, slugs, 81 arestas DAG, conteúdos, recursos, vínculos e RLS.

## [0.5.0] - 2026-12-16

### Added
- **Conteúdos Educacionais Completos da Etapa E01 — Fundamentos de Computação e Arquitetura de Sistemas (`F1.1`–`F1.4`):**
  - Migrations estritamente aditivas e idempotentes (`supabase/migrations/20261216003703_seed_e01_contents_and_resources.sql` e `20261216004413_align_e01_cross_reference_codes.sql`) publicando os 4 primeiros conteúdos da jornada sem alterar UUIDs, slugs, dependências, progresso ou o tópico piloto `SO2.1` aprovado:
    - **`F1.1` — Hardware, Arquitetura de Computadores e Fluxo de Inicialização** (~30 min): placa-mãe/barramentos, CPU (CU/ALU/registradores), ciclo busca-decodifica-executa, hierarquia de memória/cache, BIOS/UEFI, POST, GPT/ESP, Secure Boot (`PK/KEK/db/dbx`), Trusted Boot, TPM/Measured Boot, NIST SP 800-193 e `MITRE ATT&CK T1542`.
    - **`F1.2` — Sistemas Numéricos, Binário e Representação de Dados** (~25 min): bases decimal/binária/octal/hexadecimal, conversões passo a passo, SI vs. IEC e `Mbps` vs. `MB/s`, complemento de dois/endianness, ASCII/Unicode/UTF-8 (`RFC 3629`), Base64 (`RFC 4648`), Magic Bytes (`MZ`, `.ELF`, `%PDF-`, `PK`), portas lógicas (`AND`/`OR`/`NOT`/`XOR`) e `T1027`.
    - **`F1.3` — Software, Arquitetura de Aplicações e Gerenciamento de Pacotes** (~28 min): hardware vs. firmware/sistema/aplicativo, processos e serviços, executáveis nativos `PE`/`ELF`, interpretados e runtimes, bibliotecas compartilhadas (`.dll`/`.so`), arquitetura cliente-servidor/Web (HTTP), gerenciadores de pacotes (`apt`, `dnf`, `winget`), versionamento, patches (`NIST SP 800-40 Rev. 4`) e menor privilégio.
    - **`F1.4` — Virtualização, Máquinas Virtuais e Noções de Containers** (~28 min): hipervisores Tipo 1 (`KVM`, `Hyper-V`, `ESXi`) e Tipo 2 (`VirtualBox`, `VMware`), VT-x/AMD-V, recursos e modos de rede virtual (NAT, Bridged, Host-Only, Internal), snapshots vs. backups, containers Docker (`namespaces(7)` + `cgroups(7)`), comparação VMs vs. containers, Home Lab SOC, `NIST SP 800-190` e `MITRE ATT&CK T1611`.
  - **25 novas referências oficiais verificadas (HTTP 200)** adicionadas à Biblioteca (`Microsoft Learn`, `NIST`, `Intel`, `Cisco NetAcad`, `IETF RFC 3629/4648`, `Unicode`, `Linux man-pages`, `Debian`, `MDN`, `Linux Kernel KVM`, `Oracle VirtualBox`, `Docker` e `MITRE ATT&CK`), elevando o acervo para **50 recursos oficiais e 67 vínculos N:N**.
- **Busca Global Real (`Ctrl + K` / `GET /api/search`):**
  - Motor de busca puro e determinístico (`src/features/search/domain/search-engine.ts`) insensível a acentos, multi-token, com ranqueamento por relevância, extração de trechos contextuais preservando acentuação e sanitização estrita de URLs externas.
  - Endpoint privado autenticado `GET /api/search` (`src/app/api/search/route.ts` + `src/features/search/repositories/search-repository.ts`) consultando em tempo real tópicos do roadmap, conteúdos publicados, recursos da Biblioteca, etapas/cursos, trilhas e navegação sob sessão SSR + RLS (`HTTP 401` + `Cache-Control: no-store` para requisições não autenticadas, reforçado também em `src/lib/supabase/proxy.ts`).
  - Atualização de `CommandSearchDialog` (`src/components/layout/command-search-dialog.tsx`) com filtros por categoria (`Tudo`, `Tópicos`, `Conteúdos`, `Biblioteca`, `Cursos e Trilhas`, `Navegação`), debounce com `AbortController`, navegação completa por teclado e abertura segura de links externos (`noopener,noreferrer`).
  - Suíte expandida para **98 testes unitários/UI (22 arquivos)** + **18 testes de integração RLS (3 arquivos)**.

### Added (Deploy Inicial e Memória Central — integrado antes da tag `v0.5.0`)
- **Primeiro Deploy de Produção em HTTPS (`https://soc-academy-three.vercel.app`):**
  - Integração GitHub–Vercel concluída no projeto Hobby gratuito `soc-academy` (`prj_Rcje5qzOiEh9roZmOpn44V2fCw1U`, branch `main`, região `gru1`, Node `24.x`) e primeiro deployment de produção `dpl_46ggFNoC5QQP7ce8aJE9WszpZB7z` validado em estado `READY`.
  - Validação completa em HTTPS de `/api/health` (`200`, `0.4.0`), `/login` (`200` desktop e mobile `390x844` sem overflow), `307 → /login` nas 8 rotas privadas com `Cache-Control: no-store`, proteção anti-Open Redirect em `/auth/callback` e `/auth/confirm`, cabeçalhos `HSTS` + `CSP` (`upgrade-insecure-requests`, sem `unsafe-eval`) e **0 erros de runtime** nos logs da Vercel.
- **Memória Central do Projeto e Portal de Documentação Offline:**
  - Criado `docs/PROJECT_CONTEXT.md` como referência central consolidando visão, objetivos de aprendizagem, filosofia pedagógica, currículo oficial atual (7 Grandes Etapas / 43 tópicos verificados no Supabase), preferências de UX e engenharia, arquitetura real, histórico `v0.1.0`–`v0.4.0`, síntese fiel dos ADRs `0001`–`0007`, auditoria técnica real (GitHub, Supabase, Vercel e Aplicação), análise crítica priorizada (`P0`–`P3`) de pendências e re-auditoria da publicação web.
  - Criado o gerador sem dependências externas `scripts/build-project-guide.mjs` (`npm run docs:guide`) e o portal navegável offline `docs/project-guide/index.html` (Dark Mode oficial, sidebar recolhível + drawer mobile, pesquisa em JavaScript sem acento-sensibilidade com atalho `Ctrl+K`, índice lateral, breadcrumbs, navegação entre capítulos, botão voltar ao topo e links para os documentos técnicos).
  - Adicionada suíte de verificação `tests/unit/project-guide.test.ts` (5 testes) garantindo sincronia SHA-256 entre Markdown e HTML, 100% de links internos e relativos válidos, validade sintática do JS embutido e ausência de segredos.

### Changed
- **Triagem dos PRs do Dependabot (`#3`–`#7`) e Sincronização Documental:**
  - Atualizadas as GitHub Actions do CI (`.github/workflows/ci.yml`) para `actions/checkout@v7` e `actions/setup-node@v7` (consolidando PRs `#3` e `#4`).
  - Fechados os PRs major incompatíveis ou fora de ciclo (`#7` `typescript 7.0.2`, incompatível com `eslint-config-next@16.5.1`; `#5` `@types/node 26`, acima do runtime alvo Node `24.x`; `#6` `eslint 10`, adiado para revisão dedicada) e ajustado `.github/dependabot.yml` para ignorar atualizações `semver-major` dessas 3 devDependencies mantendo alertas de segurança e minor/patch ativos.
  - Sincronizados `docs/PRODUCT_SPECIFICATION.md`, `docs/ARCHITECTURE.md`, `docs/DEPLOYMENT.md`, `docs/PROJECT_CONTEXT.md` e `docs/project-guide/index.html` com o estado real da publicação `v0.4.0`.

## [0.4.0] - 2026-12-15

### Added
- **Roadmap v2 — Currículo Progressivo (7 Grandes Etapas / 43 Tópicos) e Prontidão de Produção (`0.4.0`):**
  - Migration incremental e não destrutiva `supabase/migrations/20261215133652_reorganize_roadmap_to_7_stages_43_topics.sql` consolidando o Roadmap Principal (**Formação em Computação, Infraestrutura e Analista de SOC N1**) de 9 módulos / 39 tópicos para **7 Grandes Etapas (`E01`–`E07`) e 43 tópicos ativos (`F1.1`–`AP7.5`)** com **81 dependências DAG acíclicas** e porta de entrada única (`F1.1`):
    - Adicionados 5 fundamentos essenciais (`F1.1` Hardware/Boot, `F1.2` Binário/Hex/Base64, `F1.3` Software/Pacotes/Aplicações, `F1.4` Virtualização/VMs/Containers e `SG4.2` Criptografia Aplicada/Hashing/PKI).
    - Agrupados `7.1 + 7.2` em `IR6.5` (com arquivamento lógico de `7.2` e dos módulos consolidados `M05`, `M07`, `M08`).
    - **Preservação integral (zero perda de dados):** todos os 38 tópicos mantidos preservaram seus UUIDs e slugs originais, mantendo 100% intactos o tópico piloto publicado (`1.1` → `SO2.1`, slug `m01-arquitetura-so-processos-memoria-permissoes`), os 25 recursos oficiais da Biblioteca, os 35 vínculos `topic_resources` (`12` em `SO2.1`), o progresso e as políticas RLS.
  - Função pura `deriveStageDependencyGraph()` em `src/features/roadmaps/domain/dag.ts` com redução transitiva e cálculo de camadas paralelas para o mapa macro de etapas.
  - Nova experiência visual progressiva do `/roadmap` consumindo a mesma fonte única de verdade (`RoadmapViewModel`):
    - **Visualização Guiada (padrão):** espinha dorsal vertical numerada (`1`–`7`), revelação progressiva (apenas a etapa em foco expandida por padrão, com alternância `Expandir todas` / `Focar etapa atual`), progresso por etapa, banner único **"Comece por aqui · Próximo passo recomendado"** e cards de tópicos amplos em grade de 2 colunas.
    - **Mapa e Dependências (2 níveis):** Nível 1 com Mapa Macro SVG limpo (apenas 7 setas diretas sem cruzamento, destacando paralelismo de `E02` e `E03`) + Nível 2 com grafo React Flow focado na etapa selecionada (`Foco na etapa` com badges clicáveis para pré-requisitos externos e opção `Grafo completo`).
  - Documentação completa em `docs/ADR/0007-roadmap-v2-progressive-curriculum.md` (incluindo mapeamento integral dos 39 → 43 tópicos) e `docs/DEPLOYMENT.md` (runbook zero-cost Vercel Hobby + Supabase Free conforme ADR 0005).
  - Suíte expandida para **83 testes unitários/UI** e **18 testes de integração RLS** + smoke test de produção validando rotas privadas (`307 → /login`) e cabeçalhos HTTP de segurança.

### Security
- Endurecimento dos cabeçalhos HTTP de produção em `next.config.ts`: adicionados `Strict-Transport-Security` (`max-age=63072000; includeSubDomains; preload`) e `Content-Security-Policy` restritiva (`default-src 'self'`, `connect-src 'self' https://*.supabase.co wss://*.supabase.co`, `frame-ancestors 'none'`, `object-src 'none'`, sem `unsafe-eval` em produção).

### Changed
- Referências dinâmicas ao tópico piloto (`SO2.1`) em `/cursos` (`CoursesCatalogWorkspace`) e `/estudos/[slug]` (`TopicStudyWorkspace`), eliminando referências fixas ao código legado `1.1`, e atualização de cópia no Dashboard para `etapas ativas`.

## [0.3.0] - 2026-12-15

### Added
- **Fase 6 — Conteúdo Educacional e Biblioteca (`0.3.0`):**
  - Migrations versionadas no Supabase para `public.topic_contents`, `public.resources` e `public.topic_resources` (`20261215060215_create_topic_contents_and_library_tables.sql` e `20261215060439_seed_pilot_topic_1_1_and_library_resources.sql`) com ciclo de publicação explícito (`draft`/`published`/`archived`), versionamento preservando histórico de progresso, validação de URL HTTP/HTTPS no banco, triggers de propriedade e RLS em 100% das tabelas.
  - **Tópico Piloto `1.1 — Arquitetura de SO, Processos, Memória e Permissões` (`M01`):** material técnico original completo em PT-BR (12 seções: contexto SOC, diagrama User/Kernel Mode, tabelas de cadeia pai-filho, memória virtual e ataques T1055/T1003.001, `/proc`, tokens Windows e capabilities Linux, Event ID 4688 anotado, cenário plausível de triagem N1, comandos defensivos somente leitura explicados, erros comuns N1, conexões curriculares e referências oficiais). Os demais 38 tópicos permanecem honestamente em estado de preparação aguardando aprovação do piloto.
  - Experiência de leitura editorial em `/estudos/[slug]` (`TopicStudyWorkspace`, `SafeMarkdownRenderer` com `react-markdown` + `remark-gfm` anti-XSS, índice lateral automático, blocos de código copiáveis, callouts, referências oficiais vinculadas, conclusão teórica integrada diretamente ao motor da Fase 5 sem conclusão automática ao abrir, e editor Markdown versionado separado).
  - Rota `/cursos` (`CoursesCatalogWorkspace`) destacando o tópico piloto publicado e organizando todos os 9 módulos/39 tópicos com filtros de disponibilidade.
  - Biblioteca de Recursos em `/biblioteca` (`LibraryWorkspace`) com **25 recursos oficiais verificados (HTTP 200)** distribuídos nas 7 categorias oficiais, 35 vínculos N:N com tópicos (`12` no piloto `1.1`), busca textual, filtros combinados (categoria, tipo, nível, tópico, fontes oficiais) e painel administrativo de cadastro/associação/arquivamento lógico, preservando `/recursos` intacta.
  - Integração direta entre Roadmap (`/roadmap` → `/estudos/[slug]`) e Dashboard (`Cursos` exibindo contagem real de conteúdos publicados e `Próximos Passos` direcionando tópicos publicados para `/estudos/[slug]`).
  - Suíte expandida para **81 testes unitários/UI** e **18 testes de integração RLS** + `docs/ADR/0006-educational-content-pilot-and-library.md` e documentação atualizada.

### Changed
- **Documentação normativa e decisão arquitetural permanente (ADR 0005):** formalizado em `docs/ADR/0005-public-https-private-access-hosting.md`, `docs/PRODUCT_SPECIFICATION.md`, `docs/ARCHITECTURE.md`, `docs/SECURITY.md` e `README.md` o requisito permanente de disponibilização pública em HTTPS com acesso estritamente privado (conta única) e custo inicial zero (Vercel Hobby + Supabase Free + GitHub Actions), mantendo a implantação definitiva na Fase 10 com opção documentada de deploy controlado mediante autorização.
- **Fase 5 (hotfix pós-inspeção — PR #12):** preservada a atribuição MIT do React Flow com estilização discreta em modo escuro (`src/features/roadmaps/components/graph-roadmap-view.tsx` e `src/app/globals.css`), eliminando aviso de console no navegador.

## [0.2.0] - 2026-12-15

### Added
- **Fase 5 — Motor de Roadmaps (`0.2.0`):**
  - Migrations versionadas no Supabase para as 5 novas entidades de domínio: `public.roadmaps`, `public.modules`, `public.topics`, `public.topic_dependencies` e `public.topic_progress` (`20261215050950_create_roadmaps_and_modules.sql`, `20261215051028_create_topics_dependencies_and_progress.sql`, `20261215051143_seed_official_soc_n1_roadmap.sql`), com UUIDs, `ON DELETE RESTRICT`, índices parciais, arquivamento lógico (`archived_at`), RLS em 100% das tabelas e gatilho PostgreSQL com CTE recursivo anti-ciclo (`validate_topic_dependency()`).
  - Carga inicial idempotente do Roadmap Principal oficial (**Formação Analista de SOC N1 e Blue Team Júnior**) com os **9 módulos (`M01`–`M09`)**, **39 tópicos (`1.1`–`9.5`)** fiéis a `docs/CURRICULUM_RESEARCH.md` e **73 dependências DAG** coerentes, mantendo Roadmaps 2 e 3 como `planned`.
  - Regeneração dos tipos TypeScript em `src/types/database.types.ts` diretamente do schema real.
  - Motor de domínio puro em `src/features/roadmaps/domain/` (`types.ts`, `dag.ts`, `progress.ts`): detecção de ciclos em DFS, validação de arestas, ordenação topológica determinística de Kahn, máquina de estados dos tópicos (`locked`, `available`, `in_progress`, `awaiting_assessment`, `completed`), critérios configuráveis de conclusão, liberação manual auditada e fórmula canônica de progresso.
  - Camada de servidor (`src/features/roadmaps/schemas.ts`, `repositories/roadmap-repository.ts`, `actions.ts`) com validação Zod, CRUD completo, ordenação, arquivamento lógico com proteção de dependências, restauração e recálculo automático de desbloqueios no servidor.
  - Interface oficial `/roadmap` (`RoadmapWorkspace`, `GuidedRoadmapView`, `GraphRoadmapView` com `@xyflow/react`, `TopicDetailPanel` e `RoadmapManagementPanel`) e `/trilhas` (`TracksWorkspace`) consumindo a mesma fonte de dados (`RoadmapViewModel`) e preservando o Design System Dark Mode.
  - Integração real do Roadmap Principal ao Dashboard (`src/app/(platform)/page.tsx`, `src/features/dashboard/mappers.ts`, `DashboardContent`) em `KpiMetricsRow`, `RoadmapPreviewCard`, `OverallProgressCard` e `NextStepsCard`, mantendo Cursos, Conquistas e Tempo de Estudo em estados vazios reais.
  - Suíte expandida para **65 testes unitários/UI** e **12 testes de integração RLS** + documentação em `docs/ADR/0004-roadmap-engine-and-dag.md`, `docs/DATABASE.md`, `docs/ARCHITECTURE.md` e `docs/TESTING.md`.

## [0.1.1] - 2026-12-15

### Added
- **Fase 4 — Design System e Interface Oficial (`0.1.1`):**
  - Tokens visuais oficiais Dark/Light (`src/styles/tokens.css`) e primitivos reutilizáveis do Design System em `src/components/ui/` (`Button`, `Card`, `Badge`, `ProgressBar`, `ProgressRing`, `Input`/`FormField`, `Alert`, `EmptyState`, `Skeleton`, `Switch`) + `SocLogo` (`src/components/shared/soc-logo.tsx`).
  - App Shell oficial (`src/components/layout/`): Sidebar responsiva fiel à imagem aprovada com os 9 destinos (`Início`, `Roadmap`, `Biblioteca`, `Cursos`, `Trilhas`, `Avaliações`, `Diário de Estudos`, `Recursos`, `Configurações`), controle funcional `Modo Escuro` e menu de perfil real com logout; Top Bar com pesquisa rápida `Ctrl + K`, notificações (estado vazio) e acesso rápido.
  - Dashboard principal (`src/app/(platform)/page.tsx`) reproduzindo a composição oficial sem dados fictícios: Banner (`SOC Academy — Estude. Pratique. Evolua.`), 4 KPIs em estado neutro, `Meu Roadmap`, `Atividades Recentes`, `Dicas do Dia` (editorial estático verificável), `Próximos Passos`, `Seu Progresso Geral`, `Conquistas Recentes`, `Recursos Rápidos` e citação editorial.
  - Página `/configuracoes` com visualização e atualização real de `display_name` e `role_title` persistidas em `public.profiles` via Server Action + Zod + RLS, sem alteração de schema.
  - Página `/recursos` com diretórios oficiais verificados (`#documentacao`, `#links-uteis`, `#ferramentas`, `#comunidade`) e páginas de disponibilidade futura para módulos das Fases 5–8.
  - Suíte expandida para 36 testes unitários e de UI (`@testing-library/react` + `jsdom`) + documentação em `docs/ADR/0003-design-system-and-official-ui.md`.

## [0.1.0] - 2026-12-15

### Added
- **Fase 3 — Supabase e autenticação (`0.1.0` — Marco Fundação):**
  - Provisionamento do projeto Supabase dedicado `soc-academy` na região `sa-east-1` (plano Free), preservando isolado o projeto preexistente.
  - Migration inicial `supabase/migrations/20261215034928_initial_schema_and_profiles.sql`: schema privado `private.authorized_accounts`, trava anti-cadastro não autorizado `private.handle_new_user()`, tabela `public.profiles`, privilégios restritos e políticas RLS (`SELECT`, `INSERT`, `UPDATE`) validadas sem alertas nos advisors de segurança e performance.
  - Geração dos tipos TypeScript do schema em `src/types/database.types.ts` e validação Zod de `getSupabaseEnv()` (com bloqueio a chaves `sb_secret_` em variáveis públicas).
  - Clientes Supabase SSR (`src/lib/supabase/{client,server,proxy}.ts`), `src/proxy.ts` (Next.js 16 com `getClaims()` e headers anti-cache) e `requireAuthenticatedUser()` (`src/lib/auth/session.ts` com `getUser()`).
  - Fluxo privado completo de autenticação: `/login`, `/auth/callback` (PKCE), `/auth/confirm` (OTP), `/auth/update-password`, `/auth/signout` e área protegida `(platform)` com proteção contra Open Redirect.
  - Suíte unitária expandida (24 testes) + testes de integração RLS contra o Supabase (`tests/integration/rls-profiles.test.ts`).
  - Documentação: `docs/DATABASE.md`, `docs/SECURITY.md` e `docs/RUNBOOK/key-rotation.md`.
- **Fase 2 — GitHub e qualidade (`0.1.0-alpha.2`):**
  - Pipeline de CI em `.github/workflows/ci.yml` com jobs `Quality & Build` (Prettier, ESLint, TypeScript, Vitest e Next.js build), `Dependency Security` (`npm audit --audit-level=high`) e notificação opcional `Notify Main CI` na `main`.
  - Configuração do Dependabot (`.github/dependabot.yml`) para monitoramento semanal agrupado de pacotes `npm` e `github-actions`.
  - Templates de governança do GitHub em `.github/ISSUE_TEMPLATE/` (`feature.yml`, `bug.yml`, `chore.yml`, `config.yml`) e `.github/pull_request_template.md`.
  - Instalação sob demanda de `zod` e `vitest` (`vitest.config.mts`) e migração da validação de ambiente (`src/lib/env.ts`) para schemas `Zod`.
  - Suíte inicial de 15 testes unitários em `tests/unit/` (`env.test.ts`, `errors.test.ts`, `health-route.test.ts`, `notify-ntfy.test.ts`).
  - Documentação técnica: `docs/DEVELOPMENT_GUIDE.md` e `docs/TESTING.md`.
  - Habilitação de Dependabot Vulnerability Alerts, Automated Security Fixes, 14 labels padronizadas e cadastro criptografado de `NTFY_SERVER` e `NTFY_TOPIC` nos GitHub Actions Secrets.
  - Acoplamento dos status checks obrigatórios (`Quality & Build` e `Dependency Security`) ao Ruleset `Protect main` (`ID 29546561`), documentado em `docs/ADR/0002-branch-protection-ruleset.md`.
- **Fase 1 — Fundação do projeto (`0.1.0-alpha.1`):**
  - Inicialização do repositório Git na branch `main` e vinculação ao remoto privado `JosueTrajano21/soc-academy`.
  - Configuração base de Next.js 16 (App Router), React 19, TypeScript em modo `strict`, Tailwind CSS v4, ESLint e Prettier.
  - Estrutura inicial de diretórios alinhada ao Documento Mestre (`src/`, `docs/`, `supabase/`, `tests/`, `scripts/`, `public/`).
  - Tokens semânticos iniciais Dark Mode (`src/styles/tokens.css`), página fundacional sem dados fictícios (`src/app/page.tsx`) e endpoint de saúde (`GET /api/health`).
  - Validação inicial de variáveis de ambiente (`src/lib/env.ts`) e tratamento seguro de erros (`src/lib/errors.ts`).
  - Utilitário operacional de notificações via `ntfy` (`scripts/notify-ntfy.mjs`) lendo configuração exclusivamente de variáveis de ambiente.
  - Cabeçalhos básicos de segurança HTTP em `next.config.ts`.
  - Documentação fundacional: `README.md`, `docs/PRODUCT_SPECIFICATION.md`, `docs/ARCHITECTURE.md`, `docs/CURRICULUM_RESEARCH.md` e `docs/ADR/0001-stack-and-architecture.md`.

### Security
- Endurecimento da integração `ntfy`: substituição de tópico previsível por tópico criptograficamente aleatório (160 bits de entropia) armazenado exclusivamente em `.env.local`, validação mínima de 16 caracteres em `src/lib/env.ts` e `scripts/notify-ntfy.mjs`, mascaramento do tópico nos logs e bloqueio automático contra vazamento do tópico/token no texto das notificações.
- Ativação e verificação do GitHub Repository Ruleset `Protect main` (`ID 29546561`) sobre `refs/heads/main` (restrict deletions, block force pushes e pull request obrigatório com `required_approving_review_count = 0`), documentado em `docs/ADR/0002-branch-protection-ruleset.md`.

### Changed
- Reforçadas em `docs/PRODUCT_SPECIFICATION.md` e `docs/ADR/0001-stack-and-architecture.md` as diretrizes de validação de 1 tópico piloto antes de escalar conteúdos dos 9 módulos/39 tópicos e de fidelidade rigorosa à imagem de referência visual aprovada.
