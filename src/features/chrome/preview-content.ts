export function readBlockLinks(blocks: HTMLElement[]): { label: string; href: string }[] {
  const links: { label: string; href: string }[] = [];
  const seen = new Set<string>();
  for (const block of blocks) {
    const items = block.matches("a, summary") ? [block] : [...block.querySelectorAll("a, summary")];
    for (const item of items) {
      const label = (item.getAttribute("aria-label") || item.textContent || "").trim().slice(0, 255);
      const href = (item.getAttribute("href") || "").slice(0, 500);
      const key = JSON.stringify([label, href]);
      if (!label || seen.has(key)) continue;
      seen.add(key);
      links.push({ label, href });
      if (links.length === 30) return links;
    }
  }
  return links;
}
