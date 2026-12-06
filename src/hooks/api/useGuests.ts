import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { guestsService } from "@/services/api";
import { extractApiErrorMessage } from "@/lib/axios";
import type {
  GuestCreateRequest,
  GuestsQueryParams,
  PatchedGuestRequest,
} from "@/types/api";
import { queryKeys } from "./queryKeys";

export function useGuests(params?: GuestsQueryParams) {
  return useQuery({
    queryKey: queryKeys.guests.list(params),
    queryFn: () => guestsService.list(params),
  });
}

export function useGuest(id: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.guests.detail(id),
    queryFn: () => guestsService.retrieve(id),
    enabled: enabled && id > 0,
  });
}

export function useCreateGuest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: GuestCreateRequest) => guestsService.create(payload),
    onSuccess: (guest) => {
      qc.invalidateQueries({ queryKey: queryKeys.guests.all });
      toast.success(`${guest.full_name} mehmonlar ro'yxatiga qo'shildi`);
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Mehmonni qo'shib bo'lmadi."));
    },
  });
}

export function useUpdateGuest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: PatchedGuestRequest }) =>
      guestsService.partialUpdate(id, data),
    onSuccess: (guest) => {
      qc.invalidateQueries({ queryKey: queryKeys.guests.all });
      toast.success(`${guest.full_name} ma'lumotlari yangilandi`);
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Mehmon ma'lumotlarini yangilab bo'lmadi."));
    },
  });
}

export function useDeleteGuest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => guestsService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.guests.all });
      toast.success("Mehmon o'chirildi");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Mehmonni o'chirib bo'lmadi."));
    },
  });
}
