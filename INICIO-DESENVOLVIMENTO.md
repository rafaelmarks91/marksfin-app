# MarksFin — início do desenvolvimento

Este documento é o ponto de entrada para implementação do MVP. As decisões funcionais e técnicas detalhadas permanecem em [documentacao-tecnica.md](./documentacao-tecnica.md).

Três repositórios (polyrepo): [`marksfin-api`](https://github.com/rafaelmarks91/marksfin-api)
(back-end único, serve as duas SPAs), `marksfin-app` (este repositório — front-end principal,
`app.marksfin.com.br`, e o kit de documentação/marca) e `marksfin-master` (painel de
administração, `master.marksfin.com.br`, ainda por criar).

## Objetivo da primeira entrega

Disponibilizar uma aplicação web responsiva e instalável, com cadastro fechado (só por convite
de administrador), que permita ao proprietário de um espaço:

- entrar com segurança e ser convidado a criar sua conta (não existe auto-cadastro público);
- cadastrar contas financeiras e categorias;
- registrar receitas, despesas e transferências;
- visualizar um resumo mensal;
- convidar outro usuário como visualizador do seu espaço;
- revogar esse acesso quando desejar;
- exportar seus lançamentos em CSV;

e que permita ao administrador (painel `master.marksfin.com.br`, SPA separada):

- convidar novos usuários por e-mail;
- listar usuários e ativar/desativar contas.

## Stack aprovada

| Área | Escolha |
|---|---|
| Linguagem | TypeScript |
| Front-end | React + Vite |
| Back-end | Node.js + Fastify |
| Banco | MariaDB |
| Acesso a dados | Stored procedures (PBD) via driver `mariadb` — sem ORM |
| Contratos | Zod |
| Cache de requisições | TanStack Query |
| Formulários | React Hook Form |
| Gráficos | Apache ECharts |
| Testes | Vitest + Testing Library |
| PWA | vite-plugin-pwa |
| Hospedagem | PM2 + Apache (vhost), servidor compartilhado com o TeraOdonto |

Usar a versão LTS ativa do Node.js no início da implementação e registrá-la em `.nvmrc` e `package.json#engines`. Fixar versões por lockfile.

## Estrutura inicial

```text
marksfin/
├── apps/
│   ├── api/
│   │   ├── src/database/migrations/
│   │   ├── src/modules/
│   │   ├── src/plugins/
│   │   └── src/shared/
│   └── web/
│       ├── public/brand/
│       └── src/
│           ├── components/
│           ├── features/
│           ├── layouts/
│           ├── pages/
│           └── styles/
├── packages/
│   ├── contracts/
│   ├── eslint-config/
│   └── tsconfig/
├── docs/
├── infra/
├── docker-compose.yml
├── package.json
└── .env.example
```

## Comandos previstos

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm test
npm run db:migrate
npm run build
```

O comando `dev` deve iniciar API e front-end juntos. O banco local será iniciado pelo Docker Compose.

## Ordem de implementação

### Marco 0 — Fundação

- Criar workspace npm e os projetos `api`, `web` e `contracts`.
- Configurar TypeScript estrito, lint, formatação e testes.
- Configurar MariaDB local e primeira migração SQL (stored procedures/PBD, sem ORM).
- Criar tratamento padronizado de erros, logs e endpoint `/health`.
- Implementar tokens visuais e shell responsivo da aplicação.

### Marco 1 — Identidade

- Login. Cadastro só por convite (`signup_invitations`) — sem rota pública de auto-cadastro.
- Sessão segura por cookie HTTP-only.
- Logout, recuperação e redefinição de senha.
- Criação automática do espaço financeiro ao aceitar o convite de cadastro.
- Seleção de espaço ativo.
- Painel `marksfin-master`: login de admin, listar usuários, ativar/desativar, convidar novo
  usuário. PBDs já prontas em `marksfin-api` (`0004_admin.sql`); falta o repositório do painel.

### Marco 2 — Financeiro

- CRUD de contas e categorias.
- CRUD de receitas e despesas.
- Transferências atômicas entre contas.
- Cálculo de saldos e resumo mensal.
- Filtros e paginação de lançamentos.

### Marco 3 — Compartilhamento

- Emissão, consulta e revogação de convites.
- Aceite de convite por usuário existente ou recém-cadastrado.
- Modo somente leitura para `VIEWER`.
- Revogação imediata de acesso.
- Auditoria das operações sensíveis.

### Marco 4 — Entrega

- Dashboard e gráficos.
- Exportação CSV exclusiva do proprietário.
- Manifesto PWA e ícones.
- Testes ponta a ponta dos fluxos críticos.
- Implantação em produção via PM2 (API) + Apache (vhost e arquivos estáticos do front),
  HTTPS, backup e restauração testada.

## Definição de pronto

Uma funcionalidade só está pronta quando:

- possui validação compartilhada no contrato;
- verifica autorização na API;
- tem estados de carregamento, vazio, erro e sucesso na interface;
- funciona em 360 px e desktop;
- possui teste proporcional ao risco;
- não registra informações sensíveis nos logs;
- está documentada quando introduz decisão relevante.

## Regras que não podem ser adiadas

- Cadastro só acontece por convite de administrador; nunca existe rota pública de registro.
- Todo recurso financeiro carrega `space_id`.
- O papel `VIEWER` nunca escreve, mesmo por requisição manual.
- Valores monetários usam `DECIMAL`, nunca `float`.
- Convites e recuperação armazenam apenas hash do token.
- Senhas usam Argon2id.
- Transferências são atômicas.
- O banco não é exposto publicamente.
- Backup precisa ter teste real de restauração.

## Documentos do kit

- [Documentação técnica completa](./documentacao-tecnica.md)
- [Modelo de dados e migrações](./MODELO-DE-DADOS.md)
- [Contrato inicial da API](./CONTRATO-API.md)
- [Sistema visual para implementação](./SISTEMA-VISUAL.md)
- [Backlog do MVP](./BACKLOG-MVP.md)
- [Identidade visual](./identidade-visual.md)

