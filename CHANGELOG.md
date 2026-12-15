# Changelog

Todas as alterações relevantes da SOC Academy são registradas neste arquivo.
O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o versionamento adota [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Unreleased]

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
