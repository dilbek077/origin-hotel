"use client";

import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Modal from "@/components/common/Modal";
import type { Booking, BookingStatus } from "@/types/booking";
import type { Room } from "@/types/room";
import type { Guest } from "@/types/guest";
import { useTranslation } from "@/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/useToast";
import { Calendar, CheckCircle, XCircle, Minus } from "lucide-react";
import { StorageService } from "@/services/storage";
import { useTheme } from "@/theme";

const BOOKING_STATUSES: BookingStatus[] = [
  "Kutilmoqda",
  "Tasdiqlangan",
  "Yashamoqda",
  "Tugatilgan",
  "Bekor",
];

const createBookingSchema = (t: (key: string) => string) => z.object({
  guestId: z.number().min(1, t("bookings.validation.guest")),
  roomId: z.number().min(1, t("bookings.validation.room")),
  checkIn: z.string().min(1, t("bookings.validation.checkIn")),
  checkOut: z.string().min(1, t("bookings.validation.checkOut")),
  status: z.enum(BOOKING_STATUSES),
  price: z.number().min(0, t("bookings.validation.price")),
  notes: z.string().optional(),
}).refine((data) => new Date(data.checkOut) > new Date(data.checkIn), {
  message: t("bookings.validation.dateOrder"),
  path: ["checkOut"],
});

type BookingFormData = z.infer<ReturnType<typeof createBookingSchema>>;

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (bookingData: Omit<Booking, "id"> | Booking) => { success: boolean; error?: string };
  initialData?: Booking | null;
  rooms: Room[];
  guests: Guest[];
}

