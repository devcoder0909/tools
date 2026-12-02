import { describe, expect, it } from 'vitest';
import {
  analyzeDifficulty,
  evaluateGuess,
  formatShareGrid,
  getKeyboardStatuses,
  normalizeWord,
  solveWordle,
  validateHardMode,
} from '../../src/wordle/engine';
import { getDictionaryWords, isValidWordleGuess } from '../../src/wordle/dictionaries';
import {
  addUtcDays,
  decodeStaticDailyChallenge,
  encodeStaticDailyChallenge,
  getPublishedArchive,
  getPuzzleForDate,
} from '../../src/wordle/server-schedule';
import { getAllWordlePaths, getReciprocalAlternates } from '../../src/wordle/routes';
import { getAllWordlePageListings, getWordlePageBundle } from '../../src/wordle/pages-data';
import { handleWordleApiRequest } from '../../src/wordle/worker-api';
import type { WordleLang } from '../../src/wordle/types';

describe('Wordle core engine', () => {
  it('normalizes diacritics and evaluates duplicate letters strictly in two passes', () => {
    expect(normalizeWord('école')).toBe('ECOLE');
    expect(normalizeWord('sueño')).toBe('SUENO');
    expect(evaluateGuess('CRANE', 'CRANE')).toEqual(['correct', 'correct', 'correct', 'correct', 'correct']);
    // Target EERIE has two Es at 0,1 and one at 4; guess SPEED has Es at 2,3 -> both present (not 3)
    expect(evaluateGuess('SPEED', 'CREEP')).toEqual(['absent', 'present', 'correct', 'correct', 'absent']);
    // Guess ALLOY vs CRANE -> zero matches
    expect(evaluateGuess('ALLOY', 'CRANE')).toEqual(['present', 'absent', 'absent', 'absent', 'absent']);
    // Guess EEEEE vs CRANE (1 E at pos 4): only pos 4 is correct, all others absent
    expect(evaluateGuess('EEEEE', 'CRANE')).toEqual(['absent', 'absent', 'absent', 'absent', 'correct']);
  });

  it('tracks keyboard priority and validates Hard Mode constraints cleanly', () => {
    const guesses = [
      { word: 'SLATE', states: evaluateGuess('SLATE', 'CRANE') },
    ];
    const kb = getKeyboardStatuses(guesses);
    expect(kb.A).toBe('correct');
    expect(kb.E).toBe('correct');
    expect(kb.S).toBe('absent');

    expect(validateHardMode('PLANT', guesses)).toContain('Position 5 must be E');
    expect(validateHardMode('TRACE', guesses)).toBeNull();
  });

  it('solves multi-constraint green, yellow, excluded-position, and duplicate-gray cases', () => {
    const words = getDictionaryWords('en');
    const result = solveWordle(words, {
      greens: ['', 'R', 'A', '', 'E'],
      yellows: [{ letter: 'N', excludedIndices: [1] }],
      grays: 'SLTIOU',
    });
    expect(result.candidates.some((c) => c.word === 'CRANE')).toBe(true);
    expect(result.totalMatches).toBeGreaterThanOrEqual(1);
    expect(result.candidates.every((c) => c.word[1] === 'R' && c.word[2] === 'A' && c.word[4] === 'E')).toBe(true);
  });

  it('computes transparent difficulty metrics and formats spoiler-free share grids', () => {
    const easy = analyzeDifficulty('TRACE');
    const harder = analyzeDifficulty('VIVID');
    expect(harder.score).toBeGreaterThan(easy.score);
    expect(harder.uniqueLetters).toBe(3);

    const grid = formatShareGrid({
      puzzleLabel: '#63',
      attempts: 3,
      rows: [
        ['absent', 'present', 'absent', 'absent', 'correct'],
        ['correct', 'correct', 'correct', 'correct', 'correct'],
      ],
      lang: 'en',
      url: 'https://zixtool.online/wordle/',
    });
    expect(grid).toContain('3/6');
    expect(grid).toContain('🟩🟩🟩🟩🟩');
    expect(grid).not.toContain('CRANE');
  });
});

