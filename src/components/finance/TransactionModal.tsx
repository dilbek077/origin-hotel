import React, { useState, useEffect } from "react";
import Modal from "@/components/common/Modal";
import type { Transaction, IncomeCategory, ExpenseCategory } from "@/types/finance";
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
  onSave: (txData: Omit<Transaction, "id">) => { success: boolean; error?: string };
  defaultType?: "income" | "expense";
}

const INCOME_CATEGORIES: IncomeCategory[] = [
  "Xona haqi",
  "Ovqatlanish",
  "Qo‘shimcha xizmatlar",
  "Ijara",
  "Boshqa kirim",
];

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Ish haqi",
  "Kommunal to‘lovlar",
  "Material/xaridlar",
  "Ta’mirlash",
  "Boshqa chiqim",
];

type TransactionCategory = IncomeCategory | ExpenseCategory;

export default function TransactionModal({
  isOpen,
  onClose,
  onSave,
  defaultType = "income",
}: TransactionModalProps) {
  const { t, translateCategory } = useTranslation();
  const [type, setType] = useState<"income" | "expense">(defaultType);
  const [category, setCategory] = useState<TransactionCategory>(INCOME_CATEGORIES[0]);
  const [amount, setAmount] = useState<number | "">("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setType(defaultType);
    setCategory(defaultType === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
    setAmount("");
    setDescription("");
    setDate(new Date().toISOString().split("T")[0]);
    setError(null);
  }, [defaultType, isOpen]);

  const handleTypeChange = (newType: "income" | "expense") => {
    setType(newType);
    setCategory(newType === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setError(t("finance.amountPositive"));
      return;
    }
    if (!description.trim()) {
      setError(t("finance.descriptionRequired"));
      return;
    }

    const res = onSave({
      type,
      category,
      amount: numAmount,
      description: description.trim(),
      date,
    });

    if (!res.success) {
      setError(res.error || t("common.error"));
    } else {
      onClose();
    }
  };

  const labelClass = "mb-1.5 block text-sm font-medium leading-none text-muted-foreground";
  const inputClass = (hasError = false) => `h-10 w-full rounded-md border px-3 text-sm text-foreground shadow-xs outline-none transition-colors placeholder:text-muted-foreground bg-background ${
    hasError
      ? "border-red-500/70 focus-visible:ring-2 focus-visible:ring-red-500/30"
      : "border-border focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
  }`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={type === "income" ? t('finance.modalIncomeTitle') : t('finance.modalExpenseTitle')}
      bodyClassName="p-5 sm:p-6"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-md border border-red-500/30 bg-red-50 p-3 text-xs font-medium text-red-700 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Type toggle */}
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
            + {t('status.income')}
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
            - {t('status.expense')}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>
              {t('common.category')} *
            </label>
            <Select
              value={category}
              onValueChange={(value) => {
                const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
                const selectedCategory = categories.find((candidate) => candidate === value);
                if (selectedCategory) setCategory(selectedCategory);
              }}
            >
              <SelectTrigger className="h-10 w-full border-border bg-background text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-border bg-popover text-popover-foreground">
                {(type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                  <SelectItem key={c} value={c} className="focus:bg-accent focus:text-accent-foreground">
                  {translateCategory(c)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className={labelClass}>
              {t('common.amount')} ({t('common.currency')}) *
            </label>
            <Input
              type="number"
              min={100}
              step={1000}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value === "" ? "" : Number(e.target.value))}
              placeholder="100000"
              className={inputClass()}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>
            {t('common.date')} *
          </label>
          <Input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={inputClass()}
          />
        </div>

        <div>
          <label className={labelClass}>
            {t('common.description')} *
          </label>
          <Input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="..."
            className={inputClass()}
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            className="border-border bg-transparent text-foreground shadow-none hover:bg-muted"
            onClick={onClose}
          >
            {t('common.cancel')}
          </Button>
          <Button type="submit">
            {t('common.save')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
