import {
  cloneElement,
  Fragment,
  isValidElement,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import type { ChromeBlock } from "./schema";
import visibility from "./visibility.module.css";
import { blockStyle } from "./styles";

export function renderChromeBlock(
  block: ChromeBlock,
  content: ReactNode,
  preview = false,
  topbarLink = false,
  navigationItem = false,
): ReactNode {
  const classes = [
    block.color !== null && !navigationItem && visibility.customColor,
    block.font_size !== null && visibility.customFont,
    block.font_family && visibility.customFamily,
    block.hidden_desktop && visibility.hiddenDesktop,
    block.hidden_tablet && visibility.hiddenTablet,
    block.hidden_mobile && !topbarLink && visibility.hiddenMobile,
  ]
    .filter(Boolean)
    .join(" ");
  const style = blockStyle(block);
  if (!preview && !classes && !style) return <Fragment key={block.id}>{content}</Fragment>;
  const props = {
    ...(classes ? { className: classes } : {}),
    ...(style ? { style } : {}),
    ...(preview ? { "data-chrome-block": block.id } : {}),
  };
  if (isValidElement(content) && content.type !== Fragment) {
    const element = content as ReactElement<{ className?: string; style?: CSSProperties }>;
    return cloneElement(element, {
      key: block.id,
      ...props,
      ...(classes || element.props.className
        ? { className: [element.props.className, classes].filter(Boolean).join(" ") }
        : {}),
      ...(style ? { style: { ...element.props.style, ...style } } : {}),
    });
  }
  return (
    <div
      key={block.id}
      {...props}
      className={[classes, visibility.fragmentGroup].filter(Boolean).join(" ")}
    >
      {content}
    </div>
  );
}
