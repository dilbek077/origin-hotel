import { Navigate, Outlet, useLocation } from "react-router-dom"

// Token bor-yo'qligini tekshiradi
export function AuthGuard() {
  const location = useLocation()
  const token = localStorage.getItem("token")

  if (!token) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  return <Outlet />
}

// Foydalanuvchi roli to'g'ri kelishini tekshiradi
export function RoleGuard({ allowedRoles }: { allowedRoles: string[] }) {
  const location = useLocation()
  const role = localStorage.getItem("role")?.toUpperCase() ?? ""

  if (!allowedRoles.includes(role)) {
    const home = role === "ADMIN" ? "/admin" : role === "MANAGER" ? "/manager" : role === "STAFF" ? "/staff" : "/login"
    return <Navigate to={home} state={home === "/login" ? { from: location.pathname } : undefined} replace />
  }

  return <Outlet />
}
