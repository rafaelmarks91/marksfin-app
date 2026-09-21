import { NavLink, Outlet } from "react-router-dom";

const navItems = [
  { to: "/", label: "Visão geral", end: true },
  { to: "/lancamentos", label: "Lançamentos", end: false },
  { to: "/contas", label: "Contas", end: false },
  { to: "/perfil", label: "Mais", end: false },
];

export function AppLayout() {
  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="app-brand">
          <span className="app-brand__name">MarksFin</span>
        </div>
        <div className="app-active-space">
          <strong>Finanças de —</strong>
          <span> · Proprietário</span>
        </div>
        <nav aria-label="Navegação principal" className="app-nav app-nav--sidebar">
          {navItems.map((item) => (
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
      </aside>

      <div className="app-content">
        <header className="app-topbar">
          <div className="app-active-space app-active-space--mobile">
            <strong>Finanças de —</strong>
            <span> · Proprietário</span>
          </div>
        </header>

        <main className="app-main">
          <Outlet />
        </main>

        <nav aria-label="Navegação principal" className="app-nav app-nav--bottom">
          {navItems.map((item) => (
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
