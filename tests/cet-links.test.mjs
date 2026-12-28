import assert from "node:assert/strict";
import { test } from "node:test";
import {
  safePortalHref,
  languageSwitchTarget,
  translatedPagePath,
} from "../src/features/cet/utils/links.ts";

test("CET links preserve public routes, query strings, contacts and HTTPS destinations", () => {
  for (const href of [
    "/tin-tuc?category_slug=thong-bao",
    "/khoa/cong-nghe-thong-tin",
    "#lien-he",
    "https://vinhuni.edu.vn",
    "mailto:cet@vinhuni.edu.vn",
    "tel:02383855452",
  ]) {
    assert.equal(safePortalHref(href), href);
  }
});

test("CET links reject script protocols, protocol-relative URLs and disguised destinations", () => {
  for (const href of [
    "javascript:alert(1)",
    "data:text/html,hi",
    "//evil.example",
    "/\\evil.example",
    "java\nscript:alert(1)",
    "ftp://evil.example",
    "invalid",
    null,
    "",
  ]) {
    assert.equal(safePortalHref(href), "#");
  }
});

test("language switching falls back to a relevant list when a page is not translated", () => {
  assert.deepEqual(languageSwitchTarget("/tin-tuc/[slug]", {}, true), {
    pathname: "/tin-tuc",
    query: {},
  });
  assert.deepEqual(languageSwitchTarget("/khoa/[slug]", {}, true), {
    pathname: "/gioi-thieu/cac-khoa-dao-tao",
    query: {},
  });
  assert.deepEqual(languageSwitchTarget("/dao-tao/dai-hoc/[slug]", {}, true), {
    pathname: "/dao-tao/dai-hoc",
    query: {},
  });
  assert.deepEqual(languageSwitchTarget("/lich-tuan/[slug]", {}, true), {
    pathname: "/lich-tuan",
    query: {},
  });
  assert.deepEqual(
    languageSwitchTarget(
      "/tin-tuc",
      { q: "robot", category_slug: "tin-tuc-va-su-kien", page: "3" },
      false,
    ),
    { pathname: "/tin-tuc", query: { q: "robot" } },
  );
  assert.deepEqual(languageSwitchTarget("/gioi-thieu", {}, false), {
    pathname: "/gioi-thieu",
    query: {},
  });
});

test("language switching opens the translation named by the page's own hreflang links", () => {
  const page = (links) => ({
    querySelector: (selector) => {
      const href = links[selector.match(/hreflang="(\w+)"/)[1]];
      return href ? { getAttribute: () => href } : null;
    },
  });
  const site = "https://ktcn.example";
  const article = page({ vi: `${site}/vi/tuyen-sinh`, en: `${site}/en/admissions` });
  assert.equal(translatedPagePath(article, "/vi/tuyen-sinh", "vi", "en"), "/en/admissions");
  assert.equal(translatedPagePath(article, "/vi/tuyen-sinh/", "vi", "en"), "/en/admissions");
  assert.equal(translatedPagePath(article, "/en/admissions", "en", "vi"), "/vi/tuyen-sinh");
  // Not translated, or links left over from the previous page
  assert.equal(translatedPagePath(page({ vi: `${site}/vi/a` }), "/vi/a", "vi", "en"), null);
  assert.equal(translatedPagePath(article, "/vi/bai-khac", "vi", "en"), null);
  assert.equal(translatedPagePath(page({}), "/vi/a", "vi", "en"), null);
});
