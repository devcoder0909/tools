import { isValidWordleGuess } from './dictionaries';
import { evaluateGuess, normalizeWord } from './engine';
import {
  getPuzzleForDate,
  getTodayUtcDateString,
  toPublicPuzzle,
} from './server-schedule';
import type { WordleLang } from './types';

const VALID_LANGS = new Set<WordleLang>(['en', 'fr', 'es', 'de', 'pt', 'it', 'nl']);

function parseLang(raw: string | null | undefined): WordleLang | null {
  const code = (raw || 'en').toLowerCase() as WordleLang;
  return VALID_LANGS.has(code) ? code : null;
}

function jsonResponse(body: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

export async function handleWordleApiRequest(
  request: Request,
  now: Date = new Date()
): Promise<Response> {
  const url = new URL(request.url);
  const todayUtc = getTodayUtcDateString(now);

  if (url.pathname === '/api/wordle/daily' && request.method === 'GET') {
    const lang = parseLang(url.searchParams.get('lang'));
    if (!lang) return jsonResponse({ error: 'Unsupported language' }, 400);

    const record = getPuzzleForDate(lang, todayUtc, todayUtc);
    if (!record) return jsonResponse({ error: 'Puzzle schedule unavailable' }, 404);
    return jsonResponse(toPublicPuzzle(record));
  }

  if (url.pathname === '/api/wordle/guess' && request.method === 'POST') {
    let body: { lang?: string; date?: string; guess?: string; attempt?: number };
    try {
      body = (await request.json()) as {
        lang?: string;
        date?: string;
        guess?: string;
        attempt?: number;
      };
    } catch {
      return jsonResponse({ valid: false, error: 'Malformed JSON body' }, 400);
    }

    const lang = parseLang(body.lang);
    if (!lang) return jsonResponse({ valid: false, error: 'Unsupported language' }, 400);

    const reqDate = body.date || todayUtc;
    const puzzle = getPuzzleForDate(lang, reqDate, todayUtc);
    if (!puzzle) {
      return jsonResponse({ valid: false, error: 'Invalid or unavailable puzzle date' }, 400);
    }

    const guess = normalizeWord(body.guess || '');
    if (guess.length !== 5) {
      return jsonResponse({ valid: false, error: 'Guess must be 5 letters' }, 200);
    }
    if (!isValidWordleGuess(lang, guess)) {
      return jsonResponse({ valid: false, error: 'Word not found in dictionary' }, 200);
    }

    const states = evaluateGuess(guess, puzzle.word);
    const solved = states.every((s) => s === 'correct');
    const attempt = typeof body.attempt === 'number' ? body.attempt : 1;

    return jsonResponse({
      valid: true,
      date: puzzle.date,
      puzzleNumber: puzzle.puzzleNumber,
      states,
      solved,
      ...(solved || attempt >= 6
        ? {
            answer: puzzle.displayWord || puzzle.word,
            definition: puzzle.definition,
            exampleSentence: puzzle.exampleSentence,
          }
        : {}),
    });
  }

  if (url.pathname === '/api/wordle/reveal' && request.method === 'GET') {
    const lang = parseLang(url.searchParams.get('lang'));
    if (!lang) return jsonResponse({ error: 'Unsupported language' }, 400);

    const reqDate = url.searchParams.get('date') || todayUtc;
    const puzzle = getPuzzleForDate(lang, reqDate, todayUtc);
    if (!puzzle) {
      return jsonResponse({ error: 'Invalid or future date requested' }, 404);
    }

    return jsonResponse({
      date: puzzle.date,
      puzzleNumber: puzzle.puzzleNumber,
      lang: puzzle.lang,
      answer: puzzle.displayWord || puzzle.word,
      category: puzzle.category,
      definition: puzzle.definition,
      exampleSentence: puzzle.exampleSentence,
      difficulty: puzzle.difficulty,
    });
  }

  return jsonResponse({ error: 'Not found' }, 404);
}
