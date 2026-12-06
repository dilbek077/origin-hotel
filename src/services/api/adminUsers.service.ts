import { BaseApiService } from "./base.service";
import type {
  AdminUserCreateRequest,
  AdminUserUpdateRequest,
  ApiUser,
  PatchedAdminUserUpdateRequest,
} from "@/types/api";

export class AdminUsersService extends BaseApiService {
  constructor() {
    super("/Backend4/api/v1/admin/users");
  }

  // GET /Backend4/api/v1/admin/users/
  list(): Promise<ApiUser[]> {
    return this.get<ApiUser[]>(this.path("/"));
  }

  // POST /Backend4/api/v1/admin/users/
  create(payload: AdminUserCreateRequest): Promise<AdminUserCreateRequest & { id: number }> {
    return this.post<AdminUserCreateRequest & { id: number }, AdminUserCreateRequest>(
      this.path("/"),
      payload,
    );
  }

  // GET /Backend4/api/v1/admin/users/{id}/
  retrieve(id: number): Promise<ApiUser> {
    return this.get<ApiUser>(this.path(`/${id}/`));
  }

  // PUT /Backend4/api/v1/admin/users/{id}/
  update(id: number, payload: AdminUserUpdateRequest): Promise<AdminUserUpdateRequest & { id: number }> {
    return this.put<AdminUserUpdateRequest & { id: number }, AdminUserUpdateRequest>(
      this.path(`/${id}/`),
      payload,
    );
  }

  // PATCH /Backend4/api/v1/admin/users/{id}/
  partialUpdate(
    id: number,
    payload: PatchedAdminUserUpdateRequest,
  ): Promise<AdminUserUpdateRequest & { id: number }> {
    return this.patch<AdminUserUpdateRequest & { id: number }, PatchedAdminUserUpdateRequest>(
      this.path(`/${id}/`),
      payload,
    );
  }

  // DELETE /Backend4/api/v1/admin/users/{id}/
  remove(id: number): Promise<void> {
    return this.delete<void>(this.path(`/${id}/`));
  }
}

export const adminUsersService = new AdminUsersService();
