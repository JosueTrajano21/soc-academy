# ADR-0003 — Design System e Arquitetura da Interface Oficial

- **Status:** Implementada e validada
- **Data:** 2026-12-15
- **Responsável:** Josué Trajano

## Contexto

A Fase 4 tem como objetivo transformar a referência visual oficial aprovada da SOC Academy em um Design System sustentável, responsivo, acessível e integrado à autenticação existente do Supabase, sem introduzir dados fictícios nem antecipar regras de negócio das Fases 5–8.

## Decisões

1. **Tokens Semânticos em CSS (`src/styles/tokens.css`):**
   - Tema escuro padrão (`html.dark`) fiel à referência visual oficial: fundo grafite/azul quase preto (`#070c16`), sidebar `#0a101d`, superfícies `#0f1727` / `#141f35`, bordas discretas `#1b2840`, azul/azul-ciano (`#0ea5e9` / `#38bdf8`) para destaque, verde discreto (`#22c55e`) para conclusão e amarelo (`#f59e0b`) pontual para conquistas e dicas.
   - Suporte funcional ao controle **"Modo Escuro"** na base da sidebar com tema claro sóbrio alternativo (`html.light`), persistido localmente e iniciando sempre no tema escuro oficial.
2. **Primitivos Reutilizáveis Sem Bloat (`src/components/ui/`):**
   - Criados primitivos leves e acessíveis (`Button`, `Card`, `Badge`, `ProgressBar`, `ProgressRing`, `Input`/`FormField`, `Alert`, `EmptyState`, `Skeleton`, `Switch`) combinados com `lucide-react`, `clsx` e `tailwind-merge`, evitando abstrações pesadas ou excessivas.
3. **Fidelidade à Referência Visual + Honestidade de Dados:**
   - Reproduzida a composição completa da referência: Sidebar esquerda com os 9 destinos (`Início`, `Roadmap`, `Biblioteca`, `Cursos`, `Trilhas`, `Avaliações`, `Diário de Estudos`, `Recursos`, `Configurações`), `Modo Escuro`, perfil do usuário com menu e logout; Top Bar com busca `Ctrl + K`, notificações e acesso rápido; Dashboard com Banner principal (`SOC Academy — Estude. Pratique. Evolua.`), 4 KPIs, `Meu Roadmap`, `Atividades Recentes`, `Dicas do Dia` (editorial estático), `Próximos Passos`, `Seu Progresso Geral`, `Conquistas Recentes`, `Recursos Rápidos` e citação editorial.
   - Zero dados fictícios: todos os indicadores e listas sem persistência nesta fase exibem estados neutros/vazios claros (`0%`, `0`, `0h`, `"Ainda não há dados"`).
4. **Configurações Persistidas (`/configuracoes`):**
   - Formulário conectado ao Supabase (`public.profiles`) via Server Action validada com `Zod`, atualizando `display_name` e `role_title` exclusivamente para o `user.id` autenticado sob RLS (`profiles_update_own`), sem alterar o schema do banco.

## Consequências

- A interface oficial está pronta para acoplar dados reais incrementalmente nas Fases 5 (Roadmaps), 6 (Conteúdo e Biblioteca), 7 (Avaliações e Laboratórios) e 8 (Diário e Progresso) sem refatoração de layout.
- Testes de interface com `@testing-library/react` e `jsdom` passam a proteger regressões visuais/funcionais (atalho `Ctrl + K`, tema, ausência de dados fictícios e rotas).
