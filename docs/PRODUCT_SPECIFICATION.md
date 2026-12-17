# Especificação do Produto — SOC Academy

**Referência normativa:** `SOC_Academy_Documento_Mestre_v1.0.pdf` (DMP v1.0) e ADRs `0001`–`0008`  
**Estado de implementação:** `v0.7.0` publicado em produção (`https://soc-academy-three.vercel.app`) — Fundação, CI/CD, Supabase/Auth, Design System/Dashboard, Motor de Roadmaps v2 progressivo (7 Grandes Etapas `E01`–`E07` / 43 tópicos), **5 cursos modulares publicados somando 38 lições sequenciais (`F1.1`–`F1.4` + `SO2.1`)** com mídia técnica real, Biblioteca (51 recursos oficiais / 68 vínculos), **Fase 7 — Motor de Avaliações, Laboratórios Práticos e Storage Privado de Evidências (`/avaliacoes`, `/avaliacoes/provas/[slug]`, `/avaliacoes/laboratorios/[slug]`, piloto duplo `F1.1` + `SO2.1`, correção server-side e integração total ao DAG)** e **Busca Global Real (`Ctrl + K` / `GET /api/search`)**. Fases 8 a 10 (Diário de Estudos, E2E/Hardening final e Backup/Recuperação) permanecem planejadas em sequência incremental.

---

## 1. Propósito e Público

A **SOC Academy** é uma plataforma web **privada, de uso individual**, projetada para estruturar, executar e mensurar uma jornada de formação técnica em cibersegurança defensiva (foco inicial: Analista de SOC N1 / Blue Team Júnior / Monitoramento e Resposta a Incidentes).

- Sem cadastro público, múltiplos alunos, turmas, rankings ou compartilhamento público de progresso.
- Acesso protegido por autenticação obrigatória e isolamento no banco de dados via Row Level Security (RLS).

## 2. Escopo Funcional Oficial (MVP)

| Módulo | Escopo Funcional | Fase Prevista |
| :--- | :--- | :--- |
| **Autenticação e Conta** | Acesso privado via Supabase Auth (signups públicos desabilitados), proteção de rotas no servidor e logout seguro. | Fase 3 |
| **Configurações** | Atualização de perfil, preferências de interface e gestão de conta/dados. | Fase 4 |
| **Roadmaps** | CRUD, ordenação e arquivamento lógico de trilhas, etapas e tópicos; pré-requisitos com bloqueio automático e proteção anti-ciclo (DAG); visualizações **guiada progressiva (espinha dorsal)** e **mapa em 2 níveis (macro + foco React Flow)** sincronizadas (`v0.4.0` — 7 etapas / 43 tópicos). | Fase 5 + Roadmap v2 (`v0.4.0`) |
| **Estudos** | Visão Geral do curso (`/estudos/[slug]`) com Sumário vertical ordenado de lições + Leitor dedicado de lição individual (`/estudos/[slug]/[lessonSlug]`) com fotografias técnicas reais licenciadas, diagramas SVG em Dark Mode, logs/comandos copiáveis, pontos-chave e conclusão explícita integrada ao Roadmap. **Estado editorial (`v0.6.0`):** **5 cursos modulares publicados somando 38 lições** (`F1.1` [10 lições incluindo NIST SP 800-88 Rev. 2], `F1.2` [7], `F1.3` [7], `F1.4` [7] e `SO2.1` [7 preservando o piloto aprovado]); demais 38 tópicos permanecem em produção incremental por etapa. | Fase 6 (`v0.3.0`) + Etapa E01 (`v0.5.0`) + Modularização (`v0.6.0`) |
| **Biblioteca** | Cadastro de documentações, cursos, vídeos, artigos, livros, ferramentas, repositórios e laboratórios externos, com pesquisa, filtros e associação N:N a tópicos. | Fase 6 |
| **Laboratórios e Atividades** | Roteiros estruturados (objetivo, cenário, pré-requisitos, ferramentas, procedimentos, desafio, critérios), registro de entregas/revisão auditável e upload de evidências privadas no bucket `activity-evidences` (magic bytes + URLs assinadas anti-IDOR). Sem execução de VMs dentro da plataforma no MVP. Pilotos publicados em `F1.1` e `SO2.1`. | Fase 7 (`v0.7.0`) |
| **Avaliações** | Questões de múltipla escolha e verdadeiro/falso com correção automática exclusivamente no servidor, gabarito isolado antes do envio, nota mínima configurável (padrão 70%), histórico imutável de tentativas (trigger PostgreSQL) e explicações pós-envio integradas ao desbloqueio DAG. Pilotos publicados em `F1.1` e `SO2.1` (16 questões / 56 alternativas). | Fase 7 (`v0.7.0`) |
| **Diário de Estudos** | Registro histórico de sessões (data, duração, trilha/módulo/tópico, conteúdo estudado, atividades, dificuldades e próximos passos). | Fase 8 |
| **Dashboard (Início)** | Progresso geral, indicadores reais, destaque do Roadmap Principal, próxima atividade, resumo semanal, atividades recentes e próximos passos/revisões, todos derivados de dados persistidos. | Fases 4 e 8 |

