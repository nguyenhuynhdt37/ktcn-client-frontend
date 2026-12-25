"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { BookOpen, Flower2, GraduationCap, TreePine, X } from "lucide-react";
import type { ResolvedSpecialEffect } from "../../utils/special-effect";
import { resolveSettingMediaUrl } from "../../services/settingService";
import styles from "./holiday-effects.module.css";

const holidayIcons = {
  tet: Flower2,
  noel: TreePine,
  teachers_day: BookOpen,
  celebration: GraduationCap,
};

interface ParticleSpec {
  id: number;
  left: string;
  delay: string;
  duration: string;
  size: string;
  variant: "alt" | "primary";
}

function buildParticles(count: number): ParticleSpec[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    left: `${((i * 37 + 11) % 96) + 2}%`,
    delay: `${(-((i * 1.7) % 14)).toFixed(1)}s`,
    duration: `${10 + ((i * 2.3) % 8)}s`,
    size: `${12 + (i % 5) * 3}px`,
    variant: i % 2 === 0 ? "primary" : "alt",
  }));
}

function subscribeReducedMotion(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function readSessionFlag(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function subscribeVisibility(callback: () => void) {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}

export function HolidayEffectsCanvas({
  effect,
  locale,
}: {
  effect: ResolvedSpecialEffect;
  locale: string;
}) {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );
  const hidden = useSyncExternalStore(
    subscribeVisibility,
    () => document.hidden,
    () => true,
  );
  const motionStopped = reducedMotion || hidden;
  const [dismissed, setDismissed] = useState<boolean>(() => readSessionFlag(effect.dismissKey));
  const marker = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    const site = marker.current?.closest<HTMLElement>("[data-cet-theme]");
    if (!site || dismissed) return;
    site.dataset.holiday = effect.effectType;
    site.dataset.holidayPaused = String(motionStopped);
    return () => {
      delete site.dataset.holiday;
      delete site.dataset.holidayPaused;
    };
  }, [dismissed, effect.effectType, motionStopped]);

  useEffect(() => {
    const site = marker.current?.closest<HTMLElement>("[data-cet-theme]");
    if (!site || dismissed || !effect.logoDecorationKey) return;
    const url = resolveSettingMediaUrl(effect.logoDecorationKey);
    if (!url) return;
    let cancelled = false;
    const preload = new window.Image();
    const clear = () => {
      delete site.dataset.holidayCustomLogo;
      site.style.removeProperty("--holiday-logo-decoration");
    };
    preload.onload = () => {
      if (cancelled) return;
      site.style.setProperty("--holiday-logo-decoration", `url(${JSON.stringify(url)})`);
      site.dataset.holidayCustomLogo = "true";
    };
    preload.onerror = () => {
      if (!cancelled) clear();
    };
    preload.src = url;
    return () => {
      cancelled = true;
      preload.onload = null;
      preload.onerror = null;
      clear();
    };
  }, [dismissed, effect.logoDecorationKey]);

  const particleCount = useMemo(() => {
    if (dismissed || reducedMotion) return 0;
    if (effect.effectType === "noel") return effect.intensity === "normal" ? 40 : 28;
    return effect.intensity === "normal" ? 24 : 14;
  }, [dismissed, reducedMotion, effect.effectType, effect.intensity]);

  const particles = useMemo(() => buildParticles(particleCount), [particleCount]);

  const dismissEffect = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(effect.dismissKey, "1");
    } catch {
      // Ignore storage quota / private mode errors
    }
  };

  const showBanner = effect.showGreetingBanner && !dismissed;
  const showAnimation = particles.length > 0;
  const BadgeIcon = holidayIcons[effect.effectType];
  const stopLabel = locale === "en" ? "Turn off holiday effects" : "Tắt hiệu ứng ngày lễ";
  if (dismissed) return null;

  return (
    <>
      <span ref={marker} hidden />
      {!dismissed && (
        <div
          className={`${styles.ambient} ${styles[`ambient_${effect.effectType}`] ?? ""}`}
          aria-hidden="true"
        />
      )}
      {showBanner && (
        <aside
          className={`${styles.banner} ${styles[`banner_${effect.effectType}`] ?? ""}`}
          aria-label={locale === "en" ? "Holiday greeting" : "Lời chúc sự kiện"}
          data-paused={motionStopped}
        >
          <div className={styles.bannerInner}>
            <div className={styles.bannerContent}>
              <span className={styles.badge}>
                <BadgeIcon size={14} aria-hidden="true" />
                {effect.badge}
              </span>
              <div className={styles.textGroup}>
                <div className={styles.ticker}>
                  <div
                    className={styles.tickerTrack}
                    style={{
                      animationDuration: `${Math.max(24, (effect.title.length + effect.message.length) * 0.3)}s`,
                    }}
                  >
                    {[false, true].map((duplicate) => (
                      <span
                        key={String(duplicate)}
                        className={styles.tickerItem}
                        aria-hidden={duplicate || undefined}
                      >
                        <strong className={styles.title}>{effect.title}</strong>
                        <span className={styles.separator} aria-hidden="true">
                          ·
                        </span>
                        <span className={styles.inlineMessage}>{effect.message}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className={styles.controls}>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={dismissEffect}
                aria-label={stopLabel}
              >
                <X size={13} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {!showBanner && (
        <div className={styles.floatingClose} data-holiday-close>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={dismissEffect}
            aria-label={stopLabel}
          >
            <X size={13} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      )}

      {showAnimation && (
        <div className={styles.overlay} aria-hidden="true" data-paused={motionStopped}>
          {particles.map((p) => (
            <span
              key={p.id}
              className={`${styles.particle} ${styles[`fx_${effect.effectType}`]} ${
                p.variant === "alt" ? styles.particleAlt : ""
              }`}
              style={{
                left: p.left,
                animationDelay: p.delay,
                animationDuration: p.duration,
                width: p.size,
                height: p.size,
                fontSize: p.size,
              }}
            >
              {effect.effectType === "noel" ? "❄" : effect.effectType === "celebration" ? "✦" : "✿"}
            </span>
          ))}
        </div>
      )}
    </>
  );
}
