import { computed } from 'vue';
import { createI18n } from 'vue-i18n';
import en from './locales/en.json';
import vi from './locales/vi.json';

export const SUPPORTED_LOCALES = ['en', 'vi'];
export const DEFAULT_LOCALE = 'vi';
export const FALLBACK_LOCALE = 'en';
export const LOCALE_STORAGE_KEY = 'learning-note-locale';

function normalizeLocale(value) {
  return value === 'en' || value === 'vi' ? value : DEFAULT_LOCALE;
}

const savedLocale = normalizeLocale(localStorage.getItem(LOCALE_STORAGE_KEY));

export const i18n = createI18n({
  legacy: false,
  globalInjection: true,
  locale: savedLocale,
  fallbackLocale: FALLBACK_LOCALE,
  messages: {
    en,
    vi,
  },
});

export function useI18n() {
  const locale = computed(() => i18n.global.locale.value);
  const editorLanguage = computed(() => (locale.value === 'vi' ? 'vi-VN' : 'en-US'));

  function setLocale(nextLocale) {
    i18n.global.locale.value = normalizeLocale(nextLocale);
    localStorage.setItem(LOCALE_STORAGE_KEY, i18n.global.locale.value);
  }

  function t(key, params = {}) {
    return i18n.global.t(key, params);
  }

  return { locale, editorLanguage, setLocale, t };
}
