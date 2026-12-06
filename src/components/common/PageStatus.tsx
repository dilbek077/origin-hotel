import { useTranslation } from "@/i18n";

const loadingMessageKeys: Record<string, string> = {
  'Dashboard yuklanmoqda...': 'route.loading.dashboard',
  'Xonalar yuklanmoqda...': 'route.loading.rooms',
  'Mehmonlar yuklanmoqda...': 'route.loading.guests',
  'Bronlar yuklanmoqda...': 'route.loading.bookings',
  'Kelish-ketish ro‘yxati yuklanmoqda...': 'route.loading.schedule',
  'Moliya yuklanmoqda...': 'route.loading.finance',
  'Hisobotlar yuklanmoqda...': 'route.loading.reports',
  'Profil yuklanmoqda...': 'route.loading.profile',
  'Sozlamalar yuklanmoqda...': 'route.loading.settings',
};

// Sahifa yuklanayotganda ko'rsatiladigan spinner
export function PageLoading({ message }: { message?: string }) {
  const { t } = useTranslation();
  const messageKey = message ? loadingMessageKeys[message] : undefined;
  const loadingMessage = messageKey ? t(messageKey) : message ?? t("common.loading");
  return (
    <div className="flex min-h-screen items-center justify-center bg-transparent">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
        <p className="text-sm font-medium text-gray-500 dark:text-slate-400">{loadingMessage}</p>
      </div>
    </div>
  );
}

// Route xatosi bo'lganda ko'rsatiladigan sahifa
export function RouteError() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <div className="max-w-md rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <h1 className="mb-2 text-3xl font-black text-red-500">{t("common.error")}</h1>
        <p className="mb-6 text-sm text-gray-600 dark:text-slate-300">
          {t("common.routeErrorDescription")}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="cursor-pointer rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          {t("common.reload")}
        </button>
      </div>
    </div>
  );
}
