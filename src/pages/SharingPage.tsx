import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { EmptyState } from "../components/EmptyState";
import { Select } from "../components/Select";
import { TextField } from "../components/TextField";
import { mockInvitations, mockMembers } from "../mocks/data";
import type { Invitation, SpaceRole } from "../mocks/types";

const inviteSchema = z.object({
  email: z.string().min(1, "Informe o e-mail do convidado.").email("E-mail inválido."),
  role: z.enum(["VIEWER"]),
});

type InviteFormValues = z.infer<typeof inviteSchema>;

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

const roleLabel: Record<SpaceRole, string> = {
  OWNER: "Proprietário",
  VIEWER: "Visualizador",
};

function createInvitationId(): string {
  return `invite-${Date.now()}`;
}

export function SharingPage() {
  const [invitations, setInvitations] = useState(mockInvitations);
  const [feedback, setFeedback] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { role: "VIEWER" },
  });

  async function onSubmit(values: InviteFormValues) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const invitation: Invitation = {
      id: createInvitationId(),
      email: values.email,
      role: values.role,
      status: "PENDING",
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setInvitations((current) => [invitation, ...current]);
    setFeedback(`Convite enviado para ${values.email} (simulado — sem e-mail real ainda).`);
    reset();
  }

  function revokeInvitation(id: string) {
    setInvitations((current) => current.filter((invitation) => invitation.id !== id));
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Compartilhamento</h1>
          <p className="page-subtitle">Convide alguém para visualizar suas finanças.</p>
        </div>
      </div>

      <div className="section">
        <h2 className="section-title">Convidar visualizador</h2>
        <Card>
          <form className="invite-form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <TextField
              label="E-mail do convidado"
              type="email"
              placeholder="pessoa@example.com"
              error={errors.email?.message}
              {...register("email")}
            />
            <Select label="Papel" {...register("role")}>
              <option value="VIEWER">Visualizador</option>
            </Select>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Enviando…" : "Convidar"}
            </Button>
          </form>
          {feedback && <p className="form-feedback">{feedback}</p>}
        </Card>
      </div>

      <div className="section">
        <h2 className="section-title">Convites pendentes</h2>
        <Card>
          {invitations.length === 0 ? (
            <EmptyState title="Nenhum convite pendente" />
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
                  <Button variant="danger" onClick={() => revokeInvitation(invitation.id)}>
                    Revogar
                  </Button>
                </div>
              </div>
            ))
          )}
        </Card>
      </div>

      <div className="section">
        <h2 className="section-title">Participantes ativos</h2>
        <Card>
          {mockMembers.map((member) => (
            <div className="member-row" key={member.id}>
              <div>
                <div className="member-row__name">{member.name}</div>
                <div className="member-row__email">{member.email}</div>
              </div>
              <Badge tone={member.role === "OWNER" ? "brand" : "neutral"}>
                {roleLabel[member.role]}
              </Badge>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
