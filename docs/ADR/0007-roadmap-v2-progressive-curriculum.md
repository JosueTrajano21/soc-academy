# ADR 0007 — Reorganização Curricular (7 Etapas / 43 Tópicos) e Experiência Progressiva do Roadmap

- **Status:** Aceito e implementado (`v0.4.0`)
- **Data:** 2026-12-15
- **Responsável:** Engenharia SOC Academy
- **Relacionado a:** `docs/CURRICULUM_RESEARCH.md`, `docs/ADR/0004-roadmap-engine-and-dag.md`, `docs/ADR/0006-educational-content-pilot-and-library.md`

---

## 1. Contexto e Problema

A primeira entrega do Motor de Roadmaps (`v0.2.0`) validou o motor DAG anti-ciclo, a máquina de estados e o currículo inicial de 9 módulos e 39 tópicos. Entretanto, a avaliação prática identificou duas oportunidades estruturais de melhoria:

1. **Sobrecarga visual na visualização do roadmap:** exibir 9 colunas horizontais com 39 nós pequenos e 73 arestas cruzadas simultaneamente dificultava compreender rapidamente por onde iniciar, quais etapas podiam ser estudadas em paralelo e qual era o próximo passo imediato.
2. **Lacunas nos fundamentos de computação:** para construir base técnica sólida antes de avançar para internals de SO, redes e operação de SOC, faltavam fundamentos estruturantes de arquitetura de hardware/boot, representação binária/hex/Base64, arquitetura de software/pacotes, virtualização/VMs e criptografia aplicada/PKI — enquanto `7.1` (Fundamentos de CTI) e `7.2` (Enriquecimento de Indicadores) apresentavam sobreposição natural.

---

## 2. Decisão

### 2.1. Nova Organização Curricular: 7 Grandes Etapas (`E01`–`E07`) e 43 Tópicos

O Roadmap Principal (`formacao-soc-n1-blue-team-junior`) passa a adotar o título **Formação em Computação, Infraestrutura e Analista de SOC N1**, organizado em **7 Grandes Etapas** e **43 tópicos ativos** (+5 fundamentos novos, -1 agrupamento de `7.1 + 7.2`, +4 tópicos líquidos):

1. **`E01` — Fundamentos de Computação e Arquitetura de Sistemas (4 tópicos novos):** `F1.1` (Hardware, Arquitetura e Boot), `F1.2` (Sistemas Numéricos, Binário e Dados), `F1.3` (Software, Aplicações e Pacotes), `F1.4` (Virtualização, VMs e Containers).
2. **`E02` — Sistemas Operacionais e Ambiente Corporativo (4 tópicos preservados):** `SO2.1` (Piloto publicado), `SO2.2`, `SO2.3`, `SO2.4`. Evolui em paralelo à `E03` após a `E01`.
3. **`E03` — Redes de Computadores e Infraestrutura (4 tópicos preservados):** `RD3.1`, `RD3.2`, `RD3.3`, `RD3.4`. Evolui em paralelo à `E02` após a `E01`.
4. **`E04` — Fundamentos de Segurança da Informação (3 reorganizados + 1 novo):** `SG4.1`, `SG4.2` (novo: Criptografia Aplicada, Hashing, Certificados e PKI), `SG4.3`, `SG4.4`. Converge `E02` e `E03`.
5. **`E05` — Operação de SOC, Telemetria e SIEM (11 tópicos):** `OC5.1` (ex-`3.2`, aproximado da rotina prática de operação), `OC5.2`–`OC5.6` (ex-`M04`) e `OC5.7`–`OC5.11` (ex-`M05`).
6. **`E06` — Detecção de Ameaças, CTI e Resposta a Incidentes (11 tópicos):** `IR6.1`–`IR6.4` (ex-`M06`), `IR6.5` (agrupa `7.1 + 7.2`), `IR6.6`–`IR6.7` (ex-`7.3`, `7.4`) e `IR6.8`–`IR6.11` (ex-`M08`).
7. **`E07` — Automação Defensiva, Home Lab e Capstone Profissional (5 tópicos preservados):** `AP7.1`–`AP7.5` (ex-`M09`).

### 2.2. Mapeamento Completo (39 Tópicos Anteriores → 43 Tópicos v2)

