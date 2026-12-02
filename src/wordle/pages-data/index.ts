import { siteConfig } from '../../config/site';
import { buildFaqSchema, buildWebApplicationSchema } from '../../utils/seo';
import { WORDLE_LANGUAGES, WORDLE_ROUTE_MAP, getWordlePath } from '../routes';
import {
  WORDLE_EPOCH_DATE,
  addUtcDays,
  encodeStaticDailyChallenge,
  getPublishedArchive,
  getPuzzleForDate,
  getTodayUtcDateString,
  toPublicPuzzle,
} from '../server-schedule';
import type { DailyPuzzleRecord, PublicDailyPuzzle, RouteKey, WordleLang } from '../types';
import { EN_WORDLE_PAGES } from './en';
import { ES_WORDLE_PAGES } from './es';
import { FR_WORDLE_PAGES } from './fr';
import { INTL_WORDLE_PAGES } from './intl';
import type { WordlePageDefinition } from './types';

export * from './types';

const PAGE_REGISTRY: Record<WordleLang, Partial<Record<RouteKey, WordlePageDefinition>>> = {
  en: EN_WORDLE_PAGES,
  fr: FR_WORDLE_PAGES,
  es: ES_WORDLE_PAGES,
  de: INTL_WORDLE_PAGES.de || {},
  pt: INTL_WORDLE_PAGES.pt || {},
  it: INTL_WORDLE_PAGES.it || {},
  nl: INTL_WORDLE_PAGES.nl || {},
};

const HOME_CRUMB_LABEL: Record<WordleLang, string> = {
  en: 'Home',
  fr: 'Accueil',
  es: 'Inicio',
  de: 'Startseite',
  pt: 'Início',
  it: 'Home',
  nl: 'Home',
};

const FAQ_HEADINGS: Record<WordleLang, string> = {
  en: 'Frequently Asked Questions',
  fr: 'Questions Fréquentes',
  es: 'Preguntas Frecuentes',
  de: 'Häufig gestellte Fragen',
  pt: 'Perguntas Frequentes',
  it: 'Domande Frequenti',
  nl: 'Veelgestelde vragen',
};

const RELATED_HEADINGS: Record<WordleLang, string> = {
  en: 'Related Wordle Tools & Guides',
  fr: 'Outils et Guides Wordle Associés',
  es: 'Herramientas y Guías Relacionadas',
  de: 'Verwandte Wordle-Tools & Anleitungen',
  pt: 'Ferramentas e Guias Relacionados',
  it: 'Strumenti e Guide Correlate',
  nl: 'Gerelateerde Wordle-hulpmiddelen',
};

export interface WordlePageListing {
  lang: WordleLang;
  routeKey: RouteKey;
  path: string;
  focusKeyword: string;
  def: WordlePageDefinition;
}

export function getAllWordlePageListings(): WordlePageListing[] {
  const out: WordlePageListing[] = [];
  for (const [routeKey, langs] of Object.entries(WORDLE_ROUTE_MAP) as [
    RouteKey,
    Partial<Record<WordleLang, string>>,
  ][]) {
    for (const [lang, path] of Object.entries(langs) as [WordleLang, string][]) {
      const def = PAGE_REGISTRY[lang]?.[routeKey];
      if (def && path) {
        out.push({ lang, routeKey, path, focusKeyword: def.focusKeyword, def });
      }
    }
  }
  return out;
}

function applyTemplate(input: string, vars: Record<string, string>): string {
  return input.replace(/\{\{([A-Z0-9_]+)\}\}/g, (_m, key) => vars[key] ?? '');
}

export interface ResolvedWordlePageBundle {
  def: WordlePageDefinition;
  canonicalPath: string;
  canonicalUrl: string;
  todayUtc: string;
  yesterdayUtc: string;
  todayRecord: DailyPuzzleRecord;
  todayPublic: PublicDailyPuzzle;
  yesterdayRecord: DailyPuzzleRecord;
  dailyToken: string;
  archiveItems: DailyPuzzleRecord[];
  breadcrumbs: { name: string; href: string }[];
  faqHeading: string;
  relatedHeading: string;
  jsonLd: Record<string, any>[];
}

