import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { Dashboard, MonthlySummaryItem } from "../../mocks/types";

export function useMonthlySummary(spaceId: string | null, from: string, to: string) {
  return useQuery({
    queryKey: ["monthly-summary", spaceId, from, to],
    placeholderData: keepPreviousData,
    queryFn: () =>
      api.get<MonthlySummaryItem[]>(`/spaces/${spaceId}/monthly-summary?from=${from}&to=${to}`),
    enabled: Boolean(spaceId),
  });
}

export function useDashboard(spaceId: string | null, month: string) {
  return useQuery({
    queryKey: ["dashboard", spaceId, month],
    queryFn: () => api.get<Dashboard>(`/spaces/${spaceId}/dashboard?month=${month}`),
    enabled: Boolean(spaceId),
  });
}
