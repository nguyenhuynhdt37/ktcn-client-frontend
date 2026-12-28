/* eslint-disable @next/next/no-img-element -- Builder media uses administrator URLs and object keys. */
import { Fragment, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import { Phone, Mail, MapPin, Globe, Facebook, ChevronRight, Search, LogIn } from "lucide-react";
import type { SiteSettings, FooterLinkItem } from "@/features/setting/types/setting.types";
import type { PortalDepartment } from "@/features/department/types/department.types";
import type { FooterNavigationColumn } from "@/features/setting/components/FooterContent";
import { resolveSettingMediaUrl } from "@/features/setting/services/settingService";
import { VisitorStatistics } from "@/shared/components/layout/footer/visitor-statistics";
import { CetLink } from "@/features/cet/components/CetLink";
import styles from "@/features/cet/cet.module.css";
import type { ChromeBlock, ChromeRow, ChromeSlot } from "./schema";
import { isChromeUrl } from "./schema";
import css from "./visibility.module.css";
import { ChromeLanguageSwitcher } from "./LanguageSwitcher";
import { chromeFonts } from "./styles";
import { safePortalHref } from "@/features/cet/utils/links";
import { adminLoginUrl } from "@/features/cet/utils/admin-login";

export interface ChromeBlockContext {
  locale: string;
  slot: ChromeSlot;
  settings: SiteSettings | null;
  departments?: PortalDepartment[];
  navigation?: FooterNavigationColumn[];
  onSearch?: (event: FormEvent<HTMLFormElement>) => void;
  onLanguage?: (locale: "vi" | "en") => void;
  preview?: boolean;
  renderNavigation?: (block: ChromeBlock) => ReactNode;
}
function localized(vi: string | null | undefined, en: string | null | undefined, locale: string) {
  return (locale === "en" ? en : vi) || vi || en || "";
}
function collegeName(ctx: ChromeBlockContext) {
  return (
    (ctx.locale === "en" ? ctx.settings?.college_name_en : ctx.settings?.college_name_vi) ||
    (ctx.locale === "en" ? "College of Engineering and Technology" : "Trường Kỹ thuật và Công nghệ")
  );
}
export function adminLoginLink(locale: string, block?: ChromeBlock) {
  const isEn = locale === "en";
  const title = localized(block?.title_vi, block?.title_en, locale) || (isEn ? "Sign in" : "Đăng nhập");
  return (
    <a
      className={styles.adminLogin}
      href={adminLoginUrl(process.env.NEXT_PUBLIC_SITE_URL)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${title} (${isEn ? "opens in a new tab" : "mở tab mới"})`}
    >
      <LogIn size={14} aria-hidden="true" />
      <span>{title}</span>
    </a>
  );
}
export function ChromeSearch({ block, ctx }: { block: ChromeBlock; ctx: ChromeBlockContext }) {
  const isEn = ctx.locale === "en";
  return (
    <form
      className={styles.search}
      role="search"
      onSubmit={ctx.onSearch}
      {...(!ctx.onSearch ? { action: isEn ? "/en/search" : "/vi/tim-kiem" } : {})}
    >
      <input
        name={ctx.onSearch ? "search" : "q"}
        type="search"
        placeholder={
          localized(block.title_vi, block.title_en, ctx.locale) ||
          (isEn ? "Search news, announcements…" : "Tìm kiếm tin tức, thông báo…")
        }
        aria-label={isEn ? "Search news" : "Tìm kiếm tin tức"}
      />
      <button type="submit" aria-label={isEn ? "Search" : "Tìm kiếm"}>
        <Search size={19} />
      </button>
    </form>
  );
}
function Brand({ block, ctx }: { block: ChromeBlock; ctx: ChromeBlockContext }) {
  const { settings, locale } = ctx;
  const isEn = locale === "en";
  const name = (
    localized(block.title_vi, block.title_en, locale) ||
    (isEn ? settings?.college_name_en : settings?.college_name_vi) ||
    (isEn ? "COLLEGE OF ENGINEERING AND TECHNOLOGY" : "TRƯỜNG KỸ THUẬT VÀ CÔNG NGHỆ")
  ).replace(/\s*[-–,]\s*(Trường Đại học Vinh|Vinh University)$/i, "");
  const customLogo = resolveSettingMediaUrl(
    block.image_object_key || settings?.header_logo_url || settings?.header_logo_object_key,
  );
  const logoAlt =
    localized(block.image_alt_vi, block.image_alt_en, locale) ||
    (customLogo ? (isEn ? settings?.logo_alt_en : settings?.logo_alt_vi) : undefined) ||
    (isEn ? "College emblem" : "Biểu trưng Trường Kỹ thuật và Công nghệ");
  return (
    <CetLink
      className={styles.brand}
      data-holiday-brand="true"
      href={block.href || "/"}
      locale={locale}
      target={block.open_in_new_tab ? "_blank" : undefined}
    >
      <span className={styles.brandLogo} data-holiday-logo>
        {customLogo ? (
          <img
            src={customLogo}
            alt={logoAlt}
            width={84}
            height={84}
            {...(block.width !== null
              ? { style: { width: block.width, height: "auto", maxWidth: "100%" } }
              : {})}
          />
        ) : (
          <Image
            src="/images/cet-emblem.png"
            width={84}
            height={84}
            alt={logoAlt}
            priority
            {...(block.width !== null
              ? { style: { width: block.width, height: "auto", maxWidth: "100%" } }
              : {})}
          />
        )}
        <span data-holiday-decoration aria-hidden="true" />
        <span data-holiday-tree aria-hidden="true" />
      </span>
      {block.show_title && (
        <div>
          <div
            className={styles.university}
            style={{
              color: block.university_color ?? undefined,
              fontSize: block.university_font_size ?? undefined,
              fontFamily: block.university_font_family
                ? chromeFonts[block.university_font_family]
                : undefined,
            }}
          >
            {localized(block.text_vi, block.text_en, locale) ||
              (isEn ? "VINH UNIVERSITY" : "TRƯỜNG ĐẠI HỌC VINH")}
          </div>
          <div className={styles.college}>{name}</div>
        </div>
      )}
    </CetLink>
  );
}
function Contact({ block, ctx }: { block: ChromeBlock; ctx: ChromeBlockContext }) {
  const { settings, locale } = ctx;
  const isEn = locale === "en";
  const address = isEn ? settings?.address_en : settings?.address_vi;
  const inline = ctx.slot === "header";
  const items = block.contact_items.map((item) => {
    switch (item) {
      case "address":
        return address ? (
          <>
            <MapPin size={inline ? 13 : 17} aria-hidden="true" />
            <span>{address}</span>
          </>
        ) : null;
      case "phone":
        return settings?.phone ? (
          inline ? (
            <a href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`}>
              <Phone size={13} aria-hidden="true" />
              {settings.phone}
            </a>
          ) : (
            <>
              <Phone size={17} aria-hidden="true" />
              <a href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`}>{settings.phone}</a>
            </>
          )
        ) : null;
      case "email":
        return settings?.email ? (
          inline ? (
            <a className={styles.topEmail} href={`mailto:${settings.email}`}>
              <Mail size={13} aria-hidden="true" />
              {settings.email}
            </a>
          ) : (
            <>
              <Mail size={17} aria-hidden="true" />
              <a href={`mailto:${settings.email}`}>{settings.email}</a>
            </>
          )
        ) : null;
      case "website":
        return settings?.website ? (
          <>
            <Globe size={inline ? 13 : 17} aria-hidden="true" />
            <CetLink
              href={
                /^https?:\/\//.test(settings.website)
                  ? settings.website
                  : `https://${settings.website}`
              }
              locale={locale}
            >
              {settings.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
            </CetLink>
          </>
        ) : null;
      case "facebook":
        return settings?.facebook_url ? (
          <>
            <Facebook size={inline ? 13 : 17} aria-hidden="true" />
            <CetLink href={settings.facebook_url} locale={locale} target="_blank">
              {isEn ? "College Facebook" : "Facebook của Trường"}
            </CetLink>
          </>
        ) : null;
    }
  });
  if (inline)
    return (
      <>
        {items.map((item, index) => (
          <Fragment key={block.contact_items[index]}>
            {item && !["phone", "email"].includes(block.contact_items[index]) ? (
              <span className={css.contactItem}>{item}</span>
            ) : (
              item
            )}
          </Fragment>
        ))}
      </>
    );
  return (
    <>
      {block.show_title && (
        <h2>{localized(block.title_vi, block.title_en, locale) || collegeName(ctx)}</h2>
      )}
      <ul className={styles.contactList}>
        {items.map((item, index) =>
          item ? <li key={block.contact_items[index]}>{item}</li> : null,
        )}
      </ul>
    </>
  );
}
function usefulLinks(settings: SiteSettings | null) {
  const seen = new Set(["vinhuni.edu.vn"]);
  return [...(settings?.quick_links ?? []), ...(settings?.external_links ?? [])]
    .filter((link) => {
      const key = link.href
        .trim()
        .replace(/^https?:\/\/(?:www\.)?/i, "")
        .replace(/\/$/, "");
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 2);
}
function Links({ block, ctx }: { block: ChromeBlock; ctx: ChromeBlockContext }) {
  const { locale, settings } = ctx;
  const isEn = locale === "en";
  const faculties = ctx.departments ?? [];
  const useful = block.source === "useful_links";
  const faculty = block.source === "faculties";
  const links: FooterLinkItem[] = faculty
    ? faculties.map((item) => ({
        label_vi: item.name,
        label_en: item.name,
        href: `/khoa/${item.slug}`,
        open_in_new_tab: false,
      }))
    : useful
      ? usefulLinks(settings)
      : block.source === "footer_menu"
        ? (ctx.navigation?.[block.menu_index]?.links ?? [])
        : block.source === "quick_links"
          ? (settings?.quick_links ?? [])
          : block.source === "external_links"
            ? (settings?.external_links ?? [])
            : block.links;
  const title =
    localized(block.title_vi, block.title_en, locale) ||
    (faculty
      ? isEn
        ? "Organisation"
        : "Cơ cấu tổ chức"
      : useful
        ? isEn
          ? "Useful links"
          : "Liên kết"
        : block.source === "footer_menu"
          ? ctx.navigation?.[block.menu_index]?.title
          : "");
  return (
    <>
      {block.show_title && title && <h2>{title}</h2>}
      <ul className={styles.footerLinks}>
        {useful && (
          <li>
            <ChevronRight size={13} aria-hidden="true" />
            <a href="https://vinhuni.edu.vn/" target="_blank" rel="noopener noreferrer">
              {isEn ? "Vinh University" : "Trường Đại học Vinh"}
            </a>
          </li>
        )}
        {links.slice(0, block.item_limit).map((link, index) => (
          <li key={`${link.href}-${index}`}>
            <ChevronRight size={13} aria-hidden="true" />
            <CetLink
              href={link.href}
              locale={locale}
              target={link.open_in_new_tab ? "_blank" : undefined}
            >
              {localized(link.label_vi, link.label_en, locale)}
            </CetLink>
          </li>
        ))}
        {!links.length && faculty && (
          <li>
            <CetLink href="/gioi-thieu/cac-khoa-dao-tao" locale={locale}>
              {isEn ? "Faculties" : "Các khoa đào tạo"}
            </CetLink>
          </li>
        )}
        {!links.length && useful && (
          <li>
            <CetLink href="/tu-van-tuyen-sinh" locale={locale}>
              {isEn ? "Admissions consultation" : "Tư vấn tuyển sinh"}
            </CetLink>
          </li>
        )}
      </ul>
    </>
  );
}
type Renderer = (block: ChromeBlock, ctx: ChromeBlockContext, row: ChromeRow) => ReactNode;
export const blockRegistry: Record<ChromeBlock["type"], Renderer> = {
  brand: (block, ctx) => Brand({ block, ctx }),
  logo: (block, ctx) => imageBlock(block, ctx),
  image: (block, ctx) => imageBlock(block, ctx),
  navigation: (block, ctx) => ctx.renderNavigation?.(block),
  search: (block, ctx) => ChromeSearch({ block, ctx }),
  admin_login: (block, ctx) => adminLoginLink(ctx.locale, block),
  language_switcher: (_block, ctx) => (
    <ChromeLanguageSwitcher locale={ctx.locale} onLanguage={ctx.onLanguage} preview={ctx.preview} />
  ),
  contact: (block, ctx) => Contact({ block, ctx }),
  link: (block, ctx, row) => linkBlock(block, ctx, row),
  button: (block, ctx, row) => linkBlock(block, ctx, row),
  links: (block, ctx) => Links({ block, ctx }),
  text: (block, ctx) => (
    <div className={css.content}>
      {block.show_title && localized(block.title_vi, block.title_en, ctx.locale) && (
        <h2>{localized(block.title_vi, block.title_en, ctx.locale)}</h2>
      )}
      <p>{localized(block.text_vi, block.text_en, ctx.locale)}</p>
    </div>
  ),
  social: (block, ctx) => (
    <div className={`${css.content} ${css.social}`}>
      {(block.links.length
        ? block.links
        : ctx.settings?.facebook_url
          ? [
              {
                href: ctx.settings.facebook_url,
                label_vi: "Facebook",
                label_en: "Facebook",
                open_in_new_tab: true,
              },
            ]
          : []
      ).map((link, index) => (
        <CetLink
          key={index}
          href={link.href}
          locale={ctx.locale}
          target={link.open_in_new_tab ? "_blank" : undefined}
        >
          {localized(link.label_vi, link.label_en, ctx.locale)}
        </CetLink>
      ))}
    </div>
  ),
  copyright: (block, ctx) =>
    (
      localized(block.text_vi, block.text_en, ctx.locale) ||
      (ctx.locale === "en" ? ctx.settings?.copyright_en : ctx.settings?.copyright_vi) ||
      `© {year} ${collegeName(ctx)}.`
    ).replaceAll("{year}", String(new Date().getFullYear())),
  statistics: () => (
    <div>
      <VisitorStatistics />
    </div>
  ),
  divider: () => <hr />,
  spacer: () => <div aria-hidden="true">&nbsp;</div>,
};
function imageBlock(block: ChromeBlock, ctx: ChromeBlockContext) {
  const settingImage =
    ctx.slot === "header"
      ? ctx.settings?.header_logo_url || ctx.settings?.header_logo_object_key
      : ctx.settings?.footer_logo_url || ctx.settings?.footer_logo_object_key;
  const src =
    resolveSettingMediaUrl(
      block.image_object_key || (block.type === "logo" ? settingImage : null),
    ) || (block.type === "logo" ? "/images/cet-emblem.png" : null);
  if (!src || !isChromeUrl(src, true)) return null;
  const image = (
    <img
      src={src}
      alt={
        localized(block.image_alt_vi, block.image_alt_en, ctx.locale) ||
        localized(ctx.settings?.logo_alt_vi, ctx.settings?.logo_alt_en, ctx.locale)
      }
      width={block.width ?? 84}
      {...(block.width !== null
        ? { style: { width: block.width, maxWidth: "100%", height: "auto" } }
        : {})}
    />
  );
  return block.href ? (
    <CetLink
      href={block.href}
      locale={ctx.locale}
      target={block.open_in_new_tab ? "_blank" : undefined}
    >
      {image}
    </CetLink>
  ) : (
    image
  );
}
function linkBlock(block: ChromeBlock, ctx: ChromeBlockContext, row: ChromeRow) {
  const title =
    localized(block.title_vi, block.title_en, ctx.locale) ||
    localized(block.text_vi, block.text_en, ctx.locale);
  const contents = (
    <>
      {block.icon === "university" && (
        <Image
          className={styles.topLogo}
          src="/images/logo-192.png"
          width={22}
          height={22}
          alt=""
          aria-hidden="true"
        />
      )}
      {title}
    </>
  );
  const className =
    row.kind === "navbar"
      ? `${styles.navLink}${block.type === "button" ? ` ${css.button}` : ""}`
      : block.type === "button"
        ? css.button
        : row.kind === "topbar" && block.hidden_mobile
          ? styles.topEmail
          : undefined;
  // Topbar anchors historically use native links; retain their exact public attributes.
  return row.kind === "topbar" ? (
    <a
      className={className}
      href={safePortalHref(block.href)}
      target={block.open_in_new_tab ? "_blank" : undefined}
      rel={block.open_in_new_tab ? "noopener noreferrer" : undefined}
    >
      {contents}
    </a>
  ) : (
    <CetLink
      className={className}
      href={safePortalHref(block.href)}
      locale={ctx.locale}
      target={block.open_in_new_tab ? "_blank" : undefined}
    >
      {contents}
    </CetLink>
  );
}
