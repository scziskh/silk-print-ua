import { routing } from '@/i18n/routing';

export const THEME_STORAGE_KEY = 'theme';
export const LOCALE_STORAGE_KEY = 'locale';
export const THEME_EVENT = 'silk-theme-change';

const VALID_THEMES = ['system', 'light', 'dark'];

export function getStoredTheme() {
  if (typeof window === 'undefined') return 'system';
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (VALID_THEMES.includes(stored)) {
      return stored;
    }
  } catch {
    // ignore storage access errors
  }
  return 'system';
}

export function getThemeServerSnapshot() {
  return 'system';
}

export function applyTheme(mode) {
  if (typeof document === 'undefined') return;
  if (mode === 'dark' || mode === 'light') {
    document.documentElement.dataset.theme = mode;
  } else {
    delete document.documentElement.dataset.theme;
  }
}

export function syncThemeFromStorage() {
  applyTheme(getStoredTheme());
}

export function setStoredTheme(mode) {
  if (!VALID_THEMES.includes(mode)) return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore storage write errors
  }
  applyTheme(mode);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(THEME_EVENT));
  }
}

export function subscribeToTheme(callback) {
  if (typeof window === 'undefined') return () => {};
  const handleStorage = (event) => {
    if (event.key === null || event.key === THEME_STORAGE_KEY) {
      applyTheme(getStoredTheme());
      callback();
    }
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

export function getStoredLocale() {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (routing.locales.includes(stored)) {
      return stored;
    }
  } catch {
    // ignore storage access errors
  }
  return null;
}

export function setStoredLocale(locale) {
  if (!routing.locales.includes(locale)) return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // ignore storage write errors
  }
}

export function detectPreferredLocale() {
  if (typeof navigator === 'undefined') return routing.defaultLocale;
  const languages = Array.isArray(navigator.languages) && navigator.languages.length > 0 ? navigator.languages : [navigator.language];

  for (const lang of languages) {
    if (typeof lang !== 'string') continue;
    const normalized = lang.toLowerCase().split(/[-_]/)[0];
    if (routing.locales.includes(normalized)) {
      return normalized;
    }
  }

  return routing.defaultLocale;
}
