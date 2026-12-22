# Planejamento 2027 e Equipe Verité (painel ADM)

Seções novas do painel (`/painel`, menu lateral logo abaixo de "Dashboard"):

- **Planejamento 2027** (`#planejamento`): Painel (progresso geral), Calendário
  (janeiro a dezembro), Tarefas, Metas, Financeiro, Projetos/produtos/campanhas,
  Decisões e Histórico. Cria, edita e exclui metas, tarefas, itens e decisões;
  tudo é salvo no banco (Neon) e cada alteração entra no Histórico com
  "antes → depois" e o e-mail de quem fez.
- **Equipe Verité** (`#equipe`): Arthur Lins (fundador, responsável pelas
  decisões), ChatGPT (estratégia empresarial, marketing, planejamento e
  identidade visual; autor do plano estratégico) e Claude (desenvolvimento
  tecnológico, programação e implementação). Arthur faz a comunicação entre as
  duas IAs. Os números de cada cartão vêm do Planejamento (tarefas por
  responsável e decisões).

## Arquivos

| Arquivo | Papel |
|---|---|
| `api/_handlers/admin/planning.js` | API única (`/api/admin/planning?resource=…`), validação, histórico, importação |
| `api/admin/[...slug].js` | rota `planning` registrada (limite de 12 funções do plano gratuito) |
| `api/_private/dashboard.html` | menu, seções e modais |
| `painel/assets/js/planejamento.js` | interface (carregada depois de `admin.js`, que expõe `window.VeriteAdmin`) |
| `painel/assets/css/planejamento.css` | estilos (`.plan-*`, `.team-*`), mesmos tokens do painel |
| `db/schema.sql` | bloco "Planejamento 2027" (6 tabelas novas, idempotente) |

## Banco de dados

Seis tabelas novas: `plan_items`, `plan_goals`, `plan_tasks`, `plan_finance`,
`plan_decisions`, `plan_history`. Nenhuma tabela existente é tocada.

A rota cria as tabelas sozinha na primeira chamada (`CREATE TABLE IF NOT EXISTS`).
Se o usuário do banco não tiver permissão para criar tabelas, o painel mostra um
aviso e basta aplicar o bloco "Planejamento 2027" de `db/schema.sql` no Neon.

`plan_finance.month = 0` guarda a meta de faturamento do **ano inteiro**; meses
1 a 12 guardam meta, realizado, orçamento de custos e custos realizados.

## Importar o plano (JSON)

Botão **Importar plano**. A validação roda inteira antes de gravar: se houver
qualquer erro, nada é gravado e o painel indica o registro (ex.: `tasks nº 2`).
O botão "Copiar instruções e modelo para o ChatGPT" copia o formato e as regras.

```json
{
  "items":     [{ "ref": "p1", "kind": "projeto|produto|campanha", "name": "", "status": "pendente|em_andamento|concluida",
                  "startDate": "AAAA-MM-DD", "endDate": "AAAA-MM-DD", "budget": 0, "owner": "arthur|chatgpt|claude|", "notes": "" }],
  "goals":     [{ "ref": "g1", "month": 1, "title": "", "targetValue": 0, "unit": "R$", "status": "pendente", "owner": "arthur", "itemRef": "p1" }],
  "tasks":     [{ "month": 1, "title": "", "status": "pendente", "priority": "baixa|media|alta", "dueDate": "AAAA-MM-DD", "owner": "claude", "goalRef": "g1", "itemRef": "p1" }],
  "decisions": [{ "decidedAt": "AAAA-MM-DD", "title": "", "decision": "", "rationale": "", "decidedBy": "arthur|chatgpt|claude" }],
  "finance":   [{ "month": 0, "revenueGoal": 0 }, { "month": 1, "revenueGoal": 0, "costBudget": 0 }]
}
```

Meta sem `month` vale para o ano todo; toda tarefa precisa de `month` (1 a 12).
Limite de 300 registros por lista.

## Pendência de conteúdo

O PDF do plano estratégico (elaborado pelo ChatGPT) não estava disponível quando
a seção foi construída, então ela entrou **vazia**, sem nenhum dado inventado. O
conteúdo entra pelo painel (manual) ou pela importação acima.
