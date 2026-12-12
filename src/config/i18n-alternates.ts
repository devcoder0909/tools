export interface AlternateEntry {
  lang: string;
  href: string;
}

export const toolAlternates: Record<string, AlternateEntry[]> = {};

export function getAlternatesForTool(slug: string): AlternateEntry[] | undefined {
  return toolAlternates[slug];
}
