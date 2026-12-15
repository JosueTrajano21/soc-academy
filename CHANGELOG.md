# Changelog

Todas as alterações relevantes da SOC Academy são registradas neste arquivo.
O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o versionamento adota [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Unreleased]

### Added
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
