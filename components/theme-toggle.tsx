"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { themeStorageKey } from "@/lib/theme";

const themeChange = "pictaper-theme-change";

function subscribe(callback: () => void) {
  window.addEventListener(themeChange, callback);
  return () => window.removeEventListener(themeChange, callback);
}

function isDark() {
  return document.documentElement.dataset.theme === "dark";
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function toggle() {
    const next = isDark() ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(themeStorageKey, next);
    } catch {
      // The current page can still switch themes when storage is unavailable.
    }
    window.dispatchEvent(new Event(themeChange));
  }

  return <button className="icon-button theme-toggle" type="button" aria-label="Dark mode" aria-pressed={dark} onClick={toggle}>
    <Moon className="theme-moon" size={17} aria-hidden="true" />
    <Sun className="theme-sun" size={18} aria-hidden="true" />
  </button>;
}
