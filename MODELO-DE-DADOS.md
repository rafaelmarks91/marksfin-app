# MarksFin — modelo de dados

## Convenções

- Tabelas e colunas em `snake_case`.
- IDs públicos em UUID; `audit_logs.id` pode usar `BIGINT UNSIGNED`.
- Dinheiro em `DECIMAL(15,2)`.
- Instantes técnicos em `DATETIME(3)` no fuso da sessão do MariaDB (hoje `SYSTEM`, −03), porque
  `DEFAULT CURRENT_TIMESTAMP(3)` e as comparações com `CURRENT_TIMESTAMP(3)` usam esse fuso. As
  PBDs convertem nas bordas: instantes ISO/UTC vindos do Node (`expires_at`) entram com
  `CONVERT_TZ(..., '+00:00', @@session.time_zone)` e todo instante devolvido sai em UTC com
  `DATE_FORMAT(CONVERT_TZ(col, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z')`.
- Data financeira em `DATE`, interpretada no fuso do espaço.
- Exclusão lógica somente onde o histórico financeiro deve permanecer.
- Todas as chaves estrangeiras possuem índice.

## Relações principais

```text
users ──< space_members >── financial_spaces
  │                           │
  ├──< signup_invitations     ├──< invitations
  │    (invited_by)           ├──< accounts
  │                           ├──< categories
  │                           ├──< budget_rows >──< budget_row_tags >── tags
  │                           ├──< transactions
  │                           ├──< tags
  │                           └──< audit_logs
```

