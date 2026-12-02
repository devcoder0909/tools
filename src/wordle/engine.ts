import type {
  DifficultyBreakdown,
  RankedWord,
  SolverConstraint,
  SolverResult,
  TileState,
  WordleLang,
} from './types';

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U', 'Y']);
const RARE_LETTERS = new Set(['J', 'K', 'Q', 'V', 'W', 'X', 'Z']);

/** Common English/European letter frequency weights for solver ranking */
const LETTER_FREQ: Record<string, number> = {
  E: 11.2,
  A: 8.5,
  R: 7.6,
  I: 7.5,
  O: 7.2,
  T: 7.0,
  N: 6.7,
  S: 5.7,
  L: 5.5,
  C: 4.5,
  U: 3.6,
  D: 3.4,
  P: 3.2,
  M: 3.0,
  H: 3.0,
  G: 2.5,
  B: 2.1,
  F: 1.8,
  Y: 1.8,
  W: 1.3,
  K: 1.1,
  V: 1.0,
  X: 0.3,
  Z: 0.3,
  J: 0.2,
  Q: 0.2,
};

/**
 * Normalize an input string to uppercase ASCII letters A-Z,
 * stripping diacritics (e.g., É -> E, Ñ -> N, Ç -> C) cleanly.
 */
export function normalizeWord(raw: string): string {
  return (raw || '')
    .replace(/ß/g, 'SS')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
}

/**
 * Exact two-pass Wordle tile evaluator handling duplicate letters properly.
 * Pass 1 awards 'correct' (green) and decrements remaining budget.
 * Pass 2 awards 'present' (yellow) strictly up to remaining frequency in target.
 */
export function evaluateGuess(rawGuess: string, rawTarget: string): TileState[] {
  const guess = normalizeWord(rawGuess).slice(0, 5);
  const target = normalizeWord(rawTarget).slice(0, 5);

  if (guess.length !== 5 || target.length !== 5) {
    throw new Error('evaluateGuess requires 5-letter normalized words');
  }

  const states: TileState[] = ['absent', 'absent', 'absent', 'absent', 'absent'];
  const remainingCounts: Record<string, number> = {};

  for (let i = 0; i < 5; i++) {
    const ch = target[i];
    if (guess[i] === ch) {
      states[i] = 'correct';
    } else {
      remainingCounts[ch] = (remainingCounts[ch] || 0) + 1;
    }
  }

  for (let i = 0; i < 5; i++) {
    if (states[i] === 'correct') continue;
    const ch = guess[i];
    const count = remainingCounts[ch] || 0;
    if (count > 0) {
      states[i] = 'present';
      remainingCounts[ch] = count - 1;
    }
  }

  return states;
}

/**
 * Compute keyboard letter priority states across completed guesses.
 * Priority: correct > present > absent.
 */
export function getKeyboardStatuses(
  guesses: { word: string; states: TileState[] }[]
): Record<string, TileState> {
  const rank: Record<TileState, number> = {
    empty: 0,
    absent: 1,
    present: 2,
    correct: 3,
  };

  const map: Record<string, TileState> = {};
  for (const row of guesses) {
    const word = normalizeWord(row.word);
    for (let i = 0; i < Math.min(5, word.length); i++) {
      const letter = word[i];
      const next = row.states[i] || 'empty';
      const current = map[letter] || 'empty';
      if (rank[next] > rank[current]) {
        map[letter] = next;
      }
    }
  }
  return map;
}

/**
 * Enforce Hard Mode constraints: every confirmed green letter must stay in its column
 * and every yellow letter from prior guesses must appear somewhere in the next guess.
 */
