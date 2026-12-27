"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { apiFetch, type UserData } from "@/lib/api";
import { getUiCopy, type UiCopy } from "@/lib/i18n";
import { getLanguageOption } from "@/lib/languages";

const LANG_STORAGE_KEY = "gb_language_v1";

interface LanguageContextValue {
  language: string;
  setLanguage: (nextLang: string, persist?: boolean) => Promise<void>;
  copy: UiCopy;
  isFallback: boolean;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: "hinglish",
  setLanguage: async () => {},
  copy: getUiCopy("hinglish").copy,
  isFallback: false,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLangState] = useState<string>("hinglish");

  useEffect(() => {
    try {
      const cached = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (cached) setLangState(cached);
    } catch {
      // ignore storage errors
    }

    apiFetch<{ user: UserData }>("/api/me")
      .then((res) => {
        const serverLang = res.user?.profile?.language;
        if (serverLang) {
          setLangState(serverLang);
          try {
            window.localStorage.setItem(LANG_STORAGE_KEY, serverLang);
          } catch {}
        }
      })
      .catch(() => {
        // Not signed in yet
      });
  }, []);

  async function setLanguage(nextLang: string, persist = true) {
    setLangState(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {}
    if (persist) {
      try {
        await apiFetch("/api/me", {
          method: "PUT",
          body: JSON.stringify({ language: nextLang }),
        });
      } catch {
        // Ignore if not logged in or offline
      }
    }
  }

  const { copy, isFallback } = getUiCopy(language);
  const langLabel = getLanguageOption(language).label;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, copy, isFallback }}>
      {isFallback ? (
        <div
          role="status"
          className="mb-3 rounded-[12px] border border-[#2C323D] bg-[#1A1E26] px-3 py-2 text-[12px] text-[#A7B0BE]"
        >
          {copy.common.fallbackBanner} ({langLabel})
        </div>
      ) : null}
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
