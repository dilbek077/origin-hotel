import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Activity,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Crown,
  ImagePlus,
  KeyRound,
  Laptop,
  LifeBuoy,
  Mail,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { useTranslation } from '@/i18n';
import { useToast } from '@/hooks/useToast';
import { readProfileSettings, saveProfileSettings } from '@/services/profileSettings';

const SECURITY_PREFERENCES_KEY = 'origin_profile_security_preferences';

interface SecurityPreferences {
  twoFactorEnabled: boolean;
  smsEnabled: boolean;
}

function readSecurityPreferences(): SecurityPreferences {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(SECURITY_PREFERENCES_KEY) ?? 'null');
    if (typeof saved !== 'object' || saved === null) {
      return { twoFactorEnabled: true, smsEnabled: false };
    }

    const values = saved as Partial<SecurityPreferences>;
    return {
      twoFactorEnabled: typeof values.twoFactorEnabled === 'boolean' ? values.twoFactorEnabled : true,
      smsEnabled: typeof values.smsEnabled === 'boolean' ? values.smsEnabled : false,
    };
  } catch (error) {
    console.error('Xavfsizlik sozlamalarini o‘qib bo‘lmadi:', error);
    return { twoFactorEnabled: true, smsEnabled: false };
  }
}

function getCurrentBrowser(): string {
  const userAgent = navigator.userAgent;
  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /Firefox\//.test(userAgent)
      ? 'Firefox'
      : /Chrome\//.test(userAgent)
        ? 'Chrome'
        : /Safari\//.test(userAgent)
          ? 'Safari'
          : 'Brauzer';
  const device = /Windows/.test(userAgent)
    ? 'Windows'
    : /Android/.test(userAgent)
      ? 'Android'
      : /iPhone|iPad|iPod/.test(userAgent)
        ? 'iOS'
        : /Mac OS/.test(userAgent)
          ? 'macOS'
          : /Linux/.test(userAgent)
            ? 'Linux'
            : 'Qurilma';

  return `${device} · ${browser}`;
}

