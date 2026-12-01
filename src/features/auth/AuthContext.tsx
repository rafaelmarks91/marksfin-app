import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { api, ApiError } from "../../lib/api";
import { linkPushUser, unlinkPushUser } from "../../lib/push";
import type { SpaceRole } from "../../mocks/types";

interface SessionUser {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
}

interface SpaceSummary {
  id: string;
  name: string;
  currency: string;
  timezone: string;
  role: SpaceRole;
}

interface MeResponse {
  user: { id: string; name: string; email: string; status: string; isAdmin: boolean };
  spaces: SpaceSummary[];
}

interface AuthContextValue {
  session: SessionUser | null;
  spaceId: string | null;
  spaceName: string;
  role: SpaceRole;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function toSessionUser(user: MeResponse["user"]): SessionUser {
  return { id: user.id, name: user.name, email: user.email, isAdmin: user.isAdmin };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionUser | null>(null);
  const [spaces, setSpaces] = useState<SpaceSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  // Sessão expirada, revogada ou conta desativada: o primeiro SESSAO_INVALIDA da API encerra a
  // sessão no app (RequireAuth leva pro login) em vez de seguir consultando com uma sessão
  // morta. Olha o código, não só o 401 — senha atual errada também é 401 e não pode deslogar.
  useEffect(() => {
    const isUnauthorized = (error: unknown) =>
      error instanceof ApiError && error.code === "SESSAO_INVALIDA";
    const handleUnauthorized = () => {
      setSession(null);
      setSpaces([]);
      queryClient.clear();
    };
    const unsubscribeQueries = queryClient.getQueryCache().subscribe((event) => {
      if (
        event.type === "updated" &&
        event.action.type === "error" &&
        isUnauthorized(event.action.error)
      ) {
        handleUnauthorized();
      }
    });
    const unsubscribeMutations = queryClient.getMutationCache().subscribe((event) => {
      if (
        event.type === "updated" &&
        event.action.type === "error" &&
        isUnauthorized(event.action.error)
      ) {
        handleUnauthorized();
      }
    });
    return () => {
      unsubscribeQueries();
      unsubscribeMutations();
    };
  }, [queryClient]);

  useEffect(() => {
    let cancelled = false;

    api
      .get<MeResponse>("/auth/me")
      .then((data) => {
        if (cancelled) return;
        setSession(toSessionUser(data.user));
        setSpaces(data.spaces);
      })
      .catch(() => {
        if (!cancelled) {
          setSession(null);
          setSpaces([]);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Associa o dispositivo ao usuário no OneSignal sempre que há sessão (login ou sessão
  // restaurada). Falha de push nunca atrapalha o uso do app.
  const sessionUserId = session?.id ?? null;
  useEffect(() => {
    if (sessionUserId) linkPushUser(sessionUserId).catch(() => undefined);
  }, [sessionUserId]);

  const activeSpace = spaces[0] ?? null;

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      spaceId: activeSpace?.id ?? null,
      spaceName: activeSpace?.name ?? "",
      role: activeSpace?.role ?? "VIEWER",
      isLoading,
      async login(email, password) {
        const data = await api.post<MeResponse>("/auth/login", { email, password });
        setSession(toSessionUser(data.user));
        setSpaces(data.spaces);
      },
      async logout() {
        await api.post("/auth/logout").catch(() => undefined);
        await unlinkPushUser().catch(() => undefined);
        setSession(null);
        setSpaces([]);
      },
    }),
    [session, activeSpace, isLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  }
  return context;
}
