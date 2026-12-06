import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getPostLoginPath } from '@/services/authNavigation';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Headset,
  Hotel,
  LockKeyhole,
  Moon,
  ShieldCheck,
  Star,
  Sun,
  UserRound,
} from 'lucide-react';
import { LANGUAGES, useTranslation } from '@/i18n';
import { MOCK_USERS, authenticateMockUser, storeUserSession, type MockUser } from '@/services/mockAuth';
import { BookingStateService } from '@/services/bookingState';
import { useTheme } from '@/theme';
import { useToast } from '@/hooks/useToast';

const HERO_IMAGE = '/origin-hotel-hero.jpg';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { success: toastSuccess, error: toastError } = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => {
    const saved = localStorage.getItem('remember_user');
    return saved === 'true';
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [languageMenuClosing, setLanguageMenuClosing] = useState(false);
  const languageMenuRef = useRef<HTMLDivElement>(null);
  const languageMenuTimer = useRef<number | null>(null);
  const { t, locale, setLocale } = useTranslation();
  const { isDark, toggleTheme } = useTheme();

  const pendingBooking = BookingStateService.getPendingBooking();
  const fromBooking = Boolean(location.state?.fromBooking || pendingBooking);

  useEffect(() => {
    if (rememberMe) {
      const savedUsername = localStorage.getItem('saved_username');
      if (savedUsername) setUsername(savedUsername);
    }
  }, [rememberMe]);

  const closeLanguageMenu = useCallback(() => {
    if (languageMenuTimer.current !== null) return;
    setLanguageMenuClosing(true);
    languageMenuTimer.current = window.setTimeout(() => {
      setLanguageMenuOpen(false);
      setLanguageMenuClosing(false);
      languageMenuTimer.current = null;
    }, 160);
  }, []);

  useEffect(() => {
    if (!languageMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (!languageMenuRef.current?.contains(event.target as Node)) closeLanguageMenu();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeLanguageMenu();
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [languageMenuOpen, closeLanguageMenu]);

  useEffect(() => () => {
    if (languageMenuTimer.current !== null) window.clearTimeout(languageMenuTimer.current);
  }, []);

  const fillCredentials = (user: MockUser) => {
    setUsername(user.username);
    setPassword(user.password);
    setError('');
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!username.trim() || !password.trim()) {
      const msg = t('login.empty');
      setError(msg);
      toastError(msg);
      return;
    }

    setLoading(true);
    try {
      const user = authenticateMockUser(username, password);

      if (!user) {
        const msg = t('login.invalid');
        setError(msg);
        toastError(msg);
        return;
      }

      if (rememberMe) {
        localStorage.setItem('remember_user', 'true');
        localStorage.setItem('saved_username', username.trim());
      } else {
        localStorage.removeItem('remember_user');
        localStorage.removeItem('saved_username');
      }

      storeUserSession(user);

      toastSuccess(t('login.welcome'), `${user.name} (${user.roleName})`);

      if (user.role === 'GUEST') {
        navigate(
          fromBooking ? '/' : getPostLoginPath(user.role, location.state?.from),
          fromBooking ? { replace: true, state: { resumeBooking: true } } : { replace: true },
        );
      } else {
        BookingStateService.clearPendingBooking();
        navigate(getPostLoginPath(user.role, location.state?.from), { replace: true });
      }
    } catch {
      const msg = t('login.failed');
      setError(msg);
      toastError(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = `h-12 w-full rounded-lg border pl-11 pr-4 text-sm outline-none transition focus:border-[#c8a15a] focus:ring-2 focus:ring-[#c8a15a]/20 ${
    isDark
      ? 'border-[#303a3e] bg-[#10181d] text-white placeholder:text-slate-500'
      : 'border-[#ddd7cb] bg-white text-slate-900 placeholder:text-slate-400'
  }`;

  return (
    <main className={`hotel-login login-page-enter min-h-screen transition-colors duration-300 md:grid md:grid-cols-2 xl:grid-cols-[56%_44%] ${isDark ? 'bg-[#0d1418]' : 'bg-[#f4f1e9]'}`}>
      <section className="relative flex min-h-[340px] flex-col justify-between overflow-hidden bg-[#111820] px-7 py-7 text-white sm:min-h-[400px] sm:px-12 sm:py-10 md:min-h-screen md:px-8 md:py-12 lg:px-14 xl:px-16">
        <img
          src={HERO_IMAGE}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-black/50 via-slate-950/20 to-black/65" />
        <div className="absolute -top-28 -right-20 h-96 w-96 rounded-full bg-[#c8a15a]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-20 -left-28 h-80 w-80 rounded-full bg-[#f4d28a]/10 blur-3xl pointer-events-none" />
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,0.7)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.7)_1px,transparent_1px)] [background-size:44px_44px] pointer-events-none" />

        <a href="/" className="relative z-10 inline-flex w-fit items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#11263d]">
            <Hotel className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-lg font-semibold leading-tight">Origin Hotel</span>
            <span className="mt-1 block text-[9px] tracking-[0.24em] text-white/75">
              {t('landing.tagline').toLocaleUpperCase()}
            </span>
          </span>
        </a>

        <div className="relative z-10 my-10 max-w-lg md:my-0 md:py-12">
          <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl xl:text-5xl">
            {t('login.welcome')}
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-6 text-white/85 sm:text-base">
            {t('login.subtitle')}
          </p>
        </div>

        <div className="relative z-10 grid max-w-xl grid-cols-3 divide-x divide-white/20">
          {[
            { icon: ShieldCheck, label: t('login.feature.security') },
            { icon: Headset, label: t('login.feature.support') },
            { icon: Star, label: t('login.feature.quality') },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex flex-col gap-2 px-3 first:pl-0 sm:px-5">
              <Icon className="h-5 w-5 text-white/90" strokeWidth={1.7} />
              <span className="text-xs leading-4 text-white/85">{label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={`relative flex min-h-[620px] items-center justify-center px-5 py-14 sm:px-10 md:min-h-screen md:px-6 lg:px-12 ${isDark ? 'bg-[#0d1418]' : 'bg-[#f7f5ef]'}`}>
        <div className="absolute right-6 top-6 flex items-center gap-2 sm:right-10 sm:top-8">
          <button
            type="button"
            onClick={(event) => toggleTheme({ x: event.clientX, y: event.clientY })}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
              isDark
                ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                : 'border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
            aria-label={isDark ? t('common.lightMode') : t('common.darkMode')}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <div ref={languageMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                if (languageMenuOpen && !languageMenuClosing) {
                  closeLanguageMenu();
                  return;
                }
                if (languageMenuTimer.current !== null) {
                  window.clearTimeout(languageMenuTimer.current);
                  languageMenuTimer.current = null;
                }
                setLanguageMenuClosing(false);
                setLanguageMenuOpen(true);
              }}
              aria-label={t('common.language')}
              aria-haspopup="listbox"
              aria-expanded={languageMenuOpen && !languageMenuClosing}
              className={`flex h-9 items-center gap-2 rounded-lg border px-2.5 text-xs outline-none transition focus-visible:ring-2 focus-visible:ring-[#c8a15a] ${
                isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>{LANGUAGES.find((language) => language.code === locale)?.label}</span>
              <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${
                languageMenuOpen && !languageMenuClosing ? 'rotate-180' : ''
              }`} />
            </button>
            {languageMenuOpen && (
              <div
                role="listbox"
                aria-label={t('common.language')}
                data-state={languageMenuClosing ? 'closing' : 'open'}
                className={`language-menu absolute right-0 top-full z-50 mt-2 w-40 overflow-hidden rounded-lg border p-1 shadow-lg ${
                  isDark
                    ? 'border-slate-700 bg-slate-900 text-slate-100'
                    : 'border-slate-200 bg-white text-slate-800'
                }`}
              >
                {LANGUAGES.map((language) => {
                  const isSelected = language.code === locale;
                  return (
                    <button
                      key={language.code}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        setLocale(language.code);
                        closeLanguageMenu();
                      }}
                      className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition ${
                        isSelected
                          ? isDark
                            ? 'bg-[#c8a15a]/20 font-medium text-[#f4d28a]'
                            : 'bg-[#c8a15a] font-medium text-[#172016]'
                          : isDark
                            ? 'text-slate-300 hover:bg-slate-800'
                            : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {language.label}
                      {isSelected && <Check className="h-4 w-4" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="w-full max-w-md pt-8">
          <div className={`rounded-2xl border p-6 shadow-[0_12px_40px_rgba(15,35,64,0.07)] sm:p-8 ${
            isDark ? 'border-[#263138] bg-[#151e23]' : 'border-[#e7e0d3] bg-white'
          }`}>
            <div className="mb-7">
              <h2 className={`font-serif text-2xl font-semibold sm:text-[28px] ${
                isDark ? 'text-white' : 'text-[#17283d]'
              }`}>
                {t('nav.login')}
              </h2>
              <p className={`mt-2 text-sm leading-5 ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}>
                {t('login.brandText')}
              </p>
            </div>

            {fromBooking && (
              <div className={`mb-5 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed ${
                isDark
                  ? 'border-[#303a3e] bg-[#10181d] text-slate-300'
                  : 'border-[#ddd7cb] bg-[#fbf9f5] text-slate-700'
              }`}>
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#c8a15a]" />
                <span>
                  {t('login.bookingContinue')}
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <label
                  htmlFor="username"
                  className={`mb-2 block text-xs font-medium ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  {t('login.username')}
                </label>
                <div className="relative">
                  <UserRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder={t('login.username')}
                    aria-invalid={Boolean(error)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className={`mb-2 block text-xs font-medium ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  {t('login.password')}
                </label>
                <div className="relative">
                  <LockKeyhole className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="••••••••"
                    aria-invalid={Boolean(error)}
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#c8a15a] focus:ring-[#c8a15a]"
                  />
                  <span className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    Eslab qolish
                  </span>
                </label>
                <Link
                  to="/forgot-password"
                  className={`text-sm font-medium underline-offset-2 hover:underline ${
                    isDark ? 'text-[#c8a15a]' : 'text-[#a77b32]'
                  }`}
                >
                  Parolni unutdingizmi?
                </Link>
              </div>

              {error && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#c8a15a] px-4 text-sm font-semibold text-[#172016] transition hover:bg-[#d6b36a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8a15a] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? `${t('login.submit')}...` : t('login.submit')}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className={`mt-5 border-t pt-4 text-center text-xs ${
              isDark ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'
            }`}>
              Hisobingiz yo‘qmi?{' '}
              <Link
                to="/register"
                state={{ fromBooking }}
                className={`font-semibold underline-offset-4 hover:underline ${
                  isDark ? 'text-[#f4d28a]' : 'text-[#a77b32]'
                }`}
              >
                Ro‘yxatdan o‘tish
              </Link>
            </div>

            <details className={`mt-6 border-t pt-4 ${
              isDark ? 'border-slate-800' : 'border-slate-100'
            }`}>
              <summary className={`cursor-pointer list-none text-center text-xs ${
                isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800'
              }`}>
                {t('login.demo')}
              </summary>
              <div className="mt-3 space-y-2">
                {MOCK_USERS.map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => fillCredentials(user)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                      isDark
                        ? 'border-slate-700 text-slate-200 hover:border-[#c8a15a] hover:bg-[#c8a15a]/10'
                        : 'border-slate-200 text-slate-700 hover:border-[#c8a15a] hover:bg-[#c8a15a]/10'
                    }`}
                  >
                    <span>
                      <span className="block font-medium">{user.name}</span>
                      <span className="mt-0.5 block text-slate-500">
                        @{user.username} · {user.roleName}
                      </span>
                    </span>
                    <span className="font-medium text-[#a77b32] dark:text-[#d6b36a]">{t('login.submit')}</span>
                  </button>
                ))}
              </div>
            </details>
          </div>

          <p className={`mt-6 text-center text-xs ${
            isDark ? 'text-slate-600' : 'text-slate-400'
          }`}>
            © 2026 Origin Hotel
          </p>
        </div>
      </section>
    </main>
  );
}