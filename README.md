# SOC Academy

Plataforma web privada, de uso individual, destinada à organização, execução e acompanhamento de uma jornada estruturada de formação em cibersegurança defensiva e operações de SOC (Security Operations Center).

> **Estado atual:** Roadmap v2 Progressivo e Prontidão de Produção (`v0.4.0`). Currículo consolidado em **7 Grandes Etapas (`E01`–`E07`) e 43 tópicos** (Computação + Infraestrutura + SOC N1) com 100% dos dados preservados (tópico piloto publicado `SO2.1`, 25 recursos verificados em `/biblioteca` e 35 vínculos N:N), nova experiência visual progressiva (Espinha Dorsal Guiada + Mapa Macro em 2 níveis com redução transitiva + Foco por Etapa em React Flow), cabeçalhos de segurança `HSTS` + `CSP` e guia de publicação zero-cost (`docs/DEPLOYMENT.md`). Atividades, laboratórios e avaliações entram na Fase 7.

## Pré-requisitos

- **Node.js:** `>= 22.0.0` (recomendado `24.x`, definido em `.nvmrc`)
- **npm:** `>= 10.0.0`
- **Git:** `2.x`

## Instalação e Execução Local

1. Clone o repositório privado:
   ```bash
   git clone https://github.com/JosueTrajano21/soc-academy.git
   cd soc-academy
   ```
2. Instale as dependências com lockfile determinístico:
   ```bash
   npm ci
   ```
3. Crie o arquivo `.env.local` a partir do modelo:
   ```bash
   cp .env.example .env.local
   ```
4. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
5. Acesse `http://localhost:3000` (e o endpoint de verificação `http://localhost:3000/api/health`).

## Variáveis de Ambiente

Consulte `.env.example` para a lista atualizada de chaves. Nunca versione `.env.local` nem insira segredos reais no repositório.

