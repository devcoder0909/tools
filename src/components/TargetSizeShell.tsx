import { useState, useRef, useEffect, useMemo } from 'preact/hooks';
import { zipSync } from 'fflate';

interface TargetSizeShellProps {
  toolId: string;
  toolName: string;
  defaultTargetKb?: number;
}

interface DimensionPreset {
  id: string;
  label: string;
  width: number;
  height: number;
  defaultKb: number;
}

const PHOTO_PRESETS: DimensionPreset[] = [
  { id: 'none', label: 'Keep Original Dimensions', width: 0, height: 0, defaultKb: 200 },
  { id: 'uscis-ds160', label: 'USCIS / DS-160 Visa Portal (Max 240KB, 600×600px)', width: 600, height: 600, defaultKb: 240 },
  { id: 'passport-id-50-100', label: 'Passport / ID Renewal Upload (50KB–100KB)', width: 600, height: 600, defaultKb: 100 },
  { id: 'job-university-100', label: 'Job Application / University Portal (Max 100KB)', width: 0, height: 0, defaultKb: 100 },
  { id: 'web-email-200', label: 'Web / Email Attachment (Max 200KB)', width: 0, height: 0, defaultKb: 200 },
  { id: 'canada-visa-photo-resizer', label: 'Canada IRCC (420×540px, 240KB)', width: 420, height: 540, defaultKb: 240 },
  { id: 'uk-passport-photo-resizer', label: 'UK Passport (600×750px, 240KB)', width: 600, height: 750, defaultKb: 240 },
];

function resolveInitialPreset(toolId: string): string {
  if (PHOTO_PRESETS.some((p) => p.id === toolId)) return toolId;
  if (toolId === 'passport-photo-resizer') return 'uscis-ds160';
  return 'none';
}

interface TargetProcessedItem {
  id: string;
  file: File;
  originalSize: number;
  newSize?: number;
  qualityUsed?: number;
  width?: number;
  height?: number;
  originalWidth?: number;
  originalHeight?: number;
  status: 'idle' | 'processing' | 'done' | 'error';
  progress: number;
  resultBlob?: Blob;
  resultUrl?: string;
  resultFileName?: string;
  errorMessage?: string;
  thumbUrl?: string;
}

