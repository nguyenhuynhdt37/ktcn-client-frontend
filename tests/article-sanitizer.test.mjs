import assert from "node:assert/strict";
import { test } from "node:test";
import { sanitizeRichHtml } from "../src/shared/lib/security.ts";

test("sanitizeRichHtml preserves article block markers and cite while stripping scripts", () => {
  const clean = sanitizeRichHtml(
    '<blockquote data-block-type="quote"><p>Quote</p><cite>Author</cite><script>bad()</script></blockquote>',
  );
  assert.match(clean, /data-block-type="quote"/);
  assert.match(clean, /<cite>Author<\/cite>/);
  assert.doesNotMatch(clean, /<script/);
});

test("images without a web address are dropped instead of shown broken", () => {
  const clean = sanitizeRichHtml(
    '<p>Chữ</p><img src="file:///C:/Users/a/clip_image001.png" alt="a"><img src="https://cdn.example/b.png" alt="b"><img src="/images/c.png">',
  );
  assert.match(clean, /<p>Chữ<\/p>/);
  assert.doesNotMatch(clean, /clip_image001|alt="a"/);
  assert.match(clean, /b\.png/);
  assert.match(clean, /c\.png/);
});

test("stored images are served resized, once, and other images are left alone", () => {
  const stored = "https://minio-api.itup.io.vn/university-media/files/be5bd1fbd1d44262929936ba1e3e154a";
  const once = sanitizeRichHtml(`<img src="${stored}" alt="Lễ" width="800">`);
  const src = once.match(/src="([^"]+)"/)[1].replaceAll("&amp;", "&");
  const url = new URL(src, "https://ktcn.itup.io.vn");
  assert.equal(url.pathname, "/_next/image");
  assert.equal(url.searchParams.get("url"), stored);
  assert.equal(url.searchParams.get("w"), "1200");
  assert.match(once, /alt="Lễ" width="800"/);
  // Bài viết đi qua bộ lọc nhiều lần
  assert.equal(sanitizeRichHtml(once, []), once);

  for (const other of [
    "/images/c.png",
    "https://cdn.example/b.png",
    "https://minio-api.itup.io.vn.evil.example/university-media/files/be5bd1fbd1d44262929936ba1e3e154a",
    "https://evil-itup.io.vn/x/files/be5bd1fbd1d44262929936ba1e3e154a",
    `${stored}/../../admin`,
  ]) {
    assert.ok(sanitizeRichHtml(`<img src="${other}">`).includes(`src="${other}"`), other);
  }
});
