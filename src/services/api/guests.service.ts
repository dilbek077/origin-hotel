import { BaseApiService } from "./base.service";
import type {
  ApiGuest,
  GuestCreateRequest,
  GuestsQueryParams,
  PatchedGuestRequest,
  PaginatedResponse,
} from "@/types/api";

export class GuestsService extends BaseApiService {
  constructor() {
    super("/Backend1/guests");
  }

  // GET /Backend1/guests/
  list(params?: GuestsQueryParams): Promise<ApiGuest[]> {
    return this.get<PaginatedResponse<ApiGuest>>(this.path("/"), { params }).then(
      (res) => res.results
    );
  }

  // POST /Backend1/guests/
  create(payload: GuestCreateRequest): Promise<ApiGuest> {
    return this.post<ApiGuest, GuestCreateRequest>(this.path("/"), payload);
  }

  // GET /Backend1/guests/{id}/
  retrieve(id: number): Promise<ApiGuest> {
    return this.get<ApiGuest>(this.path(`/${id}/`));
  }

  // PUT /Backend1/guests/{id}/
  update(id: number, payload: GuestCreateRequest): Promise<ApiGuest> {
    return this.put<ApiGuest, GuestCreateRequest>(this.path(`/${id}/`), payload);
  }

  // PATCH /Backend1/guests/{id}/
  partialUpdate(id: number, payload: PatchedGuestRequest): Promise<ApiGuest> {
    return this.patch<ApiGuest, PatchedGuestRequest>(this.path(`/${id}/`), payload);
  }

  // DELETE /Backend1/guests/{id}/
  remove(id: number): Promise<void> {
    return this.delete<void>(this.path(`/${id}/`));
  }
}

export const guestsService = new GuestsService();
