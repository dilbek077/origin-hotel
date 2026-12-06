import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authService } from "@/services/api";
import { extractApiErrorMessage } from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";
import type {
  PatchedUserRequest,
  TokenObtainPairRequest,
  UserRegistrationRequest,
} from "@/types/api";
import { queryKeys } from "./queryKeys";

export function useProfile(enabled = true) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const setUser = useAuthStore((s) => s.setUser);

  return useQuery({
    queryKey: queryKeys.auth.profile,
    queryFn: async () => {
      const user = await authService.getProfile();
      setUser(user);
      return user;
    },
    enabled: enabled && Boolean(accessToken),
  });
}

export function useLogin() {
  const qc = useQueryClient();
  const setTokens = useAuthStore((s) => s.setTokens);
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: async (payload: TokenObtainPairRequest) => {
      const tokens = await authService.login(payload);
      setTokens(tokens.access, tokens.refresh);
      const user = await authService.getProfile();
      setSession({
        access: tokens.access,
        refresh: tokens.refresh,
        user,
      });
      return { tokens, user };
    },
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
  const setTokens = useAuthStore((s) => s.setTokens);
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: async (payload: UserRegistrationRequest) => {
      const registered = await authService.register(payload);
      // Ro'yxatdan o'tgandan so'ng darhol JWT token olish
      const tokens = await authService.login({
        username: registered.username || payload.username,
        password: payload.password,
      });
      setTokens(tokens.access, tokens.refresh);
      const user = await authService.getProfile();
      setSession({
        access: tokens.access,
        refresh: tokens.refresh,
        user,
      });
      return { registered, user };
    },
    onSuccess: ({ user }) => {
      qc.setQueryData(queryKeys.auth.profile, user);
      toast.success("Ro'yxatdan o'tish muvaffaqiyatli yakunlandi!");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Ro'yxatdan o'tishda xatolik yuz berdi."));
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
