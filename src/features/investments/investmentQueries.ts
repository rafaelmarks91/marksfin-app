import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type {
  AccountProfile,
  AssetClass,
  Broker,
  InvestmentAsset,
  InvestmentOperation,
  InvestmentOperationType,
  PortfolioPosition,
  PortfolioSummary,
} from "../../mocks/types";

export function usePortfolioSummary(spaceId: string | null) {
  return useQuery({
    queryKey: ["portfolio", spaceId],
    queryFn: () => api.get<PortfolioSummary>(`/spaces/${spaceId}/portfolio`),
    enabled: Boolean(spaceId),
  });
}

export function usePortfolioPositions(spaceId: string | null) {
  return useQuery({
    queryKey: ["portfolio-positions", spaceId],
    queryFn: () =>
      api.get<{ date: string; positions: PortfolioPosition[] }>(
        `/spaces/${spaceId}/portfolio/positions`,
      ),
    enabled: Boolean(spaceId),
    select: (data) => data.positions,
  });
}

export function useInvestmentOperations(spaceId: string | null) {
  return useQuery({
    queryKey: ["portfolio-operations", spaceId],
    queryFn: () =>
      api.get<{ items: InvestmentOperation[]; nextCursor: string | null }>(
        `/spaces/${spaceId}/portfolio/operations?limit=200`,
      ),
    enabled: Boolean(spaceId),
  });
}

export function useBrokers(spaceId: string | null) {
  return useQuery({
    queryKey: ["brokers", spaceId],
    queryFn: () => api.get<Broker[]>(`/spaces/${spaceId}/portfolio/brokers`),
    enabled: Boolean(spaceId),
  });
}

export function useAssetSearch(spaceId: string | null, search: string) {
  const term = search.trim();
  return useQuery({
    queryKey: ["assets", spaceId, term],
    queryFn: () =>
      api.get<InvestmentAsset[]>(
        `/spaces/${spaceId}/assets?limit=8&search=${encodeURIComponent(term)}`,
      ),
    enabled: Boolean(spaceId) && term.length >= 2,
    placeholderData: keepPreviousData,
  });
}

/** Tudo que depende das operações: posições, resumo e a própria lista. */
function useInvalidatePortfolio(spaceId: string | null) {
  const queryClient = useQueryClient();
  return () => {
    for (const key of ["portfolio", "portfolio-positions", "portfolio-operations"]) {
      queryClient.invalidateQueries({ queryKey: [key, spaceId] });
    }
  };
}

export function useCreateBroker(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; profile?: AccountProfile }) =>
      api.post<Broker>(`/spaces/${spaceId}/portfolio/brokers`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["brokers", spaceId] }),
  });
}

export function useCreateAsset(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { code: string; name: string; assetClass: AssetClass }) =>
      api.post<InvestmentAsset>(`/spaces/${spaceId}/assets`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["assets", spaceId] }),
  });
}

export interface CreateOperationInput {
  accountId: string;
  assetId: string;
  type: InvestmentOperationType;
  tradeDate: string;
  quantity: string;
  unitPrice: string;
  fees?: string;
  notes?: string | null;
}

export function useCreateOperation(spaceId: string | null) {
  const invalidate = useInvalidatePortfolio(spaceId);
  return useMutation({
    mutationFn: (input: CreateOperationInput) =>
      api.post<InvestmentOperation>(`/spaces/${spaceId}/portfolio/operations`, input),
    onSuccess: invalidate,
  });
}

export function useDeleteOperation(spaceId: string | null) {
  const invalidate = useInvalidatePortfolio(spaceId);
  return useMutation({
    mutationFn: (operationId: string) =>
      api.delete<void>(`/spaces/${spaceId}/portfolio/operations/${operationId}`),
    onSuccess: invalidate,
  });
}
