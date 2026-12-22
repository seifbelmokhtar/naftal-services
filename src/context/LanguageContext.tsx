import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Lang } from '../i18n/types';
import { formatCurrencyDA, getStoredLang, saveStoredLang } from '../i18n/domain';
import { translate, TranslationKey } from '../i18n/translations';

interface LanguageContextValue {
  lang: Lang;
  isRtl: boolean;
  setLang: (next: Lang) => void;
  toggleLang: () => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  fmtDA: (amount: number | undefined | null) => string;
  pick: (fr: string, ar: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(getStoredLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    saveStoredLang(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: Lang = prev === 'fr' ? 'ar' : 'fr';
      saveStoredLang(next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = translate(lang, 'appTitle');
  }, [lang]);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => translate(lang, key, vars),
    [lang]
  );

  const fmtDA = useCallback(
    (amount: number | undefined | null) => formatCurrencyDA(amount, lang),
    [lang]
  );

  const pick = useCallback((fr: string, ar: string) => (lang === 'ar' ? ar : fr), [lang]);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isRtl: lang === 'ar',
        setLang,
        toggleLang,
        t,
        fmtDA,
        pick,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    const fallbackLang = getStoredLang();
    return {
      lang: fallbackLang,
      isRtl: fallbackLang === 'ar',
      setLang: saveStoredLang,
      toggleLang: () => saveStoredLang(fallbackLang === 'fr' ? 'ar' : 'fr'),
      t: (key, vars) => translate(fallbackLang, key, vars),
      fmtDA: (amt) => formatCurrencyDA(amt, fallbackLang),
      pick: (fr, ar) => (fallbackLang === 'ar' ? ar : fr),
    };
  }
  return ctx;
}
