import { useState, useEffect } from 'react';
import ko from '../i18n/ko';
import en from '../i18n/en';

export type Locale = 'ko' | 'en';
type Translations = Record<keyof typeof ko, string>;

const translations: Record<Locale, Translations> = { ko, en };

export function useLocale() {
  const [locale, setLocale] = useState<Locale>(() => {
    const saved = localStorage.getItem('locale') as Locale | null;
    if (saved) return saved;
    return navigator.language.startsWith('ko') ? 'ko' : 'en';
  });

  useEffect(() => {
    localStorage.setItem('locale', locale);
    document.documentElement.setAttribute('lang', locale);
  }, [locale]);

  const toggleLocale = () => setLocale((prev) => (prev === 'ko' ? 'en' : 'ko'));

  const t = translations[locale];

  return { locale, toggleLocale, t };
}
