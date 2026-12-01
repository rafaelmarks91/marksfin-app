import type { AccountProfile, CategoryType } from "../../mocks/types";

export interface BudgetRow {
  id: string;
  categoryId: string;
  profile: AccountProfile;
  description: string | null;
  /** Dia do vencimento (1–31), só em despesas. */
  dueDay: number | null;
  /** Lançamento que se repete: o valor é replicado até `recurringUntil`. */
  recurring: boolean;
  /** Último mês (AAAA-MM) da recorrência; null se não recorrente. */
  recurringUntil: string | null;
  /** Linha gerada por regra de imposto automático: a linha de origem dos valores. */
  sourceRowId: string | null;
  categoryName: string;
  categoryType: CategoryType;
  categoryIcon: string | null;
  categoryColor: string | null;
}

export interface BudgetEntry {
  /** Linha da planilha — uma categoria pode ter várias linhas. */
  rowId: string;
  categoryId: string;
  month: string;
  amount: string;
  /** Só significativo em despesas. */
  paid: boolean;
}

export type EntryMap = Map<string, string>;

/** Chave da célula: linha + mês. */
export function entryKey(rowId: string, month: string): string {
  return `${rowId}|${month}`;
}

export function toEntryMap(entries: BudgetEntry[]): EntryMap {
  const map: EntryMap = new Map();
  for (const entry of entries) {
    map.set(entryKey(entry.rowId, entry.month), entry.amount);
  }
  return map;
}

export type PaymentStatus = "paid" | "open" | "overdue";

/** Data de vencimento da despesa naquele mês; dia 31 em mês curto cai no último dia. */
export function dueDateFor(month: string, dueDay: number): Date {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  return new Date(year, monthNumber - 1, Math.min(dueDay, lastDay));
}

export function paymentStatus(
  paid: boolean,
  month: string,
  dueDay: number | null,
  today: Date = new Date(),
): PaymentStatus {
  if (paid) return "paid";
  if (dueDay === null) return "open";
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return dueDateFor(month, dueDay) < startOfToday ? "overdue" : "open";
}

export interface SheetSection {
  key: string;
  title: string;
  /** Rótulo da linha de total da seção (ex.: "Total de despesas"). */
  totalLabel: string;
  rows: BudgetRow[];
  entries: EntryMap;
  /** Linhas lidas da outra conta (transferências da PJ vistas na PF) — não editáveis aqui. */
  readOnly: boolean;
}

/**
 * Seções na ordem do fluxo de cada conta:
 * PJ = Receitas → Despesas → Transferências para a PF;
 * PF = Recebido da PJ (somente leitura, vem da planilha PJ) → Outras receitas → Despesas.
 * Seções sem linhas são omitidas.
 */
export function buildSheetSections(
  profile: AccountProfile,
  rows: BudgetRow[],
  entries: EntryMap,
  pjRows: BudgetRow[],
  pjEntries: EntryMap,
): SheetSection[] {
  // Linhas da mesma categoria ficam juntas, em ordem de descrição.
  const ofType = (list: BudgetRow[], type: CategoryType) =>
    list
      .filter((row) => row.categoryType === type)
      .sort(
        (a, b) =>
          a.categoryName.localeCompare(b.categoryName, "pt-BR") ||
          (a.description ?? "").localeCompare(b.description ?? "", "pt-BR"),
      );

  const sections: SheetSection[] =
    profile === "PJ"
      ? [
          {
            key: "income",
            title: "Receitas",
            totalLabel: "Total de receitas",
            rows: ofType(rows, "INCOME"),
            entries,
            readOnly: false,
          },
          {
            key: "expense",
            title: "Despesas",
            totalLabel: "Total de despesas",
            rows: ofType(rows, "EXPENSE"),
            entries,
            readOnly: false,
          },
          {
            key: "transfer",
            title: "Transferências para a PF",
            totalLabel: "Total transferido para a PF",
            rows: ofType(rows, "TRANSFER"),
            entries,
            readOnly: false,
          },
        ]
      : [
          {
            key: "transfer-in",
            title: "Recebido da PJ",
            totalLabel: "Total recebido da PJ",
            rows: ofType(pjRows, "TRANSFER"),
            entries: pjEntries,
            readOnly: true,
          },
          {
            key: "income",
            title: "Outras receitas",
            totalLabel: "Total de outras receitas",
            rows: ofType(rows, "INCOME"),
            entries,
            readOnly: false,
          },
          {
            key: "expense",
            title: "Despesas",
            totalLabel: "Total de despesas",
            rows: ofType(rows, "EXPENSE"),
            entries,
            readOnly: false,
          },
        ];

  return sections.filter((section) => section.rows.length > 0);
}

export function sectionTotals(section: SheetSection, months: string[]): number[] {
  return months.map((month) =>
    section.rows.reduce(
      (sum, row) => sum + Number(section.entries.get(entryKey(row.id, month)) ?? 0),
      0,
    ),
  );
}

/** Soma de uma linha nos meses exibidos. */
export function rowTotal(row: BudgetRow, entries: EntryMap, months: string[]): number {
  return months.reduce((sum, month) => sum + Number(entries.get(entryKey(row.id, month)) ?? 0), 0);
}

/** "1.234,56", "1234,56", "1234.56" ou "R$ 89,90" → "1234.56". Null se inválido ou ≤ 0. */
export function parseAmountInput(text: string): string | null {
  let normalized = text.replace(/R\$|\s/g, "");
  if (normalized.includes(",")) {
    normalized = normalized.replace(/\./g, "").replace(",", ".");
  }
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const value = Number(normalized);
  return value > 0 ? value.toFixed(2) : null;
}
