# Guia de Desenvolvimento — SOC Academy

**Referência:** `SOC_Academy_Documento_Mestre_v1.0.pdf` (Seções 9, 10, 11 e 21)

---

## 1. Pré-requisitos e Ambiente Local

- **Node.js:** `>= 22.0.0` (versão padrão do projeto definida em `.nvmrc`: `24`).
- **npm:** `>= 10.0.0` (sempre utilizar `npm ci` para instalações reproduzíveis).
- **Git:** `2.x` com `init.defaultbranch=main`.

### Setup inicial

```bash
git clone https://github.com/JosueTrajano21/soc-academy.git
cd soc-academy
npm ci
cp .env.example .env.local
```

Preencha `.env.local` apenas localmente. Nunca versione `.env.local` nem exponha tokens ou o tópico privado do `ntfy` em commits, PRs, logs ou notificações.

## 2. Estratégia de Branches e Proteção da `main`

- `main`: branch principal estável, protegida pelo GitHub Repository Ruleset **`Protect main`** (`ID 29546561`).
- Branches curtas criadas sempre a partir de `main` atualizada:
  - `feature/<escopo>` — novas funcionalidades
  - `fix/<escopo>` — correções de defeitos ou segurança
  - `docs/<escopo>` — documentação e ADRs
  - `chore/<escopo>` — CI/CD, dependências, configuração e manutenção
- Não utilizar branch `develop` enquanto o fluxo individual não justificar.

## 3. Padrão de Commits (Conventional Commits)

Todo commit deve representar uma alteração lógica coesa utilizando um dos prefixos:

- `feat:` nova funcionalidade
- `fix:` correção de erro ou segurança (`fix(security): ...`)
- `docs:` alterações de documentação
- `test:` criação ou ajuste de testes
- `refactor:` refatoração sem alteração de comportamento
- `chore:` manutenção, configuração e dependências (`chore(deps): ...`)
- `ci:` alterações em pipelines de integração contínua

## 4. Fluxo de Desenvolvimento e Pull Requests

1. Atualizar `main`: `git checkout main && git pull origin main`
2. Criar branch curta: `git checkout -b <tipo>/<escopo>`
3. Implementar no escopo definido (sem misturar fases ou mudanças não relacionadas).
4. Executar todas as validações locais obrigatórias:
   ```bash
   npm run format:check
   npm run lint
   npm run typecheck
   npm run test:unit
   npm run build
   npm audit --audit-level=high
   ```
5. Revisar `git status` e `git diff` garantindo ausência de segredos ou arquivos indesejados.
6. Fazer commit seguindo Conventional Commits e `git push -u origin <branch>`.
7. Abrir Pull Request usando `.github/pull_request_template.md`, aguardar todos os checks do CI passarem e integrar na `main`.
8. Remover a branch temporária após o merge e atualizar `main` localmente.

## 5. Issues, Labels e Dependabot

- Tarefas relevantes devem ser registradas usando os templates em `.github/ISSUE_TEMPLATE/` (`feature.yml`, `bug.yml`, `chore.yml`).
- Labels padronizadas no repositório: `priority:P0..P3`, `phase:1..10`, `type:feature|bug|security|docs|chore`, `area:db|auth|ui|roadmap|ci`.
- O Dependabot (`.github/dependabot.yml`) monitora semanalmente atualizações de pacotes `npm` e `github-actions`, agrupando atualizações minor/patch em PRs limpos.

## 6. Integração Contínua (GitHub Actions)

O workflow `.github/workflows/ci.yml` executa automaticamente em Pull Requests e pushes para `main`:
- **`Quality & Build`:** `npm ci`, Prettier (`format:check`), ESLint (`lint`), TypeScript (`typecheck`), Vitest (`test:unit`) e build de produção (`next build`).
- **`Dependency Security`:** `npm audit --audit-level=high`.
- **`Notify Main CI`:** ao concluir o CI em `push` na `main`, envia resumo via `scripts/notify-ntfy.mjs` quando `NTFY_SERVER` e `NTFY_TOPIC` estiverem configurados em GitHub Secrets.

## 7. Migrations de Banco de Dados (A partir da Fase 3)

Nenhuma migration foi aplicada até a Fase 2. A partir da Fase 3, toda alteração estrutural no PostgreSQL/Supabase será registrada exclusivamente em arquivos versionados em `supabase/migrations/` no padrão oficial de timestamp do Supabase CLI, nunca por alteração manual não versionada em produção.

## 8. Notificações Operacionais (`ntfy`)

- O script `scripts/notify-ntfy.mjs` (`npm run notify`) lê `NTFY_SERVER`, `NTFY_TOPIC` (mínimo 16 caracteres aleatórios) e opcionalmente `NTFY_TOKEN` de variáveis de ambiente ou `.env.local`.
- O script bloqueia automaticamente qualquer envio cujo título ou corpo contenha o tópico ou token e mascara o tópico nos logs.
