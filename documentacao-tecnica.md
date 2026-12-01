# Documentação técnica do MVP — MarksFin

**Versão:** 0.1  
**Status:** proposta inicial  
**Objetivo:** aplicação financeira multiusuário, auto-hospedada, acessível por web e como PWA, com compartilhamento de visualização por convite. Cadastro fechado: quem entra é convidado por um administrador — pensado desde já para eventualmente compartilhar com amigos, cada um com conta própria e independente.

## 1. Escopo do MVP

### Incluído

- Login, logout e recuperação de senha. Cadastro só por convite de administrador (sem rota
  pública de auto-cadastro).
- Painel de administração da plataforma (SPA separada, `master.marksfin.com.br`): listar
  usuários, ativar/desativar conta, convidar novo usuário.
- Criação automática de um espaço financeiro para o novo usuário ao aceitar o convite.
- Duas contas fixas, PJ e PF (sem cadastro de contas): a PJ recebe, paga as despesas da empresa
  e transfere para a PF; a PF paga as despesas pessoais com o que recebeu. Ver ADR-008 no
  repositório da API.
- Cadastro de categorias próprias (receita, despesa e transferência PJ→PF).
- Planilha mensal por conta, com saldo acumulado e imposto automático.
- Dashboard mensal com o fluxo de cada conta, evolução dos saldos e despesas por categoria.
- Convite de usuários por e-mail.
- Acesso de convidados em modo somente leitura.
- Revogação de acesso pelo proprietário.
- Histórico básico de ações sensíveis.
- Exportação dos lançamentos em CSV.
- Interface responsiva e instalável como PWA.

### Fora do MVP

- Integração automática com bancos e Open Finance.
- Aplicativos nativos para Android e iOS.
- Investimentos com cotação em tempo real. O consolidador de carteira, com preço de fechamento
  diário e importação dos extratos da B3, está especificado à parte em
  [MODULO-INVESTIMENTOS.md](./MODULO-INVESTIMENTOS.md) e entra depois do MVP.
- Emissão de notas ou recursos contábeis.
- Múltiplas moedas e conversão cambial.
- Pagamentos pela aplicação.
- Edição colaborativa por convidados.
- Parcelamento, fatura de cartão e recorrências automáticas. Esses itens ficam planejados para a segunda etapa.

## 2. Perfis e regras de acesso

`OWNER` e `VIEWER` são papéis **dentro de um espaço financeiro**. Administrador
(`users.is_admin`) é um nível diferente, **da plataforma inteira** — não pertence a nenhum
espaço específico e não visualiza dados financeiros de ninguém por padrão, só gerencia contas.

### Administrador (plataforma)

- Convida novos usuários por e-mail (cria conta nova e independente, não acesso a um espaço
  existente).
- Lista usuários, ativa e desativa contas (desativar revoga sessões na hora).
- Não acessa dashboards, contas ou lançamentos de ninguém — administração de conta, não de
  dados financeiros.
- Acessa por uma SPA separada (`master.marksfin.com.br`), não pelo app principal.

### Proprietário (`OWNER`)

- Visualiza e altera todos os dados do próprio espaço.
- Convida e remove participantes.
- Exporta dados.
- Pode excluir o espaço após confirmação e período de segurança.

### Visualizador (`VIEWER`)

- Visualiza dashboard, contas, categorias e lançamentos do espaço aceito.
- Não cria, edita, exporta ou exclui dados.
- Não convida outras pessoas.
- Pode sair voluntariamente do espaço.

O modelo permite adicionar futuramente o papel `EDITOR` sem alterar o relacionamento principal.

### Regras invariáveis

1. Todo dado financeiro pertence a exatamente um espaço financeiro.
2. Toda consulta deve ser filtrada pelo espaço ativo e validada contra a associação do usuário.
3. Apenas o proprietário pode conceder ou revogar acesso.
4. Um convite deve ser de uso único, possuir expiração e armazenar somente o hash do token.
5. Um usuário não pode remover o último proprietário do espaço.
6. O front-end nunca é a autoridade de permissão; a API valida cada operação.
7. Uma conta só nasce aceitando um convite de administrador; não existe cadastro público.
8. `is_admin` é checado dentro da própria stored procedure, não só no backend ou no front.

