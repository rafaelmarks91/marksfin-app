import { useMemo, useState } from "react";
import type { EChartsOption } from "echarts";

import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { ChartCard } from "../components/ChartCard";
import { EmptyState } from "../components/EmptyState";
import { StatCard } from "../components/StatCard";
import { Tabs } from "../components/Tabs";
import {
  assetClassColor,
  assetClassLabel,
  operationTypeLabel,
  operationTypeTone,
} from "../features/investments/labels";
import { Modal } from "../components/Modal";
import { useAuth } from "../features/auth/AuthContext";
import {
  useBrokers,
  useDeleteOperation,
  useInvestmentOperations,
  usePortfolioPositions,
  usePortfolioSummary,
} from "../features/investments/investmentQueries";
import { OperationModal } from "../features/investments/OperationModal";
import type { InvestmentOperation } from "../mocks/types";
import {
  formatMoney,
  formatPercent,
  formatQuantity,
  formatShortDate,
  formatSignedMoney,
  formatSignedPercent,
} from "../lib/format";

type InvestmentsTab = "OVERVIEW" | "POSITIONS" | "OPERATIONS";

const tabs: { value: InvestmentsTab; label: string }[] = [
  { value: "OVERVIEW", label: "Visão geral" },
  { value: "POSITIONS", label: "Ativos" },
  { value: "OPERATIONS", label: "Operações" },
];

function resultTone(value: string): "positive" | "negative" | "neutral" {
  const amount = Number(value);
  if (amount > 0) return "positive";
  if (amount < 0) return "negative";
  return "neutral";
}

const resultClass = {
  positive: "stat-card__value--positive",
  negative: "stat-card__value--negative",
  neutral: "",
} as const;

