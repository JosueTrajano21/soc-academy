# ADR 0006 — Conteúdo Educacional Versionado, Tópico Piloto e Biblioteca de Recursos

**Data:** 2026-12-15  
**Status:** Aceito e implementado (Fase 6 — `v0.3.0`)  
**Referências:** `docs/PRODUCT_SPECIFICATION.md`, `docs/CURRICULUM_RESEARCH.md`, `docs/DATABASE.md`, `docs/ADR/0001-stack-and-architecture.md`, `docs/ADR/0004-roadmap-engine-and-dag.md`

---

## Contexto

A Fase 6 introduz a camada de estudo técnico aprofundado e a Biblioteca curada de recursos da SOC Academy, conectadas diretamente ao Motor de Roadmaps da Fase 5 sem duplicar dados de currículo ou progresso e sem escalar prematuramente os 39 tópicos antes da validação qualitativa de um tópico piloto.

## Decisões Arquiteturais

### 1. Estratégia Editorial: Tópico Piloto (`1.1`) Primeiro
- Selecionado o tópico **`1.1 — Arquitetura de SO, Processos, Memória e Permissões`** (`M01`) como tópico piloto por ser o ponto de entrada disponível (`status = 'available'`) do Roadmap Principal e fundamentar diretamente telemetria Windows/Sysmon/Linux (`4.2`, `4.4`, `4.5`), Windows Internals (`1.3`), Active Directory (`1.4`) e técnicas adversariais em memória (`7.3`).
- Os demais 38 tópicos permanecem sem conteúdo fictício, apresentando estado honesto `"Conteúdo editorial em preparação"` quando acessados, com acesso ao objetivo oficial do Roadmap, pré-requisitos e recursos já catalogados na Biblioteca.

### 2. Ciclo de Publicação Explícito e Versionado (`public.topic_contents`)
- Um registro em `topic_contents` só é tratado como conteúdo publicado quando satisfaz simultaneamente: `status = 'published'`, `published_at IS NOT NULL`, `archived_at IS NULL` e corpo mínimo (`>= 100` caracteres), regra aplicada em duas camadas: constraints PostgreSQL e função de domínio `isContentPublished()`.
- Edições e novas publicações incrementam `version` e arquivam versões via `archived_at` sem alterar `public.topic_progress`, preservando integralmente o histórico de aprendizagem.

### 3. Renderização Markdown Segura (Zero XSS)
- Instaladas sob demanda `react-markdown` e `remark-gfm` (zero vulnerabilidades em `npm audit`), renderizando Markdown estruturado exclusivamente como elementos React sem `dangerouslySetInnerHTML` e sem HTML bruto.
- Links são validados por allowlist estrita (`sanitizeMarkdownHref` e `sanitizeExternalUrl`), bloqueando `javascript:`, `data:` e `vbscript:`.
- `extractTableOfContents()` extrai cabeçalhos `##`/`###` ignorando comentários dentro de blocos de código cercados, gerando índice lateral sincronizado com âncoras determinísticas.

### 4. Reutilização Integral do Motor de Progresso da Fase 5
- Nenhum segundo sistema de progresso foi criado. A conclusão e reabertura do estudo teórico em `/estudos/[slug]` invocam diretamente `startTopicAction` e `toggleTheoryCompletionAction` (`src/features/roadmaps/actions.ts`), respeitando pré-requisitos, critérios de atividade/avaliação da Fase 7 e propagando atualizações para `/roadmap`, `/cursos` e Dashboard (`/`).
- Abrir ou ler uma página de conteúdo nunca conclui o tópico automaticamente.

### 5. Biblioteca Curada (`public.resources` + `public.topic_resources`) Separada de `/recursos`
- `/biblioteca` oferece acervo persistido sob RLS com 7 categorias oficiais, 25 recursos verificados (HTTP 200), pesquisa, filtros combinados (categoria, tipo, nível, tópico, fontes oficiais), associação N:N com tópicos e painel administrativo separado (`Gerenciar Biblioteca`).
- A rota `/recursos` da Fase 4 permanece preservada sem alterações como diretório estático rápido.

## Consequências

- **Positivas:** estrutura pronta para escalar os demais 38 tópicos sem mudanças arquiteturais após aprovação editorial do piloto; segurança consistente (RLS em 9 tabelas + proteção XSS); leitura confortável com índice lateral, tabelas, diagramas, comandos explicados e referências verificadas.
- **Limitações conscientes:** laboratórios interativos, submissão de atividades, banco de questões e avaliações permanecem reservados à Fase 7; Diário de Estudos à Fase 8; e deploy de produção na Vercel permanece pendente de autorização expressa (ADR 0005).
