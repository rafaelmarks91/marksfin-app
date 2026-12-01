import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { BudgetRowTags, Tag } from "../../mocks/types";

/** Todas as tags do espaço, arquivadas incluídas (ficam no fim da lista). */
export function useTags(spaceId: string | null) {
  return useQuery({
    queryKey: ["tags", spaceId],
    queryFn: () => api.get<Tag[]>(`/spaces/${spaceId}/tags?includeArchived=true`),
    enabled: Boolean(spaceId),
  });
}

/** Mapa linha da planilha → tags (só linhas que têm alguma). */
export function useBudgetRowTags(spaceId: string | null) {
  return useQuery({
    queryKey: ["budget-row-tags", spaceId],
    queryFn: () => api.get<BudgetRowTags[]>(`/spaces/${spaceId}/budget-rows/tags`),
    enabled: Boolean(spaceId),
    select: (items) => new Map(items.map((item) => [item.rowId, item.tagIds])),
  });
}

interface TagInput {
  name: string;
  color: string;
}

function useInvalidateTags(spaceId: string | null) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["tags", spaceId] });
    queryClient.invalidateQueries({ queryKey: ["budget-row-tags", spaceId] });
  };
}

export function useCreateTag(spaceId: string | null) {
  const invalidate = useInvalidateTags(spaceId);
  return useMutation({
    mutationFn: (input: TagInput) => api.post<Tag>(`/spaces/${spaceId}/tags`, input),
    onSuccess: invalidate,
  });
}

export function useUpdateTag(spaceId: string | null) {
  const invalidate = useInvalidateTags(spaceId);
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<TagInput> & { id: string; isArchived?: boolean }) =>
      api.patch<Tag>(`/spaces/${spaceId}/tags/${id}`, input),
    onSuccess: invalidate,
  });
}

export function useArchiveTag(spaceId: string | null) {
  const invalidate = useInvalidateTags(spaceId);
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/spaces/${spaceId}/tags/${id}`),
    onSuccess: invalidate,
  });
}

export function useSetRowTags(spaceId: string | null) {
  const invalidate = useInvalidateTags(spaceId);
  return useMutation({
    mutationFn: ({ rowId, tagIds }: { rowId: string; tagIds: string[] }) =>
      api.put<BudgetRowTags>(`/spaces/${spaceId}/budget-rows/${rowId}/tags`, { tagIds }),
    onSuccess: invalidate,
  });
}
