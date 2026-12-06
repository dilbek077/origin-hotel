"use client";

import React, { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Modal from "@/components/common/Modal";
import type { Guest } from "@/types/guest";
import { useTranslation } from "@/i18n";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/useToast";

const createGuestSchema = (t: (key: string) => string) => z.object({
  fullName: z.string().min(2, t("common.nameTooShort")),
  phone: z.string().min(13, t("common.phoneFormat")),
  passport: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
});

type GuestFormData = z.infer<ReturnType<typeof createGuestSchema>>;

interface GuestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (guestData: Omit<Guest, "id"> | Guest) => boolean;
  initialData?: Guest | null;
}

export default function GuestModal({
  isOpen,
  onClose,
  onSave,
  initialData,
}: GuestModalProps) {
  const { t } = useTranslation();
  const guestSchema = useMemo(() => createGuestSchema(t), [t]);
  const { success: toastSuccess, error: toastError } = useToast();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GuestFormData>({
    resolver: zodResolver(guestSchema),
    defaultValues: {
      fullName: "",
      phone: "+998 ",
      passport: "",
      address: "",
      notes: "",
    },
  });

  const formatPhone = (raw: string) => {
    const prefix = "+998 ";
    let digits = raw.replace(/\D/g, "");
    if (digits.startsWith("998")) {
      digits = digits.slice(3);
    }
    digits = digits.slice(0, 9);
    let formatted = prefix;
    if (digits.length > 0) formatted += digits.slice(0, 2);
    if (digits.length > 2) formatted += " " + digits.slice(2, 5);
    if (digits.length > 5) formatted += " " + digits.slice(5, 7);
    if (digits.length > 7) formatted += " " + digits.slice(7, 9);
    return formatted;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhone(e.target.value);
    setValue("phone", formatted, { shouldValidate: true });
  };

  useEffect(() => {
    const prefix = "+998 ";
    if (initialData) {
      reset({
        fullName: initialData.fullName,
        phone: formatPhone(initialData.phone || ""),
        passport: initialData.passport || "",
        address: initialData.address || "",
        notes: initialData.notes || "",
      });
    } else {
      reset({
        fullName: "",
        phone: prefix,
        passport: "",
        address: "",
        notes: "",
      });
    }
  }, [initialData, isOpen, reset]);

  const onSubmit = (data: GuestFormData) => {
    const payload = initialData
      ? {
          ...initialData,
          fullName: data.fullName.trim(),
          phone: data.phone.trim(),
          passport: data.passport?.trim() ?? "",
          notes: data.notes?.trim() ?? "",
          address: data.address?.trim() ?? "",
        }
      : {
          fullName: data.fullName.trim(),
          phone: data.phone.trim(),
          passport: data.passport?.trim() ?? "",
          notes: data.notes?.trim() ?? "",
          address: data.address?.trim() ?? "",
        };

    const ok = onSave(payload);
    if (ok) {
      toastSuccess(t("common.success"), initialData ? t("guests.updated") : t("guests.added"));
      onClose();
    } else {
      toastError(t("common.error"), t("guests.saveFailed"));
    }
  };

  const labelClass = "mb-1 block text-xs font-semibold text-muted-foreground";
  const inputClass = (hasError: boolean) => `w-full px-3.5 py-2 text-sm border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-colors ${
    hasError
      ? "border-red-500 bg-red-500/5 text-foreground focus:border-red-500"
      : "border-border bg-background text-foreground placeholder:text-muted-foreground focus:border-ring"
  }`;
  const errorClass = "mt-1.5 text-[11px] text-red-600 dark:text-red-400";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? t('guests.modalTitleEdit') : t('guests.modalTitleAdd')}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className={labelClass}>
            {t('guests.name')} *
          </label>
          <input
            {...register("fullName")}
            type="text"
            placeholder="Jasur Aliyev"
            className={inputClass(!!errors.fullName)}
          />
          {errors.fullName && <p className={errorClass}>{errors.fullName.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>
              {t('common.phone')}
            </label>
            <input
              {...register("phone")}
              type="tel"
              onChange={handlePhoneChange}
              placeholder="+998 90 123 45 67"
              className={inputClass(!!errors.phone)}
            />
            {errors.phone && <p className={errorClass}>{errors.phone.message}</p>}
          </div>

          <div>
            <label className={labelClass}>
              {t('guests.passport')}
            </label>
            <input
              {...register("passport")}
              type="text"
              placeholder="AA 1234567"
              className={`${inputClass(false)} uppercase font-mono`}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>
            {t('common.address')}
          </label>
          <input
            {...register("address")}
            type="text"
            placeholder="Qarshi"
            className={inputClass(false)}
          />
        </div>

        <div>
          <label className={labelClass}>
            {t('common.notes')}
          </label>
          <textarea
            {...register("notes")}
            rows={3}
            placeholder="..."
            className={`${inputClass(false)} resize-none`}
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-border pt-3">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl px-4 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
            disabled={isSubmitting}
          >
            {t('common.cancel')}
          </button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("common.processing") : t('common.save')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}