import { mockCategories, mockTransactions } from "../mocks/data";
import { accountsForProfile, CURRENT_MONTH, type DashboardProfile } from "./dashboard";

const MONTHS_IN_TABLE = 4;

function monthsBack(endMonth: string, count: number): string[] {
  const [year, month] = endMonth.split("-").map(Number);
  const months: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = new Date(year, month - 1 - i, 1);
    months.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`);
  }
  return months;
}

export const budgetMonths = monthsBack(CURRENT_MONTH, MONTHS_IN_TABLE);

export interface MonthlyExpenseRow {
  categoryId: string;
  name: string;
  color: string;
  icon: string;
  totalsByMonth: number[];
  average: number;
}

export interface MonthlyExpenseTable {
  months: string[];
  rows: MonthlyExpenseRow[];
  totalsByMonth: number[];
  totalAverage: number;
}

export function buildMonthlyExpenseTable(profile: DashboardProfile): MonthlyExpenseTable {
  const accountIds = new Set(accountsForProfile(profile).map((account) => account.id));
  const categories = mockCategories.filter(
    (category) => category.type === "EXPENSE" && !category.isArchived,
  );

  const rows: MonthlyExpenseRow[] = categories
    .map((category) => {
      const totalsByMonth = budgetMonths.map((month) =>
        mockTransactions
          .filter(
            (transaction) =>
              transaction.type === "EXPENSE" &&
              transaction.categoryId === category.id &&
              accountIds.has(transaction.accountId) &&
              transaction.transactionDate.startsWith(month),
          )
          .reduce((sum, transaction) => sum + Number(transaction.amount), 0),
      );
      const average = totalsByMonth.reduce((sum, value) => sum + value, 0) / totalsByMonth.length;
      return {
        categoryId: category.id,
        name: category.name,
        color: category.color,
        icon: category.icon,
        totalsByMonth,
        average,
      };
    })
    .filter((row) => row.totalsByMonth.some((value) => value > 0));

  const totalsByMonth = budgetMonths.map((_, index) =>
    rows.reduce((sum, row) => sum + row.totalsByMonth[index], 0),
  );
  const totalAverage = totalsByMonth.reduce((sum, value) => sum + value, 0) / totalsByMonth.length;

  return { months: budgetMonths, rows, totalsByMonth, totalAverage };
}
