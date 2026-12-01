import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Navigate, useLocation, useNavigate } from "react-router-dom";

import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { TextField } from "../components/TextField";
import { PasswordField } from "../components/PasswordField";
import { useAuth } from "../features/auth/AuthContext";
import { ApiError } from "../lib/api";

const loginSchema = z.object({
  email: z.string().min(1, "Informe seu e-mail.").email("E-mail inválido."),
  password: z.string().min(1, "Informe sua senha."),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { session, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  if (session) {
    const state = location.state as { from?: { pathname: string } } | null;
    const from = state?.from?.pathname ?? "/";
    return <Navigate to={from} replace />;
  }

  async function onSubmit(values: LoginFormValues) {
    setFormError(null);
    try {
      await login(values.email, values.password);
      navigate("/", { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setFormError("E-mail ou senha incorretos.");
      } else {
        setFormError("Não foi possível entrar. Tente novamente.");
      }
    }
  }

  return (
    <div className="login-screen">
      <div className="login-page">
        <Card className="login-card">
          <div className="login-card__brand">
            <img src="/brand/logo-marksfin.svg" alt="MarksFin" className="login-card__logo" />
            <p className="login-card__tagline">Controle financeiro pessoal</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <TextField
              label="E-mail"
              type="email"
              autoComplete="email"
              error={errors.email?.message}
              {...register("email")}
            />
            <PasswordField
              label="Senha"
              autoComplete="current-password"
              error={errors.password?.message}
              {...register("password")}
            />

            {formError && (
              <p className="field__error" role="alert">
                {formError}
              </p>
            )}

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Entrando…" : "Entrar"}
            </Button>
          </form>

          <p className="login-card__footer">
            <a href="#">Esqueci minha senha</a>
          </p>
        </Card>
      </div>

      <aside className="login-screen__hero" aria-hidden="true">
        <img src="/brand/logo-marksfin-negativo.svg" alt="" className="login-screen__hero-logo" />
        <p className="login-screen__hero-message">Suas finanças, perto de quem importa.</p>
        <p className="login-screen__hero-submessage">
          Acompanhe receitas, despesas e contas em um único painel — sozinho ou dividindo a visão
          com quem você confia.
        </p>
      </aside>
    </div>
  );
}
