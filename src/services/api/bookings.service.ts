import { BaseApiService } from "./base.service";
import type {
  ApiBooking,
  BookingCreateRequest,
  PatchedBookingRequest,
  PaginatedResponse,
} from "@/types/api";

export class BookingsService extends BaseApiService {
  constructor() {
    super("/bookings");
  }

  // GET /bookings/
  list(): Promise<ApiBooking[]> {
    return this.get<PaginatedResponse<ApiBooking>>(this.path("/")).then(
      (res) => res.results
    );
  }

  // POST /bookings/
  create(payload: BookingCreateRequest): Promise<ApiBooking> {
    return this.post<ApiBooking, BookingCreateRequest>(this.path("/"), payload);
  }

  // GET /bookings/{id}/
  retrieve(id: number): Promise<ApiBooking> {
    return this.get<ApiBooking>(this.path(`/${id}/`));
  }

  // PUT /bookings/{id}/
  update(id: number, payload: BookingCreateRequest): Promise<ApiBooking> {
    return this.put<ApiBooking, BookingCreateRequest>(this.path(`/${id}/`), payload);
  }

  // PATCH /bookings/{id}/
  partialUpdate(id: number, payload: PatchedBookingRequest): Promise<ApiBooking> {
    return this.patch<ApiBooking, PatchedBookingRequest>(this.path(`/${id}/`), payload);
  }

  // DELETE /bookings/{id}/
  remove(id: number): Promise<void> {
    return this.delete<void>(this.path(`/${id}/`));
  }

  // POST /bookings/{id}/check-in/
  checkIn(id: number, payload?: PatchedBookingRequest): Promise<ApiBooking> {
    return this.post<ApiBooking, PatchedBookingRequest | Record<string, never>>(
      this.path(`/${id}/check-in/`),
      payload ?? {},
    );
  }
}

export const bookingsService = new BookingsService();
