# ADR 0005 — Disponibilização Pública em HTTPS com Acesso Privado e Custo Inicial Zero

**Data:** 2026-12-15  
**Status:** Aceito — Decisão Arquitetural Permanente  
**Referências:** `SOC_Academy_Documento_Mestre_v1.0.pdf` (Seções 14, 15, 16 e 20), `docs/PRODUCT_SPECIFICATION.md`, `docs/ARCHITECTURE.md`, `docs/SECURITY.md`

---

## 1. Contexto e Requisito Permanente

A SOC Academy não se destina a uso exclusivo em `localhost`. O responsável pelo projeto precisa acessar continuamente a plataforma a partir de múltiplos locais e dispositivos — casa, trabalho, faculdade, smartphone ou outros computadores — por meio de um endereço web **HTTPS público**, mantendo sincronização real do progresso e dos estudos sem depender de um computador doméstico ligado.

Ao mesmo tempo, a plataforma permanece **estritamente privada e individual**: apenas a conta única autorizada do responsável pode autenticar-se e acessar qualquer recurso ou dado.

---

## 2. Decisão de Infraestrutura (Custo Inicial Zero)

Adota-se como arquitetura permanente de hospedagem e entrega contínua:

| Camada | Serviço Preferencial | Papel Arquitetural | Justificativa Técnica |
| :--- | :--- | :--- | :--- |
| **Aplicação Web (Frontend + SSR + Server Actions)** | **Vercel (Plano Hobby — Gratuito)** | Hospedagem serverless Next.js com HTTPS automático, subdomínio gratuito (`.vercel.app`) e deploy contínuo a partir da branch `main`. | Suporte nativo de primeira classe ao Next.js 16 (App Router, Turbopack, `src/proxy.ts` e Server Actions) sem adaptadores extras nem migração arquitetural; compatível com uso pessoal não comercial sem custo. |
| **Banco de Dados, Auth e Storage** | **Supabase (Plano Free)** | PostgreSQL 17 gerenciado (`soc-academy`, `sa-east-1`), Supabase Auth com conta única e Storage privado (Fase 7). | Já provisionado e validado desde a Fase 3, garantindo persistência em nuvem entre dispositivos sob RLS. |
| **CI/CD e Versionamento** | **GitHub + GitHub Actions + Integração Git** | Quality gates (`Quality & Build`, `Dependency Security`), Ruleset `Protect main` e gatilho de deploy automático somente após merge na `main`. | Mantém governança única e impede publicação de código não validado. |

### Alternativas Avaliadas e Restrições
- **Netlify (Plano Free):** reconhecida como alternativa viável de contingência, mas **não deve haver migração** sem justificativa técnica concreta (exige adaptador externo para Next.js 16).
- **VPS / Administração de Servidor Próprio:** explicitamente descartada neste estágio para evitar custo operacional, administração de SO/patches e risco de cobrança.
- **Política de Custo Zero:** nenhuma contratação de domínio pago, VPS, plano pago ou recurso com cobrança automática pode ser realizada sem autorização explícita do responsável.

---

## 3. Requisitos Obrigatórios de Segurança para Exposição Pública

A exposição de um endereço HTTPS na internet exige preservação integral e validação contínua do modelo de defesa em profundidade da Fase 3:

1. **Conta única autorizada:** somente a conta registrada em `private.authorized_accounts` pode entrar na plataforma; a lista de contas autorizadas não deve ser alterada sem necessidade.
2. **Bloqueio de cadastros públicos:** `private.handle_new_user()` no PostgreSQL e configuração do Supabase Auth devem manter cadastros públicos e logins anônimos bloqueados.
3. **Autenticação individual real:** é proibido substituir a autenticação individual (Supabase Auth + sessões SSR) por senha compartilhada ou proteção básica simplificada.
4. **Proteção server-side em todas as rotas privadas:** `src/proxy.ts` (`getClaims()` + `Cache-Control: no-store`) e `requireAuthenticatedUser()` (`getUser()`) permanecem obrigatórios em toda rota autenticada e Server Action.
5. **RLS em 100% das tabelas públicas:** todas as tabelas expostas no schema `public` permanecem isoladas por Row Level Security.
6. **Zero exposição de segredos:** apenas variáveis públicas (`NEXT_PUBLIC_*`, incluindo `sb_publishable_*`) podem ser enviadas ao cliente; chaves secretas, tokens `ntfy` e credenciais administrativas nunca podem entrar no frontend, repositório ou logs.

---

## 4. Checklist Normativo de Publicação (Implantação Web)

Quando o deploy de produção for executado, deverão ser cumpridos e evidenciados:

1. Provisionamento no subdomínio gratuito HTTPS fornecido pela Vercel (`.vercel.app`), sem aquisição de domínio pago sem autorização.
2. Configuração restrita das variáveis de ambiente de produção (`NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
3. Atualização da **Site URL** e **Redirect URLs** no Supabase Auth para o endereço HTTPS de produção.
4. Validação real em produção de: login da conta autorizada, bloqueio de conta não autorizada, proteção de rotas privadas, recuperação de senha, logout e persistência de dados/progresso entre dispositivos (desktop e mobile).
5. Ativação de deploy contínuo automático vinculado à branch protegida `main` (somente após aprovação dos checks do GitHub Actions).
6. Verificação dos limites dos planos gratuitos (Vercel Hobby e Supabase Free, incluindo a política de pausa após 7 dias sem atividade no Supabase Free) com garantia de ausência de cobrança automática.
7. Consolidação de monitoramento básico (`/api/health`), cabeçalhos de segurança (`CSP` e `HSTS`), backup e estratégia de recuperação (`docs/DEPLOYMENT.md` e `docs/BACKUP_AND_RECOVERY.md`).

---

## 5. Posicionamento no Cronograma de Fases

- **Planejamento oficial preservado:** a publicação completa de produção com hardening de segurança (`Fase 9`), backup, testes de restauração e runbooks operacionais permanece na **Fase 10 — Backup, recuperação e publicação**.
- **Antecipação controlada (opcional e sujeita à aprovação explícita):** como a aplicação já entrega valor funcional a partir da Fase 5/6 e já possui autenticação em 3 camadas sob RLS, o responsável pode optar por autorizar um **deploy inicial controlado na Vercel Hobby** antes da Fase 10 (por exemplo, após concluir a Fase 6 — Conteúdo e Biblioteca), desde que cumprido o checklist mínimo de segurança (itens 1–6 da Seção 4) e preservado integralmente o escopo das Fases 6 a 10 sem pular testes, hardening ou backup.
- **Restrição operacional:** nenhum deploy de produção é executado sem validação prévia e autorização explícita do responsável.
