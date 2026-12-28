import assert from "node:assert/strict";
import { test } from "node:test";
import * as protocol from "../src/features/chrome/preview-protocol.ts";

test("preview handshake only acknowledges the configured parent and a strict hello message", () => {
  const parent = {};
  const event = {
    origin: "https://admin.test",
    source: parent,
    data: { source: protocol.PREVIEW_SOURCE, type: "hello" },
  };
  const check = (changes = {}) =>
    protocol.isPreviewHello({ ...event, ...changes }, parent, ["https://admin.test"]);
  assert.equal(check(), true);
  assert.equal(check({ source: {} }), false);
  assert.equal(check({ origin: "https://admin.test.evil" }), false);
  assert.equal(check({ data: { ...event.data, layout: {} } }), false);
  assert.equal(check({ data: { source: protocol.PREVIEW_SOURCE, type: "render" } }), false);
});
