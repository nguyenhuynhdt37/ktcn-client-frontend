import type { ThemePreset } from "../../setting/types/setting.types.ts";

/** Colours a visitor can pick. `color` mirrors each theme's --cet in cet.module.css. */
export const VISITOR_THEMES = [
  { value: "red", vi: "Đỏ đô", en: "Burgundy", color: "#860012" },
  { value: "wine", vi: "Đỏ rượu vang", en: "Wine", color: "#6d1139" },
  { value: "copper", vi: "Nâu đồng", en: "Copper", color: "#7b3a10" },
  { value: "vinh", vi: "Xanh Vinh", en: "Vinh blue", color: "#0b4f9c" },
  { value: "green", vi: "Xanh lục thẫm", en: "Forest green", color: "#1d5a46" },
  { value: "charcoal", vi: "Xám than", en: "Charcoal", color: "#3b3436" },
] as const satisfies readonly { value: ThemePreset; vi: string; en: string; color: string }[];

export type VisitorTheme = (typeof VISITOR_THEMES)[number]["value"];

export const VISITOR_THEME_STORAGE_KEY = "cet-visitor-theme";

/** `null` means the visitor follows the theme configured by the admin. */
export function resolveVisitorTheme(raw?: string | null): VisitorTheme | null {
  return VISITOR_THEMES.find((theme) => theme.value === raw)?.value ?? null;
}

export function createVisitorThemeStore(
  getStorage: () => Pick<Storage, "getItem" | "setItem" | "removeItem">,
) {
  const listeners = new Set<() => void>();
  // Used only when the browser blocks storage, so the choice lasts for this visit.
  let fallback: VisitorTheme | null = null;

  return {
    get(): VisitorTheme | null {
      try {
        return resolveVisitorTheme(getStorage().getItem(VISITOR_THEME_STORAGE_KEY)) ?? fallback;
      } catch {
        return fallback;
      }
    },
    set(theme: VisitorTheme | null) {
      try {
        if (theme) getStorage().setItem(VISITOR_THEME_STORAGE_KEY, theme);
        else getStorage().removeItem(VISITOR_THEME_STORAGE_KEY);
        fallback = null;
      } catch {
        fallback = theme;
      }
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      // Keep other open tabs in step.
      if (typeof window !== "undefined") window.addEventListener("storage", listener);
      return () => {
        listeners.delete(listener);
        if (typeof window !== "undefined") window.removeEventListener("storage", listener);
      };
    },
  };
}

export const visitorThemeStore = createVisitorThemeStore(() => window.localStorage);

/**
 * Runs while the HTML is parsed, as the first child of the themed root, so a saved
 * choice is applied before first paint. Clearing `style` drops the admin's custom colour.
 */
export function buildVisitorThemeScript(): string {
  const values = JSON.stringify(VISITOR_THEMES.map((theme) => theme.value));
  const key = JSON.stringify(VISITOR_THEME_STORAGE_KEY);
  return `(function(){try{var t=localStorage.getItem(${key});if(${values}.indexOf(t)<0)return;var s=document.currentScript.parentElement;s.setAttribute("data-cet-theme",t);s.removeAttribute("style")}catch(e){}})()`;
}
