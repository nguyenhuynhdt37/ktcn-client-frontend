"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Palette, X } from "lucide-react";
import { VISITOR_THEMES, type VisitorTheme } from "../utils/visitor-theme";
import styles from "../cet.module.css";

interface ThemePickerProps {
  locale: string;
  /** `null` when the visitor follows the admin's theme. */
  choice: VisitorTheme | null;
  defaultColor: string;
  onChoose: (theme: VisitorTheme | null) => void;
}

export function ThemePickerPanel({
  id,
  locale,
  choice,
  defaultColor,
  onChoose,
}: ThemePickerProps & { id: string }) {
  const isEn = locale === "en";
  const options = [
    { value: null, vi: "Mặc định của trường", en: "Site default", color: defaultColor },
    ...VISITOR_THEMES,
  ];
  return (
    <div className={styles.themePanel} id={id} role="group" aria-labelledby={`${id}-title`}>
      <strong id={`${id}-title`}>{isEn ? "Theme colour" : "Màu giao diện"}</strong>
      {options.map((option) => (
        <button
          key={option.value ?? "default"}
          type="button"
          aria-pressed={choice === option.value}
          onClick={() => onChoose(option.value)}
        >
          <span className={styles.swatch} style={{ background: option.color }} aria-hidden="true" />
          {isEn ? option.en : option.vi}
          {choice === option.value && <Check size={16} aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}

export function ThemePicker(props: ThemePickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const isEn = props.locale === "en";

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [open]);

  return (
    <div
      className={styles.themePicker}
      ref={rootRef}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        setOpen(false);
        toggleRef.current?.focus();
      }}
    >
      <button
        className={styles.fab}
        ref={toggleRef}
        type="button"
        aria-label={isEn ? "Choose theme colour" : "Chọn màu giao diện"}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={20} aria-hidden="true" /> : <Palette size={20} aria-hidden="true" />}
      </button>
      {/* After the button in the DOM so Tab moves from it into the choices. */}
      {open && <ThemePickerPanel {...props} id={panelId} />}
    </div>
  );
}
