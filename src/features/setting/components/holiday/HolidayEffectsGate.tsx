"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { SpecialEffectConfig } from "../../types/setting.types";
import { resolveActiveSpecialEffect } from "../../utils/special-effect";

const HolidayEffectsCanvas = dynamic(
  () => import("./HolidayEffectsCanvas").then((mod) => mod.HolidayEffectsCanvas),
  { ssr: false },
);

export function HolidayEffectsGate({
  effect,
  locale,
}: {
  effect?: SpecialEffectConfig | null;
  locale: string;
}) {
  const pathname = usePathname() || "/";
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = window.setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const resolved = resolveActiveSpecialEffect(effect, { pathname, locale, now });
  if (!resolved) {
    return null;
  }
  return <HolidayEffectsCanvas key={resolved.dismissKey} effect={resolved} locale={locale} />;
}
