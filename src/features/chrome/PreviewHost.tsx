"use client";

import { Suspense, useEffect, useRef, useState, type CSSProperties } from "react";
import { CetHeader } from "@/features/cet/components/CetHeader";
import { CetFooter } from "@/features/cet/components/CetFooter";
import { buildCustomThemeVariables, resolveThemePreset } from "@/features/cet/utils/theme";
import type { LoadedLayoutData } from "@/features/setting/utils/layout-data";
import styles from "@/features/cet/cet.module.css";
import css from "./visibility.module.css";
import { measurePreviewHeight } from "./preview-height";
import { readBlockLinks } from "./preview-content";
import {
  PREVIEW_SOURCE,
  isPreviewHello,
  checkPreviewMessage,
  type PreviewRenderMessage,
} from "./preview-protocol";

export function ChromePreviewHost({
  locale,
  origins,
  data,
  themeOverride,
  customColorOverride,
}: {
  locale: string;
  origins: string[];
  data: LoadedLayoutData;
  themeOverride?: string;
  customColorOverride?: string;
}) {
  const resolvedTheme = resolveThemePreset(themeOverride ?? data.siteSettings?.theme_preset);
  const customStyle =
    resolvedTheme === "custom"
      ? (buildCustomThemeVariables(customColorOverride ?? data.siteSettings?.custom_theme_color) as
          CSSProperties | undefined)
      : undefined;
  const [message, setMessage] = useState<PreviewRenderMessage | null>(null);
  const parentOrigin = useRef<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  function post(payload: Record<string, unknown>) {
    const targets = parentOrigin.current ? [parentOrigin.current] : origins;
    for (const origin of targets)
      window.parent.postMessage({ source: PREVIEW_SOURCE, ...payload }, origin);
  }
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.source !== window.parent || !origins.includes(event.origin)) return;
      if (isPreviewHello(event, window.parent, origins)) {
        window.parent.postMessage({ source: PREVIEW_SOURCE, type: "ready" }, event.origin);
        return;
      }
      const { message: parsed, reason } = checkPreviewMessage(event, window.parent, origins);
      if (!parsed) {
        if (!reason) return; // not a builder render request
        window.parent.postMessage(
          { source: PREVIEW_SOURCE, type: "rejected", reason },
          event.origin,
        );
        return;
      }
      parentOrigin.current = event.origin;
      setMessage(parsed);
    }
    window.addEventListener("message", receive);
    for (const origin of origins)
      window.parent.postMessage({ source: PREVIEW_SOURCE, type: "ready" }, origin);
    return () => window.removeEventListener("message", receive);
  }, [origins]);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    element
      .querySelectorAll("[data-chrome-selected]")
      .forEach((block) => block.removeAttribute("data-chrome-selected"));
    if (message?.mode === "edit" && message.selectedId && parentOrigin.current) {
      const selected: HTMLElement[] = [];
      element.querySelectorAll<HTMLElement>("[data-chrome-block]").forEach((block) => {
        if (block.dataset.chromeBlock === message.selectedId) {
          block.setAttribute("data-chrome-selected", "true");
          selected.push(block);
        }
      });
      window.parent.postMessage({
        source: PREVIEW_SOURCE,
        type: "content",
        blockId: message.selectedId,
        links: readBlockLinks(selected),
      }, parentOrigin.current);
    }
    const publish = () => {
      const nav = element.querySelector(`.${styles.mainnav}`);
      element.style.setProperty(
        "--cet-nav-h",
        `${Math.round(nav?.getBoundingClientRect().height ?? 0)}px`,
      );
      if (parentOrigin.current)
        window.parent.postMessage(
          {
            source: PREVIEW_SOURCE,
            type: "height",
            height: measurePreviewHeight(element),
          },
          parentOrigin.current,
        );
    };
    const observer = new ResizeObserver(publish);
    observer.observe(element);
    element
      .querySelectorAll("nav,header,footer,details > ul")
      .forEach((node) => observer.observe(node));
    publish();
    return () => observer.disconnect();
  }, [message]);
  return (
    <div
      className={`${styles.site} ${css.preview}`}
      data-cet-theme={resolvedTheme}
      style={customStyle}
      ref={root}
      onSubmitCapture={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onAuxClickCapture={(event) => {
        if (event.target instanceof Element && event.target.closest("a")) event.preventDefault();
      }}
      onClickCapture={(event) => {
        const target = event.target instanceof Element ? event.target : null;
        if (target?.closest("a")) event.preventDefault();
        if (message?.mode === "edit") {
          event.preventDefault();
          event.stopPropagation();
          const block = target?.closest<HTMLElement>("[data-chrome-block]");
          if (block?.dataset.chromeBlock)
            post({ type: "select", blockId: block.dataset.chromeBlock });
        }
      }}
    >
      {!message ? (
        <p role="status">{locale === "en" ? "Waiting for layout…" : "Đang chờ bố cục…"}</p>
      ) : message.slot === "header" ? (
        <Suspense fallback={null}>
          <CetHeader
            menu={data.headerMenu}
            settings={data.siteSettings}
            locale={locale}
            layout={message.layout}
            preview
          />
        </Suspense>
      ) : (
        <CetFooter
          settings={data.siteSettings}
          departments={data.cetFaculties}
          navigation={data.footerNavigation}
          locale={locale}
          layout={message.layout}
          preview
        />
      )}
    </div>
  );
}
