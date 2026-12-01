import type { BudgetEntry, BudgetRow } from "../finance/budget";
import type { Tag } from "../../mocks/types";

export interface TagMonthTotal {
  tag: Tag;
  /** Soma das despesas marcadas no mês (PJ + PF). */
  expense: number;
  /** Soma das receitas e transferências marcadas no mês. */
  income: number;
  rows: number;
}

/**
 * Total do mês por tag: soma as células das linhas marcadas, nas duas contas. Uma linha com
 * duas tags entra nas duas — os totais por tag não se somam entre si.
 */
export function tagMonthTotals(
  tags: Tag[],
  rowTags: Map<string, string[]>,
  rows: BudgetRow[],
  entries: BudgetEntry[],
  month: string,
): TagMonthTotal[] {
  const rowById = new Map(rows.map((row) => [row.id, row]));
  const amountByRow = new Map<string, number>();
  for (const entry of entries) {
    if (entry.month !== month) continue;
    amountByRow.set(entry.rowId, (amountByRow.get(entry.rowId) ?? 0) + Number(entry.amount));
  }

  const totals = new Map<string, TagMonthTotal>();
  for (const tag of tags) totals.set(tag.id, { tag, expense: 0, income: 0, rows: 0 });

  for (const [rowId, tagIds] of rowTags) {
    const row = rowById.get(rowId);
    if (!row) continue;
    const amount = amountByRow.get(rowId) ?? 0;
    for (const tagId of tagIds) {
      const total = totals.get(tagId);
      if (!total) continue;
      total.rows += 1;
      if (row.categoryType === "EXPENSE") total.expense += amount;
      else total.income += amount;
    }
  }

  // Só tags em uso; arquivadas aparecem enquanto tiverem linhas marcadas.
  return [...totals.values()].filter((total) => total.rows > 0);
}
