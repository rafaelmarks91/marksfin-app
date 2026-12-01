export type AccountProfile = "PF" | "PJ";
/** TRANSFER = transferência PJ→PF: lançada na planilha PJ, entra automaticamente na PF. */
export type CategoryType = "INCOME" | "EXPENSE" | "TRANSFER";
export type SpaceRole = "OWNER" | "VIEWER";
export type InvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
  isArchived: boolean;
}

export interface PjMonthSummary {
  opening: string;
  income: string;
  expense: string;
  transfer: string;
  result: string;
  closing: string;
  /** Despesas do mês ainda não pagas. */
  expenseOpen: string;
  /** Despesas não pagas acumuladas até o fim do mês (inclui meses anteriores). */
  openAccumulated: string;
  /** Saldo descontando só as despesas pagas (`closing` + `openAccumulated`). */
  closingPaid: string;
}

export interface PfMonthSummary {
  opening: string;
  transferIn: string;
  income: string;
  expense: string;
  result: string;
  closing: string;
  /** Despesas do mês ainda não pagas. */
  expenseOpen: string;
  /** Despesas não pagas acumuladas até o fim do mês (inclui meses anteriores). */
  openAccumulated: string;
  /** Saldo descontando só as despesas pagas (`closing` + `openAccumulated`). */
  closingPaid: string;
}

export interface MonthlySummaryItem {
  month: string;
  pj: PjMonthSummary;
  pf: PfMonthSummary;
}

export interface CategoryExpense {
  categoryId: string;
  name: string;
  icon: string | null;
  color: string | null;
  amount: string;
}

export interface Dashboard {
  month: string;
  expenseByCategory: { pj: CategoryExpense[]; pf: CategoryExpense[] };
}

export interface SpaceMember {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: SpaceRole;
  joinedAt: string;
}

export interface Invitation {
  id: string;
  email: string;
  role: SpaceRole;
  status: InvitationStatus;
  createdAt: string;
}
