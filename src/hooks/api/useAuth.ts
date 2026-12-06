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

async function authenticateAndLoadProfile(
  username: string,
  password: string,
  setSession: ReturnType<typeof useAuthStore.getState>["setSession"],
) {
  const tokens = await authService.login({ username, password });
  const authHeader = encodeBasicAuth(username, password);
  const user = await authService.getProfile({
    headers: { Authorization: authHeader },
  });
  setSession({
    access: tokens.access,
    refresh: tokens.refresh,
    authHeader,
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
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Login yoki parol noto'g'ri."));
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
  const logout = useAuthStore((s) => s.logout);

  return useMutation({
    mutationFn: async () => {
      try {
        await authService.logout(refreshToken);
      } catch {
        // Server logout xato bersa ham lokal sessiyani tozalash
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
