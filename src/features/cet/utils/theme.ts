import type { ThemePreset } from "../../setting/types/setting.types.ts";

/** True when the CET v2 frontend theme is enabled (server-side env flag). */
export function isCetTheme(): boolean {
  return process.env.FRONTEND_THEME === "cet-v2";
}

const VALID_PRESETS = new Set<ThemePreset>([
  "red",
  "wine",
  "copper",
  "vinh",
  "green",
  "charcoal",
  "custom",
]);

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function resolveThemePreset(raw?: string | null): ThemePreset {
  if (raw && VALID_PRESETS.has(raw as ThemePreset)) {
    return raw as ThemePreset;
  }
  return "red";
}

function parseHexRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(baseHex: string, targetHex: string, ratio: number): string {
  const [r1, g1, b1] = parseHexRgb(baseHex);
  const [r2, g2, b2] = parseHexRgb(targetHex);
  const clamp = (val: number) => Math.max(0, Math.min(255, Math.round(val)));
  const r = clamp(r1 + (r2 - r1) * ratio);
  const g = clamp(g1 + (g2 - g1) * ratio);
  const b = clamp(b1 + (b2 - b1) * ratio);
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

export function buildCustomThemeVariables(
  customHex?: string | null,
): Record<string, string> | undefined {
  const trimmed = (customHex || "").trim();
  if (!HEX_COLOR_RE.test(trimmed)) {
    return undefined;
  }
  const primary = trimmed.toLowerCase();
  return {
    "--cet": primary,
    "--cet-dark": mixHex(primary, "#000000", 0.32),
    "--cet-soft": mixHex(primary, "#ffffff", 0.92),
    "--cet-light": mixHex(primary, "#ffffff", 0.16),
    "--cet-foot": mixHex(primary, "#140b0d", 0.2),
    "--cet-foot-dark": mixHex(primary, "#0d0608", 0.35),
  };
}
