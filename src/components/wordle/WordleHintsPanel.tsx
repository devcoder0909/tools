import { useState } from 'preact/hooks';
import { trackWordleEvent } from '../../wordle/analytics';
import { WORDLE_UI } from '../../wordle/i18n-ui';
import type { ProgressiveHints, WordleLang } from '../../wordle/types';

export interface WordleHintsPanelProps {
  lang: WordleLang;
  puzzleDate: string;
  puzzleNumber: number;
  hints: ProgressiveHints;
  /** Optional explicit answer reveal block for answer/today views (kept hidden behind click) */
  answerWord?: string;
  answerDefinition?: string;
  answerExample?: string;
  difficultyLabel?: string;
  difficultyScore?: number;
  difficultyReason?: string;
  defaultRevealedHints?: number;
}

export default function WordleHintsPanel({
  lang,
  puzzleDate,
  puzzleNumber,
  hints,
  answerWord,
  answerDefinition,
  answerExample,
  difficultyLabel,
  difficultyScore,
  difficultyReason,
  defaultRevealedHints = 1,
}: WordleHintsPanelProps) {
  const ui = WORDLE_UI[lang] || WORDLE_UI.en;
  const [revealedCount, setRevealedCount] = useState<number>(defaultRevealedHints);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  const hintList = [
    hints.generalClue,
    hints.categoryClue,
    hints.startingLetter,
    hints.vowelClue,
    hints.strongClue,
  ];

  const handleRevealNext = () => {
    const next = Math.min(5, revealedCount + 1);
    setRevealedCount(next);
    trackWordleEvent('wordle_hint_revealed', { lang, hintStep: next, date: puzzleDate });
  };

  const handleRevealAll = () => {
    setRevealedCount(5);
    trackWordleEvent('wordle_hint_revealed', { lang, hintStep: 5, date: puzzleDate });
  };

  const toggleAnswer = () => {
    const next = !showAnswer;
    setShowAnswer(next);
    if (next) {
      trackWordleEvent('wordle_answer_revealed', { lang, date: puzzleDate, puzzleNumber });
    }
  };

  return (
    <div class="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 my-6 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h2 class="text-lg font-bold text-slate-900">
            {ui.hintsTitle} (#{puzzleNumber})
          </h2>
          <p class="text-xs font-mono text-slate-500">{puzzleDate} UTC</p>
        </div>

        <div class="flex items-center gap-2">
          {revealedCount < 5 && (
            <button
              type="button"
              onClick={handleRevealNext}
              class="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer transition"
            >
              {ui.revealNextHint} ({revealedCount}/5)
            </button>
          )}
          {revealedCount < 5 && (
            <button
              type="button"
              onClick={handleRevealAll}
              class="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-semibold cursor-pointer transition"
            >
              {ui.revealAllHints}
            </button>
          )}
        </div>
      </div>

      <div class="space-y-3">
        {hintList.map((text, idx) => {
          const isOpen = idx < revealedCount;
          return (
            <div
              key={idx}
              class={`p-3.5 rounded-xl border transition ${
                isOpen
                  ? 'bg-slate-50 border-slate-200 border-l-4 border-l-emerald-700'
                  : 'bg-white border-slate-200 border-dashed opacity-75'
              }`}
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-slate-800">{ui.hintStepLabels[idx]}</span>
                {!isOpen && (
                  <button
                    type="button"
                    onClick={() => {
                      setRevealedCount(Math.max(revealedCount, idx + 1));
                      trackWordleEvent('wordle_hint_revealed', {
                        lang,
                        hintStep: idx + 1,
                        date: puzzleDate,
                      });
                    }}
                    class="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    {ui.revealColBtn}
                  </button>
                )}
              </div>
              {isOpen && <p class="text-sm text-slate-700 mt-1.5 leading-relaxed">{text}</p>}
            </div>
          );
        })}
      </div>

      {answerWord && (
        <div class="pt-4 border-t border-slate-200">
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div class="text-xs font-bold uppercase tracking-wider text-slate-500">
                {ui.answerRevealTitle}
              </div>
              {showAnswer ? (
                <div class="mt-2 space-y-1.5">
                  <div class="text-2xl font-black font-mono tracking-widest text-slate-900">
                    {answerWord}
                  </div>
                  {answerDefinition && (
                    <p class="text-xs text-slate-700">
                      <strong>{ui.definitionLabel}:</strong> {answerDefinition}
                    </p>
                  )}
                  {answerExample && (
                    <p class="text-xs text-slate-600 italic">
                      <strong>{ui.exampleLabel}:</strong> &ldquo;{answerExample}&rdquo;
                    </p>
                  )}
                  {difficultyLabel && (
                    <p class="text-[11px] font-mono text-slate-500">
                      Difficulty: {difficultyLabel} ({difficultyScore}/5) &mdash; {difficultyReason}
                    </p>
                  )}
                </div>
              ) : (
                <p class="text-xs text-slate-600 mt-1">
                  Hidden behind spoiler guard until you click {ui.revealAnswerBtn}.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={toggleAnswer}
              aria-expanded={showAnswer}
              class={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition shrink-0 ${
                showAnswer
                  ? 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-100'
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
            >
              {showAnswer ? ui.hideAnswerBtn : ui.revealAnswerBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
