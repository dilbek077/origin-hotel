import { BaseApiService } from "./base.service";
import type {
  ApiRoom,
  PatchedRoomRequest,
  RoomCreateRequest,
  RoomsQueryParams,
} from "@/types/api";

interface BackendRoom {
  id: number;
  number?: string | number;
  room_number?: string | number;
  room_type?: string | number;
  room_type_display?: string;
  price_per_night?: string | number;
  price?: string | number;
  capacity: number;
  is_active?: boolean;
  status?: ApiRoom["status"];
  image_url?: string | null;
  created_at?: string;
  updated_at?: string;
}

function mapRoomFromBackend(room: BackendRoom): ApiRoom {
  return {
    id: room.id,
    number: String(room.number ?? room.room_number ?? ""),
    room_type: String(room.room_type ?? "single") as ApiRoom["room_type"],
    room_type_display: room.room_type_display ?? "",
    price_per_night: String(room.price_per_night ?? room.price ?? "0"),
    capacity: room.capacity,
    is_active: room.is_active ?? room.status === "available",
    // Compatibility fields for existing frontend code
    room_number: String(room.number ?? room.room_number ?? ""),
    price: String(room.price_per_night ?? room.price ?? "0"),
    status: room.is_active === false ? "maintenance" : room.status ?? (room.is_active ? "available" : "maintenance"),
    image_url: room.image_url ?? null,
    created_at: room.created_at ?? "",
    updated_at: room.updated_at ?? "",
  };
}

export class RoomsService extends BaseApiService {
  constructor() {
    super("/Backend1/rooms");
  }

  // GET /Backend1/rooms/
  list(params?: RoomsQueryParams): Promise<ApiRoom[]> {
    return this.get<BackendRoom[] | { results?: BackendRoom[] }>(this.path("/"), { params }).then((data) => {
      const rooms = Array.isArray(data) ? data : data?.results ?? [];
      return rooms.map(mapRoomFromBackend);
    });
  }

  // POST /rooms/
  create(payload: RoomCreateRequest): Promise<ApiRoom> {
    return this.post<BackendRoom, RoomCreateRequest>(this.path("/"), payload).then(mapRoomFromBackend);
  }

  // GET /rooms/{id}/
  retrieve(id: number): Promise<ApiRoom> {
    return this.get<BackendRoom>(this.path(`/${id}/`)).then(mapRoomFromBackend);
  }

  // PUT /rooms/{id}/
  update(id: number, payload: RoomCreateRequest): Promise<ApiRoom> {
    return this.put<BackendRoom, RoomCreateRequest>(this.path(`/${id}/`), payload).then(mapRoomFromBackend);
  }

  // PATCH /rooms/{id}/
  partialUpdate(id: number, payload: PatchedRoomRequest): Promise<ApiRoom> {
    return this.patch<BackendRoom, PatchedRoomRequest>(this.path(`/${id}/`), payload).then(mapRoomFromBackend);
  }

  // DELETE /rooms/{id}/
  remove(id: number): Promise<void> {
    return this.delete<void>(this.path(`/${id}/`));
  }
}

export const roomsService = new RoomsService();
