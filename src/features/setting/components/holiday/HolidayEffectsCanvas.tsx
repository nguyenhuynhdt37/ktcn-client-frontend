"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Pause, Play, Sparkles, X } from "lucide-react";
import type { ResolvedSpecialEffect } from "../../utils/special-effect";
import styles from "./holiday-effects.module.css";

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
    delay: `${((i * 1.7) % 9).toFixed(1)}s`,
    duration: `${10 + ((i * 2.3) % 8)}s`,
    size: `${9 + (i % 5) * 2}px`,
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
  const [paused, setPaused] = useState(false);
  const motionStopped = reducedMotion || paused || hidden;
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

  const particleCount = useMemo(() => {
    if (dismissed || reducedMotion) return 0;
    return effect.intensity === "normal" ? 24 : 14;
  }, [dismissed, reducedMotion, effect.intensity]);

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
  const stopLabel = locale === "en" ? "Turn off holiday effects" : "Tắt hiệu ứng ngày lễ";
  const pauseLabel =
    locale === "en"
      ? paused
        ? "Play animation"
        : "Pause animation"
      : paused
        ? "Phát hiệu ứng"
        : "Tạm dừng hiệu ứng";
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
        >
          <div className={styles.bannerInner}>
            <div className={styles.bannerContent}>
              <span className={styles.badge}>
                <Sparkles size={12} aria-hidden="true" />
                {effect.badge}
              </span>
              <div className={styles.textGroup}>
                <strong className={styles.title}>{effect.title}</strong>
                <details className={styles.greetingDetails}>
                  <summary>{locale === "en" ? "Read greeting" : "Xem lời chúc"}</summary>
                  <p className={styles.message}>{effect.message}</p>
                </details>
              </div>
            </div>
            <div className={styles.controls}>
              {!reducedMotion && (
                <button
                  type="button"
                  className={styles.closeBtn}
                  onClick={() => setPaused(!paused)}
                  aria-label={pauseLabel}
                  aria-pressed={paused}
                >
                  {paused ? (
                    <Play size={16} aria-hidden="true" />
                  ) : (
                    <Pause size={16} aria-hidden="true" />
                  )}
                </button>
              )}
              <button
                type="button"
                className={styles.closeBtn}
                onClick={dismissEffect}
                aria-label={stopLabel}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {!showBanner && (
        <div className={styles.floatingClose}>
          {!reducedMotion && (
            <button
              type="button"
              className={styles.closeBtn}
              onClick={() => setPaused(!paused)}
              aria-label={pauseLabel}
              aria-pressed={paused}
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
          )}
          <button
            type="button"
            className={styles.closeBtn}
            onClick={dismissEffect}
            aria-label={stopLabel}
          >
            <X size={16} />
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
