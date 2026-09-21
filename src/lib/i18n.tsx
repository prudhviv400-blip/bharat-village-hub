import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";
import { useProfile } from "./profile";
import { en, seeded, type StringKey, type Strings } from "./i18n-strings";
import { getTranslations } from "./translate.functions";
import { languageCode, languageFont, languageForState, rtlLanguages } from "./languages";

const LANG_KEY = "rr-language";
const MANUAL_KEY = "rr-language-manual";
const STATE_KEY = "rr-state";

type I18nValue = {
  language: string;
  setLanguage: (language: string) => void;
  state: string | null;
  setState: (state: string) => void;
  rtl: boolean;
  t: (key: StringKey) => string;
};

const I18nContext = createContext<I18nValue>({
  language: "English",
  setLanguage: () => {},
  state: null,
  setState: () => {},
  rtl: false,
  t: (key) => en[key],
});

function readLocal(key: string) {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { data: profile } = useProfile(user?.id);
  const [language, setLanguageState] = useState("English");
  const [state, setStateValue] = useState<string | null>(null);
  const [manual, setManual] = useState(false);
  const fetchTranslations = useServerFn(getTranslations);

  // Load the guest choice from local storage after hydration.
  useEffect(() => {
    const saved = readLocal(LANG_KEY);
    if (saved) setLanguageState(saved);
    setManual(readLocal(MANUAL_KEY) === "1");
    setStateValue(readLocal(STATE_KEY));
  }, []);

  // A signed-in profile wins over the guest default, but never over a manual pick.
  useEffect(() => {
    if (!profile) return;
    if (profile.state && !readLocal(STATE_KEY)) setStateValue(profile.state);
    if (!manual && profile.preferred_language) setLanguageState(profile.preferred_language);
  }, [profile, manual]);

  const persistLanguage = useCallback(
    (next: string, isManual: boolean) => {
      setLanguageState(next);
      try {
        window.localStorage.setItem(LANG_KEY, next);
        if (isManual) {
          window.localStorage.setItem(MANUAL_KEY, "1");
          setManual(true);
        }
      } catch {
        // storage unavailable; the choice still applies for this visit
      }
      if (user) void supabase.from("profiles").update({ preferred_language: next }).eq("id", user.id);
    },
    [user],
  );

  const setLanguage = useCallback((next: string) => persistLanguage(next, true), [persistLanguage]);

  const setState = useCallback(
    (next: string) => {
      setStateValue(next);
      try {
        window.localStorage.setItem(STATE_KEY, next);
      } catch {
        // ignore
      }
      if (user) void supabase.from("profiles").update({ state: next }).eq("id", user.id);
      if (!manual) persistLanguage(languageForState(next), false);
    },
    [manual, persistLanguage, user],
  );

  const { data } = useQuery({
    queryKey: ["ui-translations", language],
    queryFn: () => fetchTranslations({ data: { language } }),
    enabled: language !== "English",
    staleTime: Infinity,
  });

  const strings: Strings = useMemo(
    () => ({ ...(seeded[language] ?? {}), ...(data?.strings ?? {}), ...(seeded[language] ?? {}) }),
    [language, data],
  );

  const rtl = rtlLanguages.includes(language);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = languageCode[language] ?? "en";
    root.dir = rtl ? "rtl" : "ltr";
    root.style.setProperty("--font-active", languageFont[language] ?? languageFont["English"]!);
    document.body.style.fontFamily = languageFont[language] ?? languageFont["English"]!;
  }, [language, rtl]);

  const t = useCallback((key: StringKey) => strings[key] || en[key], [strings]);

  return (
    <I18nContext.Provider value={{ language, setLanguage, state, setState, rtl, t }}>{children}</I18nContext.Provider>
  );
}

export const useI18n = () => useContext(I18nContext);
export const useT = () => useI18n().t;
