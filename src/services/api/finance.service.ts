import { BaseApiService } from "./base.service";
import type {
  ApiFinanceCategory,
  ApiFinanceSummary,
  ApiFinanceTransaction,
  FinanceCategoryCreateRequest,
  FinanceTransactionCreateRequest,
  PatchedFinanceCategoryRequest,
  PatchedFinanceTransactionRequest,
} from "@/types/api";

export class FinanceService extends BaseApiService {
  constructor() {
    super("/Backend3/finance");
  }

  // ─── Categories (6 endpoints) ────────────────────────────────────────────────
  listCategories(): Promise<ApiFinanceCategory[]> {
    return this.get<ApiFinanceCategory[]>(this.path("/categories/"));
  }

  createCategory(payload: FinanceCategoryCreateRequest): Promise<ApiFinanceCategory> {
    return this.post<ApiFinanceCategory, FinanceCategoryCreateRequest>(
      this.path("/categories/"),
      payload,
    );
  }

  retrieveCategory(id: number): Promise<ApiFinanceCategory> {
    return this.get<ApiFinanceCategory>(this.path(`/categories/${id}/`));
  }

  updateCategory(id: number, payload: FinanceCategoryCreateRequest): Promise<ApiFinanceCategory> {
    return this.put<ApiFinanceCategory, FinanceCategoryCreateRequest>(
      this.path(`/categories/${id}/`),
      payload,
    );
  }

  partialUpdateCategory(
    id: number,
    payload: PatchedFinanceCategoryRequest,
  ): Promise<ApiFinanceCategory> {
    return this.patch<ApiFinanceCategory, PatchedFinanceCategoryRequest>(
      this.path(`/categories/${id}/`),
      payload,
    );
  }

  removeCategory(id: number): Promise<void> {
    return this.delete<void>(this.path(`/categories/${id}/`));
  }

  // ─── Summary (1 endpoint) ────────────────────────────────────────────────────
  getSummary(): Promise<ApiFinanceSummary> {
    return this.get<ApiFinanceSummary>(this.path("/summary/"));
  }

  // ─── Transactions (6 endpoints) ──────────────────────────────────────────────
  listTransactions(): Promise<ApiFinanceTransaction[]> {
    return this.get<ApiFinanceTransaction[]>(this.path("/transactions/"));
  }

  createTransaction(payload: FinanceTransactionCreateRequest): Promise<ApiFinanceTransaction> {
    return this.post<ApiFinanceTransaction, FinanceTransactionCreateRequest>(
      this.path("/transactions/"),
      payload,
    );
  }

  retrieveTransaction(id: number): Promise<ApiFinanceTransaction> {
    return this.get<ApiFinanceTransaction>(this.path(`/transactions/${id}/`));
  }

  updateTransaction(
    id: number,
    payload: FinanceTransactionCreateRequest,
  ): Promise<ApiFinanceTransaction> {
    return this.put<ApiFinanceTransaction, FinanceTransactionCreateRequest>(
      this.path(`/transactions/${id}/`),
      payload,
    );
  }

  partialUpdateTransaction(
    id: number,
    payload: PatchedFinanceTransactionRequest,
  ): Promise<ApiFinanceTransaction> {
    return this.patch<ApiFinanceTransaction, PatchedFinanceTransactionRequest>(
      this.path(`/transactions/${id}/`),
      payload,
    );
  }

  removeTransaction(id: number): Promise<void> {
    return this.delete<void>(this.path(`/transactions/${id}/`));
  }
}

export const financeService = new FinanceService();
