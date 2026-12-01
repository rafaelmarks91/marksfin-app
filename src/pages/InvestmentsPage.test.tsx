import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "../lib/api";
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

vi.mock("../features/auth/AuthContext", () => ({
  useAuth: () => ({ spaceId: "space-1", role: "OWNER" }),
}));

vi.mock("../lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../lib/api")>();
  return {
    ...original,
    api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() },
  };
});

const summary = {
  date: "2026-12-01",
  marketValue: "5767.50",
  costBasis: "5699.85",
  unrealizedResult: "67.65",
  unrealizedPercent: "1.19",
  realizedResult: "155.15",
  incomeLast12Months: "0.00",
  positionsCount: 1,
  priceStale: false,
  allocation: [{ assetClass: "STOCK", marketValue: "5767.50", percent: "100.00" }],
};

const position = {
  assetId: "asset-1",
  code: "PETR4",
  name: "Petrobras PN",
  assetClass: "STOCK",
  quantity: "150",
  averagePrice: "37.999",
  costBasis: "5699.85",
  lastPrice: "38.45",
  lastPriceDate: "2026-11-30",
  marketValue: "5767.50",
  unrealizedResult: "67.65",
  unrealizedPercent: "1.19",
  realizedResult: "155.15",
  portfolioPercent: "100.00",
  priceStale: false,
  accounts: [{ accountId: "broker-1", accountName: "XP", quantity: "150" }],
};

const operation = {
  id: "op-1",
  accountId: "broker-1",
  accountName: "XP",
  assetId: "asset-1",
  assetCode: "PETR4",
  assetName: "Petrobras PN",
  assetClass: "STOCK",
  type: "BUY",
  tradeDate: "2026-09-10",
  settlementDate: null,
  quantity: "100",
  unitPrice: "36.80",
  grossAmount: "3680.00",
  fees: "4.90",
  withholdingTax: "0.00",
  notes: null,
  source: "MANUAL",
  createdAt: "2026-09-10T12:00:00.000Z",
};

function mockApi(overrides: Record<string, unknown> = {}) {
  vi.mocked(api.get).mockImplementation(async (path: string) => {
    const routes: Record<string, unknown> = {
      "/spaces/space-1/portfolio": summary,
      "/spaces/space-1/portfolio/positions": { date: "2026-12-01", positions: [position] },
      "/spaces/space-1/portfolio/operations?limit=200": { items: [operation], nextCursor: null },
      "/spaces/space-1/portfolio/brokers": [{ id: "broker-1", name: "XP", profile: "PF" }],
      ...overrides,
    };
    if (!(path in routes)) throw new Error(`rota não simulada: ${path}`);
    return routes[path] as never;
  });
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <InvestmentsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.mocked(api.get).mockReset();
});

describe("InvestmentsPage", () => {
  it("shows the portfolio totals and allocation from the API", async () => {
    mockApi();
    renderPage();

    expect(await screen.findAllByText("R$ 5.767,50")).not.toHaveLength(0);
    expect(screen.getByText("+1,19% sobre o valor aplicado")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Alocação por classe" })).toHaveTextContent(
      "Ações: R$ 5.767,50 (100,00%)",
    );
  });

  it("lists positions with the average price", async () => {
    mockApi();
    renderPage();
    fireEvent.click(await screen.findByRole("tab", { name: "Ativos" }));

    const row = (await screen.findByText("Petrobras PN · Ações")).closest("tr");
    expect(row).not.toBeNull();
    expect(within(row as HTMLElement).getByText("R$ 38,00")).toBeInTheDocument();
  });

  it("lists operations with the broker and a delete action for the owner", async () => {
    mockApi();
    renderPage();
    fireEvent.click(await screen.findByRole("tab", { name: "Operações" }));

    const rows = (await screen.findAllByRole("row")).slice(1);
    expect(rows).toHaveLength(1);
    expect(within(rows[0]).getByText("Compra")).toBeInTheDocument();
    expect(within(rows[0]).getByText("XP")).toBeInTheDocument();
    expect(
      within(rows[0]).getByRole("button", { name: /Excluir operação de PETR4/ }),
    ).toBeInTheDocument();
  });

  it("guides the first purchase when the portfolio is empty", async () => {
    mockApi({
      "/spaces/space-1/portfolio": { ...summary, allocation: [], positionsCount: 0 },
      "/spaces/space-1/portfolio/positions": { date: "2026-12-01", positions: [] },
    });
    renderPage();

    expect(await screen.findByText("Nenhum ativo em carteira")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+ Nova operação" })).toBeInTheDocument();
  });
});
