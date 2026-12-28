import { CalendarDays, FileText } from "lucide-react";
import { formatDate, getLocalizedField } from "@/features/article/utils/map-article";
import type { PortalArticleListResponse } from "@/features/article/types/article.types";
import { sentenceCaseTitle } from "../utils/inner";
import { CetLink } from "./CetLink";
import { CetSideCard } from "./CetSideCard";
import styles from "../cet-inner.module.css";

export function CetArticleLinks({ title, articles, locale }: {
  title: string;
  articles: PortalArticleListResponse[];
  locale: string;
}) {
  if (!articles.length) return null;

  return (
    <CetSideCard title={title}>
      <ul className={styles.sideList}>
        {articles.map((item) => (
          <li key={item.id}>
            <CetLink
              className={styles.sideItem}
              href={`/tin-tuc/${item.slug}`}
              locale={locale}
            >
              <FileText size={15} aria-hidden="true" className={styles.sideItemIcon} />
              <span className={styles.sideItemBody}>
                <span>
                  {sentenceCaseTitle(getLocalizedField<string>(item, "title", locale), locale)}
                </span>
                {item.published_at && (
                  <time className={styles.sideDate} dateTime={item.published_at}>
                    <CalendarDays size={12} aria-hidden="true" />
                    {formatDate(item.published_at, locale)}
                  </time>
                )}
              </span>
            </CetLink>
          </li>
        ))}
      </ul>
    </CetSideCard>
  );
}
