import { Navigate, Outlet, useLocation } from "react-router-dom";
import { PageLoading } from "@/components/common/PageStatus";
import { normalizeRole, useAuthStore } from "@/store/authStore";

// Token bor-yo'qligini tekshiradi
export function AuthGuard() {
  const location = useLocation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const isHydrated = useAuthStore((s) => s.isHydrated);

  if (!accessToken) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!isHydrated) {
    return <PageLoading message="Sessiya tekshirilmoqda..." />;
  }

  return <Outlet />;
}

// Foydalanuvchi roli to'g'ri kelishini tekshiradi
export function RoleGuard({ allowedRoles }: { allowedRoles: string[] }) {
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const normalizedRole = normalizeRole(user?.role);

  const normalizedAllowed = allowedRoles.map((r) => normalizeRole(r) || r.toUpperCase());

  if (!normalizedRole || !normalizedAllowed.includes(normalizedRole)) {
    const home =
      normalizedRole === "ADMIN"
        ? "/admin"
        : normalizedRole === "MANAGER"
          ? "/manager"
          : normalizedRole === "RECEPTIONIST"
            ? "/staff"
            : normalizedRole === "GUEST"
              ? "/"
              : "/login";

    return (
      <Navigate
        to={home}
        state={home === "/login" ? { from: location.pathname } : undefined}
        replace
      />
    );
  }

  return <Outlet />;
}
