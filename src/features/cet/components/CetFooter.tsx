import { Fragment } from "react";
import type { SiteSettings } from "@/features/setting/types/setting.types";
import type { PortalDepartment } from "@/features/department/types/department.types";
import type { FooterNavigationColumn } from "@/features/setting/components/FooterContent";
import { defaultLayouts, isCustomLayout } from "@/features/chrome/defaults";
import { validLayout, type ChromeLayout } from "@/features/chrome/schema";
import { blockRegistry } from "@/features/chrome/blocks";
import { renderChromeBlock } from "@/features/chrome/rendering";
import { rowStyle, columnStyle } from "@/features/chrome/styles";
import chromeStyles from "@/features/chrome/visibility.module.css";
import styles from "../cet.module.css";

export function CetFooter({
  settings,
  departments,
  navigation = [],
  locale,
  layout,
  preview = false,
}: {
  layout?: ChromeLayout | null;
  preview?: boolean;
  settings: SiteSettings | null;
  departments: PortalDepartment[];
  navigation?: FooterNavigationColumn[];
  locale: string;
}) {
  const config = validLayout(layout, "footer");
  const custom = config && isCustomLayout(config);
  const ctx = {
    locale,
    slot: "footer" as const,
    settings,
    departments,
    navigation,
    preview,
  };
  return (
    <footer className={`${styles.footer}${custom ? ` ${styles.customChrome}` : ""}`} id="lien-he">
      {(config ?? defaultLayouts.footer).rows.map((row) => {
        const renderBlocks = (blocks: ChromeLayout["rows"][number]["zones"][number]["blocks"]) =>
          blocks.map((block) =>
            renderChromeBlock(block, blockRegistry[block.type](block, ctx, row), preview),
          );
        if (row.kind === "bottom")
          return (
            <div
              key={row.id}
              className={`${styles.footerBottom}${row.color !== null ? ` ${chromeStyles.rowColor}` : ""}`}
              style={rowStyle(row)}
            >
              {renderBlocks(row.zones[0].blocks)}
            </div>
          );
        const customColumns = columnStyle(row);
        const changedCount = row.zones.length !== 3;
        const bandStyle = rowStyle(row);
        const gridStyle = {
          ...customColumns,
          ...(row.padding_y !== null ? { paddingBlock: 0 } : {}),
        };
        const columns = (
          <div
            className={`${styles.container} ${styles.footerGrid}${customColumns || changedCount ? ` ${chromeStyles.columns}` : ""}${changedCount ? ` ${chromeStyles[`columns${row.zones.length}`]}` : ""}`}
            style={Object.keys(gridStyle).length ? gridStyle : undefined}
          >
            {row.zones.map((zone) => (
              <div key={zone.id}>{renderBlocks(zone.blocks)}</div>
            ))}
          </div>
        );
        return bandStyle ? (
          <div
            key={row.id}
            className={row.color !== null ? chromeStyles.rowColor : undefined}
            style={bandStyle}
          >
            {columns}
          </div>
        ) : (
          <Fragment key={row.id}>{columns}</Fragment>
        );
      })}
    </footer>
  );
}
