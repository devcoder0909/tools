import { useState, useRef, useEffect } from 'preact/hooks';

interface PassportPhotoShellProps {
  toolId?: string;
  toolName?: string;
}

const PREVIEW_PX = 320;
const SINGLE_PX = 600;
const SHEET_W = 1800;
const SHEET_H = 1200;

const COMPLIANCE_CHECKS = [
  { id: 'bg', label: 'Plain white/off-white background' },
  { id: 'expression', label: 'Neutral expression, both eyes open' },
  { id: 'no-accessories', label: 'No glasses, hats, or shadows' },
  { id: 'recent', label: 'Taken within last 6 months' },
] as const;

export default function PassportPhotoShell({ toolName: _toolName = 'US Passport Photo Maker' }: PassportPhotoShellProps) {
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [showGuides, setShowGuides] = useState<boolean>(true);
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    bg: true,
    expression: true,
    'no-accessories': true,
    recent: true,
  });

  const checkedCount = COMPLIANCE_CHECKS.filter((c) => checklist[c.id]).length;
  const allChecked = checkedCount === COMPLIANCE_CHECKS.length;

  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const preselected = fileInputRef.current?.files?.[0];
    if (preselected) handleFile(preselected);
  }, []);

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  const computeCoverScale = (img: HTMLImageElement) => {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    return Math.max(PREVIEW_PX / w, PREVIEW_PX / h);
  };

  const clampOffset = (img: HTMLImageElement, nextX: number, nextY: number, z: number) => {
    const base = computeCoverScale(img) * z;
    const drawnW = (img.naturalWidth || img.width) * base;
    const drawnH = (img.naturalHeight || img.height) * base;
    const maxOffsetX = Math.max(0, (drawnW - PREVIEW_PX) / 2);
    const maxOffsetY = Math.max(0, (drawnH - PREVIEW_PX) / 2);
    return {
      x: Math.min(maxOffsetX, Math.max(-maxOffsetX, nextX)),
      y: Math.min(maxOffsetY, Math.max(-maxOffsetY, nextY)),
    };
  };

  const handleFile = (file: File) => {
    setErrorMsg(null);
    setDownloadStatus(null);
    if (!file || file.size === 0) {
      setErrorMsg('File is empty (0 bytes). Select a valid portrait photo.');
      return;
    }
    const validType =
      file.type.startsWith('image/') ||
      /\.(jpe?g|png|webp|avif|bmp|jfif)$/i.test(file.name);
    if (!validType) {
      setErrorMsg('Unsupported file format. Please upload a JPG, PNG, WebP, or AVIF portrait photo.');
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setObjectUrl(nextUrl);
      setImageEl(img);
      setFileName(file.name);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.onerror = () => {
      URL.revokeObjectURL(nextUrl);
      setErrorMsg('Could not decode this image file in browser. Export as JPG or PNG and try again.');
    };
    img.src = nextUrl;
  };

  const onZoomChange = (nextZoom: number) => {
    setZoom(nextZoom);
    if (imageEl) {
      setOffset((prev) => clampOffset(imageEl, prev.x, prev.y, nextZoom));
    }
  };

  const renderCropTo600Canvas = (): HTMLCanvasElement | null => {
    if (!imageEl) return null;
    const canvas = document.createElement('canvas');
    canvas.width = SINGLE_PX;
    canvas.height = SINGLE_PX;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, SINGLE_PX, SINGLE_PX);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const ratio = SINGLE_PX / PREVIEW_PX;
    const scale = computeCoverScale(imageEl) * zoom * ratio;
    const drawW = (imageEl.naturalWidth || imageEl.width) * scale;
    const drawH = (imageEl.naturalHeight || imageEl.height) * scale;
    const dx = (SINGLE_PX - drawW) / 2 + offset.x * ratio;
    const dy = (SINGLE_PX - drawH) / 2 + offset.y * ratio;

    ctx.drawImage(imageEl, dx, dy, drawW, drawH);
    return canvas;
  };

  const triggerDownload = (canvas: HTMLCanvasElement, downloadName: string, label: string) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setErrorMsg('Failed to generate JPG output.');
          return;
        }
        const dlUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = dlUrl;
        link.download = downloadName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
        setDownloadStatus(`${label} downloaded (${Math.round(blob.size / 1024)} KB)`);
      },
      'image/jpeg',
      0.95
    );
  };

  const handleDownloadSingle = () => {
    const singleCanvas = renderCropTo600Canvas();
    if (!singleCanvas) return;
    triggerDownload(singleCanvas, 'us-passport-2x2-600x600.jpg', 'Single 2×2" (600×600px) JPG');
  };

  const handleDownloadSheet = () => {
    const singleCanvas = renderCropTo600Canvas();
    if (!singleCanvas) return;

    const sheet = document.createElement('canvas');
    sheet.width = SHEET_W;
    sheet.height = SHEET_H;
    const ctx = sheet.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, SHEET_W, SHEET_H);

    // Tile 6 exact 2x2" (600x600px) copies across a standard 4x6" (1800x1200px @ 300 DPI) print sheet
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.drawImage(singleCanvas, col * SINGLE_PX, row * SINGLE_PX);
      }
    }

    // Faint cut guides along 2x2" grid borders
    ctx.save();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    for (const x of [SINGLE_PX, SINGLE_PX * 2]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, SHEET_H);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, SINGLE_PX);
    ctx.lineTo(SHEET_W, SINGLE_PX);
    ctx.stroke();
    ctx.restore();

    triggerDownload(sheet, 'us-passport-4x6-print-sheet.jpg', '4×6" Print Sheet (1800×1200px, 6 photos)');
  };

  const previewDrawStyle = () => {
    if (!imageEl) return {};
    const base = computeCoverScale(imageEl) * zoom;
    const w = (imageEl.naturalWidth || imageEl.width) * base;
    const h = (imageEl.naturalHeight || imageEl.height) * base;
    const left = (PREVIEW_PX - w) / 2 + offset.x;
    const top = (PREVIEW_PX - h) / 2 + offset.y;
    return {
      width: `${w}px`,
      height: `${h}px`,
      left: `${left}px`,
      top: `${top}px`,
    };
  };

  return (
    <div class="passport-photo-shell bg-white border border-slate-200 rounded-xl p-5 sm:p-7 my-6">
      {/* Privacy Header Badge */}
      <div class="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200/80">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          <span class="w-2 h-2 rounded-full bg-emerald-600" aria-hidden="true"></span>
          <span>100% Private — Files never leave your browser.</span>
        </div>
        <span class="text-xs font-mono font-semibold text-slate-600">300 DPI · 600×600px / 1800×1200px</span>
      </div>

      {!imageEl ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const f = e.dataTransfer?.files?.[0];
            if (f) handleFile(f);
          }}
          onClick={() => fileInputRef.current?.click()}
          class={`rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all border-2 border-dashed ${
            isDragging
              ? 'border-emerald-500 bg-emerald-50/50'
              : 'border-slate-300 hover:border-emerald-500 bg-slate-50/60 hover:bg-emerald-50/15'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            aria-label="Upload portrait photo for US 2x2 passport maker"
            accept="image/*,.avif,.jfif,.png,.jpg,.jpeg,.webp"
            class="hidden"
            onChange={(e) => {
              const f = (e.target as HTMLInputElement).files?.[0];
              if (f) handleFile(f);
            }}
          />
          <div class="mx-auto w-14 h-14 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center mb-4">
            <svg class="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
              <path stroke-linecap="round" stroke-linejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <div class="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-xs transition">
            <span>Choose Portrait Photo</span>
          </div>
          <p class="text-xs text-slate-600 mt-3">
            Drag &amp; drop JPG, PNG, WebP, or AVIF photo taken facing forward against a plain light background.
          </p>
        </div>
      ) : (
        <div class="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Interactive 1:1 Crop Frame */}
          <div class="md:col-span-6 flex flex-col items-center">
            <div
              class="relative bg-slate-100 border-2 border-slate-300 rounded-xl overflow-hidden select-none touch-none shadow-xs"
              style={{ width: `${PREVIEW_PX}px`, height: `${PREVIEW_PX}px`, maxWidth: '100%' }}
              onPointerDown={(e) => {
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                dragRef.current = {
                  active: true,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: offset.x,
                  origY: offset.y,
                };
              }}
              onPointerMove={(e) => {
                if (!dragRef.current.active || !imageEl) return;
                const dx = e.clientX - dragRef.current.startX;
                const dy = e.clientY - dragRef.current.startY;
                setOffset(clampOffset(imageEl, dragRef.current.origX + dx, dragRef.current.origY + dy, zoom));
              }}
              onPointerUp={() => {
                dragRef.current.active = false;
              }}
              onPointerCancel={() => {
                dragRef.current.active = false;
              }}
            >
              {objectUrl && (
                <img
                  src={objectUrl}
                  alt="Uploaded portrait crop preview"
                  draggable={false}
                  class="absolute max-w-none pointer-events-none"
                  style={previewDrawStyle()}
                />
              )}

              {/* Subtle US Dept of State Head & Eye Overlay Guide (Excluded from export) */}
              {showGuides && (
                <svg
                  viewBox="0 0 320 320"
                  class="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  {/* Top & bottom head zone (50%-69% height => 1"-1 3/8" head height) */}
                  <ellipse
                    cx="160"
                    cy="142"
                    rx="74"
                    ry="96"
                    fill="none"
                    stroke="rgba(5, 150, 105, 0.85)"
                    stroke-width="2"
                    stroke-dasharray="6 4"
                  />
                  {/* Eye height target band: 1 1/8" to 1 3/8" from bottom = ~56%-69% from bottom = 99..140 from top */}
                  <rect
                    x="24"
                    y="102"
                    width="272"
                    height="36"
                    fill="rgba(5, 150, 105, 0.10)"
                    stroke="rgba(5, 150, 105, 0.75)"
                    stroke-width="1"
                    stroke-dasharray="4 4"
                  />
                  <line x1="160" y1="0" x2="160" y2="320" stroke="rgba(15, 23, 42, 0.2)" stroke-width="1" />
                  <text x="160" y="24" text-anchor="middle" fill="#065f46" font-size="11" font-weight="700">
                    Crown Inside Oval Top
                  </text>
                  <text x="160" y="124" text-anchor="middle" fill="#065f46" font-size="10" font-weight="700">
                    Eye Line Band (1⅛&quot;–1⅜&quot; from bottom)
                  </text>
                  <text x="160" y="256" text-anchor="middle" fill="#065f46" font-size="11" font-weight="700">
                    Chin Near Oval Bottom
                  </text>
                </svg>
              )}
            </div>
            <p class="text-xs text-slate-500 mt-2.5 text-center">
              Drag photo to center face inside the guide. Guides are hidden in downloads.
            </p>
          </div>

          {/* Framing Controls & Export Actions */}
          <div class="md:col-span-6 space-y-5">
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
              <div class="flex items-center justify-between gap-2 text-xs">
                <span class="font-bold text-slate-800 truncate max-w-[200px]">{fileName}</span>
                <button
                  type="button"
                  onClick={() => {
                    setImageEl(null);
                    if (objectUrl) URL.revokeObjectURL(objectUrl);
                    setObjectUrl(null);
                    setDownloadStatus(null);
                  }}
                  class="text-rose-700 hover:underline font-semibold cursor-pointer"
                >
                  Replace Photo
                </button>
              </div>

              <div>
                <div class="flex items-center justify-between text-xs font-bold text-slate-700 mb-1.5">
                  <label for="passport-zoom-range">Zoom ({Math.round(zoom * 100)}%)</label>
                  <button
                    type="button"
                    onClick={() => {
                      setZoom(1);
                      setOffset({ x: 0, y: 0 });
                    }}
                    class="text-emerald-700 hover:underline font-semibold cursor-pointer"
                  >
                    Center &amp; Reset
                  </button>
                </div>
                <input
                  id="passport-zoom-range"
                  type="range"
                  min="1"
                  max="3"
                  step="0.02"
                  value={zoom}
                  onInput={(e) => onZoomChange(parseFloat((e.target as HTMLInputElement).value))}
                  class="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              <label class="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showGuides}
                  onChange={(e) => setShowGuides((e.target as HTMLInputElement).checked)}
                  class="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Show US 2×2&quot; Head &amp; Eye Alignment Overlay</span>
              </label>
            </div>

            <div class="space-y-3">
              <button
                type="button"
                onClick={handleDownloadSingle}
                class="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs transition cursor-pointer"
              >
                Download Single 2×2 Photo (600×600px JPG)
              </button>
              <button
                type="button"
                onClick={handleDownloadSheet}
                class="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-xs transition cursor-pointer"
              >
                Download 4×6 Print Sheet (1800×1200px JPG)
              </button>
            </div>

            {downloadStatus && (
              <p role="status" class="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
                {downloadStatus}
              </p>
            )}
          </div>
        </div>
      )}

      {errorMsg && (
        <p role="alert" class="mt-4 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
          {errorMsg}
        </p>
      )}

      {/* Interactive US Dept of State Compliance Pre-Flight Checklist */}
      <div class="mt-6 pt-5 border-t border-slate-200/80" aria-label="Passport Photo Compliance Pre-Flight Checklist">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span class="text-xs font-bold uppercase tracking-wider text-slate-700">
            Compliance Pre-Flight Checklist
          </span>
          <span
            role="status"
            class={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
              allChecked
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            <span
              class={`w-2 h-2 rounded-full ${allChecked ? 'bg-emerald-600' : 'bg-amber-500'}`}
              aria-hidden="true"
            ></span>
            <span>
              {allChecked
                ? 'Ready for Print / DS-160 Upload'
                : `Review Checklist (${checkedCount}/${COMPLIANCE_CHECKS.length} verified)`}
            </span>
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          {COMPLIANCE_CHECKS.map((item) => (
            <label
              key={item.id}
              class="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-50 text-slate-700 font-medium cursor-pointer select-none"
            >
              <input
                type="checkbox"
                checked={!!checklist[item.id]}
                onChange={(e) =>
                  setChecklist((prev) => ({
                    ...prev,
                    [item.id]: (e.target as HTMLInputElement).checked,
                  }))
                }
                class="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
