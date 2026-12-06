import type { GuestsQueryParams, RoomsQueryParams } from "@/types/api";

export const queryKeys = {
  auth: {
    profile: ["auth", "profile"] as const,
    adminOnly: ["auth", "admin-only"] as const,
  },
  adminUsers: {
    all: ["admin-users"] as const,
    detail: (id: number) => ["admin-users", id] as const,
  },
  rooms: {
    all: ["rooms"] as const,
    list: (params?: RoomsQueryParams) => ["rooms", "list", params ?? {}] as const,
    detail: (id: number) => ["rooms", "detail", id] as const,
    publicList: ["rooms", "public"] as const,
  },
  guests: {
    all: ["guests"] as const,
    list: (params?: GuestsQueryParams) => ["guests", "list", params ?? {}] as const,
    detail: (id: number) => ["guests", "detail", id] as const,
  },
  bookings: {
    all: ["bookings"] as const,
    detail: (id: number) => ["bookings", "detail", id] as const,
  },
  stays: {
    all: ["stays"] as const,
    detail: (id: number) => ["stays", "detail", id] as const,
  },
  finance: {
    categories: ["finance", "categories"] as const,
    categoryDetail: (id: number) => ["finance", "categories", id] as const,
    transactions: ["finance", "transactions"] as const,
    transactionDetail: (id: number) => ["finance", "transactions", id] as const,
    summary: ["finance", "summary"] as const,
  },
};
