import { z } from "zod";
import { chromeLayoutSchema } from "./schema.ts";

export const PREVIEW_SOURCE = "ktcn-chrome-preview";
export function parsePreviewOrigins(
  raw: string | undefined,
  nodeEnv: string | undefined,
): string[] {
  const value =
    raw ?? (nodeEnv === "development" ? "http://localhost:5173,http://127.0.0.1:5173" : "");
  return [
    ...new Set(
      value
        .split(",")
        .map((part) => part.trim())
        .filter((part) => {
          try {
            const url = new URL(part);
            return (
              ["http:", "https:"].includes(url.protocol) &&
              !url.hostname.includes("*") &&
              url.origin === part
            );
          } catch {
            return false;
          }
        }),
    ),
  ];
}
const renderMessageSchema = z
  .object({
    source: z.literal(PREVIEW_SOURCE),
    type: z.literal("render"),
    slot: z.enum(["header", "footer"]),
    layout: chromeLayoutSchema,
    mode: z.enum(["edit", "view"]),
    selectedId: z
      .string()
      .regex(/^[a-zA-Z0-9_-]{1,80}$/)
      .nullable(),
  })
  .strict()
  .refine((message) => message.slot === message.layout.slot);
export type PreviewRenderMessage = z.infer<typeof renderMessageSchema>;
export function validatePreviewMessage(
  event: { origin: string; source: unknown; data: unknown },
  parent: unknown,
  origins: readonly string[],
): PreviewRenderMessage | null {
  if (event.source !== parent || !origins.includes(event.origin)) return null;
  const parsed = renderMessageSchema.safeParse(event.data);
  return parsed.success ? parsed.data : null;
}
