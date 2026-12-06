import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { staysService } from "@/services/api";
import { extractApiErrorMessage } from "@/lib/axios";
import type { PatchedStayRequest, StayCreateRequest } from "@/types/api";
import { queryKeys } from "./queryKeys";

export function useStays() {
  return useQuery({
    queryKey: queryKeys.stays.all,
    queryFn: () => staysService.list(),
  });
}

export function useStay(id: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.stays.detail(id),
    queryFn: () => staysService.retrieve(id),
    enabled: enabled && id > 0,
  });
}

export function useCreateStay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: StayCreateRequest) => staysService.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.stays.all });
      qc.invalidateQueries({ queryKey: queryKeys.bookings.all });
      qc.invalidateQueries({ queryKey: queryKeys.rooms.all });
      toast.success("Yashash (Stay) yaratildi");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Stay yaratishda xatolik yuz berdi."));
    },
  });
}

export function useUpdateStay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: PatchedStayRequest }) =>
      staysService.partialUpdate(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.stays.all });
      toast.success("Stay ma'lumotlari yangilandi");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Stay yangilab bo'lmadi."));
    },
  });
}

export function useDeleteStay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => staysService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.stays.all });
      toast.success("Stay o'chirildi");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Stay o'chirib bo'lmadi."));
    },
  });
}

export function useCheckOutStay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data?: PatchedStayRequest }) =>
      staysService.checkOut(id, data),
    onSuccess: (stay) => {
      qc.invalidateQueries({ queryKey: queryKeys.stays.all });
      qc.invalidateQueries({ queryKey: queryKeys.bookings.all });
      qc.invalidateQueries({ queryKey: queryKeys.rooms.all });
      qc.invalidateQueries({ queryKey: queryKeys.finance.transactions });
      qc.invalidateQueries({ queryKey: queryKeys.finance.summary });
      toast.success(`Check-out bajarildi (${stay.guest_name} — #${stay.room_number})`);
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Check-out bajarishda xatolik yuz berdi."));
    },
  });
}
