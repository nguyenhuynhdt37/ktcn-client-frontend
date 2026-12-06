import { z } from "zod";
import { chromeLayoutSchema } from "./schema.ts";

export const PREVIEW_SOURCE = "ktcn-chrome-preview";
const helloSchema = z
  .object({ source: z.literal(PREVIEW_SOURCE), type: z.literal("hello") })
  .strict();
export function isPreviewHello(
  event: { origin: string; source: unknown; data: unknown },
  parent: unknown,
  origins: readonly string[],
): boolean {
  return (
    !!parent &&
    event.source === parent &&
    origins.includes(event.origin) &&
    helloSchema.safeParse(event.data).success
  );
}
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
  return checkPreviewMessage(event, parent, origins).message;
}
/** Like validatePreviewMessage, but also says which field was rejected so the admin can show it. */
export function checkPreviewMessage(
  event: { origin: string; source: unknown; data: unknown },
  parent: unknown,
  origins: readonly string[],
): { message: PreviewRenderMessage | null; reason: string } {
  if (event.source !== parent || !origins.includes(event.origin))
    return { message: null, reason: "" };
  // Browser extensions and other scripts in the admin tab can also post into this frame.
  // Only answer messages that claim to be builder render requests; ignore the rest silently.
  const data = event.data as { source?: unknown; type?: unknown } | null;
  if (
    typeof data !== "object" ||
    data === null ||
    data.source !== PREVIEW_SOURCE ||
    data.type !== "render"
  )
    return { message: null, reason: "" };
  const parsed = renderMessageSchema.safeParse(event.data);
  if (parsed.success) return { message: parsed.data, reason: "" };
  const issues = parsed.error.issues
    .slice(0, 3)
    .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`);
  return { message: null, reason: `Invalid render payload (${issues.join("; ")})`.slice(0, 1900) };
}
