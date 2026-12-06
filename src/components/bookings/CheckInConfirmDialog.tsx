import { useState } from "react";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import Modal from "@/components/common/Modal";
import type { ApiBooking } from "@/types/api";
import { ROOM_TYPE_LABELS } from "@/lib/mappers";
import { useTranslation } from "@/i18n";

interface CheckInConfirmDialogProps {
  booking: ApiBooking | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: (bookingId: number) => Promise<void>;
}

export function CheckInConfirmDialog({
  booking,
  onOpenChange,
  onConfirm,
}: CheckInConfirmDialogProps) {
  const { t } = useTranslation();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleOpenChange = (open: boolean) => {
    setError("");
    onOpenChange(open);
  };

  const handleConfirm = async () => {
    if (!booking) return;
    setSubmitting(true);
    try {
      await onConfirm(booking.id);
      setError("");
      onOpenChange(false);
    } catch {
      setError(t("bookings.checkInFailed"));
    } finally {
      setSubmitting(false);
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
              <span className="text-muted-foreground">Kod</span>
              <span className="font-mono font-medium">{booking.booking_reference}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{t("dashboard.guest")}</span>
              <span className="text-right font-medium">{booking.guest_username}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{t("dashboard.room")}</span>
              <span className="text-right font-medium">
                #{booking.room_details?.room_number ?? booking.room}
                {booking.room_details?.room_type
                  ? ` — ${ROOM_TYPE_LABELS[booking.room_details.room_type]}`
                  : ""}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{t("bookings.checkIn")}</span>
              <span className="text-right font-medium">{booking.check_in_date}</span>
            </div>
          </div>
        )}

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={submitting}>
            {t("common.cancel")}
          </Button>
          <Button type="button" onClick={handleConfirm} disabled={!booking || submitting}>
            <LogIn className="h-4 w-4" />
            {submitting ? "Bajarilmoqda..." : t("bookings.checkInAction")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
