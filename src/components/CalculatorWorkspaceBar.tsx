import { useState, useEffect } from 'preact/hooks';

interface SnapshotInput {
  idx: number;
  tag: 'input' | 'select';
  type: string;
  value: string;
}

interface CalcSnapshot {
  id: string;
  summary: string;
  timestamp: number;
  inputs: SnapshotInput[];
}

const STORAGE_KEY = 'zix_calc_snapshots_v1';

function readSnapshots(toolId: string): CalcSnapshot[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Record<string, CalcSnapshot[]>;
    const list = parsed?.[toolId];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeSnapshots(toolId: string, list: CalcSnapshot[]) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = (raw ? JSON.parse(raw) : {}) as Record<string, CalcSnapshot[]>;
    parsed[toolId] = list.slice(0, 5);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
  } catch {}
}

export function CopyResultButton({
  value,
  dark = false,
}: {
  value: string;
  dark?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label="Copy calculation result"
      title={copied ? 'Copied!' : 'Copy result'}
      class={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition cursor-pointer shrink-0 ${
        copied
          ? dark
            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
            : 'bg-emerald-100 border-emerald-300 text-emerald-800'
          : dark
            ? 'bg-white/10 hover:bg-white/20 border-white/15 text-slate-200 hover:text-white'
            : 'bg-white/90 hover:bg-white border-slate-200/90 text-slate-500 hover:text-emerald-700 shadow-2xs'
      }`}
    >
      {copied ? (
        <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      ) : (
        <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      )}
    </button>
  );
}

export function WorkspaceChrome({
  toolId,
  toolName,
}: {
  toolId: string;
  toolName: string;
}) {
  const [snapshots, setSnapshots] = useState<CalcSnapshot[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setSnapshots(readSnapshots(toolId));
  }, [toolId]);

  const handleSaveSnapshot = (e: Event) => {
    const shell = (e.currentTarget as HTMLElement | null)?.closest('.calculator-shell');
    if (!shell) return;

    const kpiEl = shell.querySelector('.text-3xl, .text-4xl, .text-2xl, .text-xl');
    const summaryText = kpiEl?.textContent?.trim() || toolName;

    const inputs: SnapshotInput[] = [];
    const controls = shell.querySelectorAll('input:not([type="checkbox"]), select');
    controls.forEach((el, idx) => {
      if (el instanceof HTMLInputElement) {
        inputs.push({ idx, tag: 'input', type: el.type, value: el.value });
      } else if (el instanceof HTMLSelectElement) {
        inputs.push({ idx, tag: 'select', type: 'select', value: el.value });
      }
    });

    const entry: CalcSnapshot = {
      id: `${Date.now()}`,
      summary: summaryText.slice(0, 48),
      timestamp: Date.now(),
      inputs,
    };

    const next = [entry, ...snapshots.filter((s) => s.summary !== entry.summary)].slice(0, 5);
    setSnapshots(next);
    writeSnapshots(toolId, next);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1500);
  };

  const handleRestore = (e: Event, snap: CalcSnapshot) => {
    const shell = (e.currentTarget as HTMLElement | null)?.closest('.calculator-shell');
    if (!shell) return;
    const controls = shell.querySelectorAll('input:not([type="checkbox"]), select');
    snap.inputs.forEach((item) => {
      const target = controls[item.idx];
      if (!target) return;
      if (target instanceof HTMLInputElement) {
        target.value = item.value;
        target.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (target instanceof HTMLSelectElement) {
        target.value = item.value;
        target.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    setShowHistory(false);
  };

  const handleClear = () => {
    setSnapshots([]);
    writeSnapshots(toolId, []);
    setShowHistory(false);
  };

  return (
    <div class="mb-5 pb-3 border-b border-slate-200/80">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-semibold text-slate-700 truncate">{toolName}</span>

        <div class="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSaveSnapshot}
            class={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
              justSaved
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            <svg class="w-3 h-3 text-emerald-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
            <span>{justSaved ? 'Saved Snapshot' : 'Save Snapshot'}</span>
          </button>

          {snapshots.length > 0 && (
            <button
              type="button"
              aria-expanded={showHistory}
              onClick={() => setShowHistory((v) => !v)}
              class={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                showHistory
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <span>History</span>
              <span class={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${showHistory ? 'bg-white/20 text-white' : 'bg-white text-slate-700 border border-slate-200'}`}>
                {snapshots.length}
              </span>
            </button>
          )}
        </div>
      </div>

      {showHistory && snapshots.length > 0 && (
        <div class="mt-3 p-2.5 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-2 animate-[fadeIn_0.16s_ease-out]">
          <div class="flex items-center justify-between px-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500">Recent Saved Calculations</span>
            <button
              type="button"
              onClick={handleClear}
              class="text-[11px] font-semibold text-rose-600 hover:text-rose-800 cursor-pointer"
            >
              Clear
            </button>
          </div>
          <div class="flex flex-wrap gap-1.5">
            {snapshots.map((snap) => (
              <button
                key={snap.id}
                type="button"
                onClick={(e) => handleRestore(e, snap)}
                class="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-xs font-mono font-bold text-slate-800 hover:text-emerald-900 shadow-2xs transition cursor-pointer"
              >
                <span>{snap.summary}</span>
                <span class="text-[10px] font-sans font-normal text-slate-400">Restore</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
