import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { Category, CategoryType } from "../../mocks/types";

export function useCategories(spaceId: string | null) {
  return useQuery({
    queryKey: ["categories", spaceId],
    queryFn: () => api.get<Category[]>(`/spaces/${spaceId}/categories`),
    enabled: Boolean(spaceId),
  });
}

interface CreateCategoryInput {
  name: string;
  type: CategoryType;
  icon?: string | null;
  color?: string | null;
}

export function useCreateCategory(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCategoryInput) =>
      api.post<Category>(`/spaces/${spaceId}/categories`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories", spaceId] });
    },
  });
}

interface UpdateCategoryInput {
  id: string;
  name?: string;
  icon?: string | null;
  color?: string | null;
}

/** Nome/ícone/cor aparecem na planilha, nas regras e no dashboard — recarrega tudo do espaço. */
function invalidateSpaceData(
  queryClient: ReturnType<typeof useQueryClient>,
  spaceId: string | null,
) {
  for (const key of [
    "categories",
    "budget-rows",
    "budget-entries",
    "category-links",
    "monthly-summary",
    "dashboard",
  ]) {
    queryClient.invalidateQueries({ queryKey: [key, spaceId] });
  }
}

export function useUpdateCategory(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: UpdateCategoryInput) =>
      api.patch<Category>(`/spaces/${spaceId}/categories/${id}`, input),
    onSuccess: () => invalidateSpaceData(queryClient, spaceId),
  });
}

interface DeleteCategoryInput {
  id: string;
  /** Obrigatório quando a categoria já tem valores lançados (senão a API responde CATEGORIA_EM_USO). */
  confirm?: boolean;
}

export function useDeleteCategory(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, confirm }: DeleteCategoryInput) =>
      api.delete<{ id: string; entries: number; derived: number }>(
        `/spaces/${spaceId}/categories/${id}${confirm ? "?confirmar=true" : ""}`,
      ),
    onSuccess: () => {
      invalidateSpaceData(queryClient, spaceId);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
