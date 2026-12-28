interface Entity {
  id: string;
  slug?: string | null;
}

/** Bản tiếng Việt kèm slug của bản tiếng Anh. Thiếu bản tiếng Anh thì `enSlug` là undefined. */
export type LocalizedEntity<T extends Entity> = T & { slug: string; enSlug?: string };

/** Mỗi ngôn ngữ có slug riêng nên phải ghép hai danh sách theo id. */
export function pairLocales<T extends Entity>(vi: T[], en: T[]): LocalizedEntity<T>[] {
  const enSlugs = new Map(en.map((item) => [item.id, item.slug || undefined]));
  return vi.flatMap((item) =>
    item.slug ? [{ ...item, slug: item.slug, enSlug: enSlugs.get(item.id) }] : [],
  );
}

type FetchJson = (path: string) => Promise<unknown>;

interface Page<T> {
  items?: T[];
  total_pages?: number;
  totalPages?: number;
}

/** API giới hạn 100 mục mỗi trang nên phải đọc hết các trang. */
export async function fetchAllPages<T>(fetchJson: FetchJson, path: string): Promise<T[]> {
  const load = async (page: number) => ((await fetchJson(`${path}&page=${page}`)) ?? {}) as Page<T>;
  const first = await load(1);
  const totalPages = first.total_pages ?? first.totalPages ?? 1;
  const rest = await Promise.all(
    Array.from({ length: Math.max(totalPages - 1, 0) }, (_, index) => load(index + 2)),
  );
  return [first, ...rest].flatMap((page) => page.items ?? []);
}
