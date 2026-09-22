import { mockAccounts, mockCategories, mockTransactions } from "../mocks/data";
import type {
  AccountProfile,
  CategoryBreakdownItem,
  Dashboard,
  DashboardSeriesPoint,
} from "../mocks/types";
import { signedAmount } from "./transactions";

export type DashboardProfile = "ALL" | AccountProfile;

export const CURRENT_MONTH = "2026-09";

export const profileTabs: { value: DashboardProfile; label: string }[] = [
  { value: "ALL", label: "Consolidado" },
  { value: "PF", label: "Conta PF" },
  { value: "PJ", label: "Conta PJ" },
];

const previousMonthResult: Record<DashboardProfile, string> = {
  ALL: "7910.00",
  PF: "3020.00",
  PJ: "4890.00",
};

export function accountsForProfile(profile: DashboardProfile) {
  return mockAccounts.filter((account) => profile === "ALL" || account.profile === profile);
}

export function buildDashboard(profile: DashboardProfile): Dashboard {
  const accounts = accountsForProfile(profile);
  const accountIds = new Set(accounts.map((account) => account.id));
  const balance = accounts.reduce((sum, account) => sum + Number(account.balance), 0);

  const monthTransactions = mockTransactions.filter(
    (transaction) =>
      accountIds.has(transaction.accountId) &&
      transaction.transactionDate.startsWith(CURRENT_MONTH),
  );

  const income = monthTransactions
    .filter((transaction) => transaction.type === "INCOME")
    .reduce((sum, transaction) => sum + Number(transaction.amount), 0);

  const expense = monthTransactions
    .filter((transaction) => transaction.type === "EXPENSE")
    .reduce((sum, transaction) => sum + Number(transaction.amount), 0);

  const categoryTotals = new Map<string, number>();
  for (const transaction of monthTransactions) {
    if (transaction.type !== "EXPENSE" || !transaction.categoryId) continue;
    categoryTotals.set(
      transaction.categoryId,
      (categoryTotals.get(transaction.categoryId) ?? 0) + Number(transaction.amount),
    );
  }

  const categoryBreakdown: CategoryBreakdownItem[] = Array.from(categoryTotals.entries())
    .map(([categoryId, amount]) => {
      const category = mockCategories.find((item) => item.id === categoryId);
      return {
        categoryId,
        name: category?.name ?? "Outros",
        color: category?.color ?? "#dce5e3",
        amount: amount.toFixed(2),
      };
    })
    .sort((a, b) => Number(b.amount) - Number(a.amount));

  const netByDate = new Map<string, number>();
  for (const transaction of monthTransactions) {
    netByDate.set(
      transaction.transactionDate,
      (netByDate.get(transaction.transactionDate) ?? 0) + signedAmount(transaction),
    );
  }

  const datesAscending = Array.from(netByDate.keys()).sort();
  const balanceAtEndOfDate = new Map<string, number>();
  let running = balance;
  for (let i = datesAscending.length - 1; i >= 0; i -= 1) {
    const date = datesAscending[i];
    balanceAtEndOfDate.set(date, running);
    running -= netByDate.get(date) ?? 0;
  }

  const series: DashboardSeriesPoint[] = [
    { date: `${CURRENT_MONTH}-01`, balance: running.toFixed(2) },
    ...datesAscending.map((date) => ({
      date,
      balance: (balanceAtEndOfDate.get(date) ?? running).toFixed(2),
    })),
  ];

  return {
    month: CURRENT_MONTH,
    balance: balance.toFixed(2),
    income: income.toFixed(2),
    expense: expense.toFixed(2),
    result: (income - expense).toFixed(2),
    previousMonthResult: previousMonthResult[profile],
    categoryBreakdown,
    series,
  };
}
