# Guia de Implantação Web e Operação em Produção — SOC Academy

**Versão:** 1.1 (`v0.4.0` — Produção Ativa em `https://soc-academy-three.vercel.app`)  
**Decisão Arquitetural:** [docs/ADR/0005-public-https-private-access-hosting.md](./ADR/0005-public-https-private-access-hosting.md)

---

## 0. Estado Real da Implantação de Produção (2026-12-15)

| Propriedade | Valor Verificado |
| :--- | :--- |
| **URL Pública HTTPS** | `https://soc-academy-three.vercel.app` |
| **Projeto Vercel** | `soc-academy` (`prj_Rcje5qzOiEh9roZmOpn44V2fCw1U` · equipe `josue-dc6d` · plano `hobby` gratuito) |
| **Integração GitHub** | Ativa (`JosueTrajano21/soc-academy`, branch de produção `main`) |
| **Primeiro Deployment Validado** | `dpl_46ggFNoC5QQP7ce8aJE9WszpZB7z` · status **`READY`** · commit `8a51096` · duração `50s` |
| **Runtime e Região** | Next.js `16.5.1` · Node `24.x` · região `gru1` (São Paulo, co-localizada com Supabase `sa-east-1`) |
| **Proteção de Deployments** | `ssoProtection: preview` (previews protegidos pela Vercel; produção protegida pelo Auth/RLS próprio da SOC Academy) |
| **Validação Automatizada HTTPS** | `/api/health` (`200`, `0.4.0`), `/login` (`200`), 8 rotas privadas (`307 → /login` com `Cache-Control: no-store`), bloqueio de Open Redirect em `/auth/callback` e `/auth/confirm`, cabeçalhos `HSTS` + `CSP` (`upgrade-insecure-requests`, sem `unsafe-eval`), **0 erros de runtime** (`get_runtime_errors`) e responsividade mobile `390x844` / desktop `1280x800` sem overflow nem violações CSP. |
| **Validação Autenticada em Produção** | **Pendente de execução pessoal pelo responsável** (login com senha privada, recuperação de senha por e-mail, navegação autenticada em Dashboard/Roadmap/`SO2.1`/Biblioteca, persistência de progresso entre dispositivos e logout). |

---

## 1. Arquitetura de Hospedagem (Custo Zero, HTTPS Público, Acesso Privado)

| Camada | Serviço / Plano | Função |
| :--- | :--- | :--- |
| **Aplicação Web (Next.js 16 SSR)** | **Vercel Hobby** (Gratuito) | Hospedagem serverless/edge com HTTPS automático, deploy contínuo via GitHub (`main`) e preview por PR. |
| **Banco de Dados e Auth** | **Supabase Free** (`soc-academy`, `sa-east-1`) | PostgreSQL 17, RLS em 100% das tabelas públicas e trava de conta única `private.authorized_accounts`. |
| **CI/CD e Qualidade** | **GitHub Actions** + Ruleset `Protect main` | Gates obrigatórios `Quality & Build` e `Dependency Security` antes de qualquer merge em `main`. |

---

## 2. Pré-requisitos Antes do Primeiro Deploy

1. **Conta Vercel autenticada** vinculada ao repositório `JosueTrajano21/soc-academy` (sem alterar a visibilidade do repositório e sem contratar plano pago).
2. **Build e testes aprovados em `main`:**
   - `npm run format:check`
   - `npm run lint`
   - `npm run typecheck`
   - `npm run test:unit`
   - `npm run test:integration`
   - `npm run build`
   - `npm audit --audit-level=high`
3. **Migrations sincronizadas** no projeto Supabase dedicado `soc-academy` (`unohkjmnlddbharoebnz`).

---

## 3. Variáveis de Ambiente na Vercel (Production e Preview)

Configure **exclusivamente** no painel/CLI da Vercel (nunca commitar valores reais no Git):

| Variável | Escopo na Vercel | Obrigatória | Observação de Segurança |
| :--- | :--- | :---: | :--- |
| `NEXT_PUBLIC_APP_NAME` | Production / Preview | Sim | `SOC Academy` |
| `NEXT_PUBLIC_APP_URL` | Production | Sim | URL HTTPS definitiva da Vercel (ex.: `https://<projeto>.vercel.app`), usada em links de recuperação de senha. |
| `NEXT_PUBLIC_SUPABASE_URL` | Production / Preview | Sim | URL HTTPS do projeto dedicado `soc-academy`. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Production / Preview | Sim | Apenas Publishable Key (`sb_publishable_*`). Nunca inserir `sb_secret_*` ou `service_role`. |

