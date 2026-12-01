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
  /** Tags do lançamento (agrupamentos livres, ex.: "Cartão de crédito"). */
  tagIds: string[];
}

export interface Tag {
  id: string;
  name: string;
  /** Cor em #RRGGBB. */
  color: string;
  isArchived: boolean;
  /** Lançamentos ativos com esta tag. */
  transactionsCount: number;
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

// Investimentos — mesmo formato das respostas de /portfolio, /portfolio/positions e
// /portfolio/operations (MODULO-INVESTIMENTOS.md §8). Valores sempre chegam prontos da API.

export type AssetClass =
  "STOCK" | "FII" | "ETF" | "BDR" | "TREASURY" | "FIXED_INCOME" | "FUND" | "OTHER";

export type InvestmentOperationType =
  "BUY" | "SELL" | "SUBSCRIPTION" | "TRANSFER_IN" | "TRANSFER_OUT" | "REDEMPTION" | "MATURITY";

export interface PortfolioAllocationItem {
  assetClass: AssetClass;
  marketValue: string;
  percent: string;
}

export interface PortfolioSummary {
  date: string;
  marketValue: string;
  costBasis: string;
  unrealizedResult: string;
  unrealizedPercent: string | null;
  realizedResult: string;
  incomeLast12Months: string;
  positionsCount: number;
  priceStale: boolean;
  allocation: PortfolioAllocationItem[];
}

export interface PortfolioPositionAccount {
  accountId: string;
  accountName: string;
  quantity: string;
}

export interface PortfolioPosition {
  assetId: string;
  code: string;
  name: string;
  assetClass: AssetClass;
  quantity: string;
  averagePrice: string;
  costBasis: string;
  lastPrice: string | null;
  lastPriceDate: string | null;
  marketValue: string;
  unrealizedResult: string;
  unrealizedPercent: string | null;
  realizedResult: string;
  portfolioPercent: string;
  priceStale: boolean;
  accounts: PortfolioPositionAccount[];
}

export interface InvestmentOperation {
  id: string;
  accountId: string;
  accountName: string;
  assetId: string;
  assetCode: string;
  assetName: string;
  assetClass: AssetClass;
  type: InvestmentOperationType;
  tradeDate: string;
  settlementDate: string | null;
  quantity: string;
  unitPrice: string;
  grossAmount: string;
  fees: string;
  withholdingTax: string;
  notes: string | null;
  source: "MANUAL" | "IMPORT";
  createdAt: string;
}
