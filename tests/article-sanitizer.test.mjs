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
