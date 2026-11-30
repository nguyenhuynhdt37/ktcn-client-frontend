"use client";

import type { HTMLAttributes } from "react";
import { useRouter, usePathname } from "@/i18n/routing";
import { useParams } from "next/navigation";
import { languageSwitchTarget } from "@/features/cet/utils/links";
import styles from "@/features/cet/cet.module.css";

export function ChromeLanguageSwitcher({
  locale,
  onLanguage,
  preview = false,
  className,
  ...props
}: {
  locale: string;
  onLanguage?: (locale: "vi" | "en") => void;
  preview?: boolean;
} & HTMLAttributes<HTMLDivElement>) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const isEn = locale === "en";
  function switchLanguage(next: "vi" | "en") {
    if (preview || next === locale) return;
    if (onLanguage) {
      onLanguage(next);
      return;
    }
    router.replace(
      languageSwitchTarget(
        pathname,
        Object.fromEntries(new URLSearchParams(window.location.search)),
        Boolean(params.slug),
      ) as Parameters<typeof router.replace>[0],
      { locale: next },
    );
  }
  return (
    <div
      {...props}
      className={[styles.languages, className].filter(Boolean).join(" ")}
      role="group"
      aria-label={isEn ? "Language" : "Ngôn ngữ"}
    >
      <button
        type="button"
        aria-label="Tiếng Việt"
        aria-pressed={!isEn}
        onClick={() => switchLanguage("vi")}
      >
        <span className={styles.flagVi} aria-hidden="true">
          ★
        </span>
      </button>
      <button
        type="button"
        aria-label="English"
        aria-pressed={isEn}
        onClick={() => switchLanguage("en")}
      >
        <svg className={styles.flagEn} viewBox="0 0 60 40" aria-hidden="true" focusable="false">
          <rect width="60" height="40" fill="#012169" />
          <path d="M0 0 60 40M60 0 0 40" stroke="#fff" strokeWidth="8" />
          <path d="M0 0 60 40M60 0 0 40" stroke="#c8102e" strokeWidth="3" />
          <path d="M30 0v40M0 20h60" stroke="#fff" strokeWidth="13" />
          <path d="M30 0v40M0 20h60" stroke="#c8102e" strokeWidth="8" />
        </svg>
      </button>
    </div>
  );
}
