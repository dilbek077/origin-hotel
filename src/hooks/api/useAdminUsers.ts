import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminUsersService } from "@/services/api";
import { extractApiErrorMessage } from "@/lib/axios";
import type { AdminUserCreateRequest, PatchedAdminUserUpdateRequest } from "@/types/api";
import { queryKeys } from "./queryKeys";

export function useAdminUsers(enabled = true) {
  return useQuery({
    queryKey: queryKeys.adminUsers.all,
    queryFn: () => adminUsersService.list(),
    enabled,
  });
}

export function useAdminUser(id: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.adminUsers.detail(id),
    queryFn: () => adminUsersService.retrieve(id),
    enabled: enabled && id > 0,
  });
}

export function useCreateAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdminUserCreateRequest) => adminUsersService.create(payload),
    onSuccess: (user) => {
      qc.invalidateQueries({ queryKey: queryKeys.adminUsers.all });
      toast.success(`Foydalanuvchi yaratildi (${user.username})`);
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Foydalanuvchini yaratib bo'lmadi."));
    },
  });
}

export function useUpdateAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: PatchedAdminUserUpdateRequest }) =>
      adminUsersService.partialUpdate(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.adminUsers.all });
      toast.success("Foydalanuvchi ma'lumotlari yangilandi");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Foydalanuvchini yangilab bo'lmadi."));
    },
  });
}

export function useDeleteAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => adminUsersService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.adminUsers.all });
      toast.success("Foydalanuvchi o'chirildi");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Foydalanuvchini o'chirib bo'lmadi."));
    },
  });
}
