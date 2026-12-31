import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { buildCspReportOnlyHeader, FRAME_ANCESTORS } from "./src/shared/lib/security";

const withNextIntl = createNextIntlPlugin();

type RemotePattern = NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]>[number];

function patternFromHost(raw: string): RemotePattern | null {
  const value = raw.trim();
  if (!value) return null;
  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return {
      protocol: url.protocol.slice(0, -1) as "http" | "https",
      hostname: url.hostname,
      port: url.port,
      pathname: "/**",
    };
  } catch {
    return null;
  }
}

const localPorts = ["8000", "9000", "19000"];
const localMedia: RemotePattern[] = localPorts.flatMap((port) => [
  { protocol: "http", hostname: "localhost", port, pathname: "/**" },
  { protocol: "http", hostname: "127.0.0.1", port, pathname: "/**" },
]);

const extraMedia = (process.env.IMAGE_REMOTE_HOSTS ?? "")
  .split(",")
  .map(patternFromHost)
  .filter((pattern): pattern is RemotePattern => pattern !== null);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: "standalone",
  // Preserve the bound origin so next-intl rewrites stay internal on loopback IPs.
  skipProxyUrlNormalize: true,
  async redirects() {
    return [
      // Cloudflare báo người dùng vào bằng http. Không dùng X-Forwarded-Proto vì chặng nội bộ
      // tới đây luôn là http, chuyển theo nó sẽ lặp vô hạn.
      {
        source: "/:path*",
        has: [
          { type: "header", key: "cf-visitor", value: '.*"scheme":"http".*' },
          { type: "host", value: "(?<host>.+)" },
        ],
        destination: "https://:host/:path*",
        permanent: true,
      },
      { source: "/tin-tuc", destination: "/vi/tim-kiem", permanent: true },
      { source: "/vi/tin-tuc", destination: "/vi/tim-kiem", permanent: true },
      { source: "/en/tin-tuc", destination: "/en/search", permanent: true },
      { source: "/tin-tuc/:slug", destination: "/vi/:slug", permanent: true },
      { source: "/:locale(vi|en)/tin-tuc/:slug", destination: "/:locale/:slug", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/((?!builder-preview/?$).*)",
        headers: [
          { key: "Content-Security-Policy", value: FRAME_ANCESTORS },
          { key: "Content-Security-Policy-Report-Only", value: buildCspReportOnlyHeader() },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      ...["/images/:path*", "/favicon.ico"].map((source) => ({
        source,
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      })),
      {
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  images: {
    imageSizes: [32, 48, 64, 96, 128, 256, 320, 384, 480, 512],
    formats: ["image/avif", "image/webp"],
    qualities: [75],
    // MinIO nội bộ (vd. 100.x Tailscale) bị Next coi là IP riêng và chặn; chỉ bật khi cần.
    // Vẫn bị giới hạn bởi remotePatterns bên dưới.
    dangerouslyAllowLocalIP: process.env.IMAGE_ALLOW_LOCAL_IP === "true",
    remotePatterns: [
      ...localMedia,
      { protocol: "https", hostname: "**.itup.io.vn", pathname: "/**" },
      { protocol: "https", hostname: "**.vinhuni.edu.vn", pathname: "/**" },
      ...extraMedia,
    ],
  },
};

export default withNextIntl(nextConfig);
