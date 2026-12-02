import { siteConfig } from '../config/site';
import type { AlternateLink } from '../utils/seo';
import type { RouteKey, WordleLang } from './types';

export interface WordleLanguageMeta {
  code: WordleLang;
  nativeName: string;
  englishName: string;
  shortCode: string;
  hasAzertyOption?: boolean;
  navLabels: {
    game: string;
    today?: string;
    hint?: string;
    answer?: string;
    solver?: string;
    archive?: string;
    howToPlay?: string;
    strategies?: string;
    yesterday?: string;
  };
}

export const WORDLE_LANGUAGES: Record<WordleLang, WordleLanguageMeta> = {
  en: {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    shortCode: 'EN',
    navLabels: {
      game: 'Play Wordle',
      today: "Today's Wordle",
      hint: 'Hints',
      answer: 'Answer',
      solver: 'Solver',
      archive: 'Archive',
      howToPlay: 'How to Play',
      strategies: 'Strategies',
      yesterday: 'Yesterday',
    },
  },
  fr: {
    code: 'fr',
    nativeName: 'Français',
    englishName: 'French',
    shortCode: 'FR',
    hasAzertyOption: true,
    navLabels: {
      game: 'Jouer',
      today: "Mot du jour",
      hint: 'Indices',
      answer: 'Réponse',
      solver: 'Solveur',
      archive: 'Archives',
      howToPlay: 'Règles',
    },
  },
  es: {
    code: 'es',
    nativeName: 'Español',
    englishName: 'Spanish',
    shortCode: 'ES',
    navLabels: {
      game: 'Jugar',
      today: 'Palabra de hoy',
      hint: 'Pistas',
      answer: 'Respuesta',
      solver: 'Solucionador',
      archive: 'Archivo',
      howToPlay: 'Cómo jugar',
    },
  },
  de: {
    code: 'de',
    nativeName: 'Deutsch',
    englishName: 'German',
    shortCode: 'DE',
    navLabels: { game: 'Spielen' },
  },
  pt: {
    code: 'pt',
    nativeName: 'Português',
    englishName: 'Portuguese',
    shortCode: 'PT',
    navLabels: { game: 'Jogar' },
  },
  it: {
    code: 'it',
    nativeName: 'Italiano',
    englishName: 'Italian',
    shortCode: 'IT',
    navLabels: { game: 'Gioca' },
  },
  nl: {
    code: 'nl',
    nativeName: 'Nederlands',
    englishName: 'Dutch',
    shortCode: 'NL',
    navLabels: { game: 'Spelen' },
  },
};

/**
 * Exact canonical path mapping for every Wordle page across supported languages.
 * Guarantees 100% reciprocal hreflang clusters with zero orphan or broken targets.
 */
export const WORDLE_ROUTE_MAP: Record<RouteKey, Partial<Record<WordleLang, string>>> = {
  home: {
    en: '/wordle/',
    fr: '/wordle/fr/',
    es: '/wordle/es/',
    de: '/wordle/de/',
    pt: '/wordle/pt/',
    it: '/wordle/it/',
    nl: '/wordle/nl/',
  },
  today: {
    en: '/wordle/today/',
    fr: '/wordle/fr/aujourdhui/',
    es: '/wordle/es/hoy/',
  },
  hint: {
    en: '/wordle/hint/',
    fr: '/wordle/fr/indice/',
    es: '/wordle/es/pista/',
  },
  answer: {
    en: '/wordle/answer/',
    fr: '/wordle/fr/reponse/',
    es: '/wordle/es/respuesta/',
  },
  solver: {
    en: '/wordle/solver/',
    fr: '/wordle/fr/solveur/',
    es: '/wordle/es/solucionador/',
  },
  archive: {
    en: '/wordle/archive/',
    fr: '/wordle/fr/archives/',
    es: '/wordle/es/archivo/',
  },
  howToPlay: {
    en: '/wordle/how-to-play/',
    fr: '/wordle/fr/comment-jouer/',
    es: '/wordle/es/como-jugar/',
  },
  strategies: {
    en: '/wordle/strategies/',
  },
  yesterday: {
    en: '/wordle/yesterday/',
  },
};

export function getWordlePath(routeKey: RouteKey, lang: WordleLang): string {
  return WORDLE_ROUTE_MAP[routeKey]?.[lang] || WORDLE_ROUTE_MAP.home[lang] || '/wordle/';
}

export function getReciprocalAlternates(routeKey: RouteKey): AlternateLink[] {
  const cluster = WORDLE_ROUTE_MAP[routeKey];
  if (!cluster) return [];

  const links: AlternateLink[] = [];
  for (const [lang, relPath] of Object.entries(cluster)) {
    if (!relPath) continue;
    links.push({ lang, href: `${siteConfig.url}${relPath}` });
  }

  const defaultPath = cluster.en || Object.values(cluster)[0];
  if (defaultPath) {
    links.push({ lang: 'x-default', href: `${siteConfig.url}${defaultPath}` });
  }
  return links;
}

export function getAllWordlePaths(): { path: string; lang: WordleLang; routeKey: RouteKey }[] {
  const out: { path: string; lang: WordleLang; routeKey: RouteKey }[] = [];
  for (const [routeKey, cluster] of Object.entries(WORDLE_ROUTE_MAP)) {
    for (const [lang, path] of Object.entries(cluster)) {
      if (path) {
        out.push({ path, lang: lang as WordleLang, routeKey: routeKey as RouteKey });
      }
    }
  }
  return out;
}

export function getLanguageNavItems(lang: WordleLang): { label: string; href: string; key: RouteKey }[] {
  const labels = WORDLE_LANGUAGES[lang].navLabels;
  const items: { label: string; href: string; key: RouteKey }[] = [];

  items.push({ key: 'home', label: labels.game, href: getWordlePath('home', lang) });
  if (labels.today && WORDLE_ROUTE_MAP.today[lang]) {
    items.push({ key: 'today', label: labels.today, href: WORDLE_ROUTE_MAP.today[lang]! });
  }
  if (labels.hint && WORDLE_ROUTE_MAP.hint[lang]) {
    items.push({ key: 'hint', label: labels.hint, href: WORDLE_ROUTE_MAP.hint[lang]! });
  }
  if (labels.answer && WORDLE_ROUTE_MAP.answer[lang]) {
    items.push({ key: 'answer', label: labels.answer, href: WORDLE_ROUTE_MAP.answer[lang]! });
  }
  if (labels.solver && WORDLE_ROUTE_MAP.solver[lang]) {
    items.push({ key: 'solver', label: labels.solver, href: WORDLE_ROUTE_MAP.solver[lang]! });
  }
  if (labels.archive && WORDLE_ROUTE_MAP.archive[lang]) {
    items.push({ key: 'archive', label: labels.archive, href: WORDLE_ROUTE_MAP.archive[lang]! });
  }
  if (labels.howToPlay && WORDLE_ROUTE_MAP.howToPlay[lang]) {
    items.push({ key: 'howToPlay', label: labels.howToPlay, href: WORDLE_ROUTE_MAP.howToPlay[lang]! });
  }
  if (labels.strategies && WORDLE_ROUTE_MAP.strategies[lang]) {
    items.push({ key: 'strategies', label: labels.strategies, href: WORDLE_ROUTE_MAP.strategies[lang]! });
  }
  if (labels.yesterday && WORDLE_ROUTE_MAP.yesterday[lang]) {
    items.push({ key: 'yesterday', label: labels.yesterday, href: WORDLE_ROUTE_MAP.yesterday[lang]! });
  }
  return items;
}
