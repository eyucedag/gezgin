import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '../locales/en/translation.json';
import tr from '../locales/tr/translation.json';

export const SUPPORTED_LANGUAGES = ['tr', 'en'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const resources = { tr: { translation: tr }, en: { translation: en } } as const;

/** Turkish phones get Turkish; every other phone language gets English. */
export const deviceLanguage = (): SupportedLanguage => (getLocales()[0]?.languageCode === 'tr' ? 'tr' : 'en');

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources,
  lng: deviceLanguage(),
  fallbackLng: 'tr',
  interpolation: { escapeValue: false },
  returnNull: false,
});

/**
 * BCP 47 tag for dates, numbers and case mapping. English uses en-GB: 24-hour clock and day-first dates,
 * as on Turkish phones.
 */
export const localeTag = (language: string = i18n.language): string => (language === 'tr' ? 'tr-TR' : 'en-GB');

/** Locale-aware upper-casing (Turkish dotted/dotless i). */
export const toUpperLocale = (s: string) => s.toLocaleUpperCase(localeTag());

export default i18n;
