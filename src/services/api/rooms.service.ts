import { BaseApiService } from "./base.service";
import type {
  ApiRoom,
  PatchedRoomRequest,
  RoomCreateRequest,
  RoomsQueryParams,
} from "@/types/api";

function mapRoomFromBackend(room: any): ApiRoom {
  return {
    id: room.id,
    number: room.number ?? room.room_number ?? "",
    room_type: room.room_type,
    room_type_display: room.room_type_display,
    price_per_night: room.price_per_night ?? room.price ?? "0",
    capacity: room.capacity,
    is_active: room.is_active ?? room.status === "available",
    // Compatibility fields for existing frontend code
    room_number: room.number ?? room.room_number ?? "",
    price: room.price_per_night ?? room.price ?? "0",
    status: room.is_active === false ? "maintenance" : room.status ?? (room.is_active ? "available" : "maintenance"),
    image_url: room.image_url ?? null,
    created_at: room.created_at,
    updated_at: room.updated_at,
  };
}

export class RoomsService extends BaseApiService {
  constructor() {
    super("/Backend1/rooms");
  }

  // GET /Backend1/rooms/
  list(params?: RoomsQueryParams): Promise<ApiRoom[]> {
    return this.get<any[]>(this.path("/"), { params }).then((rooms) => rooms.map(mapRoomFromBackend));
  }

  // POST /Backend1/rooms/
  create(payload: RoomCreateRequest): Promise<ApiRoom> {
    return this.post<any, RoomCreateRequest>(this.path("/"), payload).then(mapRoomFromBackend);
  }

  // GET /Backend1/rooms/{id}/
  retrieve(id: number): Promise<ApiRoom> {
    return this.get<any>(this.path(`/${id}/`)).then(mapRoomFromBackend);
  }

  // PUT /Backend1/rooms/{id}/
  update(id: number, payload: RoomCreateRequest): Promise<ApiRoom> {
    return this.put<any, RoomCreateRequest>(this.path(`/${id}/`), payload).then(mapRoomFromBackend);
  }

  // PATCH /Backend1/rooms/{id}/
  partialUpdate(id: number, payload: PatchedRoomRequest): Promise<ApiRoom> {
    return this.patch<any, PatchedRoomRequest>(this.path(`/${id}/`), payload).then(mapRoomFromBackend);
  }

  // DELETE /Backend1/rooms/{id}/
  remove(id: number): Promise<void> {
    return this.delete<void>(this.path(`/${id}/`));
  }

  // Root /rooms/ endpoints (6 endpoints)
  listPublic(): Promise<ApiRoom[]> {
    return this.get<any[]>("/rooms/").then((rooms) => rooms.map(mapRoomFromBackend));
  }

  createPublic(payload: RoomCreateRequest): Promise<ApiRoom> {
    return this.post<any, RoomCreateRequest>("/rooms/", payload).then(mapRoomFromBackend);
  }

  retrievePublic(id: number): Promise<ApiRoom> {
    return this.get<any>(`/rooms/${id}/`).then(mapRoomFromBackend);
  }

  updatePublic(id: number, payload: RoomCreateRequest): Promise<ApiRoom> {
    return this.put<any, RoomCreateRequest>(`/rooms/${id}/`, payload).then(mapRoomFromBackend);
  }

  partialUpdatePublic(id: number, payload: PatchedRoomRequest): Promise<ApiRoom> {
    return this.patch<any, PatchedRoomRequest>(`/rooms/${id}/`, payload).then(mapRoomFromBackend);
  }

  removePublic(id: number): Promise<void> {
    return this.delete<void>(`/rooms/${id}/`);
  }
}

export const roomsService = new RoomsService();
