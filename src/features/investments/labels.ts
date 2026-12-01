import type { AssetClass, InvestmentOperationType } from "../../mocks/types";

export const assetClassLabel: Record<AssetClass, string> = {
  STOCK: "Ações",
  FII: "FIIs",
  ETF: "ETFs",
  BDR: "BDRs",
  TREASURY: "Tesouro Direto",
  FIXED_INCOME: "Renda fixa",
  FUND: "Fundos",
  OTHER: "Outros",
};

/** Cores da marca por classe, na mesma ordem de destaque do sistema visual. */
export const assetClassColor: Record<AssetClass, string> = {
  STOCK: "#00a99d",
  FII: "#5b5fef",
  ETF: "#ffb020",
  BDR: "#0b4945",
  TREASURY: "#59e5d7",
  FIXED_INCOME: "#23855b",
  FUND: "#b86f00",
  OTHER: "#667371",
};

export const operationTypeLabel: Record<InvestmentOperationType, string> = {
  BUY: "Compra",
  SELL: "Venda",
  SUBSCRIPTION: "Subscrição",
  TRANSFER_IN: "Transferência (entrada)",
  TRANSFER_OUT: "Transferência (saída)",
  REDEMPTION: "Resgate",
  MATURITY: "Vencimento",
};

export const operationTypeTone: Record<InvestmentOperationType, "brand" | "neutral" | "warning"> = {
  BUY: "brand",
  SUBSCRIPTION: "brand",
  TRANSFER_IN: "neutral",
  SELL: "warning",
  REDEMPTION: "warning",
  MATURITY: "warning",
  TRANSFER_OUT: "neutral",
};
