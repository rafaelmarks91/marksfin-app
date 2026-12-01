import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { EmptyState } from "../components/EmptyState";
import { PasswordField } from "../components/PasswordField";
import { TextField } from "../components/TextField";
import { useAuth } from "../features/auth/AuthContext";
import { useChangePassword } from "../features/auth/authQueries";
import {
  useCreateInvitation,
  useInvitations,
  useMembers,
  useRemoveMember,
  useRevokeInvitation,
} from "../features/sharing/sharingQueries";
import { ApiError } from "../lib/api";
import type { Invitation, SpaceRole } from "../mocks/types";

const roleLabel: Record<SpaceRole, string> = {
  OWNER: "Proprietário",
  VIEWER: "Visualizador",
};

const invitationStatusTone: Record<
  Invitation["status"],
  "warning" | "positive" | "negative" | "neutral"
> = {
  PENDING: "warning",
  ACCEPTED: "positive",
  REVOKED: "negative",
  EXPIRED: "neutral",
};

const invitationStatusLabel: Record<Invitation["status"], string> = {
  PENDING: "Pendente",
  ACCEPTED: "Aceito",
  REVOKED: "Revogado",
  EXPIRED: "Expirado",
};

export function ProfilePage() {
  const { session, spaceId, role, logout } = useAuth();
  const navigate = useNavigate();
  const canEdit = role === "OWNER";

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const changePassword = useChangePassword();

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [memberError, setMemberError] = useState<string | null>(null);

  const membersQuery = useMembers(spaceId);
  const invitationsQuery = useInvitations(spaceId);
  const createInvitation = useCreateInvitation(spaceId);
  const removeMember = useRemoveMember(spaceId);
  const revokeInvitation = useRevokeInvitation(spaceId);

  const members = useMemo(() => membersQuery.data ?? [], [membersQuery.data]);
  const invitations = useMemo(() => invitationsQuery.data ?? [], [invitationsQuery.data]);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  function handleChangePassword(event: FormEvent) {
    event.preventDefault();
    setPasswordSuccess(false);

    if (newPassword.length < 8) {
      setPasswordError("A nova senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("As senhas não coincidem.");
      return;
    }

    setPasswordError(null);
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          setPasswordSuccess(true);
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
        },
        onError: (error) => {
          setPasswordError(
            error instanceof ApiError && error.status === 401
              ? "Senha atual incorreta."
              : "Não foi possível trocar a senha.",
          );
        },
      },
    );
  }

  function handleInvite(event: FormEvent) {
    event.preventDefault();
    if (!inviteEmail.trim()) {
      setInviteError("Informe o e-mail do convidado.");
      return;
    }
    setInviteError(null);
    createInvitation.mutate(inviteEmail.trim(), {
      onSuccess: () => setInviteEmail(""),
      onError: () => setInviteError("Não foi possível enviar o convite."),
    });
  }

  function handleRemoveMember(userId: string) {
    setMemberError(null);
    removeMember.mutate(userId, {
      onError: () => setMemberError("Não foi possível remover este participante."),
    });
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Perfil e segurança</h1>
          <p className="page-subtitle">Seus dados, sua senha e o compartilhamento do espaço.</p>
        </div>
      </div>

      <div className="section">
        <Card className="profile-form">
          <TextField label="Nome" defaultValue={session?.name ?? ""} disabled />
          <TextField label="E-mail" defaultValue={session?.email ?? ""} disabled />
        </Card>
      </div>

      <div className="section">
        <h2 className="section-title">Alterar senha</h2>
        <Card className="profile-form">
          <form onSubmit={handleChangePassword}>
            <PasswordField
              label="Senha atual"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
            <PasswordField
              label="Nova senha"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
            <PasswordField
              label="Confirmar nova senha"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
            {passwordError && (
              <p className="field__error" role="alert">
                {passwordError}
              </p>
            )}
            <Button type="submit" variant="secondary" disabled={changePassword.isPending}>
              Salvar nova senha
            </Button>
            {passwordSuccess && (
              <p className="form-feedback">Senha atualizada. Suas outras sessões foram encerradas.</p>
            )}
          </form>
        </Card>
      </div>

      {canEdit && (
        <div className="section">
          <h2 className="section-title">Convidar visualizador</h2>
          <Card>
            <form className="invite-form" onSubmit={handleInvite}>
              <TextField
                label="E-mail do convidado"
                type="email"
                placeholder="pessoa@example.com"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
              />
              <Button type="submit" disabled={createInvitation.isPending}>
                {createInvitation.isPending ? "Enviando…" : "Convidar"}
              </Button>
            </form>
            {inviteError && (
              <p className="field__error" role="alert">
                {inviteError}
              </p>
            )}
          </Card>
        </div>
      )}

      {canEdit && (
        <div className="section">
          <h2 className="section-title">Convites</h2>
          <Card>
            {invitationsQuery.isLoading ? (
              <EmptyState title="Carregando…" />
            ) : invitations.length === 0 ? (
              <EmptyState title="Nenhum convite enviado ainda" />
            ) : (
              invitations.map((invitation) => (
                <div className="member-row" key={invitation.id}>
                  <div>
                    <div className="member-row__name">{invitation.email}</div>
                    <div className="member-row__email">{roleLabel[invitation.role]}</div>
                  </div>
                  <div className="member-row__actions">
                    <Badge tone={invitationStatusTone[invitation.status]}>
                      {invitationStatusLabel[invitation.status]}
                    </Badge>
                    {invitation.status === "PENDING" && (
                      <Button variant="danger" onClick={() => revokeInvitation.mutate(invitation.id)}>
                        Revogar
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </Card>
        </div>
      )}

      <div className="section">
        <h2 className="section-title">Participantes</h2>
        <Card>
          {membersQuery.isLoading ? (
            <EmptyState title="Carregando…" />
          ) : (
            members.map((member) => (
              <div className="member-row" key={member.id}>
                <div>
                  <div className="member-row__name">{member.name}</div>
                  <div className="member-row__email">{member.email}</div>
                </div>
                <div className="member-row__actions">
                  <Badge tone={member.role === "OWNER" ? "brand" : "neutral"}>
                    {roleLabel[member.role]}
                  </Badge>
                  {(canEdit || member.userId === session?.id) && (
                    <Button variant="danger" onClick={() => handleRemoveMember(member.userId)}>
                      Remover
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
          {memberError && (
            <p className="field__error" role="alert">
              {memberError}
            </p>
          )}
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
