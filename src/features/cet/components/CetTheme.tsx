"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { ArrowUp } from "lucide-react";
import type { ThemePreset } from "@/features/setting/types/setting.types";
import { buildCustomThemeVariables, resolveThemePreset } from "../utils/theme";
import styles from "../cet.module.css";

export function CetTheme({
  children,
  locale,
  themePreset,
  customThemeColor,
}: {
  children: ReactNode;
  locale: string;
  themePreset?: ThemePreset | string | null;
  customThemeColor?: string | null;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const isEn = locale === "en";
  const resolvedTheme = resolveThemePreset(themePreset);
  const customStyle =
    resolvedTheme === "custom"
      ? (buildCustomThemeVariables(customThemeColor) as CSSProperties | undefined)
      : undefined;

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
      data-cet-theme={resolvedTheme}
      style={customStyle}
      ref={rootRef}
    >
      {children}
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
