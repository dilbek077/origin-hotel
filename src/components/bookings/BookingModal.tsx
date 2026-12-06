"use client";

import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Modal from "@/components/common/Modal";
import type {
  ApiBooking,
  ApiGuest,
  ApiRoom,
  BookingCreateRequest,
  BookingStatusEnum,
  PaymentStatusEnum,
} from "@/types/api";
import {
  BOOKING_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  ROOM_TYPE_LABELS,
  calculateNights,
  toNumeric,
} from "@/lib/mappers";
import { useTranslation } from "@/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, CheckCircle, XCircle, Minus } from "lucide-react";
import { useTheme } from "@/theme";

const BOOKING_STATUSES: BookingStatusEnum[] = [
  "pending",
  "confirmed",
  "checked_in",
  "completed",
  "cancelled",
];

const PAYMENT_STATUSES: PaymentStatusEnum[] = ["unpaid", "paid", "refunded"];

const createBookingSchema = (t: (key: string) => string) =>
  z
    .object({
      guest: z.number().min(1, t("bookings.validation.guest")),
      room: z.number().min(1, t("bookings.validation.room")),
      check_in_date: z.string().min(1, t("bookings.validation.checkIn")),
      check_out_date: z.string().min(1, t("bookings.validation.checkOut")),
      number_of_guests: z.number().int().min(1).max(20),
      status: z.enum(["pending", "confirmed", "checked_in", "completed", "cancelled"]),
      payment_status: z.enum(["unpaid", "paid", "refunded"]),
    })
    .refine((data) => new Date(data.check_out_date) > new Date(data.check_in_date), {
      message: t("bookings.validation.dateOrder"),
      path: ["check_out_date"],
    });

type BookingFormData = z.infer<ReturnType<typeof createBookingSchema>>;

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (bookingData: BookingCreateRequest, editId?: number) => Promise<void>;
  initialData?: ApiBooking | null;
  rooms: ApiRoom[];
  guests: ApiGuest[];
  bookings: ApiBooking[];
}

