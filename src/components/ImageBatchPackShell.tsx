import { useState, useRef, useEffect, useMemo } from 'preact/hooks';
import { zipSync } from 'fflate';
import { formatOutputFileName, injectJpeg300DpiAndPad, parseSkuCsv } from '../utils/image-pack-math';

export type PackPresetId = 'shopify' | '3000' | 'kb' | 'increase-kb' | '4x6';
export type FitMode = 'contain' | 'cover' | 'original';
export type OutputFormat = 'jpg' | 'webp' | 'png';

interface ImageBatchPackShellProps {
  toolId: string;
  toolName: string;
}

interface PackPresetConfig {
  id: PackPresetId;
  tabLabel: string;
  width: number;
  height: number;
  fit: FitMode;
  padColor: '#ffffff' | '#000000' | 'transparent';
  format: OutputFormat;
  quality: number;
  targetMaxKb: number;
  targetMinKb: number;
  sheetCopies: 2 | 4 | 6;
  dpi300: boolean;
}

const PACK_PRESETS: Record<PackPresetId, PackPresetConfig> = {
  shopify: {
    id: 'shopify',
    tabLabel: 'Shopify 2048×2048',
    width: 2048,
    height: 2048,
    fit: 'contain',
    padColor: '#ffffff',
    format: 'webp',
    quality: 82,
    targetMaxKb: 0,
    targetMinKb: 0,
    sheetCopies: 4,
    dpi300: false,
  },
  '3000': {
    id: '3000',
    tabLabel: '3000×3000 Artwork',
    width: 3000,
    height: 3000,
    fit: 'contain',
    padColor: '#ffffff',
    format: 'jpg',
    quality: 92,
    targetMaxKb: 0,
    targetMinKb: 0,
    sheetCopies: 4,
    dpi300: true,
  },
  kb: {
    id: 'kb',
    tabLabel: 'Exact KB Reducer',
    width: 0,
    height: 0,
    fit: 'original',
    padColor: '#ffffff',
    format: 'jpg',
    quality: 85,
    targetMaxKb: 100,
    targetMinKb: 0,
    sheetCopies: 4,
    dpi300: false,
  },
  'increase-kb': {
    id: 'increase-kb',
    tabLabel: 'Increase Size (KB)',
    width: 0,
    height: 0,
    fit: 'original',
    padColor: '#ffffff',
    format: 'jpg',
    quality: 94,
    targetMaxKb: 0,
    targetMinKb: 100,
    sheetCopies: 4,
    dpi300: true,
  },
  '4x6': {
    id: '4x6',
    tabLabel: '2×2 → 4×6 Sheet',
    width: 600,
    height: 600,
    fit: 'cover',
    padColor: '#ffffff',
    format: 'jpg',
    quality: 95,
    targetMaxKb: 0,
    targetMinKb: 0,
    sheetCopies: 4,
    dpi300: true,
  },
};

function toolIdToPreset(toolId: string): PackPresetId {
  if (toolId === '3000x3000-image-converter') return '3000';
  if (toolId === 'bulk-image-reducer') return 'kb';
  if (toolId === '2x2-to-4x6-photo-converter') return '4x6';
  if (toolId === 'increase-image-size-kb') return 'increase-kb';
  return 'shopify';
}

interface PackQueueItem {
  id: string;
  file: File;
  originalSize: number;
  newSize?: number;
  width?: number;
  height?: number;
  status: 'idle' | 'processing' | 'done' | 'error';
  outputName: string;
  resultBlob?: Blob;
  resultUrl?: string;
  sheetBlob?: Blob;
  sheetUrl?: string;
  thumbUrl?: string;
  errorMessage?: string;
}

