import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  decodeStaticDailyChallenge,
  evaluateGuess,
  formatShareGrid,
  getKeyboardStatuses,
  normalizeWord,
  validateHardMode,
} from '../../wordle/engine';
import { trackWordleEvent } from '../../wordle/analytics';
import { WORDLE_UI } from '../../wordle/i18n-ui';
import { getWordlePath } from '../../wordle/routes';
import type {
  ProgressiveHints,
  TileState,
  WordleLang,
  WordleStats,
} from '../../wordle/types';

export interface WordleGameProps {
  lang: WordleLang;
  buildDateUtc: string;
  dailyPuzzleNumber: number;
  dailyToken: string;
  canonicalUrl: string;
  initialHints: ProgressiveHints;
  dailyDefinition?: string;
  dailyExample?: string;
  initialMode?: 'daily' | 'unlimited';
}

interface CompletedRow {
  word: string;
  states: TileState[];
}

interface SettingsState {
  darkBoard: boolean;
  highContrast: boolean;
  hardMode: boolean;
  azerty: boolean;
}

const DEFAULT_STATS: WordleStats = {
  played: 0,
  wins: 0,
  currentStreak: 0,
  maxStreak: 0,
  distribution: [0, 0, 0, 0, 0, 0],
  lastCompletedDate: null,
  history: [],
};

const QWERTY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL'],
];

const AZERTY_ROWS = [
  ['A', 'Z', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['Q', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'M'],
  ['ENTER', 'W', 'X', 'C', 'V', 'B', 'N', 'DEL'],
];

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, val: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage quota / private mode restrictions cleanly
  }
}

