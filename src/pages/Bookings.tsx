import { useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Eye,
  Pencil,
  Trash2,
  Plus,
  Search,
  LogIn,
  Users,
  CalendarCheck,
  Clock3,
  Check,
  CircleDollarSign,
  X,
} from "lucide-react";
import type {
  ApiBooking,
  BookingCreateRequest,
  BookingStatusEnum,
} from "@/types/api";
import {
  BOOKING_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  ROOM_TYPE_LABELS,
  STAY_STATUS_LABELS,
  calculateNights,
  formatShortDate,
  toNumeric,
} from "@/lib/mappers";
import {
  useBookings,
  useCheckInBooking,
  useCheckOutStay,
  useCreateBooking,
  useDeleteBooking,
  useGuests,
  useRooms,
  useStays,
  useUpdateBooking,
} from "@/hooks/api";
import { normalizeRole, useAuthStore } from "@/store/authStore";
import BookingModal from "@/components/bookings/BookingModal";
import { CheckInConfirmDialog } from "@/components/bookings/CheckInConfirmDialog";
import { CheckOutConfirmModal } from "@/components/bookings/CheckOutConfirmModal";
import { ConfirmActionModal } from "@/components/common/ConfirmActionModal";
import Modal from "@/components/common/Modal";
import { useTranslation } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type FilterTab = "all" | BookingStatusEnum;
type ActionFilter = "all" | "checked_in" | "confirmed" | "pending";

const TABS: FilterTab[] = [
  "all",
  "checked_in",
  "confirmed",
  "pending",
  "completed",
  "cancelled",
];

