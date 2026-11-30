export function measurePreviewHeight(
  element: Pick<HTMLElement, "scrollHeight" | "getBoundingClientRect">,
): number {
  return Math.ceil(Math.max(element.getBoundingClientRect().height, element.scrollHeight));
}