## 3. Arquitetura

```text
app.marksfin.com.br          master.marksfin.com.br
(React + Vite, SPA)          (React + Vite, SPA separada)
      │                             │
      └──────────┬──────────────────┘
                 │ HTTPS + JSON, /api
                 ▼
      Node.js + Fastify (marksfin-api, processo único)
           ├── autenticação e sessão (is_admin decide /admin)
           ├── regras financeiras
           ├── convites (compartilhamento e cadastro)
           └── relatórios
                 │
                 ▼
              MariaDB
```

Duas SPAs, dois domínios, uma API só — `master.marksfin.com.br` não é um deploy separado do
back-end, é só outro front-end estático chamando as mesmas rotas `/api/v1/admin/*`, protegidas
por `is_admin`. Um vhost Apache por domínio encerra o HTTPS e serve os arquivos estáticos do
front correspondente, encaminhando `/api` pro mesmo processo PM2 nos dois casos (ver
[README da API](https://github.com/rafaelmarks91/marksfin-api/blob/main/README.md)). O MariaDB
fica acessível só localmente no servidor, nunca exposto.

### Tecnologias propostas

| Camada | Tecnologia |
|---|---|
| Front-end | React, Vite e TypeScript |
| Roteamento | React Router |
| Dados remotos | TanStack Query |
| Formulários | React Hook Form + Zod |
| Gráficos | Apache ECharts |
| Back-end | Node.js, Fastify e TypeScript |
| Validação | Zod |
| Acesso a dados | Driver `mariadb` + stored procedures (PBD) — sem ORM |
| Banco | MariaDB 11 |
| Testes | Vitest, Testing Library e Fastify inject |
| PWA | vite-plugin-pwa |
| Infraestrutura | PM2 (processo da API) + Apache (vhost e front estático) |

### Estrutura do repositório

```text
marksfin/
├── apps/
│   ├── api/
│   │   ├── src/modules/
│   │   ├── src/plugins/
│   │   └── src/shared/
│   └── web/
│       ├── src/features/
│       ├── src/components/
│       └── src/pages/
├── packages/
│   ├── contracts/
│   ├── eslint-config/
│   └── tsconfig/
├── infra/
├── docker-compose.yml
└── package.json
```

Um workspace npm mantém front-end, API e contratos compartilhados no mesmo repositório.

## 4. Modelo de dados

Todos os identificadores públicos devem usar UUID ou ULID. Valores monetários usam `DECIMAL(15,2)` e nunca ponto flutuante. Datas de competência usam `DATE`; instantes de auditoria usam UTC em `DATETIME(3)`.

### `users`

| Campo | Tipo | Observação |
|---|---|---|
| id | CHAR(36) | chave primária |
| name | VARCHAR(120) | obrigatório |
| email | VARCHAR(190) | único, normalizado |
| password_hash | VARCHAR(255) | Argon2id |
| status | ENUM | `ACTIVE`, `DISABLED` |
| created_at | DATETIME(3) | UTC |
| updated_at | DATETIME(3) | UTC |

### `financial_spaces`

| Campo | Tipo | Observação |
|---|---|---|
| id | CHAR(36) | chave primária |
| name | VARCHAR(100) | ex.: “Minhas finanças” |
| currency | CHAR(3) | inicialmente `BRL` |
| timezone | VARCHAR(60) | inicialmente `America/Sao_Paulo` |
| created_at | DATETIME(3) | UTC |

### `space_members`

| Campo | Tipo | Observação |
|---|---|---|
| id | CHAR(36) | chave primária |
| space_id | CHAR(36) | FK para espaço |
| user_id | CHAR(36) | FK para usuário |
| role | ENUM | `OWNER`, `VIEWER` |
| joined_at | DATETIME(3) | UTC |
| revoked_at | DATETIME(3) | nulo enquanto ativo |

Índice único em `(space_id, user_id)` e índices de consulta por `user_id` e `space_id`.

### `invitations`

| Campo | Tipo | Observação |
|---|---|---|
| id | CHAR(36) | chave primária |
| space_id | CHAR(36) | espaço compartilhado |
| invited_by | CHAR(36) | proprietário responsável |
| email | VARCHAR(190) | destinatário normalizado |
| role | ENUM | inicialmente `VIEWER` |
| token_hash | CHAR(64) | SHA-256 do token aleatório |
| expires_at | DATETIME(3) | sugestão: 7 dias |
| accepted_at | DATETIME(3) | nulo até aceite |
| revoked_at | DATETIME(3) | nulo enquanto válido |

### `accounts`

| Campo | Tipo | Observação |
|---|---|---|
| id | CHAR(36) | chave primária |
| space_id | CHAR(36) | proprietário lógico |
| name | VARCHAR(100) | ex.: “Conta principal” |
| type | ENUM | `CHECKING`, `SAVINGS`, `CASH`, `INVESTMENT`, `OTHER` |
| initial_balance | DECIMAL(15,2) | saldo na data de início |
| initial_balance_date | DATE | início do acompanhamento |
| color | CHAR(7) | cor opcional |
| is_archived | BOOLEAN | exclusão lógica |

### `categories`

| Campo | Tipo | Observação |
|---|---|---|
| id | CHAR(36) | chave primária |
| space_id | CHAR(36) | escopo |
| name | VARCHAR(80) | único dentro do espaço e tipo |
| type | ENUM | `INCOME`, `EXPENSE` |
| icon | VARCHAR(40) | identificador controlado |
| color | CHAR(7) | cor em hexadecimal |
| is_archived | BOOLEAN | mantém histórico |

### `transactions`

| Campo | Tipo | Observação |
|---|---|---|
| id | CHAR(36) | chave primária |
| space_id | CHAR(36) | escopo de autorização |
| account_id | CHAR(36) | conta afetada |
| category_id | CHAR(36) | nulo para transferências |
| type | ENUM | `INCOME`, `EXPENSE`, `TRANSFER` |
| amount | DECIMAL(15,2) | sempre positivo |
| description | VARCHAR(160) | obrigatório |
| transaction_date | DATE | competência |
| notes | TEXT | opcional |
| transfer_group_id | CHAR(36) | relaciona os dois lados da transferência |
| created_by | CHAR(36) | usuário responsável |
| created_at | DATETIME(3) | UTC |
| updated_at | DATETIME(3) | UTC |
| deleted_at | DATETIME(3) | exclusão lógica |

Transferências são persistidas em duas linhas atômicas, uma saída e uma entrada, ligadas pelo mesmo `transfer_group_id`. A operação inteira ocorre em uma transação do banco.

### `audit_logs`

| Campo | Tipo | Observação |
|---|---|---|
| id | BIGINT UNSIGNED | chave primária incremental |
| space_id | CHAR(36) | espaço afetado |
| actor_user_id | CHAR(36) | responsável |
| action | VARCHAR(80) | ação controlada |
| entity_type | VARCHAR(50) | tipo do recurso |
| entity_id | CHAR(36) | recurso afetado |
| metadata | JSON | sem senhas, tokens ou dados secretos |
| created_at | DATETIME(3) | UTC |

## 5. Contrato inicial da API

Prefixo: `/api/v1`. Respostas de erro seguem um formato único:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Revise os campos informados.",
    "fields": { "email": "E-mail inválido." },
    "requestId": "req_..."
  }
}
```

### Autenticação

| Método | Rota | Acesso |
|---|---|---|
| POST | `/auth/register` | público |
| POST | `/auth/login` | público |
| POST | `/auth/logout` | autenticado |
| POST | `/auth/forgot-password` | público |
| POST | `/auth/reset-password` | público com token |
| GET | `/auth/me` | autenticado |

### Espaços e participantes

| Método | Rota | Acesso |
|---|---|---|
| GET | `/spaces` | membro |
| GET | `/spaces/:spaceId` | membro |
| PATCH | `/spaces/:spaceId` | proprietário |
| GET | `/spaces/:spaceId/members` | membro |
| DELETE | `/spaces/:spaceId/members/:userId` | proprietário ou o próprio convidado |

### Convites

| Método | Rota | Acesso |
|---|---|---|
| POST | `/spaces/:spaceId/invitations` | proprietário |
| GET | `/spaces/:spaceId/invitations` | proprietário |
| DELETE | `/spaces/:spaceId/invitations/:id` | proprietário |
| GET | `/invitations/:token` | público com token |
| POST | `/invitations/:token/accept` | autenticado |

### Contas, categorias e lançamentos

| Método | Rota | Leitura | Escrita |
|---|---|---|---|
| GET/POST | `/spaces/:spaceId/accounts` | membro | proprietário |
| GET/PATCH/DELETE | `/spaces/:spaceId/accounts/:id` | membro | proprietário |
| GET/POST | `/spaces/:spaceId/categories` | membro | proprietário |
| GET/PATCH/DELETE | `/spaces/:spaceId/categories/:id` | membro | proprietário |
| GET/POST | `/spaces/:spaceId/transactions` | membro | proprietário |
| GET/PATCH/DELETE | `/spaces/:spaceId/transactions/:id` | membro | proprietário |

A listagem de lançamentos aceita `from`, `to`, `accountId`, `categoryId`, `type`, `search`, `cursor` e `limit`. A paginação deve ser por cursor.

### Dashboard e exportação

| Método | Rota | Acesso |
|---|---|---|
| GET | `/spaces/:spaceId/dashboard?month=2026-09` | membro |
| GET | `/spaces/:spaceId/reports/categories?from=&to=` | membro |
| GET | `/spaces/:spaceId/export.csv?from=&to=` | apenas proprietário |

## 6. Autenticação e segurança

- Sessão persistida no servidor ou token de sessão opaco; o navegador recebe somente cookie `HttpOnly`, `Secure` e `SameSite=Lax`.
- Senhas com Argon2id e parâmetros revisados conforme a capacidade do servidor.
- Tokens de recuperação e convite gerados com fonte criptograficamente segura, armazenados somente como hash e invalidados após uso.
- Proteção CSRF para operações mutáveis, caso a arquitetura de cookie exija.
- Limitação de tentativas em login, recuperação de senha e aceite de convite.
- Validação de forma de entrada na borda da API (Zod); toda regra de negócio e todo acesso a
  dado vive em stored procedures (PBD) — a API nunca monta ou executa SQL direto nas tabelas de
  negócio. Ver [Acesso a dados: stored procedures (PBD)](#acesso-a-dados-stored-procedures-pbd).
- CORS restrito ao domínio da aplicação.
- Cabeçalhos de segurança, incluindo CSP, HSTS e bloqueio de MIME sniffing.
- Segredos somente em variáveis de ambiente ou arquivo protegido, nunca no repositório.
- Logs não registram senha, cookie, token, conteúdo de convite nem notas financeiras.
- Respostas de recuperação de senha não revelam se um e-mail está cadastrado.
- Dependências e imagens de contêiner devem receber atualizações regulares.

### Autorização recomendada

Cada serviço recebe `authenticatedUserId` e `spaceId` e repassa os dois como parâmetros do PBD.
A própria stored procedure valida a associação ativa em `space_members` antes de ler ou escrever
qualquer coisa — o backend não decide autorização em código, só encaminha a identidade
autenticada. Operações de escrita exigem `OWNER`; o recurso consultado também deve possuir o
mesmo `space_id`, evitando referência cruzada por identificador. Ver ADR-002 em
[architecture-decisions.md](https://github.com/rafaelmarks91/marksfin-api/blob/main/architecture-decisions.md)
do repositório da API.

### Acesso a dados: stored procedures (PBD)

Seguindo o mesmo padrão do TeraOdonto, o MarksFin não usa um ORM para regra de negócio. O
backend chama exclusivamente:

```sql
CALL sp_sys_execucao_pbd(?, @object_output);
SELECT @object_output AS object_output;
```

O parâmetro é um JSON com `sys_id`, `pbd_id` (qual operação executar), `pbd_versao` e os campos
específicos da operação; a procedure devolve `{ success, code, message, data, errors, meta }`. A
lista de `pbd_id` previstos para o MVP, mapeados aos endpoints deste contrato, fica em
[backend-backlog.md](https://github.com/rafaelmarks91/marksfin-api/blob/main/backend-backlog.md)
no repositório da API — nenhuma procedure existe ainda, então o backend falha explicitamente
(nunca simula sucesso) enquanto a procedure correspondente não for escrita no banco.

Diferente do TeraOdonto (que separa por vários schemas), o MarksFin não é um produto
comercializado: todas as tabelas e procedures ficam num schema único, o próprio banco
`marksfin`, evitando overhead de versionamento entre múltiplos schemas.

Isso também tira o Prisma do projeto: sem ORM para regra de negócio, `prisma/schema.prisma`
deixa de fazer sentido como fonte de verdade. O schema vira SQL puro e versionado em
`src/database/migrations/*.sql` no repositório da API, aplicado por um runner simples (mesmo
padrão do TeraOdonto) — o [MODELO-DE-DADOS.md](./MODELO-DE-DADOS.md) continua sendo a
documentação de leitura do schema.

## 7. Regras financeiras

- `amount` é sempre positivo; o sinal é determinado por `type`.
- O saldo é calculado a partir do saldo inicial e dos lançamentos não excluídos.
- Receitas somam; despesas subtraem.
- Transferências não alteram o patrimônio total, apenas os saldos das contas.
- Alterar ou excluir uma transferência afeta os dois lados na mesma transação do banco.
- Categorias e contas com histórico são arquivadas, não removidas fisicamente.
- Datas exibidas respeitam o fuso do espaço; instantes técnicos são persistidos em UTC.

## 8. Telas do MVP

1. Login, cadastro e recuperação de senha.
2. Dashboard mensal.
3. Lista de lançamentos com filtros.
4. Criação e edição de lançamento.
5. Contas financeiras.
6. Categorias.
7. Compartilhamento: convidados ativos e convites pendentes.
8. Aceite de convite.
9. Perfil e segurança.
10. Seleção de espaço, quando o usuário possui acesso a mais de um.

Na navegação principal: **Visão geral**, **Lançamentos**, **Categorias** e **Perfil** (no celular: **Visão geral**, **Lançamentos** e **Mais**). No celular, usar barra inferior; no desktop, menu lateral.

## 9. Dashboard mínimo

- Saldo consolidado atual.
- Receitas e despesas do mês.
- Resultado mensal.
- Comparação com o mês anterior.
- Despesas por categoria.
- Evolução diária ou semanal do mês.
- Últimos lançamentos.
- Identificação clara do espaço ativo e do papel do usuário.

Os agregados devem ser calculados pela API. O front-end recebe valores prontos para apresentação e não reimplementa regras financeiras.

## 10. PWA e comportamento offline

O MVP será instalável, mas não permitirá alterações offline. Arquivos estáticos podem ser armazenados em cache; dados financeiros usam estratégia de rede em primeiro lugar e não devem permanecer indefinidamente no cache. Quando sem conexão, a interface exibe o estado offline e bloqueia ações mutáveis.

## 11. Implantação

O MVP é implantado no mesmo servidor compartilhado que já hospeda o TeraOdonto, seguindo o
padrão em uso lá: PM2 mantém o processo Node da API vivo, e um vhost Apache local faz o proxy
reverso e serve os arquivos estáticos do front.

```text
Apache (vhost)  → HTTPS, arquivos estáticos do front (build do Vite) e proxy_pass de /api
PM2             → processo Node.js/Fastify da API (marksfin-api), restrito a 127.0.0.1
MariaDB         → banco dedicado do MarksFin, acessível apenas localmente no servidor
backup          → rotina de backup criptografado
```

Portas já ocupadas nesse servidor pelo TeraOdonto: `teraodonto-api` em `3000` e
`teraodonto-site` em `3001` (ambos também via PM2 + Apache). O MarksFin usa `3333` para a API
— configurável por `PORT` em `.env` — evitando qualquer conflito. O front do MarksFin é uma SPA
estática (build do Vite), então não precisa de processo PM2 próprio: o Apache serve os arquivos
diretamente pelo `DocumentRoot`.

### Requisitos operacionais

- Apenas portas 80 e 443 expostas publicamente pelo Apache.
- MariaDB e a API acessíveis somente localmente no servidor (`HOST=127.0.0.1` na API); a API só
  é alcançada pelo vhost Apache.
- Verificação de saúde para API (`/api/v1/health`) e banco.
- PM2 reinicia o processo automaticamente em caso de falha (`autorestart`).
- Migrações executadas como etapa explícita de implantação, nunca automaticamente ao iniciar o
  processo.
- Backup diário, retenção de 7 diários e 4 semanais como ponto de partida.
- Cópia de backup fora do servidor principal.
- Teste periódico de restauração; backup não testado não é garantia de recuperação.

## 12. Variáveis de ambiente

```dotenv
NODE_ENV=production
HOST=127.0.0.1
PORT=3333
APP_ORIGIN=https://financas.exemplo.com
DATABASE_URL=mysql://usuario:senha@127.0.0.1:3306/marksfin
SESSION_SECRET=valor-aleatorio-longo
INVITATION_TOKEN_TTL_HOURS=168
PASSWORD_RESET_TTL_MINUTES=30
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
MAIL_FROM=MarksFin <nao-responda@exemplo.com>
```

O arquivo real não deve ser versionado. O repositório deve fornecer apenas `.env.example`, sem credenciais.

## 13. Testes e critérios de aceite

### Prioridade de testes

- Testes unitários para cálculos de saldo e permissões.
- Testes de integração da API com banco isolado.
- Testes de contrato dos schemas compartilhados.
- Fluxos ponta a ponta: cadastro, lançamento, convite, aceite e revogação.

### Critérios essenciais

- Um visualizador nunca consegue executar escrita, mesmo enviando a requisição manualmente.
- Um usuário não consegue consultar recursos de espaço do qual não é membro.
- Convites expirados, revogados ou já utilizados são rejeitados.
- Uma transferência é criada, alterada e excluída atomicamente.
- Valores permanecem exatos após somas e exportação.
- A restauração de um backup é validada em ambiente separado.
- O dashboard é utilizável em tela de 360 px e por teclado no desktop.

## 14. Observabilidade e privacidade

- Logs estruturados com `requestId`, rota, status e duração.
- Métricas simples: disponibilidade, latência, taxa de erro, conexões e uso de disco.
- Alerta para falha de backup, pouco espaço em disco e repetidas falhas de login.
- Auditoria para convites, revogações, exportações e alterações de lançamentos.
- Coleta mínima de dados pessoais: nome, e-mail e dados financeiros fornecidos pelo usuário.
- Possibilidade de exportar e excluir a própria conta em uma etapa posterior próxima ao MVP.

## 15. Sequência de implementação

### Etapa 1 — Fundação

- Monorepo, lint, testes, Docker local e migrações.
- Tema visual, componentes básicos e contratos compartilhados.

### Etapa 2 — Identidade e autorização

- Cadastro, login, sessões e recuperação de senha.
- Espaços financeiros, membros e política de acesso.

### Etapa 3 — Financeiro essencial

- Contas, categorias, lançamentos e transferências.
- Regras de saldo e filtros.

### Etapa 4 — Compartilhamento

- Convites, aceite, visualização e revogação.
- E-mails transacionais e auditoria.

### Etapa 5 — Experiência e operação

- Dashboard, exportação CSV e PWA.
- Implantação, backup, monitoramento e testes de restauração.

## 16. Decisões pendentes antes do desenvolvimento

- Provedor de e-mail transacional ou SMTP próprio.
- Domínio de produção.
- Provisionamento do MariaDB de produção nesse servidor compartilhado (instância própria ou
  banco dedicado em uma instância existente) — proxy reverso já definido: Apache, igual ao
  TeraOdonto.
- Local externo para os backups.
- Nome definitivo do produto.
- Inclusão de cartões e parcelas na primeira versão pública ou somente na segunda etapa.