export default function WordleGame({
  lang,
  buildDateUtc,
  dailyPuzzleNumber,
  dailyToken,
  canonicalUrl,
  initialHints,
  dailyDefinition = '',
  dailyExample = '',
  initialMode = 'daily',
}: WordleGameProps) {
  const ui = WORDLE_UI[lang] || WORDLE_UI.en;
  const statsKey = `zixtool_wordle_stats_v1_${lang}`;
  const settingsKey = `zixtool_wordle_settings_v1`;

  const [mode, setMode] = useState<'daily' | 'unlimited'>(initialMode);
  const [puzzleDate, setPuzzleDate] = useState<string>(buildDateUtc);
  const [puzzleNumber, setPuzzleNumber] = useState<number>(dailyPuzzleNumber);
  const [hints, setHints] = useState<ProgressiveHints>(initialHints);

  const [rows, setRows] = useState<CompletedRow[]>([]);
  const [currentGuess, setCurrentGuess] = useState<string>('');
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [toast, setToast] = useState<string>('');
  const [shakeRow, setShakeRow] = useState<boolean>(false);
  const [revealingRowIndex, setRevealingRowIndex] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [unlimitedTarget, setUnlimitedTarget] = useState<string>('');
  const [revealedWord, setRevealedWord] = useState<string>('');
  const [answerDef, setAnswerDef] = useState<string>(dailyDefinition);
  const [answerEx, setAnswerEx] = useState<string>(dailyExample);

  const [dictWords, setDictWords] = useState<string[] | null>(null);
  const [stats, setStats] = useState<WordleStats>(DEFAULT_STATS);
  const [settings, setSettings] = useState<SettingsState>({
    darkBoard: false,
    highContrast: false,
    hardMode: false,
    azerty: lang === 'fr',
  });

  const [openModal, setOpenModal] = useState<'none' | 'stats' | 'settings'>('none');
  const startedRef = useRef<boolean>(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current && typeof window !== 'undefined') {
      window.clearTimeout(toastTimerRef.current);
    }
    if (typeof window !== 'undefined') {
      toastTimerRef.current = window.setTimeout(() => setToast(''), 2400);
    }
  }, []);

  // Load settings, stats, dictionary, and check live Worker daily UTC metadata
  useEffect(() => {
    setStats(safeReadJson<WordleStats>(statsKey, DEFAULT_STATS));
    setSettings((prev) => safeReadJson<SettingsState>(settingsKey, prev));

    // Lazy load native dictionary
    fetch(`/wordle-dict/${lang}.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((list: string[] | null) => {
        if (Array.isArray(list) && list.length > 0) {
          setDictWords(list);
          if (initialMode === 'unlimited') {
            const pick = list[Math.floor(Math.random() * list.length)];
            setUnlimitedTarget(pick);
          }
        }
      })
      .catch(() => {});

    // Sync with live Cloudflare Worker UTC clock if running on production edge
    fetch(`/api/wordle/daily?lang=${lang}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { date?: string; puzzleNumber?: number; hints?: ProgressiveHints } | null) => {
        if (data && data.date && data.date !== puzzleDate) {
          setPuzzleDate(data.date);
          if (typeof data.puzzleNumber === 'number') setPuzzleNumber(data.puzzleNumber);
          if (data.hints) setHints(data.hints);
        }
      })
      .catch(() => {});
  }, [lang]);

  // Restore saved daily board state for active UTC date
  useEffect(() => {
    if (mode !== 'daily') return;
    const boardKey = `zixtool_wordle_daily_${lang}_${puzzleDate}`;
    const saved = safeReadJson<{
      rows?: CompletedRow[];
      status?: 'playing' | 'won' | 'lost';
      revealedWord?: string;
      definition?: string;
      example?: string;
    } | null>(boardKey, null);
    if (saved && Array.isArray(saved.rows)) {
      setRows(saved.rows);
      setStatus(saved.status || 'playing');
      setRevealedWord(saved.revealedWord || '');
      if (saved.definition) setAnswerDef(saved.definition);
      if (saved.example) setAnswerEx(saved.example);
      setCurrentGuess('');
    }
  }, [mode, lang, puzzleDate]);

  const dictSet = useMemo(() => (dictWords ? new Set(dictWords) : null), [dictWords]);
  const keyStatuses = useMemo(() => getKeyboardStatuses(rows), [rows]);

  const recordCompletion = useCallback(
    (won: boolean, attemptCount: number, solvedWord: string) => {
      setStats((prev) => {
        const nextDist = [...prev.distribution] as WordleStats['distribution'];
        if (won && attemptCount >= 1 && attemptCount <= 6) {
          nextDist[attemptCount - 1] += 1;
        }
        const nextStreak = won ? prev.currentStreak + 1 : 0;
        const nextMax = Math.max(prev.maxStreak, nextStreak);
        const record = {
          date: puzzleDate,
          lang,
          mode,
          won,
          attempts: attemptCount,
          word: solvedWord,
          completedAt: new Date().toISOString(),
        };
        const updated: WordleStats = {
          played: prev.played + 1,
          wins: prev.wins + (won ? 1 : 0),
          currentStreak: nextStreak,
          maxStreak: nextMax,
          distribution: nextDist,
          lastCompletedDate: mode === 'daily' ? puzzleDate : prev.lastCompletedDate,
          history: [record, ...prev.history].slice(0, 15),
        };
        safeWriteJson(statsKey, updated);
        return updated;
      });

      trackWordleEvent('wordle_game_completed', { lang, mode, won, attempts: attemptCount });
      if (won) {
        trackWordleEvent('wordle_puzzle_solved', { lang, mode, attempts: attemptCount });
      }
    },
    [lang, mode, puzzleDate, statsKey]
  );

  const startUnlimitedRound = useCallback(
    (pool?: string[]) => {
      const source = pool || dictWords;
      setMode('unlimited');
      setRows([]);
      setCurrentGuess('');
      setStatus('playing');
      setRevealedWord('');
      setAnswerDef('');
      setAnswerEx('');
      startedRef.current = false;
      if (source && source.length > 0) {
        const nextWord = source[Math.floor(Math.random() * source.length)];
        setUnlimitedTarget(nextWord);
      }
    },
    [dictWords]
  );

  const switchToDaily = useCallback(() => {
    setMode('daily');
    setRows([]);
    setCurrentGuess('');
    setStatus('playing');
    setRevealedWord('');
    setAnswerDef(dailyDefinition);
    setAnswerEx(dailyExample);
    startedRef.current = false;
  }, [dailyDefinition, dailyExample]);

  const submitGuess = useCallback(async () => {
    if (status !== 'playing' || submitting) return;
    const guess = normalizeWord(currentGuess);
    if (guess.length !== 5) {
      setShakeRow(true);
      window.setTimeout(() => setShakeRow(false), 450);
      showToast(ui.notEnoughLetters);
      return;
    }

    if (settings.hardMode) {
      const hardErr = validateHardMode(guess, rows);
      if (hardErr) {
        setShakeRow(true);
        window.setTimeout(() => setShakeRow(false), 450);
        showToast(hardErr);
        return;
      }
    }

    // Check local dictionary if loaded (allow server verification when still loading in daily mode)
    if (dictSet && !dictSet.has(guess)) {
      setShakeRow(true);
      window.setTimeout(() => setShakeRow(false), 450);
      showToast(ui.notInDict);
      return;
    }

    if (!startedRef.current) {
      startedRef.current = true;
      trackWordleEvent('wordle_game_started', { lang, mode });
    }

    const nextAttempt = rows.length + 1;
    setSubmitting(true);

    try {
      let rowStates: TileState[] | null = null;
      let isSolved = false;
      let finalWord = '';
      let def = answerDef;
      let ex = answerEx;

      if (mode === 'unlimited') {
        const target =
          unlimitedTarget ||
          (dictWords && dictWords.length > 0
            ? dictWords[Math.floor(Math.random() * dictWords.length)]
            : decodeStaticDailyChallenge(dailyToken, buildDateUtc));
        if (!unlimitedTarget) setUnlimitedTarget(target);
        rowStates = evaluateGuess(guess, target);
        isSolved = rowStates.every((s) => s === 'correct');
        if (isSolved || nextAttempt >= 6) finalWord = target;
      } else {
        // Prefer Cloudflare Worker server validation; fall back cleanly to build token for offline/static preview
        let handledByServer = false;
        try {
          const res = await fetch('/api/wordle/guess', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lang, date: puzzleDate, guess, attempt: nextAttempt }),
          });
          if (res.ok) {
            const payload = (await res.json()) as {
              valid: boolean;
              error?: string;
              states?: TileState[];
              solved?: boolean;
              answer?: string;
              definition?: string;
              exampleSentence?: string;
            };
            if (!payload.valid) {
              setShakeRow(true);
              window.setTimeout(() => setShakeRow(false), 450);
              showToast(payload.error || ui.notInDict);
              setSubmitting(false);
              return;
            }
            if (payload.states) {
              rowStates = payload.states;
              isSolved = Boolean(payload.solved);
              if (payload.answer) finalWord = payload.answer;
              if (payload.definition) def = payload.definition;
              if (payload.exampleSentence) ex = payload.exampleSentence;
              handledByServer = true;
            }
          }
        } catch {
          // Network or local static preview without Worker
        }

        if (!handledByServer) {
          const localSolution = decodeStaticDailyChallenge(dailyToken, buildDateUtc);
          rowStates = evaluateGuess(guess, localSolution);
          isSolved = rowStates.every((s) => s === 'correct');
          if (isSolved || nextAttempt >= 6) finalWord = localSolution;
        }
      }

      if (!rowStates) {
        setSubmitting(false);
        return;
      }

      const nextRows = [...rows, { word: guess, states: rowStates }];
      const nextStatus: 'playing' | 'won' | 'lost' = isSolved
        ? 'won'
        : nextAttempt >= 6
          ? 'lost'
          : 'playing';

      setRevealingRowIndex(rows.length);
      window.setTimeout(() => setRevealingRowIndex(null), 550);

      setRows(nextRows);
      setCurrentGuess('');
      setStatus(nextStatus);
      if (finalWord) setRevealedWord(finalWord);
      if (def) setAnswerDef(def);
      if (ex) setAnswerEx(ex);

      if (mode === 'daily') {
        safeWriteJson(`zixtool_wordle_daily_${lang}_${puzzleDate}`, {
          rows: nextRows,
          status: nextStatus,
          revealedWord: finalWord,
          definition: def,
          example: ex,
        });
      }

      if (nextStatus === 'won') {
        showToast(ui.solvedMsg);
        recordCompletion(true, nextAttempt, finalWord || guess);
      } else if (nextStatus === 'lost') {
        showToast(`${ui.failedMsg} (${finalWord})`);
        recordCompletion(false, nextAttempt, finalWord);
      }
    } finally {
      setSubmitting(false);
    }
  }, [
    answerDef,
    answerEx,
    buildDateUtc,
    currentGuess,
    dailyToken,
    dictSet,
    dictWords,
    lang,
    mode,
    puzzleDate,
    recordCompletion,
    rows,
    settings.hardMode,
    showToast,
    status,
    submitting,
    ui,
    unlimitedTarget,
  ]);

  const handleKeyAction = useCallback(
    (key: string) => {
      if (status !== 'playing' || openModal !== 'none') return;
      if (key === 'ENTER') {
        void submitGuess();
        return;
      }
      if (key === 'DEL' || key === 'BACKSPACE') {
        setCurrentGuess((prev) => prev.slice(0, -1));
        return;
      }
      const norm = normalizeWord(key);
      if (norm.length === 1 && currentGuess.length < 5) {
        setCurrentGuess((prev) => prev + norm);
      }
    },
    [currentGuess.length, openModal, status, submitGuess]
  );

  // Physical keyboard support (avoid intercepting when focus is inside inputs/textareas/selects)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        handleKeyAction('ENTER');
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleKeyAction('DEL');
        return;
      }
      if (e.key.length === 1) {
        const norm = normalizeWord(e.key);
        if (norm.length === 1) {
          handleKeyAction(norm);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKeyAction]);

  const copyShareGrid = async () => {
    const grid = formatShareGrid({
      puzzleLabel: mode === 'daily' ? `#${puzzleNumber} · ${puzzleDate}` : ui.unlimitedLabel,
      attempts: status === 'won' ? rows.length : 'X',
      rows: rows.map((r) => r.states),
      lang,
      highContrast: settings.highContrast,
      url: canonicalUrl,
    });
    try {
      await navigator.clipboard.writeText(grid);
      showToast(ui.copiedMsg);
      trackWordleEvent('wordle_result_shared', { lang, mode, attempts: rows.length });
    } catch {
      showToast(ui.copiedMsg);
    }
  };

  const updateSetting = (patch: Partial<SettingsState>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      safeWriteJson(settingsKey, next);
      return next;
    });
  };

  const tileColorClass = (state: TileState, hasLetter: boolean): string => {
    if (state === 'correct') {
      return settings.highContrast
        ? 'bg-orange-500 border-orange-500 text-white'
        : 'bg-emerald-700 border-emerald-700 text-white';
    }
    if (state === 'present') {
      return settings.highContrast
        ? 'bg-sky-500 border-sky-500 text-white'
        : 'bg-amber-500 border-amber-500 text-white';
    }
    if (state === 'absent') {
      return settings.darkBoard
        ? 'bg-slate-700 border-slate-700 text-slate-100'
        : 'bg-slate-500 border-slate-500 text-white';
    }
    if (hasLetter) {
      return settings.darkBoard
        ? 'bg-slate-800 border-slate-400 text-white scale-[1.03]'
        : 'bg-white border-slate-900 text-slate-900 scale-[1.03]';
    }
    return settings.darkBoard
      ? 'bg-slate-900 border-slate-700 text-slate-100'
      : 'bg-white border-slate-300 text-slate-900';
  };

  const keyBgClass = (key: string): string => {
    if (key === 'ENTER') {
      return 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-700';
    }
    if (key === 'DEL') {
      return settings.darkBoard
        ? 'bg-slate-700 hover:bg-slate-600 text-slate-100 border-slate-600'
        : 'bg-slate-200 hover:bg-slate-300 text-slate-800 border-slate-300';
    }
    const st = keyStatuses[key];
    if (st === 'correct') {
      return settings.highContrast
        ? 'bg-orange-500 text-white border-orange-600'
        : 'bg-emerald-700 text-white border-emerald-700';
    }
    if (st === 'present') {
      return settings.highContrast
        ? 'bg-sky-500 text-white border-sky-600'
        : 'bg-amber-500 text-white border-amber-500';
    }
    if (st === 'absent') {
      return settings.darkBoard
        ? 'bg-slate-800 text-slate-400 border-slate-700'
        : 'bg-slate-400 text-white border-slate-400';
    }
    return settings.darkBoard
      ? 'bg-slate-700 hover:bg-slate-600 text-slate-100 border-slate-600'
      : 'bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-200';
  };

  const keyboardRows = settings.azerty ? AZERTY_ROWS : QWERTY_ROWS;
  const winPct = stats.played > 0 ? Math.round((stats.wins / stats.played) * 100) : 0;
  const maxDistVal = Math.max(1, ...stats.distribution);

  return (
    <div
      class={`wordle-shell rounded-xl border p-4 sm:p-6 my-5 transition-colors ${
        settings.darkBoard
          ? 'bg-slate-900 border-slate-700 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      <style>{`
        @keyframes wordleShake {
          0%, 100% { transform: translateX(0); }
          20%, 60% { transform: translateX(-5px); }
          40%, 80% { transform: translateX(5px); }
        }
        @keyframes wordleFlip {
          0% { transform: rotateX(0deg); }
          50% { transform: rotateX(85deg); }
          100% { transform: rotateX(0deg); }
        }
        .wordle-shake { animation: wordleShake 0.38s ease-in-out; }
        .wordle-flip { animation: wordleFlip 0.45s ease-in-out; }
      `}</style>

      {/* Compact Utility Bar: Mode Toggle + Puzzle Info + Stats + Settings */}
      <div
        class={`flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b ${
          settings.darkBoard ? 'border-slate-700' : 'border-slate-200'
        }`}
      >
        <div class="inline-flex rounded-lg p-0.5 bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={switchToDaily}
            class={`px-3 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer ${
              mode === 'daily'
                ? 'bg-white text-emerald-800 border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {ui.dailyLabel} #{puzzleNumber}
          </button>
          <button
            type="button"
            onClick={() => startUnlimitedRound()}
            class={`px-3 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer ${
              mode === 'unlimited'
                ? 'bg-white text-emerald-800 border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {ui.unlimitedLabel}
          </button>
        </div>

        <div class="flex items-center gap-2 text-xs">
          <span class={settings.darkBoard ? 'text-slate-300 font-mono' : 'text-slate-500 font-mono'}>
            {mode === 'daily' ? `${puzzleDate} UTC` : ui.unlimitedLabel}
          </span>
          <button
            type="button"
            onClick={() => setOpenModal('stats')}
            aria-label={ui.statsBtn}
            class={`px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer transition ${
              settings.darkBoard
                ? 'bg-slate-800 border-slate-700 text-slate-100 hover:bg-slate-700'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {ui.statsBtn}
          </button>
          <button
            type="button"
            onClick={() => setOpenModal('settings')}
            aria-label={ui.settingsBtn}
            class={`px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer transition ${
              settings.darkBoard
                ? 'bg-slate-800 border-slate-700 text-slate-100 hover:bg-slate-700'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {ui.settingsBtn}
          </button>
        </div>
      </div>

      {/* Live Status Toast */}
      <div class="min-h-8 mb-3 flex items-center justify-center" aria-live="polite" role="status">
        {toast ? (
          <span class="px-3.5 py-1 rounded-md text-xs font-bold bg-slate-900 text-white border border-slate-700">
            {toast}
          </span>
        ) : mode === 'daily' && hints.generalClue && status === 'playing' ? (
          <a
            href={getWordlePath('hint', lang)}
            class="text-xs font-medium text-emerald-700 hover:underline"
          >
            {ui.hintsTitle} &rarr;
          </a>
        ) : null}
      </div>

      {/* 6x5 Wordle Grid */}
      <div
        role="grid"
        aria-label="5-letter word board"
        class="grid gap-1.5 sm:gap-2 max-w-[330px] mx-auto mb-5 select-none"
      >
        {[0, 1, 2, 3, 4, 5].map((rowIndex) => {
          const completed = rows[rowIndex];
          const isCurrent = rowIndex === rows.length && status === 'playing';
          const letters = completed
            ? completed.word.split('')
            : isCurrent
              ? currentGuess.padEnd(5, ' ').split('')
              : [' ', ' ', ' ', ' ', ' '];
          const isShaking = isCurrent && shakeRow;
          const isFlipping = revealingRowIndex === rowIndex;

          return (
            <div
              key={rowIndex}
              role="row"
              class={`grid grid-cols-5 gap-1.5 sm:gap-2 ${isShaking ? 'wordle-shake' : ''}`}
            >
              {letters.map((ch, colIdx) => {
                const char = ch.trim();
                const state: TileState = completed ? completed.states[colIdx] : 'empty';
                return (
                  <div
                    key={colIdx}
                    role="gridcell"
                    aria-label={char ? `${char} ${state}` : 'empty'}
                    class={`aspect-square flex items-center justify-center rounded-lg border-2 text-xl sm:text-2xl font-extrabold uppercase transition-all duration-150 ${tileColorClass(
                      state,
                      char.length > 0
                    )} ${isFlipping ? 'wordle-flip' : ''}`}
                    style={isFlipping ? { animationDelay: `${colIdx * 65}ms` } : undefined}
                  >
                    {char}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Game Completion Summary Card */}
      {status !== 'playing' && (
        <div
          class={`mb-5 p-4 rounded-xl border border-l-4 border-l-emerald-700 max-w-md mx-auto ${
            settings.darkBoard
              ? 'bg-slate-800 border-slate-700 text-slate-100'
              : 'bg-slate-50 border-slate-200 text-slate-900'
          }`}
        >
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span class="text-sm font-bold">
              {status === 'won' ? ui.solvedMsg : ui.failedMsg}{' '}
              {revealedWord && (
                <span class="font-mono uppercase px-2 py-0.5 rounded bg-emerald-700 text-white ml-1">
                  {revealedWord}
                </span>
              )}
            </span>
          </div>
          {answerDef && (
            <p class={`text-xs mb-1 leading-relaxed ${settings.darkBoard ? 'text-slate-300' : 'text-slate-600'}`}>
              <strong>{ui.definitionLabel}:</strong> {answerDef}
            </p>
          )}
          {answerEx && (
            <p class={`text-xs mb-3 italic ${settings.darkBoard ? 'text-slate-300' : 'text-slate-600'}`}>
              <strong>{ui.exampleLabel}:</strong> &ldquo;{answerEx}&rdquo;
            </p>
          )}
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copyShareGrid}
              class="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer transition"
            >
              {ui.shareBtn}
            </button>
            <button
              type="button"
              onClick={() => startUnlimitedRound()}
              class={`px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition ${
                settings.darkBoard
                  ? 'bg-slate-700 border-slate-600 text-white hover:bg-slate-600'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
              }`}
            >
              {ui.newGameBtn} ({ui.unlimitedLabel})
            </button>
          </div>
        </div>
      )}

      {/* Responsive On-Screen Keyboard (Zero Mobile Horizontal Overflow) */}
      <div class="max-w-[500px] mx-auto space-y-1.5 select-none" aria-label="On-screen keyboard">
        {keyboardRows.map((kRow, rIdx) => (
          <div key={rIdx} class="flex justify-center gap-1 sm:gap-1.5">
            {kRow.map((k) => {
              const isAction = k === 'ENTER' || k === 'DEL';
              const label = k === 'ENTER' ? ui.enterKey : k === 'DEL' ? ui.backspaceKey : k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleKeyAction(k)}
                  aria-label={label}
                  class={`h-11 sm:h-12 rounded-lg border font-bold text-xs sm:text-sm transition active:scale-95 cursor-pointer flex items-center justify-center ${
                    isAction ? 'px-2 sm:px-3 min-w-[46px] sm:min-w-[60px] text-[11px]' : 'flex-1 max-w-[44px]'
                  } ${keyBgClass(k)}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Stats & Personal Game History Modal */}
      {openModal === 'stats' && (
        <div
          class="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={ui.statsBtn}
        >
          <div class="bg-white text-slate-900 border border-slate-200 rounded-xl p-5 sm:p-6 max-w-md w-full max-h-[88vh] overflow-y-auto">
            <div class="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
              <h3 class="text-base font-bold">{ui.statsBtn}</h3>
              <button
                type="button"
                onClick={() => setOpenModal('none')}
                class="px-2.5 py-1 text-xs font-semibold rounded border border-slate-200 hover:bg-slate-100 cursor-pointer"
              >
                {ui.closeLabel}
              </button>
            </div>

            <div class="grid grid-cols-4 gap-2 text-center mb-5">
              <div class="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div class="text-xl font-extrabold font-mono">{stats.played}</div>
                <div class="text-[11px] text-slate-500 font-semibold">{ui.playedLabel}</div>
              </div>
              <div class="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div class="text-xl font-extrabold font-mono">{winPct}%</div>
                <div class="text-[11px] text-slate-500 font-semibold">{ui.winPctLabel}</div>
              </div>
              <div class="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div class="text-xl font-extrabold font-mono">{stats.currentStreak}</div>
                <div class="text-[11px] text-slate-500 font-semibold">{ui.streakLabel}</div>
              </div>
              <div class="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div class="text-xl font-extrabold font-mono">{stats.maxStreak}</div>
                <div class="text-[11px] text-slate-500 font-semibold">{ui.maxStreakLabel}</div>
              </div>
            </div>

            <h4 class="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              {ui.distributionTitle}
            </h4>
            <div class="space-y-1.5 mb-5">
              {stats.distribution.map((count, idx) => (
                <div key={idx} class="flex items-center gap-2 text-xs font-mono">
                  <span class="w-4 font-bold text-slate-700">{idx + 1}</span>
                  <div class="flex-1 bg-slate-100 rounded overflow-hidden">
                    <div
                      class="bg-emerald-700 text-white text-[11px] font-bold px-2 py-0.5 rounded"
                      style={{ width: `${Math.max(8, Math.round((count / maxDistVal) * 100))}%` }}
                    >
                      {count}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <h4 class="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              {ui.historyTitle}
            </h4>
            {stats.history.length === 0 ? (
              <p class="text-xs text-slate-500">{ui.noHistory}</p>
            ) : (
              <ul class="divide-y divide-slate-100 text-xs">
                {stats.history.slice(0, 8).map((item, idx) => (
                  <li key={idx} class="py-1.5 flex items-center justify-between gap-2">
                    <span class="font-mono text-slate-600">{item.date}</span>
                    <span class="font-bold text-slate-900">{item.word}</span>
                    <span class={item.won ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                      {item.won ? `${item.attempts}/6` : 'X/6'} ({item.mode})
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {openModal === 'settings' && (
        <div
          class="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={ui.settingsBtn}
        >
          <div class="bg-white text-slate-900 border border-slate-200 rounded-xl p-5 sm:p-6 max-w-sm w-full">
            <div class="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
              <h3 class="text-base font-bold">{ui.settingsBtn}</h3>
              <button
                type="button"
                onClick={() => setOpenModal('none')}
                class="px-2.5 py-1 text-xs font-semibold rounded border border-slate-200 hover:bg-slate-100 cursor-pointer"
              >
                {ui.closeLabel}
              </button>
            </div>

            <div class="space-y-4 text-sm">
              <label class="flex items-start justify-between gap-3 cursor-pointer">
                <div>
                  <div class="font-semibold text-slate-900">{ui.darkBoardLabel}</div>
                  <div class="text-xs text-slate-500">{ui.darkBoardDesc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.darkBoard}
                  onChange={(e) => updateSetting({ darkBoard: (e.target as HTMLInputElement).checked })}
                  class="mt-1 h-4 w-4 accent-emerald-700"
                />
              </label>

              <label class="flex items-start justify-between gap-3 cursor-pointer">
                <div>
                  <div class="font-semibold text-slate-900">{ui.highContrastLabel}</div>
                  <div class="text-xs text-slate-500">{ui.highContrastDesc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.highContrast}
                  onChange={(e) =>
                    updateSetting({ highContrast: (e.target as HTMLInputElement).checked })
                  }
                  class="mt-1 h-4 w-4 accent-emerald-700"
                />
              </label>

              <label class="flex items-start justify-between gap-3 cursor-pointer">
                <div>
                  <div class="font-semibold text-slate-900">{ui.hardModeLabel}</div>
                  <div class="text-xs text-slate-500">{ui.hardModeDesc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.hardMode}
                  onChange={(e) => updateSetting({ hardMode: (e.target as HTMLInputElement).checked })}
                  class="mt-1 h-4 w-4 accent-emerald-700"
                />
              </label>

              <label class="flex items-center justify-between gap-3 cursor-pointer pt-2 border-t border-slate-100">
                <span class="font-semibold text-slate-900">{ui.azertyLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.azerty}
                  onChange={(e) => updateSetting({ azerty: (e.target as HTMLInputElement).checked })}
                  class="h-4 w-4 accent-emerald-700"
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
