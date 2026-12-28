import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveActiveSpecialEffect } from "../src/features/setting/utils/special-effect.ts";

const base = {
  mode: "scheduled",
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
const now = new Date("2026-11-20T03:00:00Z");

test("invalid dates and inverted schedules fail closed", () => {
  for (const dates of [
    { start_date: "2026-02-31", end_date: "2026-12-30" },
    { start_date: "not-a-date", end_date: null },
    { start_date: "2026-12-30", end_date: "2026-01-01" },
  ])
    assert.equal(
      resolveActiveSpecialEffect({ ...base, ...dates, auto_holiday: true }, { now }),
      null,
    );
});

test("automatic holidays do not inherit greetings intended for a different campaign", () => {
  const result = resolveActiveSpecialEffect(
    {
      ...base,
      auto_holiday: true,
      greeting_title_vi: "Chúc mừng năm mới",
      greeting_message_vi: "Xuân vui",
    },
    { now },
  );
  assert.equal(result.effectType, "teachers_day");
  assert.match(result.title, /20\/11/);
  assert.notEqual(result.message, "Xuân vui");
});

test("dismissal is scoped to campaign content and Vietnam calendar day", () => {
  const config = { ...base, mode: "manual" };
  const first = resolveActiveSpecialEffect(config, { now });
  const revised = resolveActiveSpecialEffect({ ...config, greeting_title_vi: "Mùa mới" }, { now });
  const nextDay = resolveActiveSpecialEffect(config, { now: new Date("2026-11-20T18:00:00Z") });
  assert.notEqual(first.dismissKey, revised.dismissKey);
  assert.notEqual(first.dismissKey, nextDay.dismissKey);
});

test("unknown effect types from malformed persisted settings fail closed", () => {
  assert.equal(
    resolveActiveSpecialEffect({ ...base, mode: "manual", effect_type: "__proto__" }, { now }),
    null,
  );
});

test("automatic next-season holidays never reuse a past campaign greeting of the same type", () => {
  const result = resolveActiveSpecialEffect(
    {
      ...base,
      auto_holiday: true,
      effect_type: "noel",
      start_date: "2025-12-20",
      end_date: "2025-12-26",
      greeting_title_vi: "Giáng sinh 2025",
    },
    { now: new Date("2026-12-24T10:00:00Z") },
  );
  assert.ok(result);
  assert.notEqual(result.title, "Giáng sinh 2025");
});

test("malformed persisted greeting values cannot crash the public page", () => {
  const result = resolveActiveSpecialEffect(
    { ...base, mode: "manual", greeting_title_vi: {}, greeting_message_vi: 42 },
    { now },
  );
  assert.equal(typeof result.title, "string");
  assert.equal(typeof result.message, "string");
});

test("holiday logo images are optional and each theme keeps its own uploaded key", () => {
  assert.equal(
    resolveActiveSpecialEffect({ ...base, mode: "manual" }, { now }).logoDecorationKey,
    null,
  );
  const images = {
    tet: "files/tet-image",
    noel: "files/noel-image",
    teachers_day: "files/teacher-image",
    celebration: "files/celebration-image",
  };
  for (const effect_type of Object.keys(images)) {
    const result = resolveActiveSpecialEffect(
      { ...base, mode: "manual", effect_type, logo_decorations: images },
      { now },
    );
    assert.equal(result.logoDecorationKey, images[effect_type]);
  }
  assert.equal(
    resolveActiveSpecialEffect(
      { ...base, mode: "manual", logo_decorations: { ...images, tet: null } },
      { now },
    ).logoDecorationKey,
    null,
  );
});

test("automatic holidays use the active theme image, not the campaign image", () => {
  const result = resolveActiveSpecialEffect(
    {
      ...base,
      auto_holiday: true,
      logo_decorations: { tet: "files/tet", teachers_day: "files/teacher" },
    },
    { now },
  );
  assert.equal(result.effectType, "teachers_day");
  assert.equal(result.logoDecorationKey, "files/teacher");
});

test("malformed decoration maps and unsafe media keys fall back to built-in ornaments", () => {
  for (const value of [
    "https://evil.test/x.png",
    "//evil.test/x",
    "data:image/svg+xml,x",
    "../logo",
    "files/../logo",
    "files/./logo",
    "/files/logo",
    "files/%2e%2e/logo",
    'files/a".png',
    "files/a\\x",
    "files/a\n",
    "a".repeat(513),
    {},
    42,
  ]) {
    const result = resolveActiveSpecialEffect(
      { ...base, mode: "manual", logo_decorations: { tet: value } },
      { now },
    );
    assert.equal(result.logoDecorationKey, null, String(value));
  }
  for (const logo_decorations of [null, [], "files/logo", { __proto__: { tet: "files/logo" } }]) {
    assert.equal(
      resolveActiveSpecialEffect({ ...base, mode: "manual", logo_decorations }, { now })
        .logoDecorationKey,
      null,
    );
  }
});

test("a changed active logo image starts a new dismissal campaign", () => {
  const config = {
    ...base,
    mode: "manual",
    logo_decorations: { tet: "files/first", noel: "files/noel" },
  };
  const first = resolveActiveSpecialEffect(config, { now });
  const changed = resolveActiveSpecialEffect(
    { ...config, logo_decorations: { ...config.logo_decorations, tet: "files/second" } },
    { now },
  );
  const other = resolveActiveSpecialEffect(
    { ...config, logo_decorations: { ...config.logo_decorations, noel: "files/other" } },
    { now },
  );
  assert.notEqual(first.dismissKey, changed.dismissKey);
  assert.equal(first.dismissKey, other.dismissKey);
});
