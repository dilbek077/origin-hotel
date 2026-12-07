import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import { useAuthStore } from "@/store/authStore";

export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") ||
  "/api";

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export function extractApiErrorMessage(
  error: unknown,
  fallback = "Server bilan bog'lanishda xatolik yuz berdi.",
): string {
  if (typeof error === "string" && error.trim()) return error;

  if (axios.isAxiosError(error)) {
    const data = error.response?.data as unknown;
    if (typeof data === "string" && data.trim()) {
      return data.length > 240 ? fallback : data;
    }
    if (data && typeof data === "object" && !Array.isArray(data)) {
      const record = data as Record<string, unknown>;
      if (typeof record.detail === "string" && record.detail.trim()) return record.detail;
      if (typeof record.message === "string" && record.message.trim()) return record.message;
      if (typeof record.error === "string" && record.error.trim()) return record.error;

      const messages: string[] = [];
      for (const [field, val] of Object.entries(record)) {
        if (Array.isArray(val) && val.length > 0) {
          const text = val.map((item) => String(item)).join(", ");
          messages.push(field === "non_field_errors" ? text : `${field}: ${text}`);
        } else if (typeof val === "string" && val.trim()) {
          messages.push(field === "non_field_errors" ? val : `${field}: ${val}`);
        }
      }
      if (messages.length > 0) return messages.join(" | ");
    }

    if (error.message === "Network Error") {
      return "Serverga ulanib bo'lmadi. Internet yoki CORS holatini tekshiring.";
    }
    if (error.message) return error.message;
  }

  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

class ApiClient {
  public readonly instance: AxiosInstance;
  private isRefreshing = false;
  private refreshQueue: Array<{
    resolve: (token: string) => void;
    reject: (err: unknown) => void;
  }> = [];

  constructor(baseURL: string) {
    this.instance = axios.create({
      baseURL,
      timeout: 20000,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });

    this.setupInterceptors();
  }

  private processQueue(error: unknown, token: string | null = null) {
    for (const waiter of this.refreshQueue) {
      if (error || !token) {
        waiter.reject(error);
      } else {
        waiter.resolve(token);
      }
    }
    this.refreshQueue = [];
  }

  private setupInterceptors() {
    this.instance.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        const { accessToken, authHeader, backend3Token } = useAuthStore.getState();
        const isBackend3 = config.url?.includes("/Backend3/");
        if (!config.headers.Authorization) {
          if (isBackend3) {
            if (backend3Token) {
              config.headers.Authorization = `Token ${backend3Token}`;
            }
          } else if (authHeader) {
            config.headers.Authorization = authHeader;
          } else if (accessToken) {
            config.headers.Authorization = `Bearer ${accessToken}`;
          }
        }
        return config;
      },
      (error) => Promise.reject(error),
    );

    this.instance.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as RetryableRequestConfig | undefined;
        const status = error.response?.status;

        const isAuthEndpoint =
          originalRequest?.url?.includes("/auth/login/") ||
          originalRequest?.url?.includes("/auth/register/") ||
          originalRequest?.url?.includes("/auth/token/refresh/") ||
          originalRequest?.url?.includes("/Backend3/login/");
        const isBackend3Endpoint = originalRequest?.url?.includes("/Backend3/");

        if (
          status === 401 &&
          originalRequest &&
          !originalRequest._retry &&
          !isAuthEndpoint &&
          !isBackend3Endpoint
        ) {
          const { refreshToken, authHeader, setTokens, logout } = useAuthStore.getState();

          if (authHeader || !refreshToken) {
            logout();
            return Promise.reject(error);
          }

          if (this.isRefreshing) {
            return new Promise<string>((resolve, reject) => {
              this.refreshQueue.push({ resolve, reject });
            }).then((newAccess) => {
              originalRequest.headers.Authorization = `Bearer ${newAccess}`;
              return this.instance(originalRequest);
            });
          }

          originalRequest._retry = true;
          this.isRefreshing = true;

          try {
            const response = await axios.post<{ access: string; refresh?: string }>(
              `${API_BASE_URL}/Backend4/api/v1/auth/token/refresh/`,
              { refresh: refreshToken },
              { headers: { "Content-Type": "application/json" } },
            );

            const newAccess = response.data.access;
            const newRefresh = response.data.refresh ?? refreshToken;
            setTokens(newAccess, newRefresh);
            this.processQueue(null, newAccess);

            originalRequest.headers.Authorization = `Bearer ${newAccess}`;
            return this.instance(originalRequest);
          } catch (refreshError) {
            this.processQueue(refreshError, null);
            logout();
            return Promise.reject(refreshError);
          } finally {
            this.isRefreshing = false;
          }
        }

        return Promise.reject(error);
      },
    );
  }

  public request<T>(config: AxiosRequestConfig) {
    return this.instance.request<T>(config);
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
export const http = apiClient.instance;
