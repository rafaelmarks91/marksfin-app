# MarksFin — backlog do MVP

Legenda: `P0` obrigatório para primeira entrega; `P1` importante logo após; `P2` evolução.

## Fundação

- [ ] `P0` Criar monorepo com workspaces.
- [ ] `P0` Configurar TypeScript estrito, lint, formatação e testes.
- [ ] `P0` Subir MariaDB local com volume persistente.
- [x] `P0` Configurar MariaDB e migrações SQL (schema único, stored procedures/PBD).
- [ ] `P0` Implementar logs estruturados e `requestId`.
- [ ] `P0` Implementar endpoint de saúde.
- [ ] `P0` Criar pipeline de verificação: lint, tipos, testes e build.

## Autenticação

- [ ] `P0` Cadastrar usuário e criar seu espaço inicial.
- [ ] `P0` Login e logout com sessão opaca.
- [ ] `P0` Proteger rotas da API e interface.
- [ ] `P0` Recuperar e redefinir senha.
- [ ] `P0` Revogar sessões depois da troca de senha.
- [ ] `P1` Tela para visualizar e revogar dispositivos/sessões.

## Espaços e autorização

- [ ] `P0` Listar espaços disponíveis ao usuário.
- [ ] `P0` Selecionar espaço ativo.
- [ ] `P0` Middleware de associação e papel.
- [ ] `P0` Testes que impeçam acesso cruzado entre espaços.
- [ ] `P0` Bloquear toda escrita do `VIEWER`.

## Financeiro

- [ ] `P0` Criar, editar e arquivar contas.
- [ ] `P0` Criar, editar e arquivar categorias.
- [ ] `P0` Criar, editar e excluir receitas e despesas.
- [ ] `P0` Criar, editar e excluir transferências atomicamente.
- [ ] `P0` Listar lançamentos com filtros e cursor.
- [ ] `P0` Calcular saldo por conta e consolidado.
- [ ] `P0` Criar dashboard mensal.
- [ ] `P1` Duplicar lançamento.
- [ ] `P1` Tags de lançamento (ex.: “Cartão de crédito”): várias por lançamento, filtro com total
  e gestão na tela de Categorias. Procedures (`0007`), rotas `/tags` e telas com dados de
  demonstração escritas; falta validar no MariaDB e ligar às PBDs de lançamento.
- [ ] `P1` Importar CSV/OFX.

## Compartilhamento

- [ ] `P0` Criar convite de visualização por e-mail.
- [ ] `P0` Exibir convites pendentes e participantes ativos.
- [ ] `P0` Aceitar convite com validação do destinatário.
- [ ] `P0` Revogar convite pendente.
- [ ] `P0` Remover participante e cortar acesso imediatamente.
- [ ] `P0` Permitir que convidado saia do espaço.
- [ ] `P0` Auditar eventos de compartilhamento.
- [ ] `P2` Adicionar papel `EDITOR`.

## Interface e PWA

- [ ] `P0` Aplicar tokens visuais da MarksFin.
- [ ] `P0` Implementar layout responsivo e navegação.
- [ ] `P0` Estados de carregamento, vazio, erro e offline.
- [ ] `P0` Manifesto PWA e ícones oficiais.
- [ ] `P0` Garantir fluxo utilizável em 360 px.
- [ ] `P0` Garantir navegação por teclado.
- [ ] `P1` Tema escuro.

## Operação

- [ ] `P0` Docker de produção e proxy HTTPS.
- [ ] `P0` Segredos fora do repositório.
- [ ] `P0` Backups diários fora do servidor principal.
- [ ] `P0` Teste documentado de restauração.
- [ ] `P0` Alertas para falha de backup, disco e indisponibilidade.
- [ ] `P0` Exportação CSV exclusiva do proprietário.
- [ ] `P1` Fluxo de exportação e exclusão integral da conta.

## Investimentos (pós-MVP)

Especificação em [MODULO-INVESTIMENTOS.md](./MODULO-INVESTIMENTOS.md). Depende de espaços,
autorização e contas.

- [ ] `P1` Schema do módulo — escrito em `0005_investimentos.sql` na API; falta aplicar e validar num MariaDB real (roteiro em `backend-backlog.md`).
- [ ] `P1` Fase 1 — catálogo de ativos, operações manuais, posição com preço médio. Procedures
  (`0006`), rotas e tela com dados de demonstração escritas; falta validar as procedures no
  MariaDB e ligar a tela à API.
- [ ] `P1` Fase 1 — rotina de fechamento diário pelo `COTAHIST` da B3. Escrita
  (`npm run jobs:cotacoes`, processo `marksfin-jobs`); falta conferir com um arquivo real.
- [ ] `P1` Fase 2 — importar extratos de Negociação e Movimentação da Área do Investidor.
- [ ] `P1` Fase 2 — conciliar com o extrato de Posição.
- [ ] `P2` Fase 3 — proventos (com receita opcional), eventos corporativos, Tesouro, fundos e renda fixa na curva.
- [ ] `P2` Fase 4 — rentabilidade por cotas contra CDI/IPCA e patrimônio total no dashboard.
- [ ] `P2` Fase 5 — apoio à declaração de IR.

## Cenário de aceite final

1. João cria sua conta e recebe o espaço “Finanças de João”.
2. Cadastra duas contas e categorias.
3. Registra receita, despesa e transferência; os saldos ficam corretos.
4. Convida Marina como visualizadora.
5. Marina aceita e visualiza os dados, mas toda tentativa de escrita retorna `403`.
6. João revoga o acesso; Marina deixa de consultar o espaço imediatamente.
7. João exporta os lançamentos e o CSV preserva datas e valores.
8. O sistema é restaurado a partir de um backup em ambiente separado.

