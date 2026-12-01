import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { AccountProfile } from "../../mocks/types";
import type { BudgetEntry, BudgetRow } from "./budget";

export function useBudgetRows(spaceId: string | null, profile: AccountProfile) {
  return useQuery({
    queryKey: ["budget-rows", spaceId, profile],
    queryFn: () => api.get<BudgetRow[]>(`/spaces/${spaceId}/budget-rows?profile=${profile}`),
    enabled: Boolean(spaceId),
  });
}

export function useBudgetEntries(
  spaceId: string | null,
  profile: AccountProfile,
  from: string,
  to: string,
) {
  return useQuery({
    queryKey: ["budget-entries", spaceId, profile, from, to],
    // Trocar de mês mantém a grade na tela enquanto os novos meses carregam.
    placeholderData: keepPreviousData,
    queryFn: () =>
      api.get<BudgetEntry[]>(
        `/spaces/${spaceId}/budget-entries?profile=${profile}&from=${from}&to=${to}`,
      ),
    enabled: Boolean(spaceId),
  });
}

export interface CreateBudgetEntryInput {
  categoryId: string;
  profile: AccountProfile;
  description?: string | null;
  month: string;
  amount: string;
  derivedPercentage?: string | null;
  recurring?: boolean;
  /** Último mês (AAAA-MM) em que o valor se repete; obrigatório se `recurring`. */
  recurringUntil?: string;
  /** Dia de vencimento (1–31), só despesas — usado nos lembretes. */
  dueDay?: number | null;
}

/** Novo lançamento: cria a linha se faltar, grava o valor e replica até o mês limite. */
export function useCreateBudgetEntry(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBudgetEntryInput) =>
      api.post<{ rowId: string; month: string; amount: string; recurringMonths: number }>(
        `/spaces/${spaceId}/budget-entries`,
        input,
      ),
    onSuccess: () => {
      for (const key of [
        "budget-rows",
        "budget-entries",
        "monthly-summary",
        "dashboard",
        "category-links",
      ]) {
        queryClient.invalidateQueries({ queryKey: [key, spaceId] });
      }
    },
  });
}

interface UpdateBudgetRowInput {
  rowId: string;
  profile: AccountProfile;
  /** Atualização parcial: só os campos informados mudam. */
  description?: string | null;
  dueDay?: number | null;
  recurringUntil?: string;
  recurring?: boolean;
}

export function useUpdateBudgetRow(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    // Campos `undefined` somem no JSON — a API só atualiza o que foi enviado.
    mutationFn: ({ rowId, description, dueDay, recurring, recurringUntil }: UpdateBudgetRowInput) =>
      api.patch<{
        row_id: string;
        description: string | null;
        dueDay: number | null;
        recurring: boolean;
        recurringUntil: string | null;
      }>(`/spaces/${spaceId}/budget-rows/${rowId}`, {
        description,
        dueDay,
        recurring,
        recurringUntil,
      }),
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: ["budget-rows", spaceId, variables.profile] });
      // Mudar a recorrência replica/recolhe valores nos meses seguintes na hora.
      if (variables.recurring !== undefined || variables.recurringUntil !== undefined) {
        queryClient.invalidateQueries({ queryKey: ["budget-entries", spaceId] });
        queryClient.invalidateQueries({ queryKey: ["monthly-summary", spaceId] });
        queryClient.invalidateQueries({ queryKey: ["dashboard", spaceId] });
      }
    },
  });
}

interface DeleteBudgetRowInput {
  rowId: string;
  /** Obrigatório quando a linha já tem valores (senão a API responde LINHA_EM_USO). */
  confirm?: boolean;
}

export function useDeleteBudgetRow(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ rowId, confirm }: DeleteBudgetRowInput) =>
      api.delete<{ id: string; entries: number; derived: number }>(
        `/spaces/${spaceId}/budget-rows/${rowId}${confirm ? "?confirmar=true" : ""}`,
      ),
    // Os valores da linha (e os gerados por regras) saem junto: totais e dashboard mudam.
    onSuccess: () => {
      for (const key of ["budget-rows", "budget-entries", "monthly-summary", "dashboard"]) {
        queryClient.invalidateQueries({ queryKey: [key, spaceId] });
      }
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

interface SetBudgetEntryResult {
  cleared: boolean;
  rowId: string;
  categoryId: string;
  profile: AccountProfile;
  month: string;
  amount?: string;
}

/** A célula é a linha + mês (uma categoria pode ter várias linhas). */
interface SetBudgetEntryInput {
  rowId: string;
  month: string;
  amount: string | null;
  derivedPercentage?: string | null;
}

export function useSetBudgetEntry(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SetBudgetEntryInput) =>
      api.put<SetBudgetEntryResult>(`/spaces/${spaceId}/budget-entries`, input),
    onSuccess: () => {
      // Uma regra pode ter criado uma célula noutra linha/profile e uma transferência na PJ
      // muda o saldo da PF — invalida tudo que depende dos valores.
      queryClient.invalidateQueries({ queryKey: ["budget-entries", spaceId] });
      queryClient.invalidateQueries({ queryKey: ["budget-rows", spaceId] });
      queryClient.invalidateQueries({ queryKey: ["monthly-summary", spaceId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", spaceId] });
      // Limpar uma despesa apaga os lembretes dela.
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

interface SetPaymentInput {
  rowId: string;
  month: string;
  paid: boolean;
}

export function useSetPaymentStatus(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SetPaymentInput) =>
      api.put<SetPaymentInput>(`/spaces/${spaceId}/budget-entries/payment`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["budget-entries", spaceId] });
      // Saldo (pagas) e despesas em aberto mudam a cada pagamento.
      queryClient.invalidateQueries({ queryKey: ["monthly-summary", spaceId] });
      // Pagar marca os lembretes daquela despesa como lidos.
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
