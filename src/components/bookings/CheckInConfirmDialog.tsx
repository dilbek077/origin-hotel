import { useState } from "react";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import Modal from "@/components/common/Modal";
import type { Booking } from "@/types/booking";
import { useTranslation } from "@/i18n";

interface CheckInConfirmDialogProps {
  booking: Booking | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: (bookingId: number) => boolean;
}

export function CheckInConfirmDialog({
  booking,
  onOpenChange,
  onConfirm,
}: CheckInConfirmDialogProps) {
  const { t } = useTranslation();
  const [error, setError] = useState("");

  const handleOpenChange = (open: boolean) => {
    setError("");
    onOpenChange(open);
  };

  const handleConfirm = () => {
    if (!booking) return;
    if (onConfirm(booking.id)) {
      setError("");
      onOpenChange(false);
    } else {
      setError(t("bookings.checkInFailed"));
    }
  };

  return (
    <Modal
      isOpen={booking !== null}
      onClose={() => handleOpenChange(false)}
      title={t("bookings.checkInTitle")}
      maxWidth="max-w-md"
    >
      <div className="space-y-5">
        <p className="text-sm text-muted-foreground">
          {t("bookings.checkInDescription")}
        </p>
        {booking && (
          <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-4 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{t("dashboard.guest")}</span>
              <span className="text-right font-medium">{booking.guest}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{t("dashboard.room")}</span>
              <span className="text-right font-medium">{booking.room}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{t("bookings.checkIn")}</span>
              <span className="text-right font-medium">{booking.checkIn}</span>
            </div>
          </div>
        )}

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button type="button" onClick={handleConfirm} disabled={!booking}>
            <LogIn className="h-4 w-4" />
            {t("bookings.checkInAction")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