export default function ImageBatchPackShell({ toolId, toolName }: ImageBatchPackShellProps) {
  const initialPreset = toolIdToPreset(toolId);
  const cfg0 = PACK_PRESETS[initialPreset];

  const [preset, setPreset] = useState<PackPresetId>(initialPreset);
  const [targetW, setTargetW] = useState<number>(cfg0.width);
  const [targetH, setTargetH] = useState<number>(cfg0.height);
  const [fitMode, setFitMode] = useState<FitMode>(cfg0.fit);
  const [padColor, setPadColor] = useState<'#ffffff' | '#000000' | 'transparent'>(cfg0.padColor);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>(cfg0.format);
  const [quality, setQuality] = useState<number>(cfg0.quality);
  const [targetMaxKb, setTargetMaxKb] = useState<number>(cfg0.targetMaxKb);
  const [targetMinKb, setTargetMinKb] = useState<number>(cfg0.targetMinKb);
  const [sheetCopies, setSheetCopies] = useState<2 | 4 | 6>(cfg0.sheetCopies);
  const [embed300Dpi, setEmbed300Dpi] = useState<boolean>(cfg0.dpi300);

  const [renamePattern, setRenamePattern] = useState<string>(
    initialPreset === 'shopify' ? '{SKU}-{INDEX}' : '{NAME}'
  );
  const [skuMap, setSkuMap] = useState<Record<string, string>>({});
  const [csvCount, setCsvCount] = useState<number>(0);

  const [items, setItems] = useState<PackQueueItem[]>([]);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [batchNotice, setBatchNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const applyPreset = (nextId: PackPresetId) => {
    const p = PACK_PRESETS[nextId];
    setPreset(nextId);
    setTargetW(p.width);
    setTargetH(p.height);
    setFitMode(p.fit);
    setPadColor(p.padColor);
    setOutputFormat(p.format);
    setQuality(p.quality);
    setTargetMaxKb(p.targetMaxKb);
    setTargetMinKb(p.targetMinKb);
    setSheetCopies(p.sheetCopies);
    setEmbed300Dpi(p.dpi300);
    setRenamePattern(nextId === 'shopify' ? '{SKU}-{INDEX}' : '{NAME}');
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.search) return;
    const param = new URLSearchParams(window.location.search).get('preset') as PackPresetId | null;
    if (param && param in PACK_PRESETS) {
      applyPreset(param);
    }
  }, []);

  const formatBytes = (bytes: number): string => {
    if (bytes <= 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleFiles = (incoming: File[]) => {
    setBatchNotice(null);
    const baseIndex = items.length;
    const added: PackQueueItem[] = incoming.map((file, i) => {
      const valid =
        file.size > 0 &&
        (file.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|bmp|jfif)$/i.test(file.name));
      const ext = preset === 'increase-kb' || preset === '4x6' ? 'jpg' : outputFormat;
      const skuOverride = skuMap[file.name.toLowerCase()];
      const outputName = formatOutputFileName({
        pattern: renamePattern,
        skuOverride,
        originalName: file.name,
        index: baseIndex + i + 1,
        ext,
      });

      if (!valid) {
        return {
          id: `${Date.now()}-${i}-${file.name}`,
          file,
          originalSize: file.size,
          status: 'error',
          outputName,
          errorMessage: file.size === 0 ? 'File is empty (0 bytes).' : 'Unsupported image type. Use JPG, PNG, WebP, AVIF, or BMP.',
        };
      }
      return {
        id: `${Date.now()}-${i}-${file.name}`,
        file,
        originalSize: file.size,
        status: 'idle',
        outputName,
        thumbUrl: URL.createObjectURL(file),
      };
    });
    setItems((prev) => [...prev, ...added]);
  };

  const handleCsvUpload = async (file: File) => {
    const text = await file.text();
    const map = parseSkuCsv(text);
    const keys = Object.keys(map);
    setSkuMap(map);
    setCsvCount(keys.length);
    setItems((prev) =>
      prev.map((item, idx) => ({
        ...item,
        outputName: formatOutputFileName({
          pattern: renamePattern,
          skuOverride: map[item.file.name.toLowerCase()],
          originalName: item.file.name,
          index: idx + 1,
          ext: preset === 'increase-kb' || preset === '4x6' ? 'jpg' : outputFormat,
        }),
      }))
    );
  };

  const build4x6Sheet = async (tileCanvas: HTMLCanvasElement, copies: 2 | 4 | 6): Promise<Blob | null> => {
    const sheet = document.createElement('canvas');
    sheet.width = 1800;
    sheet.height = 1200;
    const ctx = sheet.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1800, 1200);
    const cols = copies === 2 ? 2 : copies === 4 ? 2 : 3;
    const rows = copies === 2 ? 1 : 2;
    const gapX = copies === 2 ? 180 : copies === 4 ? 180 : 0;
    const gapY = copies === 2 ? 0 : 0;
    const startX = Math.round((1800 - cols * 600 - (cols - 1) * gapX) / 2);
    const startY = Math.round((1200 - rows * 600 - (rows - 1) * gapY) / 2);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dx = startX + c * (600 + gapX);
        const dy = startY + r * (600 + gapY);
        ctx.drawImage(tileCanvas, dx, dy, 600, 600);
        ctx.save();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.strokeRect(dx, dy, 600, 600);
        ctx.restore();
      }
    }

    const rawBlob: Blob | null = await new Promise((res) => sheet.toBlob((b) => res(b), 'image/jpeg', 0.95));
    if (!rawBlob) return null;
    const bytes = new Uint8Array(await rawBlob.arrayBuffer());
    const dpiBytes = injectJpeg300DpiAndPad({ jpegBytes: bytes, inject300Dpi: true });
    return new Blob([dpiBytes.buffer as ArrayBuffer], { type: 'image/jpeg' });
  };

  const processSingle = async (item: PackQueueItem): Promise<PackQueueItem> => {
    let url = '';
    try {
      const img = new Image();
      url = URL.createObjectURL(item.file);
      await new Promise((resolve, reject) => {
        img.onload = () => resolve(true);
        img.onerror = () => reject(new Error('Could not decode image in browser.'));
        img.src = url;
      });
      URL.revokeObjectURL(url);
      url = '';

      const origW = img.naturalWidth || img.width;
      const origH = img.naturalHeight || img.height;
      const outW = fitMode === 'original' || targetW <= 0 ? origW : targetW;
      const outH = fitMode === 'original' || targetH <= 0 ? origH : targetH;

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const activeExt: OutputFormat =
        preset === 'increase-kb' || preset === '4x6' ? 'jpg' : outputFormat;
      const mime =
        activeExt === 'png' ? 'image/png' : activeExt === 'webp' ? 'image/webp' : 'image/jpeg';

      if (activeExt === 'jpg' || padColor !== 'transparent') {
        ctx.fillStyle = padColor === 'transparent' ? '#ffffff' : padColor;
        ctx.fillRect(0, 0, outW, outH);
      }

      if (fitMode === 'original' || (outW === origW && outH === origH)) {
        ctx.drawImage(img, 0, 0, outW, outH);
      } else if (fitMode === 'contain') {
        const scale = Math.min(outW / origW, outH / origH);
        const dw = Math.round(origW * scale);
        const dh = Math.round(origH * scale);
        ctx.drawImage(img, 0, 0, origW, origH, Math.round((outW - dw) / 2), Math.round((outH - dh) / 2), dw, dh);
      } else {
        const scale = Math.max(outW / origW, outH / origH);
        const sw = Math.round(outW / scale);
        const sh = Math.round(outH / scale);
        const sx = Math.max(0, Math.round((origW - sw) / 2));
        const sy = Math.max(0, Math.round((origH - sh) * 0.35));
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
      }

      let finalBlob: Blob | null = null;

      if (preset === 'kb' && targetMaxKb > 0 && activeExt !== 'png') {
        const maxBytes = targetMaxKb * 1024;
        let lo = 0.08;
        let hi = 0.95;
        for (let pass = 0; pass < 9; pass++) {
          const mid = (lo + hi) / 2;
          const b: Blob | null = await new Promise((res) => canvas.toBlob((blob) => res(blob), mime, mid));
          if (!b) break;
          if (b.size <= maxBytes) {
            finalBlob = b;
            lo = mid;
          } else {
            hi = mid;
          }
        }
        if (!finalBlob || finalBlob.size > maxBytes) {
          for (let scale = 0.85; scale >= 0.25; scale -= 0.15) {
            const c2 = document.createElement('canvas');
            c2.width = Math.max(1, Math.round(outW * scale));
            c2.height = Math.max(1, Math.round(outH * scale));
            const ctx2 = c2.getContext('2d');
            if (!ctx2) break;
            ctx2.drawImage(canvas, 0, 0, c2.width, c2.height);
            const b: Blob | null = await new Promise((res) => c2.toBlob((blob) => res(blob), mime, 0.72));
            if (b && (!finalBlob || b.size < finalBlob.size)) {
              finalBlob = b;
            }
            if (b && b.size <= maxBytes) break;
          }
        }
      } else {
        finalBlob = await new Promise((res) =>
          canvas.toBlob((b) => res(b), mime, activeExt === 'png' ? undefined : quality / 100)
        );
      }

      if (!finalBlob) throw new Error('Image export failed.');

      if (activeExt === 'jpg' && (embed300Dpi || (preset === 'increase-kb' && targetMinKb > 0))) {
        const bytes = new Uint8Array(await finalBlob.arrayBuffer());
        const updated = injectJpeg300DpiAndPad({
          jpegBytes: bytes,
          inject300Dpi: embed300Dpi,
          targetMinBytes: preset === 'increase-kb' ? targetMinKb * 1024 : 0,
        });
        finalBlob = new Blob([updated.buffer as ArrayBuffer], { type: 'image/jpeg' });
      }

      let sheetBlob: Blob | undefined;
      let sheetUrl: string | undefined;
      if (preset === '4x6') {
        const sb = await build4x6Sheet(canvas, sheetCopies);
        if (sb) {
          sheetBlob = sb;
          sheetUrl = URL.createObjectURL(sb);
        }
      }

      const nextName = item.outputName.replace(/\.[^/.]+$/, '') + `.${activeExt}`;
      if (item.resultUrl) URL.revokeObjectURL(item.resultUrl);
      if (item.sheetUrl) URL.revokeObjectURL(item.sheetUrl);

      return {
        ...item,
        status: 'done',
        width: outW,
        height: outH,
        newSize: finalBlob.size,
        outputName: nextName,
        resultBlob: finalBlob,
        resultUrl: URL.createObjectURL(finalBlob),
        sheetBlob,
        sheetUrl,
      };
    } catch (err: any) {
      if (url) URL.revokeObjectURL(url);
      return {
        ...item,
        status: 'error',
        errorMessage: err?.message || 'Processing failed.',
      };
    }
  };

  const runBatch = async () => {
    if (items.length === 0 || isProcessing) return;
    setIsProcessing(true);
    setBatchNotice(null);
    const updated: PackQueueItem[] = [];
    for (const item of items) {
      updated.push(item.status === 'error' && item.originalSize === 0 ? item : await processSingle(item));
    }
    setItems(updated);
    setIsProcessing(false);
    const doneCount = updated.filter((i) => i.status === 'done').length;
    setBatchNotice(`Processed ${doneCount} ${doneCount === 1 ? 'image' : 'images'} locally in browser memory.`);
  };

  const downloadZip = async () => {
    const ready = items.filter((i) => i.status === 'done' && i.resultBlob);
    if (ready.length === 0) return;
    const filesObj: Record<string, Uint8Array> = {};
    for (let i = 0; i < ready.length; i++) {
      const it = ready[i];
      const name = filesObj[it.outputName] ? `${i + 1}-${it.outputName}` : it.outputName;
      filesObj[name] = new Uint8Array(await it.resultBlob!.arrayBuffer());
    }
    const zipped = zipSync(filesObj);
    const blob = new Blob([zipped.buffer as ArrayBuffer], { type: 'application/zip' });
    const zipUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = zipUrl;
    a.download = `zixtool-${preset}-batch.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(zipUrl), 1500);
  };

  const readyCount = useMemo(() => items.filter((i) => i.status === 'done').length, [items]);

  return (
    <div class="pack-shell bg-white border border-slate-200 rounded-xl p-5 sm:p-7 my-6 space-y-5">
      {/* Header Privacy & Preset Switcher */}
      <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
        <div class="flex flex-wrap gap-1.5" role="group" aria-label="Preset modes">
          {(Object.keys(PACK_PRESETS) as PackPresetId[]).map((key) => {
            const p = PACK_PRESETS[key];
            const active = preset === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => applyPreset(key)}
                class={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {p.tabLabel}
              </button>
            );
          })}
        </div>

        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          <span class="w-2 h-2 rounded-full bg-emerald-600" aria-hidden="true"></span>
          <span>100% Private — Files never leave your browser.</span>
        </span>
      </div>

      {/* Mode Controls */}
      <div class="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div>
          <label for="pack-fit-mode" class="block font-bold text-slate-700 mb-1">Fit Mode</label>
          <select
            id="pack-fit-mode"
            value={fitMode}
            onChange={(e) => setFitMode((e.target as HTMLSelectElement).value as FitMode)}
            class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800 cursor-pointer"
          >
            <option value="contain">Contain + Pad (No Crop)</option>
            <option value="cover">Cover (Center Crop)</option>
            <option value="original">Original Aspect Ratio</option>
          </select>
        </div>

        <div>
          <label for="pack-format" class="block font-bold text-slate-700 mb-1">Output Format</label>
          <select
            id="pack-format"
            value={preset === 'increase-kb' || preset === '4x6' ? 'jpg' : outputFormat}
            disabled={preset === 'increase-kb' || preset === '4x6'}
            onChange={(e) => setOutputFormat((e.target as HTMLSelectElement).value as OutputFormat)}
            class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800 cursor-pointer"
          >
            <option value="webp">WebP (Smallest Web)</option>
            <option value="jpg">JPG (Universal)</option>
            <option value="png">PNG (Lossless)</option>
          </select>
        </div>

        {preset === 'kb' ? (
          <div>
            <label for="pack-max-kb" class="block font-bold text-slate-700 mb-1">Target Max Size (KB)</label>
            <div class="flex gap-1">
              {[20, 50, 100, 200, 500].map((kb) => (
                <button
                  key={kb}
                  type="button"
                  onClick={() => setTargetMaxKb(kb)}
                  class={`flex-1 py-2 rounded-lg font-bold border cursor-pointer ${
                    targetMaxKb === kb ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {kb}
                </button>
              ))}
            </div>
            <input
              id="pack-max-kb"
              type="number"
              min="5"
              max="5000"
              value={targetMaxKb}
              onInput={(e) => setTargetMaxKb(Math.max(5, parseInt((e.target as HTMLInputElement).value || '100', 10)))}
              class="mt-1.5 w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono"
            />
          </div>
        ) : preset === 'increase-kb' ? (
          <div>
            <label for="pack-min-kb" class="block font-bold text-slate-700 mb-1">Target Minimum KB</label>
            <div class="flex gap-1">
              {[50, 100, 200, 500].map((kb) => (
                <button
                  key={kb}
                  type="button"
                  onClick={() => setTargetMinKb(kb)}
                  class={`flex-1 py-2 rounded-lg font-bold border cursor-pointer ${
                    targetMinKb === kb ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {kb}
                </button>
              ))}
            </div>
            <input
              id="pack-min-kb"
              type="number"
              min="10"
              max="10240"
              value={targetMinKb}
              onInput={(e) => setTargetMinKb(Math.max(10, parseInt((e.target as HTMLInputElement).value || '100', 10)))}
              class="mt-1.5 w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono"
            />
          </div>
        ) : preset === '4x6' ? (
          <div>
            <label for="pack-sheet-copies" class="block font-bold text-slate-700 mb-1">4×6 Print Sheet Tiles (2×2&quot;)</label>
            <select
              id="pack-sheet-copies"
              value={String(sheetCopies)}
              onChange={(e) => setSheetCopies(Number((e.target as HTMLSelectElement).value) as 2 | 4 | 6)}
              class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800 cursor-pointer"
            >
              <option value="2">2 Copies (1800×1200px Sheet)</option>
              <option value="4">4 Copies (1800×1200px Sheet)</option>
              <option value="6">6 Copies (1800×1200px Sheet)</option>
            </select>
          </div>
        ) : (
          <div>
            <label for="pack-width" class="block font-bold text-slate-700 mb-1">Dimensions (W × H px)</label>
            <div class="flex items-center gap-1.5">
              <input
                id="pack-width"
                aria-label="Output width in pixels"
                type="number"
                min="64"
                max="6000"
                value={targetW}
                onInput={(e) => setTargetW(Math.max(64, parseInt((e.target as HTMLInputElement).value || '2048', 10)))}
                class="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white font-mono"
              />
              <span class="font-bold text-slate-500">×</span>
              <input
                id="pack-height"
                aria-label="Output height in pixels"
                type="number"
                min="64"
                max="6000"
                value={targetH}
                onInput={(e) => setTargetH(Math.max(64, parseInt((e.target as HTMLInputElement).value || '2048', 10)))}
                class="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white font-mono"
              />
            </div>
          </div>
        )}

        <div>
          <label class="block font-bold text-slate-700 mb-1">Pad / Margin Swatch &amp; Quality</label>
          <div class="flex items-center gap-2">
            <div class="flex items-center gap-1" role="group" aria-label="Padding background color">
              {[
                { val: '#ffffff', label: 'White', cls: 'bg-white border-slate-300' },
                { val: '#000000', label: 'Black', cls: 'bg-slate-900 border-slate-900' },
                { val: 'transparent', label: 'None', cls: 'bg-slate-200 border-slate-400' },
              ].map((sw) => (
                <button
                  key={sw.val}
                  type="button"
                  title={sw.label}
                  aria-label={`Pad color ${sw.label}`}
                  onClick={() => setPadColor(sw.val as any)}
                  class={`w-7 h-7 rounded-md border-2 cursor-pointer ${sw.cls} ${
                    padColor === sw.val ? 'ring-2 ring-emerald-700 ring-offset-1' : ''
                  }`}
                />
              ))}
            </div>
            <input
              aria-label="Output quality percentage"
              type="range"
              min="50"
              max="100"
              value={quality}
              onInput={(e) => setQuality(Number((e.target as HTMLInputElement).value))}
              class="flex-1 accent-emerald-700 cursor-pointer"
            />
            <span class="font-mono font-bold text-slate-800 w-9 text-right">{quality}%</span>
          </div>
        </div>
      </div>

      {/* SKU Renamer + 300 DPI Row */}
      <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-xs">
        <div class="flex flex-wrap items-center gap-2">
          <label for="pack-sku-pattern" class="font-bold text-slate-700">Filename Pattern:</label>
          <input
            id="pack-sku-pattern"
            type="text"
            value={renamePattern}
            onInput={(e) => setRenamePattern((e.target as HTMLInputElement).value)}
            placeholder="{SKU}-{INDEX}"
            class="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs w-40"
          />
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            class="hidden"
            onChange={(e) => {
              const f = (e.target as HTMLInputElement).files?.[0];
              if (f) handleCsvUpload(f);
            }}
          />
          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer"
          >
            {csvCount > 0 ? `CSV Loaded (${csvCount} SKUs)` : 'Upload SKU CSV'}
          </button>
        </div>

        <label class="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={embed300Dpi}
            onChange={(e) => setEmbed300Dpi((e.target as HTMLInputElement).checked)}
            class="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
          />
          <span>Embed 300 DPI Metadata (JPG)</span>
        </label>
      </div>

      {/* Drag & Drop Multi-File Queue */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer?.files?.length) handleFiles(Array.from(e.dataTransfer.files));
        }}
        onClick={() => fileInputRef.current?.click()}
        class={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition ${
          isDragging ? 'border-emerald-600 bg-emerald-50/50' : 'border-slate-300 hover:border-emerald-600 bg-slate-50/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          aria-label={`Select images for ${toolName}`}
          accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.bmp,.jfif"
          class="hidden"
          onChange={(e) => {
            const list = (e.target as HTMLInputElement).files;
            if (list?.length) handleFiles(Array.from(list));
          }}
        />
        <div class="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold shadow-xs transition">
          Choose Images (Batch Supported)
        </div>
        <p class="text-xs text-slate-600 mt-3">
          Drag &amp; drop JPG, PNG, WebP, AVIF, or BMP files. Unlimited batch size processed locally on your device.
        </p>
      </div>

      {/* Queue Actions & Results Table */}
      {items.length > 0 && (
        <div class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
            <span class="font-bold text-slate-800">
              {items.length} {items.length === 1 ? 'image' : 'images'} queued
              {readyCount > 0 && ` · ${readyCount} ready`}
            </span>
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={runBatch}
                disabled={isProcessing}
                class="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer disabled:opacity-60"
              >
                {isProcessing ? 'Processing...' : 'Convert All'}
              </button>
              {readyCount > 0 && (
                <button
                  type="button"
                  onClick={downloadZip}
                  class="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                >
                  Download All as ZIP
                </button>
              )}
              <button
                type="button"
                onClick={() => setItems([])}
                class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          {batchNotice && (
            <p role="status" class="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2">
              {batchNotice}
            </p>
          )}

          <div class="space-y-2.5">
            {items.map((item) => {
              const deltaPct =
                item.newSize && item.originalSize > 0
                  ? Math.round(((item.newSize - item.originalSize) / item.originalSize) * 100)
                  : 0;
              return (
                <div key={item.id} class="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div class="flex items-center gap-3 min-w-0 flex-1">
                    {item.thumbUrl && (
                      <img src={item.thumbUrl} alt="" width="48" height="48" class="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0" />
                    )}
                    <div class="min-w-0 flex-1 space-y-1">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="text-slate-500 truncate max-w-[180px]">{item.file.name}</span>
                        <span class="text-slate-400">→</span>
                        <input
                          type="text"
                          aria-label={`Output filename for ${item.file.name}`}
                          value={item.outputName}
                          onInput={(e) => {
                            const val = (e.target as HTMLInputElement).value;
                            setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, outputName: val } : x)));
                          }}
                          class="px-2 py-0.5 rounded border border-slate-300 font-mono text-xs text-slate-900 w-44"
                        />
                      </div>
                      <div class="flex flex-wrap items-center gap-2 font-mono text-slate-600">
                        <span>{formatBytes(item.originalSize)}</span>
                        {item.status === 'done' && item.newSize && (
                          <>
                            <span>→</span>
                            <strong class="text-emerald-800">{formatBytes(item.newSize)}</strong>
                            <span class="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                              {deltaPct <= 0 ? `${deltaPct}%` : `+${deltaPct}%`}
                            </span>
                            {item.width && item.height && <span>{item.width}×{item.height}px</span>}
                          </>
                        )}
                        {item.status === 'error' && <span class="text-rose-700 font-sans font-semibold">{item.errorMessage}</span>}
                      </div>
                    </div>
                  </div>

                  {item.status === 'done' && item.resultUrl && (
                    <div class="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={item.resultUrl}
                        download={item.outputName}
                        class="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                      >
                        Download
                      </a>
                      {item.sheetUrl && (
                        <a
                          href={item.sheetUrl}
                          download={`4x6-sheet-${item.outputName.replace(/\.[^/.]+$/, '')}.jpg`}
                          class="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold"
                        >
                          Download 4×6 Sheet ({sheetCopies}×)
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
