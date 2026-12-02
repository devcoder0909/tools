export type WordleLang = 'en' | 'fr' | 'es' | 'de' | 'pt' | 'it' | 'nl';

export type RouteKey =
  | 'home'
  | 'today'
  | 'hint'
  | 'answer'
  | 'solver'
  | 'archive'
  | 'howToPlay'
  | 'strategies'
  | 'yesterday';

export type TileState = 'correct' | 'present' | 'absent' | 'empty';

export interface ProgressiveHints {
  generalClue: string;
  categoryClue: string;
  startingLetter: string;
  vowelClue: string;
  strongClue: string;
}

export interface DifficultyBreakdown {
  score: number; // 1.0 - 5.0 algorithmic score
  label: 'Easy' | 'Moderate' | 'Challenging' | 'Expert';
  uniqueLetters: number;
  vowelCount: number;
  rareLetters: string[];
  reason: string;
}

export interface DailyPuzzleRecord {
  date: string; // YYYY-MM-DD (UTC)
  puzzleNumber: number;
  lang: WordleLang;
  word: string; // 5-letter normalized ASCII uppercase word
  displayWord?: string; // Optional accented display form (e.g. "ÉCOLE")
  category: string;
  definition: string;
  exampleSentence: string;
  strategyTip: string;
  hints: ProgressiveHints;
  difficulty: DifficultyBreakdown;
}

export type PublicDailyPuzzle = Omit<DailyPuzzleRecord, 'word' | 'displayWord'> & {
  answerLength: 5;
};

export interface SolverConstraint {
  /** Exact 5 slots: empty string or single A-Z letter */
  greens: [string, string, string, string, string];
  /**
   * Yellow letters paired with the 0-based indices where they were tested and NOT present.
   * E.g. [{ letter: 'A', excludedIndices: [0, 2] }]
   */
  yellows: { letter: string; excludedIndices: number[] }[];
  /** Gray excluded letters string (single characters) */
  grays: string;
  /** Optional 5-char pattern using ? or _ as wildcard (e.g. "S?A?E") */
  pattern?: string;
  /** Minimum distinct vowels filter (optional) */
  minVowels?: number;
}

export interface RankedWord {
  word: string;
  score: number;
  uniqueLetters: number;
  vowelCount: number;
}

export interface SolverResult {
  totalMatches: number;
  candidates: RankedWord[];
  recommendedProbes: RankedWord[];
  activeRulesSummary: string[];
}

export interface WordleGameRecord {
  date: string;
  lang: WordleLang;
  mode: 'daily' | 'unlimited';
  won: boolean;
  attempts: number;
  word: string;
  completedAt: string;
}

export interface WordleStats {
  played: number;
  wins: number;
  currentStreak: number;
  maxStreak: number;
  distribution: [number, number, number, number, number, number];
  lastCompletedDate: string | null;
  history: WordleGameRecord[];
}