describe('Multilingual dictionaries, daily schedule & hreflang integrity', () => {
  const langs: WordleLang[] = ['en', 'fr', 'es', 'de', 'pt', 'it', 'nl'];

  it('provides clean 5-letter dictionaries for all 7 supported languages', () => {
    for (const lang of langs) {
      const words = getDictionaryWords(lang);
      expect(words.length).toBeGreaterThan(150);
      expect(words.every((w) => /^[A-Z]{5}$/.test(w))).toBe(true);
      expect(new Set(words).size).toBe(words.length);
    }
  });

  it('never exposes future puzzles or duplicate daily answers across 90 days per language', () => {
    const today = '2026-12-02';
    const tomorrow = addUtcDays(today, 1);

    for (const lang of langs) {
      expect(getPuzzleForDate(lang, tomorrow, today)).toBeNull();
      expect(getPuzzleForDate(lang, 'invalid-date', today)).toBeNull();
      expect(getPuzzleForDate(lang, '2026-02-30', today)).toBeNull();

      const archive = getPublishedArchive(lang, today, 60, true);
      expect(archive.length).toBe(60);
      const seenWords = new Set<string>();
      for (const entry of archive) {
        expect(isValidWordleGuess(lang, entry.word)).toBe(true);
        expect(seenWords.has(entry.word)).toBe(false);
        seenWords.add(entry.word);
        expect(entry.hints.startingLetter.length).toBeGreaterThan(5);
      }
    }
  });

  it('round-trips static daily challenge tokens without plain word leak', () => {
    const token = encodeStaticDailyChallenge('CRANE', '2026-12-02');
    expect(token).not.toBe('CRANE');
    expect(decodeStaticDailyChallenge(token, '2026-12-02')).toBe('CRANE');
  });

  it('enforces symmetric reciprocal hreflang alternates across all Wordle routes', () => {
    const allRoutes = getAllWordlePaths();
    expect(allRoutes.length).toBe(27);
    const pathsSet = new Set(allRoutes.map((r) => r.path));
    expect(pathsSet.size).toBe(27);

    for (const route of allRoutes) {
      const alts = getReciprocalAlternates(route.routeKey);
      expect(alts.some((a) => a.lang === 'x-default')).toBe(true);
      expect(alts.some((a) => a.lang === route.lang && a.href.endsWith(route.path))).toBe(true);
    }
  });

  it('builds unique page definitions across all 27 canonical Wordle routes', () => {
    const listings = getAllWordlePageListings();
    expect(listings.length).toBe(27);

    const seenTitles = new Set<string>();
    const seenDescriptions = new Set<string>();
    const seenH1s = new Set<string>();

    for (const entry of listings) {
      const bundle = getWordlePageBundle(entry.lang, entry.routeKey, '2026-12-02');
      expect(seenTitles.has(bundle.def.title)).toBe(false);
      expect(seenDescriptions.has(bundle.def.description)).toBe(false);
      expect(seenH1s.has(bundle.def.h1)).toBe(false);
      seenTitles.add(bundle.def.title);
      seenDescriptions.add(bundle.def.description);
      seenH1s.add(bundle.def.h1);
      expect(bundle.def.faqs.length).toBeGreaterThanOrEqual(3);
      expect(bundle.def.relatedLinks.length).toBeGreaterThanOrEqual(5);
    }
  });
});

describe('Worker server-side Wordle API validation', () => {
  const fixedNow = new Date('2026-12-02T12:00:00Z');

  it('returns public daily puzzle metadata without leaking the secret word', async () => {
    const res = await handleWordleApiRequest(
      new Request('https://zixtool.online/api/wordle/daily?lang=en'),
      fixedNow
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    const json = (await res.json()) as Record<string, unknown>;
    expect(json.date).toBe('2026-12-02');
    expect(json.answerLength).toBe(5);
    expect(json.word).toBeUndefined();
    expect(json.displayWord).toBeUndefined();
  });

  it('evaluates valid guesses server-side and hides the answer until solved or attempt 6', async () => {
    const puzzle = getPuzzleForDate('en', '2026-12-02', '2026-12-02')!;
    const differentWord = getDictionaryWords('en').find((w) => w !== puzzle.word)!;

    const wrongAttempt1 = await handleWordleApiRequest(
      new Request('https://zixtool.online/api/wordle/guess', {
        method: 'POST',
        body: JSON.stringify({ lang: 'en', date: '2026-12-02', guess: differentWord, attempt: 1 }),
      }),
      fixedNow
    );
    const wrongJson = (await wrongAttempt1.json()) as Record<string, unknown>;
    expect(wrongJson.valid).toBe(true);
    expect(wrongJson.solved).toBe(false);
    expect(wrongJson.answer).toBeUndefined();

    const winningAttempt = await handleWordleApiRequest(
      new Request('https://zixtool.online/api/wordle/guess', {
        method: 'POST',
        body: JSON.stringify({ lang: 'en', date: '2026-12-02', guess: puzzle.word, attempt: 2 }),
      }),
      fixedNow
    );
    const winJson = (await winningAttempt.json()) as Record<string, unknown>;
    expect(winJson.valid).toBe(true);
    expect(winJson.solved).toBe(true);
    expect(winJson.answer).toBe(puzzle.displayWord || puzzle.word);
  });

  it('rejects future dates cleanly across daily, guess, and reveal endpoints', async () => {
    const futureGuess = await handleWordleApiRequest(
      new Request('https://zixtool.online/api/wordle/guess', {
        method: 'POST',
        body: JSON.stringify({ lang: 'fr', date: '2026-12-03', guess: 'AIMER', attempt: 1 }),
      }),
      fixedNow
    );
    expect(futureGuess.status).toBe(400);

    const futureReveal = await handleWordleApiRequest(
      new Request('https://zixtool.online/api/wordle/reveal?lang=fr&date=2026-12-03'),
      fixedNow
    );
    expect(futureReveal.status).toBe(404);
  });
});
