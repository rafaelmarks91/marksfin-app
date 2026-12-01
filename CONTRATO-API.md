# MarksFin — contrato inicial da API

Base: `/api/v1`. Conteúdo JSON, exceto exportações. Datas usam ISO 8601; valores monetários trafegam como strings decimais para preservar exatidão.

## Envelope de erro

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Revise os campos informados.",
    "fields": { "email": "E-mail inválido." },
    "requestId": "req_01..."
  }
}
```

Não usar envelope em respostas bem-sucedidas. Retornar o recurso ou coleção diretamente.

## Códigos HTTP

- `200`: consulta ou alteração concluída.
- `201`: recurso criado.
- `204`: exclusão, revogação ou logout concluído.
- `400`: requisição inválida.
- `401`: sessão ausente ou inválida.
- `403`: usuário autenticado sem permissão.
- `404`: recurso inexistente dentro do espaço autorizado.
- `409`: conflito de regra ou duplicidade.
- `422`: regra de negócio não satisfeita.
- `429`: limite de tentativas excedido.

## Autenticação

Cadastro é **fechado**: não existe `POST /auth/register` público. Uma conta só nasce aceitando
um convite de cadastro emitido por um administrador — ver
[Administração da plataforma](#administração-da-plataforma).

| Método | Rota | Resposta |
|---|---|---|
| POST | `/auth/login` | `200` usuário; define cookie |
| POST | `/auth/logout` | `204`; revoga sessão |
| GET | `/auth/me` | `200` usuário e espaços disponíveis |
| POST | `/auth/forgot-password` | `204` sempre |
| POST | `/auth/reset-password` | `204`; revoga sessões anteriores |
| POST | `/auth/change-password` | `204`; autenticado, verifica a senha atual, revoga as demais sessões (mantém a atual) |

Corpo de `POST /auth/change-password`:

```json
{ "currentPassword": "senha-atual", "newPassword": "nova-senha-forte" }
```

`GET /auth/me` e `POST /auth/login` devolvem o usuário com um campo `isAdmin` — é o que o
front-end (app principal ou painel master) usa pra decidir o que mostrar.

## Espaços e acesso

| Método | Rota | Papel |
|---|---|---|
| GET | `/spaces` | autenticado |
| GET | `/spaces/:spaceId` | membro |
| PATCH | `/spaces/:spaceId` | `OWNER` |
| GET | `/spaces/:spaceId/members` | membro |
| DELETE | `/spaces/:spaceId/members/:userId` | `OWNER` ou próprio membro |

## Convites

| Método | Rota | Papel |
|---|---|---|
| POST | `/spaces/:spaceId/invitations` | `OWNER` |
| GET | `/spaces/:spaceId/invitations` | `OWNER` |
| DELETE | `/spaces/:spaceId/invitations/:id` | `OWNER` |
| GET | `/invitations/:token` | token válido |
| POST | `/invitations/:token/accept` | usuário autenticado correspondente |

Corpo para criação:

```json
{ "email": "convidado@example.com", "role": "VIEWER" }
```

Isso é convite de **visualização** — dá acesso `VIEWER` a um espaço que já existe. Não confundir
com convite de **cadastro** (abaixo), que cria uma conta nova e independente.

## Convites de cadastro (conta nova)

Só existem no painel master (`master.marksfin.com.br`), emitidos por um administrador — ver
[Administração da plataforma](#administração-da-plataforma). As duas rotas abaixo são públicas
(quem recebe o e-mail ainda não tem conta) e vivem na API principal, não no painel master.

| Método | Rota | Acesso |
|---|---|---|
| GET | `/signup-invitations/:token` | token válido — devolve o e-mail convidado |
| POST | `/signup-invitations/:token/accept` | público — cria a conta |

Corpo do aceite:

```json
{
  "name": "João Marques",
  "password": "senha-forte"
}
```

O e-mail não vai no corpo — é o mesmo associado ao convite (`GET` acima devolve pra pré-preencher
o formulário, e o backend valida de novo no aceite; não dá pra criar conta com um e-mail
diferente do convidado).

## Administração da plataforma

Painel separado (`master.marksfin.com.br`, repositório próprio), mas contra a mesma API
principal, sob `/admin`. Toda rota abaixo exige sessão de um usuário com `isAdmin: true` —
retorna `403` pra qualquer outro usuário autenticado, igual a qualquer outra checagem de papel.

| Método | Rota | Resposta |
|---|---|---|
| GET | `/admin/users` | `200` lista de usuários (status, `isAdmin`, quantidade de espaços) |
| PATCH | `/admin/users/:userId/status` | `200`; ativa/desativa (desativar revoga sessões na hora) |
| POST | `/admin/signup-invitations` | `201`; cria convite de cadastro |
| GET | `/admin/signup-invitations` | `200` lista de convites (pendente/aceito/revogado/expirado) |
| DELETE | `/admin/signup-invitations/:id` | `204`; revoga convite pendente |

Corpo de `PATCH .../status`:

```json
{ "status": "DISABLED" }
```

Corpo de criação de convite:

```json
{ "email": "amigo@example.com" }
```

## Categorias

| Método | Rota | Leitura/escrita |
|---|---|---|
| GET | `/spaces/:spaceId/categories` | membro |
| POST | `/spaces/:spaceId/categories` | `OWNER` |
| PATCH | `/spaces/:spaceId/categories/:categoryId` | `OWNER` |
| DELETE | `/spaces/:spaceId/categories/:categoryId?confirmar=` | `OWNER` |

`PATCH` é parcial e aceita `name`, `icon` e `color` (`icon`/`color` aceitam `null` para limpar).
`type` não muda depois de criada. Nome repetido no mesmo tipo → `409 CATEGORIA_DUPLICADA`.

`DELETE` apaga a categoria e, junto, as linhas dela na planilha, as regras em que aparece, os
valores lançados e os valores gerados por regras a partir deles. Se houver valores lançados, a
primeira chamada responde `409 CATEGORIA_EM_USO`; o app confirma com o usuário e repete com
`?confirmar=true`. Resposta: `{ "id", "entries", "derived" }` (valores apagados).

`type` é `INCOME`, `EXPENSE` ou `TRANSFER`. `TRANSFER` é uma transferência PJ→PF (pró-labore,
antecipação de lucros): só pode ser lançada na planilha PJ e o mesmo lançamento conta como
entrada na PF. Ver [Fluxo mensal](#fluxo-mensal-e-dashboard).

## Planilha de lançamentos

A tela de Lançamentos é uma planilha (linha × mês) para cada conta, PJ e PF. Cada linha tem uma
categoria e uma descrição; uma categoria pode ter várias linhas (ex.: Despesas Contábeis →
"Contabilix" e "Certificado digital"), mas não duas com a mesma descrição (`409 LINHA_DUPLICADA`).
Cada célula é um lançamento identificado por **linha (`rowId`) + mês**.

| Método | Rota | Papel |
|---|---|---|
| GET | `/spaces/:spaceId/budget-rows?profile=` | membro |
| POST | `/spaces/:spaceId/budget-rows` | `OWNER` |
| PATCH | `/spaces/:spaceId/budget-rows/:rowId` | `OWNER` |
| DELETE | `/spaces/:spaceId/budget-rows/:rowId?confirmar=` | `OWNER` |
| GET | `/spaces/:spaceId/budget-entries?profile=&from=&to=` | membro |
| POST | `/spaces/:spaceId/budget-entries` | `OWNER` |
| PUT | `/spaces/:spaceId/budget-entries` | `OWNER` |

`from`/`to` são meses (`AAAA-MM`).

**Novo lançamento** (formulário do app) — `POST /budget-entries`:

```json
{
  "categoryId": "uuid", "profile": "PJ", "description": "Contabilix",
  "month": "2026-11", "amount": "168.00", "derivedPercentage": null,
  "recurring": true, "recurringUntil": "2027-03"
}
```

Procura a linha com a mesma categoria + `profile` + descrição; se não houver, cria uma nova
(se houver, grava nela e atualiza a recorrência), grava o valor do mês e, se `recurring`, replica o mesmo valor em cada mês
seguinte até `recurringUntil` (inclusive, até 120 meses). `recurringUntil` é obrigatório e
posterior a `month` quando recorrente (`400 RECORRENCIA_SEM_LIMITE`). Resposta:
`{ "rowId", "month", "amount", "recurringMonths" }` (meses replicados).

**Recorrência.** Cada cópia nasce como valor digitado (despesa em aberto, regras de imposto
aplicadas) e fica marcada como cópia. Só cópias em aberto são sobrescritas ou removidas quando a
recorrência muda; valor digitado à mão ou despesa já paga nunca é alterado. Vale para qualquer
tipo de categoria. Cada linha de `GET /budget-rows` traz `dueDay`, `recurring` e
`recurringUntil` (`AAAA-MM` ou `null`).

`POST /budget-rows` (linha sem valor) continua disponível:

```json
{ "categoryId": "uuid", "profile": "PF", "description": "Aluguel", "recurring": true, "recurringUntil": "2027-06" }
```

Corpo de `PUT /budget-entries` (uma célula; `amount: null` limpa):

```json
{ "rowId": "uuid", "month": "2026-09", "amount": "1850.00" }
```

Cada item de `GET /budget-entries` traz `rowId`, `categoryId`, `month`, `amount` e `paid`.
Cada linha de `GET /budget-rows` traz `sourceRowId`: preenchido nas linhas geradas por regra de
imposto automático (uma por linha de origem).

`PATCH /budget-rows/:rowId` é parcial — só os campos enviados mudam:

```json
{ "description": "Enel", "dueDay": 12, "recurring": true, "recurringUntil": "2027-06" }
```

Mudar `recurring`/`recurringUntil` aplica na hora: replica o último valor digitado até o novo
limite e remove as cópias em aberto depois dele; `recurring: false` remove as cópias em aberto
depois do mês atual. Ligar sem limite (nem limite anterior) → `400 RECORRENCIA_SEM_LIMITE`.

`DELETE /budget-rows/:rowId` remove a linha e os valores dela naquele `profile` (todos os meses),
mais os gerados por regras a partir deles. A categoria e as regras dela continuam. Com valores
lançados, a primeira chamada responde `409 LINHA_EM_USO`; repita com `?confirmar=true`.

`dueDay` (1–31, ou `null`) é o dia de vencimento e só vale para linhas de despesa
(`422 VENCIMENTO_SO_DESPESA`); dia 31 em mês curto vence no último dia do mês.
`GET /budget-entries` devolve `paid` em cada célula. Despesa lançada num mês que já passou nasce
paga (histórico); do mês atual em diante nasce em aberto.

| Método | Rota | Papel |
|---|---|---|
| PUT | `/spaces/:spaceId/budget-entries/payment` | `OWNER` |

```json
{ "rowId": "uuid", "month": "2026-11", "paid": true }
```

Só despesas (`422 PAGAMENTO_SO_DESPESA`) e só células com valor
(`422 LANCAMENTO_NAO_ENCONTRADO`). Pagar marca os lembretes daquela despesa como lidos.

Categoria `TRANSFER` com `profile: "PF"` (linha ou célula) → `422 TRANSFERENCIA_SO_PJ`. As
transferências aparecem na planilha PF lendo as linhas/células da PJ.

## Tags da planilha

Agrupamentos livres das linhas da planilha, como “Cartão de crédito” ou “Viagem”. Diferente da
categoria (uma por linha), uma linha pode ter várias tags, e uma tag junta linhas de categorias e
perfis diferentes. O total de uma tag num mês é a soma das células das linhas marcadas.

| Método | Rota | Leitura/escrita |
|---|---|---|
| GET | `/spaces/:spaceId/tags?includeArchived=true` | membro |
| POST | `/spaces/:spaceId/tags` | `OWNER`; `201`, ou `200` quando reativa uma tag arquivada de mesmo nome |
| PATCH | `/spaces/:spaceId/tags/:tagId` | `OWNER`; nome, cor ou `isArchived` |
| DELETE | `/spaces/:spaceId/tags/:tagId` | `OWNER`; arquivamento — as linhas continuam marcadas |
| GET | `/spaces/:spaceId/budget-rows/tags` | membro; `[{ "rowId", "tagIds": [] }]`, só linhas com tag |
| PUT | `/spaces/:spaceId/budget-rows/:rowId/tags` | `OWNER`; `{ "tagIds": [] }` substitui o conjunto (até 10) |

```json
{ "name": "Cartão de crédito", "color": "#5B5FEF" }
```

Resposta: `{ "id", "name", "color", "isArchived", "rowsCount" }`. Nome único no espaço sem
diferenciar maiúsculas (`409 TAG_JA_CADASTRADA`), até 40 caracteres; cor em `#RRGGBB`. Tag
arquivada não entra em linha nova (`404 TAG_NAO_ENCONTRADA`), mas pode ficar na linha que já a tinha.

