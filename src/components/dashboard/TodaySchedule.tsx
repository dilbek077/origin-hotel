import { LogIn, LogOut, Phone, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import type { ApiBooking, ApiGuest } from "@/types/api";
import { BOOKING_STATUS_LABELS, calculateNights } from "@/lib/mappers";
import { useTranslation } from "@/i18n";
import { SimpleResponsiveTable } from "@/components/ui/ResponsiveTable";

interface TodayScheduleProps {
  bookings: ApiBooking[];
  guests: ApiGuest[];
  dashboardPath: string;
}

export function TodaySchedule({ bookings, guests, dashboardPath }: TodayScheduleProps) {
  const { t } = useTranslation();
  const today = new Date().toISOString().slice(0, 10);

  const todayArrivals = bookings.filter((b) => b.check_in_date === today);
  const todayDepartures = bookings.filter((b) => b.check_out_date === today);
  const allToday = [...todayArrivals, ...todayDepartures];

  const getStatusBadge = (status?: ApiBooking["status"]) => {
    const text = status ? BOOKING_STATUS_LABELS[status] : "—";
    return (
      <Badge variant="outline" className="gap-1.5 rounded-full border-border bg-muted/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
        <span className="size-1.5 rounded-full bg-muted-foreground/70" />
        {text}
      </Badge>
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-foreground/20">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <LogIn className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              {t("dashboard.checkIn")} ({todayArrivals.length})
            </span>
            <Badge variant="outline" className="border-border bg-muted/50 text-[10px] font-medium text-muted-foreground">
              {t("bookings.checkInAction")}
            </Badge>
          </div>
          {todayArrivals.length === 0 ? (
            <p className="py-2 text-xs text-muted-foreground">{t("dashboard.noCheckIns")}</p>
          ) : (
            <div className="max-h-48 space-y-2 overflow-y-auto">
              {todayArrivals.map((b) => {
                const guestPhone = guests.find((guest) => guest.id === b.guest)?.phone;
                return (
                  <div
                    key={`arr-${b.id}`}
                    className="flex items-center justify-between gap-2 rounded-md bg-muted/50 p-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{b.guest_username}</p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                        <span>
                          {t("dashboard.room")}: #{b.room_details?.room_number ?? b.room}
                        </span>
                        {guestPhone && (
                          <span className="flex items-center gap-0.5">
                            <Phone className="h-2.5 w-2.5" />
                            {guestPhone}
                          </span>
                        )}
                      </div>
                    </div>
                    {getStatusBadge(b.status)}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-foreground/20">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <LogOut className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              {t("dashboard.checkOut")} ({todayDepartures.length})
            </span>
            <Badge variant="outline" className="border-border bg-muted/50 text-[10px] font-medium text-muted-foreground">
              {t("bookings.checkOutAction")}
            </Badge>
          </div>
          {todayDepartures.length === 0 ? (
            <p className="py-2 text-xs text-muted-foreground">{t("dashboard.noCheckOuts")}</p>
          ) : (
            <div className="max-h-48 space-y-2 overflow-y-auto">
              {todayDepartures.map((b) => {
                const nights = calculateNights(b.check_in_date, b.check_out_date);
                return (
                  <div
                    key={`dep-${b.id}`}
                    className="flex items-center justify-between gap-2 rounded-md bg-muted/50 p-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{b.guest_username}</p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                        <span>
                          {t("dashboard.room")}: #{b.room_details?.room_number ?? b.room}
                        </span>
                        <span>
                          {nights} {t("bookings.nights")}
                        </span>
                      </div>
                    </div>
                    {getStatusBadge(b.status)}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {(todayArrivals.length > 0 || todayDepartures.length > 0) && (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="border-b border-border px-4 py-3">
            <h4 className="text-sm font-semibold text-foreground">{t("dashboard.todaySchedule")}</h4>
          </div>

          <div className="space-y-3 p-4 md:hidden">
            {allToday.map((b) => {
              const guestPhone = guests.find((guest) => guest.id === b.guest)?.phone;
              const isArrival = b.check_in_date === today;
              const nights = calculateNights(b.check_in_date, b.check_out_date);
              return (
                <div key={`${isArrival ? "a" : "d"}-${b.id}`} className="rounded-lg border border-border bg-card p-3">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isArrival ? (
                        <LogIn className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <LogOut className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                      )}
                      <span className="text-xs font-semibold">
                        {isArrival ? t("dashboard.checkIn") : t("dashboard.checkOut")}
                      </span>
                    </div>
                    {getStatusBadge(b.status)}
                  </div>
                  <p className="font-medium text-foreground">{b.guest_username}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                    <span>
                      {t("dashboard.room")}:{" "}
                      <span className="font-medium">#{b.room_details?.room_number ?? b.room}</span>
                    </span>
                    <span>
                      {nights} {t("bookings.nights")}
                    </span>
                    {guestPhone && (
                      <span className="flex items-center gap-0.5">
                        <Phone className="h-2.5 w-2.5" />
                        {guestPhone}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block">
            <SimpleResponsiveTable>
              <table className="w-full min-w-[700px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3">{t("dashboard.type")}</th>
                    <th className="px-4 py-3">{t("dashboard.guest")}</th>
                    <th className="px-4 py-3">{t("dashboard.room")}</th>
                    <th className="px-4 py-3">{t("dashboard.duration")}</th>
                    <th className="px-4 py-3">{t("common.phone")}</th>
                    <th className="px-4 py-3">{t("common.status")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {allToday.map((b) => {
                    const guestPhone = guests.find((guest) => guest.id === b.guest)?.phone;
                    const isArrival = b.check_in_date === today;
                    const nights = calculateNights(b.check_in_date, b.check_out_date);
                    return (
                      <tr key={`${isArrival ? "a" : "d"}-${b.id}`} className="transition-colors hover:bg-muted/40">
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                            {isArrival ? (
                              <LogIn className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <LogOut className="h-3 w-3 text-rose-600 dark:text-rose-400" />
                            )}
                            {isArrival ? t("dashboard.checkIn") : t("dashboard.checkOut")}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">{b.guest_username}</td>
                        <td className="whitespace-nowrap px-4 py-3 font-semibold">
                          #{b.room_details?.room_number ?? b.room}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {nights} {t("bookings.nights")}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{guestPhone || "—"}</td>
                        <td className="px-4 py-3">{getStatusBadge(b.status)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </SimpleResponsiveTable>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Link to={`${dashboardPath}/bronlar/kelish-ketish`}>
          <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs text-foreground">
            {t("dashboard.fullSchedule")}
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>
    </div>
  );
}