export default function BookingModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  rooms,
  guests,
  bookings,
}: BookingModalProps) {
  const { t, locale } = useTranslation();
  const { isDark } = useTheme();
  const bookingSchema = useMemo(() => createBookingSchema(t), [t]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormData>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      guest: guests[0]?.id || 0,
      room: rooms[0]?.id || 0,
      check_in_date: "",
      check_out_date: "",
      number_of_guests: 1,
      status: "pending",
      payment_status: "unpaid",
    },
  });

  const guestId = watch("guest");
  const roomId = watch("room");
  const checkIn = watch("check_in_date");
  const checkOut = watch("check_out_date");

  const selectedRoom = rooms.find((r) => r.id === roomId);
  const selectedGuest = guests.find((g) => g.id === guestId);

  const calculatedNights = calculateNights(checkIn, checkOut);
  const autoPrice = toNumeric(selectedRoom?.price) * calculatedNights;

  const conflictingBookings = useMemo(() => {
    if (!roomId || !checkIn || !checkOut) return [];
    return bookings.filter((b) => {
      if (initialData?.id && b.id === initialData.id) return false;
      if (b.room !== roomId) return false;
      if (b.status === "cancelled" || b.status === "completed") return false;
      return !(
        new Date(b.check_out_date) <= new Date(checkIn) ||
        new Date(b.check_in_date) >= new Date(checkOut)
      );
    });
  }, [bookings, roomId, checkIn, checkOut, initialData?.id]);

  const isRoomAvailable = conflictingBookings.length === 0;

  const calendarDays = useMemo(() => {
    if (!checkIn || !checkOut) return [];
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return [];
    const days: Date[] = [];
    const current = new Date(start);
    while (current <= end && days.length < 31) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    return days;
  }, [checkIn, checkOut]);

  const getDayStatus = (day: Date) => {
    const dayStr = day.toISOString().split("T")[0];
    if (dayStr === checkIn) return "checkin";
    if (dayStr === checkOut) return "checkout";
    if (dayStr > checkIn && dayStr < checkOut) return "stay";
    return "free";
  };

  useEffect(() => {
    if (!isOpen) return;

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextThreeDays = new Date();
    nextThreeDays.setDate(nextThreeDays.getDate() + 3);
    const defaultCheckIn = tomorrow.toISOString().split("T")[0];
    const defaultCheckOut = nextThreeDays.toISOString().split("T")[0];

    if (initialData) {
      reset({
        guest: initialData.guest,
        room: initialData.room,
        check_in_date: initialData.check_in_date,
        check_out_date: initialData.check_out_date,
        number_of_guests: initialData.number_of_guests ?? 1,
        status: initialData.status ?? "pending",
        payment_status: initialData.payment_status ?? "unpaid",
      });
    } else {
      reset({
        guest: guests[0]?.id || 0,
        room: rooms[0]?.id || 0,
        check_in_date: defaultCheckIn,
        check_out_date: defaultCheckOut,
        number_of_guests: 1,
        status: "pending",
        payment_status: "unpaid",
      });
    }
  }, [initialData, isOpen, guests, rooms, reset]);

  const onSubmit = async (data: BookingFormData) => {
    await onSave(
      {
        guest: data.guest,
        room: data.room,
        check_in_date: data.check_in_date,
        check_out_date: data.check_out_date,
        number_of_guests: data.number_of_guests,
        status: data.status,
        payment_status: data.payment_status,
      },
      initialData?.id,
    );
    onClose();
  };

  const labelClass = `block text-xs font-semibold mb-1 ${isDark ? "text-slate-300" : "text-gray-700"}`;
  const inputClass = (hasError: boolean) =>
    `w-full px-3.5 py-2 text-sm border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-colors ${
      hasError
        ? isDark
          ? "border-red-500 bg-red-500/5 focus:border-red-500"
          : "border-red-500 bg-red-50 focus:border-red-500"
        : isDark
          ? "border-slate-700 bg-[#0b1015] text-white focus:border-slate-500"
          : "border-gray-200 bg-white text-gray-900 focus:border-gray-400"
    }`;
  const errorClass = `mt-1.5 text-[11px] ${isDark ? "text-red-400" : "text-red-600"}`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? t("bookings.modalTitleEdit") : t("bookings.modalTitleAdd")}
      maxWidth="max-w-xl"
      bodyClassName="p-4 sm:p-6"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {errors.check_out_date && (
          <div className={`rounded-xl border px-3 py-2 text-xs font-medium ${isDark ? "border-red-500/30 bg-red-500/10 text-red-300" : "border-red-300 bg-red-50 text-red-700"}`}>
            {errors.check_out_date.message}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>{t("bookings.selectGuest")} *</label>
            <select {...register("guest", { valueAsNumber: true })} className={inputClass(!!errors.guest)}>
              {guests.map((g) => (
                <option key={g.id} value={g.id} className={isDark ? "bg-[#0b1015] text-white" : "bg-white text-slate-900"}>
                  {g.full_name}
                </option>
              ))}
            </select>
            {errors.guest && <p className={errorClass}>{errors.guest.message}</p>}
          </div>

          <div>
            <label className={labelClass}>{t("bookings.phoneNumber")}</label>
            <input
              type="text"
              value={selectedGuest?.phone || "-"}
              readOnly
              tabIndex={-1}
              className={`${inputClass(false)} ${isDark ? "cursor-default text-slate-300" : "cursor-default text-gray-600"}`}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>{t("bookings.selectRoom")} *</label>
          <select {...register("room", { valueAsNumber: true })} className={inputClass(!!errors.room)}>
            {rooms.map((r) => (
              <option key={r.id} value={r.id} className={isDark ? "bg-[#0b1015] text-white" : "bg-white text-slate-900"}>
                #{r.room_number} - {ROOM_TYPE_LABELS[r.room_type]} ({r.capacity}) -{" "}
                {toNumeric(r.price).toLocaleString(locale)} {t("common.currency")}
              </option>
            ))}
          </select>
          {errors.room && <p className={errorClass}>{errors.room.message}</p>}
        </div>

        {roomId > 0 && checkIn && checkOut && (
          <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3">
            <div className="flex items-center justify-between">
              <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Calendar className="h-4 w-4" />
                {t("bookings.availabilityCalendar")}
              </h4>
              <Badge variant={isRoomAvailable ? "secondary" : "destructive"} className="text-[10px]">
                {isRoomAvailable ? t("bookings.roomAvailable") : t("bookings.roomNotAvailable")}
              </Badge>
            </div>

            {!isRoomAvailable && conflictingBookings.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-destructive/80">
                <XCircle className="h-3 w-3" />
                {t("bookings.conflictWith")}{" "}
                {conflictingBookings
                  .map((b) => `${b.guest_username} (${b.check_in_date}–${b.check_out_date})`)
                  .join(", ")}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5" role="list" aria-label={t("bookings.calendarDays")}>
              {calendarDays.map((day, idx) => {
                const status = getDayStatus(day);
                const dayStyles = {
                  checkin: "bg-emerald-500 text-white border-emerald-500",
                  checkout: "bg-amber-500 text-white border-amber-500",
                  stay: "bg-sky-500/80 text-white border-sky-500",
                  free: isDark ? "bg-slate-800 text-slate-300 border-slate-700" : "bg-white text-slate-700 border-slate-200",
                };
                return (
                  <div
                    key={idx}
                    className={`flex min-w-[48px] flex-col items-center gap-1 rounded-lg border px-3 py-2 ${dayStyles[status]}`}
                    role="listitem"
                  >
                    <span className="text-[10px] font-medium">
                      {day.toLocaleDateString(locale, { weekday: "short" })}
                    </span>
                    <span className="text-sm font-semibold">{day.getDate()}</span>
                    <span className="text-[10px] opacity-80">
                      {status === "checkin" && <CheckCircle className="h-3 w-3" />}
                      {status === "checkout" && <XCircle className="h-3 w-3" />}
                      {status === "stay" && <Minus className="h-3 w-3" />}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>{t("bookings.checkIn")} *</label>
            <input {...register("check_in_date")} type="date" className={inputClass(!!errors.check_in_date)} />
            {errors.check_in_date && <p className={errorClass}>{errors.check_in_date.message}</p>}
          </div>

          <div>
            <label className={labelClass}>{t("bookings.checkOut")} *</label>
            <input {...register("check_out_date")} type="date" className={inputClass(!!errors.check_out_date)} />
            {errors.check_out_date && <p className={errorClass}>{errors.check_out_date.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className={labelClass}>{t("common.guests")}</label>
            <input
              {...register("number_of_guests", { valueAsNumber: true })}
              type="number"
              min={1}
              max={20}
              className={inputClass(!!errors.number_of_guests)}
            />
          </div>

          <div>
            <label className={labelClass}>{t("common.status")}</label>
            <select {...register("status")} className={inputClass(!!errors.status)}>
              {BOOKING_STATUSES.map((s) => (
                <option key={s} value={s} className={isDark ? "bg-[#0b1015] text-white" : "bg-white text-slate-900"}>
                  {BOOKING_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>To'lov holati</label>
            <select {...register("payment_status")} className={inputClass(!!errors.payment_status)}>
              {PAYMENT_STATUSES.map((p) => (
                <option key={p} value={p} className={isDark ? "bg-[#0b1015] text-white" : "bg-white text-slate-900"}>
                  {PAYMENT_STATUS_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={`rounded-xl border px-3.5 py-2.5 text-xs ${isDark ? "border-slate-800 bg-[#0b1015] text-slate-300" : "border-gray-200 bg-gray-50 text-gray-700"}`}>
          {t("bookings.totalSum")} ({calculatedNights} {t("bookings.nights")}):{" "}
          <span className="font-bold">
            {autoPrice.toLocaleString(locale)} {t("common.currency")}
          </span>
        </div>

        <div className={`sticky bottom-0 z-10 -mx-4 -mb-4 mt-4 flex items-center justify-end gap-3 border-t px-4 py-3 backdrop-blur sm:-mx-6 sm:-mb-6 sm:px-6 ${isDark ? "border-slate-800 bg-[#11181d]/95" : "border-gray-100 bg-white/95"}`}>
          <button
            type="button"
            onClick={onClose}
            className={
              isDark
                ? "cursor-pointer rounded-xl px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
                : "cursor-pointer rounded-xl px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100"
            }
            disabled={isSubmitting}
          >
            {t("common.cancel")}
          </button>
          <Button type="submit" disabled={isSubmitting || !isRoomAvailable}>
            {isSubmitting ? "Saqlanmoqda..." : initialData ? t("common.save") : t("landing.rooms.book")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
