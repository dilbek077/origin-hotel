"use client";

import React, { useEffect, useMemo } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Modal from "@/components/common/Modal";
import type { Room, RoomStatus, RoomType } from "@/types/room";
import { useTranslation } from "@/i18n";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useToast } from "@/hooks/useToast";
import { getRoomCapacityCount } from "@/i18n";
import { useTheme } from "@/theme";

const ROOM_TYPES: RoomType[] = ["Standart", "Deluxe", "Suite", "President"];
const ROOM_STATUSES: RoomStatus[] = ["Bo'sh", "Band", "Tozalashda", "Ta'mirda"];

const createRoomSchema = (t: (key: string) => string) => z.object({
  number: z.string().min(1, t("rooms.validation.number")),
  type: z.enum(ROOM_TYPES),
  pricePerNight: z.number().min(1000, t("rooms.validation.price")),
  capacity: z.string().min(1, t("rooms.validation.capacity")),
  status: z.enum(ROOM_STATUSES),
  floor: z.number().min(1, t("rooms.validation.floorMin")).max(20, t("rooms.validation.floorMax")),
  imageUrl: z.string().url(t("rooms.validation.imageUrl")).optional().or(z.literal("")),
});

type RoomFormData = z.infer<ReturnType<typeof createRoomSchema>>;

interface RoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (roomData: Omit<Room, "id"> | Room) => { success: boolean; error?: string };
  initialData?: Room | null;
}