## Regras entre categorias (imposto automático)

Um lançamento na categoria de origem gera outro como % do valor, no mesmo mês ou no seguinte —
caso típico: receita da PJ → imposto da PJ no mês seguinte. A alíquota fica em
`defaultPercentage` e é reaplicada sozinha a cada lançamento novo. O `derivedPercentage` do
`PUT /budget-entries` só é necessário enquanto a regra ainda não tem alíquota (o front pergunta
via modal) e passa a ser a nova padrão. Categorias `TRANSFER` não participam de regras
(`422 REGRA_INVALIDA`).

| Método | Rota | Papel |
|---|---|---|
| GET | `/spaces/:spaceId/category-links` | membro |
| POST | `/spaces/:spaceId/category-links` | `OWNER` |
| DELETE | `/spaces/:spaceId/category-links/:id` | `OWNER` |

Corpo de `POST /category-links`:

```json
{
  "sourceCategoryId": "uuid", "sourceProfile": "PJ",
  "targetCategoryId": "uuid", "targetProfile": "PJ",
  "monthOffset": 1, "defaultPercentage": "6.00"
}
```

## Fluxo mensal e dashboard

| Método | Rota | Papel |
|---|---|---|
| GET | `/spaces/:spaceId/monthly-summary?from=&to=` | membro |
| GET | `/spaces/:spaceId/dashboard?month=2026-09` | membro |
| GET | `/spaces/:spaceId/reports/categories?from=&to=` | membro (planejado) |
| GET | `/spaces/:spaceId/export.csv?from=&to=` | `OWNER` (planejado) |

