import { useCallback, useEffect, useState } from "preact/hooks";

/**
 * Dark is the product's default, not an inherited OS preference — so this is
 * two states rather than three. An earlier version tracked a "system" choice
 * via prefers-color-scheme; that's the right call for a site with no opinion,
 * but it directly contradicts having a default of our own, and carrying both
 * meant "default" silently meant different things on different machines.
 *
 * The default is expressed in CSS (`color-scheme: dark` on :root), not here.
 * This hook therefore only ever writes an attribute to OVERRIDE that, which is
 * what keeps the common case free of both JavaScript and a flash: a first-time
 * visitor paints dark before this module has even run.
 */
export type Theme = "dark" | "light";

const DEFAULT_THEME: Theme = "dark";
const STORAGE_KEY = "speedtest4u.theme";

function readStored(): Theme {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw === "light" || raw === "dark" ? raw : DEFAULT_THEME;
  } catch {
    // Private browsing and blocked-storage modes throw on access rather than
    // returning null, so this needs catching, not a null check.
    return DEFAULT_THEME;
  }
}

export function useTheme() {
  // Starts at the default to match the pre-rendered HTML; the stored choice is
  // read straight after. The script in index.html has already coloured the page.
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME);
  useEffect(() => setTheme(readStored()), []);

  const toggle = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    const root = document.documentElement;
    if (next === DEFAULT_THEME) root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", next);
    // The browser's own bar on phones.
    const bar = document.querySelector<HTMLMetaElement>("meta[name=theme-color]");
    if (bar) bar.content = getComputedStyle(document.body).backgroundColor;
    try {
      if (next === DEFAULT_THEME) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable; the choice still holds until the page reloads */
    }
  }, [theme]);

  return { theme, toggle };
}