export default function RoomModal({
  isOpen,
  onClose,
  onSave,
  initialData,
}: RoomModalProps) {
  const { t, translateStatus, translateRoomType } = useTranslation();
  const { isDark } = useTheme();
  const roomSchema = useMemo(() => createRoomSchema(t), [t]);
  const { success: toastSuccess, error: toastError } = useToast();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RoomFormData>({
    resolver: zodResolver(roomSchema),
    defaultValues: {
      number: "",
      type: "Standart",
      pricePerNight: 350000,
      capacity: "2",
      status: "Bo'sh",
      floor: 1,
      imageUrl: "",
    },
  });

  const [imagePreview, setImagePreview] = React.useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      reset({
        number: initialData.number,
        type: initialData.type,
        pricePerNight: initialData.pricePerNight,
        capacity: getRoomCapacityCount(initialData.capacity) ?? initialData.capacity,
        status: initialData.status,
        floor: initialData.floor,
        imageUrl: initialData.imageUrl || "",
      });
      if (initialData.imageUrl) {
        setImagePreview(initialData.imageUrl);
      }
    } else {
      reset({
        number: "",
        type: "Standart",
        pricePerNight: 350000,
        capacity: "2",
        status: "Bo'sh",
        floor: 1,
        imageUrl: "",
      });
      setImagePreview(null);
    }
  }, [initialData, isOpen, reset]);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toastError(t("common.error"), t("rooms.validation.imageOnly"));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toastError(t("common.error"), t("rooms.validation.imageTooLarge"));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => toastError(t("common.error"), t("rooms.validation.imageRead"));
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        toastError(t("common.error"), t("rooms.validation.imageRead"));
        return;
      }

      const sourceImage = new Image();
      sourceImage.onerror = () => toastError(t("common.error"), t("rooms.validation.imageOpen"));
      sourceImage.onload = () => {
        try {
          const scale = Math.min(1, 900 / sourceImage.width, 600 / sourceImage.height);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(sourceImage.width * scale));
          canvas.height = Math.max(1, Math.round(sourceImage.height * scale));
          const context = canvas.getContext("2d");
          if (!context) {
            toastError(t("common.error"), t("rooms.validation.imagePrepare"));
            return;
          }

          let compressedImage = "";
          while (Math.max(canvas.width, canvas.height) >= 320) {
            context.drawImage(sourceImage, 0, 0, canvas.width, canvas.height);
            for (const quality of [0.72, 0.6, 0.48]) {
              compressedImage = canvas.toDataURL("image/jpeg", quality);
              if (compressedImage.length <= 160_000) break;
            }
            if (compressedImage.length <= 160_000) break;
            canvas.width = Math.round(canvas.width * 0.8);
            canvas.height = Math.round(canvas.height * 0.8);
          }
          if (!compressedImage || compressedImage.length > 160_000) {
            toastError(t("common.error"), t("rooms.validation.imageCompress"));
            return;
          }

          setImagePreview(compressedImage);
          setValue("imageUrl", compressedImage);
        } catch {
          toastError(t("common.error"), t("rooms.validation.imagePrepare"));
        }
      };
      sourceImage.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = async (data: RoomFormData) => {
    const capacityCount = getRoomCapacityCount(data.capacity);
    const capacity = capacityCount ? `${capacityCount} kishilik` : data.capacity.trim() || "1 kishilik";
    const payload = initialData
      ? {
          ...initialData,
          number: data.number.trim(),
          type: data.type,
          pricePerNight: data.pricePerNight,
          capacity,
          status: data.status,
          floor: data.floor,
          imageUrl: data.imageUrl || undefined,
        }
      : {
          number: data.number.trim(),
          type: data.type,
          pricePerNight: data.pricePerNight,
          capacity,
          status: data.status,
          floor: data.floor,
          imageUrl: data.imageUrl || undefined,
        };

    try {
      const res = onSave(payload);
      if (!res.success) {
        toastError(t("common.error"), res.error || t("common.error"));
      } else {
        toastSuccess(t("common.success"), initialData ? t("rooms.updated") : t("rooms.added"));
        onClose();
      }
    } catch (saveError) {
      toastError(t("common.error"), saveError instanceof Error ? saveError.message : t("common.saveFailed"));
    }
  };

  const labelClass = `mb-2 block text-[11px] font-medium uppercase tracking-[0.12em] ${isDark ? "text-slate-400" : "text-slate-500"}`;
  const inputClass = (hasError: boolean) => `w-full h-11 rounded-xl border px-3.5 text-sm focus:outline-none transition-colors ${
    hasError
      ? isDark
        ? "border-red-500 bg-red-500/5 focus:border-red-500"
        : "border-red-500 bg-red-50 focus:border-red-500"
      : isDark
      ? "border-slate-700 bg-[#0e1215] text-white placeholder:text-slate-500 focus:border-slate-500"
      : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-slate-400"
  }`;
  const errorClass = `mt-1.5 text-[11px] ${isDark ? "text-red-400" : "text-red-600"}`;
  const actionButtonClass = `rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${isDark ? "border-slate-700 bg-[#141b1f] text-slate-200 hover:bg-slate-800" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"}`;

  const form = (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>{t('rooms.number')}</label>
          <input
            {...register("number")}
            placeholder="101"
            className={inputClass(!!errors.number)}
          />
          {errors.number && <p className={errorClass}>{errors.number.message}</p>}
        </div>

        <div>
          <label className={labelClass}>{t('rooms.floor')}</label>
          <input
            {...register("floor", { valueAsNumber: true })}
            type="number"
            min={1}
            max={20}
            className={inputClass(!!errors.floor)}
          />
          {errors.floor && <p className={errorClass}>{errors.floor.message}</p>}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>{t('rooms.type')}</label>
          <select
            {...register("type")}
            className={inputClass(!!errors.type)}
          >
            {ROOM_TYPES.map((tItem) => (
              <option key={tItem} value={tItem} className={isDark ? "bg-[#111315] text-white" : "bg-white text-slate-900"}>
                {translateRoomType(tItem)}
              </option>
            ))}
          </select>
          {errors.type && <p className={errorClass}>{errors.type.message}</p>}
        </div>

        <div>
          <label className={labelClass}>{t('common.status')}</label>
          <select
            {...register("status")}
            className={inputClass(!!errors.status)}
          >
            {ROOM_STATUSES.map((s) => (
              <option key={s} value={s} className={isDark ? "bg-[#111315] text-white" : "bg-white text-slate-900"}>
                {translateStatus(s)}
              </option>
            ))}
          </select>
          {errors.status && <p className={errorClass}>{errors.status.message}</p>}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>{t('rooms.capacity')}</label>
          <input
            {...register("capacity")}
            placeholder={t("rooms.capacityExample")}
            className={inputClass(!!errors.capacity)}
          />
          {errors.capacity && <p className={errorClass}>{errors.capacity.message}</p>}
        </div>

        <div>
          <label className={labelClass}>{t('rooms.price')}</label>
          <input
            {...register("pricePerNight", { valueAsNumber: true })}
            type="number"
            min={1000}
            step={1}
            className={inputClass(!!errors.pricePerNight)}
          />
          {errors.pricePerNight && <p className={errorClass}>{errors.pricePerNight.message}</p>}
        </div>
      </div>

      <div>
        <label className={labelClass}>{t("rooms.photo")}</label>
        {imagePreview ? (
          <div className={`relative overflow-hidden rounded-xl border ${isDark ? "border-slate-700" : "border-slate-300"}`}>
            <img src={imagePreview} alt={t("rooms.photo")} className="h-48 w-full object-cover" />
            <button
              type="button"
              onClick={() => {
                setImagePreview(null);
                setValue("imageUrl", "");
              }}
              className="absolute right-3 top-3 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-black/70 px-3 py-2 text-xs font-semibold text-white transition hover:bg-black/90"
            >
              <Trash2 size={14} />
              Rasmni olib tashlash
            </button>
          </div>
        ) : (
          <label className={`flex h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-sm transition ${isDark ? "border-slate-700 bg-[#0e1215] text-slate-400 hover:border-slate-500 hover:text-slate-200" : "border-slate-300 bg-slate-50 text-slate-500 hover:border-slate-400 hover:text-slate-700"}`}>
            <ImagePlus size={22} />
            <span>{t("rooms.choosePhoto")}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="sr-only"
            />
          </label>
        )}
        {errors.imageUrl && <p className={errorClass}>{errors.imageUrl.message}</p>}
      </div>

      <div className={`flex justify-end gap-3 pt-3 border-t ${isDark ? "border-slate-800" : "border-slate-200"}`}>
        <button type="button" onClick={onClose} className={actionButtonClass} disabled={isSubmitting}>
          {t('common.cancel')}
        </button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saqlanmoqda..." : t('common.save')}
        </Button>
      </div>
    </form>
  );

  if (initialData) {
    return (
      <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <SheetContent
          side="right"
          className={`app-modal-content h-full w-full overflow-y-auto border-l p-6 sm:max-w-[620px] ${
            isDark
              ? "border-zinc-800 bg-zinc-950 text-zinc-50"
              : "border-gray-200 bg-white text-gray-900"
          }`}
        >
          <SheetHeader className="mb-2 p-0 pr-10">
            <SheetTitle className={`text-xl ${isDark ? "text-zinc-50" : "text-gray-900"}`}>
              {t('rooms.modalTitleEdit')}
            </SheetTitle>
          </SheetHeader>
          {form}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('rooms.modalTitleAdd')}
      maxWidth="max-w-[620px]"
    >
      {form}
    </Modal>
  );
}