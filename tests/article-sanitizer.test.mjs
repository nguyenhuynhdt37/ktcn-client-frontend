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
