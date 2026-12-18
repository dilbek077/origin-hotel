import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { bookingsService } from "@/services/api";
import { extractApiErrorMessage } from "@/lib/axios";
import type { AxiosError } from "axios";
import type { BookingCreateRequest, PatchedBookingRequest } from "@/types/api";
import { queryKeys } from "./queryKeys";

export function useBookings() {
  return useQuery({
    queryKey: queryKeys.bookings.all,
    queryFn: () => bookingsService.list(),
  });
}

export function useBooking(id: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.bookings.detail(id),
    queryFn: () => bookingsService.retrieve(id),
    enabled: enabled && id > 0,
  });
}

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: BookingCreateRequest) => {
      console.log("[useCreateBooking] Sending payload:", JSON.stringify(payload, null, 2));
      return bookingsService.create(payload);
    },
    onSuccess: (booking) => {
      qc.invalidateQueries({ queryKey: queryKeys.bookings.all });
      qc.invalidateQueries({ queryKey: queryKeys.rooms.all });
      toast.success(`Bron yaratildi (#${booking.booking_reference})`);
    },
    onError: (error: AxiosError) => {
      console.error("[useCreateBooking] Error:", error);
      console.error("[useCreateBooking] Error response:", error.response?.data);
      console.error("[useCreateBooking] Error status:", error.response?.status);
      toast.error(extractApiErrorMessage(error, "Bron yaratib bo'lmadi."));
    },
  });
}

export function useUpdateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: PatchedBookingRequest }) => {
      console.log("[useUpdateBooking] Sending payload:", JSON.stringify({ id, data }, null, 2));
      return bookingsService.partialUpdate(id, data);
    },
    onSuccess: (booking) => {
      qc.invalidateQueries({ queryKey: queryKeys.bookings.all });
      qc.invalidateQueries({ queryKey: queryKeys.rooms.all });
      toast.success(`Bron yangilandi (#${booking.booking_reference})`);
    },
    onError: (error: AxiosError) => {
      console.error("[useUpdateBooking] Error:", error);
      console.error("[useUpdateBooking] Error response:", error.response?.data);
      console.error("[useUpdateBooking] Error status:", error.response?.status);
      toast.error(extractApiErrorMessage(error, "Bronni yangilab bo'lmadi."));
    },
  });
}

export function useDeleteBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => bookingsService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.bookings.all });
      qc.invalidateQueries({ queryKey: queryKeys.rooms.all });
      toast.success("Bron o'chirildi");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Bronni o'chirib bo'lmadi."));
    },
  });
}

export function useCheckInBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data?: PatchedBookingRequest }) =>
      bookingsService.checkIn(id, data),
    onSuccess: (booking) => {
      qc.invalidateQueries({ queryKey: queryKeys.bookings.all });
      qc.invalidateQueries({ queryKey: queryKeys.stays.all });
      qc.invalidateQueries({ queryKey: queryKeys.rooms.all });
      toast.success(`Check-in muvaffaqiyatli bajarildi (#${booking.booking_reference})`);
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Check-in bajarishda xatolik yuz berdi."));
    },
  });
}
