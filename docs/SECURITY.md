# Segurança da Aplicação — SOC Academy

**Versão:** 1.3 (Roadmap v2 & Prontidão de Produção — `v0.4.0`)  
**Referência:** `SOC_Academy_Documento_Mestre_v1.0.pdf` (Seções 5.1 e 14), `docs/ADR/0005-public-https-private-access-hosting.md`, `docs/ADR/0006-educational-content-pilot-and-library.md` e `docs/DEPLOYMENT.md`

---

## 1. Modelo de Controle de Acesso (Conta Única Privada)

A SOC Academy é de uso estritamente individual e aplica **defesa em profundidade em 3 camadas**:

1. **Camada de Borda (`src/proxy.ts` + `src/lib/supabase/proxy.ts`):**
   - Intercepta todas as rotas protegidas no Next.js 16.
   - Valida a assinatura do JWT via `supabase.auth.getClaims()` (nunca `getSession()`), renova cookies SSR com segurança e aplica `Cache-Control: no-store, max-age=0` para impedir cache de sessões autenticadas em CDN/proxies.
   - Redireciona usuários não autenticados para `/login`.
   - Rotas públicas restritas exclusivamente a `/login`, `/auth/callback`, `/auth/confirm` e `/api/health`.
2. **Camada de Servidor (`src/lib/auth/session.ts` e `src/features/auth/actions.ts`):**
   - `requireAuthenticatedUser()` revalida a identidade diretamente contra o servidor Auth (`supabase.auth.getUser()`) e confirma a existência do registro correspondente em `public.profiles`.
   - Toda entrada de formulário é validada no servidor com `Zod` (`src/features/auth/schemas.ts`), incluindo política de senha forte (>= 10 caracteres, maiúscula, minúscula e número).
   - Endpoints `/auth/callback` e `/auth/confirm` aplicam `sanitizeNextPath()` para bloquear **Open Redirect (CWE-601)**.
   - Mensagens de erro em login e recuperação de senha são uniformes para evitar enumeração de contas ou vazamento de detalhes internos.
3. **Camada de Banco de Dados (PostgreSQL / Supabase):**
   - `private.authorized_accounts` + trigger `private.handle_new_user()` em `auth.users` bloqueiam na transação do banco qualquer tentativa de cadastro por e-mail não autorizado.
   - `REVOKE ALL` de `anon` + Row Level Security (`ENABLE ROW LEVEL SECURITY`) com políticas explícitas `TO authenticated` usando `(select auth.uid()) = id` / `user_id` em todas as 9 tabelas expostas em `public` (`profiles`, `roadmaps`, `modules`, `topics`, `topic_dependencies`, `topic_progress`, `topic_contents`, `resources` e `topic_resources`).
   - Proteção contra XSS em conteúdos educacionais e recursos: renderização Markdown via `react-markdown` sem `dangerouslySetInnerHTML`, sanitização de links (`http://`, `https://`, `#`, `/`) e constraint PostgreSQL `url ~ '^https?://'` em `public.resources`.

---

## 2. Gerenciamento de Segredos e Chaves

- `.env.local` é ignorado pelo `.gitignore` e nunca entra no controle de versão.
- `.env.example` contém exclusivamente placeholders sem valores reais.
- O cliente frontend utiliza apenas a **Publishable Key moderna** (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, formato `sb_publishable_*`), com trava em `src/lib/env.ts` que rejeita qualquer chave iniciada por `sb_secret_`.
- Nenhuma chave secreta (`SUPABASE_SECRET_KEY` ou `service_role`) é exposta no código, navegador, logs ou notificações.
- O canal `ntfy` usa tópico criptograficamente aleatório (160 bits de entropia) armazenado exclusivamente em `.env.local` e GitHub Actions Secrets, com mascaramento nos logs e bloqueio contra vazamento no texto das notificações.

---

## 3. Cabeçalhos HTTP e Proteção de Cadeia de Suprimentos

- `next.config.ts` desabilita `X-Powered-By` e aplica `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Strict-Transport-Security` (`max-age=63072000; includeSubDomains; preload`) e `Content-Security-Policy` restritiva (`default-src 'self'`, `connect-src 'self' https://*.supabase.co wss://*.supabase.co`, `frame-ancestors 'none'`, `object-src 'none'`, sem `unsafe-eval` em produção).
- Consulte `docs/DEPLOYMENT.md` para a validação obrigatória de segurança pós-deploy em HTTPS.
- Dependências travadas em `package-lock.json`, verificadas no CI via `npm audit --audit-level=high` e monitoradas pelo Dependabot (Vulnerability Alerts + Automated Security Fixes).

---

## 4. Endurecimento Complementar Recomendado no Dashboard do Supabase

Além das travas já aplicadas no PostgreSQL e no Next.js:
- No Dashboard do projeto `soc-academy` -> **Authentication -> Sign In / Providers**: manter **Allow new users to sign up** desabilitado e **Anonymous sign-ins** desabilitado como camada adicional de defesa.
- Habilitar **MFA (TOTP)** na conta única após definir a senha pessoal inicial.
- Configurar **Site URL** e **Redirect URLs** HTTPS de produção no Supabase Auth antes de qualquer publicação externa.
- Preservar a autenticação individual real em produção: nunca substituir login individual por senha compartilhada, nunca alterar `private.authorized_accounts` sem necessidade e nunca expor segredos no frontend (ver checklist completo em `docs/ADR/0005-public-https-private-access-hosting.md`).

---

## 5. Resposta a Incidentes e Rotação de Credenciais

Consulte o procedimento operacional em `docs/RUNBOOK/key-rotation.md`.
