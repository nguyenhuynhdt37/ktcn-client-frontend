import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { afterEach, test } from "node:test";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "./server-api-helper")
      return { url: "data:text/javascript,export const getLanguageHeader=async()=>({})", shortCircuit: true };
    return next(specifier, context);
  },
});
const { httpClient } = await import("../src/shared/api/httpClient.ts");
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});
const answer = (status) => {
  globalThis.fetch = async () => new Response("{}", { status });
};
const detail = () => httpClient.get("/x", { throwOnTemporaryFailure: true });

test("detail requests report missing content as null but never an outage", async () => {
  for (const status of [404, 422]) {
    answer(status);
    assert.equal(await detail(), null);
  }
  for (const status of [429, 500, 503]) {
    answer(status);
    await assert.rejects(detail(), new RegExp(status));
    assert.equal(await httpClient.get("/x"), null);
  }
  globalThis.fetch = async () => {
    throw new Error("offline");
  };
  await assert.rejects(detail(), /offline/);
});