export default function Profile() {
  const { t } = useTranslation();
  const toast = useToast();
  const [profile, setProfile] = useState(readProfileSettings);
  const [security, setSecurity] = useState(readSecurityPreferences);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [passwordFields, setPasswordFields] = useState({ current: '', next: '', confirm: '' });
  const role = localStorage.getItem('role') ?? 'STAFF';
  const roleLabel = role === 'ADMIN'
    ? t('profile.admin')
    : role === 'MANAGER'
      ? t('profile.manager')
      : t('profile.staff');
  const [firstName = '', ...familyNameParts] = profile.fullName.trim().split(/\s+/);
  const familyName = familyNameParts.join(' ');
  const initials = profile.fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || '?';
  const cardClass = 'gap-0 overflow-hidden rounded-xl border-border bg-card py-0 shadow-sm';
  const inputClass =
    'h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60';
  const labelClass = 'mb-1.5 block text-xs font-medium text-foreground';
  const fieldClass = 'min-w-0';

  const updateFullName = (givenName: string, surname: string) => {
    setProfile((current) => ({ ...current, fullName: [givenName, surname].filter(Boolean).join(' ') }));
  };

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Faqat rasm faylini tanlang.');
      return;
    }
    if (file.size > 1024 * 1024) {
      toast.error('Rasm hajmi 1 MB dan oshmasligi kerak.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const avatar = reader.result;
      if (typeof avatar === 'string') {
        try {
          saveProfileSettings({ ...readProfileSettings(), avatar });
          setProfile((current) => ({ ...current, avatar }));
        } catch (error) {
          console.error('Profil rasmini saqlab bo‘lmadi:', error);
          toast.error('Profil rasmini saqlab bo‘lmadi. Qayta urinib ko‘ring.');
        }
      } else {
        toast.error('Rasmni yuklab bo‘lmadi.');
      }
    };
    reader.onerror = () => toast.error('Rasmni o‘qishda xatolik yuz berdi.');
    reader.readAsDataURL(file);
  };

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const savedProfile = { ...profile, fullName: profile.fullName.trim() };
    try {
      saveProfileSettings(savedProfile);
      localStorage.setItem(SECURITY_PREFERENCES_KEY, JSON.stringify(security));
      setProfile(savedProfile);
      setSaveSuccess(true);
      toast.success(`${t('nav.profile')} ${t('common.saved')}`);
      window.setTimeout(() => setSaveSuccess(false), 2500);
    } catch (error) {
      console.error('Profil sozlamalarini saqlab bo‘lmadi:', error);
      setSaveSuccess(false);
      toast.error('Profil sozlamalarini saqlab bo‘lmadi. Qayta urinib ko‘ring.');
    }
  };

  const handlePasswordSubmit = () => {
    toast.info('Parolni o‘zgartirish uchun server autentifikatsiyasi kerak. Bu loyiha hozircha faqat demo kirishdan foydalanadi.');
    setPasswordFields({ current: '', next: '', confirm: '' });
  };

  const browserName = getCurrentBrowser();
  const lastActivity = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date());

  return (
    <div className="min-h-full bg-muted/20 px-4 py-6 text-foreground sm:px-7 lg:px-9">
      <div className="mx-auto max-w-[1280px] space-y-5 pb-3">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('nav.profile')}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t('profile.description')}</p>
          </div>
        </header>

        <form onSubmit={handleSave}>
          <div className="grid items-start gap-4 xl:grid-cols-[1.05fr_0.95fr]">
            <Card className={cardClass}>
              <div className="border-b border-border px-5 py-4 sm:px-6">
                <h2 className="text-sm font-semibold">{t('profile.personalInfo')}</h2>
              </div>
              <div className="grid gap-5 p-5 sm:grid-cols-[145px_minmax(0,1fr)] sm:items-center sm:p-6">
                <div className="flex flex-row items-center gap-4 sm:flex-col sm:justify-center">
                  <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-primary/80 bg-muted text-2xl font-semibold text-primary">
                    {profile.avatar ? (
                      <img src={profile.avatar} alt="Profil rasmi" className="size-full object-cover" />
                    ) : (
                      initials
                    )}
                  </div>
                  <div className="flex flex-col items-start gap-2 sm:items-center">
                    <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-3 text-xs font-medium transition hover:bg-accent hover:text-accent-foreground">
                      <ImagePlus size={14} />
                      Rasmni o‘zgartirish
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={handleAvatarChange}
                        aria-label="Profil rasmini tanlash"
                      />
                    </label>
                    <span className="text-[11px] text-muted-foreground">PNG yoki JPG, 1 MB gacha</span>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className={fieldClass}>
                    <label htmlFor="profile-first-name" className={labelClass}>Ism</label>
                    <input
                      id="profile-first-name"
                      required
                      value={firstName}
                      onChange={(event) => updateFullName(event.target.value, familyName)}
                      className={inputClass}
                      autoComplete="given-name"
                    />
                  </div>
                  <div className={fieldClass}>
                    <label htmlFor="profile-family-name" className={labelClass}>Familiya</label>
                    <input
                      id="profile-family-name"
                      value={familyName}
                      onChange={(event) => updateFullName(firstName, event.target.value)}
                      className={inputClass}
                      autoComplete="family-name"
                    />
                  </div>
                  <div className={`${fieldClass} sm:col-span-2`}>
                    <label htmlFor="profile-email" className={labelClass}>{t('profile.accountEmail')}</label>
                    <div className="relative">
                      <Mail size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                      <input
                        id="profile-email"
                        type="email"
                        value={profile.email}
                        onChange={(event) => setProfile({ ...profile, email: event.target.value })}
                        className={`${inputClass} pl-9`}
                        autoComplete="email"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1 sm:col-span-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2.5 py-1.5 text-xs font-semibold text-primary">
                      {role === 'ADMIN' ? <Crown size={14} /> : <BadgeCheck size={14} />}
                      {roleLabel}
                    </span>
                    <span className="text-xs text-muted-foreground">{profile.fullName || t('common.user')}</span>
                  </div>
                </div>
              </div>
            </Card>

            <Card className={cardClass}>
              <div className="flex items-center gap-3 border-b border-border px-5 py-4 sm:px-6">
                <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">Xavfsizlik markazi</h2>
                  <p className="text-xs text-muted-foreground">Parol va tasdiqlash sozlamalari</p>
                </div>
              </div>
              <div className="space-y-4 p-5 sm:p-6">
                <div className="space-y-3">
                  <input
                    type="password"
                    autoComplete="current-password"
                    placeholder="Joriy parol"
                    aria-label="Joriy parol"
                    value={passwordFields.current}
                    onChange={(event) => setPasswordFields({ ...passwordFields, current: event.target.value })}
                    className={inputClass}
                  />
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Yangi parol"
                    aria-label="Yangi parol"
                    value={passwordFields.next}
                    onChange={(event) => setPasswordFields({ ...passwordFields, next: event.target.value })}
                    className={inputClass}
                  />
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Parolni tasdiqlash"
                    aria-label="Parolni tasdiqlash"
                    value={passwordFields.confirm}
                    onChange={(event) => setPasswordFields({ ...passwordFields, confirm: event.target.value })}
                    className={inputClass}
                  />
                  <Button type="button" variant="outline" size="sm" className="w-full" onClick={handlePasswordSubmit}>
                    <KeyRound size={14} />
                    Parolni o‘zgartirish
                  </Button>
                </div>

                <div className="space-y-3 border-t border-border pt-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm">Ikki bosqichli himoya (2FA)</span>
                    <Switch
                      checked={security.twoFactorEnabled}
                      onCheckedChange={(checked) => setSecurity({ ...security, twoFactorEnabled: checked })}
                      aria-label="Ikki bosqichli himoyani yoqish"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm">SMS orqali tasdiqlash</span>
                    <Switch
                      checked={security.smsEnabled}
                      onCheckedChange={(checked) => setSecurity({ ...security, smsEnabled: checked })}
                      aria-label="SMS orqali tasdiqlashni yoqish"
                    />
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Tasdiqlash sozlamalari brauzerda saqlanadi. Haqiqiy 2FA va parol boshqaruvi server ulanishini talab qiladi.
                  </p>
                </div>
              </div>
            </Card>

            <Card className={cardClass}>
              <div className="flex items-center gap-3 border-b border-border px-5 py-4 sm:px-6">
                <Laptop size={18} className="text-muted-foreground" />
                <h2 className="text-sm font-semibold">Faol seanslar</h2>
              </div>
              <div className="flex items-center justify-between gap-4 p-5 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <Laptop size={17} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{browserName}</p>
                    <p className="text-xs text-muted-foreground">Ushbu qurilma · Hozir faol</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  Joriy seans
                </span>
              </div>
            </Card>

            <Card className={cardClass}>
              <div className="flex items-center gap-3 border-b border-border px-5 py-4 sm:px-6">
                <Activity size={18} className="text-muted-foreground" />
                <h2 className="text-sm font-semibold">Faollik jurnali</h2>
              </div>
              <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 p-5 text-xs sm:px-6">
                <span className="font-semibold text-muted-foreground">Sana va vaqt</span>
                <span className="font-semibold text-muted-foreground">Faoliyat</span>
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock3 size={13} />
                  {lastActivity}
                </span>
                <span>Profil sahifasiga kirdi</span>
              </div>
            </Card>

            <Card className={cardClass}>
              <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
                <div className="flex items-center gap-3">
                  <KeyRound size={18} className="text-muted-foreground" />
                  <h2 className="text-sm font-semibold">API kalitlari</h2>
                </div>
                <Button type="button" variant="outline" size="sm" disabled>
                  Yangi kalit yaratish
                </Button>
              </div>
              <div className="p-5 sm:px-6">
                <p className="text-xs font-medium">API kalitlari</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  API kalitlarini yaratish va boshqarish server funksiyasi mavjud bo‘lganda yoqiladi.
                </p>
              </div>
            </Card>

            <Card className={cardClass}>
              <div className="flex items-center gap-3 border-b border-border px-5 py-4 sm:px-6">
                <LifeBuoy size={18} className="text-muted-foreground" />
                <h2 className="text-sm font-semibold">Yordam va ma’lumot</h2>
              </div>
              <p className="p-5 text-xs leading-relaxed text-muted-foreground sm:px-6">
                Profil va xavfsizlik sozlamalari ushbu brauzerda saqlanadi. Hisob xavfsizligiga oid haqiqiy amallar server orqali bajarilishi kerak.
              </p>
            </Card>
          </div>

          <footer className="sticky bottom-0 z-10 -mx-4 mt-4 flex min-h-16 items-center justify-end gap-3 border-t border-border bg-background/95 px-4 backdrop-blur sm:-mx-7 sm:px-7 lg:-mx-9 lg:px-9">
            {saveSuccess && (
              <span role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 size={16} className="text-emerald-500" />
                {t('common.saved')}
              </span>
            )}
            <Button type="submit" className="min-w-36">
              <Save size={16} />
              {t('common.save')}
            </Button>
          </footer>
        </form>
      </div>
    </div>
  );
}
