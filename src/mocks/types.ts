export type AccountType = "CHECKING" | "SAVINGS" | "CASH" | "INVESTMENT" | "OTHER";
export type AccountProfile = "PF" | "PJ";
export type CategoryType = "INCOME" | "EXPENSE";
export type TransactionType = "INCOME" | "EXPENSE" | "TRANSFER_IN" | "TRANSFER_OUT";
export type SpaceRole = "OWNER" | "VIEWER";
export type InvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  profile: AccountProfile;
  balance: string;
  color: string;
  isArchived: boolean;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
  isArchived: boolean;
}

export interface Transaction {
  id: string;
  accountId: string;
  categoryId: string | null;
  type: TransactionType;
  amount: string;
  description: string;
  transactionDate: string;
  notes: string | null;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  color: string;
  amount: string;
}

export interface DashboardSeriesPoint {
  date: string;
  balance: string;
}

export interface Dashboard {
  month: string;
  balance: string;
  income: string;
  expense: string;
  result: string;
  previousMonthResult: string;
  categoryBreakdown: CategoryBreakdownItem[];
  series: DashboardSeriesPoint[];
}

export interface SpaceMember {
  id: string;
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
