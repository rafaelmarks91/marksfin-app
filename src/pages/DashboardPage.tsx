import { useMemo, useState } from "react";
import type { EChartsOption } from "echarts";

import { ChartCard } from "../components/ChartCard";
import { PeriodSelector } from "../components/PeriodSelector";
import { Card } from "../components/Card";
import { EmptyState } from "../components/EmptyState";
import { useAuth } from "../features/auth/AuthContext";
import { useDashboard, useMonthlySummary } from "../features/finance/dashboardQueries";
import type { CategoryExpense, MonthlySummaryItem } from "../mocks/types";
import { currentMonth, formatMoney, formatMonthShortLabel, shiftMonth } from "../lib/format";

const HISTORY_MONTHS = 6;
const PROJECTION_WINDOW = 3;
const PJ_COLOR = "#00a99d";
const PF_COLOR = "#5b5fef";
const FALLBACK_PALETTE = [
  "#00a99d",
  "#5b5fef",
  "#ffb020",
  "#ff5c5c",
  "#23855b",
  "#59e5d7",
  "#0b4945",
  "#b86f00",
];

interface FlowLine {
  label: string;
  value: number;
  sign: "+" | "−";
}

interface FlowCardProps {
  title: string;
  opening: number;
  lines: FlowLine[];
  closing: number;
  projection: number | null;
  nextMonthLabel: string;
}

function moneyClassName(value: number): string {
  return value < 0 ? "money money--negative" : "money";
}

function FlowCard({ title, opening, lines, closing, projection, nextMonthLabel }: FlowCardProps) {
  return (
    <Card className="flow-card">
      <h3 className="flow-card__title">{title}</h3>
      <div className="flow-card__line">
        <span>Saldo do mês anterior</span>
        <span className={moneyClassName(opening)}>{formatMoney(opening)}</span>
      </div>
      {lines.map((line) => (
        <div className="flow-card__line" key={line.label}>
          <span>
            <span className="flow-card__sign" aria-hidden="true">
              {line.sign}
            </span>{" "}
            {line.label}
          </span>
          <span className={line.sign === "+" ? "money money--positive" : "money money--negative"}>
            {formatMoney(line.value)}
          </span>
        </div>
      ))}
      <div className="flow-card__line flow-card__line--total">
        <span>Saldo final</span>
        <strong className={moneyClassName(closing)}>{formatMoney(closing)}</strong>
      </div>
      {projection !== null && (
        <p className="flow-card__hint">
          Previsão para {nextMonthLabel}:{" "}
          <strong className={moneyClassName(projection)}>{formatMoney(projection)}</strong> · saldo
          final + média do resultado dos últimos {PROJECTION_WINDOW} meses com movimento
        </p>
      )}
    </Card>
  );
}

function hasMovement(item: MonthlySummaryItem, account: "pj" | "pf"): boolean {
  const values =
    account === "pj"
      ? [item.pj.income, item.pj.expense, item.pj.transfer]
      : [item.pf.transferIn, item.pf.income, item.pf.expense];
  return values.some((value) => Number(value) !== 0);
}

/**
 * Saldo final do mês selecionado + média do resultado dos últimos meses com movimento — meses
 * vazios (antes de começar a usar o app) não puxam a média pra zero.
 */
function projectNextMonth(history: MonthlySummaryItem[], account: "pj" | "pf"): number | null {
  const selected = history[history.length - 1];
  const window = history.filter((item) => hasMovement(item, account)).slice(-PROJECTION_WINDOW);
  if (!selected || window.length === 0) return null;
  const average =
    window.reduce((sum, item) => sum + Number(item[account].result), 0) / window.length;
  return Number(selected[account].closing) + average;
}

function expensePieOption(items: CategoryExpense[]): EChartsOption {
  return {
    color: items.map(
      (item, index) => item.color ?? FALLBACK_PALETTE[index % FALLBACK_PALETTE.length],
    ),
    tooltip: { trigger: "item", valueFormatter: (value) => formatMoney(value as number) },
    legend: { bottom: 0, textStyle: { color: "#667371", fontSize: 12 } },
    series: [
      {
        type: "pie",
        radius: ["45%", "70%"],
        avoidLabelOverlap: true,
        label: { show: false },
        data: items.map((item) => ({
          name: `${item.icon ?? ""} ${item.name}`.trim(),
          value: Number(item.amount),
        })),
      },
    ],
  };
}

function ExpenseChart({
  title,
  items,
  isLoading,
}: {
  title: string;
  items: CategoryExpense[];
  isLoading: boolean;
}) {
  const option = useMemo(() => expensePieOption(items), [items]);

  if (isLoading || items.length === 0) {
    return (
      <Card className="chart-card">
        <h3 className="chart-card__title">{title}</h3>
        <EmptyState title={isLoading ? "Carregando…" : "Nenhuma despesa neste mês"} />
      </Card>
    );
  }

  return (
    <ChartCard
      title={title}
      option={option}
      summary={items.map((item) => ({ label: item.name, value: formatMoney(item.amount) }))}
    />
  );
}