`GET /monthly-summary` devolve um item por mês do intervalo (1 a 36 meses), com as duas contas.
Valores são strings decimais; o saldo acumula desde o primeiro lançamento (`closing` de um mês
= `opening` do seguinte):

```json
[
  {
    "month": "2026-10",
    "pj": { "opening": "0.00", "income": "15000.00", "expense": "200.00", "transfer": "12000.00", "result": "2800.00", "closing": "2800.00" },
    "pf": { "opening": "0.00", "transferIn": "12000.00", "income": "0.00", "expense": "2800.50", "result": "9199.50", "closing": "9199.50" }
  }
]
```

PJ: `result = income − expense − transfer`. PF: `result = transferIn + income − expense`.

`GET /dashboard` devolve as despesas do mês por categoria em cada conta:
`{ "month", "expenseByCategory": { "pj": [...], "pf": [...] } }`, cada item com
`categoryId`, `name`, `icon`, `color` e `amount`. Os cartões de fluxo, a evolução dos saldos e a
previsão do mês seguinte (saldo final + média do resultado dos últimos 3 meses com movimento,
calculada no front) usam o `monthly-summary`.

## Notificações (lembretes de pagamento)

| Método | Rota | Papel |
|---|---|---|
| GET | `/notifications` | autenticado |
| POST | `/notifications/:notificationId/read` | autenticado (só as próprias) |
| POST | `/notifications/read-all` | autenticado |

