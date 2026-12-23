import { useEffect, useState } from "preact/hooks";

export type Theme = "light" | "dark";

const STORAGE_KEY = "hargabarang.theme";

function readStoredTheme(): Theme | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : null;
  } catch {
    return null;
  }
}

function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "light";
  const stored = readStoredTheme();
  if (stored) return stored;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

let theme: Theme = getInitialTheme();
const listeners = new Set<(theme: Theme) => void>();

function syncSystemBarColor(next: Theme) {
  if (typeof document === "undefined") return;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = next === "dark" ? "#151b16" : "#f6faf6";
}

function applyTheme(next: Theme) {
  theme = next;
  syncSystemBarColor(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // localStorage unavailable (e.g. private mode) — theme just won't persist.
  }
  for (const listener of listeners) {
    listener(next);
  }
}

export function setTheme(next: Theme) {
  applyTheme(next);
}

export function toggleTheme() {
  applyTheme(theme === "dark" ? "light" : "dark");
}

syncSystemBarColor(theme);

export function useTheme() {
  const [value, setValue] = useState(theme);
  useEffect(() => {
    listeners.add(setValue);
    setValue(theme);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return { theme: value, toggleTheme, setTheme };
}

/**
 * Shared class-name tokens so every page/component uses the same dark-mode
 * palette instead of re-deriving it inline. Values are plain Tailwind
 * utility strings (no `dark:` variant, since v0 capsules can't ship a
 * Tailwind config to point `dark:` at a class strategy).
 */
export function useThemeColors() {
  const { theme: value, toggleTheme, setTheme } = useTheme();
  const dark = value === "dark";
  return {
    dark,
    toggleTheme,
    setTheme,
    /** App shell background + default text color. */
    page: dark ? "bg-[#151b16] text-[#edf5ef]" : "bg-[#f6faf6] text-[#1b251e]",
    /** Card / sheet surface. */
    card: dark ? "border border-[#3c4b40] bg-[#202a23]" : "border border-[#e8f3eb] bg-white",
    /** Border-only, for dividers, input outlines, etc. */
    border: dark ? "border-[#3c4b40]" : "border-[#dce8df]",
    /** Subtle inset surface (stat tiles, invite-code box, empty states). */
    subtle: dark ? "bg-[#2a352d]" : "bg-[#e8f3eb]",
    /** Primary heading / value text. */
    heading: dark ? "text-[#edf5ef]" : "text-[#1b251e]",
    /** Secondary / muted text. */
    muted: dark ? "text-[#b6c8ba]" : "text-[#5f6e62]",
    /** Small uppercase section labels. */
    label: dark
      ? "text-sm font-semibold text-[#b6c8ba]"
      : "text-sm font-semibold text-[#5f6e62]",
    /** Text input / textarea. */
    input: dark
      ? "border-[#3c4b40] bg-[#202a23] text-[#edf5ef] placeholder:text-[#a1b3a5]"
      : "border-[#dce8df] bg-white text-[#1b251e] placeholder:text-[#718074]",
    /** Accent heading (teal), e.g. page titles. */
    accent: dark ? "text-[#a5d8b8]" : "text-[#286b50]",
    /** Neutral image / skeleton placeholder background. */
    placeholder: dark ? "bg-[#2a352d]" : "bg-[#e8f3eb]",
    /** Icon sitting on a placeholder background (empty states, no-photo). */
    placeholderIcon: dark ? "text-[#738078]" : "text-[#bccbbf]",
    /** Floating menu / dropdown surface. */
    menu: dark ? "border-[#3c4b40] bg-[#202a23]" : "border-[#dce8df] bg-white",
    /** Inactive filter chip / pill (active state stays teal in both themes). */
    chip: dark
      ? "border-[#3c4b40] bg-[#202a23] text-[#d5e4d8]"
      : "border-[#dce8df] bg-white text-[#4d5e50]",
  };
}