export function InvestmentsPage() {
  const { spaceId, role } = useAuth();
  const canEdit = role === "OWNER";
  const [tab, setTab] = useState<InvestmentsTab>("OVERVIEW");
  const [isCreating, setIsCreating] = useState(false);
  const [deleting, setDeleting] = useState<InvestmentOperation | null>(null);

  const summaryQuery = usePortfolioSummary(spaceId);
  const positionsQuery = usePortfolioPositions(spaceId);
  const operationsQuery = useInvestmentOperations(spaceId);
  const brokersQuery = useBrokers(spaceId);
  const deleteOperation = useDeleteOperation(spaceId);

  const summary = summaryQuery.data;
  const positions = useMemo(() => positionsQuery.data ?? [], [positionsQuery.data]);
  const operations = operationsQuery.data?.items ?? [];
  const stalePositions = positions.filter((position) => position.priceStale);
  const allocation = useMemo(() => summary?.allocation ?? [], [summary]);

  const allocationOption: EChartsOption = useMemo(
    () => ({
      color: allocation.map((item) => assetClassColor[item.assetClass]),
      tooltip: {
        trigger: "item",
        valueFormatter: (value) => formatMoney(value as number),
      },
      legend: {
        bottom: 0,
        textStyle: { color: "#667371", fontSize: 12 },
      },
      series: [
        {
          type: "pie",
          radius: ["45%", "70%"],
          avoidLabelOverlap: true,
          label: { show: false },
          data: allocation.map((item) => ({
            name: assetClassLabel[item.assetClass],
            value: Number(item.marketValue),
          })),
        },
      ],
    }),
    [allocation],
  );

  if (summaryQuery.isLoading) {
    return (
      <div>
        <h1 className="page-title">Investimentos</h1>
        <p className="page-subtitle">Carregando a carteira…</p>
      </div>
    );
  }

  if (summaryQuery.isError || !summary) {
    return (
      <div>
        <h1 className="page-title">Investimentos</h1>
        <Card>
          <EmptyState
            title="Não foi possível carregar a carteira"
            description="Tente de novo em instantes."
          />
        </Card>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Investimentos</h1>
          <p className="page-subtitle">
            Posição em {formatShortDate(summary.date)}, pelo fechamento do último pregão da B3.
          </p>
        </div>
        {canEdit && <Button onClick={() => setIsCreating(true)}>+ Nova operação</Button>}
      </div>

      <div className="section">
        <Tabs items={tabs} value={tab} onChange={setTab} label="Seções de investimentos" />
      </div>

      {summary.priceStale && (
        <div className="section">
          <Card className="investments-notice">
            <Badge tone="warning">Preço desatualizado</Badge>
            <span>
              {stalePositions.map((position) => position.code).join(", ")} ainda sem cotação
              recente: o valor exibido usa o custo de compra.
            </span>
          </Card>
        </div>
      )}

      {tab === "OVERVIEW" && positions.length === 0 && (
        <div className="section">
          <Card>
            <EmptyState
              title="Nenhum ativo em carteira"
              description="Registre a primeira compra em “Nova operação”. O preço de ações, FIIs, ETFs e BDRs é atualizado sozinho pelo fechamento da B3."
            />
          </Card>
        </div>
      )}

      {tab === "OVERVIEW" && positions.length > 0 && (
        <>
          <div className="section grid-4">
            <StatCard label="Patrimônio investido" value={formatMoney(summary.marketValue)} />
            <StatCard label="Valor aplicado" value={formatMoney(summary.costBasis)} />
            <StatCard
              label="Resultado não realizado"
              value={formatSignedMoney(summary.unrealizedResult)}
              tone={resultTone(summary.unrealizedResult) === "negative" ? "negative" : "positive"}
              hint={
                summary.unrealizedPercent === null
                  ? undefined
                  : `${formatSignedPercent(summary.unrealizedPercent)} sobre o valor aplicado`
              }
            />
            <StatCard
              label="Resultado realizado"
              value={formatSignedMoney(summary.realizedResult)}
              tone={resultTone(summary.realizedResult) === "negative" ? "negative" : "positive"}
              hint="Vendas e resgates, já descontado o preço médio"
            />
          </div>

          <div className="section grid-2">
            <ChartCard
              title="Alocação por classe"
              option={allocationOption}
              summary={allocation.map((item) => ({
                label: assetClassLabel[item.assetClass],
                value: `${formatMoney(item.marketValue)} (${formatPercent(item.percent)})`,
              }))}
            />
            <Card>
              <h3 className="chart-card__title">Maiores posições</h3>
              {positions.slice(0, 5).map((position) => (
                <div className="investments-top__row" key={position.assetId}>
                  <div className="investments-top__info">
                    <span
                      className="investments-top__dot"
                      style={{ background: assetClassColor[position.assetClass] }}
                      aria-hidden="true"
                    />
                    <div>
                      <div className="investments-top__code">{position.code}</div>
                      <div className="investments-top__meta">
                        {assetClassLabel[position.assetClass]} ·{" "}
                        {formatPercent(position.portfolioPercent)} da carteira
                      </div>
                    </div>
                  </div>
                  <strong className="money">{formatMoney(position.marketValue)}</strong>
                </div>
              ))}
            </Card>
          </div>
        </>
      )}

      {tab === "POSITIONS" && (
        <div className="section">
          <Card>
            {positions.length === 0 ? (
              <EmptyState
                title="Nenhum ativo em carteira"
                description="Registre uma compra para começar a acompanhar a carteira."
              />
            ) : (
              <div className="table-scroll">
                <table className="data-table investments-table">
                  <thead>
                    <tr>
                      <th scope="col">Ativo</th>
                      <th scope="col" className="is-numeric">
                        Quantidade
                      </th>
                      <th scope="col" className="is-numeric">
                        Preço médio
                      </th>
                      <th scope="col" className="is-numeric">
                        Último preço
                      </th>
                      <th scope="col" className="is-numeric">
                        Valor
                      </th>
                      <th scope="col" className="is-numeric">
                        Resultado
                      </th>
                      <th scope="col" className="is-numeric">
                        % carteira
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {positions.map((position) => {
                      const tone = resultTone(position.unrealizedResult);
                      return (
                        <tr key={position.assetId}>
                          <td data-label="Ativo">
                            <div className="investments-asset">
                              <strong>{position.code}</strong>
                              <span className="investments-asset__meta">
                                {position.name} · {assetClassLabel[position.assetClass]}
                              </span>
                            </div>
                          </td>
                          <td data-label="Quantidade" className="is-numeric">
                            {formatQuantity(position.quantity)}
                          </td>
                          <td data-label="Preço médio" className="is-numeric money">
                            {formatMoney(position.averagePrice)}
                          </td>
                          <td data-label="Último preço" className="is-numeric money">
                            {position.lastPrice === null ? (
                              <Badge tone="warning">Sem cotação</Badge>
                            ) : (
                              <>
                                {formatMoney(position.lastPrice)}
                                {position.priceStale && (
                                  <>
                                    {" "}
                                    <Badge tone="warning">Desatualizado</Badge>
                                  </>
                                )}
                              </>
                            )}
                          </td>
                          <td data-label="Valor" className="is-numeric money">
                            {formatMoney(position.marketValue)}
                          </td>
                          <td
                            data-label="Resultado"
                            className={`is-numeric money ${resultClass[tone]}`}
                          >
                            {formatSignedMoney(position.unrealizedResult)}
                            {position.unrealizedPercent !== null &&
                              ` (${formatSignedPercent(position.unrealizedPercent)})`}
                          </td>
                          <td data-label="% carteira" className="is-numeric">
                            {formatPercent(position.portfolioPercent)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "OPERATIONS" && (
        <div className="section">
          <Card>
            {operations.length === 0 ? (
              <EmptyState
                title="Nenhuma operação registrada"
                description="Compras, vendas e transferências entre corretoras aparecem aqui."
              />
            ) : (
              <div className="table-scroll">
                <table className="data-table investments-table">
                  <thead>
                    <tr>
                      <th scope="col">Data</th>
                      <th scope="col">Ativo</th>
                      <th scope="col">Tipo</th>
                      <th scope="col" className="is-numeric">
                        Quantidade
                      </th>
                      <th scope="col" className="is-numeric">
                        Preço
                      </th>
                      <th scope="col" className="is-numeric">
                        Valor
                      </th>
                      <th scope="col" className="is-numeric">
                        Taxas
                      </th>
                      <th scope="col">Corretora</th>
                      {canEdit && (
                        <th scope="col">
                          <span className="sr-only">Ações</span>
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {operations.map((operation) => (
                      <tr key={operation.id}>
                        <td data-label="Data">{formatShortDate(operation.tradeDate)}</td>
                        <td data-label="Ativo">{operation.assetCode}</td>
                        <td data-label="Tipo">
                          <Badge tone={operationTypeTone[operation.type]}>
                            {operationTypeLabel[operation.type]}
                          </Badge>
                        </td>
                        <td data-label="Quantidade" className="is-numeric">
                          {formatQuantity(operation.quantity)}
                        </td>
                        <td data-label="Preço" className="is-numeric money">
                          {formatMoney(operation.unitPrice)}
                        </td>
                        <td data-label="Valor" className="is-numeric money">
                          {formatMoney(operation.grossAmount)}
                        </td>
                        <td data-label="Taxas" className="is-numeric money">
                          {Number(operation.fees) > 0 ? formatMoney(operation.fees) : "—"}
                        </td>
                        <td data-label="Corretora">{operation.accountName}</td>
                        {canEdit && (
                          <td>
                            <button
                              type="button"
                              className="icon-button"
                              aria-label={`Excluir operação de ${operation.assetCode} em ${formatShortDate(operation.tradeDate)}`}
                              title="Excluir"
                              onClick={() => setDeleting(operation)}
                            >
                              🗑️
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {isCreating && spaceId && (
        <OperationModal
          spaceId={spaceId}
          brokers={brokersQuery.data ?? []}
          onClose={() => setIsCreating(false)}
        />
      )}

      {deleting && (
        <Modal
          title="Excluir operação"
          onClose={() => setDeleting(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setDeleting(null)}>
                Cancelar
              </Button>
              <Button
                variant="primary"
                disabled={deleteOperation.isPending}
                onClick={() =>
                  deleteOperation.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
                }
              >
                Excluir
              </Button>
            </>
          }
        >
          <p>
            {operationTypeLabel[deleting.type]} de {formatQuantity(deleting.quantity)}{" "}
            {deleting.assetCode} em {formatShortDate(deleting.tradeDate)}. O preço médio e a posição
            são recalculados.
          </p>
          {deleteOperation.isError && (
            <p className="field__error" role="alert">
              {deleteOperation.error instanceof Error
                ? deleteOperation.error.message
                : "Não foi possível excluir."}
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
