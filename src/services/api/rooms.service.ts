import { BaseApiService } from "./base.service";
import type {
  ApiRoom,
  PatchedRoomRequest,
  RoomCreateRequest,
  RoomsQueryParams,
  PaginatedResponse,
} from "@/types/api";

export class RoomsService extends BaseApiService {
  constructor() {
    super("/Backend1/rooms");
  }

  // GET /Backend1/rooms/
  list(params?: RoomsQueryParams): Promise<ApiRoom[]> {
    return this.get<PaginatedResponse<ApiRoom>>(this.path("/"), { params }).then(
      (res) => res.results
    );
  }

  // POST /Backend1/rooms/
  create(payload: RoomCreateRequest): Promise<ApiRoom> {
    return this.post<ApiRoom, RoomCreateRequest>(this.path("/"), payload);
  }

  // GET /Backend1/rooms/{id}/
  retrieve(id: number): Promise<ApiRoom> {
    return this.get<ApiRoom>(this.path(`/${id}/`));
  }

  // PUT /Backend1/rooms/{id}/
  update(id: number, payload: RoomCreateRequest): Promise<ApiRoom> {
    return this.put<ApiRoom, RoomCreateRequest>(this.path(`/${id}/`), payload);
  }

  // PATCH /Backend1/rooms/{id}/
  partialUpdate(id: number, payload: PatchedRoomRequest): Promise<ApiRoom> {
    return this.patch<ApiRoom, PatchedRoomRequest>(this.path(`/${id}/`), payload);
  }

  // DELETE /Backend1/rooms/{id}/
  remove(id: number): Promise<void> {
    return this.delete<void>(this.path(`/${id}/`));
  }

  // Root /rooms/ endpoints (6 endpoints)
  listPublic(): Promise<ApiRoom[]> {
    return this.get<PaginatedResponse<ApiRoom>>("/rooms/").then((res) => res.results);
  }

  createPublic(payload: RoomCreateRequest): Promise<ApiRoom> {
    return this.post<ApiRoom, RoomCreateRequest>("/rooms/", payload);
  }

  retrievePublic(id: number): Promise<ApiRoom> {
    return this.get<ApiRoom>(`/rooms/${id}/`);
  }

  updatePublic(id: number, payload: RoomCreateRequest): Promise<ApiRoom> {
    return this.put<ApiRoom, RoomCreateRequest>(`/rooms/${id}/`, payload);
  }

  partialUpdatePublic(id: number, payload: PatchedRoomRequest): Promise<ApiRoom> {
    return this.patch<ApiRoom, PatchedRoomRequest>(`/rooms/${id}/`, payload);
  }

  removePublic(id: number): Promise<void> {
    return this.delete<void>(`/rooms/${id}/`);
  }
}

export const roomsService = new RoomsService();
