import { MetadataRoute } from "next";
import { getPathname } from "@/i18n/routing";
import { BASE_URL } from "@/shared/lib/seo";
import { fetchAllPages, pairLocales } from "@/shared/lib/sitemap-data";

export const dynamic = "force-dynamic";

type Href = Parameters<typeof getPathname>[0]["href"];
type DetailPathname =
  | "/tin-tuc/[slug]"
  | "/khoa/[slug]"
  | "/bo-mon/[slug]"
  | "/nhan-su/[slug]"
  | "/dao-tao/dai-hoc/[slug]"
  | "/dao-tao/sau-dai-hoc/[slug]";

interface Entity {
  id: string;
  slug: string;
}

interface Article extends Entity {
  updated_at?: string;
  published_at?: string;
}

interface CategoryNode extends Entity {
  children?: CategoryNode[];
}

interface Department extends Entity {
  unit_type?: string;
}

const API_BASE_URL =
  process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function fetchPortal(path: string): Promise<unknown> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/portal/${path}`, {
      next: { revalidate: 3600 },
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

async function fetchList<T>(path: string): Promise<T[]> {
  return ((await fetchPortal(path)) ?? []) as T[];
}

function flattenCategories(nodes: CategoryNode[]): CategoryNode[] {
  return nodes.flatMap((node) => [node, ...flattenCategories(node.children ?? [])]);
}

async function inBothLocales<T extends Entity>(load: (lang: "vi" | "en") => Promise<T[]>) {
  return pairLocales(...(await Promise.all([load("vi"), load("en")])));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Các trang tĩnh mặc định
  const staticPaths = [
    "/",
    "/tin-tuc",
    "/gioi-thieu",
    "/gioi-thieu/can-bo",
    "/gioi-thieu/cac-khoa-dao-tao",
    "/dao-tao",
    "/dao-tao/dai-hoc",
    "/dao-tao/sau-dai-hoc",
  ] as const;

  const sitemapEntries: MetadataRoute.Sitemap = [];

  /** Thêm trang ở mỗi ngôn ngữ có bản dịch, kèm liên kết qua lại giữa các bản. */
  function add(
    hrefs: { vi: Href; en?: Href },
    options: Omit<MetadataRoute.Sitemap[number], "url" | "alternates" | "lastModified">,
    lastModified = new Date(),
    query = { vi: "", en: "" },
  ) {
    const languages: { vi: string; en?: string } = {
      vi: `${BASE_URL}${getPathname({ locale: "vi", href: hrefs.vi })}${query.vi}`,
    };
    if (hrefs.en) {
      languages.en = `${BASE_URL}${getPathname({ locale: "en", href: hrefs.en })}${query.en}`;
    }
    for (const url of Object.values(languages)) {
      sitemapEntries.push({ url, lastModified, ...options, alternates: { languages } });
    }
  }

  // 1. Các trang tĩnh
  for (const path of staticPaths) {
    add(
      { vi: path, en: path },
      path === "/"
        ? { changeFrequency: "daily", priority: 1.0 }
        : { changeFrequency: "weekly", priority: 0.8 },
    );
  }

  // 2. Các trang lấy từ Backend API; nguồn nào lỗi thì chỉ thiếu phần đó
  const [articles, categories, tags, departments, staffs, undergraduate, postgraduate] =
    await Promise.all([
      inBothLocales((lang) =>
        fetchAllPages<Article>(fetchPortal, `articles?lang=${lang}&page_size=100`),
      ),
      inBothLocales(async (lang) =>
        flattenCategories(await fetchList<CategoryNode>(`categories/tree?lang=${lang}`)),
      ),
      inBothLocales((lang) => fetchAllPages<Entity>(fetchPortal, `tags?lang=${lang}&limit=100`)),
      inBothLocales((lang) => fetchList<Department>(`departments?lang=${lang}`)),
      inBothLocales((lang) => fetchList<Entity>(`staffs?lang=${lang}`)),
      inBothLocales((lang) => fetchList<Entity>(`programs?lang=${lang}&degree_level=bachelor`)),
      inBothLocales((lang) => fetchList<Entity>(`programs?lang=${lang}&degree_level=master`)),
    ]);

  const detail = (
    pathname: DetailPathname,
    { slug, enSlug }: { slug: string; enSlug?: string },
  ) => ({
    vi: { pathname, params: { slug } },
    en: enSlug ? { pathname, params: { slug: enSlug } } : undefined,
  });

  for (const article of articles) {
    add(
      detail("/tin-tuc/[slug]", article),
      { changeFrequency: "weekly", priority: 0.7 },
      new Date(article.updated_at || article.published_at || Date.now()),
    );
  }

  for (const [key, items, priority] of [
    ["category_slug", categories, 0.6],
    ["tag_slug", tags, 0.5],
  ] as const) {
    for (const { slug, enSlug } of items) {
      add(
        { vi: "/tin-tuc", en: enSlug ? "/tin-tuc" : undefined },
        { changeFrequency: "weekly", priority },
        undefined,
        { vi: `?${key}=${slug}`, en: `?${key}=${enSlug}` },
      );
    }
  }

  for (const department of departments) {
    add(
      detail(department.unit_type === "faculty" ? "/khoa/[slug]" : "/bo-mon/[slug]", department),
      { changeFrequency: "monthly", priority: 0.5 },
    );
  }

  for (const staff of staffs) {
    add(detail("/nhan-su/[slug]", staff), { changeFrequency: "monthly", priority: 0.5 });
  }

  for (const programme of undergraduate) {
    add(detail("/dao-tao/dai-hoc/[slug]", programme), {
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  for (const programme of postgraduate) {
    add(detail("/dao-tao/sau-dai-hoc/[slug]", programme), {
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  return sitemapEntries;
}
