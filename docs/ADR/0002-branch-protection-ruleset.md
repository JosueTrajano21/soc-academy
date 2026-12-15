# ADR-0002 — Proteção da Branch Principal (`Protect main`) via GitHub Ruleset

- **Status:** Implementada e verificada
- **Data:** 2026-12-15
- **Responsável:** Josué Trajano

## Contexto

Conforme a Seção 10.1 do Documento Mestre (`SOC_Academy_Documento_Mestre_v1.0.pdf`), a branch principal `main` da SOC Academy deve ser protegida contra alterações destrutivas e pushes diretos não controlados, mantendo compatibilidade com o fluxo de mantenedor único.

Como o pipeline de CI (`.github/workflows/ci.yml`) será implementado apenas na Fase 2, não devem ser habilitadas exigências de status checks inexistentes neste momento.

## Decisão Aplicada no GitHub

Foi criado e verificado via API REST oficial do GitHub o Repository Ruleset abaixo no repositório `JosueTrajano21/soc-academy`:

| Propriedade | Valor Verificado |
| :--- | :--- |
| **Ruleset ID** | `29546561` |
| **Nome** | `Protect main` |
| **Target** | `branch` |
| **Enforcement status** | `active` |
| **Branch alvo (`include`)** | `refs/heads/main` |
| **Bypass actors** | Nenhum (`[]`) |

### Regras ativas verificadas em `GET /rules/branches/main`

1. **Restrict deletions (`deletion`):** impede a exclusão da branch `main`.
2. **Block force pushes (`non_fast_forward`):** impede reescrita destrutiva de histórico (`git push --force`).
3. **Require a pull request before merging (`pull_request`):**
   - `required_approving_review_count`: `0` (mantenedor único).
   - `dismiss_stale_reviews_on_push`: `false`.
   - `require_code_owner_review`: `false`.
   - `require_last_push_approval`: `false`.
   - `required_review_thread_resolution`: `false`.
   - `allowed_merge_methods`: `merge`, `squash`, `rebase`.
4. **Status checks de CI (`required_status_checks`):** propositalmente não ativado nesta etapa; será adicionado ao mesmo Ruleset na Fase 2 após a primeira execução verde do workflow `.github/workflows/ci.yml`.

## Consequências

- **Fluxo obrigatório:** toda alteração na `main` passa obrigatoriamente por branch curta (`feature/*`, `fix/*`, `docs/*`, `chore/*`) e Pull Request revisável.
- **Ponto de atenção operacional identificado:** na consulta à API em `2026-12-15`, o repositório encontrava-se com visibilidade pública (`private: false`). Caso a visibilidade seja alterada para privada (conforme Seção 10.1 do DMP), validar se o plano atual da conta GitHub mantém o Ruleset ativo em repositórios privados.
