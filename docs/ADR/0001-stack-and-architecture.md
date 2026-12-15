# ADR-0001 — Stack Tecnológica, Topologia de Ambientes e Diretrizes Fundacionais

- **Status:** Aprovada
- **Data:** 2026-12-14
- **Responsável:** Josué Trajano

## Contexto

O projeto SOC Academy inicia em estado greenfield, com o objetivo de construir uma plataforma web privada, segura, sustentável e documentada para formação pessoal em cibersegurança defensiva, orientada pelo Documento Mestre v1.0.

Durante o diagnóstico do ambiente local (Windows + PowerShell 5.1), verificou-se:
- `Node.js v24.21.0`, `npm 12.2.3` e `git 2.53.0` instalados.
- Ausência de Docker Desktop local.
- Existência de 1 projeto Supabase ativo na conta conectada pertencente a outro sistema, não devendo ser reutilizado.

## Decisões

1. **Framework e Runtime:** Adotar **Next.js 16 (App Router)**, **React 19**, **TypeScript em modo `strict`** e **Tailwind CSS v4**, com `npm` como gerenciador de pacotes oficial (`package-lock.json` commitado e `.nvmrc` fixado em Node 24).
2. **Arquitetura:** Monólito modular em camadas (`src/app`, `src/components`, `src/features`, `src/services`, `src/lib`, `src/types`, `src/styles`), mantendo regras de domínio puras e desacopladas da interface.
3. **Instalação Incremental de Bibliotecas:** Instalar dependências complementares (Zod, Vitest, Supabase, Lucide/shadcn/ui, React Hook Form, React Flow, parser Markdown, Playwright) somente na fase em que cada uma for necessária.
4. **Topologia Supabase (Fase 3):** Não tocar no projeto Supabase existente na conta; utilizar projetos Supabase dedicados na nuvem (`soc-academy-dev` e `soc-academy-prod`), sem exigir Docker local na fundação.
5. **Modelagem de Dados (Fases 3–8):** Identificadores `UUID` (`gen_random_uuid()`), migrations no formato oficial de timestamp do Supabase CLI, Laboratórios modelados em `activities` (`activity_type = 'lab'`), arquivamento lógico para preservar histórico e RLS obrigatório em todas as tabelas expostas.
6. **Editor de Conteúdo (Fase 6):** Adotar Markdown estruturado seguro com preview e syntax highlighting (em vez de WYSIWYG pesado), priorizando portabilidade, proteção contra XSS em notas de cibersegurança e compatibilidade com futuro Tutor IA.
7. **Identidade Visual:** Dark Mode exclusivo no MVP (grafite, preto, azul-marinho e azul destaque, com detalhes discretos em verde e amarelo), mantendo **fidelidade rigorosa à imagem de referência visual aprovada** como identidade oficial da SOC Academy (sidebar fixa, busca no topo, indicadores superiores, destaque central ao Roadmap Principal, lateral direita estruturada e região inferior de atividades/próximos passos), sem afastar a implementação de sua linguagem visual e sem dados fictícios.
8. **Notificações Operacionais (`ntfy`):** Adotar `ntfy` no servidor oficial `https://ntfy.sh` utilizando um **tópico criptograficamente aleatório, longo e não previsível** (160 bits de entropia, mínimo 16 caracteres), mantido exclusivamente em `.env.local` / GitHub Secrets — nunca versionado no Git, nunca exibido em logs e nunca exposto no texto das notificações — via `scripts/notify-ntfy.mjs`.

## Alternativas Consideradas

- **pnpm via Corepack:** descartado inicialmente para evitar atrito de ambiente Windows e manter máxima simplicidade com `npm ci` nativo.
- **Next.js 15 LTS:** preterido em favor do Next.js 16 para alinhamento com o padrão atual do ecossistema (`proxy.ts`, React 19, Tailwind v4).
- **Supabase local via Docker:** adiado por ausência de Docker Desktop no ambiente; a estratégia de migrations versionadas permite adotar Docker futuramente sem reescrita.
- **TipTap WYSIWYG:** preterido em favor de Markdown estruturado seguro devido à natureza técnica dos conteúdos (logs, comandos, regras YAML/XML, snippets).

## Consequências

- **Positivas:** fundação enxuta, build determinístico, zero risco de contaminação de bancos existentes, alta testabilidade das regras de negócio e transparência operacional contínua via `ntfy`.
- **Atenções:** manter disciplina de migrations idempotentes entre os projetos Supabase `dev` e `prod` e garantir rotina automatizada de backup lógico (`pg_dump` criptografado) na Fase 10 caso os ambientes operem em plano gratuito.
