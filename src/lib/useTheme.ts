"use client";

import { useCallback, useSyncExternalStore } from "react";

export type StudioTheme = "dark" | "light";

const THEME_STORAGE_KEY = "tt_theme";
const THEME_EVENT = "studio-theme-change";

function readThemeFromDom(): StudioTheme {
  if (typeof document === "undefined") return "dark";
  const attr = document.documentElement.getAttribute("data-theme");
  return attr === "light" ? "light" : "dark";
}

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(THEME_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(THEME_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

export function useStudioTheme() {
  const theme = useSyncExternalStore<StudioTheme>(
    subscribeTheme,
    readThemeFromDom,
    () => "dark"
  );

  const setTheme = useCallback((next: StudioTheme) => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", next);
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage failures
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(THEME_EVENT));
    }
  }, []);

  const toggleTheme = useCallback(() => {
    const current = readThemeFromDom();
    setTheme(current === "dark" ? "light" : "dark");
  }, [setTheme]);

  return { theme, setTheme, toggleTheme };
}
