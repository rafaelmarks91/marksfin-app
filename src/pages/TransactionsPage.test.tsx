import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TransactionsPage } from "./TransactionsPage";

function registryRows() {
  const [, registry] = screen.getAllByRole("table");
  return within(registry).getAllByRole("row").slice(1);
}

describe("TransactionsPage — tags", () => {
  it("shows the tags of each transaction", () => {
    render(<TransactionsPage />);

    const consultations = registryRows().filter((row) =>
      within(row).queryByText("Consulta médica"),
    );
    const tagged = consultations.filter((row) => within(row).queryByText("Reembolsável"));
    expect(tagged).toHaveLength(1);
    expect(within(tagged[0]).getByText("16/09")).toBeInTheDocument();
  });

  it("filters by tag and shows the expense total of the group", () => {
    render(<TransactionsPage />);

    fireEvent.change(screen.getByLabelText("Tag"), { target: { value: "tag-card" } });

    const rows = registryRows();
    expect(rows).toHaveLength(6);
    for (const row of rows) {
      expect(within(row).getByText("Cartão de crédito")).toBeInTheDocument();
    }
    expect(screen.getByText("R$ 1.732,15")).toBeInTheDocument();
  });

  it("keeps archived tags available as a filter for the history", () => {
    render(<TransactionsPage />);

    expect(screen.getByRole("option", { name: "Viagem (arquivada)" })).toBeInTheDocument();
  });
});
