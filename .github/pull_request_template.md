## Resumo da Entrega

- **Objetivo:**
- **Issue relacionada:** (ex.: `Closes #1` ou `N/A`)
- **Fase / Escopo:**

## Arquivos e Áreas Impactadas

-

## Evidências de Testes e Qualidade

- [ ] `npm run format:check` executado e aprovado
- [ ] `npm run lint` executado e aprovado
- [ ] `npm run typecheck` executado e aprovado
- [ ] `npm run test:unit` executado e aprovado
- [ ] `npm run build` executado e aprovado
- [ ] `npm audit --audit-level=high` sem vulnerabilidades altas/críticas

## Segurança, Banco de Dados e Documentação

- [ ] Nenhum segredo, token, chave ou tópico privado versionado
- [ ] Impacto em migrations / RLS avaliado (se aplicável)
- [ ] Documentação técnica e `CHANGELOG.md` atualizados conforme a entrega

## Riscos e Rollback

- **Riscos conhecidos:**
- **Plano de rollback:** reverter o PR na branch `main` (e aplicar estratégia segura de migration se houver alteração de banco).
