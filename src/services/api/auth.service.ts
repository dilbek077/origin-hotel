import type { AxiosRequestConfig } from "axios";
import { BaseApiService } from "./base.service";
import type {
  ApiUser,
  PatchedUserRequest,
  TokenObtainPairRequest,
  TokenObtainPairResponse,
  TokenRefreshRequest,
  TokenRefreshResponse,
  UserRegistrationRequest,
  UserRegistrationResponse,
} from "@/types/api";

export class AuthService extends BaseApiService {
  constructor() {
    super("/Backend4/api/v1");
  }

  // POST /Backend4/api/v1/auth/login/
  login(payload: TokenObtainPairRequest): Promise<TokenObtainPairResponse> {
    return this.post<TokenObtainPairResponse, TokenObtainPairRequest>(
      this.path("/auth/login/"),
      payload,
    );
  }

  // POST /Backend4/api/v1/auth/logout/
  logout(refresh?: string | null): Promise<void> {
    return this.post<void, { refresh?: string }>(
      this.path("/auth/logout/"),
      refresh ? { refresh } : undefined,
    );
  }

  // POST /Backend4/api/v1/auth/register/
  register(payload: UserRegistrationRequest): Promise<UserRegistrationResponse> {
    return this.post<UserRegistrationResponse, UserRegistrationRequest>(
      this.path("/auth/register/"),
      payload,
    );
  }

  // POST /Backend4/api/v1/auth/token/refresh/
  refreshToken(payload: TokenRefreshRequest): Promise<TokenRefreshResponse> {
    return this.post<TokenRefreshResponse, TokenRefreshRequest>(
      this.path("/auth/token/refresh/"),
      payload,
    );
  }

  // GET /Backend4/api/v1/profile/
  getProfile(config?: AxiosRequestConfig): Promise<ApiUser> {
    return this.get<ApiUser>(this.path("/profile/"), config);
  }

  // PUT /Backend4/api/v1/profile/
  updateProfile(payload: Omit<ApiUser, "id" | "role" | "role_display" | "created_at">): Promise<ApiUser> {
    return this.put<ApiUser>(this.path("/profile/"), payload);
  }

  // PATCH /Backend4/api/v1/profile/
  patchProfile(payload: PatchedUserRequest): Promise<ApiUser> {
    return this.patch<ApiUser, PatchedUserRequest>(this.path("/profile/"), payload);
  }

  // POST /Backend3/login/
  backend3Login(payload: TokenObtainPairRequest): Promise<unknown> {
    return this.post<unknown, TokenObtainPairRequest>("/Backend3/login/", payload);
  }

  // POST /Backend3/logout/
  backend3Logout(): Promise<unknown> {
    return this.post<unknown>("/Backend3/logout/");
  }

  // GET /Backend3/profile/
  backend3Profile(): Promise<unknown> {
    return this.get<unknown>("/Backend3/profile/");
  }

  // GET /Backend3/admin-only/
  backend3AdminOnly(): Promise<unknown> {
    return this.get<unknown>("/Backend3/admin-only/");
  }
}

export const authService = new AuthService();
