import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildCustomThemeVariables,
  resolveThemePreset,
} from "../src/features/cet/utils/theme.ts";
import { resolveActiveSpecialEffect } from "../src/features/setting/utils/special-effect.ts";

test("resolveThemePreset returns valid presets and falls back to red", () => {
  assert.equal(resolveThemePreset("vinh"), "vinh");
  assert.equal(resolveThemePreset("custom"), "custom");
  assert.equal(resolveThemePreset("unknown"), "red");
  assert.equal(resolveThemePreset(null), "red");
});

test("buildCustomThemeVariables validates strict HEX and blocks CSS injection", () => {
  const vars = buildCustomThemeVariables("#1E40AF");
  assert.ok(vars);
  assert.equal(vars["--cet"], "#1e40af");
  assert.match(vars["--cet-dark"], /^#[0-9a-f]{6}$/);
  assert.match(vars["--cet-soft"], /^#[0-9a-f]{6}$/);
  assert.match(vars["--cet-light"], /^#[0-9a-f]{6}$/);
  assert.match(vars["--cet-foot"], /^#[0-9a-f]{6}$/);
  assert.match(vars["--cet-foot-dark"], /^#[0-9a-f]{6}$/);

  assert.equal(buildCustomThemeVariables("#123"), undefined);
  assert.equal(buildCustomThemeVariables("red; background:url(x)"), undefined);
  assert.equal(buildCustomThemeVariables(""), undefined);
});

test("resolveActiveSpecialEffect handles off, manual, scheduled, auto_holiday and home_only", () => {
  const base = {
    mode: "off",
    auto_holiday: false,
    effect_type: "tet",
    intensity: "subtle",
    home_only: false,
    show_greeting_banner: true,
    greeting_title_vi: "",
    greeting_title_en: "",
    greeting_message_vi: "",
    greeting_message_en: "",
    start_date: null,
    end_date: null,
  };

  assert.equal(resolveActiveSpecialEffect(base, { pathname: "/vi" }), null);

  const manual = resolveActiveSpecialEffect(
    { ...base, mode: "manual", effect_type: "teachers_day", home_only: true },
    { pathname: "/vi", locale: "vi" },
  );
  assert.ok(manual);
  assert.equal(manual.effectType, "teachers_day");
  assert.match(manual.title, /20\/11/);

  // home_only hides effect on article detail pages
  assert.equal(
    resolveActiveSpecialEffect(
      { ...base, mode: "manual", effect_type: "teachers_day", home_only: true },
      { pathname: "/vi/tin-tuc/bai-viet", locale: "vi" },
    ),
    null,
  );

  // scheduled within range
  const inRange = resolveActiveSpecialEffect(
    {
      ...base,
      mode: "scheduled",
      effect_type: "noel",
      start_date: "2026-12-20",
      end_date: "2026-12-26",
    },
    { pathname: "/en", locale: "en", now: new Date("2026-12-24T08:00:00Z") },
  );
  assert.ok(inRange);
  assert.equal(inRange.effectType, "noel");
  assert.match(inRange.title, /Christmas/);

  // scheduled outside range with auto_holiday = true detects 20/11
  const autoTeachersDay = resolveActiveSpecialEffect(
    {
      ...base,
      mode: "scheduled",
      auto_holiday: true,
      effect_type: "tet",
    },
    { pathname: "/vi", locale: "vi", now: new Date("2026-11-20T03:00:00Z") },
  );
  assert.ok(autoTeachersDay);
  assert.equal(autoTeachersDay.effectType, "teachers_day");
});
