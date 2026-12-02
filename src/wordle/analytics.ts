import type { WordleLang } from './types';

export type WordleAnalyticsEvent =
  | 'wordle_game_started'
  | 'wordle_game_completed'
  | 'wordle_puzzle_solved'
  | 'wordle_hint_revealed'
  | 'wordle_answer_revealed'
  | 'wordle_solver_used'
  | 'wordle_language_switched'
  | 'wordle_result_shared';

export function trackWordleEvent(
  event: WordleAnalyticsEvent,
  params: Record<string, string | number | boolean> & { lang?: WordleLang } = {}
): void {
  if (typeof window === 'undefined') return;

  const payload = {
    ...params,
    event_category: 'wordle',
    timestamp: Date.now(),
  };

  try {
    const w = window as unknown as {
      gtag?: (...args: unknown[]) => void;
      dataLayer?: unknown[];
    };
    if (typeof w.gtag === 'function') {
      w.gtag('event', event, payload);
    } else if (Array.isArray(w.dataLayer)) {
      w.dataLayer.push({ event, ...payload });
    }
    window.dispatchEvent(new CustomEvent('zixtool:wordle', { detail: { event, ...payload } }));
  } catch {
    // Non-blocking analytics failure must never disturb gameplay
  }
}
