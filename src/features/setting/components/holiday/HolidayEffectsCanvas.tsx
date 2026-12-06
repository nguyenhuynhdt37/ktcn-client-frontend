"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Pause, Play, Sparkles, X } from "lucide-react";
import Image from "next/image";
import type { Fireworks } from "fireworks-js";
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
  const [playFireworks, setPlayFireworks] = useState<boolean>(() => {
    if (effect.effectType !== "tet" && effect.effectType !== "celebration") {
      return false;
    }
    if (getReducedMotionSnapshot() || readSessionFlag(effect.dismissKey)) return false;
    return !readSessionFlag(`${effect.dismissKey}_fw`);
  });
  const fwContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!playFireworks || motionStopped || !fwContainerRef.current) return;
    try {
      window.sessionStorage.setItem(`${effect.dismissKey}_fw`, "1");
    } catch {
      // Ignore storage quota / private mode errors
    }

    const container = fwContainerRef.current;
    let cancelled = false;
    let instance: Fireworks | null = null;
    const stopTimer = window.setTimeout(() => setPlayFireworks(false), 5500);

    void import("fireworks-js")
      .then(({ Fireworks: FireworksCtor }) => {
        if (cancelled) return;
        instance = new FireworksCtor(container, {
          autoresize: true,
          opacity: 0.78,
          acceleration: 1.04,
          friction: 0.98,
          gravity: 1.35,
          particles: effect.intensity === "normal" ? 55 : 38,
          traceLength: 3,
          traceSpeed: 14,
          explosion: 4.8,
          intensity: effect.intensity === "normal" ? 16 : 10,
          flickering: 40,
          lineStyle: "round",
          delay: { min: 35, max: 65 },
          rocketsPoint: { min: 25, max: 75 },
          sound: { enabled: false },
        });
        instance.start();
      })
      .catch(() => {
        // Decorative animation is optional; a failed chunk must never break the page.
        if (!cancelled) setPlayFireworks(false);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(stopTimer);
      instance?.stop(true);
    };
  }, [playFireworks, motionStopped, effect.dismissKey, effect.intensity]);

  const particleCount = useMemo(() => {
    if (dismissed || reducedMotion || effect.effectType === "celebration") return 0;
    return effect.intensity === "normal" ? 14 : 8;
  }, [dismissed, reducedMotion, effect.effectType, effect.intensity]);

  const particles = useMemo(() => buildParticles(particleCount), [particleCount]);

  const dismissEffect = () => {
    setDismissed(true);
    setPlayFireworks(false);
    try {
      window.sessionStorage.setItem(effect.dismissKey, "1");
    } catch {
      // Ignore storage quota / private mode errors
    }
  };

  const showBanner = effect.showGreetingBanner && !dismissed;
  const showAnimation = particles.length > 0 || (playFireworks && !reducedMotion);
  const stopLabel = locale === "en" ? "Turn off holiday effects" : "Tắt hiệu ứng ngày lễ";
  const pauseLabel =
    locale === "en"
      ? paused
        ? "Play animation"
        : "Pause animation"
      : paused
        ? "Phát hiệu ứng"
        : "Tạm dừng hiệu ứng";
  if (!showBanner && !showAnimation) return null;

  return (
    <>
      {showBanner && (
        <aside
          className={`${styles.banner} ${styles[`banner_${effect.effectType}`]}`}
          aria-label={locale === "en" ? "Holiday greeting" : "Lời chúc sự kiện"}
        >
          <Image
            src={`/holiday-art/${effect.effectType}.svg`}
            fill
            sizes="100vw"
            alt=""
            className={styles.artwork}
          />
          <div className={styles.bannerInner}>
            <div className={styles.bannerContent}>
              <span className={styles.badge}>
                <Sparkles size={12} aria-hidden="true" />
                {effect.badge}
              </span>
              <div className={styles.textGroup}>
                <strong className={styles.title}>{effect.title}</strong>
                <p className={styles.message}>{effect.message}</p>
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

      {showAnimation && !showBanner && (
        <div className={styles.floatingClose}>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={() => setPaused(!paused)}
            aria-label={pauseLabel}
            aria-pressed={paused}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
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
            />
          ))}
          {playFireworks && !motionStopped && (
            <div ref={fwContainerRef} className={styles.fireworks} />
          )}
        </div>
      )}
    </>
  );
}
