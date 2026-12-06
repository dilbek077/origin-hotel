import { useEffect, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { ThemeProvider } from "@/theme";
import { LanguageProvider } from "@/i18n";
import { useAuthStore } from "@/store/authStore";
import { useProfile } from "@/hooks/api/useAuth";

function AuthHydrator({ children }: { children: ReactNode }) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const setHydrated = useAuthStore((s) => s.setHydrated);
  const logout = useAuthStore((s) => s.logout);

  const shouldFetchProfile = Boolean(accessToken) && !user;
  const { isSuccess, isError } = useProfile(shouldFetchProfile);

  useEffect(() => {
    if (!accessToken) {
      if (!isHydrated) setHydrated(true);
      return;
    }

    if (user || isSuccess) {
      if (!isHydrated) setHydrated(true);
      return;
    }

    if (isError) {
      logout();
    }
  }, [accessToken, user, isSuccess, isError, isHydrated, setHydrated, logout]);

  return <>{children}</>;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <AuthHydrator>{children}</AuthHydrator>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
