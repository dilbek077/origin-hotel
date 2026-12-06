import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Plus,
  Minus,
  Trash2,
  Calendar,
} from "lucide-react";
import type { FinanceTransactionCreateRequest, TransactionTypeEnum } from "@/types/api";
import { toNumeric } from "@/lib/mappers";
import {
  useCreateFinanceTransaction,
  useDeleteFinanceTransaction,
  useFinanceCategories,
  useFinanceSummary,
  useFinanceTransactions,
} from "@/hooks/api";
import TransactionModal from "@/components/finance/TransactionModal";
import { ConfirmActionModal } from "@/components/common/ConfirmActionModal";
import { useTranslation } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SimpleResponsiveTable } from "@/components/ui/ResponsiveTable";

export default function Finance() {
  const { t, locale } = useTranslation();
  const { data: transactions = [], isLoading } = useFinanceTransactions();
  const { data: categories = [] } = useFinanceCategories();
  const { data: summary } = useFinanceSummary();
  const createTransaction = useCreateFinanceTransaction();
  const deleteTransaction = useDeleteFinanceTransaction();

  const [activeTab, setActiveTab] = useState<"all" | TransactionTypeEnum>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<TransactionTypeEnum>("income");
  const [deleteTransactionId, setDeleteTransactionId] = useState<number | null>(null);

  const computedIncome = transactions
    .filter((tItem) => tItem.transaction_type === "income")
    .reduce((sum, tItem) => sum + toNumeric(tItem.amount), 0);

  const computedExpense = transactions
    .filter((tItem) => tItem.transaction_type === "expense")
    .reduce((sum, tItem) => sum + toNumeric(tItem.amount), 0);

  const totalIncome =
    summary?.total_income !== undefined ? toNumeric(summary.total_income as string | number) : computedIncome;
  const totalExpense =
    summary?.total_expense !== undefined ? toNumeric(summary.total_expense as string | number) : computedExpense;
  const netProfit =
    summary?.net_profit !== undefined
      ? toNumeric(summary.net_profit as string | number)
      : summary?.balance !== undefined
        ? toNumeric(summary.balance as string | number)
        : totalIncome - totalExpense;

  const formatCurrency = (amount: number) =>
    `${Math.abs(amount).toLocaleString(locale)} ${t("common.currency")}`;

  const handleOpenAdd = (type: TransactionTypeEnum) => {
    setModalType(type);
    setModalOpen(true);
  };

  const handleSave = async (data: FinanceTransactionCreateRequest) => {
    await createTransaction.mutateAsync(data);
  };

  const confirmDeleteTransaction = async () => {
    if (deleteTransactionId === null) return;
    await deleteTransaction.mutateAsync(deleteTransactionId);
    setDeleteTransactionId(null);
  };

  const filtered = transactions.filter((tItem) => {
    if (activeTab === "all") return true;
    return tItem.transaction_type === activeTab;
  });

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });
  };

  return (
    <div className="min-h-screen space-y-6 bg-background p-6 text-foreground">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[2.1rem] font-bold tracking-tight text-foreground">
            {t("nav.finance")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("finance.subtitle")}
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:gap-3">
          <Button type="button" onClick={() => handleOpenAdd("income")} className="w-full sm:w-auto">
            <Plus size={16} />
            <span>{t("finance.modalIncomeTitle")}</span>
          </Button>
          <Button type="button" onClick={() => handleOpenAdd("expense")} className="w-full sm:w-auto">
            <Minus size={16} />
            <span>{t("finance.modalExpenseTitle")}</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="group min-h-40 rounded-xl border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-muted-foreground">{t("finance.incomeTotalShort")}</p>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 transition-transform duration-200 group-hover:-translate-y-0.5 dark:text-emerald-400">
              <ArrowDownLeft className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-5 min-w-0">
            <p className="whitespace-nowrap text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">
              {formatCurrency(totalIncome)}
            </p>
            <span className="mt-2 inline-flex items-center gap-2 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-foreground/40" />
              {t("finance.operationCount").replace(
                "{n}",
                String(transactions.filter((tItem) => tItem.transaction_type === "income").length),
              )}
            </span>
          </div>
        </div>

        <div className="group min-h-40 rounded-xl border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-muted-foreground">{t("finance.expenseTotalShort")}</p>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-700 transition-transform duration-200 group-hover:-translate-y-0.5 dark:text-red-400">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-5 min-w-0">
            <p className="whitespace-nowrap text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">
              {formatCurrency(totalExpense)}
            </p>
            <span className="mt-2 inline-flex items-center gap-2 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-foreground/40" />
              {t("finance.operationCount").replace(
                "{n}",
                String(transactions.filter((tItem) => tItem.transaction_type === "expense").length),
              )}
            </span>
          </div>
        </div>

        <div className="group min-h-40 rounded-xl border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-muted-foreground">{t("finance.netProfit")}</p>
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-transform duration-200 group-hover:-translate-y-0.5 ${
                netProfit >= 0
                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400"
              }`}
            >
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-5 min-w-0">
            <p className="whitespace-nowrap text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">
              {netProfit < 0 ? `–${formatCurrency(Math.abs(netProfit))}` : formatCurrency(netProfit)}
            </p>
            <span className="mt-2 inline-flex items-center gap-2 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-foreground/40" />
              {t("status.income")} − {t("status.expense")}
            </span>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="p-4 sm:p-5">
          <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted p-1">
            <button
              onClick={() => setActiveTab("all")}
              className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                activeTab === "all"
                  ? "border border-border bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("finance.tabAll")} ({transactions.length})
            </button>
            <button
              onClick={() => setActiveTab("income")}
              className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                activeTab === "income"
                  ? "border border-border bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("finance.tabIncome")}
            </button>
            <button
              onClick={() => setActiveTab("expense")}
              className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                activeTab === "expense"
                  ? "border border-border bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("finance.tabExpense")}
            </button>
          </div>
        </div>

        <div className="space-y-3 p-4 md:hidden">
          {isLoading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">Yuklanmoqda...</div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
              <p className="font-medium">{t("rooms.notFound")}</p>
            </div>
          ) : (
            filtered.map((row, idx) => (
              <Card key={row.id} className="border-border bg-card">
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">#{idx + 1}</span>
                    <Badge variant="outline" className="text-xs font-normal text-muted-foreground">
                      <span className={row.transaction_type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                        {row.transaction_type === "income" ? "+" : "–"}
                      </span>
                      {row.transaction_type === "income" ? t("status.income") : t("status.expense")}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">{t("common.date")}</p>
                      <p className="whitespace-nowrap font-medium text-foreground">
                        <Calendar className="mr-1 inline h-3 w-3 shrink-0 text-muted-foreground" />
                        {formatDate(row.date)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">{t("common.category")}</p>
                      <p className="font-bold text-foreground">{row.category_name}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-muted-foreground">{t("common.description")}</p>
                      <p className="truncate font-medium text-foreground">{row.note || "—"}</p>
                    </div>
                    <div className="col-span-2 flex items-center justify-between border-t border-border/50 pt-2">
                      <span className="font-semibold text-foreground">
                        <span className={row.transaction_type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                          {row.transaction_type === "income" ? "+" : "–"}
                        </span>{" "}
                        {formatCurrency(toNumeric(row.amount))}
                      </span>
                      <button
                        onClick={() => setDeleteTransactionId(row.id)}
                        title={t("common.delete")}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <div className="hidden md:block">
          <SimpleResponsiveTable>
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left text-xs font-medium text-muted-foreground">
                  <th className="px-6 py-4 font-medium">{t("finance.number")}</th>
                  <th className="px-6 py-4 font-medium">{t("common.date")}</th>
                  <th className="px-6 py-4 font-medium">{t("common.type")}</th>
                  <th className="px-6 py-4 font-medium">{t("common.category")}</th>
                  <th className="px-6 py-4 font-medium">{t("common.description")}</th>
                  <th className="px-6 py-4 text-right font-medium">{t("common.amount")}</th>
                  <th className="px-6 py-4 text-center font-medium">{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-muted-foreground">
                      Yuklanmoqda...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-muted-foreground">
                      {t("rooms.notFound")}
                    </td>
                  </tr>
                ) : (
                  filtered.map((row, idx) => (
                    <tr key={row.id} className="transition-colors hover:bg-muted/50">
                      <td className="px-6 py-4 text-xs font-normal text-muted-foreground">{idx + 1}</td>
                      <td className="whitespace-nowrap px-6 py-4 text-xs font-medium text-foreground">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span>{formatDate(row.date)}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className="inline-flex items-center rounded-full border border-border bg-muted px-3 py-0.5 text-xs font-medium text-muted-foreground">
                          <span className={row.transaction_type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                            {row.transaction_type === "income" ? "+" : "–"}
                          </span>
                          {row.transaction_type === "income" ? t("status.income") : t("status.expense")}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-foreground">
                        {row.category_name}
                      </td>
                      <td className="max-w-xs truncate px-6 py-4 text-sm text-muted-foreground">
                        {row.note || "—"}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                        <span className="font-semibold text-foreground">
                          <span className={row.transaction_type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                            {row.transaction_type === "income" ? "+" : "–"}
                          </span>{" "}
                          {formatCurrency(toNumeric(row.amount))}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => setDeleteTransactionId(row.id)}
                          title={t("common.delete")}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </SimpleResponsiveTable>
        </div>
      </div>

      {modalOpen && (
        <TransactionModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
          categories={categories}
          defaultType={modalType}
        />
      )}
      <ConfirmActionModal
        isOpen={deleteTransactionId !== null}
        title={t("common.delete")}
        description={t("finance.deleteConfirm")}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("common.delete")}
        onClose={() => setDeleteTransactionId(null)}
        onConfirm={confirmDeleteTransaction}
      />
    </div>
  );
}
