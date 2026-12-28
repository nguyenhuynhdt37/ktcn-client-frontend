import {
  chromeBlockSchema,
  chromeLayoutSchema,
  type ChromeBlock,
  type ChromeLayout,
} from "./schema.ts";

const block = (id: string, type: ChromeBlock["type"], values: Partial<ChromeBlock> = {}) =>
  chromeBlockSchema.parse({ id, type, ...values });
export const defaultLayouts = {
  header: chromeLayoutSchema.parse({
    version: 1,
    slot: "header",
    rows: [
      {
        id: "h-topbar",
        kind: "topbar",
        zones: [
          {
            id: "h-topbar-start",
            blocks: [block("h-contact", "contact", { contact_items: ["phone", "email"] })],
          },
          {
            id: "h-topbar-end",
            blocks: [
              block("h-university", "link", {
                title_vi: "Trường Đại học Vinh",
                title_en: "Vinh University",
                href: "https://vinhuni.edu.vn/",
                open_in_new_tab: true,
                icon: "university",
              }),
              block("h-webmail", "link", {
                title_vi: "Thư điện tử",
                title_en: "Webmail",
                href: "https://outlook.office.com/",
                open_in_new_tab: true,
                hidden_mobile: true,
              }),
              block("h-language", "language_switcher"),
            ],
          },
        ],
      },
      {
        id: "h-brandbar",
        kind: "brandbar",
        zones: [
          { id: "h-brandbar-start", blocks: [block("h-brand", "brand")] },
          { id: "h-brandbar-end", blocks: [block("h-search", "search")] },
        ],
      },
      {
        id: "h-navbar",
        kind: "navbar",
        zones: [{ id: "h-navbar-main", blocks: [block("h-navigation", "navigation")] }],
      },
    ],
  }),
  footer: chromeLayoutSchema.parse({
    version: 1,
    slot: "footer",
    rows: [
      {
        id: "f-main",
        kind: "columns",
        zones: [
          {
            id: "f-col-contact",
            blocks: [
              block("f-contact", "contact", {
                contact_items: ["address", "phone", "email", "website", "facebook"],
              }),
            ],
          },
          { id: "f-col-org", blocks: [block("f-faculties", "links", { source: "faculties" })] },
          { id: "f-col-links", blocks: [block("f-useful", "links", { source: "useful_links" })] },
        ],
      },
      {
        id: "f-bottom",
        kind: "bottom",
        zones: [{ id: "f-bottom-zone", blocks: [block("f-copyright", "copyright")] }],
      },
    ],
  }),
};
export function isCustomLayout(layout: ChromeLayout): boolean {
  return JSON.stringify(layout) !== JSON.stringify(defaultLayouts[layout.slot]);
}
