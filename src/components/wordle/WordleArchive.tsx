import { useMemo, useState } from 'preact/hooks';
import { WORDLE_UI } from '../../wordle/i18n-ui';
import type { WordleLang } from '../../wordle/types';

export interface ArchiveSummaryItem {
  date: string;
  puzzleNumber: number;
  word: string;
  category: string;
  definition: string;
  difficultyLabel: string;
  difficultyScore: number;
}

export interface WordleArchiveProps {
  lang: WordleLang;
  items: ArchiveSummaryItem[];
}

export default function WordleArchive({ lang, items }: WordleArchiveProps) {
  const ui = WORDLE_UI[lang] || WORDLE_UI.en;
  const [query, setQuery] = useState<string>('');
  const [tier, setTier] = useState<string>('all');
  const [revealedDates, setRevealedDates] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (tier !== 'all' && item.difficultyLabel !== tier) return false;
      if (!q) return true;
      return (
        item.date.includes(q) ||
        String(item.puzzleNumber).includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.word.toLowerCase().includes(q) ||
        item.definition.toLowerCase().includes(q)
      );
    });
  }, [items, query, tier]);

  const toggleRow = (date: string) => {
    setRevealedDates((prev) => ({ ...prev, [date]: !prev[date] }));
  };

  return (
    <div class="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 my-6 space-y-4">
      <div class="flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          aria-label={ui.archiveSearchPlaceholder}
          placeholder={ui.archiveSearchPlaceholder}
          value={query}
          onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
          class="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-emerald-700"
        />
        <select
          aria-label={ui.allDifficulties}
          value={tier}
          onChange={(e) => setTier((e.target as HTMLSelectElement).value)}
          class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
        >
          <option value="all">{ui.allDifficulties}</option>
          <option value="Easy">Easy</option>
          <option value="Moderate">Moderate</option>
          <option value="Challenging">Challenging</option>
          <option value="Expert">Expert</option>
        </select>
      </div>

      <div class="overflow-x-auto rounded-lg border border-slate-200">
        <table class="w-full text-left text-xs sm:text-sm border-collapse bg-white">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200 text-slate-800 font-bold">
              <th class="p-3">Date (UTC)</th>
              <th class="p-3">#</th>
              <th class="p-3">Category</th>
              <th class="p-3">Difficulty</th>
              <th class="p-3">Answer</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            {filtered.map((item) => {
              const isShown = Boolean(revealedDates[item.date]);
              return (
                <tr key={item.date} class="hover:bg-slate-50/70">
                  <td class="p-3 font-mono text-slate-600 whitespace-nowrap">{item.date}</td>
                  <td class="p-3 font-mono font-semibold text-slate-700">#{item.puzzleNumber}</td>
                  <td class="p-3 text-slate-700">{item.category}</td>
                  <td class="p-3 text-xs text-slate-600">
                    {item.difficultyLabel} ({item.difficultyScore}/5)
                  </td>
                  <td class="p-3">
                    {isShown ? (
                      <button
                        type="button"
                        onClick={() => toggleRow(item.date)}
                        class="font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded cursor-pointer"
                      >
                        {item.word}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleRow(item.date)}
                        class="text-xs font-semibold px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                      >
                        {ui.revealColBtn}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
