import { Link } from "react-router-dom";

import { Card } from "../components/Card";

const links = [
  {
    to: "/investimentos",
    label: "Investimentos",
    description: "Carteira, preço médio e alocação.",
  },
  {
    to: "/categorias",
    label: "Categorias e tags",
    description: "Organize receitas, despesas e agrupamentos.",
  },
  {
    to: "/compartilhamento",
    label: "Compartilhamento",
    description: "Convide e gerencie acessos.",
  },
  { to: "/perfil", label: "Perfil e segurança", description: "Seus dados e sessão." },
];

export function MaisPage() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Mais</h1>
          <p className="page-subtitle">Outras áreas do MarksFin.</p>
        </div>
      </div>

      <Card>
        {links.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="member-row"
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <div>
              <div className="member-row__name">{link.label}</div>
              <div className="member-row__email">{link.description}</div>
            </div>
            <span aria-hidden="true">›</span>
          </Link>
        ))}
      </Card>
    </div>
  );
}
