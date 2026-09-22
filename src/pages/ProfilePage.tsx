import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { PasswordField } from "../components/PasswordField";
import { TextField } from "../components/TextField";
import { useAuth } from "../features/auth/AuthContext";
import { mockUser } from "../mocks/data";

export function ProfilePage() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaved(true);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Perfil e segurança</h1>
          <p className="page-subtitle">Dados pessoais e opções de acesso.</p>
        </div>
      </div>

      <div className="section">
        <Card className="profile-form">
          <form onSubmit={handleSubmit}>
            <TextField label="Nome" defaultValue={mockUser.name} disabled />
            <TextField label="E-mail" defaultValue={session?.email ?? mockUser.email} disabled />
            <Button type="submit" variant="secondary">
              Salvar alterações
            </Button>
            {saved && <p className="form-feedback">Dados atualizados (simulado).</p>}
          </form>
        </Card>
      </div>

      <div className="section">
        <h2 className="section-title">Alterar senha</h2>
        <Card className="profile-form">
          <form>
            <PasswordField label="Senha atual" autoComplete="current-password" />
            <PasswordField label="Nova senha" autoComplete="new-password" />
            <Button type="submit" variant="secondary" disabled>
              Disponível no Marco 1
            </Button>
          </form>
        </Card>
      </div>

      <div className="section">
        <h2 className="section-title">Sessão</h2>
        <Card>
          <p className="page-subtitle">Você está conectado como {session?.email}.</p>
          <Button variant="danger" onClick={handleLogout}>
            Sair da conta
          </Button>
        </Card>
      </div>
    </div>
  );
}
