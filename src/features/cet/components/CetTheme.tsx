"use client";

import { useEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { ArrowUp } from "lucide-react";
import type { ThemePreset } from "@/features/setting/types/setting.types";
import { buildCustomThemeVariables, resolveThemePreset } from "../utils/theme";
import {
  VISITOR_THEMES,
  buildVisitorThemeScript,
  visitorThemeStore,
  type VisitorTheme,
} from "../utils/visitor-theme";
import { ThemePicker } from "./ThemePicker";
import styles from "../cet.module.css";

export function CetTheme({
  children,
  locale,
  themePreset,
  customThemeColor,
  nonce,
}: {
  children: ReactNode;
  locale: string;
  themePreset?: ThemePreset | string | null;
  customThemeColor?: string | null;
  nonce?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const isEn = locale === "en";
  const adminTheme = resolveThemePreset(themePreset);
  const customVariables =
    adminTheme === "custom" ? buildCustomThemeVariables(customThemeColor) : undefined;
  const choice = useSyncExternalStore<VisitorTheme | null>(
    visitorThemeStore.subscribe,
    visitorThemeStore.get,
    () => null,
  );
  const defaultColor =
    customVariables?.["--cet"] ??
    VISITOR_THEMES.find((theme) => theme.value === adminTheme)?.color ??
    VISITOR_THEMES[0].color;

  // Publish the sticky nav's real height as --cet-nav-h so in-page anchors
  // (scroll-margin-top) clear it at every breakpoint.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let observer: ResizeObserver | undefined;
    let observed: Element | null = null;
    let frame = 0;
    const publish = () => {
      if (observed) {
        root.style.setProperty(
          "--cet-nav-h",
          `${Math.round(observed.getBoundingClientRect().height)}px`,
        );
      }
    };
    const attach = () => {
      const nav = root.querySelector(`.${styles.mainnav}`);
      if (!nav) return false;
      observed = nav;
      publish();
      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(publish);
        observer.observe(nav);
      }
      return true;
    };
    if (!attach()) frame = requestAnimationFrame(attach);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      root.style.removeProperty("--cet-nav-h");
    };
  }, []);

  return (
    <div
      className={styles.site}
      data-cet-theme={choice ?? adminTheme}
      style={choice ? undefined : (customVariables as CSSProperties | undefined)}
      ref={rootRef}
      // The script below may already have applied the visitor's saved theme.
      suppressHydrationWarning
    >
      <script
        // Runs only from server HTML; React warns about executable scripts rendered on the client.
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: buildVisitorThemeScript() }}
      />
      {children}
      <ThemePicker
        locale={locale}
        choice={choice}
        defaultColor={defaultColor}
        onChoose={visitorThemeStore.set}
      />
      <a
        className={`${styles.fab} ${styles.toTop}`}
        href="#cet-top"
        aria-label={isEn ? "Back to top" : "Lên đầu trang"}
      >
        <ArrowUp size={20} />
      </a>
    </div>
  );
}
