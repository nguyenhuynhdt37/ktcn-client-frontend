"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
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
  const resolved = resolveActiveSpecialEffect(effect, { pathname, locale });
  if (!resolved) {
    return null;
  }
  return <HolidayEffectsCanvas key={resolved.dismissKey} effect={resolved} locale={locale} />;
}
