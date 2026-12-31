import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) {
      return next(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    if (specifier.startsWith(".") && context.parentURL?.includes("/src/") && !specifier.endsWith(".ts")) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  },
});

process.env.NEXT_PUBLIC_API_URL = "https://api.test";
const { bannerService } = await import("../src/features/banner/services/bannerService.ts");

test("home banners are asked by position and a failing api means no banners", async (t) => {
  const answer = t.mock.method(globalThis, "fetch", async () => Response.json([{ id: "1" }]));
  assert.deepEqual(await bannerService.getBanners("HOME_HERO"), [{ id: "1" }]);
  assert.match(String(answer.mock.calls[0].arguments[0]), /\/portal\/banners\?.*position=HOME_HERO/);

  t.mock.method(console, "warn", () => {});
  answer.mock.mockImplementation(async () => new Response("", { status: 500 }));
  assert.deepEqual(await bannerService.getBanners("HOME_HERO"), []);
});
