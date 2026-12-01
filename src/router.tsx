import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { AppLayout } from "./layouts/AppLayout";
import { RequireAuth } from "./features/auth/RequireAuth";

const LoginPage = lazy(() => import("./pages/LoginPage").then((m) => ({ default: m.LoginPage })));
const DashboardPage = lazy(() =>
  import("./pages/DashboardPage").then((m) => ({ default: m.DashboardPage })),
);
const TransactionsPage = lazy(() =>
  import("./pages/TransactionsPage").then((m) => ({ default: m.TransactionsPage })),
);
const AccountsPage = lazy(() =>
  import("./pages/AccountsPage").then((m) => ({ default: m.AccountsPage })),
);
const InvestmentsPage = lazy(() =>
  import("./pages/InvestmentsPage").then((m) => ({ default: m.InvestmentsPage })),
);
const CategoriesPage = lazy(() =>
  import("./pages/CategoriesPage").then((m) => ({ default: m.CategoriesPage })),
);
const SharingPage = lazy(() =>
  import("./pages/SharingPage").then((m) => ({ default: m.SharingPage })),
);
const ProfilePage = lazy(() =>
  import("./pages/ProfilePage").then((m) => ({ default: m.ProfilePage })),
);
const MaisPage = lazy(() => import("./pages/MaisPage").then((m) => ({ default: m.MaisPage })));

function PageLoading() {
  return (
    <div className="page-loading" role="status" aria-live="polite">
      Carregando…
    </div>
  );
}

export function AppRouter() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="/lancamentos" element={<TransactionsPage />} />
          <Route path="/contas" element={<AccountsPage />} />
          <Route path="/investimentos" element={<InvestmentsPage />} />
          <Route path="/categorias" element={<CategoriesPage />} />
          <Route path="/compartilhamento" element={<SharingPage />} />
          <Route path="/perfil" element={<ProfilePage />} />
          <Route path="/mais" element={<MaisPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
