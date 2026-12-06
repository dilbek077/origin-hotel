import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ApiUser, AppRole } from "@/types/api";

export interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: ApiUser | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  setTokens: (access: string, refresh?: string | null) => void;
  setUser: (user: ApiUser | null) => void;
  setSession: (payload: { access: string; refresh: string; user: ApiUser }) => void;
  setHydrated: (hydrated: boolean) => void;
  logout: () => void;
}

export function normalizeRole(role?: string | null): AppRole | "" {
  const upper = (role ?? "").toUpperCase();
  if (upper === "ADMIN") return "ADMIN";
  if (upper === "MANAGER") return "MANAGER";
  if (upper === "RECEPTIONIST" || upper === "STAFF") return "RECEPTIONIST";
  if (upper === "GUEST") return "GUEST";
  return "";
}

export function getUserDisplayName(user: ApiUser | null | undefined): string {
  if (!user) return "";
  const full = `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim();
  return full || user.username || "";
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
      isHydrated: false,

      setTokens: (access, refresh) =>
        set((state) => ({
          accessToken: access,
          refreshToken: refresh !== undefined ? refresh : state.refreshToken,
          isAuthenticated: Boolean(access),
        })),

      setUser: (user) =>
        set((state) => ({
          user,
          isAuthenticated: Boolean(state.accessToken),
        })),

      setSession: ({ access, refresh, user }) =>
        set({
          accessToken: access,
          refreshToken: refresh,
          user,
          isAuthenticated: true,
          isHydrated: true,
        }),

      setHydrated: (hydrated) => set({ isHydrated: hydrated }),

      logout: () => {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        localStorage.removeItem("username");
        localStorage.removeItem("user_phone");
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
          isAuthenticated: false,
          isHydrated: true,
        });
      },
    }),
    {
      name: "origin-hotel-auth-store",
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
