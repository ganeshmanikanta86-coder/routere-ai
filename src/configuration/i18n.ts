import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import enTranslation from '@/locales/en/translation.json';
import hiTranslation from '@/locales/hi/translation.json';
import teTranslation from '@/locales/te/translation.json';
import type { SupportedLanguage } from '@/types';

export const SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = ['en', 'te', 'hi'] as const;

export const STORAGE_LANGUAGE_KEY = 'ruralroute_language';

export const LANGUAGE_META: Record<
  SupportedLanguage,
  { code: SupportedLanguage; nativeLabel: string; shortLabel: string }
> = {
  en: { code: 'en', nativeLabel: 'English', shortLabel: 'EN' },
  te: { code: 'te', nativeLabel: 'తెలుగు', shortLabel: 'తె' },
  hi: { code: 'hi', nativeLabel: 'हिन्दी', shortLabel: 'हि' },
};

export function isSupportedLanguage(value: string | null | undefined): value is SupportedLanguage {
  if (!value) return false;
  const base = value.split('-')[0]?.toLowerCase();
  return base === 'en' || base === 'te' || base === 'hi';
}

export function normalizeSupportedLanguage(value: string | null | undefined): SupportedLanguage {
  if (!value) return 'en';
  const base = value.split('-')[0]?.toLowerCase();
  if (base === 'te' || base === 'hi') {
    return base;
  }
  return 'en';
}

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslation },
      te: { translation: teTranslation },
      hi: { translation: hiTranslation },
    },
    supportedLngs: [...SUPPORTED_LANGUAGES],
    nonExplicitSupportedLngs: true,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: STORAGE_LANGUAGE_KEY,
      caches: ['localStorage'],
    },
  });

i18n.on('languageChanged', (lng) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = normalizeSupportedLanguage(lng);
  }
});

if (typeof document !== 'undefined') {
  document.documentElement.lang = normalizeSupportedLanguage(i18n.resolvedLanguage ?? i18n.language);
}

export default i18n;
