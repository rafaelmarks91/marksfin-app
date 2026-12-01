import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";
import type { Invitation, SpaceMember } from "../../mocks/types";

export function useMembers(spaceId: string | null) {
  return useQuery({
    queryKey: ["members", spaceId],
    queryFn: () => api.get<SpaceMember[]>(`/spaces/${spaceId}/members`),
    enabled: Boolean(spaceId),
  });
}

export function useRemoveMember(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => api.delete<void>(`/spaces/${spaceId}/members/${userId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members", spaceId] });
    },
  });
}

export function useInvitations(spaceId: string | null) {
  return useQuery({
    queryKey: ["invitations", spaceId],
    queryFn: () => api.get<Invitation[]>(`/spaces/${spaceId}/invitations`),
    enabled: Boolean(spaceId),
  });
}

export function useCreateInvitation(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (email: string) =>
      api.post<Invitation>(`/spaces/${spaceId}/invitations`, { email, role: "VIEWER" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitations", spaceId] });
    },
  });
}

export function useRevokeInvitation(spaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) =>
      api.delete<void>(`/spaces/${spaceId}/invitations/${invitationId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitations", spaceId] });
    },
  });
}
