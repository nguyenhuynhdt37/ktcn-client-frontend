import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { buildCspReportOnlyHeader, FRAME_ANCESTORS } from "./shared/lib/security";
import { parsePreviewOrigins } from "./features/chrome/preview-protocol";

const intlMiddleware = createMiddleware(routing);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/builder-preview" || pathname === "/builder-preview/") {
    const origins = parsePreviewOrigins(process.env.BUILDER_PREVIEW_ADMIN_ORIGINS, process.env.NODE_ENV);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-preview-locale", request.nextUrl.searchParams.get("locale") === "en" ? "en" : "vi");
    const response = origins.length ? NextResponse.next({request:{headers:requestHeaders}}) : new NextResponse(null, {status:404});
    response.headers.delete("X-Frame-Options");
    response.headers.set("Content-Security-Policy", `frame-ancestors ${origins.length ? origins.join(" ") : "'none'"}`);
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    return response;
  }

  // 1. Giả lập kiểm tra Auth cho các trang admin
  if (pathname.startsWith("/admin")) {
    const token = request.cookies.get("token")?.value;

    if (!token) {
      const loginUrl = new URL("/login", request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  // 2. Tạo nonce cho CSP Report-Only và gắn vào request headers trước khi render SSR
  const nonce = btoa(crypto.randomUUID());
  const cspReportOnly = buildCspReportOnlyHeader({ nonce });
  request.headers.set("x-nonce", nonce);
  request.headers.set("Content-Security-Policy-Report-Only", cspReportOnly);

  // 3. Chạy next-intl middleware để xử lý redirect/detect locale
  const response = intlMiddleware(request);

  // 4. Thêm các headers bảo mật
  response.headers.set("Content-Security-Policy", FRAME_ANCESTORS);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  response.headers.set("x-nonce", nonce);
  response.headers.set("Content-Security-Policy-Report-Only", cspReportOnly);

  return response;
}

export const config = {
  matcher: [
    // Lọc các đường dẫn match i18n
    "/",
    "/(vi|en)/:path*",
    
    // Bỏ qua static assets, api, next internals, sw.js
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|manifest.webmanifest|manifest.json|googled15a89c91c8574e3.html|sw.js|images/.*|fonts/.*|holiday-art/.*).*)",
  ],
};
