export interface LocalizedPageConfig {
  lang: string;
  langName: string;
  slug: string;
  baseToolSlug: string;
  title: string;
  description: string;
  focusKeyword: string;
  h1: string;
  subtitle: string;
  uiStrings?: Record<string, string>;
  articleHtml: string;
  faq: { q: string; a: string }[];
}

// Thin translated calculator/converter clones retired with HTTP 410 Gone.
// Multilingual SEO now focuses exclusively on the native 7-language /wordle/ suite.
export const localizedPages: LocalizedPageConfig[] = [];
