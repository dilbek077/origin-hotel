"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Modal from "@/components/common/Modal";
import type { ApiRoom, RoomCreateRequest, RoomStatusEnum, RoomTypeEnum } from "@/types/api";
import { ROOM_STATUS_LABELS, ROOM_TYPE_LABELS, toNumeric } from "@/lib/mappers";
import { useTranslation } from "@/i18n";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useTheme } from "@/theme";
import { ImageMinus, Upload } from "lucide-react";

const ROOM_TYPES: RoomTypeEnum[] = ["single", "double", "lux", "family"];
const ROOM_STATUSES: RoomStatusEnum[] = ["available", "booked", "cleaning", "maintenance"];

const createRoomSchema = (t: (key: string) => string) =>
  z.object({
    room_number: z.string().min(1, t("rooms.validation.number")),
    room_type: z.enum(["single", "double", "lux", "family"]),
    price: z.number().min(1, t("rooms.validation.price")),
    capacity: z.number().int().min(1, t("rooms.validation.capacity")).max(20),
    status: z.enum(["available", "booked", "cleaning", "maintenance"]),
    image_url: z.string().optional().or(z.literal("")),
  });

type RoomFormData = z.infer<ReturnType<typeof createRoomSchema>>;

interface RoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (roomData: RoomCreateRequest, editId?: number) => Promise<void>;
  initialData?: ApiRoom | null;
}

export default function RoomModal({
  isOpen,
  onClose,
  onSave,
  initialData,
}: RoomModalProps) {
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const roomSchema = useMemo(() => createRoomSchema(t), [t]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RoomFormData>({
    resolver: zodResolver(roomSchema),
    defaultValues: {
      room_number: "",
      room_type: "single",
      price: 350000,
      capacity: 2,
      status: "available",
      image_url: "",
    },
  });

  const imagePreview = useWatch({ control, name: "image_url" }) || null;

  useEffect(() => {
    if (initialData) {
      reset({
        room_number: initialData.room_number,
        room_type: initialData.room_type,
        price: toNumeric(initialData.price),
        capacity: initialData.capacity,
        status: initialData.status,
        image_url: initialData.image_url || "",
      });
    } else {
      reset({
        room_number: "",
        room_type: "single",
        price: 350000,
        capacity: 2,
        status: "available",
        image_url: "",
      });
    }
  }, [initialData, isOpen, reset]);

  const handleImageChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setValue("image_url", dataUrl);
    };
    reader.readAsDataURL(file);
  }, [setValue]);

  const clearImage = useCallback(() => {
    setValue("image_url", "");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [setValue]);

  const onSubmit = async (data: RoomFormData) => {
    await onSave(
      {
        room_number: data.room_number.trim(),
        room_type: data.room_type,
        price: data.price.toFixed(2),
        capacity: data.capacity,
        status: data.status,
        image_url: data.image_url || undefined,
      },
      initialData?.id,
    );
    onClose();
  };

  const labelClass = `mb-2 block text-[11px] font-medium uppercase tracking-[0.12em] ${isDark ? "text-slate-400" : "text-slate-500"}`;
  const inputClass = (hasError: boolean) =>
    `w-full h-11 rounded-xl border px-3.5 text-sm focus:outline-none transition-colors ${
      hasError
        ? isDark
          ? "border-red-500 bg-red-500/5 focus:border-red-500"
          : "border-red-500 bg-red-50 focus:border-red-500"
        : isDark
          ? "border-slate-700 bg-[#0e1215] text-white placeholder:text-slate-500 focus:border-slate-500"
          : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-slate-400"
    }`;
  const errorClass = `mt-1.5 text-[11px] ${isDark ? "text-red-400" : "text-red-600"}`;
  const actionButtonClass = `rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
    isDark
      ? "border-slate-700 bg-[#141b1f] text-slate-200 hover:bg-slate-800"
      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
  }`;

  const form = (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>{t("rooms.number")}</label>
          <input
            {...register("room_number")}
            placeholder="101"
            className={inputClass(!!errors.room_number)}
          />
          {errors.room_number && <p className={errorClass}>{errors.room_number.message}</p>}
        </div>

        <div>
          <label className={labelClass}>{t("rooms.capacity")}</label>
          <input
            {...register("capacity", { valueAsNumber: true })}
            type="number"
            min={1}
            max={20}
            className={inputClass(!!errors.capacity)}
          />
          {errors.capacity && <p className={errorClass}>{errors.capacity.message}</p>}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>{t("rooms.type")}</label>
          <select {...register("room_type")} className={inputClass(!!errors.room_type)}>
            {ROOM_TYPES.map((tItem) => (
              <option
                key={tItem}
                value={tItem}
                className={isDark ? "bg-[#111315] text-white" : "bg-white text-slate-900"}
              >
                {ROOM_TYPE_LABELS[tItem]}
              </option>
            ))}
          </select>
          {errors.room_type && <p className={errorClass}>{errors.room_type.message}</p>}
        </div>

        <div>
          <label className={labelClass}>{t("common.status")}</label>
          <select {...register("status")} className={inputClass(!!errors.status)}>
            {ROOM_STATUSES.map((s) => (
              <option
                key={s}
                value={s}
                className={isDark ? "bg-[#111315] text-white" : "bg-white text-slate-900"}
              >
                {ROOM_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          {errors.status && <p className={errorClass}>{errors.status.message}</p>}
        </div>
      </div>

      <div>
        <label className={labelClass}>{t("rooms.price")}</label>
        <input
          {...register("price", { valueAsNumber: true })}
          type="number"
          min={1}
          step="any"
          className={inputClass(!!errors.price)}
        />
        {errors.price && <p className={errorClass}>{errors.price.message}</p>}
      </div>

      {/* Image Upload */}
      <div>
        <label className={labelClass}>{t("rooms.image")}</label>
        <div className="flex flex-col gap-3">
          {imagePreview ? (
            <div className="relative group">
              <img
                src={imagePreview}
                alt="Room preview"
                className="w-32 h-24 rounded-lg object-cover border border-border"
              />
              <button
                type="button"
                onClick={clearImage}
                className="absolute -right-1 -top-1 rounded-full bg-red-500 text-white p-1 hover:bg-red-600 transition"
                aria-label={t("rooms.removeImage")}
              >
                <ImageMinus className="h-3 w-3" />
              </button>
            </div>
          ) : null}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-3 rounded-lg border border-dashed border-border bg-muted/50 px-4 py-3 hover:bg-muted/70 transition cursor-pointer group"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleImageChange}
            />
            <button type="button" className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary transition">
              <Upload className="h-4 w-4" />
              {t("rooms.chooseImage")}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground">{t("rooms.imageHint")}</span>
          </div>
        </div>
      </div>

      <div className={`flex justify-end gap-3 pt-3 border-t ${isDark ? "border-slate-800" : "border-slate-200"}`}>
        <button type="button" onClick={onClose} className={actionButtonClass} disabled={isSubmitting}>
          {t("common.cancel")}
        </button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saqlanmoqda..." : t("common.save")}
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
              {t("rooms.modalTitleEdit")}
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
      title={t("rooms.modalTitleAdd")}
      maxWidth="max-w-[620px]"
    >
      {form}
    </Modal>
  );
}
