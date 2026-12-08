import type { AxiosInstance, AxiosRequestConfig } from "axios";
import { http } from "@/lib/axios";

const inflightGetRequests = new Map<string, Promise<unknown>>();
const inflightPostRequests = new Map<string, Promise<unknown>>();

export abstract class BaseApiService {
  protected readonly client: AxiosInstance;
  protected readonly basePath: string;

  protected constructor(basePath = "", client: AxiosInstance = http) {
    this.basePath = basePath.replace(/\/+$/, "");
    this.client = client;
  }

  protected path(suffix = ""): string {
    if (!suffix) return this.basePath || "/";
    const normalized = suffix.startsWith("/") ? suffix : `/${suffix}`;
    return `${this.basePath}${normalized}`;
  }

  protected async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const key = `${url}?${JSON.stringify(config?.params ?? {})}`;
    const existing = inflightGetRequests.get(key) as Promise<T> | undefined;
    if (existing) {
      return existing;
    }

    const request = this.client
      .get<T>(url, config)
      .then((response) => response.data)
      .finally(() => {
        inflightGetRequests.delete(key);
      });

    inflightGetRequests.set(key, request);
    return request;
  }

  protected async post<T, B = unknown>(
    url: string,
    body?: B,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const key = `${url}:${JSON.stringify(body ?? {})}`;
    const existing = inflightPostRequests.get(key) as Promise<T> | undefined;
    if (existing) {
      return existing;
    }

    const request = this.client
      .post<T>(url, body, config)
      .then((response) => response.data)
      .finally(() => {
        inflightPostRequests.delete(key);
      });

    inflightPostRequests.set(key, request);
    return request;
  }

  protected async put<T, B = unknown>(
    url: string,
    body?: B,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const response = await this.client.put<T>(url, body, config);
    return response.data;
  }

  protected async patch<T, B = unknown>(
    url: string,
    body?: B,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const response = await this.client.patch<T>(url, body, config);
    return response.data;
  }

  protected async delete<T = void>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.delete<T>(url, config);
    return response.data;
  }
}