export function getWordlePageBundle(
  lang: WordleLang,
  routeKey: RouteKey,
  referenceTodayUtc: string = getTodayUtcDateString()
): ResolvedWordlePageBundle {
  const rawDef = PAGE_REGISTRY[lang]?.[routeKey] || EN_WORDLE_PAGES[routeKey] || EN_WORDLE_PAGES.home!;

  const todayRecord =
    getPuzzleForDate(lang, referenceTodayUtc, referenceTodayUtc) ||
    getPuzzleForDate(lang, WORDLE_EPOCH_DATE, WORDLE_EPOCH_DATE)!;

  const yesterdayDateCandidate = addUtcDays(referenceTodayUtc, -1);
  const yesterdayRecord =
    getPuzzleForDate(lang, yesterdayDateCandidate, referenceTodayUtc) || todayRecord;

  const vars: Record<string, string> = {
    TODAY_DATE: todayRecord.date,
    PUZZLE_NUM: String(todayRecord.puzzleNumber),
    TODAY_CATEGORY: todayRecord.category,
    TODAY_DIFFICULTY: `${todayRecord.difficulty.label} (${todayRecord.difficulty.score.toFixed(1)}/5.0)`,
    YESTERDAY_DATE: yesterdayRecord.date,
    YESTERDAY_NUM: String(yesterdayRecord.puzzleNumber),
    YESTERDAY_WORD: yesterdayRecord.displayWord || yesterdayRecord.word,
    YESTERDAY_DEF: yesterdayRecord.definition,
    YESTERDAY_EXAMPLE: yesterdayRecord.exampleSentence,
  };

  const resolvedDef: WordlePageDefinition = {
    ...rawDef,
    title: applyTemplate(rawDef.title, vars),
    description: applyTemplate(rawDef.description, vars),
    h1: applyTemplate(rawDef.h1, vars),
    intro: applyTemplate(rawDef.intro, vars),
    breadcrumbCurrent: applyTemplate(rawDef.breadcrumbCurrent, vars),
    sections: rawDef.sections.map((s) => ({
      heading: applyTemplate(s.heading, vars),
      html: applyTemplate(s.html, vars),
    })),
    faqs: rawDef.faqs.map((f) => ({
      question: applyTemplate(f.question, vars),
      answer: applyTemplate(f.answer, vars),
    })),
    relatedLinks: rawDef.relatedLinks.map((r) => ({
      ...r,
      label: applyTemplate(r.label, vars),
      note: applyTemplate(r.note, vars),
    })),
  };

  const canonicalPath = getWordlePath(routeKey, lang);
  const canonicalUrl = `${siteConfig.url}${canonicalPath}`;
  const langHomePath = getWordlePath('home', lang);

  const breadcrumbs: { name: string; href: string }[] = [
    { name: HOME_CRUMB_LABEL[lang], href: '/' },
  ];
  if (routeKey === 'home') {
    if (lang !== 'en') {
      breadcrumbs.push({ name: 'Wordle', href: '/wordle/' });
    }
    breadcrumbs.push({ name: resolvedDef.breadcrumbCurrent, href: canonicalPath });
  } else {
    breadcrumbs.push({
      name: lang === 'en' ? 'Wordle' : `Wordle ${WORDLE_LANGUAGES[lang].shortCode}`,
      href: langHomePath,
    });
    breadcrumbs.push({ name: resolvedDef.breadcrumbCurrent, href: canonicalPath });
  }

  const slugNoSlashes = canonicalPath.replace(/^\/+|\/+$/g, '');
  const jsonLd: Record<string, any>[] = [];

  if (resolvedDef.type === 'article') {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: resolvedDef.h1,
      description: resolvedDef.description,
      inLanguage: lang,
      mainEntityOfPage: canonicalUrl,
      datePublished: `${WORDLE_EPOCH_DATE}T00:00:00Z`,
      dateModified: `${todayRecord.date}T00:00:00Z`,
      author: {
        '@type': 'Organization',
        name: 'ZixTool Editorial Team',
        url: siteConfig.url,
      },
      publisher: {
        '@type': 'Organization',
        name: siteConfig.brand,
        url: siteConfig.url,
      },
    });
  } else {
    jsonLd.push({
      ...buildWebApplicationSchema({
        title: resolvedDef.h1,
        slug: slugNoSlashes,
        description: resolvedDef.description,
        category: 'GameApplication',
        keywords: [resolvedDef.focusKeyword, '5-letter word game', 'wordle'],
      }),
      inLanguage: lang,
    });
  }

  const faqSchema = buildFaqSchema(
    resolvedDef.faqs.map((item) => ({ q: item.question, a: item.answer }))
  );
  if (faqSchema) {
    jsonLd.push(faqSchema);
  }

  const archiveItems =
    resolvedDef.widgetMode === 'archive'
      ? getPublishedArchive(lang, referenceTodayUtc, 45, false)
      : [];

  return {
    def: resolvedDef,
    canonicalPath,
    canonicalUrl,
    todayUtc: todayRecord.date,
    yesterdayUtc: yesterdayRecord.date,
    todayRecord,
    todayPublic: toPublicPuzzle(todayRecord),
    yesterdayRecord,
    dailyToken: encodeStaticDailyChallenge(todayRecord.word, todayRecord.date),
    archiveItems,
    breadcrumbs,
    faqHeading: FAQ_HEADINGS[lang],
    relatedHeading: RELATED_HEADINGS[lang],
    jsonLd,
  };
}
