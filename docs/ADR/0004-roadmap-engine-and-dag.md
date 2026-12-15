# ADR 0004 — Motor de Roadmaps, Grafo DAG Anti-Ciclo e Fonte Única de Verdade

**Data:** 2026-12-15  
**Status:** Aceito e implementado (Fase 5 — `v0.2.0`)  
**Referências:** `docs/PRODUCT_SPECIFICATION.md`, `docs/CURRICULUM_RESEARCH.md` (Seção 5), `docs/DATABASE.md`, `docs/ARCHITECTURE.md`

---

## Contexto

A Fase 5 transforma o módulo de Roadmaps da SOC Academy em um motor real de aprendizagem que controla 9 módulos (`M01`–`M09`), 39 tópicos (`1.1`–`9.5`), dependências intra e inter-módulos, cálculo de progresso, desbloqueio automático, CRUD administrativo, arquivamento lógico e duas visualizações (guiada e gráfica) além da projeção no Dashboard.

## Decisões Arquiteturais

### 1. Proteção Anti-Ciclo em Duas Camadas (Domínio TypeScript + Trigger PostgreSQL)
- **Domínio puro (`src/features/roadmaps/domain/dag.ts`):**
  - Detecção de ciclos via DFS em 3 cores (`detectCycle`), validação prévia de arestas (`validateEdgeAddition`) bloqueando auto-dependência, duplicatas, nós arquivados e ciclos transitivos, e ordenação topológica determinística de Kahn (`topologicalSortTopics`) com desempate por `modules.sort_order`, `topics.sort_order`, `topics.code` e `topics.id`.
- **Banco de dados (`public.validate_topic_dependency()`):**
  - Trigger `BEFORE INSERT OR UPDATE` em `public.topic_dependencies` executando CTE recursivo (`WITH RECURSIVE chain`) no PostgreSQL que rejeita qualquer ciclo ou auto-dependência com `SQLSTATE 23514`, além da constraint `topic_dependencies_no_self_loop` e unicidade `topic_dependencies_unique_edge`.
- **Motivo:** garante integridade do DAG mesmo diante de concorrência ou chamadas diretas ao banco, sem depender do frontend.

### 2. Fonte Única de Verdade (`RoadmapViewModel`)
- `buildRoadmapViewModel()` (`src/features/roadmaps/domain/progress.ts`) constrói um único modelo canônico consumido simultaneamente por:
  - Visualização Guiada (`GuidedRoadmapView`),
  - Visualização Gráfica interativa (`GraphRoadmapView` via `@xyflow/react`),
  - Painel compartilhado de detalhes (`TopicDetailPanel`),
  - Painel administrativo (`RoadmapManagementPanel`), e
  - Dashboard (`buildDashboardRoadmapSnapshot()`).
- **Fórmula única de progresso:** `calculateProgressPercent(completed, totalActive) = totalActive <= 0 ? 0 : Math.round((completed / totalActive) * 100)`, utilizada em todas as telas, excluindo tópicos e módulos com `archived_at IS NOT NULL`.

### 3. Autoridade de Estado no Servidor e Preparação para Fases 6 e 7
- O cliente nunca envia `status`, `activity_completed` ou `assessment_passed`.
- Toda mutação de estudo, critérios ou dependências dispara `syncRoadmapProgressStatuses()` no servidor, recalculando em ordem topológica o estado de todos os tópicos ativos (`locked`, `available`, `in_progress`, `awaiting_assessment`, `completed`) e propagando desbloqueios automaticamente.
- Quando `require_assessment = true` e `assessment_passed = false`, a conclusão teórica promove o tópico para `awaiting_assessment` (impedindo conclusão artificial antes da Fase 7).
- A **liberação manual** exige ação explícita, justificativa obrigatória (`>= 10` caracteres) e registra ator, timestamp e histórico imutável em `topic_progress.manual_unlock_audit`.

### 4. Visualização Gráfica Interativa Segura (`@xyflow/react`)
- O grafo renderiza colunas determinísticas por módulo (`M01`–`M09`) com zoom, pan, minimapa, fit view, legenda acessível dos 5 estados e destaque dinâmico da cadeia de pré-requisitos (`upstream`) e desbloqueios (`downstream`) do tópico selecionado.
- `nodesConnectable={false}` impede criação de ligações inválidas ou circulares pelo canvas; alterações estruturais e de dependências ocorrem nos formulários validados da aba separada `Gerenciar Estrutura`.

### 5. Arquivamento Lógico e Preservação de Histórico
- Nenhuma operação de CRUD realiza exclusão destrutiva em `roadmaps`, `modules`, `topics` ou `topic_progress` (`ON DELETE RESTRICT` nas FKs).
- Arquivar tópicos ou módulos verifica `validateArchiveTopic()` / `validateArchiveModule()`, bloqueando o arquivamento enquanto houver tópicos ativos dependentes e preservando 100% do histórico de progresso.

## Consequências

- **Positivas:** zero divergência entre visualização guiada, grafo e Dashboard; motor de domínio 100% testável sem React ou rede; trilha de auditoria clara e proteção estrutural contra regressões.
- **Limitações conscientes:** conteúdos teóricos, materiais da biblioteca, entregas práticas e banco de avaliações ficam reservados para as Fases 6 e 7; os Roadmaps 2 e 3 permanecem registrados como `planned` sem módulos ou tópicos inventados.
