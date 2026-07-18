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
  const direction = computed(() => 'ltr');

  function setLocale(nextLocale) {
    i18n.global.locale.value = normalizeLocale(nextLocale);
    localStorage.setItem(LOCALE_STORAGE_KEY, i18n.global.locale.value);
    document.documentElement.lang = i18n.global.locale.value;
    document.documentElement.dir = direction.value;
  }

  function t(key, params = {}) {
    return i18n.global.t(key, params);
  }

  function formatDate(value) {
    if (!value) return '-';
    return new Intl.DateTimeFormat(locale.value).format(new Date(value));
  }

  function formatDateTime(value) {
    if (!value) return '-';
    return new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  }

  function formatNumber(value) {
    return new Intl.NumberFormat(locale.value).format(Number(value || 0));
  }

  function formatPercent(value) {
    if (value == null) return '-';
    return new Intl.NumberFormat(locale.value, { style: 'percent', maximumFractionDigits: 0 }).format(Number(value) / 100);
  }

  function formatUnit(value, unit) {
    return new Intl.NumberFormat(locale.value, { style: 'unit', unit, unitDisplay: 'short' }).format(Number(value || 0));
  }

  document.documentElement.lang = locale.value;
  document.documentElement.dir = direction.value;

  return { locale, editorLanguage, direction, setLocale, t, formatDate, formatDateTime, formatNumber, formatPercent, formatUnit };
}