| Variável | Escopo | Finalidade |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_NAME` | Pública | Nome exibido na aplicação (`SOC Academy`). |
| `NEXT_PUBLIC_APP_URL` | Pública | URL base da aplicação no ambiente atual. |
| `NEXT_PUBLIC_SUPABASE_URL` | Pública | URL da API do projeto Supabase dedicado `soc-academy`. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Pública | Publishable Key moderna (`sb_publishable_*`); chaves `sb_secret_*` são rejeitadas. |
| `NTFY_SERVER` | Servidor / CLI | URL do servidor `ntfy` para notificações operacionais. |
| `NTFY_TOPIC` | Servidor / CLI | Tópico longo, aleatório e não previsível (mín. 16 chars; nunca versionar nem expor em notificações/logs). |
| `NTFY_TOKEN` | Servidor / CLI *(opcional)* | Bearer token caso o tópico/servidor utilize autenticação. |

## Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Executa o servidor de desenvolvimento Next.js. |
| `npm run build` | Gera o build de produção. |
| `npm run start` | Inicia o servidor de produção após o build. |
| `npm run lint` | Executa análise estática com ESLint. |
| `npm run format` | Formata os arquivos com Prettier. |
| `npm run format:check` | Verifica conformidade de formatação sem alterar arquivos. |
| `npm run typecheck` | Executa verificação de tipos TypeScript (`tsc --noEmit`). |
| `npm run test:unit` | Executa a suíte de testes unitários com Vitest (`tests/unit/`). |
| `npm run test:integration` | Executa a suíte de testes de integração/RLS contra o Supabase (`tests/integration/`). |
| `npm run test:watch` | Executa Vitest em modo watch para desenvolvimento local. |
| `npm run docs:guide` | Regenera `docs/project-guide/index.html` a partir de `docs/PROJECT_CONTEXT.md`. |
| `npm run notify -- --title "..." --message "..."` | Envia resumo operacional ao tópico configurado no `ntfy`. |

## Testes, CI e Deploy

- **Testes unitários (Vitest):** configurados em `tests/unit/` e executados automaticamente no CI (`.github/workflows/ci.yml`). Consulte [docs/TESTING.md](./docs/TESTING.md).
- **Testes de integração/RLS e E2E (Playwright):** previstos para as Fases 3–9.
- **Deploy (Vercel Hobby + Supabase Free — Custo Zero):** disponibilização pública em HTTPS com acesso estritamente privado à conta única autorizada e deploy contínuo via `main`, conforme decisão permanente em [docs/ADR/0005-public-https-private-access-hosting.md](./docs/ADR/0005-public-https-private-access-hosting.md) e procedimento operacional em [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).

## Governança e Proteção da Branch `main`

A branch `main` é protegida no GitHub pelo Ruleset ativo **`Protect main`** (`ID 29546561`), com restrição contra deleção, bloqueio de force push, exigência de Pull Request antes do merge (`required_approving_review_count = 0` para mantenedor único) e **status checks obrigatórios do GitHub Actions** (`Quality & Build` e `Dependency Security`, com política `strict` exigindo branch atualizada).

## Documentação Técnica

- [docs/PROJECT_CONTEXT.md](./docs/PROJECT_CONTEXT.md) — **Memória Central do Projeto:** visão, objetivos, filosofia pedagógica, currículo oficial (7 etapas / 43 tópicos), preferências, arquitetura, histórico, auditoria técnica e pendências priorizadas (`P0`–`P3`).
- [docs/project-guide/index.html](./docs/project-guide/index.html) — **Portal HTML Navegável Offline:** versão interativa com tema escuro, sidebar recolhível, busca instantânea (`Ctrl+K`), índice lateral e breadcrumbs, gerada diretamente de `docs/PROJECT_CONTEXT.md`.
- [CHANGELOG.md](./CHANGELOG.md) — Histórico de alterações por versão SemVer.
- [docs/PRODUCT_SPECIFICATION.md](./docs/PRODUCT_SPECIFICATION.md) — Especificação do produto, módulos e regras de negócio.
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Arquitetura em camadas, separação de responsabilidades e estado real de implementação.
- [docs/CURRICULUM_RESEARCH.md](./docs/CURRICULUM_RESEARCH.md) — Pesquisa pedagógica, comparação de plataformas e arquitetura dos roadmaps SOC N1/Júnior.
- [docs/DEVELOPMENT_GUIDE.md](./docs/DEVELOPMENT_GUIDE.md) — Setup local, fluxo de branches/PRs, Conventional Commits, CI e Dependabot.
- [docs/TESTING.md](./docs/TESTING.md) — Estratégia de testes, comandos e cenários cobertos.
- [docs/DATABASE.md](./docs/DATABASE.md) — Esquemas, tabela `profiles`, políticas RLS e histórico de migrations.
- [docs/SECURITY.md](./docs/SECURITY.md) — Autenticação SSR em 3 camadas, trava de conta única e gestão de segredos.
- [docs/RUNBOOK/key-rotation.md](./docs/RUNBOOK/key-rotation.md) — Procedimento operacional de rotação de chaves e revogação de sessões.
- [docs/ADR/0001-stack-and-architecture.md](./docs/ADR/0001-stack-and-architecture.md) — Decisões arquiteturais fundacionais.
- [docs/ADR/0002-branch-protection-ruleset.md](./docs/ADR/0002-branch-protection-ruleset.md) — Configuração verificada do Ruleset `Protect main` no GitHub.
- [docs/ADR/0003-design-system-and-official-ui.md](./docs/ADR/0003-design-system-and-official-ui.md) — Design System, tokens semânticos e arquitetura da interface oficial.
- [docs/ADR/0004-roadmap-engine-and-dag.md](./docs/ADR/0004-roadmap-engine-and-dag.md) — Motor de roadmaps, DAG anti-ciclo, fonte única de verdade e arquivamento lógico.
- [docs/ADR/0005-public-https-private-access-hosting.md](./docs/ADR/0005-public-https-private-access-hosting.md) — Requisito permanente de disponibilização pública em HTTPS com acesso privado e custo inicial zero (Vercel Hobby + Supabase Free).
- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) — Guia operacional de deploy HTTPS privado (Vercel Hobby + Supabase Free) e checklist de validação.
- [docs/ADR/0006-educational-content-pilot-and-library.md](./docs/ADR/0006-educational-content-pilot-and-library.md) — Conteúdo educacional versionado, estratégia de tópico piloto, Markdown seguro anti-XSS e Biblioteca de Recursos.
- [docs/ADR/0007-roadmap-v2-progressive-curriculum.md](./docs/ADR/0007-roadmap-v2-progressive-curriculum.md) — Reorganização curricular para 7 Grandes Etapas / 43 tópicos, mapeamento completo e UX progressiva do Roadmap.
