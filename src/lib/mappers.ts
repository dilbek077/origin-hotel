import type {
  BookingStatusEnum,
  PaymentStatusEnum,
  RoomStatusEnum,
  RoomTypeEnum,
  StayStatusEnum,
  TransactionTypeEnum,
} from "@/types/api";

export const ROOM_TYPE_LABELS: Record<RoomTypeEnum, string> = {
  single: "Standart (Single)",
  double: "Double",
  lux: "Lux",
  family: "Family",
};

export const ROOM_STATUS_LABELS: Record<RoomStatusEnum, string> = {
  available: "Bo'sh",
  booked: "Band",
  cleaning: "Tozalashda",
  maintenance: "Ta'mirda",
};

export const BOOKING_STATUS_LABELS: Record<BookingStatusEnum, string> = {
  pending: "Kutilmoqda",
  confirmed: "Tasdiqlangan",
  checked_in: "Yashamoqda",
  completed: "Tugatilgan",
  cancelled: "Bekor",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatusEnum, string> = {
  unpaid: "To'lanmagan",
  paid: "To'langan",
  refunded: "Qaytarilgan",
};

export const STAY_STATUS_LABELS: Record<StayStatusEnum, string> = {
  active: "Faol",
  completed: "Yakunlangan",
};

export const TRANSACTION_TYPE_LABELS: Record<TransactionTypeEnum, string> = {
  income: "Kirim",
  expense: "Chiqim",
};

export function toNumeric(value: string | number | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(checkIn).getTime();
  const end = new Date(checkOut).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 1;
  return Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("uz-UZ");
}
