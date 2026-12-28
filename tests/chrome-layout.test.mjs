import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  chromeLayoutSchema,
  parsePublishedChrome,
  validLayout,
} from "../src/features/chrome/schema.ts";
import { defaultLayouts } from "../src/features/chrome/defaults.ts";
import { blockStyle, rowStyle, columnStyle } from "../src/features/chrome/styles.ts";
import { measurePreviewHeight } from "../src/features/chrome/preview-height.ts";
import {
  checkPreviewMessage,
  parsePreviewOrigins,
  validatePreviewMessage,
} from "../src/features/chrome/preview-protocol.ts";

const copy = (value) => structuredClone(value);
test("preview height includes absolute menu overflow and shrinks when the menu closes", () => {
  const element = { scrollHeight: 585, getBoundingClientRect: () => ({ height: 165 }) };
  assert.equal(measurePreviewHeight(element), 585);
  element.scrollHeight = 165;
  assert.equal(measurePreviewHeight(element), 165);
});
test("null styles emit nothing; configured widths and zero padding are retained", () => {
  for (const layout of Object.values(defaultLayouts)) {
    for (const row of layout.rows) {
      assert.equal(rowStyle(row), undefined);
      assert.equal(columnStyle(row), undefined);
      for (const zone of row.zones)
        for (const block of zone.blocks) assert.equal(blockStyle(block), undefined);
    }
  }
  assert.deepEqual(rowStyle({ ...defaultLayouts.footer.rows[0], padding_y: 0, color: "#ffffff" }), {
    paddingBlock: 0,
    color: "#ffffff",
    "--chrome-color": "#ffffff",
  });
  assert.deepEqual(
    blockStyle({ ...defaultLayouts.header.rows[1].zones[0].blocks[0], width: 600, spacing: 0 }),
    { width: 600, maxWidth: "100%", padding: 0 },
  );
  const row = copy(defaultLayouts.footer.rows[0]);
  row.zones[0].width = 12;
  assert.deepEqual(columnStyle(row), {
    "--chrome-columns": "minmax(0, 12fr) minmax(0, 1fr) minmax(0, 1fr)",
  });
});
test("TypeScript defaults equal the shared backend fixture", () => {
  const fixture = JSON.parse(
    readFileSync(new URL("./fixtures/chrome_default_layouts.json", import.meta.url), "utf8"),
  );
  assert.deepEqual(defaultLayouts, fixture);
  for (const layout of Object.values(defaultLayouts))
    assert.deepEqual(chromeLayoutSchema.parse(layout), layout);
});
test("rejects unsafe URLs, images, unknown types and extra fields at every boundary", () => {
  for (const href of [
    "javascript:alert(1)",
    "data:text/html,x",
    "//evil.test",
    "/\\evil",
    "https://ok.test\n",
    "ftp://evil.test",
    "relative",
    "/khoa/[abc]",
    "/path?q=[abc]",
    "/path with spaces",
    "/path\u00a0with-space",
    "https://example.org:99999/path",
    "https://example.org:-1/path",
    "https://",
    " https://example.org ",
    "/path\u0085with-space",
    "http://[::1]/",
  ]) {
    const layout = copy(defaultLayouts.header);
    layout.rows[0].zones[1].blocks[0].href = href;
    assert.equal(chromeLayoutSchema.safeParse(layout).success, false, href);
  }
  for (const href of [
    "",
    "#anchor",
    "/path",
    "https:example.org",
    "https:/example.org",
    "https://example.org",
    "http://example.org",
    "https://example.org:0/path",
    "https://example.org:65535/path",
    "mailto:a@b.org",
    "tel:+123",
  ]) {
    const layout = copy(defaultLayouts.header);
    layout.rows[0].zones[1].blocks[0].href = href;
    assert.equal(chromeLayoutSchema.safeParse(layout).success, true, href);
  }
  for (const changes of [
    { type: "html" },
    { unknown: true },
    { image_object_key: "data:image/png,x" },
    { image_object_key: "//evil.test" },
    { image_object_key: "javascript:alert(1)" },
    { image_object_key: "folder/[file].png" },
    { image_object_key: "folder/file name.png" },
    { image_object_key: "https://example.org:99999/file.png" },
    { contact_items: ["phone", "phone"] },
    { font_size: 49 },
    { links: [{ label_vi: "", label_en: "", href: "//evil.test", open_in_new_tab: false }] },
    { links: [{ label_vi: "", label_en: "", href: "/khoa/[abc]", open_in_new_tab: false }] },
    { title_vi: "😀".repeat(128) },
  ]) {
    const layout = copy(defaultLayouts.header);
    Object.assign(layout.rows[0].zones[0].blocks[0], changes);
    assert.equal(chromeLayoutSchema.safeParse(layout).success, false, JSON.stringify(changes));
  }
});
test("enforces unique IDs, row order, counts, allowed types, singleton blocks and publish structure", () => {
  const mutations = [
    (l) => {
      l.rows[0].id = "bad id";
    },
    (l) => {
      l.rows[0].zones[0].id = l.rows[0].id;
    },
    (l) => {
      l.rows.reverse();
    },
    (l) => {
      l.rows[0].zones.pop();
    },
    (l) => {
      l.rows[0].zones[0].blocks[0].type = "navigation";
    },
    (l) => {
      l.rows[1].zones[0].blocks.push({ ...l.rows[1].zones[1].blocks[0], id: "second-search" });
    },
    (l) => {
      l.rows.push({ ...l.rows[0], id: "duplicate-kind" });
    },
    (l) => {
      l.rows[0].zones[0].blocks = Array.from({ length: 21 }, (_, i) => ({
        ...l.rows[0].zones[0].blocks[0],
        id: `b${i}`,
      }));
    },
  ];
  for (const mutate of mutations) {
    const l = copy(defaultLayouts.header);
    mutate(l);
    assert.equal(chromeLayoutSchema.safeParse(l).success, false);
  }
  assert.equal(
    chromeLayoutSchema.safeParse({ version: 1, slot: "header", rows: [] }).success,
    true,
  );
  assert.deepEqual(
    parsePublishedChrome({ header: { version: 1, slot: "header", rows: [] }, footer: null }),
    { header: null, footer: null },
  );
  const large = copy(defaultLayouts.footer);
  large.rows[0].zones[0].blocks = Array.from({ length: 20 }, (_, i) => ({
    ...large.rows[0].zones[0].blocks[0],
    id: `large${i}`,
    text_vi: "漢".repeat(2000),
    text_en: "漢".repeat(2000),
  }));
  assert.equal(chromeLayoutSchema.safeParse(large).success, false);
});
test("valid published layouts render; missing or invalid values use the built-in default", () => {
  assert.deepEqual(validLayout(defaultLayouts.header, "header", true), defaultLayouts.header);
  assert.equal(validLayout(null, "header", true), null);
  assert.equal(validLayout(defaultLayouts.footer, "header", true), null);
  assert.deepEqual(
    parsePublishedChrome({ header: defaultLayouts.header, footer: defaultLayouts.footer }),
    defaultLayouts,
  );
  for (const value of [
    null,
    {},
    { header: "bad", footer: 42 },
    { header: defaultLayouts.footer, footer: null },
  ])
    assert.deepEqual(parsePublishedChrome(value), { header: null, footer: null });
});
test("preview requires exact configured origins, parent source and strict render payload", () => {
  assert.deepEqual(parsePreviewOrigins(undefined, "production"), []);
  assert.deepEqual(parsePreviewOrigins(undefined, "development"), [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ]);
  assert.deepEqual(
    parsePreviewOrigins(
      "https://admin.test, https://evil.test/path, null, *, https://*.example.org, https://admin.test",
      "production",
    ),
    ["https://admin.test"],
  );
  const parent = {};
  const data = {
    source: "ktcn-chrome-preview",
    type: "render",
    slot: "header",
    layout: defaultLayouts.header,
    mode: "edit",
    selectedId: null,
  };
  const validate = (origin = "https://admin.test", source = parent, payload = data) =>
    validatePreviewMessage({ origin, source, data: payload }, parent, ["https://admin.test"]);
  assert.ok(validate());
  assert.equal(validate("https://admin.test.evil"), null);
  assert.equal(validate("https://admin.test", {}), null);
  for (const changes of [
    { source: "other" },
    { type: "select" },
    { slot: "footer" },
    { mode: "bad" },
    { selectedId: 123 },
    { extra: true },
    { layout: {} },
  ])
    assert.equal(validate(undefined, undefined, { ...data, ...changes }), null);
});

test("preview ignores foreign messages and names the rejected field", () => {
  const parent = {};
  const origins = ["https://admin.test"];
  const check = (data) => checkPreviewMessage({ origin: origins[0], source: parent, data }, parent, origins);
  for (const foreign of ["hello", null, { type: "PING" }, { source: "ktcn-chrome-preview", type: "ready" }])
    assert.deepEqual(check(foreign), { message: null, reason: "" });
  const layout = copy(defaultLayouts.footer);
  layout.rows[0].zones[0].blocks[0].href = "javascript:alert(1)";
  const result = check({ source: "ktcn-chrome-preview", type: "render", slot: "footer", layout, mode: "edit", selectedId: null });
  assert.equal(result.message, null);
  assert.match(result.reason, /layout\.rows\.0\.zones\.0\.blocks\.0\.href/);
});
