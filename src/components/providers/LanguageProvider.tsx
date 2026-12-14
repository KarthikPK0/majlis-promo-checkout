"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { MotionConfig } from "framer-motion";
import {
  translations,
  type Language,
  type TranslationKeys,
} from "@/lib/i18n/translations";

const STORAGE_KEY = "majlis_language";

type LanguageContextValue = {
  lang: Language;
  dir: "ltr" | "rtl";
  t: TranslationKeys;
  setLanguage: (next: Language) => void;
  toggleLanguage: () => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function applyDocumentDirection(lang: Language) {
  const dir = lang === "ar" ? "rtl" : "ltr";
  document.documentElement.lang = lang;
  document.documentElement.dir = dir;
}

function persistLanguage(lang: Language) {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage access errors
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>("en");
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let initialLang: Language = "en";
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "ar") {
        initialLang = saved;
      }
    } catch {
      // Ignore storage access errors
    }

    applyDocumentDirection(initialLang);
    setLang(initialLang);
    setIsReady(true);
  }, []);

  const setLanguage = useCallback((next: Language) => {
    applyDocumentDirection(next);
    persistLanguage(next);
    setLang(next);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLang((prev) => {
      const next: Language = prev === "en" ? "ar" : "en";
      applyDocumentDirection(next);
      persistLanguage(next);
      return next;
    });
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      t: translations[lang],
      setLanguage,
      toggleLanguage,
    }),
    [lang, setLanguage, toggleLanguage],
  );

  if (!isReady) {
    return null;
  }

  return (
    <MotionConfig reducedMotion="user">
      <LanguageContext.Provider value={value}>
        {children}
      </LanguageContext.Provider>
    </MotionConfig>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
