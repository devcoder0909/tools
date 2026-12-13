import { useState, useEffect, useRef } from 'preact/hooks';

interface MediaShellProps {
  toolId: string;
  toolName: string;
}

export default function MediaShell({ toolId }: MediaShellProps) {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [targetWidth, setTargetWidth] = useState<number>(800);
  const [targetHeight, setTargetHeight] = useState<number>(600);
  const [lockAspect, setLockAspect] = useState<boolean>(true);
  const [aspectRatio, setAspectRatio] = useState<number>(4 / 3);
  const [outputFormat, setOutputFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [quality, setQuality] = useState<number>(90);
  const [processedUrl, setProcessedUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleImageUpload = (file: File) => {
    const url = URL.createObjectURL(file);
    setImageSrc(url);
    const img = new Image();
    img.onload = () => {
      setTargetWidth(img.naturalWidth);
      setTargetHeight(img.naturalHeight);
      setAspectRatio(img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1);
    };
    img.src = url;
  };

  useEffect(() => {
    if (!imageSrc || (toolId !== 'resize-image' && toolId !== 'image-resizer')) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = Math.max(1, targetWidth || 1);
    const h = Math.max(1, targetHeight || 1);
    const img = new Image();
    img.onload = () => {
      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      setProcessedUrl(canvas.toDataURL(outputFormat, quality / 100));
    };
    img.src = imageSrc;
  }, [imageSrc, targetWidth, targetHeight, outputFormat, quality, toolId]);

  const ext = outputFormat === 'image/png' ? 'png' : outputFormat === 'image/webp' ? 'webp' : 'jpg';

  return (
    <div class="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 mb-8">
      {(toolId === 'resize-image' || toolId === 'image-resizer') && (
        <div class="space-y-6">
          {!imageSrc ? (
            <label class="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl p-8 block text-center bg-slate-50 cursor-pointer">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  if (e.currentTarget.files?.[0]) handleImageUpload(e.currentTarget.files[0]);
                }}
                class="hidden"
              />
              <p class="text-sm font-bold text-slate-900 mb-1">Click to select an image to resize</p>
              <p class="text-xs text-slate-500">Supports JPG, PNG, WebP, and AVIF directly in browser RAM.</p>
            </label>
          ) : (
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <div class="space-y-4">
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label for="resize-w" class="block text-2xs font-semibold text-slate-600 mb-1">Target Width (px)</label>
                    <input
                      id="resize-w"
                      type="number"
                      min="1"
                      value={targetWidth}
                      onInput={(e) => {
                        const w = Number((e.target as HTMLInputElement).value);
                        setTargetWidth(w);
                        if (lockAspect && aspectRatio && w > 0) setTargetHeight(Math.max(1, Math.round(w / aspectRatio)));
                      }}
                      class="w-full text-xs p-2.5 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label for="resize-h" class="block text-2xs font-semibold text-slate-600 mb-1">Target Height (px)</label>
                    <input
                      id="resize-h"
                      type="number"
                      min="1"
                      value={targetHeight}
                      onInput={(e) => {
                        const h = Number((e.target as HTMLInputElement).value);
                        setTargetHeight(h);
                        if (lockAspect && aspectRatio && h > 0) setTargetWidth(Math.max(1, Math.round(h * aspectRatio)));
                      }}
                      class="w-full text-xs p-2.5 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </div>

                <label class="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={lockAspect}
                    onChange={(e) => setLockAspect((e.target as HTMLInputElement).checked)}
                    class="rounded text-emerald-600 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                  <span>Lock aspect ratio</span>
                </label>

                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label for="resize-fmt" class="block text-2xs font-semibold text-slate-600 mb-1">Output Format</label>
                    <select
                      id="resize-fmt"
                      value={outputFormat}
                      onChange={(e) => setOutputFormat((e.target as HTMLSelectElement).value as any)}
                      class="w-full text-xs p-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="image/jpeg">JPG</option>
                      <option value="image/png">PNG</option>
                      <option value="image/webp">WebP</option>
                    </select>
                  </div>
                  <div>
                    <label for="resize-q" class="block text-2xs font-semibold text-slate-600 mb-1">Quality ({quality}%)</label>
                    <input
                      id="resize-q"
                      type="range"
                      min="10"
                      max="100"
                      value={quality}
                      onInput={(e) => setQuality(Number((e.target as HTMLInputElement).value))}
                      class="w-full accent-emerald-600 mt-2"
                    />
                  </div>
                </div>

                <div class="flex gap-2">
                  <a
                    href={processedUrl || ''}
                    download={`resized-${targetWidth}x${targetHeight}.${ext}`}
                    class="flex-1 py-2.5 text-center text-xs font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition"
                  >
                    Download Resized Image
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setImageSrc(null);
                      setProcessedUrl(null);
                    }}
                    class="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    Change
                  </button>
                </div>
              </div>

              <div class="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-xl border border-slate-200">
                <canvas ref={canvasRef} class="max-w-full max-h-72 rounded-lg shadow-xs bg-white" />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
