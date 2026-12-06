import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { financeService } from "@/services/api";
import { extractApiErrorMessage } from "@/lib/axios";
import type {
  FinanceCategoryCreateRequest,
  FinanceTransactionCreateRequest,
  PatchedFinanceCategoryRequest,
  PatchedFinanceTransactionRequest,
} from "@/types/api";
import { queryKeys } from "./queryKeys";

export function useFinanceCategories() {
  return useQuery({
    queryKey: queryKeys.finance.categories,
    queryFn: () => financeService.listCategories(),
  });
}

export function useCreateFinanceCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: FinanceCategoryCreateRequest) =>
      financeService.createCategory(payload),
    onSuccess: (cat) => {
      qc.invalidateQueries({ queryKey: queryKeys.finance.categories });
      toast.success(`"${cat.name}" kategoriyasi qo'shildi`);
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Kategoriyani qo'shib bo'lmadi."));
    },
  });
}

export function useUpdateFinanceCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: PatchedFinanceCategoryRequest }) =>
      financeService.partialUpdateCategory(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.finance.categories });
      toast.success("Kategoriya yangilandi");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Kategoriyani yangilab bo'lmadi."));
    },
  });
}

export function useDeleteFinanceCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => financeService.removeCategory(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.finance.categories });
      toast.success("Kategoriya o'chirildi");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Kategoriyani o'chirib bo'lmadi."));
    },
  });
}

export function useFinanceSummary() {
  return useQuery({
    queryKey: queryKeys.finance.summary,
    queryFn: () => financeService.getSummary(),
  });
}

export function useFinanceTransactions() {
  return useQuery({
    queryKey: queryKeys.finance.transactions,
    queryFn: () => financeService.listTransactions(),
  });
}

export function useCreateFinanceTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: FinanceTransactionCreateRequest) =>
      financeService.createTransaction(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.finance.transactions });
      qc.invalidateQueries({ queryKey: queryKeys.finance.summary });
      toast.success("Moliyaviy amaliyot qo'shildi");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Amaliyotni saqlab bo'lmadi."));
    },
  });
}

export function useUpdateFinanceTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: PatchedFinanceTransactionRequest }) =>
      financeService.partialUpdateTransaction(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.finance.transactions });
      qc.invalidateQueries({ queryKey: queryKeys.finance.summary });
      toast.success("Moliyaviy amaliyot yangilandi");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Amaliyotni yangilab bo'lmadi."));
    },
  });
}

export function useDeleteFinanceTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => financeService.removeTransaction(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.finance.transactions });
      qc.invalidateQueries({ queryKey: queryKeys.finance.summary });
      toast.success("Moliyaviy amaliyot o'chirildi");
    },
    onError: (error) => {
      toast.error(extractApiErrorMessage(error, "Amaliyotni o'chirib bo'lmadi."));
    },
  });
}
