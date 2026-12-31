"use client";

import { useEffect } from "react";

const CONTENT_IMAGES =
  ".rich-text-content img, .calendar-content-table img, .biography-html-content img";

/**
 * Older articles still point at images that no longer exist (expired Facebook links, the previous
 * website). Hide those instead of showing the browser's broken image icon. An image that only failed
 * to be resized (server busy, SVG) falls back to its original file first.
 */
export function HideBrokenImages() {
  useEffect(() => {
    const recover = (image: HTMLImageElement) => {
      const url = new URL(image.src, location.href);
      const original = url.pathname === "/_next/image" && url.searchParams.get("url");
      if (original) image.src = original;
      else image.style.display = "none";
    };
    // `error` does not bubble, so listen while capturing
    const onError = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLImageElement && target.matches(CONTENT_IMAGES)) recover(target);
    };
    document.addEventListener("error", onError, true);
    // Images that already failed before this script ran
    document.querySelectorAll<HTMLImageElement>(CONTENT_IMAGES).forEach((image) => {
      if (image.complete && image.currentSrc && !image.naturalWidth) recover(image);
    });
    return () => document.removeEventListener("error", onError, true);
  }, []);
  return null;
}
