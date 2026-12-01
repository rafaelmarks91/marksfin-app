import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { EmptyState } from "../components/EmptyState";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  type AppNotification,
  type NotificationKind,
} from "../features/notifications/notificationQueries";
import { enablePush, getPushStatus, type PushStatus } from "../lib/push";

const kindIcon: Record<NotificationKind, string> = {
  DUE_SOON: "⏰",
  DUE_TODAY: "📅",
  OVERDUE: "⚠️",
};

const createdAtFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const pushStatusText: Record<PushStatus, string> = {
  "not-configured":
    "O envio por push ainda não foi configurado neste ambiente. Os lembretes aparecem só aqui.",
  unsupported: "Este navegador não suporta notificações push. Os lembretes aparecem só aqui.",
  denied:
    "As notificações estão bloqueadas neste navegador. Libere nas configurações do site para receber os lembretes.",
  granted: "Push ativo neste dispositivo: os lembretes chegam mesmo com o app fechado.",
  default: "Receba os lembretes de vencimento neste dispositivo, mesmo com o app fechado.",
};

function PushCard() {
  const [status, setStatus] = useState<PushStatus>(getPushStatus);
  const [isEnabling, setIsEnabling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleEnable() {
    setIsEnabling(true);
    setError(null);
    try {
      setStatus(await enablePush());
    } catch {
      setError("Não foi possível ativar as notificações. Tente novamente.");
    } finally {
      setIsEnabling(false);
    }
  }

  return (
    <Card className="push-card">
      <div>
        <h2 className="push-card__title">Notificações no dispositivo</h2>
        <p className="page-subtitle">{pushStatusText[status]}</p>
        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
      </div>
      {status === "default" && (
        <Button onClick={handleEnable} disabled={isEnabling}>
          {isEnabling ? "Ativando…" : "Ativar notificações"}
        </Button>
      )}
    </Card>
  );
}

function NotificationRow({
  notification,
  onOpen,
}: {
  notification: AppNotification;
  onOpen: (notification: AppNotification) => void;
}) {
  return (
    <button
      type="button"
      className={
        notification.read ? "notification-row" : "notification-row notification-row--unread"
      }
      onClick={() => onOpen(notification)}
    >
      <span className="notification-row__icon" aria-hidden="true">
        {kindIcon[notification.kind]}
      </span>
      <span className="notification-row__content">
        <span className="notification-row__title">{notification.title}</span>
        <span className="notification-row__body">{notification.body}</span>
        <span className="notification-row__meta">
          {createdAtFormatter.format(new Date(notification.createdAt))}
          {!notification.read && " · não lida"}
        </span>
      </span>
    </button>
  );
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const notificationsQuery = useNotifications(true);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const items = notificationsQuery.data?.items ?? [];
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;

  function handleOpen(notification: AppNotification) {
    if (!notification.read) markRead.mutate(notification.id);
    navigate("/lancamentos");
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notificações</h1>
          <p className="page-subtitle">Lembretes de vencimento das despesas em aberto.</p>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="secondary"
            onClick={() => markAllRead.mutate()}
            disabled={markAllRead.isPending}
          >
            Marcar todas como lidas
          </Button>
        )}
      </div>

      <div className="section">
        <PushCard />
      </div>

      <div className="section">
        <Card>
          {notificationsQuery.isLoading ? (
            <EmptyState title="Carregando…" />
          ) : notificationsQuery.isError ? (
            <EmptyState
              title="Não foi possível carregar as notificações"
              description="Verifique sua conexão e tente novamente."
            />
          ) : items.length === 0 ? (
            <EmptyState
              title="Nenhuma notificação ainda"
              description="Informe o dia de vencimento das despesas na planilha (coluna “Venc.”) para receber lembretes 3 dias antes, no dia e enquanto estiverem atrasadas."
            />
          ) : (
            items.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                onOpen={handleOpen}
              />
            ))
          )}
        </Card>
      </div>
    </div>
  );
}
