import { describe, expect, it } from "vitest";

import type { BudgetEntry, BudgetRow } from "../finance/budget";
import type { Tag } from "../../mocks/types";
import { tagMonthTotals } from "./tagTotals";

function row(
  id: string,
  categoryType: BudgetRow["categoryType"],
  profile: "PF" | "PJ" = "PF",
): BudgetRow {
  return {
    id,
    categoryId: `cat-${id}`,
    profile,
    description: id,
    dueDay: null,
    recurring: false,
    recurringUntil: null,
    sourceRowId: null,
    categoryName: "Categoria",
    categoryType,
    categoryIcon: null,
    categoryColor: null,
  };
}

function entry(rowId: string, month: string, amount: string): BudgetEntry {
  return { rowId, categoryId: `cat-${rowId}`, month, amount, paid: false };
}

const card: Tag = {
  id: "card",
  name: "Cartão de crédito",
  color: "#5B5FEF",
  isArchived: false,
  rowsCount: 2,
};
const trip: Tag = { id: "trip", name: "Viagem", color: "#FFB020", isArchived: false, rowsCount: 0 };

describe("tagMonthTotals", () => {
  it("sums the tagged rows of both accounts in the chosen month only", () => {
    const totals = tagMonthTotals(
      [card, trip],
      new Map([
        ["nubank", ["card"]],
        ["itau-pj", ["card"]],
      ]),
      [row("nubank", "EXPENSE"), row("itau-pj", "EXPENSE", "PJ"), row("luz", "EXPENSE")],
      [
        entry("nubank", "2026-11", "1200.50"),
        entry("nubank", "2026-10", "999.00"),
        entry("itau-pj", "2026-11", "300.00"),
        entry("luz", "2026-11", "180.00"),
      ],
      "2026-11",
    );

    expect(totals).toEqual([{ tag: card, expense: 1500.5, income: 0, rows: 2 }]);
  });

  it("keeps income apart and counts a row in each of its tags", () => {
    const totals = tagMonthTotals(
      [card, trip],
      new Map([
        ["hotel", ["card", "trip"]],
        ["reembolso", ["trip"]],
      ]),
      [row("hotel", "EXPENSE"), row("reembolso", "INCOME")],
      [entry("hotel", "2026-11", "800.00"), entry("reembolso", "2026-11", "800.00")],
      "2026-11",
    );

    expect(totals.find((total) => total.tag.id === "trip")).toEqual({
      tag: trip,
      expense: 800,
      income: 800,
      rows: 2,
    });
    expect(totals.find((total) => total.tag.id === "card")?.expense).toBe(800);
  });
});
