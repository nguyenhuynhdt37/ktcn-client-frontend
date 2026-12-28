import type { ReactNode } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { FontPreloads } from "@/shared/components/layout/font-preloads";
import { parsePreviewOrigins } from "@/features/chrome/preview-protocol";
import "../globals.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "CET Chrome Preview", robots: { index: false, follow: false } };
export default async function PreviewLayout({ children }: { children: ReactNode }) {
  if (!parsePreviewOrigins(process.env.BUILDER_PREVIEW_ADMIN_ORIGINS, process.env.NODE_ENV).length)
    notFound();
  const locale = (await headers()).get("x-preview-locale") === "en" ? "en" : "vi";
  return (
    <html lang={locale} className="antialiased">
      <head>
        <FontPreloads />
      </head>
      <body>{children}</body>
    </html>
  );
}
