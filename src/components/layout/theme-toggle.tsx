"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Switch } from "@/components/ui/switch";

const THEME_STORAGE_KEY = "soc-academy-theme";
const THEME_EVENT = "soc-academy-theme-change";

function subscribeTheme(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function getClientThemeSnapshot(): "dark" | "light" {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === "light"
      ? "light"
      : "dark";
  } catch {
    return "dark";
  }
}

function getServerThemeSnapshot(): "dark" | "light" {
  return "dark";
}

function applyThemeClass(theme: "dark" | "light") {
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
    root.classList.remove("light");
  } else {
    root.classList.add("light");
    root.classList.remove("dark");
  }
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getClientThemeSnapshot,
    getServerThemeSnapshot,
  );
  const isDark = theme === "dark";

  useEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  function handleChange(nextDark: boolean) {
    const nextTheme = nextDark ? "dark" : "light";
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignora indisponibilidade de storage no navegador
    }
    applyThemeClass(nextTheme);
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return (
    <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5">
      <span className="text-xs font-medium text-[var(--text-secondary)]">
        Modo Escuro
      </span>
      <Switch
        checked={isDark}
        onCheckedChange={handleChange}
        ariaLabel="Alternar modo escuro"
      />
    </div>
  );
}
