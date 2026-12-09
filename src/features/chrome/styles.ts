import type { CSSProperties } from "react";
import type { ChromeBlock, ChromeRow } from "./schema";
type ChromeStyle = CSSProperties & { "--chrome-color"?: string };

export const chromeFonts: Record<NonNullable<ChromeBlock["font_family"]>, string> = {
  inter: "Inter, system-ui, sans-serif",
  manrope: "Manrope, system-ui, sans-serif",
  jetbrains_mono: '"JetBrains Mono", monospace',
};

export function rowStyle(row: ChromeRow): CSSProperties | undefined {
  const style: ChromeStyle = {};
  if (row.background !== null) style.background = row.background;
  if (row.color !== null) {
    style.color = row.color;
    style["--chrome-color"] = row.color;
  }
  if (row.padding_y !== null) style.paddingBlock = row.padding_y;
  return Object.keys(style).length ? style : undefined;
}
export function blockStyle(block: ChromeBlock): CSSProperties | undefined {
  const style: ChromeStyle = {};
  if (block.align !== null) style.textAlign = block.align;
  if (block.color !== null) {
    style.color = block.color;
    style["--chrome-color"] = block.color;
  }
  if (block.background !== null) style.background = block.background;
  if (block.font_size !== null) style.fontSize = block.font_size;
  if (block.font_family) style.fontFamily = chromeFonts[block.font_family];
  if (block.spacing !== null) style.padding = block.spacing;
  if (block.width !== null) {
    style.width = block.width;
    style.maxWidth = "100%";
  }
  return Object.keys(style).length ? style : undefined;
}
export function columnStyle(row: ChromeRow): CSSProperties | undefined {
  return row.zones.some((zone) => zone.width !== null)
    ? ({
        "--chrome-columns": row.zones.map((zone) => `minmax(0, ${zone.width ?? 1}fr)`).join(" "),
      } as CSSProperties)
    : undefined;
}
