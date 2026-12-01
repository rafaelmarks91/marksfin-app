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

| Método | Rota | Resposta |
|---|---|---|
| POST | `/auth/register` | `201` usuário e espaço inicial |
| POST | `/auth/login` | `200` usuário; define cookie |
| POST | `/auth/logout` | `204`; revoga sessão |
| GET | `/auth/me` | `200` usuário e espaços disponíveis |
| POST | `/auth/forgot-password` | `204` sempre |
| POST | `/auth/reset-password` | `204`; revoga sessões anteriores |

Exemplo de cadastro:

```json
{
  "name": "João Marques",
  "email": "joao@example.com",
  "password": "senha-forte"
}
```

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

## Contas

| Método | Rota | Leitura/escrita |
|---|---|---|
| GET | `/spaces/:spaceId/accounts` | membro |
| POST | `/spaces/:spaceId/accounts` | `OWNER` |
| GET | `/spaces/:spaceId/accounts/:accountId` | membro |
| PATCH | `/spaces/:spaceId/accounts/:accountId` | `OWNER` |
| DELETE | `/spaces/:spaceId/accounts/:accountId` | `OWNER`; arquivamento |

## Categorias

| Método | Rota | Leitura/escrita |
|---|---|---|
| GET | `/spaces/:spaceId/categories` | membro |
| POST | `/spaces/:spaceId/categories` | `OWNER` |
| PATCH | `/spaces/:spaceId/categories/:categoryId` | `OWNER` |
| DELETE | `/spaces/:spaceId/categories/:categoryId` | `OWNER`; arquivamento |

## Lançamentos

| Método | Rota | Leitura/escrita |
|---|---|---|
| GET | `/spaces/:spaceId/transactions` | membro |
| POST | `/spaces/:spaceId/transactions` | `OWNER` |
| GET | `/spaces/:spaceId/transactions/:transactionId` | membro |
| PATCH | `/spaces/:spaceId/transactions/:transactionId` | `OWNER` |
| DELETE | `/spaces/:spaceId/transactions/:transactionId` | `OWNER` |

Exemplo de despesa:

```json
{
  "accountId": "uuid",
  "categoryId": "uuid",
  "type": "EXPENSE",
  "amount": "89.90",
  "description": "Supermercado",
  "transactionDate": "2026-09-21",
  "notes": null,
  "tagIds": ["uuid"]
}
```

`tagIds` é opcional (até 10, só tags ativas do espaço) e, no `PATCH`, substitui o conjunto inteiro
— `[]` remove todas. Numa transferência, as duas pontas recebem as mesmas tags. Cada lançamento
devolvido traz `tags: [{ "id", "name", "color" }]`.

Filtros de listagem: `from`, `to`, `accountId`, `categoryId`, `tagId`, `type`, `search`, `cursor`, `limit`. Ordenação padrão: `transaction_date DESC, id DESC`.

Resposta paginada, com os totais de todo o filtro (não só da página) — é o que responde "quanto
passou no cartão este mês" com `tagId` + `from`/`to`:

```json
{
  "items": [],
  "nextCursor": null,
  "totals": { "income": "0.00", "expense": "1732.15" }
}
```

## Tags

Agrupamentos livres de lançamentos, como “Cartão de crédito” ou “Viagem”. Diferente da categoria
(uma por lançamento), um lançamento pode ter várias tags, de qualquer tipo, categoria ou conta.

| Método | Rota | Leitura/escrita |
|---|---|---|
| GET | `/spaces/:spaceId/tags?includeArchived=true` | membro |
| POST | `/spaces/:spaceId/tags` | `OWNER`; `201`, ou `200` quando reativa uma tag arquivada de mesmo nome |
| PATCH | `/spaces/:spaceId/tags/:tagId` | `OWNER`; nome, cor ou `isArchived` |
| DELETE | `/spaces/:spaceId/tags/:tagId` | `OWNER`; arquivamento — os lançamentos continuam marcados |

```json
{ "name": "Cartão de crédito", "color": "#5B5FEF" }
```

Resposta: `{ "id", "name", "color", "isArchived", "transactionsCount" }`. Nome único no espaço
sem diferenciar maiúsculas (`409 TAG_JA_CADASTRADA`), até 40 caracteres; cor em `#RRGGBB`.

## Dashboard e exportação

| Método | Rota | Papel |
|---|---|---|
| GET | `/spaces/:spaceId/dashboard?month=2026-09` | membro |
| GET | `/spaces/:spaceId/reports/categories?from=&to=` | membro |
| GET | `/spaces/:spaceId/export.csv?from=&to=` | `OWNER` |

O dashboard devolve strings decimais para `balance`, `income`, `expense` e `result`, além de séries e categorias já agregadas.

## Cabeçalhos

- `Content-Type: application/json`
- `X-Request-Id`: aceito do proxy ou criado pela API.
- `Idempotency-Key`: recomendado na criação de transferências e convites.
- Cookie de sessão: `HttpOnly; Secure; SameSite=Lax; Path=/`.

## Investimentos (pós-MVP)

Rotas sob `/spaces/:spaceId/portfolio` e `/spaces/:spaceId/assets`, com as mesmas regras de
papel (leitura para membro, escrita para `OWNER`). Lista completa e exemplos em
[MODULO-INVESTIMENTOS.md](./MODULO-INVESTIMENTOS.md#8-contrato-da-api).
