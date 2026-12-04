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

type Preferences = {
  reduced: boolean;
  notify: (message: string) => void;
  copy: (value: string, success: string, failure: string) => Promise<void>;
};

const Context = createContext<Preferences | null>(null);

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
  const reduced = useSyncExternalStore(
    subscribeDeviceReduced,
    getDeviceReducedSnapshot,
    getServerFalse,
  );
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => setMessage(""), 2800);
    return () => clearTimeout(id);
  }, [message]);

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
        reduced,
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
