# MarksFin — módulo de investimentos

**Versão:** 0.1
**Status:** fase 1 em produção (procedures em `0017_pbd_investimentos_fase1.sql`, rotas na API, rotina de cotações e tela ligada à API). As operações ficam numa corretora (conta `INVESTMENT`), cadastrada na própria tela de nova operação
**Depende de:** espaços, autorização e contas (P0 do [backlog do MVP](./BACKLOG-MVP.md))

Consolidador de carteira: reúne em um só lugar as posições que o usuário tem em várias
corretoras, calcula preço médio, valor de mercado, proventos e rentabilidade, e alimenta o
patrimônio do dashboard.

## 1. Escopo

### Incluído

- Catálogo de ativos: ações, FIIs, ETFs, BDRs, Tesouro Direto, renda fixa (CDB, LCI, LCA,
  debêntures), fundos e “outros”.
- Lançamento manual de compras, vendas, subscrições, transferências de custódia, resgates e
  vencimentos.
- Importação dos extratos da Área do Investidor da B3 (Negociação, Movimentação e Posição).
- Posição consolidada por ativo e por corretora, com preço médio e resultado.
- Proventos (dividendos, JCP, rendimentos de FII, juros) e eventos corporativos (desdobramento,
  grupamento, bonificação, incorporação, restituição de capital).
- Preço de fechamento diário a partir de fontes públicas.
- Rentabilidade pelo método de cotas, comparada a CDI e IPCA.
- Patrimônio total no dashboard: saldo das contas + valor de mercado da carteira.

### Fora deste módulo (por ora)

