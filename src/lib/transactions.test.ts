import { describe, expect, it } from "vitest";

import type { Transaction } from "../mocks/types";
import { isNegative, signedAmount, sortByDateDesc } from "./transactions";

function makeTransaction(overrides: Partial<Transaction>): Transaction {
  return {
    id: "tx-test",
    accountId: "acc-1",
    categoryId: null,
    type: "EXPENSE",
    amount: "10.00",
    description: "Teste",
    transactionDate: "2026-09-01",
    notes: null,
    tagIds: [],
    ...overrides,
  };
}

describe("isNegative", () => {
  it("treats expenses and outgoing transfers as negative", () => {
    expect(isNegative("EXPENSE")).toBe(true);
    expect(isNegative("TRANSFER_OUT")).toBe(true);
  });

  it("treats income and incoming transfers as positive", () => {
    expect(isNegative("INCOME")).toBe(false);
    expect(isNegative("TRANSFER_IN")).toBe(false);
  });
});

describe("signedAmount", () => {
  it("returns a negative value for an expense", () => {
    const transaction = makeTransaction({ type: "EXPENSE", amount: "89.90" });
    expect(signedAmount(transaction)).toBe(-89.9);
  });

  it("returns a positive value for income", () => {
    const transaction = makeTransaction({ type: "INCOME", amount: "1450.00" });
    expect(signedAmount(transaction)).toBe(1450);
  });
});

describe("sortByDateDesc", () => {
  it("orders transactions from the most recent date to the oldest", () => {
    const transactions = [
      makeTransaction({ id: "a", transactionDate: "2026-09-05" }),
      makeTransaction({ id: "b", transactionDate: "2026-09-20" }),
      makeTransaction({ id: "c", transactionDate: "2026-09-11" }),
    ];

    expect(sortByDateDesc(transactions).map((t) => t.id)).toEqual(["b", "c", "a"]);
  });

  it("does not mutate the original array", () => {
    const transactions = [
      makeTransaction({ id: "a", transactionDate: "2026-09-05" }),
      makeTransaction({ id: "b", transactionDate: "2026-09-20" }),
    ];

    sortByDateDesc(transactions);

    expect(transactions.map((t) => t.id)).toEqual(["a", "b"]);
  });
});
