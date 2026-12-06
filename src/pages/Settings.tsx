import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Bell,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  CreditCard,
  Key,
  Mail,
  Moon,
  Palette,
  Phone,
  Save,
  Shield,
  Sun,
  User,
} from 'lucide-react';
import { useTheme } from '@/theme';
import { LANGUAGES, useTranslation } from '@/i18n';
import { NOTIFICATION_SETTINGS_CHANGED, readNotificationSettings } from '@/services/notificationSettings';
import { readProfileSettings, saveProfileSettings } from '@/services/profileSettings';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type FontSize = 'sm' | 'base' | 'lg';
type StaffRole = 'Admin' | 'Resepshn';

interface HotelSettingsState {
  name: string;
  city: string;
  phone: string;
  currency: string;
  checkIn: string;
  checkOut: string;
  deposit: string;
  paymeEnabled: boolean;
  clickEnabled: boolean;
  activeRoles: StaffRole[];
}

const DEFAULT_HOTEL_SETTINGS: HotelSettingsState = {
  name: 'Origin Hotel',
  city: 'Qarshi',
  phone: '+998 90 123 45 67',
  currency: 'UZS',
  checkIn: '14:00',
  checkOut: '12:00',
  deposit: '30%',
  paymeEnabled: true,
  clickEnabled: true,
  activeRoles: ['Admin', 'Resepshn'],
};

const STAFF_ROLES: StaffRole[] = ['Admin', 'Resepshn'];
const CURRENCY_OPTIONS = ['UZS', 'USD', 'EUR'] as const;

const ACCENT_COLORS: Record<string, { primary: string; foreground: string }> = {
  sky: { primary: '#0284c7', foreground: '#ffffff' },
  blue: { primary: '#2563eb', foreground: '#ffffff' },
  emerald: { primary: '#10b981', foreground: '#ffffff' },
  purple: { primary: '#a855f7', foreground: '#ffffff' },
  amber: { primary: '#f59e0b', foreground: '#111827' },
};

const TABS_CONFIG = [
  { value: 'hotel', labelKey: 'settings.hotelInfo', icon: Building2 },
  { value: 'profile', labelKey: 'nav.profile', icon: User },
  { value: 'appearance', labelKey: 'nav.appearance', icon: Palette },
  { value: 'notifications', labelKey: 'nav.notifications', icon: Bell },
  { value: 'security', labelKey: 'profile.security', icon: Shield },
] as const;

type TabValue = (typeof TABS_CONFIG)[number]['value'];

const isTabValue = (value: string | undefined): value is TabValue =>
  Boolean(value && TABS_CONFIG.some((tab) => tab.value === value));

const URL_TAB_MAP: Record<string, TabValue> = {
  profil: 'profile',
  profile: 'profile',
  korinish: 'appearance',
  appearance: 'appearance',
  bildirishnomalar: 'notifications',
  notifications: 'notifications',
  xavfsizlik: 'security',
  security: 'security',
  mehmonxona: 'hotel',
  hotel: 'hotel',
};

function readInitialHotelSettings(): HotelSettingsState {
  const saved = localStorage.getItem('origin_hotel_settings');
  if (!saved) return DEFAULT_HOTEL_SETTINGS;
  try {
    const parsed = JSON.parse(saved) as Partial<HotelSettingsState> & { address?: string };
    // Migrate legacy schema without city/currency to clean defaults
    if (!('city' in parsed) && !('checkIn' in parsed)) {
      return DEFAULT_HOTEL_SETTINGS;
    }
    return {
      ...DEFAULT_HOTEL_SETTINGS,
      ...parsed,
      activeRoles:
        Array.isArray(parsed.activeRoles) && parsed.activeRoles.length > 0
          ? parsed.activeRoles
          : DEFAULT_HOTEL_SETTINGS.activeRoles,
    };
  } catch {
    return DEFAULT_HOTEL_SETTINGS;
  }
}

