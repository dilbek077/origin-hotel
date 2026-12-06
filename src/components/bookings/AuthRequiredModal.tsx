import React, { useEffect } from 'react';
import { Lock, X, Calendar, BedDouble } from 'lucide-react';
import type { PendingBooking } from '@/services/bookingState';
import { useTranslation } from '@/i18n';

interface AuthRequiredModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: () => void;
  onRegister: () => void;
  pendingBooking?: PendingBooking | null;
}

export const AuthRequiredModal: React.FC<AuthRequiredModalProps> = ({
  isOpen,
  onClose,
  onLogin,
  onRegister,
  pendingBooking,
}) => {
  const { t } = useTranslation();

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog Card */}
      <div className="relative z-10 w-full max-w-[440px] overflow-hidden rounded-xl border border-border bg-popover p-7 text-popover-foreground shadow-[0_24px_64px_rgba(0,0,0,0.35)] transition-all sm:p-9">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-md border border-transparent text-muted-foreground transition hover:border-border hover:bg-muted hover:text-foreground"
          aria-label={t('common.close')}
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          {/* Lock Icon */}
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-muted text-foreground">
            <Lock className="h-6 w-6 stroke-[1.75]" />
          </div>

          {/* Sarlavha */}
          <h3
            id="auth-modal-title"
            className="font-serif text-2xl font-semibold tracking-tight text-foreground"
          >
            {t('auth.requiredTitle')}
          </h3>

          {/* Tavsif */}
          <p className="mt-2.5 max-w-[340px] text-sm leading-relaxed text-muted-foreground">
            {t('auth.requiredDescription')}
          </p>

          {/* Saqlangan bron ma'lumoti */}
          {pendingBooking && (
            <div className="mt-5 w-full rounded-xl border border-border bg-muted/50 px-4 py-3 text-left text-xs">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="font-medium text-foreground">
                  {t('auth.bookingSaved')}
                </span>
                <span className="text-[11px] text-muted-foreground">{t('auth.bookingRestored')}</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-foreground">
                {pendingBooking.roomName && (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <BedDouble className="h-3.5 w-3.5 text-muted-foreground" />
                    {pendingBooking.roomName}
                  </span>
                )}
                {pendingBooking.checkIn && (
                  <span className="inline-flex items-center gap-1.5 text-zinc-400">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    {pendingBooking.checkIn} — {pendingBooking.checkOut}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 flex w-full flex-col gap-3">
            <button
              type="button"
              onClick={onLogin}
              className="flex h-12 w-full items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 active:scale-[0.99]"
            >
              {t('nav.login')}
            </button>

            <button
              type="button"
              onClick={onRegister}
              className="flex h-12 w-full items-center justify-center rounded-md border border-border bg-transparent px-5 text-sm font-medium text-foreground transition hover:bg-muted active:scale-[0.99]"
            >
              {t('register.title')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
