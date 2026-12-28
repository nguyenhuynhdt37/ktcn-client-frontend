import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const root = pathToFileURL(fileURLToPath(new URL("../", import.meta.url))).href;
// Compile the real components; only CSS module names are substituted.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.endsWith(".css"))
      return {
        url: "data:text/javascript,export default new Proxy({}, {get:(_,key)=>String(key)})",
        shortCircuit: true,
      };
    if (specifier.startsWith(".") && context.parentURL?.startsWith(`${root}src/`)) {
      for (const suffix of ["", ".ts", ".tsx"]) {
        try {
          return next(specifier + suffix, context);
        } catch {}
      }
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (!url.startsWith(`${root}src/`)) return next(url, context);
    return {
      format: "module",
      source: ts.transpileModule(readFileSync(new URL(url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX },
        fileName: fileURLToPath(url),
      }).outputText,
      shortCircuit: true,
    };
  },
});

const {
  VISITOR_THEMES,
  VISITOR_THEME_STORAGE_KEY,
  buildVisitorThemeScript,
  createVisitorThemeStore,
  resolveVisitorTheme,
} = await import("../src/features/cet/utils/visitor-theme.ts");
const { CetTheme } = await import("../src/features/cet/components/CetTheme.tsx");
const { ThemePickerPanel } = await import("../src/features/cet/components/ThemePicker.tsx");

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

function runScript(storage, attributes) {
  const site = {
    attributes: { ...attributes },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    removeAttribute(name) {
      delete this.attributes[name];
    },
  };
  vm.runInNewContext(buildVisitorThemeScript(), {
    localStorage: storage,
    document: { currentScript: { parentElement: site } },
  });
  return site.attributes;
}

test("only the six ready-made colours are accepted as a visitor choice", () => {
  for (const { value } of VISITOR_THEMES) assert.equal(resolveVisitorTheme(value), value);
  for (const raw of ["custom", "unknown", "", null, undefined])
    assert.equal(resolveVisitorTheme(raw), null);
});

test("each swatch shows the colour its theme applies", () => {
  const css = readFileSync(new URL("../src/features/cet/cet.module.css", import.meta.url), "utf8");
  for (const { value, color } of VISITOR_THEMES) {
    const selector = value === "red" ? ".site" : `.site[data-cet-theme="${value}"]`;
    const rule = css.slice(css.indexOf(`${selector} {`));
    assert.equal(rule.match(/--cet: (#[0-9a-f]{6});/)?.[1], color, value);
  }
});

test("a visitor choice is stored, announced, and cleared back to the site default", () => {
  const storage = memoryStorage();
  const store = createVisitorThemeStore(() => storage);
  let calls = 0;
  const unsubscribe = store.subscribe(() => calls++);
  assert.equal(store.get(), null);
  store.set("vinh");
  assert.equal(store.get(), "vinh");
  assert.equal(createVisitorThemeStore(() => storage).get(), "vinh");
  store.set(null);
  assert.equal(store.get(), null);
  assert.equal(storage.data.has(VISITOR_THEME_STORAGE_KEY), false);
  assert.equal(calls, 2);
  unsubscribe();
  store.set("green");
  assert.equal(calls, 2);
});

test("the choice still works for the visit when browser storage is blocked", () => {
  const store = createVisitorThemeStore(() => {
    throw new Error("SecurityError");
  });
  assert.equal(store.get(), null);
  store.set("copper");
  assert.equal(store.get(), "copper");
  store.set(null);
  assert.equal(store.get(), null);
});

test("the pre-paint script applies a saved choice over an admin custom colour", () => {
  assert.deepEqual(
    runScript(memoryStorage({ [VISITOR_THEME_STORAGE_KEY]: "vinh" }), {
      "data-cet-theme": "custom",
      style: "--cet:#123456",
    }),
    { "data-cet-theme": "vinh" },
  );
});

test("the pre-paint script keeps the admin theme without a valid choice", () => {
  const admin = { "data-cet-theme": "custom", style: "--cet:#123456" };
  assert.deepEqual(runScript(memoryStorage(), admin), admin);
  assert.deepEqual(
    runScript(memoryStorage({ [VISITOR_THEME_STORAGE_KEY]: '"><img>' }), admin),
    admin,
  );
  const blocked = {
    getItem() {
      throw new Error("SecurityError");
    },
  };
  assert.deepEqual(runScript(blocked, admin), admin);
});

test("server output uses the admin theme and carries the nonced script and round button", () => {
  const render = (locale) =>
    renderToStaticMarkup(
      createElement(
        CetTheme,
        { locale, themePreset: "custom", customThemeColor: "#1E40AF", nonce: "abc" },
        "content",
      ),
    );
  const vi = render("vi");
  assert.match(
    vi,
    /^<div class="site" data-cet-theme="custom" style="--cet:#1e40af[^>]*><script[^>]*nonce="abc"/,
  );
  assert.match(vi, /aria-label="Chọn màu giao diện"/);
  assert.match(vi, /aria-expanded="false"/);
  assert.match(vi, /aria-label="Lên đầu trang"/);
  assert.match(render("en"), /aria-label="Choose theme colour"/);
});

test("the panel lists the default and six colours and marks the current one", () => {
  const render = (locale, choice) =>
    renderToStaticMarkup(
      createElement(ThemePickerPanel, {
        id: "panel",
        locale,
        choice,
        defaultColor: "#1e40af",
        onChoose() {},
      }),
    );
  const vi = render("vi", null);
  assert.equal(vi.match(/<button/g).length, 7);
  assert.match(vi, /aria-pressed="true"[^>]*>(?:(?!<\/button>).)*Mặc định của trường/);
  assert.match(vi, /background:#1e40af/);
  const en = render("en", "green");
  assert.match(en, /aria-pressed="true"[^>]*>(?:(?!<\/button>).)*Forest green/);
  assert.equal(en.match(/aria-pressed="true"/g).length, 1);
  assert.match(en, /Site default/);
});
