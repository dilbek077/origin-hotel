import { useState, useEffect } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Plus,
  Minus,
  Trash2,
  Calendar,
} from "lucide-react";
import type { Transaction } from "@/types/finance";
import { StorageService } from "@/services/storage";
import TransactionModal from "@/components/finance/TransactionModal";
import { ConfirmActionModal } from "@/components/common/ConfirmActionModal";
import { translateFinanceDescription, useTranslation } from '@/i18n';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SimpleResponsiveTable } from "@/components/ui/ResponsiveTable";

export default function Finance() {
  const { t, locale, translateCategory } = useTranslation();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activeTab, setActiveTab] = useState<"all" | "income" | "expense">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<"income" | "expense">("income");
  const [deleteTransactionId, setDeleteTransactionId] = useState<number | null>(null);

  const loadTransactions = () => {
    setTransactions(StorageService.getTransactions());
  };

  useEffect(() => {
    loadTransactions();
    const handleStorageChange = () => loadTransactions();
    window.addEventListener("origin-hotel-storage-change", handleStorageChange);
    return () => window.removeEventListener("origin-hotel-storage-change", handleStorageChange);
  }, []);

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const netProfit = totalIncome - totalExpense;

  const formatCurrency = (amount: number) =>
    Math.abs(amount).toLocaleString(locale) + " " + t("common.currency");

  const handleOpenAdd = (type: "income" | "expense") => {
    setModalType(type);
    setModalOpen(true);
  };

  const handleSave = (data: Omit<Transaction, "id">) => {
    return StorageService.addTransaction(data);
  };

  const handleDelete = (id: number) => {
    setDeleteTransactionId(id);
  };

  const confirmDeleteTransaction = () => {
    if (deleteTransactionId === null) return;
    StorageService.deleteTransaction(deleteTransactionId);
    setDeleteTransactionId(null);
  };

  const filtered = transactions.filter((tItem) => {
    if (activeTab === "all") return true;
    return tItem.type === activeTab;
  });

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <div className="min-h-screen space-y-6 bg-background p-6 text-foreground">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[2.1rem] font-bold tracking-tight text-foreground">
            {t('nav.finance')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('finance.subtitle')}
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:gap-3">
          <Button
            type="button"
            onClick={() => handleOpenAdd("income")}
            className="w-full sm:w-auto"
          >
            <Plus size={16} />
            <span>{t("finance.modalIncomeTitle")}</span>
          </Button>
          <Button
            type="button"
            onClick={() => handleOpenAdd("expense")}
            className="w-full sm:w-auto"
          >
            <Minus size={16} />
            <span>{t("finance.modalExpenseTitle")}</span>
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Jami daromad */}
        <div className="group min-h-40 rounded-xl border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-muted-foreground">{t("finance.incomeTotalShort")}</p>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 transition-transform duration-200 group-hover:-translate-y-0.5 dark:text-emerald-400">
              <ArrowDownLeft className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-5 min-w-0">
            <p className="whitespace-nowrap text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">{formatCurrency(totalIncome)}</p>
            <span className="mt-2 inline-flex items-center gap-2 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-foreground/40" />
              {t("finance.operationCount").replace("{n}", String(transactions.filter((tItem) => tItem.type === "income").length))}
            </span>
          </div>
        </div>

        {/* Jami xarajat */}
        <div className="group min-h-40 rounded-xl border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-muted-foreground">{t("finance.expenseTotalShort")}</p>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-700 transition-transform duration-200 group-hover:-translate-y-0.5 dark:text-red-400">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-5 min-w-0">
            <p className="whitespace-nowrap text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">{formatCurrency(totalExpense)}</p>
            <span className="mt-2 inline-flex items-center gap-2 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-foreground/40" />
              {t("finance.operationCount").replace("{n}", String(transactions.filter((tItem) => tItem.type === "expense").length))}
            </span>
          </div>
        </div>

        {/* Sof foyda */}
        <div className="group min-h-40 rounded-xl border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-muted-foreground">{t('finance.netProfit')}</p>
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-transform duration-200 group-hover:-translate-y-0.5 ${
              netProfit >= 0
                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400"
            }`}>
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

      {/* Tabs + Table Container */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        {/* Filter Tabs */}
        <div className="p-4 sm:p-5">
          <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted p-1">
            <button
              onClick={() => setActiveTab("all")}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === "all"
                  ? "border border-border bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t('finance.tabAll')} ({transactions.length})
            </button>
            <button
              onClick={() => setActiveTab("income")}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === "income"
                  ? "border border-border bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t('finance.tabIncome')}
            </button>
            <button
              onClick={() => setActiveTab("expense")}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === "expense"
                  ? "border border-border bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t('finance.tabExpense')}
            </button>
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden p-4 space-y-3">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
              <div className="text-4xl">📋</div>
              <p className="font-medium">{t('rooms.notFound')}</p>
            </div>
          ) : (
            filtered.map((row, idx) => (
              <Card key={row.id} className="border-border bg-card">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">#{idx + 1}</span>
                    <Badge variant="outline" className="text-xs font-normal text-muted-foreground">
                      <span className={row.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                        {row.type === "income" ? "+" : "–"}
                      </span>
                      {row.type === "income" ? t('status.income') : t('status.expense')}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">{t('common.date')}</p>
                      <p className="font-medium text-foreground whitespace-nowrap">
                        <Calendar className="w-3 h-3 inline text-muted-foreground shrink-0 mr-1" />
                        {formatDate(row.date)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">{t('common.category')}</p>
                      <p className="font-bold text-foreground">{translateCategory(row.category)}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-muted-foreground">{t('common.description')}</p>
                      <p className="font-medium text-foreground truncate">{translateFinanceDescription(row.description, locale)}</p>
                    </div>
                    <div className="col-span-2 flex items-center justify-between pt-2 border-t border-border/50">
                      <span className="font-semibold text-foreground">
                        <span className={row.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                          {row.type === "income" ? "+" : "–"}
                        </span>{" "}
                        {formatCurrency(row.amount)}
                      </span>
                      <button
                        onClick={() => handleDelete(row.id)}
                        title={t('common.delete')}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block">
          <SimpleResponsiveTable>
            <table className="w-full text-sm min-w-[820px]">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left text-xs font-medium text-muted-foreground">
                  <th className="px-6 py-4 font-medium">{t("finance.number")}</th>
                  <th className="px-6 py-4 font-medium">{t('common.date')}</th>
                  <th className="px-6 py-4 font-medium">{t('common.type')}</th>
                  <th className="px-6 py-4 font-medium">{t('common.category')}</th>
                  <th className="px-6 py-4 font-medium">{t('common.description')}</th>
                  <th className="px-6 py-4 font-medium text-right">{t('common.amount')}</th>
                  <th className="px-6 py-4 font-medium text-center">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-muted-foreground">
                      {t('rooms.notFound')}
                    </td>
                  </tr>
                ) : (
                  filtered.map((row, idx) => (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-muted/50"
                    >
                      <td className="px-6 py-4 text-xs font-normal text-muted-foreground">{idx + 1}</td>
                      <td className="whitespace-nowrap px-6 py-4 text-xs font-medium text-foreground">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span>{formatDate(row.date)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center rounded-full border border-border bg-muted px-3 py-0.5 text-xs font-medium text-muted-foreground">
                          <span className={row.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                            {row.type === "income" ? "+" : "–"}
                          </span>
                          {row.type === "income" ? t('status.income') : t('status.expense')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-foreground">
                        {translateCategory(row.category)}
                      </td>
                      <td className="max-w-xs truncate px-6 py-4 text-sm text-muted-foreground">
                        {translateFinanceDescription(row.description, locale)}
                      </td>
                      <td className="px-6 py-4 text-right font-medium text-sm whitespace-nowrap">
                        <span className="font-semibold text-foreground">
                          <span className={row.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                            {row.type === "income" ? "+" : "–"}
                          </span>{" "}
                          {formatCurrency(row.amount)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleDelete(row.id)}
                          title={t('common.delete')}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* Add Income/Expense Modal */}
      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        defaultType={modalType}
      />
      <ConfirmActionModal
        isOpen={deleteTransactionId !== null}
        title={t('common.delete')}
        description={t('finance.deleteConfirm')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('common.delete')}
        onClose={() => setDeleteTransactionId(null)}
        onConfirm={confirmDeleteTransaction}
      />
    </div>
  );
}