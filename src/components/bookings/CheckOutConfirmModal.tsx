import { useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import Modal from "@/components/common/Modal";
import type { ApiBooking } from "@/types/api";
import { ROOM_TYPE_LABELS } from "@/lib/mappers";
import { useTranslation } from "@/i18n";

interface CheckOutConfirmModalProps {
  booking: ApiBooking | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: (bookingId: number) => Promise<void>;
}

export function CheckOutConfirmModal({
  booking,
  onOpenChange,
  onConfirm,
}: CheckOutConfirmModalProps) {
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
      setError(t("bookings.checkOutFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={booking !== null}
      onClose={() => handleOpenChange(false)}
      title={t("bookings.checkOutTitle")}
      maxWidth="max-w-md"
    >
      <div className="space-y-5">
        <p className="text-sm text-muted-foreground">
          {t("bookings.checkOutDescription")}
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
              <span className="text-muted-foreground">{t("bookings.checkOut")}</span>
              <span className="text-right font-medium">{booking.check_out_date}</span>
            </div>
          </div>
        )}

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={submitting}>
            {t("common.cancel")}
          </Button>
          <Button type="button" onClick={handleConfirm} disabled={!booking || submitting}>
            <LogOut className="h-4 w-4" />
            {submitting ? "Bajarilmoqda..." : t("bookings.checkOutAction")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
