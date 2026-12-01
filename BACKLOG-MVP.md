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

Cadastro **fechado**: não existe mais rota pública de auto-cadastro. Só um administrador cria ou
convida uma conta nova — ver [Administração da plataforma](#administração-da-plataforma).

- [ ] `P0` Aceitar convite de cadastro e criar o espaço inicial (PBD pronta e testada; falta a
  rota Fastify e a tela).
- [ ] `P0` Login e logout com sessão opaca (PBDs prontas e testadas; falta a rota Fastify).
- [ ] `P0` Proteger rotas da API e interface.
- [ ] `P0` Recuperar e redefinir senha (PBDs prontas e testadas; falta a rota Fastify).
- [ ] `P0` Revogar sessões depois da troca de senha (já é o comportamento da PBD de redefinir
  senha).
- [ ] `P1` Tela para visualizar e revogar dispositivos/sessões.

## Administração da plataforma

Painel separado, SPA própria (`master.marksfin.com.br`, repositório à parte) — não é uma tela
dentro do app principal. PBDs prontas e testadas em `0004_admin.sql`; falta o backend expor as
rotas e o front-end do master existir.

- [ ] `P0` Login do admin (mesmo mecanismo de sessão do app principal; `is_admin` decide o
  acesso).
- [ ] `P0` Listar usuários da plataforma com status e quantidade de espaços.
- [ ] `P0` Ativar/desativar usuário (desativar revoga sessões ativas na hora).
- [ ] `P0` Convidar novo usuário por e-mail (cria conta independente, não acesso de visualização
  a um espaço existente).
- [ ] `P0` Listar e revogar convites de cadastro pendentes.
- [ ] `P1` Métricas básicas de uso (usuários ativos, espaços criados).

## Espaços e autorização

- [ ] `P0` Listar espaços disponíveis ao usuário.
- [ ] `P0` Selecionar espaço ativo.
- [ ] `P0` Middleware de associação e papel.
- [ ] `P0` Testes que impeçam acesso cruzado entre espaços.
- [ ] `P0` Bloquear toda escrita do `VIEWER`.

## Financeiro

Escopo: fluxo mensal de duas contas fixas, PJ e PF — a PJ recebe, paga as despesas da empresa
e transfere para a PF, que paga as despesas pessoais. Ver ADR-008 no repositório da API. Não há
cadastro de contas.

- [ ] `P0` Criar, editar e arquivar categorias (receita, despesa e transferência PJ→PF; criar
  já existe, falta editar/arquivar).
- [x] `P0` Planilha de lançamentos (categoria × mês, por PF/PJ): editar célula clicando, nova
  linha/nova coluna, descrição livre por linha. Substitui a listagem com filtros — ver
  [documentacao-tecnica.md](./documentacao-tecnica.md).
- [x] `P0` Transferência PJ→PF como categoria própria: lançada na planilha PJ, entra sozinha na
  PF (um único registro).
- [x] `P0` Saldo acumulado mês a mês por conta (rodapé da planilha e dashboard).
- [x] `P0` Imposto automático: % da receita da PJ lançada no mês seguinte, alíquota informada
  uma vez.
- [x] `P0` Dashboard mensal: fluxo de cada conta, evolução dos saldos, despesas por categoria e
  movimento mês a mês.
- [x] `P0` Vencimento (dia fixo na linha) e status pago/em aberto/atrasado nas despesas.
- [x] `P0` Área de notificações com lembretes de pagamento (3 dias antes, no dia e enquanto
  atrasada) e push via OneSignal — falta criar o app no OneSignal e configurar as chaves.
- [x] `P0` Despesa recorrente (marcada na linha): o último valor se repete a cada mês novo.
- [ ] `P1` App Android nativo usando o mesmo OneSignal (`login(userId)`).
- [ ] `P1` Duplicar lançamento.
- [x] `P1` Tags da planilha (ex.: “Cartão de crédito”): várias por linha, total do mês por tag em
  Lançamentos e gestão na tela de Categorias (`0018_tags.sql`, rotas `/tags` e
  `/budget-rows/:rowId/tags`).
- [ ] `P1` Importar CSV/OFX.

## Compartilhamento

Vive na mesma tela de "Perfil e segurança" (`/perfil`) — ver
[documentacao-tecnica.md](./documentacao-tecnica.md).

- [x] `P0` Criar convite de visualização por e-mail.
- [x] `P0` Exibir convites pendentes e participantes ativos.
- [ ] `P0` Aceitar convite com validação do destinatário — falta a tela pública de aceite
  (as procedures de emissão/listagem/revogação já existem, o aceite ainda não).
- [x] `P0` Revogar convite pendente.
- [x] `P0` Remover participante e cortar acesso imediatamente.
- [x] `P0` Permitir que convidado saia do espaço.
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

- [x] `P1` Schema do módulo — `0016_investimentos.sql` na API, validado (roteiro em `backend-backlog.md`).
- [x] `P1` Fase 1 — corretoras, catálogo de ativos, operações manuais, posição com preço médio
  (`0017`), com a tela ligada à API.
- [ ] `P1` Fase 1 — rotina de fechamento diário pelo `COTAHIST` da B3. Escrita
  (`npm run jobs:cotacoes`, processo `marksfin-jobs`); falta conferir com um arquivo real.
- [ ] `P1` Fase 2 — importar extratos de Negociação e Movimentação da Área do Investidor.
- [ ] `P1` Fase 2 — conciliar com o extrato de Posição.
- [ ] `P2` Fase 3 — proventos (com receita opcional), eventos corporativos, Tesouro, fundos e renda fixa na curva.
- [ ] `P2` Fase 4 — rentabilidade por cotas contra CDI/IPCA e patrimônio total no dashboard.
- [ ] `P2` Fase 5 — apoio à declaração de IR.

## Cenário de aceite final

1. Rafael (admin) convida João pelo painel master; João recebe o e-mail, aceita o convite e cria
   sua conta — ganha o espaço “Finanças de João”.
2. Cadastra as categorias (receita, despesas, transferência PJ→PF).
3. Registra a receita e as despesas da PJ, a transferência para a PF e as despesas pessoais; os
   saldos das duas contas ficam corretos e acumulam para o mês seguinte.
4. Convida Marina como visualizadora (convite de compartilhamento, diferente do convite de
   cadastro — Marina só vê o espaço de João, não ganha conta própria).
5. Marina aceita e visualiza os dados, mas toda tentativa de escrita retorna `403`.
6. João revoga o acesso; Marina deixa de consultar o espaço imediatamente.
7. João exporta os lançamentos e o CSV preserva datas e valores.
8. Rafael desativa a conta de João pelo painel master; João é deslogado imediatamente e não
   consegue mais entrar.
9. O sistema é restaurado a partir de um backup em ambiente separado.

