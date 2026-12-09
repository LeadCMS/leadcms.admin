import type { LucideIcon } from "lucide-react";
import { iconKeywordMap } from "./icon-map";

/** The icon of the first keyword the title contains, or null when none matches. */
export function getSectionIcon(title: string): LucideIcon | null {
  const lowerTitle = title.toLowerCase();
  for (const { keywords, icon } of iconKeywordMap) {
    if (keywords.some((kw) => lowerTitle.includes(kw))) {
      return icon;
    }
  }
  return null;
}
