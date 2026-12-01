import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { Button } from "../components/Button";
import { useAuth } from "../features/auth/AuthContext";

const bottomNavItems = [
  { to: "/", label: "Visão geral", end: true },
  { to: "/lancamentos", label: "Lançamentos", end: false },
  { to: "/contas", label: "Contas", end: false },
  { to: "/mais", label: "Mais", end: false },
];

const sidebarNavItems = [
  { to: "/", label: "Visão geral", end: true },
  { to: "/lancamentos", label: "Lançamentos", end: false },
  { to: "/contas", label: "Contas", end: false },
  { to: "/investimentos", label: "Investimentos", end: false },
  { to: "/categorias", label: "Categorias", end: false },
  { to: "/compartilhamento", label: "Compartilhamento", end: false },
  { to: "/perfil", label: "Perfil e segurança", end: false },
];

const roleLabel: Record<"OWNER" | "VIEWER", string> = {
  OWNER: "Proprietário",
  VIEWER: "Visualizador",
};

export function AppLayout() {
  const { spaceName, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="app-brand">
          <img
            src="/brand/logo-marksfin-transparente.svg"
            alt="MarksFin"
            className="app-brand__logo"
          />
        </div>
        <div className="app-active-space">
          <strong>{spaceName}</strong>
          <span> · {roleLabel[role]}</span>
        </div>
        <nav aria-label="Navegação principal" className="app-nav app-nav--sidebar">
          {sidebarNavItems.map((item) => (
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
        <div className="app-sidebar__footer">
          <Button variant="ghost" onClick={handleLogout}>
            Sair
          </Button>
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
          <Button variant="ghost" className="app-topbar__logout" onClick={handleLogout}>
            Sair
          </Button>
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
