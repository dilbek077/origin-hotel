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
import { toast } from "sonner";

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

  const roomId = watch("room");
  const checkIn = watch("check_in_date");
  const checkOut = watch("check_out_date");

  const selectedRoom = rooms.find((r) => r.id === roomId);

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
    if (!rooms.length) {
      toast.error("Xonalar ro'yxati bo'sh. Avval xona qo'shing.");
      return;
    }
    if (!guests.length) {
      toast.error("Mehmonlar ro'yxati bo'sh. Avval mehmon qo'shing.");
      return;
    }

    const selectedRoomExists = rooms.some((r) => r.id === data.room);
    const selectedGuestExists = guests.some((g) => g.id === data.guest);

    if (!selectedRoomExists) {
      toast.error(`Tanlangan xona (ID: ${data.room}) topilmadi. Ro'yxatni yangilang.`);
      return;
    }
    if (!selectedGuestExists) {
      toast.error(`Tanlangan mehmon (ID: ${data.guest}) topilmadi. Ro'yxatni yangilang.`);
      return;
    }

    const payload = {
      guest: data.guest,
      room: data.room,
      check_in_date: data.check_in_date,
      check_out_date: data.check_out_date,
      number_of_guests: data.number_of_guests,
      status: data.status,
      payment_status: data.payment_status,
    };

    console.log("[BookingModal] Submitting payload:", JSON.stringify(payload, null, 2));
    console.log("[BookingModal] Available rooms:", rooms.map(r => ({ id: r.id, number: r.room_number })));
    console.log("[BookingModal] Available guests:", guests.map(g => ({ id: g.id, name: g.full_name })));

    try {
      await onSave(payload, initialData?.id);
      onClose();
    } catch (error) {
      console.error("[BookingModal] Submit error:", error);
      throw error;
    }
  };

  const inputClass = (hasError: boolean) =>
    `w-full px-3.5 py-2.5 text-sm border rounded-xl focus:ring-2 focus:ring-[#c8a15a]/30 outline-none transition-colors ${
      hasError
        ? isDark
          ? "border-red-500 bg-red-500/5 focus:border-red-500"
          : "border-red-500 bg-red-50 focus:border-red-500"
        : isDark
          ? "border-slate-700 bg-[#0b1015] text-white focus:border-[#c8a15a]"
          : "border-gray-200 bg-white text-gray-900 focus:border-[#c8a15a]"
    }`;
  const errorClass = `mt-1 text-[11px] ${isDark ? "text-red-400" : "text-red-600"}`;
  const sectionTitle = (text: string) => (
    <p className={`mb-2.5 text-xs font-semibold ${isDark ? "text-slate-400" : "text-slate-500"}`}>
      {text}
    </p>
  );

  const bgColor = isDark ? "bg-[#0a0a0a] text-white border-slate-800" : "bg-white text-slate-900 border-slate-200";
  const cardColor = isDark ? "bg-[#0f0f0f]/50 border-slate-700" : "bg-muted/50 border-border";
  const cardHeaderText = isDark ? "text-white" : "text-slate-900";
  const cardSubText = isDark ? "text-slate-400" : "text-slate-500";
  const summaryBorder = isDark ? "border-slate-700" : "border-border";
  const summaryText = isDark ? "text-slate-400" : "text-slate-600";
  const summaryValue = isDark ? "text-slate-300" : "text-slate-900";
  const cancelBtn = isDark
    ? "text-slate-300 border border-slate-600 hover:bg-slate-800"
    : "text-slate-700 border border-slate-200 hover:bg-gray-100";
  const optionDark = isDark ? "bg-[#0b1015] text-white" : "bg-white text-slate-900";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? t("bookings.modalTitleEdit") : "Yangi bron qo'shish"}
      bodyClassName="p-0 sm:p-0"
    >
      <div className={`${bgColor} rounded-2xl border p-6 sm:p-8 max-w-[680px] max-h-[92vh] overflow-hidden`}>
        <div className="mb-6">
          <h2 className={`text-xl font-bold ${cardHeaderText}`}>
            {initialData ? t("bookings.modalTitleEdit") : "Yangi bron qo'shish"}
          </h2>
          {!initialData && (
            <p className={`mt-1 text-sm ${cardSubText}`}>
              Mehmon, xona va sanalarni tanlang.
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {errors.check_out_date && (
            <div className={`rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs text-red-400 animate-in fade-in duration-200`}>
              {errors.check_out_date.message}
            </div>
          )}

          {/* Guest & Phone */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 animate-in fade-in slide-in-from-bottom-2 duration-300" style={{ animationDelay: '50ms' }}>
            <div className="animate-in fade-in slide-in-from-left-2 duration-300" style={{ animationDelay: '100ms' }}>
              {sectionTitle("Mehmon *")}
              <select
                {...register("guest", { valueAsNumber: true })}
                className={inputClass(!!errors.guest)}
              >
                {guests.map((g) => (
                  <option key={g.id} value={g.id} className={optionDark}>
                    {g.full_name}
                  </option>
                ))}
              </select>
              {errors.guest && <p className={errorClass}>{errors.guest.message}</p>}
            </div>
            <div>
              {sectionTitle("Telefon raqami")}
              <div className="relative">
                <input
                  type="text"
                  value="+998 91 456 78 98"
                  readOnly
                  tabIndex={-1}
                  className="w-full bg-[#111315] border border-white/10 rounded-lg h-10 px-3 text-sm text-white focus:outline-none focus:ring-2 focus-ring-[#c8a15a]"
                />
              </div>
            </div>
          </div>

          {/* Room */}
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300" style={{ animationDelay: '150ms' }}>
            {sectionTitle("Xona *")}
            <select {...register("room", { valueAsNumber: true })} className={inputClass(!!errors.room)}>
              {rooms.map((r) => (
                <option key={r.id} value={r.id} className={optionDark}>
                  #{r.room_number} · {ROOM_TYPE_LABELS[r.room_type]} · {r.capacity} kishilik · {toNumeric(r.price).toLocaleString(locale)} so'm
                </option>
              ))}
            </select>
            {errors.room && <p className={errorClass}>{errors.room.message}</p>}
          </div>

          {/* Availability Calendar */}
          {roomId > 0 && checkIn && checkOut && (
            <div className={`space-y-3 rounded-xl border p-4 ${cardColor} animate-in fade-in slide-in-from-bottom-2 duration-300`} style={{ animationDelay: '200ms' }}>
              <div className="flex items-center justify-between mb-3">
                <h4 className={`flex items-center gap-2 text-sm font-semibold ${cardHeaderText}`}>
                  <Calendar className="h-4 w-4 text-[#c8a15a]" />
                  Mavjudlik taqvimi
                </h4>
                <Badge variant={isRoomAvailable ? "secondary" : "destructive"} className="text-[10px] px-2 py-1">
                  {isRoomAvailable ? "Xona mavjud" : "Xona mavjud emas"}
                </Badge>
              </div>

              {!isRoomAvailable && conflictingBookings.length > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-red-400/80">
                  <XCircle className="h-3 w-3" />
                  {t("bookings.conflictWith")} {conflictingBookings.map((b) => `${b.guest_username} (${b.check_in_date}–${b.check_out_date})`).join(", ")}
                </div>
              )}

              <div className="flex flex-wrap gap-2" role="list" aria-label="Mavkunlik kunlari">
                {calendarDays.map((day, idx) => {
                  const status = getDayStatus(day);
                  const dayStyles = isDark
                    ? `rounded-lg border px-3 py-2 text-center min-w-[56px] ${
                        status === "checkin"
                          ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                          : status === "checkout"
                          ? "bg-amber-500/20 border-amber-500 text-amber-400"
                          : status === "stay"
                          ? "bg-sky-500/20 border-sky-500 text-sky-400"
                          : "bg-transparent border-slate-700 text-slate-400"
                      }`
                    : `rounded-lg border px-3 py-2 text-center min-w-[56px] ${
                        status === "checkin"
                          ? "bg-emerald-100 border-emerald-500 text-emerald-700"
                          : status === "checkout"
                          ? "bg-amber-100 border-amber-500 text-amber-700"
                          : status === "stay"
                          ? "bg-sky-100 border-sky-500 text-sky-700"
                          : "bg-white border-slate-200 text-slate-600"
                      }`;
                  return (
                    <div key={idx} className={dayStyles} role="listitem">
                      <span className="text-[10px] font-semibold leading-none">{day.toLocaleDateString(locale, { weekday: "narrow" })}</span>
                      <span className="block text-sm font-bold mt-0.5">{day.getDate()}</span>
                      <span className="text-[9px] opacity-70 mt-0.5">
                        {status === "checkin" && <CheckCircle className="h-3 w-3 inline" />}
                        {status === "checkout" && <XCircle className="h-3 w-3 inline" />}
                        {status === "stay" && <Minus className="h-3 w-3 inline" />}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 mt-3 text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input type="checkbox" className="rounded border-slate-600 text-[#c8a15a] focus:ring-[#c8a15a]" />
                  <span className="text-[#c8a15a]">Tanlangan</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input type="checkbox" className="rounded border-slate-600 text-[#c8a15a] focus:ring-[#c8a15a]" />
                  <span className="text-[#c8a15a]">Bo'sh</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input type="checkbox" className="rounded border-slate-600 text-[#c8a15a] focus:ring-[#c8a15a]" />
                  <span className="text-[#c8a15a]">Band</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input type="checkbox" className="rounded border-slate-600 text-[#c8a15a] focus:ring-[#c8a15a]" />
                  <span className="text-[#c8a15a]">Band kun tanlangan</span>
                </label>
              </div>
            </div>
          )}

          {/* Dates */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 animate-in fade-in slide-in-from-bottom-2 duration-300" style={{ animationDelay: '250ms' }}>
            <div className="animate-in fade-in slide-in-from-left-2 duration-300" style={{ animationDelay: '300ms' }}>
              {sectionTitle("Kirish sanasi *")}
              <input {...register("check_in_date")} type="date" className={inputClass(!!errors.check_in_date)} />
              {errors.check_in_date && <p className={errorClass}>{errors.check_in_date.message}</p>}
            </div>
            <div className="animate-in fade-in slide-in-from-right-2 duration-300" style={{ animationDelay: '350ms' }}>
              {sectionTitle("Chiqish sanasi *")}
              <input {...register("check_out_date")} type="date" className={inputClass(!!errors.check_out_date)} />
              {errors.check_out_date && <p className={errorClass}>{errors.check_out_date.message}</p>}
            </div>
          </div>

          {/* Guests, Status, Payment */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 animate-in fade-in slide-in-from-bottom-2 duration-300" style={{ animationDelay: '300ms' }}>
            <div className="animate-in fade-in slide-in-from-left-2 duration-300" style={{ animationDelay: '350ms' }}>
              {sectionTitle("Mehmonlar soni")}
              <input
                {...register("number_of_guests", { valueAsNumber: true })}
                type="number"
                min={1}
                max={20}
                className={inputClass(!!errors.number_of_guests)}
              />
            </div>
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300" style={{ animationDelay: '400ms' }}>
              {sectionTitle("Holat")}
              <select {...register("status")} className={inputClass(!!errors.status)}>
                {BOOKING_STATUSES.map((s) => (
                  <option key={s} value={s} className={optionDark}>
                    {BOOKING_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div className="animate-in fade-in slide-in-from-right-2 duration-300" style={{ animationDelay: '450ms' }}>
              {sectionTitle("To'lov holati")}
              <select {...register("payment_status")} className={inputClass(!!errors.payment_status)}>
                {PAYMENT_STATUSES.map((p) => (
                  <option key={p} value={p} className={optionDark}>
                    {PAYMENT_STATUS_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Price summary */}
          <div className={`rounded-xl border p-4 ${summaryBorder} animate-in fade-in slide-in-from-bottom-2 duration-300`} style={{ animationDelay: '400ms' }}>
            <div className="flex justify-between items-end mb-2">
              <span className={`text-sm ${summaryText}`}>
                {toNumeric(selectedRoom?.price).toLocaleString(locale)} so'm × {calculatedNights} kecha
              </span>
              <span className={`text-sm font-semibold ${summaryValue}`}>
                {autoPrice.toLocaleString(locale)} so'm
              </span>
            </div>
            <div className={`flex justify-between items-center pt-3 border-t ${summaryBorder}`}>
              <span className={`text-xs font-medium ${summaryText} uppercase tracking-wider`}>Umumiy summa</span>
              <span className="text-xl font-bold text-[#c8a15a]">{autoPrice.toLocaleString(locale)} so'm</span>
            </div>
          </div>

          {/* Footer buttons */}
          <div className="mt-6 flex items-center justify-end gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300" style={{ animationDelay: '450ms' }}>
            <button
              type="button"
              onClick={onClose}
              className={`px-5 py-2.5 text-sm font-medium rounded-xl transition-colors ${cancelBtn} hover:scale-[1.02] active:scale-[0.98] transition-transform duration-150`}
              disabled={isSubmitting}
            >
              Bekor qiling
            </button>
            <Button
              type="submit"
              className="bg-white text-black hover:bg-gray-200 px-6 py-2.5 text-sm font-medium rounded-xl shadow-lg shadow-[#c8a15a]/30 hover:scale-[1.02] active:scale-[0.98] transition-transform duration-150"
              disabled={isSubmitting || !isRoomAvailable}
            >
              {isSubmitting ? "Saqlanmoqda..." : "Band qiling"}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
