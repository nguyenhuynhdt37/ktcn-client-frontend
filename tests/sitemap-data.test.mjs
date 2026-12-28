import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchAllPages, pairLocales } from "../src/shared/lib/sitemap-data.ts";

test("each language keeps its own slug, matched by id and not by position", () => {
  const vi = [
    { id: "1", slug: "thong-bao", updated_at: "2026-01-01" },
    { id: "2", slug: "tuyen-sinh" },
  ];
  const en = [
    { id: "2", slug: "admissions" },
    { id: "1", slug: "announcements" },
  ];
  assert.deepEqual(pairLocales(vi, en), [
    { id: "1", slug: "thong-bao", updated_at: "2026-01-01", enSlug: "announcements" },
    { id: "2", slug: "tuyen-sinh", enSlug: "admissions" },
  ]);
});

test("a missing English version gives no English slug instead of the Vietnamese one", () => {
  const vi = [{ id: "1", slug: "thong-bao" }, { id: "2", slug: "" }];
  assert.deepEqual(pairLocales(vi, []), [{ id: "1", slug: "thong-bao", enSlug: undefined }]);
  assert.equal(pairLocales(vi, [{ id: "1", slug: "" }])[0].enSlug, undefined);
});

for (const field of ["total_pages", "totalPages"]) {
  test(`every page is read when the API reports ${field}`, async () => {
    const asked = [];
    const items = await fetchAllPages(async (path) => {
      asked.push(path);
      return { items: [Number(path.at(-1))], [field]: 3 };
    }, "articles?page_size=100");
    assert.deepEqual(items, [1, 2, 3]);
    assert.deepEqual(asked, [1, 2, 3].map((page) => `articles?page_size=100&page=${page}`));
  });
}

test("a failed page only loses its own items", async () => {
  const load = (failed) =>
    fetchAllPages(
      async (path) => (path.endsWith(`=${failed}`) ? null : { items: ["x"], total_pages: 2 }),
      "tags?limit=100",
    );
  assert.deepEqual(await load(1), []);
  assert.deepEqual(await load(2), ["x"]);
});
