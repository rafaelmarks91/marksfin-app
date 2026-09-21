# Documentação técnica do MVP — MarksFin

**Versão:** 0.1  
**Status:** proposta inicial  
**Objetivo:** aplicação financeira pessoal, auto-hospedada, acessível por web e como PWA, com compartilhamento de visualização por convite.

## 1. Escopo do MVP

### Incluído

- Cadastro, login, logout e recuperação de senha.
- Criação automática de um espaço financeiro para o novo usuário.
- Cadastro de contas financeiras.
- Cadastro de categorias próprias.
- Receitas, despesas e transferências.
- Dashboard mensal com saldo, receitas, despesas e distribuição por categoria.
- Convite de usuários por e-mail.
- Acesso de convidados em modo somente leitura.
- Revogação de acesso pelo proprietário.
- Histórico básico de ações sensíveis.
- Exportação dos lançamentos em CSV.
- Interface responsiva e instalável como PWA.

### Fora do MVP

- Integração automática com bancos e Open Finance.
- Aplicativos nativos para Android e iOS.
- Investimentos com cotação em tempo real.
- Emissão de notas ou recursos contábeis.
- Múltiplas moedas e conversão cambial.
- Pagamentos pela aplicação.
- Edição colaborativa por convidados.
- Parcelamento, fatura de cartão e recorrências automáticas. Esses itens ficam planejados para a segunda etapa.

## 2. Perfis e regras de acesso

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

## 3. Arquitetura

```text
Navegador / PWA
      │ HTTPS + JSON
      ▼
React + Vite
      │ /api
      ▼
Node.js + Fastify
      ├── autenticação e autorização
      ├── regras financeiras
      ├── convites
      └── relatórios
      │
      ▼
MariaDB
```

Um proxy reverso encerra o HTTPS e encaminha `/api` para o back-end e as demais rotas para o front-end. O MariaDB permanece disponível apenas na rede interna dos contêineres.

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
| ORM | Prisma com provedor MySQL/MariaDB |
| Banco | MariaDB 11 |
| Testes | Vitest, Testing Library e Fastify inject |
| PWA | vite-plugin-pwa |
| Infraestrutura | Docker Compose e Caddy ou Traefik |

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
- Validação de entrada na borda da API e consultas parametrizadas via ORM.
- CORS restrito ao domínio da aplicação.
- Cabeçalhos de segurança, incluindo CSP, HSTS e bloqueio de MIME sniffing.
- Segredos somente em variáveis de ambiente ou arquivo protegido, nunca no repositório.
- Logs não registram senha, cookie, token, conteúdo de convite nem notas financeiras.
- Respostas de recuperação de senha não revelam se um e-mail está cadastrado.
- Dependências e imagens de contêiner devem receber atualizações regulares.

### Autorização recomendada

Cada serviço recebe `authenticatedUserId` e `spaceId`. Antes de acessar o recurso, carrega a associação ativa em `space_members`. Operações de escrita exigem `OWNER`. O recurso consultado também deve possuir o mesmo `space_id`, evitando referência cruzada por identificador.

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

Na navegação principal: **Visão geral**, **Lançamentos**, **Contas** e **Mais**. No celular, usar barra inferior; no desktop, menu lateral.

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

Serviços sugeridos no Docker Compose:

```text
reverse-proxy  → HTTPS e roteamento
web            → arquivos estáticos do React
api            → Node.js/Fastify
db             → MariaDB em volume persistente
backup         → rotina de backup criptografado
```

### Requisitos operacionais

- Apenas portas 80 e 443 expostas publicamente.
- MariaDB e API em rede privada; a API pode ser alcançada somente pelo proxy.
- Verificação de saúde para API e banco.
- Reinício automático dos serviços.
- Migrações executadas como etapa explícita de implantação, nunca por cada réplica ao iniciar.
- Backup diário, retenção de 7 diários e 4 semanais como ponto de partida.
- Cópia de backup fora do servidor principal.
- Teste periódico de restauração; backup não testado não é garantia de recuperação.

## 12. Variáveis de ambiente

```dotenv
NODE_ENV=production
APP_ORIGIN=https://financas.exemplo.com
DATABASE_URL=mysql://usuario:senha@db:3306/marksfin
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
- Caddy ou Traefik como proxy reverso.
- Local externo para os backups.
- Nome definitivo do produto.
- Inclusão de cartões e parcelas na primeira versão pública ou somente na segunda etapa.
