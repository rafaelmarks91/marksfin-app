import { describe, expect, it } from "vitest";

import {
  buildSheetSections,
  dueDateFor,
  paymentStatus,
  sectionTotals,
  toEntryMap,
  type BudgetRow,
} from "./budget";

function row(
  id: string,
  profile: "PF" | "PJ",
  categoryType: BudgetRow["categoryType"],
  description: string | null = null,
  categoryId = id,
): BudgetRow {
  return {
    id: `row-${id}`,
    categoryId,
    profile,
    description,
    categoryName: id,
    categoryType,
    dueDay: null,
    recurring: false,
    recurringUntil: null,
    sourceRowId: null,
    categoryIcon: null,
    categoryColor: null,
  };
}

const pjRows = [
  row("receita", "PJ", "INCOME"),
  row("imposto", "PJ", "EXPENSE"),
  row("prolabore", "PJ", "TRANSFER"),
];
const pjEntries = toEntryMap([
  {
    rowId: "row-receita",
    categoryId: "receita",
    month: "2026-09",
    amount: "10000.00",
    paid: false,
  },
  {
    rowId: "row-prolabore",
    categoryId: "prolabore",
    month: "2026-09",
    amount: "8000.00",
    paid: false,
  },
  {
    rowId: "row-prolabore",
    categoryId: "prolabore",
    month: "2026-10",
    amount: "9000.00",
    paid: false,
  },
]);

describe("buildSheetSections", () => {
  it("orders the PJ sheet as revenue, expenses, then transfers", () => {
    const sections = buildSheetSections("PJ", pjRows, pjEntries, pjRows, pjEntries);
    expect(sections.map((section) => section.key)).toEqual(["income", "expense", "transfer"]);
    expect(sections.every((section) => !section.readOnly)).toBe(true);
  });

  it("shows PJ transfers as read-only income on the PF sheet", () => {
    const pfRows = [row("luz", "PF", "EXPENSE")];
    const sections = buildSheetSections("PF", pfRows, toEntryMap([]), pjRows, pjEntries);

    expect(sections.map((section) => section.key)).toEqual(["transfer-in", "expense"]);
    expect(sections[0].readOnly).toBe(true);
    expect(sections[0].rows.map((r) => r.categoryId)).toEqual(["prolabore"]);
    expect(sectionTotals(sections[0], ["2026-09", "2026-10", "2026-11"])).toEqual([8000, 9000, 0]);
  });

  it("keeps several rows of the same category apart, each with its own values", () => {
    const rows = [
      row("contabilix", "PJ", "EXPENSE", "Contabilix", "contador"),
      row("certificado", "PJ", "EXPENSE", "Certificado digital", "contador"),
    ];
    const entries = toEntryMap([
      {
        rowId: "row-contabilix",
        categoryId: "contador",
        month: "2026-11",
        amount: "168.00",
        paid: false,
      },
      {
        rowId: "row-certificado",
        categoryId: "contador",
        month: "2026-11",
        amount: "220.00",
        paid: false,
      },
    ]);
    const [expense] = buildSheetSections("PJ", rows, entries, rows, entries);

    expect(expense.rows.map((r) => r.description)).toEqual(["Certificado digital", "Contabilix"]);
    expect(sectionTotals(expense, ["2026-11"])).toEqual([388]);
  });

  it("omits sections without rows", () => {
    expect(buildSheetSections("PF", [], toEntryMap([]), [], toEntryMap([]))).toEqual([]);
  });
});

describe("paymentStatus", () => {
  const today = new Date(2026, 10, 10); // 10/11/2026

  it("is paid regardless of the due date", () => {
    expect(paymentStatus(true, "2026-11", 5, today)).toBe("paid");
  });

  it("is overdue only after the due day has passed", () => {
    expect(paymentStatus(false, "2026-11", 5, today)).toBe("overdue");
    expect(paymentStatus(false, "2026-11", 10, today)).toBe("open");
    expect(paymentStatus(false, "2026-11", 12, today)).toBe("open");
  });

  it("stays open when there is no due day", () => {
    expect(paymentStatus(false, "2026-09", null, today)).toBe("open");
  });

  it("moves day 31 to the last day of short months", () => {
    expect(dueDateFor("2027-02", 31)).toEqual(new Date(2027, 1, 28));
    expect(dueDateFor("2026-11", 31)).toEqual(new Date(2026, 10, 30));
  });
});
