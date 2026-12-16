import { useState, useMemo } from 'preact/hooks';

interface TextShellProps {
  toolId: string;
  toolName: string;
}

export default function TextShell({ toolId }: TextShellProps) {
  const [text, setText] = useState<string>(
    toolId === 'json-formatter'
      ? '{"name":"ZixTool","type":"client-side","features":["privacy","speed","zero-upload"],"active":true}'
      : 'ZixTool processes all your documents, images, and calculations entirely inside your browser. No files are uploaded to any external server.'
  );
  const [copied, setCopied] = useState<boolean>(false);
  const [wordLimit, setWordLimit] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [jsonIndent, setJsonIndent] = useState<number>(2);

  const stats = useMemo(() => {
    const raw = text.trim();
    if (!raw) {
      return {
        words: 0,
        chars: 0,
        charsNoSpaces: 0,
        sentences: 0,
        paragraphs: 0,
        readingTime: '0 min',
        speakingTime: '0 min',
      };
    }
    const words = raw.split(/\s+/).filter(Boolean).length;
    const chars = text.length;
    const charsNoSpaces = text.replace(/\s+/g, '').length;
    const sentences = (text.match(/[^.!?]+[.!?]+(\s|$)/g) || []).length || (words > 0 ? 1 : 0);
    const paragraphs = text.split(/\n+/).filter((p) => p.trim().length > 0).length;
    const readMin = Math.ceil(words / 200);
    const speakMin = Math.ceil(words / 130);

    return {
      words,
      chars,
      charsNoSpaces,
      sentences,
      paragraphs,
      readingTime: `${readMin} min${readMin > 1 ? 's' : ''}`,
      speakingTime: `${speakMin} min${speakMin > 1 ? 's' : ''}`,
    };
  }, [text]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatJson = (spaces: number) => {
    setJsonIndent(spaces);
    try {
      const parsed = JSON.parse(text);
      setText(spaces === 0 ? JSON.stringify(parsed) : JSON.stringify(parsed, null, spaces));
      setJsonError(null);
    } catch (e: any) {
      setJsonError(e.message || 'Invalid JSON syntax');
    }
  };

  const validateJson = () => {
    try {
      JSON.parse(text);
      setJsonError(null);
      alert('Valid JSON syntax!');
    } catch (e: any) {
      setJsonError(e.message || 'Invalid JSON syntax');
    }
  };

  const remaining =
    /^\d+$/.test(wordLimit) && Number.isSafeInteger(Number(wordLimit)) && Number(wordLimit) > 0
      ? Number(wordLimit) - stats.words
      : null;

  return (
    <div class="text-shell bg-white border border-slate-200 rounded-xl p-5 sm:p-7 my-6">
      {toolId === 'word-counter' && (
        <div class="space-y-6">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-center">
              <span class="block text-2xl sm:text-3xl font-extrabold text-emerald-900 tracking-tight">{stats.words}</span>
              <span class="text-2xs font-bold text-emerald-700 uppercase tracking-wider mt-0.5">Words</span>
            </div>
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
              <span class="block text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">{stats.chars}</span>
              <span class="text-2xs font-bold text-slate-500 uppercase tracking-wider mt-0.5">Characters</span>
            </div>
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
              <span class="block text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">{stats.charsNoSpaces}</span>
              <span class="text-2xs font-bold text-slate-500 uppercase tracking-wider mt-0.5">No Spaces</span>
            </div>
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
              <span class="block text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">{stats.sentences}</span>
              <span class="text-2xs font-bold text-slate-500 uppercase tracking-wider mt-0.5">Sentences</span>
            </div>
          </div>

          <div>
            <div class="flex justify-between items-center mb-2">
              <label for="counter-source" class="text-xs font-semibold text-slate-700 uppercase tracking-wider">Source Content</label>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setText('')}
                  class="text-xs font-medium text-slate-400 hover:text-rose-600 transition cursor-pointer px-2 py-1 rounded-md"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={copyToClipboard}
                  class="text-xs font-semibold text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/60 px-3 py-1 rounded-lg transition cursor-pointer"
                >
                  {copied ? '✓ Copied' : 'Copy Text'}
                </button>
              </div>
            </div>
            <textarea
              id="counter-source"
              rows={8}
              value={text}
              onInput={(e) => setText((e.target as HTMLTextAreaElement).value)}
              placeholder="Paste or type your text here for instant live analysis..."
              class="w-full p-4 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-sans text-sm leading-relaxed text-slate-900 transition"
            />
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <label for="word-limit" class="text-sm font-semibold">Word limit (optional)</label>
            <input
              id="word-limit"
              type="text"
              inputMode="numeric"
              value={wordLimit}
              class="w-28 rounded-lg border border-slate-300 px-3 py-2"
              onInput={(event) => setWordLimit(event.currentTarget.value)}
            />
            <output for="counter-source word-limit" class="text-sm">
              {remaining === null
                ? wordLimit
                  ? 'Enter a positive whole number.'
                  : ''
                : remaining === 0
                ? 'Exactly at the limit'
                : `${Math.abs(remaining)} ${Math.abs(remaining) === 1 ? 'word' : 'words'} ${
                    remaining < 0 ? 'over the limit' : 'remaining'
                  }`}
            </output>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3" aria-label="Social Media and SMS Character Limits">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-bold uppercase tracking-wider text-slate-700">Social Media, SEO &amp; SMS Limits</span>
              <span class="text-xs font-mono font-semibold text-emerald-800">
                SMS Segments: {stats.chars === 0 ? 0 : Math.ceil(stats.chars / 160)} ({160 - (stats.chars % 160 || (stats.chars > 0 ? 160 : 0))} left in segment)
              </span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {[
                { label: 'X / Twitter', max: 280 },
                { label: 'Google Meta Desc', max: 155 },
                { label: 'Instagram Caption', max: 2200 },
                { label: 'LinkedIn Post', max: 3000 },
              ].map((platform) => {
                const diff = platform.max - stats.chars;
                const pct = Math.min(100, Math.round((stats.chars / platform.max) * 100));
                const over = diff < 0;
                return (
                  <div key={platform.label} class="bg-white p-3 rounded-lg border border-slate-200/90 space-y-1.5">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-semibold text-slate-800">{platform.label}</span>
                      <span class={`font-mono font-bold ${over ? 'text-rose-700' : 'text-emerald-800'}`}>
                        {over ? `${Math.abs(diff)} over` : `${diff} left`}
                      </span>
                    </div>
                    <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        class={`h-full rounded-full transition-all ${over ? 'bg-rose-600' : pct > 85 ? 'bg-amber-500' : 'bg-emerald-600'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div class="text-2xs text-slate-600 font-mono">
                      {stats.chars} / {platform.max.toLocaleString('en-US')} chars
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between text-xs text-slate-600 gap-4 pt-3 border-t border-slate-100">
            <div class="flex items-center gap-4 flex-wrap">
              <span>Paragraphs: <strong class="text-slate-800">{stats.paragraphs}</strong></span>
              <span class="text-slate-300">&bull;</span>
              <span>Reading: <strong class="text-slate-800">{stats.readingTime}</strong></span>
              <span class="text-slate-300">&bull;</span>
              <span>Speaking: <strong class="text-slate-800">{stats.speakingTime}</strong></span>
            </div>
            <div class="text-slate-600 text-2xs font-mono">100% In-Browser Execution</div>
          </div>
        </div>
      )}

      {toolId === 'json-formatter' && (
        <div class="space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div class="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => formatJson(2)}
                class={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  jsonIndent === 2 ? 'bg-emerald-600 text-white shadow-2xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Beautify (2 Spaces)
              </button>
              <button
                type="button"
                onClick={() => formatJson(4)}
                class={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  jsonIndent === 4 ? 'bg-emerald-600 text-white shadow-2xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Beautify (4 Spaces)
              </button>
              <button
                type="button"
                onClick={() => formatJson(0)}
                class={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  jsonIndent === 0 ? 'bg-emerald-600 text-white shadow-2xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Minify (1 Line)
              </button>
              <button
                type="button"
                onClick={validateJson}
                class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
              >
                Validate JSON
              </button>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setText('')}
                class="text-xs font-medium text-slate-400 hover:text-rose-600 cursor-pointer px-2 py-1"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={copyToClipboard}
                class="text-xs font-semibold text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/60 px-3.5 py-1.5 rounded-lg transition cursor-pointer"
              >
                {copied ? '✓ Copied' : 'Copy JSON'}
              </button>
            </div>
          </div>

          {jsonError && (
            <div class="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center justify-between">
              <span><strong>JSON Error:</strong> {jsonError}</span>
              <button onClick={() => setJsonError(null)} class="text-rose-500 hover:text-rose-800 font-bold ml-2">&times;</button>
            </div>
          )}

          <div>
            <textarea
              rows={12}
              value={text}
              onInput={(e) => {
                setText((e.target as HTMLTextAreaElement).value);
                setJsonError(null);
              }}
              placeholder="Paste raw JSON here..."
              class="w-full p-4 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-xs sm:text-sm leading-relaxed bg-slate-50/50 text-slate-900 transition"
            />
          </div>

          <div class="flex justify-between items-center text-xs text-slate-500">
            <span>Size: <strong class="text-slate-700">{(new Blob([text]).size / 1024).toFixed(2)} KB</strong></span>
            <span class="text-slate-400 text-2xs font-mono">RFC 8259 Standard Syntax</span>
          </div>
        </div>
      )}
    </div>
  );
}
