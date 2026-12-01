import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { Button } from "../components/Button";
import { NavIcon, type NavIconName } from "../components/NavIcon";
import { useAuth } from "../features/auth/AuthContext";
import { useNotifications } from "../features/notifications/notificationQueries";

const bottomNavItems = [
  { to: "/", label: "Visão geral", end: true },
  { to: "/lancamentos", label: "Lançamentos", end: false },
  { to: "/mais", label: "Mais", end: false },
];

// Menu lateral sempre recolhido: só ícones, com o nome no tooltip.
const sidebarNavItems: { to: string; label: string; end: boolean; icon: NavIconName }[] = [
  { to: "/", label: "Visão geral", end: true, icon: "home" },
  { to: "/lancamentos", label: "Lançamentos", end: false, icon: "sheet" },
  { to: "/investimentos", label: "Investimentos", end: false, icon: "chart" },
  { to: "/categorias", label: "Categorias", end: false, icon: "tag" },
  { to: "/notificacoes", label: "Notificações", end: false, icon: "bell" },
  { to: "/perfil", label: "Perfil e segurança", end: false, icon: "user" },
];

function unreadLabel(count: number): string {
  return `${count} não lida${count === 1 ? "" : "s"}`;
}

function UnreadCount({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="nav-count" aria-label={unreadLabel(count)}>
      {count > 99 ? "99+" : count}
    </span>
  );
}

const roleLabel: Record<"OWNER" | "VIEWER", string> = {
  OWNER: "Proprietário",
  VIEWER: "Visualizador",
};

export function AppLayout() {
  const { session, spaceName, role, logout } = useAuth();
  const navigate = useNavigate();
  const notificationsQuery = useNotifications(Boolean(session));
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="app-brand" title={`${spaceName} · ${roleLabel[role]}`}>
          <img src="/brand/icone-marksfin.svg" alt="MarksFin" className="app-brand__icon" />
        </div>
        <nav aria-label="Navegação principal" className="app-nav app-nav--sidebar">
          {sidebarNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              aria-label={
                item.to === "/notificacoes" && unreadCount > 0
                  ? `${item.label}, ${unreadLabel(unreadCount)}`
                  : item.label
              }
              data-tooltip={item.label}
              className={({ isActive }) =>
                isActive ? "app-nav__link app-nav__link--active" : "app-nav__link"
              }
            >
              <NavIcon name={item.icon} />
              {item.to === "/notificacoes" && <UnreadCount count={unreadCount} />}
            </NavLink>
          ))}
        </nav>
        <div className="app-sidebar__footer">
          <button
            type="button"
            className="app-nav__link"
            aria-label="Sair"
            data-tooltip="Sair"
            onClick={handleLogout}
          >
            <NavIcon name="logout" />
          </button>
        </div>
      </aside>

      <div className="app-content">
        <header className="app-topbar">
          <div className="app-topbar__brand">
            <img src="/brand/icone-marksfin.svg" alt="MarksFin" className="app-topbar__icon" />
            <div className="app-active-space app-active-space--mobile">
              <strong>{spaceName}</strong>
              <span> · {roleLabel[role]}</span>
            </div>
          </div>
          <div className="app-topbar__actions">
            <Link
              to="/notificacoes"
              className="app-topbar__bell"
              aria-label={
                unreadCount > 0 ? `Notificações, ${unreadLabel(unreadCount)}` : "Notificações"
              }
            >
              <span aria-hidden="true">🔔</span>
              <UnreadCount count={unreadCount} />
            </Link>
            <Button variant="ghost" className="app-topbar__logout" onClick={handleLogout}>
              Sair
            </Button>
          </div>
        </header>

        <main className="app-main">
          <Outlet />
        </main>

        <nav aria-label="Navegação principal" className="app-nav app-nav--bottom">
          {bottomNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                isActive ? "app-nav__link app-nav__link--active" : "app-nav__link"
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
