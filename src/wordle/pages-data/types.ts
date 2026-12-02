import type { RouteKey, WordleLang } from '../types';

export type WordleWidgetMode =
  | 'game-home'
  | 'game-today'
  | 'hints'
  | 'answer'
  | 'yesterday'
  | 'solver'
  | 'archive'
  | 'guide-play'
  | 'guide-strategy';

export interface WordlePageSection {
  heading: string;
  /** Semantic HTML prose, lists, or tables inside this section */
  html: string;
}

export interface WordleFaqItem {
  question: string;
  answer: string;
}

export interface WordleRelatedLink {
  label: string;
  href: string;
  note: string;
}

export interface WordlePageDefinition {
  lang: WordleLang;
  routeKey: RouteKey;
  type: 'website' | 'article';
  widgetMode: WordleWidgetMode;
  focusKeyword: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  breadcrumbCurrent: string;
  disclaimer: string;
  languageLabel: string;
  showDiagram?: boolean;
  diagramCaption?: string;
  sections: WordlePageSection[];
  faqs: WordleFaqItem[];
  relatedLinks: WordleRelatedLink[];
}
