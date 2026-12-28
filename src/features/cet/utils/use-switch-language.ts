"use client";

import { useParams, useRouter as useAppRouter } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/routing";
import { languageSwitchTarget, translatedPagePath } from "./links";

/** Open the current page in another language, or the nearest listing when it is not translated. */
export function useSwitchLanguage(locale: string) {
  const router = useRouter();
  const appRouter = useAppRouter();
  const pathname = usePathname();
  const params = useParams();
  return (next: string, options?: { scroll?: boolean; push?: boolean }) => {
    const { push, scroll } = options ?? {};
    const hasSlug = Boolean(params?.slug);
    const translated =
      hasSlug && translatedPagePath(document, window.location.pathname, locale, next);
    if (translated) {
      appRouter[push ? "push" : "replace"](translated, { scroll });
      return;
    }
    const query = Object.fromEntries(new URLSearchParams(window.location.search));
    const target = languageSwitchTarget(pathname, query, hasSlug) as Parameters<
      typeof router.push
    >[0];
    router[push ? "push" : "replace"](target, { locale: next, scroll });
  };
}
