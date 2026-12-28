import { httpClient } from "@/shared/api/httpClient";
import { parsePublishedChrome, type PublishedChrome } from "./schema";

export async function getPublishedChrome(): Promise<PublishedChrome> {
  try {
    return parsePublishedChrome(
      await httpClient.get<unknown>("/api/v1/portal/settings/chrome", {
        revalidate: 60,
        tags: ["site-chrome"],
      }),
    );
  } catch {
    return { header: null, footer: null };
  }
}