export function validateHardMode(
  rawGuess: string,
  previousGuesses: { word: string; states: TileState[] }[]
): string | null {
  if (previousGuesses.length === 0) return null;
  const guess = normalizeWord(rawGuess);
  const last = previousGuesses[previousGuesses.length - 1];
  const lastWord = normalizeWord(last.word);

  for (let i = 0; i < 5; i++) {
    if (last.states[i] === 'correct' && guess[i] !== lastWord[i]) {
      return `Position ${i + 1} must be ${lastWord[i]}`;
    }
  }

  const requiredCounts: Record<string, number> = {};
  for (let i = 0; i < 5; i++) {
    if (last.states[i] === 'correct' || last.states[i] === 'present') {
      const ch = lastWord[i];
      requiredCounts[ch] = (requiredCounts[ch] || 0) + 1;
    }
  }

  for (const [ch, minCount] of Object.entries(requiredCounts)) {
    let found = 0;
    for (let i = 0; i < 5; i++) {
      if (guess[i] === ch) found++;
    }
    if (found < minCount) {
      return `Guess must contain ${ch}`;
    }
  }

  return null;
}

/**
 * Compute transparent algorithmic difficulty score and human-readable explanation.
 */
export function analyzeDifficulty(rawWord: string): DifficultyBreakdown {
  const word = normalizeWord(rawWord);
  const chars = word.split('');
  const unique = new Set(chars);
  const uniqueLetters = unique.size;

  const vowelCount = chars.filter((c) => c !== 'Y' && VOWELS.has(c)).length;
  const rareLetters = Array.from(unique).filter((c) => RARE_LETTERS.has(c));

  let score = 2.0;
  const reasons: string[] = [];

  if (uniqueLetters < 5) {
    const repeats = 5 - uniqueLetters;
    score += repeats * 0.85;
    reasons.push(repeats === 1 ? 'contains a repeated letter' : 'contains multiple repeated letters');
  } else {
    score -= 0.2;
    reasons.push('all 5 letters are distinct');
  }

  if (rareLetters.length > 0) {
    score += rareLetters.length * 0.75;
    reasons.push(`includes uncommon letter${rareLetters.length > 1 ? 's' : ''} (${rareLetters.join(', ')})`);
  }

  if (vowelCount <= 1) {
    score += 0.65;
    reasons.push('uses at most one A/E/I/O/U vowel');
  } else if (vowelCount >= 3) {
    score -= 0.25;
    reasons.push(`contains ${vowelCount} standard vowels`);
  }

  const bounded = Math.max(1.0, Math.min(5.0, Math.round(score * 10) / 10));
  let label: DifficultyBreakdown['label'] = 'Moderate';
  if (bounded <= 1.9) label = 'Easy';
  else if (bounded <= 2.9) label = 'Moderate';
  else if (bounded <= 3.9) label = 'Challenging';
  else label = 'Expert';

  return {
    score: bounded,
    label,
    uniqueLetters,
    vowelCount,
    rareLetters,
    reason: reasons.length > 0 ? reasons.join('; ') : 'balanced consonant-vowel structure',
  };
}

/**
 * Score a candidate word by letter frequencies across the current dictionary pool
 * and unique letter bonus to prioritize crisp, informative guesses.
 */
function scoreCandidateWord(
  word: string,
  posFreq: Array<Record<string, number>>,
  poolSize: number
): RankedWord {
  const seen = new Set<string>();
  let score = 0;
  let vowelCount = 0;

  for (let i = 0; i < 5; i++) {
    const ch = word[i];
    if (ch !== 'Y' && VOWELS.has(ch)) vowelCount++;
    const positionalWeight = poolSize > 0 ? ((posFreq[i][ch] || 0) / poolSize) * 40 : 0;
    const baseWeight = LETTER_FREQ[ch] || 1.0;

    if (!seen.has(ch)) {
      score += baseWeight * 1.4 + positionalWeight;
      seen.add(ch);
    } else {
      // Penalize duplicate letters lightly in candidate suggestions unless forced
      score += positionalWeight * 0.35;
    }
  }

  return {
    word,
    score: Math.round(score * 10) / 10,
    uniqueLetters: seen.size,
    vowelCount,
  };
}

/**
 * Solve 5-letter Wordle constraints deterministically with duplicate-letter precision.
 */