export function DashboardPage() {
  const { spaceId } = useAuth();
  const [month, setMonth] = useState(currentMonth);

  const summaryQuery = useMonthlySummary(spaceId, shiftMonth(month, -(HISTORY_MONTHS - 1)), month);
  const dashboardQuery = useDashboard(spaceId, month);

  const history = useMemo(() => summaryQuery.data ?? [], [summaryQuery.data]);
  const selected = history.find((item) => item.month === month);
  const nextMonthLabel = formatMonthShortLabel(shiftMonth(month, 1));

  const evolutionOption: EChartsOption = useMemo(
    () => ({
      color: [PJ_COLOR, PF_COLOR],
      grid: { left: 64, right: 16, top: 32, bottom: 32 },
      legend: { top: 0, textStyle: { color: "#667371", fontSize: 12 } },
      tooltip: { trigger: "axis", valueFormatter: (value) => formatMoney(value as number) },
      xAxis: {
        type: "category",
        data: history.map((item) => formatMonthShortLabel(item.month)),
        axisLine: { lineStyle: { color: "#dce5e3" } },
        axisLabel: { color: "#667371" },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: "#667371", formatter: (value: number) => formatMoney(value) },
        splitLine: { lineStyle: { color: "#dce5e3" } },
      },
      series: [
        {
          name: "Saldo PJ",
          type: "line",
          smooth: true,
          data: history.map((item) => Number(item.pj.closing)),
        },
        {
          name: "Saldo PF",
          type: "line",
          smooth: true,
          data: history.map((item) => Number(item.pf.closing)),
        },
      ],
    }),
    [history],
  );

  if (summaryQuery.isError || dashboardQuery.isError) {
    return (
      <Card>
        <EmptyState
          title="Não foi possível carregar a visão geral"
          description="Verifique sua conexão e tente novamente."
        />
      </Card>
    );
  }

  const pfOtherIncome = Number(selected?.pf.income ?? 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Visão geral</h1>
          <p className="page-subtitle">Quanto entrou, saiu e sobrou em cada conta no mês.</p>
        </div>
        <PeriodSelector month={month} onChange={setMonth} />
      </div>

      {summaryQuery.isLoading || !selected ? (
        <Card>
          <EmptyState title="Carregando…" />
        </Card>
      ) : (
        <>
          <div className="section grid-2">
            <FlowCard
              title="Conta PJ"
              opening={Number(selected.pj.opening)}
              lines={[
                { label: "Receitas", value: Number(selected.pj.income), sign: "+" },
                { label: "Despesas da empresa", value: Number(selected.pj.expense), sign: "−" },
                { label: "Transferido para a PF", value: Number(selected.pj.transfer), sign: "−" },
              ]}
              closing={Number(selected.pj.closing)}
              projection={projectNextMonth(history, "pj")}
              nextMonthLabel={nextMonthLabel}
            />
            <FlowCard
              title="Conta PF"
              opening={Number(selected.pf.opening)}
              lines={[
                {
                  label: "Recebido da PJ",
                  value: Number(selected.pf.transferIn),
                  sign: "+" as const,
                },
                ...(pfOtherIncome > 0
                  ? [{ label: "Outras receitas", value: pfOtherIncome, sign: "+" as const }]
                  : []),
                {
                  label: "Despesas pessoais",
                  value: Number(selected.pf.expense),
                  sign: "−" as const,
                },
              ]}
              closing={Number(selected.pf.closing)}
              projection={projectNextMonth(history, "pf")}
              nextMonthLabel={nextMonthLabel}
            />
          </div>

          <div className="section">
            <ChartCard
              title="Evolução dos saldos"
              option={evolutionOption}
              summary={history.map((item) => ({
                label: formatMonthShortLabel(item.month),
                value: `PJ ${formatMoney(item.pj.closing)} · PF ${formatMoney(item.pf.closing)}`,
              }))}
            />
          </div>

          <div className="section grid-2">
            <ExpenseChart
              title="Despesas da PJ por categoria"
              items={dashboardQuery.data?.expenseByCategory.pj ?? []}
              isLoading={dashboardQuery.isLoading}
            />
            <ExpenseChart
              title="Despesas da PF por categoria"
              items={dashboardQuery.data?.expenseByCategory.pf ?? []}
              isLoading={dashboardQuery.isLoading}
            />
          </div>

          <div className="section">
            <h2 className="section-title">Movimento mês a mês</h2>
            <Card>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Mês</th>
                      <th className="is-numeric">Receita PJ</th>
                      <th className="is-numeric">Despesas PJ</th>
                      <th className="is-numeric">Transferido</th>
                      <th className="is-numeric">Saldo PJ</th>
                      <th className="is-numeric">Despesas PF</th>
                      <th className="is-numeric">Saldo PF</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...history].reverse().map((item) => (
                      <tr key={item.month}>
                        <td data-label="Mês">{formatMonthShortLabel(item.month)}</td>
                        <td data-label="Receita PJ" className="is-numeric money">
                          {formatMoney(item.pj.income)}
                        </td>
                        <td data-label="Despesas PJ" className="is-numeric money">
                          {formatMoney(item.pj.expense)}
                        </td>
                        <td data-label="Transferido" className="is-numeric money">
                          {formatMoney(item.pj.transfer)}
                        </td>
                        <td
                          data-label="Saldo PJ"
                          className={`is-numeric ${moneyClassName(Number(item.pj.closing))}`}
                        >
                          {formatMoney(item.pj.closing)}
                        </td>
                        <td data-label="Despesas PF" className="is-numeric money">
                          {formatMoney(item.pf.expense)}
                        </td>
                        <td
                          data-label="Saldo PF"
                          className={`is-numeric ${moneyClassName(Number(item.pf.closing))}`}
                        >
                          {formatMoney(item.pf.closing)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
