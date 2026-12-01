# MarksFin — modelo de dados

## Convenções

- Tabelas e colunas em `snake_case`.
- IDs públicos em UUID; `audit_logs.id` pode usar `BIGINT UNSIGNED`.
- Dinheiro em `DECIMAL(15,2)`.
- Instantes técnicos em UTC com `DATETIME(3)`.
- Data financeira em `DATE`, interpretada no fuso do espaço.
- Exclusão lógica somente onde o histórico financeiro deve permanecer.
- Todas as chaves estrangeiras possuem índice.

## Relações principais

```text
users ──< space_members >── financial_spaces
                              │
                              ├──< invitations
                              ├──< accounts
                              ├──< categories
                              ├──< transactions >──< transaction_tags >── tags
                              ├──< tags
                              └──< audit_logs
```

## Entidades do MVP

### User

`id`, `name`, `email`, `password_hash`, `status`, `created_at`, `updated_at`.

O e-mail é normalizado para minúsculas antes de persistir e possui índice único.

### FinancialSpace

`id`, `name`, `currency`, `timezone`, `created_at`, `updated_at`.

O MVP usa `BRL`, mas mantém o campo para evitar uma migração estrutural futura.

### SpaceMember

`id`, `space_id`, `user_id`, `role`, `joined_at`, `revoked_at`.

Papéis iniciais: `OWNER` e `VIEWER`. Índice único em `(space_id, user_id)`.

### Invitation

`id`, `space_id`, `invited_by`, `email`, `role`, `token_hash`, `expires_at`, `accepted_at`, `revoked_at`, `created_at`.

Um convite está válido somente quando não expirou, não foi aceito e não foi revogado. Ao aceitar, validar se o e-mail autenticado corresponde ao destinatário.

### Account

`id`, `space_id`, `name`, `type`, `initial_balance`, `initial_balance_date`, `color`, `is_archived`, `created_at`, `updated_at`.

Tipos: `CHECKING`, `SAVINGS`, `CASH`, `INVESTMENT`, `OTHER`.

### Category

`id`, `space_id`, `name`, `type`, `icon`, `color`, `is_archived`, `created_at`, `updated_at`.

Tipos: `INCOME` e `EXPENSE`. O nome é único por espaço e tipo entre registros ativos.

### Transaction

`id`, `space_id`, `account_id`, `category_id`, `type`, `amount`, `description`, `transaction_date`, `notes`, `transfer_group_id`, `created_by`, `created_at`, `updated_at`, `deleted_at`.

Tipos: `INCOME`, `EXPENSE`, `TRANSFER_IN` e `TRANSFER_OUT`. O valor é sempre positivo. O efeito no saldo é derivado do tipo.

Uma transferência cria duas linhas com o mesmo `transfer_group_id`. Criar, editar ou excluir os dois lados acontece na mesma transação do MariaDB.

### Tag e TransactionTag

`tags`: `id`, `space_id`, `name`, `color`, `is_archived`, `created_at`, `updated_at`.
`transaction_tags`: `transaction_id`, `tag_id`, `created_at` (chave primária composta).

Agrupamento livre, transversal a categorias e contas (ex.: “Cartão de crédito”). Um lançamento
pode ter várias tags; numa transferência as duas pontas recebem as mesmas. Nome único por espaço.
Arquivar a tag a tira do seletor, mas mantém os vínculos para o histórico. Criada em
`0007_tags.sql`.

### Session

`id`, `user_id`, `token_hash`, `expires_at`, `last_seen_at`, `ip_hash`, `user_agent`, `revoked_at`, `created_at`.

O cookie contém o token opaco; o banco armazena seu hash. Revogação de senha pode invalidar todas as sessões do usuário.

### PasswordReset

`id`, `user_id`, `token_hash`, `expires_at`, `used_at`, `created_at`.

### AuditLog

`id`, `space_id`, `actor_user_id`, `action`, `entity_type`, `entity_id`, `metadata`, `created_at`.

Eventos mínimos: convite criado, aceito e revogado; membro removido; exportação; lançamento criado, alterado e excluído; login bloqueado por excesso de tentativas.

## Módulo de investimentos (pós-MVP)

Tabelas criadas por `0005_investimentos.sql`: `assets`, `asset_prices`, `benchmark_rates`,
`investment_import_batches`, `custody_account_links`, `investment_operations`,
`corporate_events`, `investment_income` e `portfolio_daily`. Quantidades usam `DECIMAL(24,8)` e
preços unitários `DECIMAL(20,8)`; dinheiro continua em `DECIMAL(15,2)`. Relações, regras de
cálculo e decisões em [MODULO-INVESTIMENTOS.md](./MODULO-INVESTIMENTOS.md).

## Índices prioritários

```text
users(email UNIQUE)
space_members(user_id, revoked_at)
space_members(space_id, user_id UNIQUE)
invitations(token_hash UNIQUE)
invitations(space_id, email, revoked_at)
accounts(space_id, is_archived)
categories(space_id, type, is_archived)
transactions(space_id, transaction_date, id)
transactions(account_id, transaction_date)
transactions(category_id, transaction_date)
transactions(transfer_group_id)
sessions(token_hash UNIQUE)
sessions(user_id, revoked_at, expires_at)
audit_logs(space_id, created_at)
```

## Estratégia de migração

1. Toda alteração de schema entra por migração versionada.
2. Migrações são testadas em banco vazio e em cópia anonimizada do schema anterior.
3. Produção executa migração como tarefa única antes da nova API.
4. Mudanças destrutivas usam duas entregas: primeiro compatibilidade, depois remoção.
5. Backups são realizados antes de migrações de risco.

Sem ORM: as migrações são arquivos `.sql` puros, versionados em
`marksfin-api/src/database/migrations/` e aplicados em ordem por `npm run db:migrate` — mesmo
padrão do TeraOdonto. `0001_core_schema.sql` cria as tabelas acima; `0002_pbd_infrastructure.sql`
cria `sys_pbd_ctrl` e a procedure `sp_sys_execucao_pbd` (ver
[acesso a dados via PBD](./documentacao-tecnica.md#acesso-a-dados-stored-procedures-pbd)). Toda
regra de negócio (criar lançamento, transferência atômica, cálculo de saldo etc.) entra depois
como novas stored procedures, nunca como query solta no backend.

