import { articleService } from "@/features/article/services/articleService";
import type { PortalArticleListResponse } from "@/features/article/types/article.types";
import { getPublishedChrome } from "@/features/chrome/service";
import type { PublishedChrome } from "@/features/chrome/schema";
import { departmentService } from "@/features/department/services/departmentService";
import type { PortalDepartment } from "@/features/department/types/department.types";
import { menuService } from "@/features/menu/services/menuService";
import type {
  PortalMenuItemTreeNode,
  PortalMenuTreeResponse,
} from "@/features/menu/types/menu.types";
import { resolveMenuUrl } from "@/features/menu/utils/resolve-menu-url";
import { syncDepartmentMenuColumns } from "@/features/menu/utils/sync-department-menu";
import type { FooterNavigationColumn } from "@/features/setting/components/FooterContent";
import { settingService } from "@/features/setting/services/settingService";
import type { SiteSettings } from "@/features/setting/types/setting.types";

function toSlug(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function resolveMenuTreeSlugs(
  items: PortalMenuItemTreeNode[],
  articles: PortalArticleListResponse[],
) {
  for (const item of items) {
    if (item.target_type === "ARTICLE" || item.target_type === "PAGE") {
      if (!item.target_info?.slug) {
        const matchedArticle = articles.find((a) => a.id === item.target_id);
        if (matchedArticle) {
          item.target_info = {
            title: item.title || matchedArticle.title,
            slug: matchedArticle.slug,
          };
          item.has_link = true;
        } else if (item.title) {
          item.target_info = {
            title: item.title,
            slug: toSlug(item.title),
          };
          item.has_link = true;
        }
      }
    }
    if (item.children && item.children.length > 0) {
      resolveMenuTreeSlugs(item.children, articles);
    }
  }
}

export function buildFooterNavigationColumns(
  footerMenu: PortalMenuTreeResponse | null,
  locale: string,
): FooterNavigationColumn[] {
  return (footerMenu?.items || []).map((column) => ({
    title: column.title,
    links: (column.children || []).map((child) => ({
      label_vi: child.title,
      label_en: child.title,
      href: resolveMenuUrl(child, locale),
      open_in_new_tab: child.open_in_new_tab,
    })),
  }));
}

export interface LoadedLayoutData {
  publishedChrome: PublishedChrome;
  headerMenu: PortalMenuTreeResponse | null;
  siteSettings: SiteSettings | null;
  footerNavigation: FooterNavigationColumn[];
  cetFaculties: PortalDepartment[];
}

export async function loadLayoutData(locale: string): Promise<LoadedLayoutData> {
  const [headerMenu, footerMenu, articles, cetFaculties, siteSettings, publishedChrome] =
    await Promise.all([
      menuService.getMenuTree("header").catch(() => null),
      menuService.getMenuTree("footer").catch(() => null),
      articleService.getLatestArticles({ page: 1, pageSize: 100 }).catch(() => null),
      departmentService.getDepartments({ unit_type: "faculty", lang: locale }).catch(() => null),
      settingService.getSiteSettings().catch(() => null),
      getPublishedChrome(),
    ]);
  if (headerMenu?.items) resolveMenuTreeSlugs(headerMenu.items, articles?.items ?? []);
  const syncedFooter =
    footerMenu?.items && cetFaculties?.length
      ? { ...footerMenu, items: syncDepartmentMenuColumns(footerMenu.items, cetFaculties) }
      : footerMenu;
  if (syncedFooter?.items) resolveMenuTreeSlugs(syncedFooter.items, articles?.items ?? []);
  return {
    headerMenu,
    siteSettings,
    cetFaculties: cetFaculties ?? [],
    publishedChrome,
    footerNavigation: buildFooterNavigationColumns(syncedFooter, locale),
  };
}
