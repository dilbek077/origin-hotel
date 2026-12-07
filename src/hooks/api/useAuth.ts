import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authService } from "@/services/api";
import { extractApiErrorMessage } from "@/lib/axios";
import { encodeBasicAuth, useAuthStore } from "@/store/authStore";
import type {
  PatchedUserRequest,
  TokenObtainPairRequest,
  UserRegistrationRequest,
} from "@/types/api";
import { queryKeys } from "./queryKeys";

function extractBackend3Token(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  for (const key of ["token", "key", "auth_token"]) {
    const val = record[key];
    if (typeof val === "string" && val.trim()) return val.trim();
  }
  return null;
}

async function authenticateAndLoadProfile(
  username: string,
  password: string,
  setSession: ReturnType<typeof useAuthStore.getState>["setSession"],
) {
  const tokens = await authService.login({ username, password });
  const authHeader = encodeBasicAuth(username, password);
  let user: any = null;
  try {
    user = await authService.getProfile({ headers: { Authorization: authHeader } });
  } catch {
    // Profile fetch ixtiyoriy; tokenlar bilan sessiyani ochamiz, keyin profilni alohida yuklaymiz
    user = { username, role: "GUEST", role_display: "Mehmon" };
  }

  let backend3Token: string | null = null;
  if (user.role !== "GUEST") {
    try {
      const b3Response = await authService.backend3Login({ username, password });
      backend3Token = extractBackend3Token(b3Response);
    } catch {
      // Backend3 token ixtiyoriy; xato bersa asosiy sessiyani bloklamaydi
    }
  }

  setSession({
    access: tokens.access,
    refresh: tokens.refresh,
    authHeader,
    backend3Token,
    user,
  });
  return { tokens, user };
}

export function useProfile(enabled = true) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const authHeader = useAuthStore((s) => s.authHeader);
  const setUser = useAuthStore((s) => s.setUser);

  return useQuery({
    queryKey: queryKeys.auth.profile,
    queryFn: async () => {
      const user = await authService.getProfile();
      setUser(user);
      return user;
    },
    enabled: enabled && Boolean(accessToken || authHeader),
  });
}

export function useLogin() {
  const qc = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: (payload: TokenObtainPairRequest) =>
      authenticateAndLoadProfile(payload.username, payload.password, setSession),
    onSuccess: ({ user }) => {
      qc.setQueryData(queryKeys.auth.profile, user);
    },
    onError: () => {
      // Inline error is handled in LoginPage; avoid duplicate toast
    },
  });
}

export function useRegister() {
  const qc = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: async (payload: UserRegistrationRequest) => {
      const registered = await authService.register(payload);
      const { user } = await authenticateAndLoadProfile(
        registered.username || payload.username,
        payload.password,
        setSession,
      );
      return { registered, user };
    },
    onSuccess: ({ user }) => {
      qc.setQueryData(queryKeys.auth.profile, user);
      toast.success("Ro'yxatdan o'tish muvaffaqiyatli yakunlandi!");
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const backend3Token = useAuthStore((s) => s.backend3Token);
  const logout = useAuthStore((s) => s.logout);

  return useMutation({
    mutationFn: async () => {
      try {
        await authService.logout(refreshToken);
      } catch {
        // Server logout xato bersa ham lokal sessiyani tozalash
      }
      if (backend3Token) {
        try {
          await authService.backend3Logout();
        } catch {
          // Backend3 logout xatosi asosiy chiqishni to'xtatmaydi
        }
      }
    },
    onSettled: () => {
      logout();
      qc.clear();
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);

  return useMutation({
    mutationFn: (payload: PatchedUserRequest) => authService.patchProfile(payload),
    onSuccess: (updated) => {
      setUser(updated);
      qc.setQueryData(queryKeys.auth.profile, updated);
      toast.success("Profil ma'lumotlari yangilandi");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Profilni yangilab bo'lmadi."));
    },
  });
}

export function useBackend3AdminOnly(enabled = false) {
  return useQuery({
    queryKey: queryKeys.auth.adminOnly,
    queryFn: () => authService.backend3AdminOnly(),
    enabled,
  });
}