`GET /notifications` devolve `{ "items": [...], "unreadCount": 2 }` — as 50 mais recentes, cada
uma com `id`, `kind` (`DUE_SOON` | `DUE_TODAY` | `OVERDUE`), `title`, `body`, `dueDate`,
`createdAt` (ISO em UTC) e `read`. Não há rota para criar: os lembretes são gerados pelo
agendador da API às `REMINDER_HOUR` (São Paulo) para as despesas em aberto com vencimento —
3 dias antes, no dia e diariamente enquanto atrasadas (até 30 dias) — e enviados por push via
OneSignal, mirando o `external_id` = id do usuário.

## Cabeçalhos

- `Content-Type: application/json`
- `X-Request-Id`: aceito do proxy ou criado pela API.
- `Idempotency-Key`: recomendado na criação de convites.
- Cookie de sessão: `HttpOnly; Secure; SameSite=Lax; Path=/`.

## Investimentos (pós-MVP)

Rotas sob `/spaces/:spaceId/portfolio` e `/spaces/:spaceId/assets`, com as mesmas regras de
papel (leitura para membro, escrita para `OWNER`). As operações ficam numa corretora
(`GET/POST /spaces/:spaceId/portfolio/brokers`, conta `INVESTMENT`). Lista completa e exemplos em
[MODULO-INVESTIMENTOS.md](./MODULO-INVESTIMENTOS.md#8-contrato-da-api).
