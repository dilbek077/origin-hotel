import { BedDouble, Sparkles, Building, Crown, type LucideIcon } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { ApiBooking, ApiRoom, RoomTypeEnum } from "@/types/api";
import { ROOM_TYPE_LABELS, toNumeric } from "@/lib/mappers";
import { useTranslation } from "@/i18n";

interface TopRoomTypesProps {
  rooms: ApiRoom[];
  bookings: ApiBooking[];
}

export function TopRoomTypes({ rooms, bookings }: TopRoomTypesProps) {
  const { t, locale } = useTranslation();
  const categoryConfig: Record<RoomTypeEnum, { icon: LucideIcon }> = {
    single: { icon: BedDouble },
    double: { icon: Sparkles },
    lux: { icon: Crown },
    family: { icon: Building },
  };

  const totalBookingsCount = bookings.length || 1;
  const categoriesMap = new Map<RoomTypeEnum, { count: number; revenue: number }>();

  rooms.forEach((room) => {
    if (!categoriesMap.has(room.room_type)) {
      categoriesMap.set(room.room_type, { count: 0, revenue: 0 });
    }
  });

  bookings.forEach((b) => {
    const room = rooms.find((r) => r.id === b.room);
    const type: RoomTypeEnum = b.room_details?.room_type ?? room?.room_type ?? "single";
    const current = categoriesMap.get(type) ?? { count: 0, revenue: 0 };
    categoriesMap.set(type, {
      count: current.count + 1,
      revenue: current.revenue + toNumeric(b.total_amount),
    });
  });

  const categories = Array.from(categoriesMap.entries())
    .map(([type, data]) => {
      const cfg = categoryConfig[type] ?? { icon: BedDouble };
      const percent = Math.min(100, Math.round((data.count / totalBookingsCount) * 100));

      return {
        type,
        label: ROOM_TYPE_LABELS[type] ?? type,
        Icon: cfg.icon,
        count: data.count,
        revenue: data.revenue,
        percent,
      };
    })
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 4);

  return (
    <div className="space-y-4">
      {categories.map((item) => {
        const Icon = item.Icon;
        return (
          <div key={item.type} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-muted text-foreground">
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <span className="font-medium text-foreground">{item.label}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="text-muted-foreground">
                  {t("dashboard.bookingsCount").replace("{n}", String(item.count))}
                </span>
                <span className="font-semibold text-foreground">
                  {item.revenue.toLocaleString(locale)} {t("common.currency")}
                </span>
              </div>
            </div>
            <Progress value={item.percent} className="h-1.5 bg-muted" indicatorClassName="bg-foreground" />
          </div>
        );
      })}
    </div>
  );
}
