import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../../lib/api";

export type NotificationKind = "DUE_SOON" | "DUE_TODAY" | "OVERDUE";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  dueDate: string | null;
  createdAt: string;
  read: boolean;
}

interface NotificationsResponse {
  items: AppNotification[];
  unreadCount: number;
}

const NOTIFICATIONS_KEY = ["notifications"];

export function useNotifications(enabled: boolean) {
  return useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: () => api.get<NotificationsResponse>("/notifications"),
    enabled,
    refetchInterval: 60_000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: string) => api.post<void>(`/notifications/${notificationId}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<void>("/notifications/read-all"),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  });
}
