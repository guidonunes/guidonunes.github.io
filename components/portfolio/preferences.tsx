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
  deviceReduced: boolean;
  toggleMotion: () => void;
  notify: (message: string) => void;
  copy: (value: string, success: string, failure: string) => Promise<void>;
};

const Context = createContext<Preferences | null>(null);

const motionListeners = new Set<() => void>();

function emitMotionChange() {
  for (const listener of motionListeners) listener();
}

function subscribeDeviceReduced(onStoreChange: () => void) {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function getDeviceReducedSnapshot() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function subscribeUserMotionOff(onStoreChange: () => void) {
  motionListeners.add(onStoreChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === "portfolio-motion") onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    motionListeners.delete(onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

function getUserMotionOffSnapshot() {
  try {
    return localStorage.getItem("portfolio-motion") === "off";
  } catch {
    return false;
  }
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
  const deviceReduced = useSyncExternalStore(
    subscribeDeviceReduced,
    getDeviceReducedSnapshot,
    getServerFalse,
  );
  const userOff = useSyncExternalStore(
    subscribeUserMotionOff,
    getUserMotionOffSnapshot,
    getServerFalse,
  );
  const [message, setMessage] = useState("");
  const reduced = userOff || deviceReduced;

  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.dataset.motion = reduced ? "off" : "on";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", "#0c1017");
  }, [reduced]);

  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => setMessage(""), 2800);
    return () => clearTimeout(id);
  }, [message]);

  const toggleMotion = useCallback(() => {
    if (deviceReduced) return;
    const currentlyOff = getUserMotionOffSnapshot();
    const nextOff = !currentlyOff;
    try {
      localStorage.setItem("portfolio-motion", nextOff ? "off" : "on");
    } catch {}
    emitMotionChange();
    setMessage(
      nextOff
        ? lang === "pt"
          ? "Animações desativadas"
          : "Motion disabled"
        : lang === "pt"
          ? "Animações ativadas"
          : "Motion enabled",
    );
  }, [deviceReduced, lang]);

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
        deviceReduced,
        toggleMotion,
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