> **Atenção:** `NTFY_SERVER` e `NTFY_TOPIC` permanecem restritos ao ambiente local e aos GitHub Actions Secrets — não são necessários no runtime da Vercel.

---

## 4. Configuração Obrigatória no Supabase Auth (URLs HTTPS)

Após a Vercel atribuir a URL pública HTTPS (`https://<projeto>.vercel.app`):

1. Acesse **Supabase Dashboard (`soc-academy`) → Authentication → URL Configuration**:
   - **Site URL:** `https://<projeto>.vercel.app`
   - **Redirect URLs:** adicionar explicitamente:
     - `https://<projeto>.vercel.app/auth/callback`
     - `https://<projeto>.vercel.app/auth/confirm`
     - `http://localhost:3000/auth/callback` (preservar desenvolvimento local)
     - `http://localhost:3000/auth/confirm`
2. Em **Authentication → Sign In / Providers**:
   - Manter **Allow new users to sign up** desabilitado.
   - Manter **Anonymous sign-ins** desabilitado.
   - Recomenda-se habilitar **MFA (TOTP)** na conta única do responsável.

---

## 5. Cabeçalhos de Segurança HTTP Aplicados (`next.config.ts`)

Em produção, todas as respostas HTTP servem automaticamente:
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `Content-Security-Policy`: `default-src 'self'`, `script-src 'self' 'unsafe-inline'` (sem `unsafe-eval`), `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob:`, `font-src 'self' data:`, `connect-src 'self' https://*.supabase.co wss://*.supabase.co`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, `object-src 'none'` e `upgrade-insecure-requests` (em produção Vercel).
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `X-Powered-By` removido (`poweredByHeader: false`).

---

## 6. Checklist Obrigatório de Validação Pós-Deploy em Produção

O deploy só deve ser considerado concluído após validar **todos** os itens abaixo na URL pública HTTPS:

1. **Saúde da aplicação:** `GET https://<projeto>.vercel.app/api/health` retorna `HTTP 200` com `Cache-Control: no-store` e cabeçalhos de segurança.
2. **Isolamento de rotas privadas (sem sessão):** acesso anônimo a `/`, `/roadmap`, `/trilhas`, `/cursos`, `/biblioteca`, `/estudos/m01-arquitetura-so-processos-memoria-permissoes`, `/configuracoes` e `/recursos` redireciona com `307` para `/login` sem vazar dados no HTML.
3. **Autenticação da conta única:** login real com `josuedev.trajano@gmail.com` estabelece sessão SSR segura com cookies `HttpOnly`/`Secure`.
4. **Bloqueio de cadastro não autorizado:** tentativa de `signUp` com outro e-mail continua rejeitada pelo banco (`private.authorized_accounts`) e pelo Auth.
5. **Persistência entre dispositivos:** marcar/reverter progresso em um dispositivo reflete imediatamente em outro (ex.: desktop e smartphone).
6. **Recuperação de senha:** fluxo `/login` → e-mail → `/auth/confirm` → `/auth/update-password` funciona no domínio HTTPS sem Open Redirect.
7. **Logout completo:** `/auth/signout` encerra a sessão e volta a bloquear o acesso privado.
8. **Experiência responsiva:** verificar Dashboard, Roadmap (Guiada + Mapa), `/estudos/[slug]`, `/biblioteca` e `/configuracoes` em viewport mobile (`390px`) e desktop sem erros no console/CSP.

---

## 7. Limites Gratuitos e Rollback

- **Controle de custo zero:** permanecer no plano **Vercel Hobby** (sem upgrade automático) e **Supabase Free** (lembrar que projetos Supabase Free pausam após 7 dias sem tráfego — basta restaurar pelo painel ou manter estudo ativo).
- **Rollback imediato:** na Vercel, promover o deployment anterior estável em um clique; no GitHub, reverter o commit/PR via Pull Request na `main`. Nunca executar operações destrutivas no banco sem backup prévio.
