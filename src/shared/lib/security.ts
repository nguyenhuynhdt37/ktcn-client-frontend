import sanitizeHtml from "sanitize-html";

const SAFE_COLOR_RE =
  /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%/]+\)|hsla?\([\d\s.,%/a-z]+\)|var\(--[a-z0-9-]+\)|[a-z]+|transparent|inherit|currentColor)$/i;
const SAFE_BACKGROUND_RE =
  /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%/]+\)|hsla?\([\d\s.,%/a-z]+\)|var\(--[a-z0-9-]+\)|linear-gradient\([a-z0-9\s#.,()%+-]+\)|[a-z]+|transparent|none)$/i;
const SAFE_DIMENSION_RE =
  /^(auto|none|fit-content|max-content|min-content|0|\d+(\.\d+)?(px|pt|em|rem|%|vh|vw|fr)|calc\([\d\s.%+\-*/pxrem]+\))$/i;
const SAFE_SPACING_RE =
  /^((auto|0|-?\d+(\.\d+)?(px|pt|em|rem|%))(\s+(auto|0|-?\d+(\.\d+)?(px|pt|em|rem|%))){0,3})$/i;
const SAFE_BORDER_RE =
  /^(none|0|\d+(\.\d+)?px\s+(solid|dashed|dotted|double)\s+(#[0-9a-f]{3,8}|rgba?\([\d\s.,%/]+\)|var\(--[a-z0-9-]+\)|[a-z]+|transparent|currentColor))$/i;
const SAFE_GRID_RE =
  /^(repeat\((auto-fit|auto-fill|\d+),\s*(minmax\([\d\w.%+\-\s,]+\)|[\d.]+fr|auto)\)|((minmax\([\d\w.%+\-\s,]+\)|[\d.]+(fr|px|%)|auto)\s*){1,12})$/i;
const SAFE_SHADOW_RE =
  /^(none|[\d.\-\s]+(px|rem|em)(\s+[\d.\-\s]+(px|rem|em)){1,3}\s+(#[0-9a-f]{3,8}|rgba?\([\d\s.,%/]+\)))$/i;

const SHARED_CMS_HTML_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    ...sanitizeHtml.defaults.allowedTags,
    "header",
    "footer",
    "nav",
    "section",
    "article",
    "aside",
    "main",
    "figure",
    "figcaption",
    "details",
    "summary",
    "address",
    "time",
    "mark",
    "small",
    "cite",
    "picture",
    "img",
    "iframe",
    "video",
    "audio",
    "source",
  ],
  allowedAttributes: {
    "*": [
      "id",
      "class",
      "title",
      "style",
      "dir",
      "lang",
      "role",
      "aria-label",
      "aria-hidden",
      "data-block-type",
    ],
    a: ["href", "name", "target", "rel"],
    img: ["src", "alt", "width", "height", "loading"],
    iframe: ["src", "width", "height", "allowfullscreen", "title", "loading"],
    video: ["src", "controls", "poster", "width", "height"],
    audio: ["src", "controls"],
    source: ["src", "type"],
    td: ["colspan", "rowspan"],
    th: ["colspan", "rowspan", "scope"],
    col: ["span", "width"],
    time: ["datetime"],
    details: ["open"],
  },
  allowedSchemes: ["https", "http", "mailto", "tel"],
  allowProtocolRelative: false,
  allowedIframeHostnames: [
    "www.youtube.com",
    "www.youtube-nocookie.com",
    "player.vimeo.com",
    "www.google.com",
  ],
  transformTags: {
    a: (tagName, attribs) => {
      if (attribs.target === "_blank") {
        const tokens = new Set(
          (attribs.rel ?? "")
            .split(/\s+/)
            .map((token) => token.trim().toLowerCase())
            .filter(Boolean),
        );
        tokens.add("noopener");
        tokens.add("noreferrer");
        return {
          tagName,
          attribs: { ...attribs, rel: Array.from(tokens).join(" ") },
        };
      }
      return { tagName, attribs };
    },
    iframe: (tagName, attribs) => {
      const src = (attribs.src ?? "").trim();
      try {
        const parsed = new URL(src);
        if (parsed.hostname === "www.google.com" && !parsed.pathname.startsWith("/maps/embed")) {
          const rest = { ...attribs };
          delete rest.src;
          return { tagName, attribs: rest };
        }
      } catch {
        // sanitize-html handles invalid URLs
      }
      return { tagName, attribs };
    },
  },
  // Images lose their src when it is not a web address (file:// pasted from Word)
  exclusiveFilter: (frame) => ["iframe", "img"].includes(frame.tag) && !frame.attribs.src,
  allowedStyles: {
    "*": {
      display: [/^(block|inline|inline-block|flex|inline-flex|grid|inline-grid|table|list-item|none)$/i],
      flex: [/^(\d+(\s+\d+)?(\s+(auto|0|\d+(\.\d+)?(px|%|rem|em)))?|none|auto)$/i],
      "flex-direction": [/^(row|row-reverse|column|column-reverse)$/i],
      "flex-wrap": [/^(nowrap|wrap|wrap-reverse)$/i],
      "grid-template-columns": [SAFE_GRID_RE],
      gap: [SAFE_SPACING_RE],
      "row-gap": [SAFE_SPACING_RE],
      "column-gap": [SAFE_SPACING_RE],
      "justify-content": [
        /^(flex-start|flex-end|center|space-between|space-around|space-evenly|start|end)$/i,
      ],
      "align-items": [/^(stretch|flex-start|flex-end|center|baseline|start|end)$/i],
      "align-self": [/^(auto|stretch|flex-start|flex-end|center|baseline)$/i],
      "text-align": [/^(left|right|center|justify)$/i],
      "vertical-align": [/^(baseline|top|middle|bottom|text-top|text-bottom)$/i],
      color: [SAFE_COLOR_RE],
      background: [SAFE_BACKGROUND_RE],
      "background-color": [SAFE_COLOR_RE],
      "font-size": [/^\d+(\.\d+)?(px|pt|em|rem|%)$/],
      "font-weight": [/^(normal|bold|bolder|lighter|[1-9]00)$/i],
      "font-style": [/^(normal|italic)$/i],
      "line-height": [/^(normal|\d+(\.\d+)?(px|em|rem|%)?)$/i],
      "letter-spacing": [/^(normal|-?\d+(\.\d+)?(px|em|rem))$/i],
      "text-decoration": [/^(none|underline|line-through)$/i],
      "text-transform": [/^(none|uppercase|lowercase|capitalize)$/i],
      "white-space": [/^(normal|nowrap|pre|pre-wrap|pre-line)$/i],
      width: [SAFE_DIMENSION_RE],
      "min-width": [SAFE_DIMENSION_RE],
      "max-width": [SAFE_DIMENSION_RE],
      height: [SAFE_DIMENSION_RE],
      "min-height": [SAFE_DIMENSION_RE],
      "max-height": [SAFE_DIMENSION_RE],
      margin: [SAFE_SPACING_RE],
      "margin-top": [SAFE_SPACING_RE],
      "margin-right": [SAFE_SPACING_RE],
      "margin-bottom": [SAFE_SPACING_RE],
      "margin-left": [SAFE_SPACING_RE],
      padding: [SAFE_SPACING_RE],
      "padding-top": [SAFE_SPACING_RE],
      "padding-right": [SAFE_SPACING_RE],
      "padding-bottom": [SAFE_SPACING_RE],
      "padding-left": [SAFE_SPACING_RE],
      border: [SAFE_BORDER_RE],
      "border-top": [SAFE_BORDER_RE],
      "border-right": [SAFE_BORDER_RE],
      "border-bottom": [SAFE_BORDER_RE],
      "border-left": [SAFE_BORDER_RE],
      "border-radius": [SAFE_SPACING_RE],
      "border-color": [SAFE_COLOR_RE],
      "box-shadow": [SAFE_SHADOW_RE],
      opacity: [/^(0(\.\d+)?|1(\.0+)?)$/],
      "object-fit": [/^(contain|cover|fill|none|scale-down)$/i],
      "list-style": [/^(none|disc|circle|square|decimal)$/i],
      "list-style-type": [/^(none|disc|circle|square|decimal)$/i],
      overflow: [/^(visible|hidden|auto|scroll)$/i],
      "overflow-x": [/^(visible|hidden|auto|scroll)$/i],
      float: [/^(left|right|none)$/i],
      clear: [/^(left|right|both|none)$/i],
      "box-sizing": [/^(border-box|content-box)$/i],
    },
  },
  nestingLimit: 100,
};

/** Ảnh trong kho ảnh của trường; tên miền phải nằm trong `images.remotePatterns` của next.config. */
const STORED_IMAGE_RE =
  /^https:\/\/(?:[a-z0-9-]+\.)+(?:itup\.io\.vn|vinhuni\.edu\.vn)\/[a-z0-9-]+\/files\/[0-9a-f]{32}$/;

/** Người soạn hay chèn ảnh gốc vài MB: đi qua bộ thu nhỏ của Next, HideBrokenImages lo khi thu nhỏ lỗi. */
const shrinkStoredImage: sanitizeHtml.Transformer = (tagName, attribs) => ({
  tagName,
  attribs: STORED_IMAGE_RE.test(attribs.src ?? "")
    ? { ...attribs, src: `/_next/image?url=${encodeURIComponent(attribs.src)}&w=1200&q=75` }
    : attribs,
});

const RICH_HTML_OPTIONS: sanitizeHtml.IOptions = {
  ...SHARED_CMS_HTML_OPTIONS,
  transformTags: { ...SHARED_CMS_HTML_OPTIONS.transformTags, img: shrinkStoredImage },
};

/**
 * Sanitize at every raw HTML rendering boundary, including previews and SSR.
 *
 * `headingIds` sets the anchor of each h2/h3 in document order (undefined keeps the
 * heading as is). Anchors are added here so nothing edits the HTML after sanitizing.
 */
export function sanitizeRichHtml(
  value: string | null | undefined,
  headingIds?: readonly (string | undefined)[],
): string {
  if (!headingIds) return sanitizeHtml(value ?? "", RICH_HTML_OPTIONS);

  let index = 0;
  const setAnchor: sanitizeHtml.Transformer = (tagName, attribs) => {
    const id = headingIds[index++];
    return { tagName, attribs: id ? { ...attribs, id } : attribs };
  };
  return sanitizeHtml(value ?? "", {
    ...RICH_HTML_OPTIONS,
    transformTags: { ...RICH_HTML_OPTIONS.transformTags, h2: setAnchor, h3: setAnchor },
  });
}

/** Sanitize WordPress-style dynamic Header / Footer HTML before rendering. */
export function sanitizeLayoutHtml(value: string | null | undefined): string {
  return sanitizeHtml(value ?? "", SHARED_CMS_HTML_OPTIONS);
}

/** HTML's script parser recognizes closing tags even inside JSON strings. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

/** Only allow safe relative paths or http(s)/mailto/tel URLs in href attributes. */
export function safePortalHref(value?: string | null, fallback = "#"): string {
  const href = (value ?? "").trim();
  if (!href || /[\u0000-\u001f\u007f\\]/.test(href)) return fallback;
  if (href.startsWith("#")) return href;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  try {
    const url = new URL(href);
    return ["https:", "http:", "mailto:", "tel:"].includes(url.protocol) ? href : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Trang của trường nhúng website này trong iframe. Trang đó đang chạy http nên cần cả hai giao thức.
 * Không dùng X-Frame-Options vì header này không cho phép riêng một tên miền khác.
 */
export const FRAME_ANCESTORS =
  "frame-ancestors 'self' http://cet.vinhuni.edu.vn https://cet.vinhuni.edu.vn";

/**
 * Build a Content-Security-Policy-Report-Only header value.
 * Uses a per-request nonce when provided by proxy.ts, or falls back to source allowlists for static routes.
 */
export function buildCspReportOnlyHeader(options?: {
  nonce?: string;
  isDev?: boolean;
  apiOrigin?: string;
}): string {
  const nonce = options?.nonce?.trim();
  const isDev = options?.isDev ?? process.env.NODE_ENV === "development";
  const rawApiUrl = options?.apiOrigin ?? process.env.NEXT_PUBLIC_API_URL ?? "";
  let apiOrigin = "";
  if (rawApiUrl) {
    try {
      apiOrigin = new URL(rawApiUrl).origin;
    } catch {
      apiOrigin = "";
    }
  }

  const scriptSources = [
    "'self'",
    nonce ? `'nonce-${nonce}'` : "'unsafe-inline'",
    "https://www.googletagmanager.com",
    "https://www.google-analytics.com",
    ...(isDev ? ["'unsafe-eval'"] : []),
  ].join(" ");

  const connectSources = Array.from(
    new Set([
      "'self'",
      "https://*.vinhuni.edu.vn",
      "https://*.itup.io.vn",
      "https://www.google-analytics.com",
      "https://region1.google-analytics.com",
      "https://www.googletagmanager.com",
      ...(apiOrigin && apiOrigin !== "null" ? [apiOrigin] : []),
      ...(isDev
        ? ["http://localhost:*", "http://127.0.0.1:*", "ws://localhost:*", "ws://127.0.0.1:*"]
        : []),
    ]),
  ).join(" ");

  return [
    "default-src 'self'",
    `script-src ${scriptSources}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https: http:",
    "font-src 'self' data:",
    `connect-src ${connectSources}`,
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.google.com",
    "media-src 'self' data: blob: https: http:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    FRAME_ANCESTORS,
  ].join("; ");
}
