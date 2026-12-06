import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Hotel,
  Lock,
  Phone,
  ShieldCheck,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import { BookingStateService } from '@/services/bookingState';
import { useTheme } from '@/theme';
import { LANGUAGES, useTranslation } from '@/i18n';
import { useRegister } from '@/hooks/api';
import { extractApiErrorMessage } from '@/lib/axios';
import { extractPhoneDigits, formatUzPhoneInput, isCompleteUzPhone, normalizePhoneForApi } from '@/lib/phone';
import { useToast } from '@/hooks/useToast';
import axios from 'axios';

function formatRegisterError(err: unknown, t: (key: string) => string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      const record = data as Record<string, unknown>;
      const localized: string[] = [];

      const mapFieldMessage = (field: string, rawText: string): string => {
        const lower = rawText.toLowerCase();
        if (field === 'username') {
          if (lower.includes('already exists') || lower.includes('unique')) {
            return t('register.usernameExists');
          }
          if (lower.includes('valid username') || lower.includes('letters, digits')) {
            return t('register.usernameInvalid');
          }
        }
        if (field === 'phone') {
          if (lower.includes('already exists') || lower.includes('unique')) {
            return t('register.phoneExists');
          }
          if (lower.includes('more than 15 characters') || lower.includes('max_length')) {
            return t('register.phoneTooLong');
          }
        }
        if (field === 'email') {
          if (lower.includes('already exists') || lower.includes('unique')) {
            return t('register.emailExists');
          }
          if (lower.includes('valid email')) {
            return t('register.emailInvalid');
          }
        }
        if (field === 'password' || field === 'password_confirm') {
          if (lower.includes('too common')) {
            return t('register.passwordTooCommon');
          }
        }
        return field === 'non_field_errors' ? rawText : `${field}: ${rawText}`;
      };

      for (const [field, val] of Object.entries(record)) {
        if (Array.isArray(val) && val.length > 0) {
          localized.push(mapFieldMessage(field, val.map(String).join(', ')));
        } else if (typeof val === 'string' && val.trim()) {
          localized.push(mapFieldMessage(field, val));
        }
      }

      if (localized.length > 0) {
        return localized.join(' ');
      }
    }
  }

  return extractApiErrorMessage(err, t('register.unexpected'));
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const { t, locale, setLocale } = useTranslation();
  const { error: toastError } = useToast();
  const registerMutation = useRegister();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const pendingBooking = BookingStateService.getPendingBooking();
  const fromBooking = Boolean(location.state?.fromBooking || pendingBooking);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhone(formatUzPhoneInput(e.target.value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || registerMutation.isPending) return;
    setError('');

    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const cleanUsername = username.trim();
    const cleanEmail = email.trim();
    const phoneDigits = extractPhoneDigits(phone);

    if (!cleanFirst) {
      setError(t('register.nameRequired'));
      return;
    }

    if (!cleanLast) {
      setError(t('register.lastNameRequired'));
      return;
    }

    if (!isCompleteUzPhone(phone)) {
      setError(t('register.phoneRequired'));
      return;
    }

    if (cleanUsername && !/^[\w.@+-]{1,150}$/.test(cleanUsername)) {
      setError(t('register.usernameInvalid'));
      return;
    }

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(t('register.emailInvalid'));
      return;
    }

    if (password.length < 6) {
      setError(t('register.passwordShort'));
      return;
    }

    if (password !== confirmPassword) {
      setError(t('register.passwordMismatch'));
      return;
    }

    setLoading(true);

    try {
      const derivedUsername =
        cleanUsername || `guest_${phoneDigits.slice(-9)}`;

      await registerMutation.mutateAsync({
        username: derivedUsername,
        email: cleanEmail || undefined,
        first_name: cleanFirst,
        last_name: cleanLast,
        phone: normalizePhoneForApi(phone),
        password,
        password_confirm: confirmPassword,
      });

      if (fromBooking) {
        navigate('/', { replace: true, state: { resumeBooking: true } });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      const msg = formatRegisterError(err, t);
      setError(msg);
      toastError(msg);
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#f7f7f5] text-neutral-900 transition-colors duration-200 dark:bg-[#090c0f] dark:text-neutral-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70 dark:opacity-100"
        style={{
          backgroundImage:
            "linear-gradient(rgba(120,120,120,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(120,120,120,0.08) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-24 h-72 w-72 -translate-x-1/2 rounded-full bg-neutral-300/40 blur-[100px] dark:bg-white/5"
      />
      {/* Top Bar */}
      <header className="relative z-20 border-b border-neutral-200 bg-white/85 backdrop-blur-md dark:border-neutral-800/90 dark:bg-[#090c0f]/90 sticky top-0">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-black dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t('register.back')}</span>
          </Link>

          <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight text-neutral-900 dark:text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-900 text-white shadow-sm dark:bg-white dark:text-neutral-900">
              <Hotel className="h-4.5 w-4.5" />
            </span>
            <span className="font-serif text-lg tracking-normal">Origin Hotel</span>
          </Link>

          <div className="flex items-center gap-1.5">
            <select
              aria-label={t('common.language')}
              value={locale}
              onChange={(event) => {
                const language = LANGUAGES.find((item) => item.code === event.target.value);
                if (language) setLocale(language.code);
              }}
              className="h-9 rounded-lg border border-neutral-200 bg-white px-2 text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
            >
              {LANGUAGES.map((language) => <option key={language.code} value={language.code}>{language.label}</option>)}
            </select>
            <button
              type="button"
              onClick={() => toggleTheme()}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white"
              aria-label={isDark ? t('common.lightMode') : t('common.darkMode')}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to="/login"
              state={{ fromBooking }}
              className="rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-900 underline-offset-4 hover:bg-neutral-100 hover:underline dark:text-white dark:hover:bg-neutral-900 sm:text-sm"
            >
              {t('nav.login')}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Form Container */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-5 sm:px-6 sm:py-8">
        <div className="w-full max-w-[620px]">
          {/* Card */}
          <div className="relative rounded-2xl border border-neutral-200/90 bg-white/95 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.12)] backdrop-blur-sm before:pointer-events-none before:absolute before:left-8 before:right-8 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-neutral-400 before:to-transparent dark:border-neutral-800 dark:bg-[#12161a]/95 dark:shadow-[0_24px_80px_rgba(0,0,0,0.35)] sm:p-6">
            <div className="mb-5">
              <div className="mb-5 flex items-center gap-2" aria-label={t('register.stepLabel')}>
                <div className="flex h-7 min-w-7 items-center justify-center rounded-full bg-neutral-900 px-2 text-[11px] font-bold text-white dark:bg-white dark:text-neutral-900">
                  1
                </div>
                <span className="text-xs font-semibold text-neutral-900 dark:text-white">{t('register.createAccount')}</span>
                <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
                <div className="flex h-7 min-w-7 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 px-2 text-[11px] font-bold text-neutral-400 dark:border-neutral-700 dark:bg-neutral-900">
                  2
                </div>
                <span className="text-xs font-medium text-neutral-400">{t('register.finishBooking')}</span>
              </div>
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-900 text-white shadow-[0_8px_18px_rgba(23,23,23,0.16)] dark:bg-white dark:text-neutral-900">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="font-serif text-2xl font-semibold tracking-tight text-neutral-900 dark:text-white sm:text-3xl">
                    {t('register.title')}
                  </h1>
                  <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                    {t('register.subtitle')}
                  </p>
                </div>
              </div>

              {fromBooking && (
                <div className="mt-4 flex items-start gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 text-xs leading-5 text-neutral-700 dark:border-neutral-700/80 dark:bg-neutral-900/80 dark:text-neutral-300">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-900">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-neutral-900 dark:text-white">{t('register.bookingSaved')}</p>
                    <p className="mt-0.5">{t('register.bookingContinue')}</p>
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Ism & Familiya (2 ustun) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-first-name"
                    className="mb-1.5 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                  >
                    {t('register.firstName')} *
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                    <input
                      id="reg-first-name"
                      type="text"
                      autoComplete="given-name"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Jasur"
                      className="h-12 w-full rounded-lg border border-neutral-200 bg-white pl-9 pr-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-3 focus:ring-neutral-900/10 dark:border-neutral-700 dark:bg-[#11161a] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-white dark:focus:ring-white/10"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-last-name"
                    className="mb-1.5 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                  >
                    {t('register.lastName')} *
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                    <input
                      id="reg-last-name"
                      type="text"
                      autoComplete="family-name"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Aliyev"
                      className="h-12 w-full rounded-lg border border-neutral-200 bg-white pl-9 pr-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-3 focus:ring-neutral-900/10 dark:border-neutral-700 dark:bg-[#11161a] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-white dark:focus:ring-white/10"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Telefon raqami */}
              <div>
                <label
                  htmlFor="reg-phone"
                  className="mb-1.5 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                >
                  {t('register.phone')} *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    id="reg-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder="+998 90 123 45 67"
                    className="h-12 w-full rounded-lg border border-neutral-200 bg-white pl-9 pr-3 text-sm font-medium tracking-wide text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-3 focus:ring-neutral-900/10 dark:border-neutral-700 dark:bg-[#11161a] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-white dark:focus:ring-white/10"
                    required
                  />
                </div>
              </div>

              {/* Username & Email */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-username"
                    className="mb-1.5 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                    <input
                      id="reg-username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="jasur_01"
                      className="h-12 w-full rounded-lg border border-neutral-200 bg-white pl-9 pr-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-3 focus:ring-neutral-900/10 dark:border-neutral-700 dark:bg-[#11161a] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-white dark:focus:ring-white/10"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="reg-email"
                    className="mb-1.5 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                  >
                    Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jasur@mail.uz"
                    className="h-12 w-full rounded-lg border border-neutral-200 bg-white px-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-3 focus:ring-neutral-900/10 dark:border-neutral-700 dark:bg-[#11161a] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-white dark:focus:ring-white/10"
                  />
                </div>
              </div>

              {/* Parol */}
              <div>
                <label
                  htmlFor="reg-password"
                  className="mb-1.5 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                >
                  {t('register.password')} *
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('register.passwordHint')}
                    className="h-12 w-full rounded-lg border border-neutral-200 bg-white pl-9 pr-10 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-3 focus:ring-neutral-900/10 dark:border-neutral-700 dark:bg-[#11161a] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-white dark:focus:ring-white/10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                    aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Parolni tasdiqlash */}
              <div>
                <label
                  htmlFor="reg-confirm-password"
                  className="mb-1.5 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                >
                  {t('register.confirmPassword')} *
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    id="reg-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t('register.passwordAgain')}
                    className="h-12 w-full rounded-lg border border-neutral-200 bg-white pl-9 pr-10 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-3 focus:ring-neutral-900/10 dark:border-neutral-700 dark:bg-[#11161a] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-white dark:focus:ring-white/10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                    aria-label={showConfirmPassword ? t('login.hidePassword') : t('login.showPassword')}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Xatolik xabari */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700 dark:border-red-900/70 dark:bg-red-950/30 dark:text-red-300"
                >
                  <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                  <span>{error}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-neutral-900 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-neutral-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                {loading ? t('register.loading') : t('register.title')}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            {/* Login Link */}
            <div className="mt-6 border-t border-neutral-200 pt-4 text-center text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
              {t('register.hasAccount')}{' '}
              <Link
                to="/login"
                state={{ fromBooking }}
                className="font-medium text-neutral-900 underline-offset-4 hover:underline dark:text-white"
              >
                {t('nav.login')}
              </Link>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-center gap-2 text-center text-xs text-neutral-400 dark:text-neutral-500">
            <ShieldCheck className="h-4 w-4" />
            <span>{t('register.privacy')}</span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 py-3 text-center text-[11px] text-neutral-400 dark:text-neutral-600">
        {t('landing.public.rights')}
      </footer>
    </div>
  );
}
