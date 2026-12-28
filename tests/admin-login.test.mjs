import assert from "node:assert/strict";
import { test } from "node:test";
import { adminLoginUrl } from "../src/features/cet/utils/admin-login.ts";

test("the login link stays in the same deployment environment", () => {
  assert.equal(
    adminLoginUrl("https://test-ktcn.itup.io.vn/vi"),
    "https://test-admin-ktcn.itup.io.vn/login",
  );
  assert.equal(adminLoginUrl("https://ktcn.itup.io.vn/en"), "https://admin-ktcn.itup.io.vn/login");
});

test("local and unrecognized origins never generate an arbitrary login destination", () => {
  for (const origin of [
    undefined,
    "",
    "http://localhost:3000",
    "https://ktcn.itup.io.vn.evil.test",
    "not a URL",
  ]) {
    assert.equal(adminLoginUrl(origin), "https://test-admin-ktcn.itup.io.vn/login");
  }
});
