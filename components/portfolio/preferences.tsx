"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { Locale } from "@/lib/portfolio/content";

export type Theme = "dark" | "light";

type Preferences = {
  theme: Theme;
  dark: boolean;
  reduced: boolean;
  toggleTheme: () => void;
  notify: (message: string) => void;
  copy: (value: string, success: string, failure: string) => Promise<void>;
};

const Context = createContext<Preferences | null>(null);

const THEME_STORAGE_KEY = "portfolio-theme";
const themeListeners = new Set<() => void>();

function emitThemeChange() {
  for (const listener of themeListeners) listener();
}

function subscribeTheme(onStoreChange: () => void) {
  themeListeners.add(onStoreChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    themeListeners.delete(onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

function getThemeSnapshot(): Theme {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "light"
      ? "light"
      : "dark";
  } catch {
    return "dark";
  }
}

const getServerTheme = (): Theme => "dark";

function subscribeDeviceReduced(onStoreChange: () => void) {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function getDeviceReducedSnapshot() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const getServerFalse = () => false;

export function usePreferences() {
  const context = useContext(Context);
  if (!context) throw new Error("Preferences provider is missing");
  return context;
}

export function PreferencesProvider({
  children,
  lang,
}: {
  children: ReactNode;
  lang: Locale;
}) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerTheme,
  );
  const reduced = useSyncExternalStore(
    subscribeDeviceReduced,
    getDeviceReducedSnapshot,
    getServerFalse,
  );
  const [message, setMessage] = useState("");
  const dark = theme === "dark";

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "light" ? "#eef1f6" : "#090a0e");
  }, [theme]);

  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => setMessage(""), 2800);
    return () => clearTimeout(id);
  }, [message]);

  const toggleTheme = useCallback(() => {
    const next: Theme = getThemeSnapshot() === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {}
    emitThemeChange();
  }, []);

  const copy = useCallback(
    async (value: string, success: string, failure: string) => {
      try {
        await navigator.clipboard.writeText(value);
        setMessage(success);
      } catch {
        setMessage(failure);
      }
    },
    [],
  );

  return (
    <Context.Provider
      value={{
        theme,
        dark,
        reduced,
        toggleTheme,
        notify: setMessage,
        copy,
      }}
    >
      {children}
      <div
        role="status"
        aria-live="polite"
        className={`toast${message ? " visible" : ""}`}
        lang={lang === "pt" ? "pt-BR" : "en"}
      >
        {message}
      </div>
    </Context.Provider>
  );
}
