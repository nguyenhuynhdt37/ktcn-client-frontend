"use client";

import { Children, Fragment, useState, useRef, useEffect, type FormEvent } from "react";
import { useRouter, usePathname } from "@/i18n/routing";
import { useSearchParams, useParams } from "next/navigation";
import { Home, Menu, X, ChevronDown, LogIn } from "lucide-react";
import type {
  PortalMenuTreeResponse,
  PortalMenuItemTreeNode,
} from "@/features/menu/types/menu.types";
import type { SiteSettings } from "@/features/setting/types/setting.types";
import { resolveMenuUrl } from "@/features/menu/utils/resolve-menu-url";
import { getLocalizedField } from "@/features/article/utils/map-article";
import { CetLink } from "./CetLink";
import { languageSwitchTarget } from "../utils/links";
import { adminLoginUrl } from "../utils/admin-login";
import styles from "../cet.module.css";
import { defaultLayouts, isCustomLayout } from "@/features/chrome/defaults";
import { validLayout, type ChromeLayout, type ChromeBlock } from "@/features/chrome/schema";
import { blockRegistry, ChromeSearch, type ChromeBlockContext } from "@/features/chrome/blocks";
import { renderChromeBlock } from "@/features/chrome/rendering";
import { rowStyle } from "@/features/chrome/styles";
import chromeStyles from "@/features/chrome/visibility.module.css";

function MenuEntry({ item, locale }: { item: PortalMenuItemTreeNode; locale: string }) {
  const children = item.children?.filter((child) => child.is_visible) ?? [];
  const href = resolveMenuUrl(item, locale);
  const title = getLocalizedField<string>(item, "title", locale);
  const details = useRef<HTMLDetailsElement>(null);
  if (!children.length)
    return href === "#" ? (
      <span className={styles.navLabel}>{title}</span>
    ) : (
      <CetLink
        className={styles.navLink}
        href={href}
        locale={locale}
        target={item.open_in_new_tab ? "_blank" : undefined}
      >
        {title}
      </CetLink>
    );
  return (
    <details
      ref={details}
      className={styles.dropdown}
      onKeyDown={(event) => {
        if (event.key === "Escape" && details.current?.open) {
          event.stopPropagation();
          details.current.open = false;
          details.current.querySelector("summary")?.focus();
        }
      }}
    >
      <summary
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && details.current) {
            event.preventDefault();
            if (!details.current.open) {
              details.current.open = true;
            }
            requestAnimationFrame(() => {
              const firstItem = details.current?.querySelector<HTMLElement>(
                ":scope > ul a, :scope > ul summary",
              );
              firstItem?.focus();
            });
          }
        }}
      >
        <span>{title}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </summary>
      <ul className={styles.submenu}>
        {href !== "#" && (
          <li>
            <CetLink href={href} locale={locale}>
              {locale === "en" ? "Overview" : "Tổng quan"}
            </CetLink>
          </li>
        )}
        {children.map((child) => (
          <li key={child.id}>
            <MenuEntry item={child} locale={locale} />
          </li>
        ))}
      </ul>
    </details>
  );
}

