import type { Transaction, TransactionType } from "../mocks/types";

const NEGATIVE_TYPES: TransactionType[] = ["EXPENSE", "TRANSFER_OUT"];

export function isNegative(type: TransactionType): boolean {
  return NEGATIVE_TYPES.includes(type);
}

export function signedAmount(transaction: Transaction): number {
  const amount = Number(transaction.amount);
  return isNegative(transaction.type) ? -amount : amount;
}

export function sortByDateDesc(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => (a.transactionDate < b.transactionDate ? 1 : -1));
}

export const transactionTypeLabel: Record<TransactionType, string> = {
  INCOME: "Receita",
  EXPENSE: "Despesa",
  TRANSFER_IN: "Transferência (entrada)",
  TRANSFER_OUT: "Transferência (saída)",
};
