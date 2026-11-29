import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import tr from '../locales/tr/translation.json';

export const SUPPORTED_LANGUAGES = ['tr'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const resources = { tr: { translation: tr } } as const;

const deviceLanguage = getLocales()[0]?.languageCode ?? 'tr';
const initialLanguage: SupportedLanguage = (SUPPORTED_LANGUAGES as readonly string[]).includes(deviceLanguage)
  ? (deviceLanguage as SupportedLanguage)
  : 'tr';

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage,
  fallbackLng: 'tr',
  interpolation: { escapeValue: false },
  returnNull: false,
});

/** Locale-aware upper-casing (Turkish dotted/dotless i). */
export const toUpperLocale = (s: string) => s.toLocaleUpperCase(i18n.language === 'tr' ? 'tr-TR' : i18n.language);

export default i18n;