export function CetHeader({
  menu,
  settings,
  locale,
  layout,
  preview = false,
}: {
  layout?: ChromeLayout | null;
  preview?: boolean;
  menu: PortalMenuTreeResponse | null;
  settings: SiteSettings | null;
  locale: string;
}) {
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const [prevPathname, setPrevPathname] = useState(pathname);
  const searchParams = useSearchParams();
  const params = useParams();
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }
  const isEn = locale === "en";
  const config = validLayout(layout, "header") ?? defaultLayouts.header;
  const hasTopbar = config.rows.some((row) => row.kind === "topbar");
  const loginLink = (
    <a
      className={styles.adminLogin}
      href={adminLoginUrl(process.env.NEXT_PUBLIC_SITE_URL)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={isEn ? "Sign in to Admin (opens in a new tab)" : "Đăng nhập Admin (mở tab mới)"}
    >
      <LogIn size={14} aria-hidden="true" />
      <span>{isEn ? "Sign in" : "Đăng nhập"}</span>
    </a>
  );
  const custom = isCustomLayout(config);
  const searchBlock = config.rows
    .flatMap((row) => row.zones.flatMap((zone) => zone.blocks))
    .find((block) => block.type === "search");
  const navigationBlock = config.rows
    .flatMap((row) => row.zones.flatMap((zone) => zone.blocks))
    .find((block) => block.type === "navigation");
  const brandbar = config.rows.find((row) => row.kind === "brandbar");
  const customBrandbar = Boolean(
    brandbar?.zones[1].blocks.some((block) => block.type !== "search" || !navigationBlock),
  );
  const actionsSearch =
    customBrandbar &&
    brandbar?.zones.some((zone) => zone.blocks.some((block) => block.type === "search"));
  const items = menu?.items.filter((item) => item.is_visible) ?? [];
  // Each dropdown is a native <details>, which never closes by itself. Keep one branch open at a
  // time and close everything on an outside click, focus leaving nav, or navigation.
  useEffect(() => {
    const root = nav.current;
    if (!root) return;
    const closeAll = (keep?: Element) => {
      root.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((details) => {
        if (!keep || !details.contains(keep)) {
          details.open = false;
          details.querySelector<HTMLElement>(":scope > ul")?.removeAttribute("data-align");
        }
      });
    };
    const onToggle = (event: Event) => {
      const details = event.target as HTMLDetailsElement;
      const submenu = details.querySelector<HTMLElement>(":scope > ul");
      if (details.open) {
        closeAll(details);
        if (submenu && details.parentElement?.parentElement?.classList.contains(styles.menuList)) {
          submenu.removeAttribute("data-align");
          const rect = submenu.getBoundingClientRect();
          if (rect.right > window.innerWidth - 16) {
            submenu.setAttribute("data-align", "right");
          }
        }
      } else {
        submenu?.removeAttribute("data-align");
      }
    };
    const onClick = (event: MouseEvent) => {
      if ((event.target as HTMLElement).closest("a")) closeAll();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!root.contains(event.target as Node)) {
        closeAll();
        setOpen(false);
      }
    };
    const onFocusOut = (event: FocusEvent) => {
      const nextTarget = event.relatedTarget as Node | null;
      if (!nextTarget || !root.contains(nextTarget)) {
        closeAll();
      }
    };
    root.addEventListener("toggle", onToggle, true);
    root.addEventListener("click", onClick);
    root.addEventListener("focusout", onFocusOut);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      root.removeEventListener("toggle", onToggle, true);
      root.removeEventListener("click", onClick);
      root.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [navigationBlock?.id]);
  useEffect(() => {
    nav.current?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((details) => {
      details.open = false;
      details.querySelector<HTMLElement>(":scope > ul")?.removeAttribute("data-align");
    });
  }, [pathname]);
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview) return;
    const value = String(new FormData(event.currentTarget).get("search") ?? "").trim();
    router.push({ pathname: "/tin-tuc", query: value ? { q: value } : {} });
    setOpen(false);
  }
  function switchLanguage(next: "vi" | "en") {
    if (preview) return;
    if (next === locale) return;
    router.replace(
      languageSwitchTarget(
        pathname,
        Object.fromEntries(searchParams),
        Boolean(params.slug),
      ) as Parameters<typeof router.replace>[0],
      { locale: next },
    );
  }
  const ctx: ChromeBlockContext = {
    locale,
    slot: "header",
    settings,
    onSearch: search,
    onLanguage: switchLanguage,
    renderNavigation,
  };
  function renderNavigation(block: ChromeBlock) {
    return (
      <>
        {block.show_home && (
          <li className={styles.homeNav}>
            <CetLink
              className={styles.navLink}
              href="/"
              locale={locale}
              aria-label={isEn ? "Home" : "Trang chủ"}
            >
              <Home size={18} />
            </CetLink>
          </li>
        )}
        {items.map((item) => (
          <li key={item.id}>
            <MenuEntry item={item} locale={locale} />
          </li>
        ))}
        {!items.length && (
          <li>
            <CetLink className={styles.navLink} href="/tin-tuc" locale={locale}>
              {isEn ? "News" : "Tin tức"}
            </CetLink>
          </li>
        )}
        {block.show_contact_link && (
          <li>
            <a className={styles.navLink} href="#lien-he">
              {isEn ? "Contact" : "Liên hệ"}
            </a>
          </li>
        )}
      </>
    );
  }
  function renderNavbar(row: ChromeLayout["rows"][number]) {
    const blocks = row.zones[0].blocks;
    const navigation = blocks.find((block) => block.type === "navigation");
    const list = (
      <ul
        className={styles.menuList}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) setOpen(false);
        }}
      >
        {blocks.map((block) =>
          block.type === "navigation" ? (
            <Fragment key={block.id}>
              {Children.toArray(renderNavigation(block).props.children).map((item, index) => (
                <Fragment key={index}>
                  {renderChromeBlock(block, item, preview, false, true)}
                </Fragment>
              ))}
            </Fragment>
          ) : (
            <li key={block.id}>
              {renderChromeBlock(block, blockRegistry[block.type](block, ctx, row), preview)}
            </li>
          ),
        )}
      </ul>
    );
    return (
      <div className={styles.container}>
        {navigation &&
          renderChromeBlock(
            navigation,
            <div className={styles.mobileNav}>
              {navigation.show_home && (
                <CetLink href="/" locale={locale}>
                  <Home size={18} aria-hidden="true" />
                  {isEn ? "Home" : "Trang chủ"}
                </CetLink>
              )}
              <button
                ref={mobileToggleRef}
                type="button"
                aria-label={isEn ? "Toggle menu" : "Mở menu"}
                aria-expanded={open}
                aria-controls="cet-navigation"
                onClick={() => setOpen(!open)}
              >
                {open ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>,
            preview,
          )}
        {navigation ? (
          <div
            id="cet-navigation"
            className={`${styles.navigation} ${open ? styles.navigationOpen : ""}${navigation.hidden_mobile ? ` ${chromeStyles.navigationWithoutMobile}` : ""}${navigation.hidden_tablet ? ` ${chromeStyles.navigationWithoutTablet}` : ""}`}
          >
            {list}
            {searchBlock &&
              renderChromeBlock(
                searchBlock,
                <div
                  className={`${styles.mobileSearch}${actionsSearch ? ` ${chromeStyles.mobileActionsSearch}` : ""}`}
                >
                  {ChromeSearch({ block: searchBlock, ctx })}
                </div>,
                preview,
              )}
          </div>
        ) : (
          list
        )}
      </div>
    );
  }
  const renderRow = (row: ChromeLayout["rows"][number]) => {
    if (row.kind === "navbar")
      return (
        <nav
          key={row.id}
          ref={nav}
          className={`${styles.mainnav}${custom ? ` ${styles.customChrome}` : ""}`}
          style={rowStyle(row)}
          aria-label={isEn ? "Main navigation" : "Điều hướng chính"}
          onKeyDown={(event) => {
            if (event.key === "Escape" && open) {
              setOpen(false);
              mobileToggleRef.current?.focus();
            }
          }}
        >
          {renderNavbar(row)}
        </nav>
      );
    return (
      <div
        key={row.id}
        className={`${row.kind === "topbar" ? styles.topbar : styles.brandbar}${row.kind === "brandbar" && customBrandbar ? ` ${chromeStyles.brandLayout}` : ""}${row.color !== null ? ` ${chromeStyles.rowColor}` : ""}`}
        style={rowStyle(row)}
      >
        <div className={styles.container}>
          {row.zones.map((zone, index) => {
            const hiddenOnMobile = zone.blocks.every(
              (block) => block.hidden_mobile || (block.type === "search" && navigationBlock),
            );
            const blocks = zone.blocks.map((block) => {
              const content = renderChromeBlock(
                block,
                blockRegistry[block.type](block, ctx, row),
                preview,
                row.kind === "topbar" && block.type === "link",
              );
              return row.kind === "brandbar" && block.type === "search" && navigationBlock ? (
                <div
                  key={block.id}
                  className={`${styles.desktopSearch}${actionsSearch ? ` ${chromeStyles.actionsSearch}` : ""}${index === 1 && zone.blocks.length === 1 && !row.zones[0].blocks.length ? ` ${chromeStyles.brandEnd}` : ""}`}
                >
                  {content}
                </div>
              ) : (
                content
              );
            });
            if (row.kind === "topbar")
              return (
                <div key={zone.id} className={index === 0 ? styles.contacts : styles.topLinks}>
                  {blocks}
                  {index === row.zones.length - 1 && loginLink}
                </div>
              );
            if (!blocks.length) return null;
            if (blocks.length > 1)
              return (
                <div
                  key={zone.id}
                  className={`${chromeStyles.brandGroup}${index === 1 ? ` ${chromeStyles.brandEnd}` : ""}${hiddenOnMobile ? ` ${chromeStyles.hiddenMobile}` : ""}`}
                >
                  {blocks}
                </div>
              );
            if (index === 1 && !(zone.blocks[0].type === "search" && navigationBlock))
              return (
                <div
                  key={zone.id}
                  className={`${chromeStyles.brandEnd}${hiddenOnMobile ? ` ${chromeStyles.hiddenMobile}` : ""}`}
                >
                  {blocks}
                </div>
              );
            return <Fragment key={zone.id}>{blocks}</Fragment>;
          })}
          {!hasTopbar && row.kind === "brandbar" && loginLink}
        </div>
      </div>
    );
  };
  return (
    <>
      <header id="cet-top" className={custom ? styles.customChrome : undefined}>
        <a className={styles.skipLink} href="#cet-main">
          {isEn ? "Skip to content" : "Đến nội dung chính"}
        </a>
        {!hasTopbar && !brandbar && (
          <div className={styles.topbar}>
            <div className={`${styles.container} ${styles.loginOnly}`}>{loginLink}</div>
          </div>
        )}
        {config.rows.filter((row) => row.kind !== "navbar").map(renderRow)}
      </header>
      {config.rows.filter((row) => row.kind === "navbar").map(renderRow)}
    </>
  );
}
