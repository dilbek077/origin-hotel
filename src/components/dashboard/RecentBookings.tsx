import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, ArrowUpRight } from "lucide-react";
import type { ApiBooking } from "@/types/api";
import {
  BOOKING_STATUS_LABELS,
  ROOM_TYPE_LABELS,
  calculateNights,
  toNumeric,
} from "@/lib/mappers";
import { useTranslation } from "@/i18n";

interface RecentBookingsProps {
  bookings: ApiBooking[];
}

const formatBookingDate = (date: string, locale: string) => {
  const parsedDate = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsedDate.getTime())
    ? date
    : parsedDate.toLocaleDateString(locale, { day: "numeric", month: "short" });
};

export function RecentBookings({ bookings }: RecentBookingsProps) {
  const { t, locale } = useTranslation();

  const getBadgeVariant = (
    status?: string,
  ): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case "checked_in":
        return "default";
      case "confirmed":
        return "secondary";
      case "cancelled":
        return "destructive";
      default:
        return "outline";
    }
  };

  const recent = bookings.slice(0, 5);

  if (recent.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
        <CalendarDays className="h-8 w-8 text-muted-foreground/60" />
        <p>{t("dashboard.noRecentBookings")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {recent.map((booking) => {
        const initials = booking.guest_username
          .split(" ")
          .map((n) => n[0])
          .slice(0, 2)
          .join("")
          .toUpperCase();
        const nights = calculateNights(booking.check_in_date, booking.check_out_date);
        const roomLabel = booking.room_details
          ? `#${booking.room_details.room_number} (${ROOM_TYPE_LABELS[booking.room_details.room_type]})`
          : `#${booking.room}`;

        return (
          <div
            key={booking.id}
            className="flex items-center justify-between gap-4 rounded-lg p-2 transition-colors hover:bg-muted/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <Avatar className="h-9 w-9 border border-blue-100 dark:border-blue-900/50">
                <AvatarFallback className="bg-blue-50 text-xs font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-sky-300">
                  {initials || "GH"}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-medium leading-none text-foreground">
                    {booking.guest_username}
                  </p>
                  <Badge variant={getBadgeVariant(booking.status)} className="h-5 px-1.5 text-[10px] font-medium">
                    {booking.status ? BOOKING_STATUS_LABELS[booking.status] : "—"}
                  </Badge>
                </div>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {t("dashboard.roomNights")
                    .replace("{room}", roomLabel)
                    .replace("{checkIn}", formatBookingDate(booking.check_in_date, locale))
                    .replace("{checkOut}", formatBookingDate(booking.check_out_date, locale))
                    .replace("{nights}", String(nights))}
                </p>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <p className="flex items-center justify-end text-sm font-semibold tracking-tight text-foreground">
                <ArrowUpRight className="mr-0.5 h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                +{toNumeric(booking.total_amount).toLocaleString(locale)}
              </p>
              <p className="text-[11px] text-muted-foreground">{t("common.currency")}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