| Código Anterior | Módulo Anterior | Código Novo | Etapa Nova | Ação / Preservação |
| :--- | :--- | :--- | :--- | :--- |
| *(novo)* | — | **`F1.1`** | `E01` | Novo fundamento (ponto de entrada único `available`) |
| *(novo)* | — | **`F1.2`** | `E01` | Novo fundamento (binário, hex, ASCII/UTF-8, Base64) |
| *(novo)* | — | **`F1.3`** | `E01` | Novo fundamento (software, PE/ELF, pacotes, cliente-servidor) |
| *(novo)* | — | **`F1.4`** | `E01` | Novo fundamento (hypervisors, VMs, snapshots, containers) |
| `1.1` | `M01` | **`SO2.1`** | `E02` | **Piloto publicado preservado in-place** (mesmo UUID, slug, `topic_contents` e 12 recursos) |
| `1.2` | `M01` | **`SO2.2`** | `E02` | Preservado in-place (UUID e slug mantidos) |
| `1.3` | `M01` | **`SO2.3`** | `E02` | Preservado in-place (UUID e slug mantidos) |
| `1.4` | `M01` | **`SO2.4`** | `E02` | Preservado in-place (UUID e slug mantidos) |
| `2.1` | `M02` | **`RD3.1`** | `E03` | Preservado in-place (UUID e slug mantidos) |
| `2.2` | `M02` | **`RD3.2`** | `E03` | Preservado in-place (UUID e slug mantidos) |
| `2.3` | `M02` | **`RD3.3`** | `E03` | Preservado in-place (UUID e slug mantidos) |
| `2.4` | `M02` | **`RD3.4`** | `E03` | Preservado in-place (UUID e slug mantidos) |
| `3.1` | `M03` | **`SG4.1`** | `E04` | Reorganizado in-place |
| *(novo)* | — | **`SG4.2`** | `E04` | Novo fundamento (criptografia, hashing, TLS, PKI, MFA) |
| `3.3` | `M03` | **`SG4.3`** | `E04` | Reorganizado in-place |
| `3.4` | `M03` | **`SG4.4`** | `E04` | Reorganizado in-place |
| `3.2` | `M03` | **`OC5.1`** | `E05` | Reorganizado para abrir o bloco operacional de SOC |
| `4.1`–`4.5` | `M04` | **`OC5.2`–`OC5.6`** | `E05` | Preservados in-place (telemetria Windows/AD/Sysmon/Linux) |
| `5.1`–`5.5` | `M05` | **`OC5.7`–`OC5.11`** | `E05` | Preservados in-place; módulo `M05` arquivado logicamente |
| `6.1`–`6.4` | `M06` | **`IR6.1`–`IR6.4`** | `E06` | Preservados in-place (vetores N1) |
| `7.1` + `7.2` | `M07` | **`IR6.5`** | `E06` | Agrupado em `7.1` in-place; vínculos de `7.2` migrados; `7.2` e `M07` arquivados logicamente |
| `7.3`, `7.4` | `M07` | **`IR6.6`, `IR6.7`** | `E06` | Preservados in-place |
| `8.1`–`8.4` | `M08` | **`IR6.8`–`IR6.11`** | `E06` | Preservados in-place; módulo `M08` arquivado logicamente |
| `9.1`–`9.5` | `M09` | **`AP7.1`–`AP7.5`** | `E07` | Preservados in-place (automação, Home Lab e Capstone) |

### 2.3. Estratégia de Preservação de Dados (Zero Perda)

Aplicada pela migration idempotente `supabase/migrations/20261215133652_reorganize_roadmap_to_7_stages_43_topics.sql`:
- **Atualização in-place:** os 38 tópicos mantidos preservam exatamente o mesmo `id` (UUID) e `slug`, garantindo continuidade absoluta de `public.topic_progress`, `public.topic_contents`, `public.topic_resources` e links `/estudos/[slug]`.
- **Arquivamento lógico sem exclusão:** `7.2` e os módulos consolidados (`M05`, `M07`, `M08`) recebem `archived_at = now()`, preservando o histórico relacional.
- **Reconciliação conservadora de progresso:** apenas registros sem qualquer progresso iniciado pelo usuário (`started_at IS NULL`, `theory_completed = false`, `manual_unlock = false`) têm o estado recalculado frente ao novo DAG; qualquer tópico iniciado ou concluído é preservado integralmente.

### 2.4. Nova Experiência Visual Progressiva (Fonte Única de Verdade)

Ambas as visualizações continuam consumindo o mesmo `RoadmapViewModel` sem duplicar regras de negócio:
- **Visualização Guiada (padrão):** espinha dorsal vertical numerada (`1`–`7`) com revelação progressiva (apenas a etapa em foco abre por padrão; etapas futuras permanecem recolhidas até interação ou busca/filtro), barra de progresso por etapa, banner único **"Comece por aqui · Próximo passo recomendado"** e cards de tópicos amplos em grade de 2 colunas com painel contextual fixo à direita.
- **Mapa e Dependências (alternativa em 2 níveis):**
  - *Nível 1 — Mapa Macro:* deriva o grafo macro de etapas dinamicamente via redução transitiva (`deriveStageDependencyGraph` em `src/features/roadmaps/domain/dag.ts`), reduzindo 81 arestas de tópicos a apenas **7 setas macro sem cruzamento** (`E01 → [E02 || E03] → E04 → E05 → E06 → E07`).
  - *Nível 2 — Foco na Etapa (React Flow):* exibe um grafo DAG amplo e legível apenas dos tópicos da etapa clicada, com badges clicáveis para pré-requisitos externos e alternância opcional para `"Grafo completo"`.

---

## 3. Consequências

- **Positivas:** curva de entrada mais acessível (de hardware/binário/VMs até SOC N1), eliminação do emaranhado visual no grafo, preservação de 100% dos dados reais e do piloto `SO2.1` (antigo `1.1`) e arquitetura dinâmica compatível com os roadmaps futuros.
- **Compromissos:** `SO2.1` passa a depender de `F1.1` e `F1.3` na progressão do roadmap; sua leitura continua livremente acessível via `/cursos` e `/estudos/m01-arquitetura-so-processos-memoria-permissoes`, preservando a regra de que a marcação de conclusão exige pré-requisitos ou liberação manual auditada.
