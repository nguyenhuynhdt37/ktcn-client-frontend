import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { test } from "node:test";
import ts from "typescript";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url));
const stub = (code) => `data:text/javascript,${encodeURIComponent(code)}`;
const reactUrl = pathToFileURL(path.join(root, "node_modules/react/index.js")).href;
const jsxDevUrl = pathToFileURL(path.join(root, "node_modules/react/jsx-dev-runtime.js")).href;
const stubs = {
  "react/jsx-dev-runtime": `import runtime from '${jsxDevUrl}';export const jsxDEV=runtime.jsxDEV;export const Fragment=runtime.Fragment;`,
  "@/i18n/routing":
    "export const useRouter=()=>({push(){},replace(){}});export const usePathname=()=>'/';export const getPathname=({locale,href})=>{const value=typeof href==='string'?href:Object.values(href.params||{}).join('/');if(/[\\[\\]]/.test(value)||value==='/throw-localization')throw Error('Insufficient params');return '/' + locale + (typeof href==='string'?href:'/' + value)};",
  "next/navigation":
    "export const useSearchParams=()=>new URLSearchParams();export const useRouter = () => ({ push() {}, replace() {} }); export const useParams=()=>({});",
  "next/image": `import {createElement} from '${reactUrl}';export default function Image({priority,...props}){return createElement('img',props)}`,
  "next/link": `import {createElement} from '${reactUrl}';export default function Link({prefetch,...props}){return createElement('a',props)}`,
  "@/features/setting/services/settingService":
    "export const resolveSettingMediaUrl=value=>value||null;",
  "@/shared/components/layout/footer/visitor-statistics":
    "export const VisitorStatistics=()=>null;",
};
// Exercise the real React renderers; substitute only Next runtime, CSS names and API boundaries.
registerHooks({
  resolve(specifier, context, next) {
    if (stubs[specifier]) return { url: stub(stubs[specifier]), shortCircuit: true };
    if (specifier.endsWith(".css"))
      return {
        url: stub("export default new Proxy({}, {get:(_,key)=>String(key)})"),
        shortCircuit: true,
      };
    if (
      specifier.startsWith("@/") ||
      (specifier.startsWith(".") &&
        context.parentURL?.startsWith(pathToFileURL(root).href) &&
        !context.parentURL.includes("/node_modules/"))
    ) {
      const base = specifier.startsWith("@/")
        ? pathToFileURL(path.join(root, "src", specifier.slice(2))).href
        : new URL(specifier, context.parentURL).href;
      for (const suffix of ["", ".ts", ".tsx"])
        if (existsSync(fileURLToPath(base + suffix))) return next(base + suffix, context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (
      url.startsWith(pathToFileURL(root).href) &&
      /\.tsx?$/.test(url) &&
      !url.includes("/node_modules/")
    ) {
      return {
        format: "module",
        source: ts.transpileModule(
          "import * as React from 'react';\n" + readFileSync(new URL(url), "utf8"),
          {
            compilerOptions: {
              module: ts.ModuleKind.ESNext,
              jsx: url.endsWith("/chrome/rendering.tsx")
                ? ts.JsxEmit.ReactJSXDev
                : ts.JsxEmit.React,
            },
            fileName: fileURLToPath(url),
          },
        ).outputText,
        shortCircuit: true,
      };
    }
    return next(url, context);
  },
});
const { CetHeader } = await import("../src/features/cet/components/CetHeader.tsx");
const { CetFooter } = await import("../src/features/cet/components/CetFooter.tsx");
const { defaultLayouts } = await import("../src/features/chrome/defaults.ts");
const { chromeBlockSchema } = await import("../src/features/chrome/schema.ts");
const { blockRegistry } = await import("../src/features/chrome/blocks.tsx");
const { renderChromeBlock } = await import("../src/features/chrome/rendering.tsx");
const { localizedPortalHref } = await import("../src/features/cet/components/CetLink.tsx");
const clone = (value) => structuredClone(value);
const block = (id, type, extra = {}) => chromeBlockSchema.parse({ id, type, ...extra });
const header = (layout) =>
  renderToStaticMarkup(
    createElement(CetHeader, { layout, locale: "en", settings: null, menu: null }),
  );
const footer = (layout) =>
  renderToStaticMarkup(
    createElement(CetFooter, { layout, locale: "en", settings: null, departments: [] }),
  );

test("block renderer retains React keys without spreading them into JSX", (t) => {
  const errors = t.mock.method(console, "error", () => {});
  const b = block("key-test", "contact");
  const fragment = createElement("span", null, "Contact");
  const contents = [
    fragment,
    createElement(Symbol.for("react.fragment"), null, fragment),
    "Copyright",
  ];
  for (const content of contents) {
    for (const preview of [false, true]) {
      const element = renderChromeBlock(b, content, preview);
      assert.equal(element.key, b.id);
    }
  }
  assert.deepEqual(
    errors.mock.calls.map((call) => call.arguments),
    [],
  );
});
test("link localization never throws, including URLs supplied by settings quick links", () => {
  for (const locale of ["vi", "en"]) {
    for (const href of [
      "/khoa/[abc]",
      "/en/khoa/[abc]",
      "/throw-localization",
      "http://[bad",
      null,
      123,
      {},
    ]) {
      assert.equal(localizedPortalHref(href, locale), "#", `${locale}: ${String(href)}`);
    }
    const html = renderToStaticMarkup(
      createElement(CetFooter, {
        locale,
        settings: {
          quick_links: [
            { label_vi: "Unsafe", label_en: "Unsafe", href: "/khoa/[abc]", open_in_new_tab: false },
          ],
        },
        departments: [],
      }),
    );
    assert.match(html, /<a href="#">Unsafe<\/a>/);
  }
});
test("navigation hide flags cover its mobile controls while leaving the search reachable", () => {
  for (const [flag, cssClass, withoutNav] of [
    ["hidden_mobile", "hiddenMobile", "navigationWithoutMobile"],
    ["hidden_tablet", "hiddenTablet", "navigationWithoutTablet"],
  ]) {
    const layout = clone(defaultLayouts.header);
    layout.rows[2].zones[0].blocks[0][flag] = true;
    const html = header(layout);
    assert.match(html, new RegExp(`class="mobileNav ${cssClass}"`));
    assert.match(html, new RegExp(`id="cet-navigation" class="[^"]*${withoutNav}`));
    assert.match(html, /<div class="mobileSearch"><form/);
  }
});
test("overflow protection is scoped to changed layouts, including default-valued published layouts", () => {
  const defaults = header(clone(defaultLayouts.header));
  assert.doesNotMatch(defaults, /customChrome/);
  const changed = clone(defaultLayouts.header);
  changed.rows[1].zones[0].blocks[0].title_en = "Custom";
  assert.match(header(changed), /<header id="cet-top" class="customChrome"/);
  assert.match(header(changed), /<nav[^>]*class="mainnav customChrome"/);
  const changedFooter = clone(defaultLayouts.footer);
  changedFooter.rows[0].zones[0].blocks[0].title_en = "Custom";
  assert.match(footer(changedFooter), /class="footer customChrome"/);
});
test("custom brandbar layout opts into responsive action sizing without changing the default", () => {
  assert.match(header(defaultLayouts.header), /class="brandbar"/);
  assert.doesNotMatch(header(defaultLayouts.header), /brandLayout|brandGroup/);
  const layout = clone(defaultLayouts.header);
  layout.rows[1].zones[1].blocks.push(
    block("apply", "button", { title_en: "Apply now", href: "/apply" }),
  );
  assert.match(header(layout), /class="brandbar brandLayout"/);
  assert.match(header(layout), /class="desktopSearch actionsSearch"/);
  assert.match(header(layout), /class="mobileSearch mobileActionsSearch"/);
  layout.rows[1].zones[1].blocks[1].hidden_mobile = true;
  assert.match(header(layout), /class="brandGroup brandEnd hiddenMobile"/);
});
test("brandbar wraps each search in mixed/end and start zones, with a right-aligned end group", () => {
  const layout = clone(defaultLayouts.header);
  layout.rows[1].zones[1].blocks.push(
    block("cta", "button", { title_en: "Apply", href: "/apply" }),
  );
  let html = header(layout);
  assert.match(
    html,
    /<div class="[^"]*brandGroup[^"]*brandEnd[^"]*"><div class="desktopSearch actionsSearch"><form/,
  );
  assert.equal((html.match(/class="desktopSearch actionsSearch"/g) || []).length, 1);
  const search = layout.rows[1].zones[1].blocks.shift();
  layout.rows[1].zones[0].blocks.push(search);
  html = header(layout);
  assert.match(html, /<div class="desktopSearch actionsSearch"><form/);
  layout.rows[1].zones[0].blocks = [];
  layout.rows[1].zones[1].blocks = [search];
  assert.match(header(layout), /<div class="desktopSearch brandEnd"><form/);
  layout.rows.pop();
  assert.doesNotMatch(header(layout), /desktopSearch|mobileSearch/);
});
test("navbar custom links occupy list items before and after expanded navigation; standalone links remain usable", () => {
  const layout = clone(defaultLayouts.header);
  const nav = layout.rows[2].zones[0].blocks[0];
  layout.rows[2].zones[0].blocks = [
    block("before", "link", { title_en: "Before", href: "/before" }),
    nav,
    block("after", "button", { title_en: "After", href: "/after" }),
  ];
  const html = header(layout);
  const list = html.slice(
    html.indexOf('<ul class="menuList"'),
    html.indexOf("</ul>", html.indexOf('<ul class="menuList"')),
  );
  assert(list.indexOf("Before") < list.indexOf("homeNav"));
  assert(list.indexOf("After") > list.indexOf("Contact"));
  assert.match(list, /<li><a class="navLink"[^>]*>Before<\/a><\/li>/);
  const preview = renderToStaticMarkup(
    createElement(CetHeader, { layout, locale: "en", settings: null, menu: null, preview: true }),
  );
  assert.match(preview, /class="mobileNav" data-chrome-block="h-navigation"/);
  assert.match(list, /<li><a class="[^"]*navLink[^"]*button[^"]*"[^>]*>After<\/a><\/li>/);
  layout.rows[2].zones[0].blocks = [block("only", "link", { title_en: "Only", href: "/only" })];
  const standalone = header(layout);
  assert.match(standalone, /<nav[^>]*><div class="container"><ul class="menuList"/);
  assert.doesNotMatch(standalone, /aria-controls="cet-navigation"|class="navigation/);
});
test("preview contact fragments retain a flex wrapper and group each additional contact item", () => {
  const row = defaultLayouts.header.rows[0];
  const contact = block("contact", "contact", {
    contact_items: ["address", "phone", "email", "website", "facebook"],
  });
  const ctx = {
    locale: "en",
    slot: "header",
    settings: {
      address_en: "Address",
      phone: "123",
      email: "a@b.org",
      website: "https://example.org",
      facebook_url: "https://facebook.com/example",
    },
  };
  const html = renderToStaticMarkup(
    renderChromeBlock(contact, blockRegistry.contact(contact, ctx, row), true),
  );
  assert.match(html, /class="fragmentGroup"/);
  assert.equal((html.match(/class="contactItem"/g) || []).length, 3);
  assert.match(html, /data-chrome-block="contact"/);
});
test("configured footer row backgrounds cover a band outside the centered grid", () => {
  const layout = clone(defaultLayouts.footer);
  layout.rows[0].background = "#123456";
  assert.match(footer(layout), /<div style="background:#123456"><div class="container footerGrid"/);
  layout.rows[0].padding_y = 0;
  assert.match(footer(layout), /background:#123456;padding-block:0/);
  assert.match(footer(layout), /class="container footerGrid" style="padding-block:0"/);
});
test("row colors are opt-in and never force navbar submenu colors", () => {
  const layout = clone(defaultLayouts.header);
  for (const row of layout.rows) row.color = "#123456";
  const html = header(layout);
  assert.match(html, /class="topbar rowColor"/);
  assert.match(html, /class="brandbar rowColor"/);
  assert.match(html, /<nav[^>]*class="mainnav customChrome"/);
  assert.doesNotMatch(html, /<nav[^>]*class="[^"]*rowColor/);
  const f = clone(defaultLayouts.footer);
  f.rows[0].color = "#123456";
  assert.match(footer(f), /rowColor/);
});
test("social links have a wrapping, spaced group; raw topbar links are sanitized", () => {
  const row = defaultLayouts.header.rows[0];
  const ctx = { locale: "en", slot: "header", settings: null };
  const social = block("social", "social", {
    links: [
      { label_vi: "A", label_en: "A", href: "/a", open_in_new_tab: false },
      { label_vi: "B", label_en: "B", href: "/b", open_in_new_tab: false },
    ],
  });
  assert.match(
    renderToStaticMarkup(blockRegistry.social(social, ctx, row)),
    /class="content social"/,
  );
  const link = block("link", "link", { title_en: "Test", href: "https://vinhuni.edu.vn/" });
  assert.match(
    renderToStaticMarkup(blockRegistry.link(link, ctx, row)),
    /href="https:\/\/vinhuni.edu.vn\/"/,
  );
  assert.match(
    renderToStaticMarkup(blockRegistry.link({ ...link, href: "javascript:alert(1)" }, ctx, row)),
    /href="#"/,
  );
});
test("footer stays server-compatible and language interaction is a small client island", () => {
  const source = readFileSync(
    new URL("../src/features/cet/components/CetFooter.tsx", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(source, /['"]use client['"]|useRouter|usePathname|useParams|window\./);
  const island = readFileSync(
    new URL("../src/features/chrome/LanguageSwitcher.tsx", import.meta.url),
    "utf8",
  );
  assert.match(island, /['"]use client['"]/);
  assert.doesNotMatch(island, /SiteSettings|PortalDepartment|FooterDynamicData|ChromeBlockContext/);
  const layout = clone(defaultLayouts.footer);
  layout.rows[1].zones[0].blocks.push(block("footer-language", "language_switcher"));
  assert.match(footer(layout), /aria-label="Language"/);
});
test("CET default footer ignores the committed default-theme footer builder", () => {
  const html = renderToStaticMarkup(
    createElement(CetFooter, {
      locale: "en",
      settings: { footer_builder: { enabled: true, version: 1, show_statistics: true, rows: [] } },
      departments: [],
    }),
  );
  assert.match(html, /<footer class="footer" id="lien-he">/);
  assert.match(html, /College of Engineering and Technology/);
  assert.doesNotMatch(html, /mt-auto/);
});
test("brand uses the HEAD emblem and alt text unless an uploaded header logo is configured", () => {
  const b = defaultLayouts.header.rows[1].zones[0].blocks[0];
  const ctx = { locale: "en", slot: "header", settings: { logo_alt_en: "Uploaded emblem" } };
  let html = renderToStaticMarkup(blockRegistry.brand(b, ctx, defaultLayouts.header.rows[1]));
  assert.match(html, /src="\/images\/cet-emblem.png"/);
  assert.match(html, /alt="College emblem"/);
  ctx.settings.header_logo_url = "https://example.org/uploaded.png";
  html = renderToStaticMarkup(blockRegistry.brand(b, ctx, defaultLayouts.header.rows[1]));
  assert.match(html, /src="https:\/\/example.org\/uploaded.png"/);
  assert.match(html, /alt="Uploaded emblem"/);
});
