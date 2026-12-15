# Runbook — Rotação de Chaves, Credenciais e Revogação de Sessões

**Escopo:** Supabase Publishable/Secret Keys, senha da conta única, GitHub Secrets e tópico `ntfy`.

---

## 1. Quando Executar

- Suspeita ou confirmação de exposição de chave, token, senha ou nome do tópico `ntfy`.
- Rotação preventiva periódica (recomendado a cada 6 meses).

## 2. Rotação da Publishable Key do Supabase

1. No Supabase Dashboard do projeto `soc-academy`, acesse **Project Settings -> API Keys**.
2. Crie uma nova **Publishable Key** (`sb_publishable_*`).
3. Atualize `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` em:
   - `.env.local` (desenvolvimento local)
   - Variáveis de ambiente da Vercel (Preview e Production, a partir da Fase 10)
4. Valide o acesso e o funcionamento de login/consultas.
5. Desabilite e revogue a Publishable Key antiga no Supabase Dashboard.

## 3. Comprometimento da Conta Única / Sessão

1. Acesse `/login`, utilize o fluxo **"Definir ou recuperar senha por e-mail"** e escolha uma nova senha forte única (armazenada em cofre de senhas).
2. No Supabase Dashboard (**Authentication -> Users**), encerre/revogue sessões ativas da conta se houver suspeita de sessão sequestrada.
3. Revise os logs de autenticação em **Supabase -> Logs -> Auth**.

## 4. Rotação do Tópico `ntfy`

1. Gere um novo tópico aleatório com >= 160 bits de entropia (sem imprimir em logs compartilhados) e grave exclusivamente em `.env.local`:
   ```bash
   node -e "const crypto=require('node:crypto'), fs=require('node:fs'); const t='soc-academy-'+crypto.randomBytes(20).toString('hex'); const raw=fs.readFileSync('.env.local','utf8').replace(/^NTFY_TOPIC=.*$/m,'NTFY_TOPIC='+t); fs.writeFileSync('.env.local',raw,'utf8'); console.log('Rotated:', t.length);"
   ```
2. Atualize o secret `NTFY_TOPIC` em **GitHub -> Settings -> Secrets and variables -> Actions**.
3. Atualize a inscrição no aplicativo `ntfy` lendo o novo valor localmente de `.env.local` e remova a inscrição do tópico antigo.
4. Execute `npm run notify -- --title "Teste pos-rotacao" --message "Canal rotacionado"` e confirme o recebimento.
