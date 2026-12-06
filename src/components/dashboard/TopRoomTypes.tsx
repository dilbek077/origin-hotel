import { BedDouble, Sparkles, Building, Crown, type LucideIcon } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { Booking } from "@/types/booking";
import type { Room } from "@/types/room";
import { useTranslation } from "@/i18n";

interface TopRoomTypesProps {
  rooms: Room[];
  bookings: Booking[];
}

export function TopRoomTypes({ rooms, bookings }: TopRoomTypesProps) {
  const { t, locale, translateRoomType } = useTranslation();
  const categoryConfig: Record<string, { labelKey: string; icon: LucideIcon }> = {
    Standard: { labelKey: "dashboard.standardRooms", icon: BedDouble },
    Standart: { labelKey: "dashboard.standardRooms", icon: BedDouble },
    Deluxe: { labelKey: "dashboard.deluxeRooms", icon: Sparkles },
    Lyuks: { labelKey: "dashboard.deluxeRooms", icon: Sparkles },
    Suite: { labelKey: "dashboard.suiteRooms", icon: Crown },
    Family: { labelKey: "dashboard.familyRooms", icon: Building },
    Oilaviy: { labelKey: "dashboard.familyRooms", icon: Building },
  };

  const totalBookingsCount = bookings.length || 1;
  const categoriesMap = new Map<string, { count: number; revenue: number }>();

  [...new Set(rooms.map((room) => room.type))].forEach((type) => {
    categoriesMap.set(type, { count: 0, revenue: 0 });
  });

  bookings.forEach((b) => {
    const room = rooms.find((r) => r.id === b.roomId);
    const type = room?.type || "Standart";
    const current = categoriesMap.get(type) || { count: 0, revenue: 0 };
    categoriesMap.set(type, {
      count: current.count + 1,
      revenue: current.revenue + (b.price || 0),
    });
  });

  const categories = Array.from(categoriesMap.entries())
    .map(([type, data]) => {
      const cfg = categoryConfig[type] || {
        labelKey: "",
        icon: BedDouble,
      };
      const count = data.count;
      const revenue = data.revenue;
      const percent = Math.min(100, Math.round((count / totalBookingsCount) * 100));

      return {
        type,
        label: cfg.labelKey ? t(cfg.labelKey) : t("dashboard.roomCategory").replace("{type}", translateRoomType(type)),
        Icon: cfg.icon,
        count,
        revenue,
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
                <span className="text-muted-foreground">{t("dashboard.bookingsCount").replace("{n}", String(item.count))}</span>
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
