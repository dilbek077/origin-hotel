"use client";

import React, { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Modal from "@/components/common/Modal";
import type { ApiGuest, GuestCreateRequest } from "@/types/api";
import { useTranslation } from "@/i18n";
import { Button } from "@/components/ui/button";

const createGuestSchema = (t: (key: string) => string) =>
  z.object({
    full_name: z.string().min(2, t("common.nameTooShort")),
    phone: z.string().optional(),
    passport_number: z.string().min(2, t("guests.passport")),
    notes: z.string().optional(),
  });

type GuestFormData = z.infer<ReturnType<typeof createGuestSchema>>;

interface GuestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (guestData: GuestCreateRequest, editId?: number) => Promise<void>;
  initialData?: ApiGuest | null;
}

export default function GuestModal({
  isOpen,
  onClose,
  onSave,
  initialData,
}: GuestModalProps) {
  const { t } = useTranslation();
  const guestSchema = useMemo(() => createGuestSchema(t), [t]);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GuestFormData>({
    resolver: zodResolver(guestSchema),
    defaultValues: {
      full_name: "",
      phone: "+998 ",
      passport_number: "",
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
    if (initialData) {
      reset({
        full_name: initialData.full_name,
        phone: initialData.phone ? formatPhone(initialData.phone) : "+998 ",
        passport_number: initialData.passport_number || "",
        notes: initialData.notes || "",
      });
    } else {
      reset({
        full_name: "",
        phone: "+998 ",
        passport_number: "",
        notes: "",
      });
    }
  }, [initialData, isOpen, reset]);

  const onSubmit = async (data: GuestFormData) => {
    const cleanPhone = data.phone?.trim();
    await onSave(
      {
        full_name: data.full_name.trim(),
        phone: cleanPhone && cleanPhone !== "+998" ? cleanPhone : null,
        passport_number: data.passport_number.trim().toUpperCase(),
        notes: data.notes?.trim() || null,
      },
      initialData?.id,
    );
    onClose();
  };

  const labelClass = "mb-1 block text-xs font-semibold text-muted-foreground";
  const inputClass = (hasError: boolean) =>
    `w-full px-3.5 py-2 text-sm border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-colors ${
      hasError
        ? "border-red-500 bg-red-500/5 text-foreground focus:border-red-500"
        : "border-border bg-background text-foreground placeholder:text-muted-foreground focus:border-ring"
    }`;
  const errorClass = "mt-1.5 text-[11px] text-red-600 dark:text-red-400";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? t("guests.modalTitleEdit") : t("guests.modalTitleAdd")}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className={labelClass}>{t("guests.name")} *</label>
          <input
            {...register("full_name")}
            type="text"
            placeholder="Jasur Aliyev"
            className={inputClass(!!errors.full_name)}
          />
          {errors.full_name && <p className={errorClass}>{errors.full_name.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>{t("common.phone")}</label>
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
            <label className={labelClass}>{t("guests.passport")} *</label>
            <input
              {...register("passport_number")}
              type="text"
              placeholder="AA 1234567"
              className={`${inputClass(!!errors.passport_number)} uppercase font-mono`}
            />
            {errors.passport_number && (
              <p className={errorClass}>{errors.passport_number.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className={labelClass}>{t("common.notes")}</label>
          <textarea
            {...register("notes")}
            rows={3}
            placeholder="..."
            className={`${inputClass(false)} resize-none`}
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-3">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saqlanmoqda..." : t("common.save")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
