import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { InvestmentsPage } from "./InvestmentsPage";

// ECharts precisa de canvas, que o jsdom não tem: o gráfico é trocado pelo resumo em tabela.
vi.mock("../components/ChartCard", () => ({
  ChartCard: ({
    title,
    summary,
  }: {
    title: string;
    summary: { label: string; value: string }[];
  }) => (
    <section aria-label={title}>
      {summary.map((row) => (
        <p key={row.label}>
          {row.label}: {row.value}
        </p>
      ))}
    </section>
  ),
}));

describe("InvestmentsPage", () => {
  it("shows the portfolio totals and allocation on the overview", () => {
    render(<InvestmentsPage />);

    expect(screen.getByText("R$ 27.498,34")).toBeInTheDocument();
    expect(screen.getByText("+2,53% sobre o valor aplicado")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Alocação por classe" })).toHaveTextContent(
      "FIIs: R$ 8.155,00 (29,66%)",
    );
  });

  it("warns which assets have no recent price", () => {
    render(<InvestmentsPage />);

    expect(screen.getByText(/TESOURO IPCA\+ 2035 ainda sem cotação recente/)).toBeInTheDocument();
  });

  it("lists positions with average price and fractional quantities", () => {
    render(<InvestmentsPage />);
    fireEvent.click(screen.getByRole("tab", { name: "Ativos" }));

    const petr4 = screen.getByText("PETR4").closest("tr");
    expect(petr4).not.toBeNull();
    expect(within(petr4 as HTMLElement).getByText("R$ 38,00")).toBeInTheDocument();
    expect(within(petr4 as HTMLElement).getByText("R$ 67,65 (+1,19%)")).toBeInTheDocument();

    const treasury = screen.getByText("TESOURO IPCA+ 2035").closest("tr");
    expect(within(treasury as HTMLElement).getByText("1,25")).toBeInTheDocument();
    expect(within(treasury as HTMLElement).getByText("Sem cotação")).toBeInTheDocument();
  });

  it("lists operations, newest first", () => {
    render(<InvestmentsPage />);
    fireEvent.click(screen.getByRole("tab", { name: "Operações" }));

    const rows = screen.getAllByRole("row").slice(1);
    expect(within(rows[0]).getByText("Venda")).toBeInTheDocument();
    expect(within(rows[0]).getByText("PETR4")).toBeInTheDocument();
    expect(rows).toHaveLength(8);
  });
});