`signup_invitations` não pertence a nenhum `financial_space` — cria uma conta (e um espaço)
inteiramente nova. Não confundir com `invitations`, que dá acesso `VIEWER` a um espaço que já
existe. Ver [Administração da plataforma](#administração-da-plataforma-1).

## Entidades do MVP

### User

`id`, `name`, `email`, `password_hash`, `status`, `is_admin`, `created_at`, `updated_at`.

O e-mail é normalizado para minúsculas antes de persistir e possui índice único. `is_admin`
marca quem tem acesso ao painel master (`master.marksfin.com.br`) — plataforma inteira, não um
espaço específico. Cadastro é fechado: uma linha só nasce por `signup_invitations` aceito (ou
pelo script de bootstrap do primeiro admin).

### FinancialSpace

`id`, `name`, `currency`, `timezone`, `created_at`, `updated_at`.

O MVP usa `BRL`, mas mantém o campo para evitar uma migração estrutural futura.

### SpaceMember

`id`, `space_id`, `user_id`, `role`, `joined_at`, `revoked_at`.

Papéis iniciais: `OWNER` e `VIEWER`. Índice único em `(space_id, user_id)`.

### Invitation

`id`, `space_id`, `invited_by`, `email`, `role`, `token_hash`, `expires_at`, `accepted_at`, `revoked_at`, `created_at`.

Um convite está válido somente quando não expirou, não foi aceito e não foi revogado. Ao aceitar, validar se o e-mail autenticado corresponde ao destinatário.

### SignupInvitation

`id`, `invited_by`, `email`, `token_hash`, `expires_at`, `accepted_at`, `revoked_at`, `created_at`.

## Administração da plataforma

Convite emitido por um administrador para criar uma **conta nova e independente** — sem
`space_id`, porque ainda não existe espaço nenhum até o convite ser aceito. Mesmas regras de
validade que `Invitation` (não expirado, não aceito, não revogado, e-mail bate com o
convidado), mas quem emite precisa ter `users.is_admin = TRUE`, verificado dentro da própria
stored procedure — não só no backend. Emitir um novo convite para um e-mail já convidado revoga
o anterior ainda pendente automaticamente.

### Account

`id`, `space_id`, `name`, `type`, `profile`, `initial_balance`, `initial_balance_date`, `color`, `is_archived`, `created_at`, `updated_at`.

Tipos: `CHECKING`, `SAVINGS`, `CASH`, `INVESTMENT`, `OTHER`. **Sem uso desde a reestruturação
para o fluxo PJ→PF** ([ADR-008](https://github.com/rafaelmarks91/marksfin-api/blob/main/architecture-decisions.md#adr-008-o-app-é-o-fluxo-mensal-pjpf-não-um-gerenciador-financeiro-genérico)):
só existem as duas contas fixas PJ e PF, representadas pelo `profile` dos lançamentos. A tabela
continua no schema porque `transactions.account_id` aponta para ela.

### Category

`id`, `space_id`, `name`, `type`, `icon`, `color`, `is_archived`, `created_at`, `updated_at`.

Tipos: `INCOME`, `EXPENSE` e `TRANSFER`. `TRANSFER` é uma transferência PJ→PF (pró-labore,
antecipação de lucros): só entra na planilha PJ e o mesmo lançamento conta como entrada na PF. O
nome é único por espaço e tipo entre registros ativos.

### Transaction

`id`, `space_id`, `account_id`, `profile`, `category_id`, `type`, `amount`, `description`, `transaction_date`, `notes`, `transfer_group_id`, `created_by`, `created_at`, `updated_at`, `deleted_at`.

Tipos: `INCOME`, `EXPENSE`, `TRANSFER_IN` e `TRANSFER_OUT`. O valor é sempre positivo. O efeito no saldo é derivado do tipo.

`paid_at` marca uma despesa como paga (`NULL` = em aberto); só tem significado em `EXPENSE`.

`account_id` é sempre `NULL` nos lançamentos da planilha (ver [BudgetRow](#budgetrow)): eles
pertencem só a um `profile` (`PF`/`PJ`).

Uma transferência PJ→PF é **um único** lançamento `TRANSFER_OUT` com `profile = 'PJ'` e
categoria do tipo `TRANSFER`; a PF o lê como entrada (`transferIn` do resumo mensal). Não existe
o lado `TRANSFER_IN` gravado.

### BudgetRow

`id`, `space_id`, `category_id`, `profile`, `description`, `due_day`, `is_recurring`, `recurring_through`, `created_at`, `updated_at`.

Uma linha da planilha de Lançamentos: categoria + profile (único por espaço) + uma descrição
livre + `due_day` (dia de vencimento 1–31, só em despesas) + `is_recurring` (despesa que se
repete: o agendador diário copia o último valor para o mês atual; `recurring_through` é o último
mês processado, pra não recriar uma célula limpa de propósito). Os valores por mês não ficam aqui — ficam em `Transaction` (com `account_id NULL`), uma
célula por lançamento; ver [ADR-007](https://github.com/rafaelmarks91/marksfin-api/blob/main/architecture-decisions.md#adr-007-lançamentos-viram-uma-planilha-categoria--mês-sem-conta-obrigatória).

### CategoryLink

`id`, `space_id`, `source_category_id`, `source_profile`, `target_category_id`, `target_profile`, `month_offset`, `mode`, `default_percentage`, `created_at`, `updated_at`.

Uma regra (ex.: imposto automático): lançar um valor na categoria+profile de origem gera um
lançamento na categoria+profile de destino, `month_offset` meses depois (0 = mesmo mês), com
`default_percentage`% do valor. A alíquota é informada uma vez (na regra ou no primeiro
lançamento) e reaplicada sozinha. `mode` é sempre `PERCENTAGE` — `MIRROR` ficou só no enum,
substituído pela categoria `TRANSFER`. Categorias `TRANSFER` não participam de regras. Único por
`(space_id, source_category_id, source_profile)`. O lançamento derivado guarda
`source_transaction_id` apontando pro lançamento de origem, pra ficar sincronizado (editar ou
limpar a origem atualiza ou remove o derivado).

### Notification

`id`, `user_id`, `space_id`, `transaction_id`, `kind`, `title`, `body`, `due_date`, `notify_date`, `read_at`, `pushed_at`, `created_at`.

Lembrete de pagamento na caixa de entrada do usuário (dono do espaço). `kind` é `DUE_SOON`
(faltam 1–3 dias), `DUE_TODAY` ou `OVERDUE` (até 30 dias de atraso). Único por
`(user_id, transaction_id, kind, notify_date)` — `notify_date` é a data de vencimento nos dois
primeiros e o dia corrente no atraso, o que dá um aviso só antes/no dia e um por dia atrasado.
`pushed_at` registra o envio por push; apagar a despesa apaga os lembretes dela.

### Tag e BudgetRowTag

`tags`: `id`, `space_id`, `name`, `color`, `is_archived`, `created_at`, `updated_at`.
`budget_row_tags`: `budget_row_id`, `tag_id`, `created_at` (chave primária composta).

Agrupamento livre das linhas da planilha, transversal a categorias e perfis (ex.: “Cartão de
crédito” marcando as linhas Nubank PF e Itaú PF). Uma linha pode ter até 10 tags. Nome único por
espaço. Arquivar a tag a tira do seletor, mas mantém os vínculos para o histórico. Criada em
`0018_tags.sql`.

### Session

`id`, `user_id`, `token_hash`, `expires_at`, `last_seen_at`, `ip_hash`, `user_agent`, `revoked_at`, `created_at`.

O cookie contém o token opaco; o banco armazena seu hash. Revogação de senha pode invalidar todas as sessões do usuário.

### PasswordReset

`id`, `user_id`, `token_hash`, `expires_at`, `used_at`, `created_at`.

### AuditLog

`id`, `space_id`, `actor_user_id`, `action`, `entity_type`, `entity_id`, `metadata`, `created_at`.

Eventos mínimos: convite criado, aceito e revogado; membro removido; exportação; lançamento criado, alterado e excluído; login bloqueado por excesso de tentativas.

## Módulo de investimentos (pós-MVP)

Tabelas criadas por `0016_investimentos.sql`: `assets`, `asset_prices`, `benchmark_rates`,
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
signup_invitations(token_hash UNIQUE)
signup_invitations(email, revoked_at, accepted_at)
accounts(space_id, is_archived)
categories(space_id, type, is_archived)
transactions(space_id, transaction_date, id)
transactions(account_id, transaction_date)
transactions(category_id, transaction_date)
transactions(transfer_group_id)
sessions(token_hash UNIQUE)
sessions(user_id, revoked_at, expires_at)
audit_logs(space_id, created_at)
budget_rows(space_id, category_id, profile UNIQUE)
```

## Estratégia de migração

1. Toda alteração de schema entra por migração versionada.
2. Migrações são testadas em banco vazio e em cópia anonimizada do schema anterior.
3. Produção executa migração como tarefa única antes da nova API.
4. Mudanças destrutivas usam duas entregas: primeiro compatibilidade, depois remoção.
5. Backups são realizados antes de migrações de risco.

Sem ORM: as migrações são arquivos `.sql` puros, versionados em
`marksfin-api/src/database/migrations/` e aplicados em ordem por `npm run db:migrate` — mesmo
padrão do TeraOdonto. `0001_core_schema.sql` cria as tabelas acima (exceto `signup_invitations` e
`users.is_admin`, que entraram depois em `0004_admin.sql`, já que a decisão de fechar o cadastro
veio só depois do MVP inicial estar desenhado); `0002_pbd_infrastructure.sql` cria
`sys_pbd_ctrl` e a procedure `sp_sys_execucao_pbd`; `0003_pbd_auth.sql` traz as PBDs de
autenticação; `0004_admin.sql` traz `is_admin`, `signup_invitations` e as PBDs de administração;
`0005_pbd_financeiro.sql` traz o tipo de categoria `TRANSFER` e as PBDs de espaços e
categorias; `0006_pbd_planilha.sql` torna `transactions.account_id` opcional, adiciona
`transactions.profile` e a tabela `budget_rows` pra virar a planilha de Lançamentos;
`0010_pbd_dashboard.sql` traz o resumo mensal PJ/PF com saldo acumulado
(ver [acesso a dados via PBD](./documentacao-tecnica.md#acesso-a-dados-stored-procedures-pbd)
e [backend-backlog.md](https://github.com/rafaelmarks91/marksfin-api/blob/main/backend-backlog.md)
no repositório da API). Toda regra de negócio nova entra como stored procedure, nunca como query
solta no backend.