interface GlassCardProps {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

function GlassCard({ title, icon, children, className = '' }: GlassCardProps) {
  return (
    <section
      className={`rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm ${className}`}
    >
      <div className="mb-5 flex items-center gap-2.5">
        {icon && <span className="text-foreground">{icon}</span>}
        <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
      </div>
      {children}
    </section>
  );
}

interface FieldBoxProps {
  label: string;
  children: ReactNode;
}

function FieldBox({ label, children }: FieldBoxProps) {
  return (
    <div className="rounded-md border border-border bg-muted/40 px-4 py-2.5 transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
      <Label className="mb-1 block text-[11px] font-medium tracking-wide text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

export default function Settings() {
  const { tab: routeTab } = useParams<{ tab?: string }>();
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const { t, locale, setLocale } = useTranslation();
  const { success: toastSuccess } = useToast();

  const routeMappedTab = routeTab ? URL_TAB_MAP[routeTab.toLowerCase()] : undefined;
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<TabValue>(() => routeMappedTab ?? 'hotel');
  const activeTab = routeMappedTab ?? selectedTab;

  const [hotelForm, setHotelForm] = useState<HotelSettingsState>(readInitialHotelSettings);

  const [accentColor, setAccentColor] = useState(
    () => localStorage.getItem('origin_accent_color') || 'amber',
  );
  const [fontSize, setFontSize] = useState<FontSize>(() => {
    const saved = localStorage.getItem('origin_font_size');
    return saved === 'sm' || saved === 'lg' ? saved : 'base';
  });
  const [visualApplied, setVisualApplied] = useState(
    () => Boolean(localStorage.getItem('origin_accent_color') || localStorage.getItem('origin_font_size')),
  );
  const [notifications, setNotifications] = useState(readNotificationSettings);
  const [profile, setProfile] = useState(readProfileSettings);
  const [securityForm, setSecurityForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [securityError, setSecurityError] = useState<string | null>(null);

  useEffect(() => {
    if (!visualApplied) return;
    const accent = ACCENT_COLORS[accentColor] ?? ACCENT_COLORS.amber;
    const sizes: Record<FontSize, string> = { sm: '13px', base: '14px', lg: '16px' };
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--primary', accent.primary);
    rootStyle.setProperty('--ring', accent.primary);
    rootStyle.setProperty('--primary-foreground', accent.foreground);
    rootStyle.setProperty('font-size', sizes[fontSize]);
  }, [accentColor, fontSize, visualApplied]);

  const role = localStorage.getItem('role') ?? 'ADMIN';
  const roleLabel =
    role === 'ADMIN'
      ? t('profile.admin')
      : role === 'MANAGER'
        ? t('profile.manager')
        : t('profile.staff');
  const initial = profile.fullName.trim().charAt(0).toUpperCase() || 'O';

  const showSaveSuccess = (message = t('common.saved')) => {
    setSaveSuccess(message);
    toastSuccess(message);
    window.setTimeout(() => setSaveSuccess(null), 2500);
  };

  const handleAccentChange = (color: string) => {
    setAccentColor(color);
    setVisualApplied(true);
    localStorage.setItem('origin_accent_color', color);
  };

  const handleFontSizeChange = (size: FontSize) => {
    setFontSize(size);
    setVisualApplied(true);
    localStorage.setItem('origin_font_size', size);
  };

  const handleHotelSave = () => {
    localStorage.setItem('origin_hotel_settings', JSON.stringify(hotelForm));
    window.dispatchEvent(new Event('origin-hotel-storage-change'));
    showSaveSuccess(t('settings.saved'));
  };

  const handleProfileSave = () => {
    const savedProfile = { ...profile, fullName: profile.fullName.trim() };
    saveProfileSettings(savedProfile);
    setProfile(savedProfile);
    localStorage.setItem('username', savedProfile.fullName);
    window.dispatchEvent(new Event('origin-hotel-storage-change'));
    showSaveSuccess(`${t('nav.profile')} ${t('common.saved')}`);
  };

  const handleNotificationsSave = () => {
    localStorage.setItem('origin_notifications', JSON.stringify(notifications));
    window.dispatchEvent(new Event(NOTIFICATION_SETTINGS_CHANGED));
    showSaveSuccess(`${t('nav.notifications')} ${t('common.saved')}`);
  };

  const handleSecuritySave = () => {
    setSecurityError(null);
    if (!securityForm.currentPassword) {
      setSecurityError(`${t('settings.currentPassword')} ${t('common.required')}`);
      return;
    }
    if (securityForm.newPassword.length < 8) {
      setSecurityError(t('settings.passwordHint'));
      return;
    }
    if (securityForm.newPassword !== securityForm.confirmPassword) {
      setSecurityError(t('common.passwordMismatch'));
      return;
    }
    setSecurityForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    showSaveSuccess(`${t('profile.security')} ${t('common.saved')}`);
  };

  const handlePrimarySave = () => {
    if (activeTab === 'hotel') return handleHotelSave();
    if (activeTab === 'profile') return handleProfileSave();
    if (activeTab === 'notifications') return handleNotificationsSave();
    if (activeTab === 'security') return handleSecuritySave();
    showSaveSuccess();
  };

  const toggleStaffRole = (targetRole: StaffRole) => {
    setHotelForm((prev) => {
      const exists = prev.activeRoles.includes(targetRole);
      if (exists && prev.activeRoles.length === 1) return prev;
      return {
        ...prev,
        activeRoles: exists
          ? prev.activeRoles.filter((item) => item !== targetRole)
          : [...prev.activeRoles, targetRole],
      };
    });
  };

  const toggleNotification = (key: keyof typeof notifications) => {
    setNotifications((current) => ({ ...current, [key]: !current[key] }));
  };

  const notificationRows = [
    { key: 'newBooking' as const, titleKey: 'notifications.newBooking', descriptionKey: 'settings.notifications.newBooking' },
    { key: 'bookingCancel' as const, titleKey: 'notifications.bookingCancel', descriptionKey: 'settings.notifications.bookingCancel' },
    { key: 'checkInOut' as const, titleKey: 'notifications.checkInOut', descriptionKey: 'settings.notifications.checkInOut' },
    { key: 'roomStatus' as const, titleKey: 'notifications.roomStatus', descriptionKey: 'settings.notifications.roomStatus' },
    { key: 'financeAlert' as const, titleKey: 'notifications.financeAlert', descriptionKey: 'settings.notifications.financeAlert' },
    { key: 'soundAlert' as const, titleKey: 'settings.notifications.soundTitle', descriptionKey: 'settings.notifications.soundAlert' },
  ];

  const inlineInputClass =
    'h-7 w-full border-0 bg-transparent px-0 text-sm font-medium text-foreground placeholder:text-muted-foreground shadow-none focus-visible:ring-0 focus-visible:ring-offset-0';

  const cardInputClass =
    'h-11 w-full rounded-md border border-input bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground outline-none transition focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30';

  return (
    <div className="min-h-full bg-background p-5 text-foreground sm:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t('nav.settings')}
          </h1>

          <div className="flex items-center gap-3">
            {saveSuccess && (
              <div className="flex items-center gap-1.5 rounded-md border border-border bg-muted px-3.5 py-2 text-xs font-medium text-foreground">
                <CheckCircle2 size={15} />
                <span>{saveSuccess}</span>
              </div>
            )}

            <Button
              type="button"
              onClick={handlePrimarySave}
              className="h-10 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
            >
              <Save size={15} />
              <span>{t('common.save')}</span>
            </Button>
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(value) => {
            if (!isTabValue(value)) return;
            setSelectedTab(value);
            if (routeTab) {
              navigate('/admin/sozlamalar', { replace: true });
            }
          }}
          className="space-y-5"
        >
          <TabsList className="h-auto w-fit max-w-full flex-wrap justify-start gap-1 rounded-md border border-border bg-muted p-1">
            {TABS_CONFIG.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="h-9 flex-none gap-2 rounded-sm border border-transparent px-3.5 text-xs font-medium text-muted-foreground transition hover:text-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
              >
                <tab.icon size={14} />
                <span>{t(tab.labelKey)}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Main Hotel Settings View — 3 Clean Luxury Glass Cards */}
          <TabsContent value="hotel" className="space-y-5">
            <div className="grid gap-5 lg:grid-cols-2">
              {/* Card 1: Umumiy ma'lumotlar */}
              <GlassCard title={t('settings.generalInfo')} icon={<Building2 size={17} />}>
                <div className="space-y-3">
                  <FieldBox label={t('settings.hotelName')}>
                    <Input
                      value={hotelForm.name}
                      onChange={(e) => setHotelForm({ ...hotelForm, name: e.target.value })}
                      className={inlineInputClass}
                    />
                  </FieldBox>

                  <FieldBox label={t('settings.city')}>
                    <Input
                      value={hotelForm.city}
                      onChange={(e) => setHotelForm({ ...hotelForm, city: e.target.value })}
                      className={inlineInputClass}
                    />
                  </FieldBox>

                  <FieldBox label={t('settings.phone')}>
                    <Input
                      type="tel"
                      value={hotelForm.phone}
                      onChange={(e) => setHotelForm({ ...hotelForm, phone: e.target.value })}
                      className={inlineInputClass}
                    />
                  </FieldBox>

                  <FieldBox label={t('settings.currency')}>
                    <select
                      value={hotelForm.currency}
                      onChange={(e) => setHotelForm({ ...hotelForm, currency: e.target.value })}
                      className="h-7 w-full cursor-pointer border-0 bg-transparent text-sm font-medium text-foreground outline-none"
                    >
                      {CURRENCY_OPTIONS.map((currency) => (
                        <option key={currency} value={currency} className="bg-background text-foreground">
                          {currency}
                        </option>
                      ))}
                    </select>
                  </FieldBox>
                </div>
              </GlassCard>

              {/* Card 2: Bron qoidalari */}
              <GlassCard title={t('settings.bookingRules')} icon={<CalendarClock size={17} />}>
                <div className="space-y-3">
                  <FieldBox label={t('bookings.checkIn')}>
                    <Input
                      value={hotelForm.checkIn}
                      onChange={(e) => setHotelForm({ ...hotelForm, checkIn: e.target.value })}
                      className={inlineInputClass}
                    />
                  </FieldBox>

                  <FieldBox label={t('bookings.checkOut')}>
                    <Input
                      value={hotelForm.checkOut}
                      onChange={(e) => setHotelForm({ ...hotelForm, checkOut: e.target.value })}
                      className={inlineInputClass}
                    />
                  </FieldBox>

                  <FieldBox label={t('settings.deposit')}>
                    <Input
                      value={hotelForm.deposit}
                      onChange={(e) => setHotelForm({ ...hotelForm, deposit: e.target.value })}
                      className={inlineInputClass}
                    />
                  </FieldBox>
                </div>
              </GlassCard>
            </div>

            {/* Card 3: To'lov va xodimlar */}
            <GlassCard title={t('settings.paymentStaff')} icon={<CreditCard size={17} />}>
              <div className="grid gap-6 md:grid-cols-2 md:items-center">
                <div className="divide-y divide-border">
                  <div className="flex items-center justify-between pb-3.5">
                    <span className="text-sm font-medium text-foreground">Payme</span>
                    <Switch
                      checked={hotelForm.paymeEnabled}
                      onCheckedChange={(checked) =>
                        setHotelForm({ ...hotelForm, paymeEnabled: checked })
                      }
                      className={hotelForm.paymeEnabled ? 'bg-primary' : 'bg-input'}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-3.5">
                    <span className="text-sm font-medium text-foreground">Click</span>
                    <Switch
                      checked={hotelForm.clickEnabled}
                      onCheckedChange={(checked) =>
                        setHotelForm({ ...hotelForm, clickEnabled: checked })
                      }
                      className={hotelForm.clickEnabled ? 'bg-primary' : 'bg-input'}
                    />
                  </div>
                </div>

                <div className="md:border-l md:border-border md:pl-6">
                  <p className="mb-3 text-xs font-medium tracking-wide text-muted-foreground">
                    {t('settings.staffRoles')}
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {STAFF_ROLES.map((staffRole) => {
                      const active = hotelForm.activeRoles.includes(staffRole);
                      return (
                        <button
                          key={staffRole}
                          type="button"
                          onClick={() => toggleStaffRole(staffRole)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                            active
                              ? 'border-foreground bg-secondary text-foreground'
                              : 'border-border bg-background text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {active && <Check size={12} />}
                          <span>{staffRole === 'Admin' ? t('profile.admin') : t('settings.receptionist')}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </GlassCard>
          </TabsContent>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <GlassCard title={t('nav.profile')} icon={<User size={17} />}>
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-border bg-muted text-lg font-semibold text-foreground">
                    {initial}
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{profile.fullName || t('common.user')}</h3>
                    <p className="text-xs text-muted-foreground">{roleLabel}</p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                      {t('settings.fullName')}
                    </Label>
                    <Input
                      value={profile.fullName}
                      onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                      className={cardInputClass}
                      autoComplete="name"
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                      {t('common.email')}
                    </Label>
                    <div className="relative">
                      <Mail
                        size={14}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                      />
                      <Input
                        type="email"
                        value={profile.email}
                        onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                        className={`${cardInputClass} pl-9`}
                        autoComplete="email"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                      {t('common.phone')}
                    </Label>
                    <div className="relative">
                      <Phone
                        size={14}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                      />
                      <Input
                        type="tel"
                        value={profile.phone}
                        onChange={(e) => {
                          const prefix = '+998 ';
                          let raw = e.target.value;
                          if (!raw.startsWith(prefix)) raw = prefix;
                          const digits = raw.slice(prefix.length).replace(/\D/g, '').slice(0, 9);
                          let formatted = prefix;
                          if (digits.length > 0) formatted += digits.slice(0, 2);
                          if (digits.length > 2) formatted += ' ' + digits.slice(2, 5);
                          if (digits.length > 5) formatted += ' ' + digits.slice(5, 7);
                          if (digits.length > 7) formatted += ' ' + digits.slice(7, 9);
                          setProfile({ ...profile, phone: formatted });
                        }}
                        className={`${cardInputClass} pl-9`}
                        autoComplete="tel"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </GlassCard>
          </TabsContent>

          {/* Appearance Tab */}
          <TabsContent value="appearance">
            <GlassCard title={t('nav.appearance')} icon={<Palette size={17} />}>
              <div className="grid gap-6 lg:grid-cols-2">
                <div>
                  <Label className="mb-2 block text-xs font-medium text-muted-foreground">
                    {t('settings.theme')}
                  </Label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={(event) => isDark && toggleTheme({ x: event.clientX, y: event.clientY })}
                      className={`flex h-16 items-center gap-3 rounded-xl border px-4 text-left transition ${
                        !isDark
                        ? 'border-foreground bg-secondary text-foreground'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Sun size={18} className="text-foreground" />
                      <span className="text-sm font-medium">{t('common.lightMode')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(event) => !isDark && toggleTheme({ x: event.clientX, y: event.clientY })}
                      className={`flex h-16 items-center gap-3 rounded-xl border px-4 text-left transition ${
                        isDark
                        ? 'border-foreground bg-secondary text-foreground'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Moon size={18} className="text-foreground" />
                      <span className="text-sm font-medium">{t('common.darkMode')}</span>
                    </button>
                  </div>
                </div>

                <div>
                  <Label className="mb-2 block text-xs font-medium text-muted-foreground">
                    {t('nav.language')}
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    {LANGUAGES.map((language) => (
                      <button
                        key={language.code}
                        type="button"
                        onClick={() => setLocale(language.code)}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-medium transition ${
                          locale === language.code
                            ? 'border-foreground bg-secondary text-foreground'
                            : 'border-border bg-card text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <span>{language.label}</span>
                        {locale === language.code && <Check size={14} className="text-foreground" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label className="mb-2 block text-xs font-medium text-muted-foreground">
                    {t('settings.accentColor')}
                  </Label>
                  <div className="flex gap-3">
                    {Object.entries(ACCENT_COLORS).map(([id, color]) => (
                      <button
                        key={id}
                        type="button"
                        title={id}
                        onClick={() => handleAccentChange(id)}
                        className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                          accentColor === id ? 'ring-2 ring-foreground ring-offset-2 ring-offset-background' : ''
                        }`}
                        style={{ backgroundColor: color.primary, color: color.foreground }}
                      >
                        {accentColor === id && <Check size={15} />}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label className="mb-2 block text-xs font-medium text-muted-foreground">
                    {t('settings.fontSize')}
                  </Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['sm', t('settings.fontCompact')],
                        ['base', t('settings.fontStandard')],
                        ['lg', t('settings.fontLarge')],
                      ] as const
                    ).map(([size, label]) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => handleFontSizeChange(size)}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                          fontSize === size
                            ? 'border-foreground bg-secondary text-foreground'
                            : 'border-border bg-card text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </GlassCard>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications">
            <GlassCard title={t('nav.notifications')} icon={<Bell size={17} />}>
              <div className="divide-y divide-border">
                {notificationRows.map((row) => {
                  const checked = Boolean(notifications[row.key]);
                  return (
                    <div key={row.key} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                      <div>
                        <p className="text-sm font-medium text-foreground">{t(row.titleKey)}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{t(row.descriptionKey)}</p>
                      </div>
                      <Switch
                        checked={checked}
                        onCheckedChange={() => toggleNotification(row.key)}
                        className={checked ? 'bg-primary' : 'bg-input'}
                      />
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security">
            <GlassCard title={t('profile.security')} icon={<Shield size={17} />}>
              <div className="space-y-4">
                {securityError && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                    {securityError}
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                      {t('settings.currentPassword')}
                    </Label>
                    <div className="relative">
                      <Key
                        size={14}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                      />
                      <Input
                        type="password"
                        value={securityForm.currentPassword}
                        onChange={(e) =>
                          setSecurityForm({ ...securityForm, currentPassword: e.target.value })
                        }
                        className={`${cardInputClass} pl-9`}
                        autoComplete="current-password"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                      {t('settings.newPassword')}
                    </Label>
                    <div className="relative">
                      <Key
                        size={14}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                      />
                      <Input
                        type="password"
                        value={securityForm.newPassword}
                        onChange={(e) =>
                          setSecurityForm({ ...securityForm, newPassword: e.target.value })
                        }
                        className={`${cardInputClass} pl-9`}
                        autoComplete="new-password"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                      {t('settings.confirmPassword')}
                    </Label>
                    <div className="relative">
                      <Key
                        size={14}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                      />
                      <Input
                        type="password"
                        value={securityForm.confirmPassword}
                        onChange={(e) =>
                          setSecurityForm({ ...securityForm, confirmPassword: e.target.value })
                        }
                        className={`${cardInputClass} pl-9`}
                        autoComplete="new-password"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </GlassCard>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
