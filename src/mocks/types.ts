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

export interface Broker {
  id: string;
  name: string;
  profile: AccountProfile;
}

export interface InvestmentAsset {
  id: string;
  code: string;
  name: string;
  assetClass: AssetClass;
  priceSource: string | null;
  isGlobal: boolean;
}

export interface Tag {
  id: string;
  name: string;
  /** Cor em #RRGGBB. */
  color: string;
  isArchived: boolean;
  /** Linhas da planilha marcadas com esta tag. */
  rowsCount: number;
}

/** Tags de uma linha da planilha (`GET /spaces/:spaceId/budget-rows/tags`). */
export interface BudgetRowTags {
  rowId: string;
  tagIds: string[];
}
