import { useEffect, useMemo, useState } from 'preact/hooks';
import { normalizeWord, solveWordle } from '../../wordle/engine';
import { trackWordleEvent } from '../../wordle/analytics';
import { WORDLE_UI } from '../../wordle/i18n-ui';
import type { WordleLang } from '../../wordle/types';

export interface WordleSolverProps {
  initialLang: WordleLang;
}

const LANG_OPTIONS: { code: WordleLang; label: string }[] = [
  { code: 'en', label: 'English (EN)' },
  { code: 'fr', label: 'Français (FR)' },
  { code: 'es', label: 'Español (ES)' },
  { code: 'de', label: 'Deutsch (DE)' },
  { code: 'pt', label: 'Português (PT)' },
  { code: 'it', label: 'Italiano (IT)' },
  { code: 'nl', label: 'Nederlands (NL)' },
];

export default function WordleSolver({ initialLang }: WordleSolverProps) {
  const ui = WORDLE_UI[initialLang] || WORDLE_UI.en;
  const [dictLang, setDictLang] = useState<WordleLang>(initialLang);
  const [dictionary, setDictionary] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [greens, setGreens] = useState<[string, string, string, string, string]>([
    '',
    '',
    '',
    '',
    '',
  ]);
  const [yellowChars, setYellowChars] = useState<string>('');
  const [yellowExclusions, setYellowExclusions] = useState<Record<string, number[]>>({});
  const [grays, setGrays] = useState<string>('');
  const [minVowels, setMinVowels] = useState<number>(0);

  useEffect(() => {
    setLoading(true);
    fetch(`/wordle-dict/${dictLang}.json`)
      .then((res) => (res.ok ? res.json() : []))
      .then((words: string[]) => {
        if (Array.isArray(words)) setDictionary(words);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [dictLang]);

  const parsedYellows = useMemo(() => {
    const uniq = Array.from(new Set(normalizeWord(yellowChars).split('')));
    return uniq.map((letter) => ({
      letter,
      excludedIndices: yellowExclusions[letter] || [],
    }));
  }, [yellowChars, yellowExclusions]);

  const result = useMemo(
    () =>
      solveWordle(dictionary, {
        greens,
        yellows: parsedYellows,
        grays,
        minVowels,
      }),
    [dictionary, greens, parsedYellows, grays, minVowels]
  );

  // Track meaningful solver queries when any filter is entered
  useEffect(() => {
    const hasFilter =
      greens.some(Boolean) || yellowChars.length > 0 || grays.length > 0 || minVowels > 0;
    if (hasFilter && dictionary.length > 0) {
      trackWordleEvent('wordle_solver_used', {
        lang: dictLang,
        matches: result.totalMatches,
      });
    }
  }, [dictLang, greens, yellowChars, grays, minVowels, dictionary.length, result.totalMatches]);

  const handleGreenChange = (idx: number, val: string) => {
    const clean = normalizeWord(val).slice(-1);
    setGreens((prev) => {
      const next = [...prev] as [string, string, string, string, string];
      next[idx] = clean;
      return next;
    });
  };

  const toggleYellowPos = (letter: string, posIdx: number) => {
    setYellowExclusions((prev) => {
      const cur = new Set(prev[letter] || []);
      if (cur.has(posIdx)) cur.delete(posIdx);
      else cur.add(posIdx);
      return { ...prev, [letter]: Array.from(cur) };
    });
  };

  const resetAll = () => {
    setGreens(['', '', '', '', '']);
    setYellowChars('');
    setYellowExclusions({});
    setGrays('');
    setMinVowels(0);
  };

  return (
    <div class="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 my-6 space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <h2 class="text-lg font-bold text-slate-900">{ui.solverTitle}</h2>
        <div class="flex items-center gap-2">
          <select
            aria-label="Dictionary language"
            value={dictLang}
            onChange={(e) => setDictLang((e.target as HTMLSelectElement).value as WordleLang)}
            class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
          >
            {LANG_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={resetAll}
            class="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            {ui.resetBtn}
          </button>
        </div>
      </div>

      {/* Constraints Grid */}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Green exact letters */}
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-2">{ui.greensLabel}</label>
          <div class="grid grid-cols-5 gap-2 max-w-[280px]">
            {greens.map((val, idx) => (
              <input
                key={idx}
                type="text"
                maxLength={2}
                aria-label={`Green position ${idx + 1}`}
                value={val}
                onInput={(e) => handleGreenChange(idx, (e.target as HTMLInputElement).value)}
                placeholder={String(idx + 1)}
                class={`h-12 text-center font-mono text-lg font-extrabold uppercase rounded-lg border-2 focus:outline-none ${
                  val
                    ? 'bg-emerald-700 border-emerald-700 text-white placeholder-emerald-200'
                    : 'bg-white border-slate-300 text-slate-900 placeholder-slate-300 focus:border-emerald-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Excluded Gray letters */}
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5" for="solver-grays">
              {ui.graysLabel}
            </label>
            <input
              id="solver-grays"
              type="text"
              value={grays}
              onInput={(e) => setGrays(normalizeWord((e.target as HTMLInputElement).value))}
              placeholder={ui.graysPlaceholder}
              class="w-full px-3.5 py-2.5 text-sm font-mono uppercase tracking-widest rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-emerald-700"
            />
          </div>

          <div class="flex items-center gap-3">
            <label class="text-xs font-semibold text-slate-700" for="solver-min-vowels">
              {ui.minVowelsLabel}:
            </label>
            <select
              id="solver-min-vowels"
              value={minVowels}
              onChange={(e) => setMinVowels(Number((e.target as HTMLSelectElement).value))}
              class="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
            >
              <option value={0}>Any</option>
              <option value={1}>1+</option>
              <option value={2}>2+</option>
              <option value={3}>3+</option>
            </select>
          </div>
        </div>
      </div>

      {/* Yellow letters + column exclusion matrix */}
      <div>
        <label class="block text-xs font-bold text-slate-700 mb-1" for="solver-yellows">
          {ui.yellowsLabel}
        </label>
        <p class="text-xs text-slate-500 mb-2">{ui.yellowHelp}</p>
        <input
          id="solver-yellows"
          type="text"
          value={yellowChars}
          onInput={(e) => setYellowChars(normalizeWord((e.target as HTMLInputElement).value))}
          placeholder="e.g. AE"
          class="w-full max-w-sm px-3.5 py-2.5 text-sm font-mono uppercase tracking-widest rounded-lg border border-amber-300 bg-amber-50/30 text-slate-900 focus:outline-none focus:border-amber-600 mb-3"
        />

        {parsedYellows.length > 0 && (
          <div class="flex flex-wrap gap-3">
            {parsedYellows.map((y) => (
              <div
                key={y.letter}
                class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50"
              >
                <span class="font-mono font-extrabold text-sm text-amber-900 mr-1">
                  {y.letter}
                </span>
                {[0, 1, 2, 3, 4].map((posIdx) => {
                  const excluded = y.excludedIndices.includes(posIdx);
                  return (
                    <button
                      key={posIdx}
                      type="button"
                      onClick={() => toggleYellowPos(y.letter, posIdx)}
                      aria-pressed={excluded}
                      title={`Exclude ${y.letter} from position ${posIdx + 1}`}
                      class={`w-6 h-6 rounded text-[11px] font-mono font-bold cursor-pointer transition ${
                        excluded
                          ? 'bg-amber-600 text-white'
                          : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {posIdx + 1}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Results Output */}
      <div class="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 border-l-4 border-l-emerald-700 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="text-sm font-bold text-slate-900">
            {loading ? '...' : `${result.totalMatches} ${ui.matchesFound}`}
          </div>
          {result.activeRulesSummary.length > 0 && (
            <div class="text-xs font-mono text-slate-600">
              {result.activeRulesSummary.join(' · ')}
            </div>
          )}
        </div>

        {result.recommendedProbes.length > 0 && result.totalMatches > 4 && (
          <div>
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              {ui.bestProbes}
            </h3>
            <div class="flex flex-wrap gap-2">
              {result.recommendedProbes.map((item) => (
                <span
                  key={item.word}
                  class="px-2.5 py-1 rounded-md bg-white border border-emerald-300 text-emerald-900 font-mono text-xs font-bold"
                >
                  {item.word}
                </span>
              ))}
            </div>
          </div>
        )}

        <div>
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
            {ui.topCandidates}
          </h3>
          {result.totalMatches === 0 && !loading ? (
            <p class="text-xs text-slate-600">{ui.noMatches}</p>
          ) : (
            <div class="flex flex-wrap gap-1.5">
              {result.candidates.map((cand) => (
                <span
                  key={cand.word}
                  title={`Score ${cand.score} · ${cand.uniqueLetters} unique letters`}
                  class="px-2.5 py-1 rounded bg-white border border-slate-200 text-slate-900 font-mono text-xs font-semibold"
                >
                  {cand.word}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
