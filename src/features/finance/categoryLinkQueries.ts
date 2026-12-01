import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { AccountProfile } from "../../mocks/types";
import type { CategoryLink } from "./categoryLinks";

export function useCategoryLinks(spaceId: string | null) {
  return useQuery({
    queryKey: ["category-links", spaceId],
    queryFn: () => api.get<CategoryLink[]>(`/spaces/${spaceId}/category-links`),
    enabled: Boolean(spaceId),
  });
}

interface CreateCategoryLinkInput {
  sourceCategoryId: string;
  sourceProfile: AccountProfile;
  targetCategoryId: string;
  targetProfile: AccountProfile;
  monthOffset: number;
  defaultPercentage?: string | null;
}

export function useCreateCategoryLink(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCategoryLinkInput) =>
      api.post<{ id: string }>(`/spaces/${spaceId}/category-links`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["category-links", spaceId] });
    },
  });
}

export function useDeleteCategoryLink(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (linkId: string) => api.delete<void>(`/spaces/${spaceId}/category-links/${linkId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["category-links", spaceId] });
    },
  });
}
