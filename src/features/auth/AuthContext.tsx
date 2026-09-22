import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import { mockSpace, mockUser } from "../../mocks/data";

const STORAGE_KEY = "marksfin.fake-session";

interface Session {
  name: string;
  email: string;
}

interface AuthContextValue {
  session: Session | null;
  spaceName: string;
  role: "OWNER" | "VIEWER";
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => readStoredSession());

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      spaceName: mockSpace.name,
      role: mockUser.role,
      async login(email) {
        // MVP ainda não tem backend de autenticação: qualquer credencial válida entra.
        await new Promise((resolve) => setTimeout(resolve, 400));
        const nextSession: Session = { name: mockUser.name, email };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
        setSession(nextSession);
      },
      logout() {
        window.localStorage.removeItem(STORAGE_KEY);
        setSession(null);
      },
    }),
    [session],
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
