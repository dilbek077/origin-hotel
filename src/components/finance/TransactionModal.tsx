import React, { useState, useMemo } from "react";
import Modal from "@/components/common/Modal";
import type {
  ApiFinanceCategory,
  FinanceTransactionCreateRequest,
  TransactionTypeEnum,
} from "@/types/api";
import { useCreateFinanceCategory } from "@/hooks/api";
import { useTranslation } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (txData: FinanceTransactionCreateRequest) => Promise<void>;
  categories: ApiFinanceCategory[];
  defaultType?: TransactionTypeEnum;
}

export default function TransactionModal({
  isOpen,
  onClose,
  onSave,
  categories,
  defaultType = "income",
}: TransactionModalProps) {
  const { t } = useTranslation();
  const createCategory = useCreateFinanceCategory();

  const [type, setType] = useState<TransactionTypeEnum>(defaultType);
  const [categoryId, setCategoryId] = useState<string>(() => {
    const matching = categories.filter((c) => c.transaction_type === defaultType);
    return matching[0] ? String(matching[0].id) : "__new__";
  });
  const [newCategoryName, setNewCategoryName] = useState("");
  const [amount, setAmount] = useState<number | "">("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.transaction_type === type),
    [categories, type],
  );

  const handleTypeChange = (newType: TransactionTypeEnum) => {
    setType(newType);
    const matching = categories.filter((c) => c.transaction_type === newType);
    setCategoryId(matching[0] ? String(matching[0].id) : "__new__");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setError(t("finance.amountPositive"));
      return;
    }

    setSubmitting(true);
    try {
      let resolvedCategoryId = Number(categoryId);
      if (categoryId === "__new__" || !resolvedCategoryId) {
        if (!newCategoryName.trim()) {
          setError("Kategoriya nomini kiriting.");
          setSubmitting(false);
          return;
        }
        const created = await createCategory.mutateAsync({
          name: newCategoryName.trim(),
          transaction_type: type,
        });
        resolvedCategoryId = created.id;
      }

      await onSave({
        category: resolvedCategoryId,
        amount: numAmount.toFixed(2),
        date,
        note: note.trim(),
      });
      onClose();
    } catch {
      // Toast error is shown by TanStack Query mutation hooks
    } finally {
      setSubmitting(false);
    }
  };

  const labelClass = "mb-1.5 block text-sm font-medium leading-none text-muted-foreground";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={type === "income" ? t("finance.modalIncomeTitle") : t("finance.modalExpenseTitle")}
      bodyClassName="p-5 sm:p-6"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-md border border-red-500/30 bg-red-50 p-3 text-xs font-medium text-red-700 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="flex rounded-md border border-border bg-muted p-1">
          <button
            type="button"
            onClick={() => handleTypeChange("income")}
            aria-pressed={type === "income"}
            className={`flex h-9 flex-1 items-center justify-center rounded-sm text-sm font-medium transition-colors ${
              type === "income"
                ? "bg-background text-emerald-700 shadow-sm dark:text-emerald-400"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            + {t("status.income")}
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange("expense")}
            aria-pressed={type === "expense"}
            className={`flex h-9 flex-1 items-center justify-center rounded-sm text-sm font-medium transition-colors ${
              type === "expense"
                ? "bg-background text-red-700 shadow-sm dark:text-red-400"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            - {t("status.expense")}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>{t("common.category")} *</label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="h-10 w-full border-border bg-background text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-border bg-popover text-popover-foreground">
                {filteredCategories.map((cat) => (
                  <SelectItem key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </SelectItem>
                ))}
                <SelectItem value="__new__">+ Yangi kategoriya</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className={labelClass}>{t("common.date")} *</label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>

        {categoryId === "__new__" && (
          <div>
            <label className={labelClass}>Yangi kategoriya nomi *</label>
            <Input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder={type === "income" ? "Xona haqi" : "Kommunal to'lov"}
            />
          </div>
        )}

        <div>
          <label className={labelClass}>
            {t("common.amount")} ({t("common.currency")}) *
          </label>
          <Input
            type="number"
            min={1}
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value ? Number(e.target.value) : "")}
            placeholder="500000"
            required
          />
        </div>

        <div>
          <label className={labelClass}>{t("common.description")}</label>
          <Input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="..."
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-3">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Saqlanmoqda..." : t("common.save")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
