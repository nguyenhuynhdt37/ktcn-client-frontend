import assert from "node:assert/strict";
import test from "node:test";

const origin = process.env.KTCN_TEST_SITE_ORIGIN;
const articleSlug = process.env.KTCN_TEST_ARTICLE_SLUG;

async function checkRoute(canonical, legacy) {
  const direct = await fetch(new URL(canonical, origin), { redirect: "manual" });
  assert.equal(direct.status, 200);
  await direct.body?.cancel();

  const redirect = await fetch(new URL(legacy, origin), { redirect: "manual" });
  assert.equal(redirect.status, 308);
  assert.equal(new URL(redirect.headers.get("location"), origin).href, new URL(canonical, origin).href);
  await redirect.body?.cancel();
}

test("localized news lists resolve and legacy links preserve their filters", { skip: !origin }, async () => {
  const query = "?category_slug=thong-bao";
  await checkRoute(`/vi/tim-kiem${query}`, `/vi/tin-tuc${query}`);
  await checkRoute("/en/search", "/en/tin-tuc");
});

test("localized article URLs resolve after one legacy redirect", { skip: !origin || !articleSlug }, async () => {
  const slug = encodeURIComponent(articleSlug);
  await checkRoute(`/vi/${slug}`, `/vi/tin-tuc/${slug}`);
});