export default function TargetSizeShell({
  toolId,
  toolName: _toolName,
  defaultTargetKb = 200,
}: TargetSizeShellProps) {
  const [dimensionPresetId, setDimensionPresetId] = useState<string>(() => resolveInitialPreset(toolId));
  const [targetKb, setTargetKb] = useState<number>(defaultTargetKb);
  const [outputFormat, setOutputFormat] = useState<'jpg' | 'webp'>('jpg');
  const [items, setItems] = useState<TargetProcessedItem[]>([]);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isProcessingAll, setIsProcessingAll] = useState<boolean>(false);
  const [pngNotice, setPngNotice] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activePreset = useMemo(
    () => PHOTO_PRESETS.find((p) => p.id === dimensionPresetId) || PHOTO_PRESETS[0],
    [dimensionPresetId]
  );

  // Parse preset target from toolId if present
  useEffect(() => {
    const match = toolId.match(/compress-image-to-(\d+)(kb|mb)/i);
    if (match) {
      const val = parseInt(match[1], 10);
      const unit = match[2].toLowerCase();
      setTargetKb(unit === 'mb' ? val * 1024 : val);
    } else if (toolId.endsWith('-photo-resizer')) {
      const preset = PHOTO_PRESETS.find((p) => p.id === resolveInitialPreset(toolId));
      if (preset && preset.id !== 'none') {
        setDimensionPresetId(preset.id);
        setTargetKb(preset.defaultKb);
      }
    }
  }, [toolId]);

  const createThumbUrl = (file: File) => {
    return file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;
  };

  const handleFiles = (incomingFiles: File[]) => {
    let hasPng = false;
    const newItems: TargetProcessedItem[] = incomingFiles.map((file, idx) => {
      if (file.type === 'image/png') hasPng = true;
      return {
        id: `${Date.now()}-${idx}-${file.name}`,
        file,
        originalSize: file.size,
        status: 'idle',
        progress: 0,
        thumbUrl: createThumbUrl(file),
      };
    });
    if (hasPng) setPngNotice(true);
    setItems((prev) => [...prev, ...newItems]);
  };

  const onDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  const formatSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  // Binary search engine for exact target byte size
  const compressToTarget = async (
    item: TargetProcessedItem,
    maxBytes: number,
    mimeType: string,
    ext: string
  ): Promise<TargetProcessedItem> => {
    try {
      const img = new Image();
      const objectUrl = URL.createObjectURL(item.file);

      await new Promise((resolve, reject) => {
        img.onload = () => resolve(true);
        img.onerror = () => reject(new Error('Failed to load image in browser'));
        img.src = objectUrl;
      });

      const origW = img.naturalWidth || img.width;
      const origH = img.naturalHeight || img.height;
      const lockedPreset = activePreset.width > 0 && activePreset.height > 0;
      const drawW = lockedPreset ? activePreset.width : origW;
      const drawH = lockedPreset ? activePreset.height : origH;

      const canvas = document.createElement('canvas');
      canvas.width = drawW;
      canvas.height = drawH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context not available');

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      if (ext === 'jpg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, drawW, drawH);
      }
      if (lockedPreset) {
        // Cover-crop with portrait upper-center anchor (0.35 vertical bias protects tops of heads)
        const targetRatio = drawW / drawH;
        const srcRatio = origW / origH;
        let sx = 0;
        let sy = 0;
        let sw = origW;
        let sh = origH;
        if (srcRatio > targetRatio) {
          sw = Math.round(origH * targetRatio);
          sx = Math.round((origW - sw) * 0.5);
        } else if (srcRatio < targetRatio) {
          sh = Math.round(origW / targetRatio);
          sy = Math.round((origH - sh) * 0.35);
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, drawW, drawH);
      } else {
        ctx.drawImage(img, 0, 0);
      }
      URL.revokeObjectURL(objectUrl);

      // Phase 1: Quality Binary Search (10 iterations)
      let lowQ = 0.05;
      let highQ = 0.95;
      let bestBlob: Blob | null = null;
      let bestQ = 0.8;

      for (let i = 0; i < 10; i++) {
        const midQ = (lowQ + highQ) / 2;
        const blob: Blob | null = await new Promise((resolve) => {
          canvas.toBlob((b) => resolve(b), mimeType, midQ);
        });

        if (!blob) break;

        if (blob.size <= maxBytes) {
          bestBlob = blob;
          bestQ = midQ;
          lowQ = midQ;
        } else {
          highQ = midQ;
        }
      }

      let finalWidth = drawW;
      let finalHeight = drawH;

      // Phase 2: Dimension Downscaling if still over budget (preserve official dimensions when locked)
      if (!lockedPreset && (!bestBlob || bestBlob.size > maxBytes)) {
        let scale = 0.9;
        const minScale = 0.15;

        while (scale >= minScale) {
          const scaledW = Math.max(1, Math.round(origW * scale));
          const scaledH = Math.max(1, Math.round(origH * scale));

          const scaledCanvas = document.createElement('canvas');
          scaledCanvas.width = scaledW;
          scaledCanvas.height = scaledH;
          const sCtx = scaledCanvas.getContext('2d');
          if (!sCtx) break;

          sCtx.imageSmoothingEnabled = true;
          sCtx.imageSmoothingQuality = 'high';

          if (ext === 'jpg') {
            sCtx.fillStyle = '#ffffff';
            sCtx.fillRect(0, 0, scaledW, scaledH);
          }
          sCtx.drawImage(canvas, 0, 0, scaledW, scaledH);

          const candidateBlob: Blob | null = await new Promise((resolve) => {
            scaledCanvas.toBlob((b) => resolve(b), mimeType, 0.7);
          });

          if (candidateBlob && candidateBlob.size <= maxBytes) {
            bestBlob = candidateBlob;
            finalWidth = scaledW;
            finalHeight = scaledH;
            bestQ = 0.7;
            break;
          }
          scale -= 0.1;
        }
      }

      if (!bestBlob) {
        bestBlob = await new Promise((resolve, reject) => {
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export failed'))), mimeType, 0.1);
        });
      }

      const baseName = item.file.name.substring(0, item.file.name.lastIndexOf('.')) || item.file.name;
      const resultFileName = `${baseName}-${targetKb}kb.${ext}`;
      const resultUrl = URL.createObjectURL(bestBlob!);

      return {
        ...item,
        status: 'done',
        progress: 100,
        resultBlob: bestBlob!,
        resultUrl,
        resultFileName,
        newSize: bestBlob!.size,
        qualityUsed: Math.round(bestQ * 100),
        width: finalWidth,
        height: finalHeight,
        originalWidth: origW,
        originalHeight: origH,
      };
    } catch (err: any) {
      return {
        ...item,
        status: 'error',
        progress: 0,
        errorMessage: err.message || 'Compression failed',
      };
    }
  };

  const runAll = async () => {
    setIsProcessingAll(true);
    const maxBytes = targetKb * 1024;
    const mime = outputFormat === 'webp' ? 'image/webp' : 'image/jpeg';
    const ext = outputFormat;

    const updated = [...items];
    for (let i = 0; i < updated.length; i++) {
      if (updated[i].status === 'done') continue;
      updated[i] = { ...updated[i], status: 'processing', progress: 50 };
      setItems([...updated]);
      updated[i] = await compressToTarget(updated[i], maxBytes, mime, ext);
      setItems([...updated]);
    }
    setIsProcessingAll(false);
  };

  const downloadZip = () => {
    const doneItems = items.filter((i) => i.status === 'done' && i.resultBlob && i.resultFileName);
    if (doneItems.length === 0) return;

    const zipData: Record<string, Uint8Array> = {};
    const promises = doneItems.map(async (item) => {
      const buffer = await item.resultBlob!.arrayBuffer();
      zipData[item.resultFileName!] = new Uint8Array(buffer);
    });

    Promise.all(promises).then(() => {
      const zipped = zipSync(zipData);
      const blob = new Blob([zipped as any], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `compressed-${targetKb}kb.zip`;
      a.click();
      URL.revokeObjectURL(url);
    });
  };

  const clearAll = () => {
    items.forEach((item) => {
      if (item.resultUrl) URL.revokeObjectURL(item.resultUrl);
      if (item.thumbUrl) URL.revokeObjectURL(item.thumbUrl);
    });
    setItems([]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const t = prev.find((i) => i.id === id);
      if (t?.resultUrl) URL.revokeObjectURL(t.resultUrl);
      if (t?.thumbUrl) URL.revokeObjectURL(t.thumbUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const doneCount = useMemo(() => items.filter((i) => i.status === 'done').length, [items]);

  return (
    <div class="target-size-shell bg-white border border-slate-200 rounded-xl p-5 sm:p-7 my-6">
      {/* Target Size Controls Bar */}
      <div class="mb-6 p-4 sm:p-5 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center space-x-3 flex-wrap gap-2">
          <label class="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <svg class="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10" />
              <circle cx="12" cy="12" r="6" />
              <circle cx="12" cy="12" r="2" />
            </svg>
            <span>Target Size:</span>
          </label>
          <div class="flex items-center space-x-1 flex-wrap gap-1">
            {[10, 20, 30, 50, 100, 150, 200, 300, 500, 1024].map((kb) => (
              <button
                key={kb}
                type="button"
                onClick={() => setTargetKb(kb)}
                class={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  targetKb === kb
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {kb >= 1024 ? `${kb / 1024}MB` : `${kb}KB`}
              </button>
            ))}
            <div class="flex items-center ml-1">
              <input
                type="number"
                aria-label="Custom target size in KB"
                min="5"
                max="10240"
                value={targetKb}
                onChange={(e) => {
                  const val = parseInt((e.target as HTMLInputElement).value, 10);
                  if (val > 0) setTargetKb(val);
                }}
                class="w-16 px-2.5 py-1.5 text-xs font-mono font-bold border border-slate-200 rounded-l-lg bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
              <span class="px-2.5 py-1.5 text-xs bg-slate-100 border border-l-0 border-slate-200 rounded-r-lg text-slate-600 font-bold">
                KB
              </span>
            </div>
          </div>
        </div>

        <div class="flex items-center flex-wrap gap-3">
          <div class="flex items-center space-x-2">
            <label for="portal-preset-select" class="text-xs font-bold text-slate-700 uppercase tracking-wider">Portal Requirement Preset:</label>
            <select
              id="portal-preset-select"
              value={dimensionPresetId}
              onChange={(e) => {
                const id = (e.target as HTMLSelectElement).value;
                setDimensionPresetId(id);
                const found = PHOTO_PRESETS.find((p) => p.id === id);
                if (found && found.id !== 'none') {
                  const adjustedKb =
                    id === 'passport-id-50-100' && toolId === 'compress-image-to-50kb' ? 50 : found.defaultKb;
                  setTargetKb(adjustedKb);
                }
              }}
              class="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-2xs cursor-pointer max-w-full"
            >
              {PHOTO_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
          <div class="flex items-center space-x-2">
            <label for="target-output-format" class="text-xs font-bold text-slate-700 uppercase tracking-wider">Format:</label>
            <select
              id="target-output-format"
              value={outputFormat}
              onChange={(e) => setOutputFormat((e.target as HTMLSelectElement).value as any)}
              class="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-2xs cursor-pointer"
            >
              <option value="jpg">JPG (Universal format)</option>
              <option value="webp">WebP (High efficiency)</option>
            </select>
          </div>
        </div>
      </div>

      {pngNotice && (
        <div class="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-start justify-between">
          <span>
            <strong>PNG Notice:</strong> Standard PNG format uses lossless compression which cannot be dialed down to an exact byte budget without posterization. Files will be converted to high-efficiency {outputFormat.toUpperCase()} to satisfy the {targetKb}KB target.
          </span>
          <button onClick={() => setPngNotice(false)} class="text-amber-600 hover:text-amber-900 ml-2 font-bold text-sm">×</button>
        </div>
      )}

      {/* Hero Drag & Drop Zone */}
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        class={`border-2 border-dashed rounded-xl sm:rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-200 group ${
          isDragging
            ? 'border-emerald-500 bg-emerald-50/50 scale-[1.005] shadow-sm'
            : 'border-slate-300 hover:border-emerald-500 hover:bg-emerald-50/10 bg-slate-50/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          aria-label={`Upload images for ${_toolName}`}
          multiple
          accept="image/*,.heic,.heif,.webp"
          class="hidden"
          onChange={(e) => {
            const target = e.target as HTMLInputElement;
            if (target.files) handleFiles(Array.from(target.files));
          }}
        />
        <div class="max-w-md mx-auto space-y-4">
          <div
            class={`mx-auto w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center transition-all duration-300 ${
              isDragging
                ? 'bg-emerald-600 text-white scale-105 shadow-sm'
                : 'bg-emerald-50 text-emerald-600 border border-emerald-100 group-hover:scale-105 group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600'
            }`}
          >
            <svg class="w-6 h-6 sm:w-7 sm:h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
              <path stroke-linecap="round" stroke-linejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>

          <div>
            <div class="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm shadow-xs hover:shadow-sm transition-all active:scale-[0.99]">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              <span>Choose Images</span>
            </div>
            <p class="text-xs text-slate-600 mt-2.5">
              Drag &amp; drop photos or paste from clipboard (Ctrl+V)
            </p>
          </div>

          <p class="text-2xs text-slate-600 pt-0.5">
            Automatic compression to &le; {targetKb} KB per photo
          </p>
        </div>
      </div>

      {/* Files List & Results */}
      {items.length > 0 && (
        <div class="mt-8 space-y-3">
          <div class="flex items-center justify-between p-3.5 bg-slate-50/80 border border-slate-200/80 rounded-2xl">
            <div class="text-xs sm:text-sm font-bold text-slate-900">
              {items.length} {items.length === 1 ? 'image' : 'images'} selected
              {doneCount > 0 && <span class="text-emerald-700 ml-2 font-bold">({doneCount} compressed)</span>}
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                class="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition cursor-pointer"
              >
                + Add More
              </button>
              <button
                type="button"
                onClick={clearAll}
                class="px-3 py-1.5 text-xs font-semibold text-rose-600 bg-white border border-slate-200 rounded-xl hover:bg-rose-50 transition cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <div class="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {items.map((item) => {
              const savedPct =
                item.newSize && item.originalSize > item.newSize
                  ? Math.round(((item.originalSize - item.newSize) / item.originalSize) * 100)
                  : 0;

              return (
                <div
                  key={item.id}
                  class={`flex flex-col sm:flex-row sm:items-center justify-between p-3.5 border rounded-2xl bg-white gap-3 transition-all duration-200 hover:border-slate-300 hover:shadow-xs ${
                    item.status === 'done'
                      ? 'border-emerald-200 bg-emerald-50/20'
                      : item.status === 'error'
                      ? 'border-rose-200 bg-rose-50/20'
                      : 'border-slate-200'
                  }`}
                >
                  <div class="flex items-center space-x-3.5 min-w-0 flex-1">
                    {item.thumbUrl ? (
                      <div class="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0 border border-slate-200 shadow-2xs">
                        <img src={item.thumbUrl} alt="" class="w-full h-full object-cover" loading="lazy" />
                      </div>
                    ) : (
                      <span class="w-14 h-14 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center font-bold text-xs uppercase flex-shrink-0 border border-slate-200">
                        IMG
                      </span>
                    )}

                    <div class="min-w-0 flex-1">
                      <p class="text-sm font-semibold text-slate-900 truncate max-w-xs sm:max-w-md">
                        {item.file.name}
                      </p>
                      <div class="flex items-center gap-2 text-xs text-slate-500 mt-0.5 flex-wrap">
                        <span class="font-mono">{formatSize(item.originalSize)}</span>
                        <span>→</span>
                        {item.status === 'done' && item.newSize ? (
                          <span class="inline-flex items-center gap-1.5 flex-wrap">
                            <span class="font-mono font-bold text-emerald-800">{formatSize(item.newSize)}</span>
                            {savedPct > 0 && (
                              <span class="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-50 border border-emerald-200 text-emerald-800">
                                -{savedPct}%
                              </span>
                            )}
                            {item.width && item.height && (
                              <span
                                class={`px-1.5 py-0.2 rounded border text-[10px] font-mono font-semibold ${
                                  item.newSize <= targetKb * 1024
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                    : 'bg-amber-50 border-amber-200 text-amber-800'
                                }`}
                              >
                                {item.width}&times;{item.height}px &middot; {item.newSize <= targetKb * 1024 ? `<= ${targetKb}KB OK` : `> ${targetKb}KB`} &middot; {outputFormat.toUpperCase()}
                              </span>
                            )}
                            {item.qualityUsed && (
                              <span class="text-[10px] text-slate-500 font-mono">
                                ({item.qualityUsed}% Q)
                              </span>
                            )}
                          </span>
                        ) : (
                          <span class="text-xs text-slate-400">Target &le; {targetKb}KB</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center space-x-2 self-end sm:self-auto flex-shrink-0">
                    {item.status === 'processing' && (
                      <span class="text-xs font-semibold text-emerald-700 animate-pulse">Compressing...</span>
                    )}
                    {item.status === 'done' && item.resultUrl && (
                      <a
                        href={item.resultUrl}
                        download={item.resultFileName}
                        class="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs hover:shadow-sm transition-all active:scale-[0.99]"
                      >
                        <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        <span>Download</span>
                      </a>
                    )}
                    {item.status === 'error' && (
                      <span class="text-xs text-rose-600 font-semibold">{item.errorMessage}</span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      class="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer"
                      title="Remove image"
                    >
                      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Action Footer */}
          <div class="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span class="text-xs text-slate-500 font-medium">
              {doneCount > 0 ? `${doneCount} of ${items.length} compressed` : `${items.length} images ready`}
            </span>
            <div class="flex items-center gap-3 w-full sm:w-auto justify-end">
              {doneCount > 1 && (
                <button
                  type="button"
                  onClick={downloadZip}
                  class="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all active:scale-[0.99] cursor-pointer"
                >
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>Download All as ZIP</span>
                </button>
              )}
              {doneCount < items.length && (
                <button
                  type="button"
                  onClick={runAll}
                  disabled={isProcessingAll}
                  class="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs hover:shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] cursor-pointer"
                >
                  {isProcessingAll ? (
                    <>
                      <svg class="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span>Compressing...</span>
                    </>
                  ) : (
                    <>
                      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      <span>Compress All to &le; {targetKb}KB</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
