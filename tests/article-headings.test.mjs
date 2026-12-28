import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
  resolve: (specifier, context, next) =>
    next(
      specifier.startsWith("@/")
        ? new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href
        : specifier,
      context,
    ),
});

const { parseHeadings } = await import("../src/features/article/utils/parse-headings.ts");
const { sanitizeRichHtml } = await import("../src/shared/lib/security.ts");

test("adding anchors leaves the other heading attributes intact", () => {
  const { cleanHtml } = parseHeadings(
    `<h2 title="Ghi chú id='" class="muc lon">Giới thiệu</h2><p title="'">Nội dung</p>`,
  );

  assert.ok(cleanHtml.includes(`title="Ghi chú id='"`), cleanHtml);
  assert.ok(cleanHtml.includes('class="muc lon"'), cleanHtml);
  assert.ok(cleanHtml.includes('id="gioi-thieu"'), cleanHtml);
});

test("sanitizing is the last step, so sanitizing again changes nothing", () => {
  const { cleanHtml } = parseHeadings(
    `<h2 title="Ghi chú id='" class="muc lon">Giới thiệu</h2><p title="'">Nội dung</p>`,
  );

  assert.equal(sanitizeRichHtml(cleanHtml), cleanHtml);
});

test("parseHeadings sanitizes raw article content itself", () => {
  const { cleanHtml, headings } = parseHeadings(
    "<h2>Mục <script>bad()</script>một</h2><script>bad()</script>",
  );

  assert.doesNotMatch(cleanHtml, /script|bad/);
  assert.deepEqual(headings, [{ id: "muc-mot", text: "Mục một", level: 2 }]);
});

test("every table-of-contents entry points at one heading, in order", () => {
  const { cleanHtml, headings } = parseHeadings(
    '<h1>Tên bài</h1><h2 id="cu">Đào tạo</h2><h2></h2><h3><strong>Đào</strong> tạo</h3><h2>???</h2>',
  );

  assert.deepEqual(headings, [
    { id: "dao-tao", text: "Đào tạo", level: 2 },
    { id: "dao-tao-1", text: "Đào tạo", level: 3 },
    { id: "muc-luc-1", text: "???", level: 2 },
  ]);
  assert.deepEqual(
    [...cleanHtml.matchAll(/<h[23][^>]* id="([^"]*)"/g)].map((match) => match[1]),
    headings.map((heading) => heading.id),
  );
  assert.doesNotMatch(cleanHtml, /id="cu"/);
});

test("empty article content has no headings", () => {
  assert.deepEqual(parseHeadings(""), { cleanHtml: "", headings: [] });
});

test("table-of-contents text shows special characters, not HTML entities", () => {
  const { cleanHtml, headings } = parseHeadings(
    '<h2>Đào tạo &amp; nghiên cứu</h2><h3>Điểm &lt; 5 hoặc &gt; 8 "giỏi"</h3><h2>Viết &amp;lt; trong HTML</h2>',
  );

  assert.deepEqual(headings, [
    { id: "dao-tao-nghien-cuu", text: "Đào tạo & nghiên cứu", level: 2 },
    { id: "diem-5-hoac-8-gioi", text: 'Điểm < 5 hoặc > 8 "giỏi"', level: 3 },
    { id: "viet-lt-trong-html", text: "Viết &lt; trong HTML", level: 2 },
  ]);
  assert.ok(cleanHtml.includes("Đào tạo &amp; nghiên cứu</h2>"), cleanHtml);
});