export default function Bookings() {
  const { pathname } = useLocation();
  const { t, locale } = useTranslation();
  const userRole = useAuthStore((s) => s.user?.role);
  const isStaff = normalizeRole(userRole) === "RECEPTIONIST";

  const { data: bookings = [], isLoading } = useBookings();
  const { data: stays = [] } = useStays();
  const { data: rooms = [], refetch: refetchRooms } = useRooms();
  const { data: guests = [], refetch: refetchGuests } = useGuests();

  const createBooking = useCreateBooking();
  const updateBooking = useUpdateBooking();
  const deleteBooking = useDeleteBooking();
  const checkInMutation = useCheckInBooking();
  const checkOutStayMutation = useCheckOutStay();

  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [actionFilter, setActionFilter] = useState<ActionFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<ApiBooking | null>(null);
  const [viewBooking, setViewBooking] = useState<ApiBooking | null>(null);
  const [checkInBooking, setCheckInBooking] = useState<ApiBooking | null>(null);
  const [checkOutBooking, setCheckOutBooking] = useState<ApiBooking | null>(null);
  const [deleteBookingId, setDeleteBookingId] = useState<number | null>(null);

  const handleOpenAdd = async () => {
    await Promise.all([refetchRooms(), refetchGuests()]);
    setEditingBooking(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (b: ApiBooking) => {
    setEditingBooking(b);
    setModalOpen(true);
  };

  const handleSave = async (data: BookingCreateRequest, editId?: number) => {
    if (editId) {
      await updateBooking.mutateAsync({ id: editId, data });
    } else {
      await createBooking.mutateAsync(data);
    }
  };

  const confirmDeleteBooking = async () => {
    if (deleteBookingId === null) return;
    await deleteBooking.mutateAsync(deleteBookingId);
    setDeleteBookingId(null);
  };

  const formatPrice = (price: string | number | null | undefined): string => {
    return `${toNumeric(price).toLocaleString(locale)} ${t("common.currency")}`;
  };

  const confirmCheckIn = async (id: number) => {
    await checkInMutation.mutateAsync({ id });
  };

  const confirmCheckOut = async (bookingId: number) => {
    const matchingStay = stays.find(
      (s) => s.booking === bookingId && s.status === "active",
    ) ?? stays.find((s) => s.booking === bookingId);

    if (matchingStay) {
      await checkOutStayMutation.mutateAsync({ id: matchingStay.id });
    } else {
      await updateBooking.mutateAsync({
        id: bookingId,
        data: { status: "completed" },
      });
    }
  };

  const updateBookingStatus = async (booking: ApiBooking, status: BookingStatusEnum) => {
    await updateBooking.mutateAsync({ id: booking.id, data: { status } });
  };

  const actionView = pathname.endsWith("/kelish-ketish");
  const countByStatus = (status: BookingStatusEnum) =>
    bookings.filter((b) => b.status === status).length;

  const statusFiltered = actionView
    ? bookings.filter((booking) => {
        return actionFilter === "all"
          ? booking.status === "confirmed" ||
              booking.status === "pending" ||
              booking.status === "checked_in"
          : booking.status === actionFilter;
      })
    : activeTab === "all"
      ? bookings
      : bookings.filter((booking) => booking.status === activeTab);

  const query = searchQuery.trim().toLocaleLowerCase();
  const filtered = statusFiltered.filter((booking) => {
    if (!query) return true;
    const roomLabel = booking.room_details?.room_number ?? String(booking.room);
    return (
      booking.guest_username.toLocaleLowerCase().includes(query) ||
      booking.booking_reference.toLocaleLowerCase().includes(query) ||
      roomLabel.toLocaleLowerCase().includes(query) ||
      String(booking.id).includes(query)
    );
  });

  const getStatusBadge = (status?: BookingStatusEnum) => {
    const text = status ? BOOKING_STATUS_LABELS[status] : "—";
    return (
      <Badge
        variant="outline"
        className="gap-1.5 border-border bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground"
      >
        <span className="size-1.5 rounded-full bg-current" />
        {text}
      </Badge>
    );
  };

  const activeStayForView = viewBooking
    ? stays.find((s) => s.booking === viewBooking.id)
    : undefined;

  return (
    <div className="min-h-screen space-y-6 bg-background p-6 text-foreground">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[2.1rem]">
            {actionView ? t("nav.checkInOut") : t("nav.bookings")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {actionView ? t("bookings.checkInOutDesc") : t("bookings.description")}
          </p>
        </div>

        <Button type="button" onClick={handleOpenAdd}>
          <Plus size={17} />
          {t("bookings.new")}
        </Button>
      </div>

      <Card className="overflow-hidden border-border bg-card shadow-sm">
        <div className="flex flex-col gap-3 border-b border-border px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          {actionView ? (
            <Tabs value={actionFilter} onValueChange={(v) => setActionFilter(v as ActionFilter)}>
              <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-lg bg-muted p-1 lg:w-fit">
                <TabsTrigger value="all" className="h-8 px-3 text-xs">
                  {t("common.all")} (
                  {countByStatus("confirmed") + countByStatus("pending") + countByStatus("checked_in")})
                </TabsTrigger>
                <TabsTrigger value="confirmed" className="h-8 px-3 text-xs">
                  {BOOKING_STATUS_LABELS.confirmed} ({countByStatus("confirmed")})
                </TabsTrigger>
                <TabsTrigger value="pending" className="h-8 px-3 text-xs">
                  {BOOKING_STATUS_LABELS.pending} ({countByStatus("pending")})
                </TabsTrigger>
                <TabsTrigger value="checked_in" className="h-8 px-3 text-xs">
                  {BOOKING_STATUS_LABELS.checked_in} ({countByStatus("checked_in")})
                </TabsTrigger>
              </TabsList>
            </Tabs>
          ) : (
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as FilterTab)}>
              <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-lg bg-muted p-1 lg:w-fit">
                {TABS.map((tab) => {
                  const count = tab === "all" ? bookings.length : countByStatus(tab);
                  return (
                    <TabsTrigger key={tab} value={tab} className="h-8 px-3 text-xs">
                      {tab === "all" ? t("common.all") : BOOKING_STATUS_LABELS[tab]} ({count})
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </Tabs>
          )}

          <div className="relative w-full lg:w-64">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              placeholder={t("bookings.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 pl-9 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-xs font-medium text-muted-foreground">
                <th className="px-3 py-3 text-left">{t("dashboard.guest")}</th>
                <th className="px-2.5 py-3 text-left">{t("dashboard.room")}</th>
                <th className="px-2.5 py-3 text-left">
                  {t("bookings.checkIn")} — {t("bookings.checkOut")}
                </th>
                <th className="px-2.5 py-3 text-left">{t("dashboard.duration")}</th>
                <th className="px-2.5 py-3 text-left">To'lov</th>
                <th className="px-2.5 py-3 text-left">{t("common.status")}</th>
                <th className="px-2.5 py-3 text-right">{t("common.amount")}</th>
                <th className="px-3 py-3 text-right">{t("common.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-muted-foreground">
                    Bronlar yuklanmoqda...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400 dark:text-slate-500">
                    {t("rooms.notFound")}
                  </td>
                </tr>
              ) : (
                filtered.map((booking) => {
                  const nights = calculateNights(booking.check_in_date, booking.check_out_date);
                  const roomText = booking.room_details
                    ? `#${booking.room_details.room_number} — ${ROOM_TYPE_LABELS[booking.room_details.room_type]}`
                    : `#${booking.room}`;

                  return (
                    <tr key={booking.id} className="group transition-colors hover:bg-muted/40">
                      <td className="whitespace-nowrap px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                            <span className="text-xs font-bold text-primary">
                              {booking.guest_username.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <div className="font-semibold text-foreground">{booking.guest_username}</div>
                            <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                              {booking.booking_reference}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-3 font-semibold text-foreground">
                        {roomText}
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-3 text-[11px] font-medium text-muted-foreground">
                        {booking.check_in_date} <span className="text-muted-foreground/60">→</span>{" "}
                        {booking.check_out_date}
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-3">
                        <span className="font-bold text-foreground">{nights}</span>
                        <span className="ml-1 text-xs text-muted-foreground">{t("bookings.nights")}</span>
                        {booking.number_of_guests ? (
                          <span className="ml-2 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                            <Users size={11} />
                            {booking.number_of_guests}
                          </span>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-3 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <CircleDollarSign size={12} />
                          {booking.payment_status
                            ? PAYMENT_STATUS_LABELS[booking.payment_status]
                            : "—"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-3">
                        {getStatusBadge(booking.status)}
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-3 text-right font-bold text-foreground">
                        {formatPrice(booking.total_amount)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {booking.status === "pending" && (
                            <>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                disabled={updateBooking.isPending}
                                onClick={() => updateBookingStatus(booking, "confirmed")}
                                title={BOOKING_STATUS_LABELS.confirmed}
                                className="size-8 border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400"
                              >
                                <Check className="size-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                disabled={updateBooking.isPending}
                                onClick={() => updateBookingStatus(booking, "cancelled")}
                                title={BOOKING_STATUS_LABELS.cancelled}
                                className="size-8 border-rose-500/30 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                              >
                                <X className="size-4" />
                              </Button>
                            </>
                          )}

                          {booking.status === "confirmed" && !isStaff && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setCheckInBooking(booking)}
                              className="h-8 shrink-0 whitespace-nowrap"
                            >
                              <LogIn size={14} />
                              {t("bookings.checkInAction")}
                            </Button>
                          )}

                          {booking.status === "checked_in" && !isStaff && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setCheckOutBooking(booking)}
                              className="h-8 shrink-0 whitespace-nowrap"
                            >
                              <Clock3 size={14} />
                              {t("bookings.checkOutAction")}
                            </Button>
                          )}

                          {(booking.status === "completed" || booking.status === "cancelled") && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setDeleteBookingId(booking.id)}
                              className="h-8 shrink-0 whitespace-nowrap border-rose-500/30 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                            >
                              <Trash2 size={14} />
                              {t("common.delete")}
                            </Button>
                          )}

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setViewBooking(booking)}
                            title={t("common.view")}
                            className="size-8 text-muted-foreground"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenEdit(booking)}
                            title={t("common.edit")}
                            className="size-8 text-muted-foreground"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/20 px-6 py-3">
          <span className="text-xs font-medium text-muted-foreground">
            {t("bookings.total").replace("{n}", String(filtered.length))}
          </span>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CalendarCheck size={13} />
              {BOOKING_STATUS_LABELS.checked_in}: {countByStatus("checked_in")}
            </span>
            <span>
              {BOOKING_STATUS_LABELS.confirmed}: {countByStatus("confirmed")}
            </span>
            <span>
              {BOOKING_STATUS_LABELS.pending}: {countByStatus("pending")}
            </span>
          </div>
        </div>
      </Card>

      <BookingModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        initialData={editingBooking}
        rooms={rooms}
        guests={guests}
        bookings={bookings}
      />
      <CheckInConfirmDialog
        booking={checkInBooking}
        onOpenChange={(open) => {
          if (!open) setCheckInBooking(null);
        }}
        onConfirm={confirmCheckIn}
      />
      <CheckOutConfirmModal
        booking={checkOutBooking}
        onOpenChange={(open) => {
          if (!open) setCheckOutBooking(null);
        }}
        onConfirm={confirmCheckOut}
      />
      <ConfirmActionModal
        isOpen={deleteBookingId !== null}
        title={t("common.delete")}
        description={t("bookings.deleteConfirm")}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("common.delete")}
        onClose={() => setDeleteBookingId(null)}
        onConfirm={confirmDeleteBooking}
      />

      {viewBooking && (
        <Modal
          isOpen={!!viewBooking}
          onClose={() => setViewBooking(null)}
          title={`${t("bookings.detailsTitle")} ${viewBooking.booking_reference}`}
        >
          <div className="space-y-4">
            <div className="space-y-2.5 rounded-xl border border-border bg-muted/40 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">ID / Reference:</span>
                <span className="font-mono font-semibold text-foreground">
                  #{viewBooking.id} · {viewBooking.booking_reference}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("dashboard.guest")}:</span>
                <span className="font-bold text-foreground">{viewBooking.guest_username}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("dashboard.room")}:</span>
                <span className="font-semibold text-foreground">
                  #{viewBooking.room_details?.room_number ?? viewBooking.room} (
                  {viewBooking.room_details?.room_type
                    ? ROOM_TYPE_LABELS[viewBooking.room_details.room_type]
                    : "—"}
                  )
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("bookings.checkIn")} — {t("bookings.checkOut")}:
                </span>
                <span className="font-semibold text-foreground">
                  {viewBooking.check_in_date} — {viewBooking.check_out_date} (
                  {calculateNights(viewBooking.check_in_date, viewBooking.check_out_date)}{" "}
                  {t("bookings.nights")})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("common.guests")}:</span>
                <span className="font-medium text-foreground">
                  {viewBooking.number_of_guests ?? 1}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("common.status")}:</span>
                {getStatusBadge(viewBooking.status)}
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">To'lov holati:</span>
                <span className="font-medium text-foreground">
                  {viewBooking.payment_status
                    ? PAYMENT_STATUS_LABELS[viewBooking.payment_status]
                    : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Yaratilgan:</span>
                <span className="text-foreground">{formatShortDate(viewBooking.created_at)}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <span className="text-muted-foreground">{t("bookings.totalSum")}:</span>
                <span className="text-base font-bold text-foreground">
                  {formatPrice(viewBooking.total_amount)}
                </span>
              </div>

              {activeStayForView && (
                <div className="space-y-1.5 border-t border-border pt-2 text-xs">
                  <div className="font-semibold text-foreground">Yashash (Stay) ma'lumotlari:</div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Stay holati:</span>
                    <span>
                      {activeStayForView.status
                        ? STAY_STATUS_LABELS[activeStayForView.status]
                        : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Kalit karta:</span>
                    <span className="font-mono">{activeStayForView.key_card_number || "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Haqiqiy kelish:</span>
                    <span>{formatShortDate(activeStayForView.actual_check_in)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Haqiqiy ketish:</span>
                    <span>{formatShortDate(activeStayForView.actual_check_out)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Jami kunlar:</span>
                    <span>{activeStayForView.total_stay_days} kun</span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewBooking(null)}
                className="cursor-pointer rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
              >
                {t("common.close")}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
