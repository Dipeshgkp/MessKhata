"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { Language, TranslationDictionary, TRANSLATIONS } from "@/lib/i18n/translations";
import { createClient } from "@/lib/supabase/client";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: keyof TranslationDictionary, fallback?: string) => string;
  translations: TranslationDictionary;
}

const LanguageContext = createContext<LanguageContextType>({
  language: "en",
  setLanguage: () => {},
  t: (key) => TRANSLATIONS.en[key] || String(key),
  translations: TRANSLATIONS.en,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);

    // 1. Check localStorage first
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("mk_lang") as Language | null;
      if (stored && (stored === "en" || stored === "hi" || stored === "mr")) {
        setLanguageState(stored);
        document.documentElement.lang = stored;
        return;
      }
    }

    // 2. Fall back to logged-in user profile if exists
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        (supabase.from("profiles") as any)
          .select("preferred_language")
          .eq("id", user.id)
          .maybeSingle()
          .then(({ data }: any) => {
            const pref = data?.preferred_language as Language | undefined;
            if (pref && (pref === "en" || pref === "hi" || pref === "mr")) {
              setLanguageState(pref);
              document.documentElement.lang = pref;
              if (typeof window !== "undefined") {
                localStorage.setItem("mk_lang", pref);
              }
            }
          });
      }
    });
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== "undefined") {
      localStorage.setItem("mk_lang", lang);
      document.documentElement.lang = lang;
    }

    // Also persist to Supabase profile if user is logged in
    try {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user) {
          (supabase.from("profiles") as any)
            .update({ preferred_language: lang })
            .eq("id", user.id)
            .then(() => {});
        }
      });
    } catch (e) {
      // Non-blocking
    }
  }, []);

  const t = useCallback(
    (key: keyof TranslationDictionary, fallback?: string): string => {
      const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
      return dict[key] ?? TRANSLATIONS.en[key] ?? fallback ?? String(key);
    },
    [language]
  );

  const translations = TRANSLATIONS[language] || TRANSLATIONS.en;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, translations }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