export default function BookingModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  rooms,
  guests,
}: BookingModalProps) {
  const { t, locale, translateStatus, translateRoomType } = useTranslation();
  const { isDark } = useTheme();
  const bookingSchema = useMemo(() => createBookingSchema(t), [t]);
  const { success: toastSuccess, error: toastError } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormData>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      guestId: guests[0]?.id || 0,
      roomId: rooms[0]?.id || 0,
      checkIn: "",
      checkOut: "",
      status: "Kutilmoqda",
      price: 0,
      notes: "",
    },
  });

  const guestId = watch("guestId");
  const roomId = watch("roomId");
  const checkIn = watch("checkIn");
  const checkOut = watch("checkOut");

  const selectedRoom = rooms.find((r) => r.id === roomId);
  const selectedGuest = guests.find((g) => g.id === guestId);

  const calculateNights = (inDate: string, outDate: string) => {
    if (!inDate || !outDate) return 1;
    const inTime = new Date(inDate).getTime();
    const outTime = new Date(outDate).getTime();
    const diffTime = outTime - inTime;
    return Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  };

  const calculatedNights = calculateNights(checkIn, checkOut);
  const autoPrice = (selectedRoom?.pricePerNight || 350000) * calculatedNights;

  // Room availability check
  const getConflictingBookings = (roomId: number, checkIn: string, checkOut: string, excludeBookingId?: number) => {
    const allBookings = StorageService.getBookings();
    return allBookings.filter((b) => {
      if (excludeBookingId && b.id === excludeBookingId) return false;
      if (b.roomId !== roomId) return false;
      if (b.status === "Bekor" || b.status === "Tugatilgan") return false;
      // Check date overlap
      return !(new Date(b.checkOut) <= new Date(checkIn) || new Date(b.checkIn) >= new Date(checkOut));
    });
  };

  const conflictingBookings = useMemo(() => {
    if (!roomId || !checkIn || !checkOut) return [];
    return getConflictingBookings(roomId, checkIn, checkOut, initialData?.id);
  }, [roomId, checkIn, checkOut, initialData?.id]);

  const isRoomAvailable = conflictingBookings.length === 0;

  // Generate calendar days for the selected period
  const calendarDays = useMemo(() => {
    if (!checkIn || !checkOut) return [];
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const days: Date[] = [];
    const current = new Date(start);
    while (current <= end) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    return days;
  }, [checkIn, checkOut]);

  // Get booking status for a specific day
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
    const defaultRoom =
      rooms.find((room) => StorageService.checkRoomAvailability(room.id, defaultCheckIn, defaultCheckOut)) ||
      rooms[0];

    if (initialData) {
      reset({
        guestId: initialData.guestId,
        roomId: initialData.roomId,
        checkIn: initialData.checkIn,
        checkOut: initialData.checkOut,
        status: initialData.status,
        price: initialData.price,
        notes: initialData.notes || "",
      });
    } else {
      reset({
        guestId: guests[0]?.id || 0,
        roomId: defaultRoom?.id || 0,
        checkIn: defaultCheckIn,
        checkOut: defaultCheckOut,
        status: "Kutilmoqda",
        price: (defaultRoom?.pricePerNight || 350000) * calculateNights(defaultCheckIn, defaultCheckOut),
        notes: "",
      });
    }
  }, [initialData, isOpen, guests, rooms, reset]);

  useEffect(() => {
    if (!isOpen || initialData || !roomId || !checkIn || !checkOut) return;
    setValue("price", autoPrice);
  }, [autoPrice, checkIn, checkOut, initialData, isOpen, roomId, setValue]);

  const onSubmit = (data: BookingFormData) => {
    const currentGuest = guests.find((g) => g.id === data.guestId);
    const currentRoom = rooms.find((r) => r.id === data.roomId);

    if (!currentGuest || !currentRoom) {
      toastError(t("common.error"), t("bookings.guestNotFound"));
      return;
    }

    const payload = initialData
      ? {
          ...initialData,
          guestId: data.guestId,
          guest: currentGuest.fullName,
          roomId: data.roomId,
          room: `${currentRoom.number} — ${currentRoom.type}`,
          checkIn: data.checkIn,
          checkOut: data.checkOut,
          nights: calculateNights(data.checkIn, data.checkOut),
          price: data.price,
          status: data.status,
          notes: data.notes || "",
        }
      : {
          guestId: data.guestId,
          guest: currentGuest.fullName,
          roomId: data.roomId,
          room: `${currentRoom.number} — ${currentRoom.type}`,
          checkIn: data.checkIn,
          checkOut: data.checkOut,
          nights: calculateNights(data.checkIn, data.checkOut),
          price: data.price,
          status: data.status,
          notes: data.notes || "",
        };

    const res = onSave(payload);
    if (!res.success) {
      toastError(t("common.error"), res.error || t("common.error"));
    } else {
      toastSuccess(t("common.success"), initialData ? t("bookings.updated") : t("bookings.created"));
      onClose();
    }
  };

  const labelClass = `block text-xs font-semibold mb-1 ${isDark ? "text-slate-300" : "text-gray-700"}`;
  const inputClass = (hasError: boolean) => `w-full px-3.5 py-2 text-sm border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-colors ${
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
      title={initialData ? t('bookings.modalTitleEdit') : t('bookings.modalTitleAdd')}
      maxWidth="max-w-xl"
      bodyClassName="p-4 sm:p-6"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {errors.checkOut && (
          <div className={`rounded-xl border px-3 py-2 text-xs font-medium ${isDark ? "border-red-500/30 bg-red-500/10 text-red-300" : "border-red-300 bg-red-50 text-red-700"}`}>
            {errors.checkOut.message}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>
              {t('bookings.selectGuest')} *
            </label>
            <select
              {...register("guestId", { valueAsNumber: true })}
              className={inputClass(!!errors.guestId)}
            >
              {guests.map((g) => (
                <option key={g.id} value={g.id} className={isDark ? "bg-[#0b1015] text-white" : "bg-white text-slate-900"}>
                  {g.fullName}
                </option>
              ))}
            </select>
            {errors.guestId && <p className={errorClass}>{errors.guestId.message}</p>}
          </div>

          <div>
            <label className={labelClass}>
              {t("bookings.phoneNumber")}
            </label>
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
          <label className={labelClass}>
            {t('bookings.selectRoom')} *
          </label>
          <select
            {...register("roomId", { valueAsNumber: true })}
            className={inputClass(!!errors.roomId)}
          >
            {rooms.map((r) => (
              <option key={r.id} value={r.id} className={isDark ? "bg-[#0b1015] text-white" : "bg-white text-slate-900"}>
                #{r.number} - {translateRoomType(r.type)} ({r.capacity}) - {r.pricePerNight.toLocaleString(locale)} {t('common.currency')}
              </option>
            ))}
          </select>
          {errors.roomId && <p className={errorClass}>{errors.roomId.message}</p>}
        </div>

        {/* Room Availability Calendar */}
        {(roomId && checkIn && checkOut) && (
          <div className="space-y-3 p-3 rounded-xl bg-muted/30 border border-border">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {t('bookings.availabilityCalendar')}
              </h4>
              <Badge variant={isRoomAvailable ? "secondary" : "destructive"} className="text-[10px]">
                {isRoomAvailable ? t('bookings.roomAvailable') : t('bookings.roomNotAvailable')}
              </Badge>
            </div>
            
            {!isRoomAvailable && conflictingBookings.length > 0 && (
              <div className="text-xs text-destructive/80 flex items-center gap-1.5">
                <XCircle className="h-3 w-3" />
                {t('bookings.conflictWith')} {conflictingBookings.map(b => `${b.guest} (${b.checkIn}–${b.checkOut})`).join(", ")}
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
                const style = dayStyles[status];
                return (
                  <div
                    key={idx}
                    className={`flex flex-col items-center gap-1 rounded-lg border px-3 py-2 min-w-[48px] ${style}`}
                    role="listitem"
                    aria-label={day.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })}
                  >
                    <span className="text-[10px] font-medium">{day.toLocaleDateString(locale, { weekday: 'short' })}</span>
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

            <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1 rounded px-2 py-0.5 bg-emerald-500/10 text-emerald-400"><CheckCircle className="h-2.5 w-2.5" /> {t('bookings.checkIn')}</span>
              <span className="flex items-center gap-1 rounded px-2 py-0.5 bg-amber-500/10 text-amber-400"><XCircle className="h-2.5 w-2.5" /> {t('bookings.checkOut')}</span>
              <span className="flex items-center gap-1 rounded px-2 py-0.5 bg-sky-500/10 text-sky-400"><Minus className="h-2.5 w-2.5" /> {t('bookings.stayDays')}</span>
              <span className="flex items-center gap-1 rounded px-2 py-0.5 bg-muted text-muted-foreground">{t('bookings.freeDays')}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>
              {t('bookings.checkIn')} *
            </label>
            <input
              {...register("checkIn")}
              type="date"
              className={inputClass(!!errors.checkIn)}
            />
            {errors.checkIn && <p className={errorClass}>{errors.checkIn.message}</p>}
          </div>

          <div>
            <label className={labelClass}>
              {t('bookings.checkOut')} *
            </label>
            <input
              {...register("checkOut")}
              type="date"
              className={inputClass(!!errors.checkOut)}
            />
            {errors.checkOut && <p className={errorClass}>{errors.checkOut.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>
              {t('common.status')}
            </label>
            <select
              {...register("status")}
              className={inputClass(!!errors.status)}
            >
              {BOOKING_STATUSES.map((s) => (
                <option key={s} value={s} className={isDark ? "bg-[#0b1015] text-white" : "bg-white text-slate-900"}>
                  {translateStatus(s)}
                </option>
              ))}
            </select>
            {errors.status && <p className={errorClass}>{errors.status.message}</p>}
          </div>

          <div>
            <label className={labelClass}>
              {t('bookings.totalSum')} ({calculatedNights} {t('bookings.nights')}) *
            </label>
            <input
              {...register("price", { valueAsNumber: true })}
              type="number"
              min={0}
              className={inputClass(!!errors.price)}
            />
            {errors.price && <p className={errorClass}>{errors.price.message}</p>}
            <p className={isDark ? "mt-1 text-xs text-slate-400" : "mt-1 text-xs text-gray-500"}>
              Avtomatik: {autoPrice.toLocaleString()} {t('common.currency')}
            </p>
          </div>
        </div>

        <div>
          <label className={labelClass}>
            {t('common.notes')}
          </label>
          <input
            {...register("notes")}
            type="text"
            placeholder="..."
            className={inputClass(false)}
          />
        </div>

        <div className={`sticky bottom-0 z-10 -mx-4 -mb-4 mt-4 flex items-center justify-end gap-3 border-t px-4 py-3 backdrop-blur sm:-mx-6 sm:-mb-6 sm:px-6 ${isDark ? "border-slate-800 bg-[#11181d]/95" : "border-gray-100 bg-white/95"}`}>
          <button
            type="button"
            onClick={onClose}
            className={
              isDark
                ? "px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 rounded-xl transition cursor-pointer"
                : "px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl transition cursor-pointer"
            }
            disabled={isSubmitting}
          >
            {t('common.cancel')}
          </button>
          <Button type="submit" disabled={isSubmitting || !isRoomAvailable}>
            {isSubmitting ? "Saqlanmoqda..." : (initialData ? t('common.save') : t('landing.rooms.book'))}
          </Button>
        </div>
      </form>
    </Modal>
  );
}