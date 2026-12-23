import { useState } from "react";
import { Plus, Search, BedDouble, Eye, Edit, Trash2 } from "lucide-react";
import type { ApiRoom, RoomCreateRequest, RoomStatusEnum, RoomTypeEnum } from "@/types/api";
import {
  ROOM_STATUS_LABELS,
  ROOM_TYPE_LABELS,
  formatShortDate,
  toNumeric,
} from "@/lib/mappers";
import {
  useCreateRoom,
  useDeleteRoom,
  useRooms,
  useUpdateRoom,
} from "@/hooks/api";
import RoomModal from "@/components/rooms/RoomModal";
import Modal from "@/components/common/Modal";
import { ConfirmActionModal } from "@/components/common/ConfirmActionModal";
import { useTheme } from "@/theme";
import { useTranslation } from "@/i18n";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STATUS_OPTIONS: Array<"all" | RoomStatusEnum> = [
  "all",
  "available",
  "booked",
  "cleaning",
  "maintenance",
];

export default function Rooms() {
  const { isDark } = useTheme();
  const { t, locale } = useTranslation();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | RoomStatusEnum>("all");

  const { data: rawRooms = [], isLoading } = useRooms(
    search.trim() ? { search: search.trim() } : undefined,
  );
  const rooms = Array.isArray(rawRooms) ? rawRooms : [];
  const createRoom = useCreateRoom();
  const updateRoom = useUpdateRoom();
  const deleteRoom = useDeleteRoom();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<ApiRoom | null>(null);
  const [viewRoom, setViewRoom] = useState<ApiRoom | null>(null);
  const [deleteRoomId, setDeleteRoomId] = useState<number | null>(null);

  const handleOpenAdd = () => {
    setEditingRoom(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (room: ApiRoom) => {
    setEditingRoom(room);
    setModalOpen(true);
  };

  const handleSave = async (roomData: RoomCreateRequest, editId?: number) => {
    if (editId) {
      await updateRoom.mutateAsync({ id: editId, data: roomData });
    } else {
      await createRoom.mutateAsync(roomData);
    }
  };

  const confirmDeleteRoom = async () => {
    if (deleteRoomId === null) return;
    await deleteRoom.mutateAsync(deleteRoomId);
    setDeleteRoomId(null);
  };

  const formatPrice = (amount: string | number): string => {
    return `${toNumeric(amount).toLocaleString(locale)} ${t("common.currency")}`;
  };

  const filtered = rooms.filter((room) => {
    const roomNumber = String(room.room_number ?? room.number ?? "");
    const roomType = String(room.room_type ?? "") as RoomTypeEnum;
    const roomStatus = room.status ?? (room.is_active ? "available" : "maintenance");
    const typeLabel = ROOM_TYPE_LABELS[roomType] ?? room.room_type_display ?? "";
    const matchesSearch =
      !search.trim() ||
      roomNumber.toLowerCase().includes(search.toLowerCase()) ||
      roomType.toLowerCase().includes(search.toLowerCase()) ||
      typeLabel.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || roomStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: RoomStatusEnum) => {
    const text = ROOM_STATUS_LABELS[status] ?? status;
    let colorClass = isDark
      ? "border border-slate-700 bg-slate-800/80 text-slate-200"
      : "border border-slate-200 bg-slate-100 text-slate-700";
    if (status === "available") {
      colorClass = isDark
        ? "border border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
        : "border border-emerald-200 bg-emerald-50 text-emerald-700";
    } else if (status === "booked") {
      colorClass = isDark
        ? "border border-red-500/30 bg-red-500/15 text-red-300"
        : "border border-red-200 bg-red-50 text-red-700";
    } else if (status === "cleaning") {
      colorClass = isDark
        ? "border border-amber-500/30 bg-amber-500/15 text-amber-300"
        : "border border-amber-200 bg-amber-50 text-amber-700";
    } else if (status === "maintenance") {
      colorClass = isDark
        ? "border border-violet-500/30 bg-violet-500/15 text-violet-300"
        : "border border-violet-200 bg-violet-50 text-violet-700";
    }
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${colorClass}`}>
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {text}
      </span>
    );
  };

  const getTypeBadge = (type: ApiRoom["room_type"], display?: string) => {
    const normalizedType = String(type ?? "") as RoomTypeEnum;
    const text = ROOM_TYPE_LABELS[normalizedType] ?? display ?? normalizedType;
    let colorClass = isDark
      ? "border border-slate-700 bg-slate-800/80 text-slate-200"
      : "border border-slate-200 bg-slate-100 text-slate-700";
    if (normalizedType === "double") {
      colorClass = isDark
        ? "border border-violet-500/30 bg-violet-500/10 text-violet-200"
        : "border border-violet-200 bg-violet-50 text-violet-700";
    } else if (normalizedType === "lux") {
      colorClass = isDark
        ? "border border-sky-500/30 bg-sky-500/10 text-sky-200"
        : "border border-sky-200 bg-sky-50 text-sky-700";
    } else if (normalizedType === "family") {
      colorClass = isDark
        ? "border border-amber-500/30 bg-amber-500/10 text-amber-200"
        : "border border-amber-200 bg-amber-50 text-amber-700";
    }
    return (
      <span className={`inline-flex rounded-md border px-2.5 py-1 text-[11px] font-medium ${colorClass}`}>
        {text}
      </span>
    );
  };

  const vacantCount = rooms.filter((r) => r.status === "available").length;
  const occupiedCount = rooms.filter((r) => r.status === "booked").length;

  const pageShell = isDark
    ? "min-h-screen bg-[#05080b] p-6 text-slate-100"
    : "min-h-screen bg-slate-100 p-6 text-slate-800";
  const panelShell = isDark
    ? "mx-auto max-w-[1400px] rounded-[26px] border border-[#1c252d] bg-[#0a0f13] shadow-[0_30px_80px_rgba(2,6,23,0.7)]"
    : "mx-auto max-w-[1400px] rounded-[26px] border border-slate-200 bg-white shadow-[0_16px_40px_rgba(15,23,42,0.08)]";
  const headerBorder = isDark ? "border-[#1c252d]" : "border-slate-200";
  const fieldShell = isDark
    ? "border-[#1c252d] bg-[#0b1015] text-slate-100 placeholder:text-slate-500 focus:border-slate-500"
    : "border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 focus:border-slate-300";
  const statShell = isDark
    ? "border-[#1c252d] bg-[#0b1015] text-slate-400"
    : "border-slate-200 bg-slate-50 text-slate-600";

  return (
    <div className={pageShell}>
      <div className={panelShell}>
        <div className={`mb-0 flex flex-col items-start justify-between gap-4 border-b px-4 py-5 sm:flex-row sm:items-center sm:px-6 ${headerBorder}`}>
          <div className="min-w-0">
            <h1 className={`text-2xl font-bold tracking-[-0.04em] sm:text-[2.1rem] ${isDark ? "text-white" : "text-slate-900"}`}>
              {t("nav.rooms")}
            </h1>
            <p className={`mt-1 text-sm ${isDark ? "text-slate-400" : "text-slate-500"}`}>
              {t("rooms.description")}
            </p>
          </div>

          <Button type="button" onClick={handleOpenAdd} className="w-full sm:w-auto">
            <Plus className="size-4" />
            {t("rooms.add")}
          </Button>
        </div>

        <div className="p-5 sm:p-6">
          <div className="grid min-w-0 items-center gap-4 sm:grid-cols-2 lg:[grid-template-columns:1.5fr_1fr_1fr_1fr_1fr]">
            <div className="relative min-w-0">
              <Search size={16} className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? "text-slate-500" : "text-slate-400"}`} />
              <input
                type="text"
                placeholder={t("rooms.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`h-12 w-full rounded-xl! border py-2.5 pl-10 pr-4 text-sm shadow-sm outline-none transition-colors ${fieldShell}`}
              />
            </div>

            <div className="min-w-0">
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as "all" | RoomStatusEnum)}>
                <SelectTrigger
                  size="default"
                  className={`h-12 w-full rounded-xl border px-4 text-sm shadow-sm transition-colors ${fieldShell}`}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent
                  className={isDark ? "border-slate-700 bg-slate-950 text-slate-100" : "border-slate-200 bg-white text-slate-900"}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt}
                      value={opt}
                      className={`py-2.5 text-sm ${isDark ? "focus:bg-slate-800 focus:text-white" : "focus:bg-slate-100 focus:text-slate-950"}`}
                    >
                      {opt === "all" ? t("common.all") : ROOM_STATUS_LABELS[opt]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className={`flex h-12 items-center gap-3 rounded-xl border px-4 shadow-sm ${statShell}`}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-600">
                <BedDouble className="h-4 w-4" />
              </span>
              <span className="text-sm font-medium">{t("rooms.vacantCount").replace("{n}", String(vacantCount))}</span>
            </div>

            <div className={`flex h-12 items-center gap-3 rounded-xl border px-4 shadow-sm ${statShell}`}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-500/20 bg-rose-500/10 text-rose-600">
                <BedDouble className="h-4 w-4" />
              </span>
              <span className="text-sm font-medium">{t("rooms.occupiedCount").replace("{n}", String(occupiedCount))}</span>
            </div>

            <div className={`flex h-12 items-center gap-3 rounded-xl border px-4 shadow-sm ${statShell}`}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-500/20 bg-sky-500/10 text-sky-600">
                <BedDouble className="h-4 w-4" />
              </span>
              <span className="text-sm font-medium">{t("rooms.totalCount").replace("{n}", String(rooms.length))}</span>
            </div>
          </div>

          {isLoading ? (
            <div className={`mt-6 flex items-center justify-center rounded-[18px] border py-16 text-sm ${isDark ? "border-[#1c252d] text-slate-400" : "border-slate-200 text-slate-500"}`}>
              Xonalar yuklanmoqda...
            </div>
          ) : filtered.length === 0 ? (
            <div className={`mt-6 flex flex-col items-center justify-center rounded-[18px] border border-dashed py-16 text-center ${isDark ? "border-[#1c252d] bg-[#0d1419]" : "border-slate-200 bg-white"}`}>
              <BedDouble size={46} className={`mb-3 ${isDark ? "text-slate-500" : "text-slate-400"}`} />
              <p className={`text-lg font-semibold ${isDark ? "text-slate-100" : "text-slate-900"}`}>{t("rooms.notFound")}</p>
              <p className={`mt-1 text-sm ${isDark ? "text-slate-400" : "text-slate-600"}`}>{t("rooms.notFoundDesc")}</p>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((room) => (
                <div
                  key={room.id}
                  className={`overflow-hidden rounded-[18px] border transition hover:-translate-y-0.5 hover:shadow-lg ${isDark ? "border-[#1c252d] bg-[#0a0f13] text-slate-200 hover:border-slate-600 hover:shadow-black/20" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:shadow-slate-200/70"}`}
                >
                  <div className={`relative h-36 overflow-hidden ${isDark ? "bg-[#111a20]" : "bg-slate-100"}`}>
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-500">
                      <BedDouble size={32} strokeWidth={1.5} />
                      <span className="text-xs font-medium">#{(room.room_number ?? room.number ?? "")} · {ROOM_TYPE_LABELS[(room.room_type ?? "") as RoomTypeEnum] ?? room.room_type_display ?? room.room_type}</span>
                    </div>
                    <div className="absolute left-3 top-3">{getStatusBadge((room.status ?? (room.is_active ? "available" : "maintenance")) as RoomStatusEnum)}</div>
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className={`text-xl font-bold ${isDark ? "text-white" : "text-slate-900"}`}>#{(room.room_number ?? room.number ?? "")}</h2>
                        <p className={`mt-1 text-sm ${isDark ? "text-slate-400" : "text-slate-500"}`}>{ROOM_TYPE_LABELS[(room.room_type ?? "") as RoomTypeEnum] ?? room.room_type_display ?? room.room_type}</p>
                      </div>
                      {getTypeBadge((room.room_type ?? "") as RoomTypeEnum, room.room_type_display)}
                    </div>

                    <div className={`mt-4 grid grid-cols-2 gap-3 border-t py-4 text-sm ${isDark ? "border-[#1c252d]" : "border-slate-100"}`}>
                      <div>
                        <p className={`text-xs ${isDark ? "text-slate-500" : "text-slate-400"}`}>{t("common.guests")}</p>
                        <p className="mt-1 font-medium">{room.capacity} kishilik</p>
                      </div>
                      <div>
                        <p className={`text-xs ${isDark ? "text-slate-500" : "text-slate-400"}`}>Yangilangan</p>
                        <p className="mt-1 font-medium">{formatShortDate(room.updated_at)}</p>
                      </div>
                    </div>

                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <p className={`text-xs ${isDark ? "text-slate-500" : "text-slate-400"}`}>{t("common.perNight")}</p>
                        <p className={`mt-1 font-bold ${isDark ? "text-white" : "text-slate-900"}`}>{formatPrice(room.price ?? room.price_per_night ?? "0")}</p>
                      </div>
                      <div className={`flex items-center gap-1 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                        <button onClick={() => setViewRoom(room)} className={`rounded-lg p-2 transition ${isDark ? "hover:bg-slate-800 hover:text-sky-300" : "hover:bg-slate-100 hover:text-sky-600"}`} aria-label={t("common.view")} title={t("common.view")}>
                          <Eye size={16} />
                        </button>
                        <button onClick={() => handleOpenEdit(room)} className={`rounded-lg p-2 transition ${isDark ? "hover:bg-slate-800 hover:text-amber-300" : "hover:bg-slate-100 hover:text-amber-600"}`} aria-label={t("common.edit")} title={t("common.edit")}>
                          <Edit size={16} />
                        </button>
                        <button onClick={() => setDeleteRoomId(room.id)} className={`rounded-lg p-2 transition ${isDark ? "hover:bg-slate-800 hover:text-red-300" : "hover:bg-slate-100 hover:text-red-600"}`} aria-label={t("common.delete")} title={t("common.delete")}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <RoomModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        initialData={editingRoom}
      />
      <ConfirmActionModal
        isOpen={deleteRoomId !== null}
        title={t("common.delete")}
        description={t("rooms.deleteConfirm")}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("common.delete")}
        onClose={() => setDeleteRoomId(null)}
        onConfirm={confirmDeleteRoom}
      />

      {viewRoom && (
        <Modal
          isOpen={!!viewRoom}
          onClose={() => setViewRoom(null)}
          title={`${t("rooms.detailsTitle")} #${viewRoom.room_number ?? viewRoom.number ?? ""}`}
        >
          <div className="space-y-4">
            <div className="space-y-2.5 rounded-xl border border-border bg-muted/40 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">ID:</span>
                <span className="font-mono text-foreground">#{viewRoom.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("rooms.number")}:</span>
                <span className="font-bold text-foreground">#{(viewRoom.room_number ?? viewRoom.number ?? "")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("rooms.type")}:</span>
                <span className="font-semibold text-foreground">{ROOM_TYPE_LABELS[(viewRoom.room_type ?? "") as RoomTypeEnum] ?? viewRoom.room_type_display ?? viewRoom.room_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("rooms.capacity")}:</span>
                <span className="font-semibold text-foreground">{viewRoom.capacity} kishilik</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("common.status")}:</span>
                {getStatusBadge(((viewRoom.status ?? (viewRoom.is_active ? "available" : "maintenance"))) as RoomStatusEnum)}
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Yaratilgan:</span>
                <span className="text-foreground">{formatShortDate(viewRoom.created_at)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Yangilangan:</span>
                <span className="text-foreground">{formatShortDate(viewRoom.updated_at)}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <span className="text-muted-foreground">{t("common.perNight")}:</span>
                <span className="text-base font-bold text-foreground">{formatPrice(viewRoom.price ?? viewRoom.price_per_night ?? "0")}</span>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewRoom(null)}
                className="cursor-pointer rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
              >
                {t("common.close")}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
