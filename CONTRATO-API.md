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
  "notes": null
}
```

Filtros de listagem: `from`, `to`, `accountId`, `categoryId`, `type`, `search`, `cursor`, `limit`. Ordenação padrão: `transaction_date DESC, id DESC`.

Resposta paginada:

```json
{
  "items": [],
  "nextCursor": null
}
```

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
