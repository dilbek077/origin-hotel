import { useMutation, useQuery, useQueryClient, type UseQueryOptions } from "@tanstack/react-query";
import { toast } from "sonner";
import { roomsService } from "@/services/api";
import { extractApiErrorMessage } from "@/lib/axios";
import type {
  ApiRoom,
  PatchedRoomRequest,
  RoomCreateRequest,
  RoomsQueryParams,
} from "@/types/api";
import { queryKeys } from "./queryKeys";

export function useRooms(params?: RoomsQueryParams, options?: Omit<UseQueryOptions<ApiRoom[], Error>, 'queryKey' | 'queryFn'>) {
  return useQuery({
    queryKey: queryKeys.rooms.list(params),
    queryFn: () => roomsService.list(params),
    ...options,
  });
}

export function usePublicRooms() {
  return useQuery({
    queryKey: queryKeys.rooms.publicList,
    queryFn: () => roomsService.listPublic(),
  });
}

export function useRoom(id: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.rooms.detail(id),
    queryFn: () => roomsService.retrieve(id),
    enabled: enabled && id > 0,
  });
}

export function useCreateRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: RoomCreateRequest) => roomsService.create(payload),
    onSuccess: (room) => {
      qc.invalidateQueries({ queryKey: queryKeys.rooms.all });
      toast.success(`#${room.room_number} xonasi qo'shildi`);
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Xonani qo'shib bo'lmadi."));
    },
  });
}

export function useUpdateRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: PatchedRoomRequest }) =>
      roomsService.partialUpdate(id, data),
    onSuccess: (room) => {
      qc.invalidateQueries({ queryKey: queryKeys.rooms.all });
      toast.success(`#${room.room_number} xonasi yangilandi`);
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Xonani yangilab bo'lmadi."));
    },
  });
}

export function useDeleteRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => roomsService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.rooms.all });
      toast.success("Xona o'chirildi");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Xonani o'chirib bo'lmadi."));
    },
  });
}
