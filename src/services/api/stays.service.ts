import { BaseApiService } from "./base.service";
import type {
  ApiStay,
  PatchedStayRequest,
  StayCreateRequest,
} from "@/types/api";

export class StaysService extends BaseApiService {
  constructor() {
    super("/stays");
  }

  // GET /stays/
  list(): Promise<ApiStay[]> {
    return this.get<ApiStay[]>(this.path("/"));
  }

  // POST /stays/
  create(payload: StayCreateRequest): Promise<ApiStay> {
    return this.post<ApiStay, StayCreateRequest>(this.path("/"), payload);
  }

  // GET /stays/{id}/
  retrieve(id: number): Promise<ApiStay> {
    return this.get<ApiStay>(this.path(`/${id}/`));
  }

  // PUT /stays/{id}/
  update(id: number, payload: StayCreateRequest): Promise<ApiStay> {
    return this.put<ApiStay, StayCreateRequest>(this.path(`/${id}/`), payload);
  }

  // PATCH /stays/{id}/
  partialUpdate(id: number, payload: PatchedStayRequest): Promise<ApiStay> {
    return this.patch<ApiStay, PatchedStayRequest>(this.path(`/${id}/`), payload);
  }

  // DELETE /stays/{id}/
  remove(id: number): Promise<void> {
    return this.delete<void>(this.path(`/${id}/`));
  }

  // POST /stays/{id}/check-out/
  checkOut(id: number, payload?: PatchedStayRequest): Promise<ApiStay> {
    return this.post<ApiStay, PatchedStayRequest | Record<string, never>>(
      this.path(`/${id}/check-out/`),
      payload ?? {},
    );
  }
}

export const staysService = new StaysService();
