import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { loadLayoutData } from "@/features/setting/utils/layout-data";
import { parsePreviewOrigins } from "@/features/chrome/preview-protocol";
import { ChromePreviewHost } from "@/features/chrome/PreviewHost";

export default async function PreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ locale?: string; theme_preset?: string; custom_theme_color?: string }>;
}) {
  const origins = parsePreviewOrigins(
    process.env.BUILDER_PREVIEW_ADMIN_ORIGINS,
    process.env.NODE_ENV,
  );
  if (!origins.length) notFound();
  const query = await searchParams;
  const locale = query.locale === "en" ? "en" : "vi";
  setRequestLocale(locale);
  const [data, messages] = await Promise.all([loadLayoutData(locale), getMessages({ locale })]);
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <ChromePreviewHost
        locale={locale}
        origins={origins}
        data={data}
        themeOverride={query.theme_preset}
        customColorOverride={query.custom_theme_color}
      />
    </NextIntlClientProvider>
  );
}
