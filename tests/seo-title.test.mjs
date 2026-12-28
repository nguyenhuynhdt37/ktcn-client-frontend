import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { constructMetadata } from "../src/shared/lib/seo.ts";

const title = (value, locale) =>
  constructMetadata({ title: value, description: "", locale, slug: "a" }).title.absolute;

test("the site name appears exactly once in page titles", () => {
  assert.equal(title("Đào tạo", "vi"), "Đào tạo | Trường Kỹ thuật và Công nghệ");
  assert.equal(title("Academic programmes", "en"), "Academic programmes | CET VinhUni");
  for (const [value, locale] of [
    ["Trường Kỹ thuật và Công nghệ - Trường Đại học Vinh", "vi"],
    ["Lịch sử Trường Kỹ Thuật và Công Nghệ", "vi"],
    ["CET VinhUni - College of Engineering and Technology", "en"],
    ["About - College of Engineering and Technology", "en"],
  ])
    assert.equal(title(value, locale), value);
});

test("no loading screen wraps detail pages, so missing ones can answer 404", () => {
  const root = new URL("../src/app/[locale]/", import.meta.url).href;
  for (const folder of [
    "",
    "(public)/",
    "(public)/tin-tuc/",
    ...[
      "tin-tuc",
      "khoa",
      "bo-mon",
      "nhan-su",
      "tai-lieu",
      "lich-tuan",
      "dao-tao/dai-hoc",
      "dao-tao/sau-dai-hoc",
    ].map((name) => `(public)/${name}/[slug]/`),
    "(public)/dao-tao/",
    "(public)/dao-tao/dai-hoc/",
    "(public)/dao-tao/sau-dai-hoc/",
  ])
    assert.equal(existsSync(new URL(`${folder}loading.tsx`, root)), false, folder);
});
