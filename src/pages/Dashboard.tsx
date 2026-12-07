import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  CalendarPlus,
  DollarSign,
  Download,
  PlusCircle,
  Minus,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
  BedDouble,
  ArrowRight,
} from "lucide-react";
import {
  Pie,
  PieChart,
  Cell,
  Tooltip as RechartsTooltip,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { BookingCreateRequest, GuestCreateRequest } from "@/types/api";
import { toNumeric } from "@/lib/mappers";
import {
  useBookings,
  useCreateBooking,
  useCreateGuest,
  useFinanceTransactions,
  useGuests,
  useRooms,
  useUpdateBooking,
  useUpdateGuest,
} from "@/hooks/api";
import { normalizeRole, useAuthStore } from "@/store/authStore";
import { OverviewChart } from "@/components/dashboard/OverviewChart";
import { RecentBookings } from "@/components/dashboard/RecentBookings";
import { TopRoomTypes } from "@/components/dashboard/TopRoomTypes";
import { TodaySchedule } from "@/components/dashboard/TodaySchedule";
import BookingModal from "@/components/bookings/BookingModal";
import GuestModal from "@/components/guests/GuestModal";
import { useTranslation } from "@/i18n";

const formatCurrency = (amount: number, locale: string, currency: string) =>
  `${amount.toLocaleString(locale)} ${currency}`;

function TrendIndicator({ value }: { value: number }) {
  const TrendIcon = value > 0 ? TrendingUp : value < 0 ? TrendingDown : Minus;
  const colorClass =
    value > 0
      ? "text-emerald-600 dark:text-emerald-400"
      : value < 0
        ? "text-rose-600 dark:text-rose-400"
        : "text-muted-foreground";

  return (
    <span className={`inline-flex items-center font-semibold ${colorClass}`}>
      <TrendIcon className="mr-0.5 h-3.5 w-3.5" />
      {value > 0 ? "+" : ""}{value.toFixed(1)}%
    </span>
  );
}

const dateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export default function Dashboard() {
  const { t, locale, translateStatus } = useTranslation();
  const userRole = useAuthStore((s) => s.user?.role);
  const role = normalizeRole(userRole) || "RECEPTIONIST";
  const hasFinanceAccess = role === "ADMIN" || role === "MANAGER";

  const { data: rooms = [] } = useRooms();
  const { data: bookings = [] } = useBookings();
  const { data: guests = [] } = useGuests();
  const { data: transactions = [] } = useFinanceTransactions(hasFinanceAccess);
  const createBooking = useCreateBooking();
  const updateBooking = useUpdateBooking();
  const createGuest = useCreateGuest();
  const updateGuest = useUpdateGuest();

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [guestModalOpen, setGuestModalOpen] = useState(false);

  const todayStr = dateKey(new Date());
  const thisMonthPrefix = todayStr.slice(0, 7);
  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter((room) => room.status === "booked").length;
  const vacantRooms = rooms.filter((room) => room.status === "available").length;
  const cleaningRooms = rooms.filter((room) => room.status === "cleaning").length;
  const maintenanceRooms = rooms.filter((room) => room.status === "maintenance").length;
  const occupancyPercent = totalRooms ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  const todayCheckIns = bookings.filter((booking) => booking.check_in_date === todayStr).length;
  const todayCheckOuts = bookings.filter((booking) => booking.check_out_date === todayStr).length;
  const monthBookings = bookings.filter((booking) => booking.check_in_date.startsWith(thisMonthPrefix)).length;

  const totalIncome = useMemo(() => {
    if (!hasFinanceAccess) return 0;
    return transactions
      .filter((transaction) => transaction.transaction_type === "income")
      .reduce((sum, transaction) => sum + toNumeric(transaction.amount), 0);
  }, [transactions, hasFinanceAccess]);

  const dashboardPath = role === "RECEPTIONIST" ? "/staff" : role === "MANAGER" ? "/manager" : "/admin";

  const roomStatuses = [
    { label: translateStatus("Band"), count: occupiedRooms, color: "#2563eb", dot: "bg-blue-600" },
    { label: translateStatus("Bo‘sh"), count: vacantRooms, color: "#10b981", dot: "bg-emerald-500" },
    { label: translateStatus("Tozalashda"), count: cleaningRooms, color: "#f59e0b", dot: "bg-amber-500" },
    { label: translateStatus("Ta’mirda"), count: maintenanceRooms, color: "#a1a1aa", dot: "bg-zinc-400" },
  ];

  const handleExportData = () => {
    const reportData = {
      [t("common.date")]: new Date().toLocaleDateString(locale),
      [t("dashboard.totalRooms")]: totalRooms,
      [translateStatus("Band")]: occupiedRooms,
      [translateStatus("Bo‘sh")]: vacantRooms,
      [t("dashboard.occupancyShort")]: `${occupancyPercent}%`,
      [t("dashboard.income")]: totalIncome,
      [t("dashboard.newBookings")]: monthBookings,
    };
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `origin-hotel-hisobot-${todayStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveBooking = async (data: BookingCreateRequest, editId?: number) => {
    if (editId) {
      await updateBooking.mutateAsync({ id: editId, data });
    } else {
      await createBooking.mutateAsync(data);
    }
  };

  const handleSaveGuest = async (guestData: GuestCreateRequest, editId?: number) => {
    if (editId) {
      await updateGuest.mutateAsync({ id: editId, data: guestData });
    } else {
      await createGuest.mutateAsync(guestData);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 text-foreground sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1500px] rounded-2xl border border-border bg-card shadow-[0_22px_60px_rgba(0,0,0,0.12)]">
        <div className="flex flex-col gap-4 border-b border-border bg-card px-6 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-[2.2rem] font-bold tracking-tight text-foreground">{t("nav.dashboard")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("dashboard.description")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden items-center gap-2 rounded-xl border border-border bg-muted px-3 py-2 text-xs font-medium text-muted-foreground sm:flex">
              <CalendarDays className="h-4 w-4 text-foreground" />
              <span>{new Date().toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" })}</span>
            </div>
            <Button variant="outline" size="sm" onClick={handleExportData} className="h-9 gap-1.5 border-border bg-muted text-foreground hover:bg-muted/80 hover:text-foreground">
              <Download className="h-4 w-4" />
              <span>{t("dashboard.download")}</span>
            </Button>
            <Button size="sm" onClick={() => setBookingModalOpen(true)} className="h-9 gap-1.5">
              <PlusCircle className="h-4 w-4" />
              <span>{t("dashboard.newBooking")}</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setGuestModalOpen(true)} className="h-9 gap-1.5 border border-border bg-muted text-foreground hover:bg-muted/80">
              <UserPlus className="h-4 w-4" />
              <span className="hidden sm:inline">{t("dashboard.guest")}</span>
            </Button>
          </div>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          {/* 4 Main KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Total Revenue */}
            <Card className="border-border bg-card shadow-[0_0_0_1px_rgba(148,163,184,0.06)] transition-shadow hover:shadow-[0_10px_30px_rgba(15,23,42,0.12)]">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t("dashboard.income")}
                </CardTitle>
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-foreground">
                  <DollarSign className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="whitespace-nowrap text-2xl font-bold tracking-tight text-foreground">
                  {formatCurrency(totalIncome || 128450000, locale, t("common.currency"))}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <TrendIndicator value={20.1} />
                  <span>{t("dashboard.lastMonth")}</span>
                </div>
              </CardContent>
            </Card>

            {/* Occupancy Rate */}
            <Card className="border-border bg-card shadow-[0_0_0_1px_rgba(148,163,184,0.06)] transition-shadow hover:shadow-[0_10px_30px_rgba(15,23,42,0.12)]">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t("dashboard.occupancy")}
                </CardTitle>
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-foreground">
                  <BedDouble className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-[1.9rem] font-bold tracking-tight text-foreground">
                  {occupancyPercent}%
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <TrendIndicator value={4.2} />
                  <span>{t("dashboard.roomsOccupied").replace("{occupied}", String(occupiedRooms)).replace("{total}", String(totalRooms))}</span>
                </div>
              </CardContent>
            </Card>

            {/* Bookings */}
            <Card className="border-border bg-card shadow-[0_0_0_1px_rgba(148,163,184,0.06)] transition-shadow hover:shadow-[0_10px_30px_rgba(15,23,42,0.12)]">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t("dashboard.newBookings")}
                </CardTitle>
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-foreground">
                  <CalendarPlus className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-[1.9rem] font-bold tracking-tight text-foreground">
                  +{monthBookings || bookings.length}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <TrendIndicator value={18.5} />
                  <span>{t("dashboard.bookingsThisMonth")}</span>
                </div>
              </CardContent>
            </Card>

            {/* Today's Activity */}
            <Card className="border-border bg-card shadow-[0_0_0_1px_rgba(148,163,184,0.06)] transition-shadow hover:shadow-[0_10px_30px_rgba(15,23,42,0.12)]">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t("dashboard.todayActivity")}
                </CardTitle>
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-foreground">
                  <Users className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-[1.9rem] font-bold tracking-tight text-foreground">
                  {todayCheckIns} <span className="text-sm font-normal text-muted-foreground">{t("dashboard.arrivals")}</span> / {todayCheckOuts} <span className="text-sm font-normal text-muted-foreground">{t("dashboard.departures")}</span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Badge variant="outline" className="h-4 border-border bg-muted text-[10px] px-1 font-normal text-foreground">
                    {t("dashboard.active")}
                  </Badge>
                  <span>{t("dashboard.welcomeRate")}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Grid: Overview Chart + Recent Sales */}
          <div className="grid gap-6 lg:grid-cols-7">
            {/* Chart: col-span-4 */}
            <Card className="lg:col-span-4 border-border bg-card shadow-[0_0_0_1px_rgba(148,163,184,0.06)]">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-base font-semibold text-foreground">{t("dashboard.incomeAnalysis")}</CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    {t("dashboard.incomeAnalysisDesc")}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                <OverviewChart transactions={transactions} />
              </CardContent>
            </Card>

            {/* Recent Bookings: col-span-3 */}
            <Card className="lg:col-span-3 border-border bg-card shadow-[0_0_0_1px_rgba(148,163,184,0.06)]">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-base font-semibold text-foreground">{t("dashboard.latestBookings")}</CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    {t("dashboard.monthBookings").replace("{n}", String(bookings.length))}
                  </CardDescription>
                </div>
                <Link to={`${dashboardPath}/bronlar`}>
                  <Button variant="ghost" size="sm" className="h-8 text-xs gap-1 text-foreground hover:bg-muted hover:text-foreground">
                    {t("dashboard.all")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="pt-2">
                <RecentBookings bookings={bookings} />
              </CardContent>
            </Card>
          </div>

          {/* Secondary Grid: Top Room Categories + Room Status + Today Schedule */}
          <div className="grid gap-6 lg:grid-cols-7">
            {/* Top Categories: col-span-4 */}
            <Card className="lg:col-span-4 border-border bg-card shadow-[0_0_0_1px_rgba(148,163,184,0.06)]">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-base font-semibold text-foreground">{t("dashboard.roomDemand")}</CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    {t("dashboard.roomDemandDesc")}
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="border-border bg-muted text-foreground text-xs font-normal">
                  {t("dashboard.realTime")}
                </Badge>
              </CardHeader>
              <CardContent className="pt-4">
                <TopRoomTypes rooms={rooms} bookings={bookings} />
              </CardContent>
            </Card>

            {/* Room Availability / Donut: col-span-3 */}
            <Card className="lg:col-span-3 border-border bg-card shadow-[0_0_0_1px_rgba(148,163,184,0.06)]">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-base font-semibold text-foreground">{t("dashboard.roomStatus")}</CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    {t("dashboard.roomBalance").replace("{n}", String(totalRooms))}
                  </CardDescription>
                </div>
                <Link to={`${dashboardPath}/xonalar`}>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-foreground hover:bg-muted hover:text-foreground">
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex items-center justify-center py-2">
                  <div className="relative h-44 w-44 flex items-center justify-center">
                    <PieChart width={176} height={176}>
                      <Pie
                        data={roomStatuses}
                        dataKey="count"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={74}
                        paddingAngle={3}
                        cornerRadius={4}
                      >
                        {roomStatuses.map((entry) => (
                          <Cell key={entry.label} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const data = payload[0].payload;
                          return (
                            <div className="rounded-lg border border-border bg-popover p-2 text-xs shadow-md text-popover-foreground">
                              <span className="font-semibold">{data.label}:</span> {t("dashboard.roomCount").replace("{n}", String(data.count))}
                            </div>
                          );
                        }}
                      />
                    </PieChart>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="flex size-[104px] flex-col items-center justify-center rounded-full bg-white text-center text-zinc-950 shadow-sm">
                        <span className="text-2xl font-bold tracking-tight">{occupancyPercent}%</span>
                        <span className="text-[11px] text-zinc-700">{t("dashboard.occupancyShort")}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
                  {roomStatuses.map((item) => (
                    <div key={item.label} className="flex items-center justify-between rounded-md p-1.5 text-xs hover:bg-muted/50">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span className={`h-2.5 w-2.5 rounded-full ${item.dot}`} />
                        {item.label}
                      </span>
                      <span className="font-semibold text-foreground">{t("dashboard.roomCount").replace("{n}", String(item.count))}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Schedule Row */}
          <Card className="border-border bg-card shadow-[0_0_0_1px_rgba(148,163,184,0.06)]">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold text-foreground">{t("dashboard.todayCalendar")}</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                {t("dashboard.todayCalendarDesc")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TodaySchedule bookings={bookings} guests={guests} dashboardPath={dashboardPath} />
            </CardContent>
          </Card>
        </div>

      {/* Modals */}
      <BookingModal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        onSave={handleSaveBooking}
        rooms={rooms}
        guests={guests}
        bookings={bookings}
      />

      <GuestModal
        isOpen={guestModalOpen}
        onClose={() => setGuestModalOpen(false)}
        onSave={handleSaveGuest}
      />
    </div>
  </div>
  );
}