- Cotação em tempo real (continua fora do MVP — ver [documentação técnica](./documentacao-tecnica.md#1-escopo-do-mvp)).
- Cálculo e emissão de DARF / apuração mensal de IR (planejado como fase 5).
- Criptoativos, derivativos (opções, termo, futuro) e aluguel de ações.
- Integração com a API oficial da B3 (ver decisão D1).

## 2. Decisões

| # | Decisão | Motivo |
|---|---|---|
| D1 | **B3 por importação de extratos, não pela API oficial.** | A API da Área do Investidor exige contratação como instituição/fintech, tarifação, avaliação e homologação. O MarksFin é pessoal e auto-hospedado. Os extratos que o próprio investidor baixa são oficiais, gratuitos e trazem os mesmos dados. Registrado como ADR-010 no repositório da API. |
| D2 | **Preço de fechamento diário, de fontes públicas.** | COTAHIST (B3), Tesouro Transparente, CVM e Banco Central são oficiais e gratuitos. Uma rotina noturna basta para um consolidador. |
| D3 | **Carteira é um livro separado dos lançamentos.** | Compra e venda de ativos não viram `transactions`. A conta `INVESTMENT` continua representando o **saldo em dinheiro** na corretora; os ativos ficam em `investment_operations`. Evita misturar fluxo de caixa com variação de patrimônio. |
| D4 | **Provento pode virar receita, por escolha do usuário.** | Ao registrar ou importar um provento pago, o usuário escolhe se ele gera uma receita (`INCOME`) na conta de custódia. O vínculo fica em `investment_income.transaction_id`; excluir o provento exclui a receita na mesma transação. |
| D5 | **Preço médio por espaço e ativo, somando todas as corretoras.** | É como a Receita Federal exige para pessoa física. A tela mostra também a quantidade em cada corretora. |
| D6 | **Toda regra de cálculo nas procedures.** | Mesmo padrão do ADR-001: o backend lê os arquivos e busca preços, mas preço médio, posição, eventos e rentabilidade são calculados no MariaDB. |

## 3. Fontes de dados

| Dado | Fonte | Como chega |
|---|---|---|
| Compras e vendas em bolsa | Área do Investidor B3 → Extratos → **Negociação** | Upload do arquivo pelo usuário |
| Proventos, eventos, transferências, Tesouro, renda fixa | Área do Investidor B3 → Extratos → **Movimentação** | Upload do arquivo pelo usuário |
| Conferência das quantidades | Área do Investidor B3 → Extratos → **Posição** | Upload; só concilia, não grava operação |
| Fechamento de ações, FIIs, ETFs, BDRs | [Cotações históricas B3](https://www.b3.com.br/pt_br/market-data-e-indices/servicos-de-dados/market-data/historico/mercado-a-vista/cotacoes-historicas/) (arquivo `COTAHIST`, layout em texto de largura fixa) | Rotina diária |
| Preço unitário do Tesouro Direto | Tesouro Transparente (dados abertos) | Rotina diária |
| Cota de fundos | CVM — informe diário de fundos (dados abertos) | Rotina diária |
| CDI, Selic, IPCA | Banco Central — SGS | Rotina diária |
| Renda fixa privada (CDB, LCI…) | Marcação na curva pelo indexador, ou preço manual | Procedure / usuário |

Os dados da B3 são para uso informativo, conforme os termos do site. O MarksFin só os usa para
valorizar a carteira do próprio usuário, sem redistribuir.

## 4. Modelo de dados

Detalhes de colunas e restrições estão comentados na migração `0016_investimentos.sql`. Resumo:

```text
financial_spaces ──< assets (privados)       assets (globais, space_id NULL)
       │                    │                         │
       │                    └──< asset_prices >───────┘
       ├──< custody_account_links >── accounts (INVESTMENT)
       ├──< investment_import_batches
       ├──< investment_operations >── assets, accounts
       ├──< corporate_events      >── assets, accounts
       ├──< investment_income     >── assets, accounts, transactions (opcional)
       └──< portfolio_daily
benchmark_rates (CDI, SELIC, IPCA — globais)
```

| Tabela | Papel |
|---|---|
| `assets` | Catálogo. Global (listado em bolsa, Tesouro, fundo) ou privado do espaço. |
| `asset_prices` | Fechamento diário por ativo. |
| `benchmark_rates` | Séries do Banco Central. |
| `investment_import_batches` | Um arquivo importado: hash, contadores, resumo. O arquivo bruto não é guardado. |
| `custody_account_links` | Nome da corretora no extrato B3 → conta `INVESTMENT` do espaço. |
| `investment_operations` | Compra, venda, subscrição, transferência de custódia, resgate, vencimento. |
| `corporate_events` | Desdobramento, grupamento, bonificação, conversão, restituição de capital. |
| `investment_income` | Proventos provisionados e pagos. |
| `portfolio_daily` | Fotografia diária da carteira para rentabilidade e gráfico de evolução. |

**Precisão:** dinheiro em `DECIMAL(15,2)`; quantidade em `DECIMAL(24,8)`; preço unitário em
`DECIMAL(20,8)`. Valores trafegam na API como strings decimais, como no resto do contrato.

## 5. Regras de cálculo

Todas implementadas nas procedures. Os eventos de um ativo são processados em ordem de data; no
mesmo dia, a ordem é: eventos corporativos → compras/entradas → vendas/saídas.

### Preço médio e resultado

- **Compra / subscrição:** `quantidade += q`; `custo += valor bruto + taxas`.
- **Venda:** `custo -= preço médio × q`; `quantidade -= q`.
  Resultado realizado = `valor bruto − taxas − preço médio × q`. Vender não altera o preço médio.
- **Transferência de custódia:** muda a quantidade por corretora, nunca o custo total nem o preço médio.
  A saída (`TRANSFER_OUT`) sai pelo preço médio. A entrada (`TRANSFER_IN`) sem valor é a outra
  ponta de uma transferência entre corretoras e entra pelo preço médio atual; com valor
  informado, é uma entrada externa (herança, posição anterior ao MarksFin) e o custo é esse valor.
- **Resgate / vencimento:** tratado como venda pelo valor recebido.
- Quantidade zerada zera o custo; uma compra posterior recomeça o preço médio.
- Venda maior do que a posição é recusada (`QUANTIDADE_INSUFICIENTE`), a menos que venha de
  importação — nesse caso a linha fica pendente e a importação termina como `PARTIAL`.

### Eventos corporativos

| Evento | Quantidade | Custo total |
|---|---|---|
| Desdobramento / grupamento | `× fator` ou `+ quantity_delta` | igual |
| Bonificação | `+ quantity_delta` | `+ custo atribuído` (`cost_amount`) |
| Conversão / incorporação | passa para `target_asset_id` (`× fator`) | passa inteiro para o novo ativo |
| Restituição de capital | igual | `− cost_amount` |

### Valor de mercado

- `quantidade × último fechamento até a data consultada`.
- Sem preço (ativo novo, fonte fora do ar): usa o preço médio e marca `priceStale: true`. A tela
  mostra o aviso; o dashboard nunca esconde que o valor está desatualizado.
- Preço de fonte pública com mais de 7 dias também marca `priceStale`. Ativo com preço manual só
  é marcado quando não tem preço nenhum.
- Renda fixa pós-fixada sem preço: valor corrigido pelo indexador (`indexer` × `indexer_rate`)
  usando `benchmark_rates`. Prefixada: taxa contratada. É estimativa “na curva” e aparece assim.

### Rentabilidade (método de cotas)

A cada dia útil: `cota(d) = cota(d−1) × (valor(d) − fluxo(d) + proventos(d)) / valor(d−1)`.
A cota começa em 1 no primeiro aporte. Aportes e retiradas não mexem na cota, então a
rentabilidade mede o desempenho dos ativos e pode ser comparada diretamente ao CDI e ao IPCA
acumulados no mesmo período.

## 6. Importação dos extratos da B3

### Fluxo

1. O usuário entra na [Área do Investidor](https://www.investidor.b3.com.br), abre **Extratos**,
   escolhe Negociação, Movimentação ou Posição, filtra o período e baixa a planilha.
2. Envia o arquivo em **Investimentos → Importar**.
3. A API lê a planilha em memória (o arquivo não vai para disco), normaliza cada linha e chama
   `investimentos_importar` com as linhas em JSON.
4. A procedure, numa única transação: recusa arquivo repetido (`file_sha256`), resolve corretora
   e ativo, ignora linhas já importadas (`source_row_hash`), grava o resto e devolve o resumo.
5. Corretora sem vínculo em `custody_account_links` → resposta `INSTITUICAO_NAO_MAPEADA` com a
   lista de nomes; a tela pede para ligar cada nome a uma conta `INVESTMENT` (ou criar uma) e
   reenviar.

### O que cada extrato gera

| Extrato | Linhas usadas | Gera |
|---|---|---|
| Negociação | compra e venda | `investment_operations` (BUY/SELL) |
| Movimentação | dividendo, JCP, rendimento, juros | `investment_income` |
| Movimentação | desdobro, grupamento, bonificação, atualização, incorporação | `corporate_events` |
| Movimentação | transferência de custódia, resgate, vencimento, compra/venda de Tesouro | `investment_operations` |
| Movimentação | liquidação de negócios já vindos da Negociação | ignoradas (evita contar duas vezes) |
| Posição | todas | nada é gravado; compara com a posição calculada e lista divergências |

**Antes de escrever o parser**, os rótulos e colunas precisam ser confirmados com arquivos reais
baixados da Área do Investidor — a B3 muda o layout sem aviso. Esses arquivos, com valores
alterados, viram fixtures de teste do parser. A taxa de corretagem não aparece nesses
extratos: o usuário pode completar `fees` manualmente a partir da nota de corretagem.

### Idempotência

`source_row_hash = SHA-256(tipo do extrato | data | corretora | código | tipo de movimento |
quantidade | preço | valor | n)`, onde `n` é a ordem da linha entre linhas idênticas no mesmo
arquivo. Assim, duas execuções iguais no mesmo dia continuam sendo duas operações, e importar de
novo um período sobreposto não duplica nada.

### Privacidade

O arquivo bruto não é persistido nem registrado em log. Ficam só o nome do arquivo, o hash e o
resumo da importação. Importar é escrita: exige `OWNER` e gera evento em `audit_logs`.

## 7. Rotinas agendadas

Um segundo processo no `ecosystem.config.cjs` do PM2 (`marksfin-jobs`, com `cron_restart` e
`autorestart: false`), separado da API. Cada rotina baixa a fonte, normaliza e grava via PBD.

| Rotina | Horário (dias úteis) | PBD |
|---|---|---|
| Fechamento B3 (`COTAHIST` diário) | 21h, nova tentativa às 7h | `cotacoes_gravar` |
| Tesouro Direto | 21h | `cotacoes_gravar` |
| Cotas CVM | 8h (D+1) | `cotacoes_gravar` |
| CDI, Selic, IPCA | 8h | `indices_gravar` |
| Fotografia da carteira | depois das anteriores | `carteira_fotografar` |

Só ativos que estão em alguma carteira recebem preço. Quando um ativo global novo entra no
catálogo, a rotina busca o histórico desde a primeira operação (arquivos mensais/anuais do
`COTAHIST`). Falha de rotina gera alerta, como os de backup.

## 8. Contrato da API

Prefixo `/api/v1`. Leitura: membro do espaço. Escrita: `OWNER`. Mesmo envelope de erro e
mesmas regras do [contrato da API](./CONTRATO-API.md).

| Método | Rota | PBD |
|---|---|---|
| GET | `/spaces/:spaceId/portfolio?date=` | `carteira_resumo` |
| GET | `/spaces/:spaceId/portfolio/positions?date=&assetClass=` | `carteira_posicoes` |
| GET | `/spaces/:spaceId/portfolio/positions/:assetId` | `carteira_posicao_detalhe` (depois da fase 1) |
| GET | `/spaces/:spaceId/portfolio/performance?from=&to=&benchmark=CDI` | `carteira_rentabilidade` |
| GET/POST | `/spaces/:spaceId/portfolio/operations` | `operacoes_listar` / `operacao_criar` |
| PATCH/DELETE | `/spaces/:spaceId/portfolio/operations/:id` | `operacao_atualizar` / `operacao_excluir` |
| GET/POST | `/spaces/:spaceId/portfolio/income` | `proventos_listar` / `provento_criar` |
| PATCH/DELETE | `/spaces/:spaceId/portfolio/income/:id` | `provento_atualizar` / `provento_excluir` |
| GET/POST | `/spaces/:spaceId/portfolio/events` | `eventos_listar` / `evento_criar` |
| DELETE | `/spaces/:spaceId/portfolio/events/:id` | `evento_excluir` |
| GET | `/spaces/:spaceId/assets?search=` | `ativos_buscar` (globais + privados do espaço) |
| POST | `/spaces/:spaceId/assets` | `ativo_cadastrar` (201; 200 quando o ativo global já existia) |
| POST | `/spaces/:spaceId/assets/:id/prices` | `ativo_preco_manual` (só ativos privados) |
| GET/PUT | `/spaces/:spaceId/portfolio/institution-links` | `custodia_vinculos_listar` / `custodia_vinculos_salvar` |
| POST | `/spaces/:spaceId/portfolio/imports` (multipart) | `investimentos_importar` |
| GET | `/spaces/:spaceId/portfolio/imports[/:id]` | `importacoes_listar` / `importacao_obter` |

Rotas da fase 1 já implementadas: busca e cadastro de ativos, preço manual, resumo, posições e
operações (listar, criar, alterar, excluir). `GET /assets` devolve a lista direto;
`GET /portfolio/positions` devolve `{ date, positions }`, e cada posição traz `accounts` com a
quantidade em cada corretora. Sem `date`, a API usa a data de hoje em `America/Sao_Paulo`.

Exemplo de compra manual:

```json
{
  "accountId": "uuid",
  "assetId": "uuid",
  "type": "BUY",
  "tradeDate": "2026-11-10",
  "quantity": "100",
  "unitPrice": "37.42",
  "fees": "4.90",
  "notes": null
}
```

Exemplo de `GET /portfolio`:

```json
{
  "date": "2026-11-23",
  "marketValue": "152340.18",
  "costBasis": "138900.00",
  "unrealizedResult": "13440.18",
  "incomeLast12Months": "6120.45",
  "priceStale": false,
  "allocation": [
    { "assetClass": "STOCK", "marketValue": "61200.00", "percent": "40.17" },
    { "assetClass": "FII", "marketValue": "38400.00", "percent": "25.21" }
  ]
}
```

O dashboard existente (`/dashboard`) passa a devolver também `investmentsMarketValue` e
`netWorth` (saldo das contas + carteira).

## 9. Interface

Nova rota `/investimentos`. No desktop, item próprio no menu lateral; no celular, entrada em
**Mais** e um cartão “Investimentos” na Visão geral com o valor da carteira e a variação no mês.

| Aba | Conteúdo |
|---|---|
| Visão geral | Patrimônio investido, resultado, proventos em 12 meses, alocação por classe (rosca), evolução da cota contra CDI (linha) |
| Ativos | Tabela por ativo: quantidade, preço médio, último preço, valor, resultado, % da carteira; detalhe por corretora |
| Proventos | Recebidos e provisionados por mês (barras) e lista |
| Operações | Lista com filtros e formulário de lançamento |
| Importar | Upload, vínculo de corretoras, histórico de importações e divergências da conciliação |

Valores e percentuais chegam prontos da API, como no resto do app (documentação técnica, §9).
Gráficos usam ECharts e os tokens do [sistema visual](./SISTEMA-VISUAL.md).

## 10. Fases

| Fase | Entrega | Pronto quando |
|---|---|---|
| 1 | Catálogo, operações manuais, posição com preço médio, preços `COTAHIST` | Compras e vendas de ações em duas corretoras mostram preço médio e valor de mercado corretos |
| 2 | Importação Negociação + Movimentação + conciliação com Posição | Importar o mesmo extrato duas vezes não duplica nada; a conciliação bate com o extrato de Posição |
| 3 | Proventos (com receita opcional), eventos corporativos, Tesouro, fundos, renda fixa na curva | Desdobramento e bonificação ajustam o preço médio; provento vira receita e sai junto |
| 4 | `portfolio_daily`, rentabilidade por cotas contra CDI/IPCA, patrimônio no dashboard | Aporte no meio do mês não altera a rentabilidade do período |
| 5 | Apoio ao IR: resultado mensal por tipo, isenção de R$ 20 mil em ações, day trade, posição em 31/12 | Relatório anual confere com o informe da corretora |

### Critérios gerais

- `VIEWER` vê a carteira, mas toda escrita (incluindo importação) retorna `403`.
- Um espaço nunca enxerga operação, provento, evento ou ativo privado de outro.
- Valores exatos em soma, exportação e cálculo de preço médio (sem ponto flutuante em nenhuma camada).
- Arquivo importado não fica no servidor depois da requisição.

## 11. Pontos em aberto

- O app de exemplo separa contas em PF e PJ (`profile` em `src/mocks/types.ts`), mas o schema de
  `accounts` não tem esse campo. Se investimentos de PJ entrarem, o preço médio precisa ser
  por perfil, não só por espaço.
- Quem mantém o catálogo global: criação automática na importação (código + nome do extrato) ou
  só o admin. Proposta: automática, com classe inferida pelo código (final `11` → FII/ETF a
  confirmar) e editável pelo admin.
- Confirmar os layouts reais dos três extratos com arquivos baixados (ver §6).
- Taxas de corretagem: aceitar só manual ou importar notas de corretagem em PDF numa fase futura.
