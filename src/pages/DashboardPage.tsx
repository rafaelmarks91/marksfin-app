import { useMemo, useState } from "react";
import type { EChartsOption } from "echarts";

import { StatCard } from "../components/StatCard";
import { ChartCard } from "../components/ChartCard";
import { PeriodSelector } from "../components/PeriodSelector";
import { Tabs } from "../components/Tabs";
import { Card } from "../components/Card";
import { EmptyState } from "../components/EmptyState";
import { findAccount, findCategory, mockTransactions } from "../mocks/data";
import {
  accountsForProfile,
  buildDashboard,
  profileTabs,
  type DashboardProfile,
} from "../lib/dashboard";
import { buildMonthlyExpenseTable } from "../lib/budget";
import {
  formatMoney,
  formatMonthShortLabel,
  formatShortDate,
  formatSignedMoney,
  shiftMonth,
} from "../lib/format";
import { signedAmount, sortByDateDesc } from "../lib/transactions";

export function DashboardPage() {
  const [profile, setProfile] = useState<DashboardProfile>("ALL");
  const [month, setMonth] = useState("2026-09");

  const dashboard = useMemo(() => buildDashboard(profile), [profile]);
  const monthlyExpenseTable = useMemo(() => buildMonthlyExpenseTable(profile), [profile]);

  const nextMonth = shiftMonth(dashboard.month, 1);
  const projectedExpense = monthlyExpenseTable.totalAverage;
  const projectedBalance = Number(dashboard.balance) + Number(dashboard.income) - projectedExpense;

  const latestTransactions = useMemo(() => {
    const accountIds = new Set(accountsForProfile(profile).map((account) => account.id));
    return sortByDateDesc(mockTransactions)
      .filter((transaction) => accountIds.has(transaction.accountId))
      .slice(0, 5);
  }, [profile]);

  const result = Number(dashboard.result);
  const previous = Number(dashboard.previousMonthResult);
  const delta = result - previous;
  const deltaLabel =
    previous === 0
      ? undefined
      : `${delta >= 0 ? "+" : ""}${((delta / Math.abs(previous)) * 100).toFixed(1)}% vs. mês anterior`;

  const categoryOption: EChartsOption = useMemo(
    () => ({
      color: dashboard.categoryBreakdown.map((item) => item.color),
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
          data: dashboard.categoryBreakdown.map((item) => ({
            name: item.name,
            value: Number(item.amount),
          })),
        },
      ],
    }),
    [dashboard],
  );

  const evolutionOption: EChartsOption = useMemo(
    () => ({
      color: ["#00a99d"],
      grid: { left: 56, right: 16, top: 16, bottom: 32 },
      tooltip: {
        trigger: "axis",
        valueFormatter: (value) => formatMoney(value as number),
      },
      xAxis: {
        type: "category",
        data: dashboard.series.map((point) => formatShortDate(point.date)),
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
          type: "line",
          smooth: true,
          showSymbol: false,
          areaStyle: { color: "rgba(0, 169, 157, 0.12)" },
          data: dashboard.series.map((point) => Number(point.balance)),
        },
      ],
    }),
    [dashboard],
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Visão geral</h1>
          <p className="page-subtitle">Dados de demonstração — a API entra no Marco 2.</p>
        </div>
        <PeriodSelector month={month} onChange={setMonth} />
      </div>

      <div className="section">
        <Tabs items={profileTabs} value={profile} onChange={setProfile} label="Visão da carteira" />
      </div>

      <div className="section grid-4">
        <StatCard label="Saldo consolidado" value={formatMoney(dashboard.balance)} />
        <StatCard label="Receitas do mês" value={formatMoney(dashboard.income)} tone="positive" />
        <StatCard label="Despesas do mês" value={formatMoney(dashboard.expense)} tone="negative" />
        <StatCard
          label="Resultado do mês"
          value={formatMoney(dashboard.result)}
          tone={result >= 0 ? "positive" : "negative"}
          hint={deltaLabel}
        />
        <StatCard
          label="Provisionado próximo mês"
          value={formatMoney(projectedBalance)}
          hint={`${formatMonthShortLabel(nextMonth)} · receita atual menos média de despesas`}
        />
      </div>

      <div className="section grid-2">
        <ChartCard
          title="Despesas por categoria"
          option={categoryOption}
          summary={dashboard.categoryBreakdown.map((item) => ({
            label: item.name,
            value: formatMoney(item.amount),
          }))}
        />
        <ChartCard
          title="Evolução do saldo"
          option={evolutionOption}
          summary={dashboard.series.map((point) => ({
            label: formatShortDate(point.date),
            value: formatMoney(point.balance),
          }))}
        />
      </div>

      <div className="section">
        <h2 className="section-title">Últimos lançamentos</h2>
        <Card>
          {latestTransactions.length === 0 ? (
            <EmptyState title="Nenhum lançamento ainda" />
          ) : (
            latestTransactions.map((transaction) => {
              const category = findCategory(transaction.categoryId);
              const account = findAccount(transaction.accountId);
              const amount = signedAmount(transaction);
              return (
                <div className="transaction-row" key={transaction.id}>
                  <div className="transaction-row__info">
                    <span
                      className="transaction-row__dot"
                      style={{ background: category?.color ?? "#dce5e3" }}
                      aria-hidden="true"
                    />
                    <div>
                      <div className="transaction-row__description">{transaction.description}</div>
                      <div className="transaction-row__meta">
                        {formatShortDate(transaction.transactionDate)} · {account?.name}
                      </div>
                    </div>
                  </div>
                  <strong
                    className={`money ${amount < 0 ? "stat-card__value--negative" : "stat-card__value--positive"}`}
                  >
                    {formatSignedMoney(amount)}
                  </strong>
                </div>
              );
            })
          )}
        </Card>
      </div>
    </div>
  );
}