export function solveWordle(rawWords: string[], constraint: SolverConstraint): SolverResult {
  const dictionary = Array.from(
    new Set(rawWords.map(normalizeWord).filter((w) => w.length === 5))
  );

  // Merge greens and optional pattern mask cleanly
  const fixedGreens: [string, string, string, string, string] = ['', '', '', '', ''];
  const patternNorm = constraint.pattern
    ? constraint.pattern.toUpperCase().replace(/[^A-Z?_]/g, '').slice(0, 5)
    : '';

  for (let i = 0; i < 5; i++) {
    const g = normalizeWord(constraint.greens[i] || '').slice(0, 1);
    const p = patternNorm[i] && patternNorm[i] !== '?' && patternNorm[i] !== '_' ? patternNorm[i] : '';
    fixedGreens[i] = g || p || '';
  }

  // Track confirmed letters (greens + yellows) so grays act properly on duplicate letters
  const confirmedLetters = new Set<string>();
  const minLetterCounts: Record<string, number> = {};

  for (const ch of fixedGreens) {
    if (ch) {
      confirmedLetters.add(ch);
      minLetterCounts[ch] = (minLetterCounts[ch] || 0) + 1;
    }
  }

  const yellowEntries = constraint.yellows
    .map((y) => ({
      letter: normalizeWord(y.letter).slice(0, 1),
      excludedIndices: y.excludedIndices.filter((idx) => idx >= 0 && idx < 5),
    }))
    .filter((y) => y.letter.length === 1);

  for (const y of yellowEntries) {
    confirmedLetters.add(y.letter);
    if (!minLetterCounts[y.letter]) {
      minLetterCounts[y.letter] = 1;
    }
  }

  const rawGrays = Array.from(new Set(normalizeWord(constraint.grays || '').split('')));
  const strictExcluded = new Set<string>();
  const cappedAtConfirmed = new Set<string>();

  for (const g of rawGrays) {
    if (confirmedLetters.has(g)) {
      // Letter appeared green/yellow AND gray in a guess: exact upper bound equals confirmed occurrences
      cappedAtConfirmed.add(g);
    } else {
      strictExcluded.add(g);
    }
  }

  const minVowels = constraint.minVowels || 0;

  const filtered = dictionary.filter((word) => {
    for (let i = 0; i < 5; i++) {
      if (fixedGreens[i] && word[i] !== fixedGreens[i]) return false;
    }

    for (const y of yellowEntries) {
      if (!word.includes(y.letter)) return false;
      for (const badIdx of y.excludedIndices) {
        if (word[badIdx] === y.letter) return false;
      }
    }

    for (const ch of strictExcluded) {
      if (word.includes(ch)) return false;
    }

    if (cappedAtConfirmed.size > 0) {
      const counts: Record<string, number> = {};
      for (const ch of word) counts[ch] = (counts[ch] || 0) + 1;
      for (const ch of cappedAtConfirmed) {
        // Upper bound when green/yellow slots account for exact occurrences
        const greenCount = fixedGreens.filter((g) => g === ch).length;
        const yellowCount = yellowEntries.some((y) => y.letter === ch) ? 1 : 0;
        const cap = Math.max(1, greenCount + (greenCount === 0 ? yellowCount : 0));
        if ((counts[ch] || 0) > cap) return false;
      }
    }

    if (minVowels > 0) {
      const vCount = new Set(word.split('').filter((c) => c !== 'Y' && VOWELS.has(c))).size;
      if (vCount < minVowels) return false;
    }

    return true;
  });

  // Build positional letter frequencies from matching candidates
  const posFreq: Array<Record<string, number>> = [{}, {}, {}, {}, {}];
  for (const w of filtered) {
    for (let i = 0; i < 5; i++) {
      const ch = w[i];
      posFreq[i][ch] = (posFreq[i][ch] || 0) + 1;
    }
  }

  const rankedCandidates = filtered
    .map((w) => scoreCandidateWord(w, posFreq, filtered.length))
    .sort((a, b) => b.score - a.score || b.uniqueLetters - a.uniqueLetters);

  // Recommend high-information-gain probing guesses to split ambiguous remaining candidates
  let recommendedProbes: RankedWord[] = [];
  if (filtered.length > 4) {
    // Score full dictionary by how many distinct unconfirmed letters inside the remaining candidate pool they test
    const unconfirmedPoolLetters: Record<string, number> = {};
    for (const w of filtered) {
      const uniq = new Set(w.split(''));
      for (const ch of uniq) {
        if (!confirmedLetters.has(ch)) {
          unconfirmedPoolLetters[ch] = (unconfirmedPoolLetters[ch] || 0) + 1;
        }
      }
    }

    recommendedProbes = dictionary
      .map((w) => {
        const uniq = new Set(w.split(''));
        let infoScore = 0;
        let vowels = 0;
        for (const ch of uniq) {
          if (ch !== 'Y' && VOWELS.has(ch)) vowels++;
          infoScore += unconfirmedPoolLetters[ch] || 0;
        }
        if (uniq.size === 5) infoScore *= 1.15;
        return {
          word: w,
          score: Math.round(infoScore * 10) / 10,
          uniqueLetters: uniq.size,
          vowelCount: vowels,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  } else {
    recommendedProbes = rankedCandidates.slice(0, 4);
  }

  const activeRulesSummary: string[] = [];
  const greenPattern = fixedGreens.map((g) => g || '_').join('');
  if (fixedGreens.some(Boolean)) activeRulesSummary.push(`Pattern: ${greenPattern}`);
  if (yellowEntries.length > 0) {
    activeRulesSummary.push(
      `Contains: ${Array.from(new Set(yellowEntries.map((y) => y.letter))).join(', ')}`
    );
  }
  if (strictExcluded.size > 0) {
    activeRulesSummary.push(`Excludes: ${Array.from(strictExcluded).sort().join(', ')}`);
  }

  return {
    totalMatches: rankedCandidates.length,
    candidates: rankedCandidates.slice(0, 80),
    recommendedProbes,
    activeRulesSummary,
  };
}

/**
 * Format shareable emoji grid without ever exposing the answer word.
 */
export function formatShareGrid(params: {
  puzzleLabel: string;
  attempts: number | 'X';
  rows: TileState[][];
  lang: WordleLang;
  highContrast?: boolean;
  url?: string;
}): string {
  const { puzzleLabel, attempts, rows, highContrast = false, url } = params;
  const emojiRows = rows.map((row) =>
    row
      .map((state) => {
        if (state === 'correct') return highContrast ? '🟧' : '🟩';
        if (state === 'present') return highContrast ? '🟦' : '🟨';
        return '⬛';
      })
      .join('')
  );

  const lines = [`ZixTool Wordle (${puzzleLabel}) ${attempts}/6`, '', ...emojiRows];
  if (url) lines.push('', url);
  return lines.join('\n');
}

/** Build-scoped daily fallback verification helpers (no answer catalog imported) */
export function encodeStaticDailyChallenge(word: string, dateStr: string): string {
  const clean = normalizeWord(word);
  let out = '';
  for (let i = 0; i < clean.length; i++) {
    const shift = (dateStr.charCodeAt(i % dateStr.length) + i * 7) % 26;
    const shifted = ((clean.charCodeAt(i) - 65 + shift) % 26) + 65;
    out += String.fromCharCode(shifted);
  }
  return out;
}

export function decodeStaticDailyChallenge(token: string, dateStr: string): string {
  let out = '';
  for (let i = 0; i < token.length; i++) {
    const shift = (dateStr.charCodeAt(i % dateStr.length) + i * 7) % 26;
    const orig = ((token.charCodeAt(i) - 65 - shift + 26) % 26) + 65;
    out += String.fromCharCode(orig);
  }
  return out;
}
