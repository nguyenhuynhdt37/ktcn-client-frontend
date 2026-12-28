import { articleService } from "@/features/article/services/articleService";
import type { PortalArticleListResponse } from "@/features/article/types/article.types";

import { CET_HIDDEN_CATEGORY_SLUGS } from "../utils/inner";
export async function getCetRelatedArticles(
  categorySlug: string,
  excludeId: string,
): Promise<PortalArticleListResponse[]> {
  if (!categorySlug) return [];
  const data = await articleService.getArticlesByCategory(categorySlug, 1, 5);
  return (data?.items ?? [])
    .filter((item) => item.id !== excludeId)
    .slice(0, 4);
}

export async function getCetPopularArticles(excludeId?: string): Promise<PortalArticleListResponse[]> {
  const data = await articleService.getLatestArticles({
    page: 1,
    pageSize: excludeId ? 6 : 5,
    excludeCategorySlugs: CET_HIDDEN_CATEGORY_SLUGS,
    sortBy: "view_count",
    sortDir: "desc",
  });
  return (data?.items ?? []).filter((item) => item.id !== excludeId).slice(0, 5);
}
