export interface ProfileSettings {
  fullName: string;
  phone: string;
  email: string;
  bio: string;
  avatar?: string;
}

export const PROFILE_SETTINGS_CHANGED = 'origin-hotel-profile-settings-change';
const PROFILE_SETTINGS_KEY = 'origin_profile_settings';

function createDefaultProfile(): ProfileSettings {
  return {
    fullName: localStorage.getItem('username') ?? '',
    phone: '',
    email: '',
    bio: '',
  };
}

export function getAccountScopedStorageKey(key: string): string {
  const accountId = localStorage.getItem('token') ?? localStorage.getItem('username') ?? 'anonymous';
  return `${key}:${encodeURIComponent(accountId)}`;
}

function parseProfileSettings(saved: string | null): ProfileSettings | null {
  if (!saved) return null;

  try {
    const parsed: unknown = JSON.parse(saved);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new TypeError('Saved profile settings must be an object.');
    }

    const values = parsed as Partial<Record<keyof ProfileSettings, unknown>>;
    const defaults = createDefaultProfile();
    return {
      fullName: typeof values.fullName === 'string' ? values.fullName : defaults.fullName,
      phone: typeof values.phone === 'string' ? values.phone : defaults.phone,
      email: typeof values.email === 'string' ? values.email : defaults.email,
      bio: typeof values.bio === 'string' ? values.bio : defaults.bio,
      avatar: typeof values.avatar === 'string' && values.avatar.startsWith('data:image/')
        ? values.avatar
        : undefined,
    };
  } catch (error) {
    console.error('Foydalanuvchi profilini o‘qib bo‘lmadi:', error);
    return null;
  }
}

export function readProfileSettings(): ProfileSettings {
  const accountKey = getAccountScopedStorageKey(PROFILE_SETTINGS_KEY);
  const accountProfile = parseProfileSettings(localStorage.getItem(accountKey));
  if (accountProfile) return accountProfile;

  const legacyProfile = parseProfileSettings(localStorage.getItem(PROFILE_SETTINGS_KEY));
  const activeUsername = localStorage.getItem('username')?.trim().toLocaleLowerCase();
  if (
    legacyProfile &&
    activeUsername &&
    legacyProfile.fullName.trim().toLocaleLowerCase() === activeUsername
  ) {
    localStorage.setItem(accountKey, JSON.stringify(legacyProfile));
    localStorage.removeItem(PROFILE_SETTINGS_KEY);
    return legacyProfile;
  }

  return createDefaultProfile();
}

export function saveProfileSettings(profile: ProfileSettings): void {
  localStorage.setItem(getAccountScopedStorageKey(PROFILE_SETTINGS_KEY), JSON.stringify(profile));
  localStorage.setItem('username', profile.fullName);
  window.dispatchEvent(new Event(PROFILE_SETTINGS_CHANGED));
}