> **Fora do MVP:** Tutor IA contextual (previsto para evolução futura sobre a base estruturada de conteúdos e histórico).

## 3. Regras de Negócio Invariantes

1. **Hierarquia:** `Roadmap -> Módulos -> Tópicos -> Conteúdos, Atividades/Laboratórios e Avaliações`.
2. **Estados de tópico:** `locked` (bloqueado), `available` (disponível), `in_progress` (em andamento), `awaiting_assessment` (aguardando avaliação) e `completed` (concluído).
3. **Pré-requisitos:** pré-requisitos não concluídos mantêm o tópico bloqueado; concluir um pré-requisito recalcula e atualiza automaticamente a disponibilidade; dependências circulares são proibidas; eventual liberação manual deve ser registrada.
4. **Critérios de conclusão:** um tópico só é concluído quando todos os critérios obrigatórios configurados (estudo teórico, atividade prática obrigatória e aprovação em avaliação obrigatória) forem satisfeitos.
5. **Cálculo de progresso:** `Progresso = (tópicos concluídos / total de tópicos ativos) × 100`. Tópicos arquivados não entram no cálculo. Módulos e roadmaps permanecem sincronizados.
6. **Preservação de histórico:** tentativas de avaliação, entregas de atividades e sessões do diário são preservadas; editar conteúdo de um tópico não apaga o histórico de aprendizagem.

## 4. Diretrizes Visuais e de Experiência

- **Referência Visual Oficial vinculante:** a interface da SOC Academy deve manter rigorosamente a linguagem visual, a estrutura de layout (sidebar fixa, busca `Ctrl + K` no cabeçalho, indicadores superiores, destaque central ao Roadmap Principal, lateral direita e região inferior) e a paleta Dark Mode (grafite, preto, azul-marinho, azul de destaque e detalhes discretos em verde e amarelo) da imagem de referência aprovada pelo responsável, sem substituir por templates genéricos nem exibir dados fictícios.
- Responsividade completa priorizando desktop sem prejudicar notebook, tablet e smartphone, com contraste acessível e navegação por teclado.

## 5. Requisito Permanente de Disponibilização Web (HTTPS Público com Acesso Privado)

- **Acesso multiplataforma sem dependência de máquina local:** a SOC Academy deve ser publicada em endereço **HTTPS público** para uso contínuo a partir de qualquer local ou dispositivo (casa, trabalho, faculdade e celular), mantendo sincronização real de dados e progresso em nuvem.
- **Acesso estritamente privado:** somente a conta única autorizada do responsável pode autenticar-se; cadastros públicos e acesso anônimo permanecem bloqueados em borda, servidor e banco de dados (RLS), sendo vedado substituir a autenticação individual por senha compartilhada.
- **Infraestrutura preferencial de custo inicial zero:** **Vercel Hobby** (Next.js) + **Supabase Free** (PostgreSQL/Auth/Storage) + **GitHub Actions / integração Git** (deploy automático a partir da `main`), sem administração de VPS e sem contratação de domínio ou plano pago sem autorização explícita.
- **Alinhamento de fases:** a publicação definitiva com monitoramento, backup e recuperação permanece prevista na **Fase 10** (com possibilidade de deploy inicial controlado sob autorização explícita do responsável). Detalhes normativos e checklist completo estão formalizados em `docs/ADR/0005-public-https-private-access-hosting.md`.
