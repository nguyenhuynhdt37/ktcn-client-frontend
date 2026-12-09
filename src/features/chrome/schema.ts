import { z } from "zod";

// The shared layout contract limits UTF-16 units, including astral characters.
const text = (max: number) =>
  z.string().refine((value) => value.length <= max, { message: `Maximum ${max} UTF-16 units` });

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
const color = z
  .string()
  .regex(/^#[\da-fA-F]{6}$/)
  .nullable()
  .default(null);
const integer = (min: number, max: number) => z.number().int().min(min).max(max);
const unsafeCharacters = /[\\\[\]\p{White_Space}\x00-\x1f\x7f]/u;
export function isChromeUrl(value: string, image = false): boolean {
  if (unsafeCharacters.test(value)) return false;
  const cleaned = value;
  if (!cleaned) return true;
  if (cleaned.startsWith("//")) return false;
  if (cleaned.startsWith("/") || (!image && cleaned.startsWith("#"))) return true;
  if (/^https?:/i.test(cleaned)) {
    try {
      const url = new URL(cleaned);
      return ["http:", "https:"].includes(url.protocol) && Boolean(url.hostname);
    } catch {
      return false;
    }
  }
  if (!image) return /^(mailto:|tel:)/i.test(cleaned);
  return !/^[a-z][a-z\d+.-]*:/i.test(cleaned);
}
const href = text(500).refine((value) => isChromeUrl(value));
const linkSchema = z
  .object({
    label_vi: text(150),
    label_en: text(150),
    href,
    open_in_new_tab: z.boolean().default(false),
  })
  .strict();
export const chromeBlockSchema = z
  .object({
    id,
    type: z.enum([
      "brand",
      "logo",
      "image",
      "navigation",
      "search",
      "language_switcher",
      "admin_login",
      "contact",
      "link",
      "links",
      "text",
      "button",
      "social",
      "copyright",
      "statistics",
      "divider",
      "spacer",
    ]),
    title_vi: text(255).default(""),
    title_en: text(255).default(""),
    show_title: z.boolean().default(true),
    text_vi: text(2000).default(""),
    text_en: text(2000).default(""),
    href: href.default(""),
    open_in_new_tab: z.boolean().default(false),
    image_object_key: text(512)
      .refine((value) => isChromeUrl(value, true))
      .nullable()
      .default(null),
    image_alt_vi: text(255).default(""),
    image_alt_en: text(255).default(""),
    icon: z.enum(["none", "university"]).default("none"),
    source: z
      .enum(["custom", "useful_links", "quick_links", "external_links", "faculties", "footer_menu"])
      .default("custom"),
    menu_index: integer(0, 20).default(0),
    item_limit: integer(1, 20).default(8),
    links: z.array(linkSchema).max(30).default([]),
    contact_items: z
      .array(z.enum(["address", "phone", "email", "website", "facebook"]))
      .max(5)
      .refine((items) => new Set(items).size === items.length)
      .default([]),
    show_home: z.boolean().default(true),
    show_contact_link: z.boolean().default(true),
    align: z.enum(["left", "center", "right"]).nullable().default(null),
    color,
    university_color: color,
    university_font_size: integer(10, 48).nullable().default(null),
    university_font_family: z.enum(["inter", "manrope", "jetbrains_mono"]).nullable().default(null),
    background: color,
    font_size: integer(10, 48).nullable().default(null),
    font_family: z.enum(["inter", "manrope", "jetbrains_mono"]).nullable().default(null),
    spacing: integer(0, 64).nullable().default(null),
    width: integer(24, 600).nullable().default(null),
    hidden_desktop: z.boolean().default(false),
    hidden_tablet: z.boolean().default(false),
    hidden_mobile: z.boolean().default(false),
  })
  .strict();
const rowSchema = z
  .object({
    id,
    kind: z.enum(["topbar", "brandbar", "navbar", "columns", "bottom"]),
    background: color,
    color,
    padding_y: integer(0, 96).nullable().default(null),
    zones: z
      .array(
        z
          .object({
            id,
            width: integer(1, 12).nullable().default(null),
            blocks: z.array(chromeBlockSchema).max(20),
          })
          .strict(),
      )
      .min(1)
      .max(4),
  })
  .strict();
const allowed = {
  topbar: ["contact", "link", "language_switcher", "text", "button", "social", "admin_login"],
  brandbar: [
    "brand",
    "logo",
    "image",
    "search",
    "button",
    "text",
    "contact",
    "language_switcher",
    "link",
  ],
  navbar: ["navigation", "button", "link"],
  columns: [
    "logo",
    "image",
    "text",
    "contact",
    "links",
    "social",
    "button",
    "link",
    "divider",
    "spacer",
    "search",
    "language_switcher",
    "statistics",
  ],
  bottom: ["copyright", "links", "link", "text", "social", "language_switcher", "button"],
};
export const chromeLayoutSchema = z
  .object({
    version: z.literal(1),
    slot: z.enum(["header", "footer"]),
    rows: z.array(rowSchema).max(8),
  })
  .strict()
  .superRefine((layout, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    const ids = new Set<string>();
    const kinds = new Map<string, number>();
    const singletons = new Set<string>();
    let count = 0;
    const unique = (value: string) => {
      if (ids.has(value)) fail("Duplicate ID");
      ids.add(value);
    };
    for (const [index, row] of layout.rows.entries()) {
      unique(row.id);
      kinds.set(row.kind, (kinds.get(row.kind) ?? 0) + 1);
      if (layout.slot === "header") {
        if (!["topbar", "brandbar", "navbar"].includes(row.kind) || kinds.get(row.kind)! > 1)
          fail("Invalid header row");
        if (row.zones.length !== (row.kind === "navbar" ? 1 : 2)) fail("Invalid header zones");
        if (row.kind === "navbar" && index !== layout.rows.length - 1) fail("Navbar must be last");
      } else if (
        !["columns", "bottom"].includes(row.kind) ||
        kinds.get(row.kind)! > (row.kind === "columns" ? 3 : 2) ||
        (row.kind === "bottom" && row.zones.length !== 1)
      )
        fail("Invalid footer row");
      for (const zone of row.zones) {
        unique(zone.id);
        for (const block of zone.blocks) {
          unique(block.id);
          count++;
          if (!allowed[row.kind].includes(block.type)) fail("Block not allowed in row");
        if (["navigation", "search", "language_switcher", "brand", "admin_login"].includes(block.type)) {
            if (singletons.has(block.type)) fail("Duplicate singleton block");
            singletons.add(block.type);
          }
        }
      }
    }
    if (count > 60) fail("Too many blocks");
    if (new TextEncoder().encode(JSON.stringify(layout)).length > 100_000)
      fail("Layout exceeds 100 KB");
  });
export type ChromeLayout = z.infer<typeof chromeLayoutSchema>;
export type ChromeBlock = z.infer<typeof chromeBlockSchema>;
export type ChromeRow = ChromeLayout["rows"][number];
export type ChromeSlot = ChromeLayout["slot"];
export type PublishedChrome = Record<ChromeSlot, ChromeLayout | null>;
export function validLayout(
  value: unknown,
  slot: ChromeSlot,
  published = false,
): ChromeLayout | null {
  const result = chromeLayoutSchema.safeParse(value);
  return result.success &&
    result.data.slot === slot &&
    (!published || result.data.rows.some((row) => row.zones.some((zone) => zone.blocks.length)))
    ? result.data
    : null;
}
export function parsePublishedChrome(value: unknown): PublishedChrome {
  const envelope = z.object({ header: z.unknown(), footer: z.unknown() }).strict().safeParse(value);
  return {
    header: validLayout(envelope.success ? envelope.data.header : null, "header", true),
    footer: validLayout(envelope.success ? envelope.data.footer : null, "footer", true),
  };
}
