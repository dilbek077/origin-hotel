// OpenAPI Schema Types matching http://89.116.30.180:8000/api/schema/

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type RoleEnum = "ADMIN" | "MANAGER" | "RECEPTIONIST" | "GUEST";
export type AppRole = RoleEnum | "STAFF";

export type RoomTypeEnum = "single" | "double" | "lux" | "family";
export type RoomStatusEnum = "available" | "booked" | "cleaning" | "maintenance";

export type BookingStatusEnum =
  | "pending"
  | "confirmed"
  | "checked_in"
  | "completed"
  | "cancelled";

export type PaymentStatusEnum = "unpaid" | "paid" | "refunded";
export type StayStatusEnum = "active" | "completed";
export type TransactionTypeEnum = "income" | "expense";

// ─── Auth & Users (Backend4 & Backend3) ───────────────────────────────────────

export interface TokenObtainPairRequest {
  username: string;
  password: string;
}

export interface TokenObtainPairResponse {
  access: string;
  refresh: string;
}

export interface TokenRefreshRequest {
  refresh: string;
}

export interface TokenRefreshResponse {
  access: string;
  refresh?: string;
}

export interface UserRegistrationRequest {
  username: string;
  email?: string;
  password: string;
  password_confirm: string;
  first_name?: string;
  last_name?: string;
  phone?: string | null;
}

export interface UserRegistrationResponse {
  username: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  phone?: string | null;
}

export interface ApiUser {
  id: number;
  username: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  role: RoleEnum;
  role_display: string;
  phone?: string | null;
  created_at: string;
  is_active?: boolean;
}

export type PatchedUserRequest = Partial<
  Pick<ApiUser, "username" | "email" | "first_name" | "last_name" | "phone">
>;

export interface AdminUserCreateRequest {
  username: string;
  email?: string;
  password: string;
  first_name?: string;
  last_name?: string;
  role?: RoleEnum;
  phone?: string | null;
}

export interface AdminUserUpdateRequest {
  username: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: RoleEnum;
  phone?: string | null;
  is_active?: boolean;
}

export type PatchedAdminUserUpdateRequest = Partial<AdminUserUpdateRequest>;

// ─── Guests (Backend1) ────────────────────────────────────────────────────────

export interface ApiGuest {
  id: number;
  full_name: string;
  phone?: string | null;
  passport_number: string;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface GuestCreateRequest {
  full_name: string;
  phone?: string | null;
  passport_number: string;
  notes?: string | null;
}

export type PatchedGuestRequest = Partial<GuestCreateRequest>;

export interface GuestsQueryParams {
  search?: string;
}

// ─── Rooms (Backend1 & /rooms/) ──────────────────────────────────────────────

export interface ApiRoom {
  id: number;
  number: string; // Swagger: "number" (xona raqami, masalan "11")
  room_type: RoomTypeEnum;
  room_type_display: string; // Swagger: "room_type_display" (masalan "Standart (Single)")
  price_per_night: string; // Swagger: "price_per_night" (decimal string)
  capacity: number;
  is_active: boolean; // Swagger: "is_active" (boolean)
  // Frontend compatibility fields (mapped from above)
  room_number?: string; // alias for number
  price?: string; // alias for price_per_night
  status?: RoomStatusEnum; // derived from is_active
  image_url?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface RoomCreateRequest {
  number: string; // Swagger expects "number"
  room_type?: RoomTypeEnum;
  price_per_night: string | number; // Swagger expects "price_per_night"
  capacity: number;
  is_active?: boolean; // Swagger expects "is_active"
  image_url?: string | null;
}

export type PatchedRoomRequest = Partial<RoomCreateRequest>;

export interface RoomsQueryParams {
  ordering?: string;
  search?: string;
}

// ─── Bookings (/bookings/) ────────────────────────────────────────────────────

export interface ApiBooking {
  id: number;
  booking_reference: string;
  guest: number;
  guest_username: string;
  room: number;
  room_details: ApiRoom;
  check_in_date: string; // YYYY-MM-DD
  check_out_date: string; // YYYY-MM-DD
  number_of_guests?: number;
  status?: BookingStatusEnum;
  payment_status?: PaymentStatusEnum;
  total_amount: string | null;
  created_at: string;
}

export interface BookingCreateRequest {
  guest: number;
  room: number;
  check_in_date: string;
  check_out_date: string;
  number_of_guests?: number;
  status?: BookingStatusEnum;
  payment_status?: PaymentStatusEnum;
}

export type PatchedBookingRequest = Partial<BookingCreateRequest>;

// ─── Stays (/stays/) ──────────────────────────────────────────────────────────

export interface ApiStay {
  id: number;
  booking: number;
  booking_reference: string;
  guest_name: string;
  room_number: string;
  actual_check_in: string;
  actual_check_out?: string | null;
  key_card_number?: string | null;
  status?: StayStatusEnum;
  notes?: string | null;
  total_stay_days: number;
}

export interface StayCreateRequest {
  booking: number;
  actual_check_out?: string | null;
  key_card_number?: string | null;
  status?: StayStatusEnum;
  notes?: string | null;
}

export type PatchedStayRequest = Partial<StayCreateRequest>;

// ─── Finance (Backend3) ───────────────────────────────────────────────────────

export interface ApiFinanceCategory {
  id: number;
  name: string;
  transaction_type: TransactionTypeEnum;
}

export interface FinanceCategoryCreateRequest {
  name: string;
  transaction_type: TransactionTypeEnum;
}

export type PatchedFinanceCategoryRequest = Partial<FinanceCategoryCreateRequest>;

export interface ApiFinanceTransaction {
  id: number;
  category: number;
  category_name: string;
  transaction_type: string;
  amount: string; // decimal string
  date: string; // YYYY-MM-DD
  note?: string;
  created_at: string;
}

export interface FinanceTransactionCreateRequest {
  category: number;
  amount: string | number;
  date: string;
  note?: string;
}

export type PatchedFinanceTransactionRequest = Partial<FinanceTransactionCreateRequest>;

export interface ApiFinanceSummary {
  total_income?: number | string;
  total_expense?: number | string;
  balance?: number | string;
  net_profit?: number | string;
  [key: string]: unknown;
}
