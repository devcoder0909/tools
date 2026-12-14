import { useState, useRef, useEffect } from 'preact/hooks';
import { PDFDocument } from 'pdf-lib';

interface PdfShellProps {
  toolId: string;
  toolName: string;
}

interface PdfItem {
  id: string;
  file: File;
  name: string;
  size: number;
}

export default function PdfShell({ toolId }: PdfShellProps) {
  const [hydrated, setHydrated] = useState(false);
  const [files, setFiles] = useState<PdfItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadFilename, setDownloadFilename] = useState('document.pdf');
  const [pageSize, setPageSize] = useState<'fit' | 'a4' | 'letter'>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const handleFiles = (incoming: FileList | File[]) => {
    const list = Array.from(incoming).map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      file,
      name: file.name,
      size: file.size,
    }));
    setFiles((prev) => [...prev, ...list]);
    setDownloadUrl(null);
    setStatusMessage(null);
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const formatSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  const mergePdfs = async () => {
    if (files.length < 2) {
      alert('Please select at least 2 PDF files to merge.');
      return;
    }
    setIsProcessing(true);
    setStatusMessage('Merging PDF documents client-side...');

    try {
      const mergedPdf = await PDFDocument.create();
      for (const item of files) {
        const arrayBuffer = await item.file.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }

      const mergedPdfBytes = await mergedPdf.save();
      const blob = new Blob([mergedPdfBytes as unknown as BlobPart], { type: 'application/pdf' });
      setDownloadUrl(URL.createObjectURL(blob));
      setDownloadFilename('merged-document.pdf');
      setStatusMessage(`Successfully merged ${files.length} PDF files (${formatSize(blob.size)})!`);
    } catch (err: any) {
      setStatusMessage(`Merge failed: ${err.message || 'Invalid PDF format'}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const imagesToPdf = async () => {
    if (files.length === 0) {
      alert('Please add at least one image file.');
      return;
    }
    setIsProcessing(true);
    setStatusMessage('Converting images to PDF in browser...');

    try {
      const pdfDoc = await PDFDocument.create();
      for (const item of files) {
        const arrayBuffer = await item.file.arrayBuffer();
        let image;
        if (item.file.type === 'image/png' || item.name.toLowerCase().endsWith('.png')) {
          image = await pdfDoc.embedPng(arrayBuffer);
        } else if (
          item.file.type === 'image/jpeg' ||
          item.name.toLowerCase().endsWith('.jpg') ||
          item.name.toLowerCase().endsWith('.jpeg')
        ) {
          image = await pdfDoc.embedJpg(arrayBuffer);
        } else {
          const img = new Image();
          const blobUrl = URL.createObjectURL(item.file);
          img.src = blobUrl;
          await img.decode();
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || img.width;
          canvas.height = img.naturalHeight || img.height;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw Error('Canvas 2D unavailable');
          ctx.drawImage(img, 0, 0);
          URL.revokeObjectURL(blobUrl);
          const pngBlob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
          if (!pngBlob) throw Error('Image decode error');
          image = await pdfDoc.embedPng(await pngBlob.arrayBuffer());
        }

        const dims = image.scale(1);
        let pageW = dims.width;
        let pageH = dims.height;

        if (pageSize === 'a4') {
          pageW = orientation === 'portrait' ? 595.28 : 841.89;
          pageH = orientation === 'portrait' ? 841.89 : 595.28;
        } else if (pageSize === 'letter') {
          pageW = orientation === 'portrait' ? 612 : 792;
          pageH = orientation === 'portrait' ? 792 : 612;
        }

        const page = pdfDoc.addPage([pageW, pageH]);
        const scaleFactor = Math.min((pageW - 40) / dims.width, (pageH - 40) / dims.height, 1);
        const drawW = dims.width * scaleFactor;
        const drawH = dims.height * scaleFactor;
        page.drawImage(image, {
          x: (pageW - drawW) / 2,
          y: (pageH - drawH) / 2,
          width: drawW,
          height: drawH,
        });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
      setDownloadUrl(URL.createObjectURL(blob));
      setDownloadFilename('converted-images.pdf');
      setStatusMessage(`Converted ${files.length} images into a PDF document (${formatSize(blob.size)})!`);
    } catch (err: any) {
      setStatusMessage(`Conversion failed: ${err.message || 'Image decode error'}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const compressPdf = async () => {
    if (files.length === 0) {
      alert('Please upload a PDF file to compress.');
      return;
    }
    setIsProcessing(true);
    setStatusMessage('Compressing and optimizing PDF streams...');

    try {
      const sourceFile = files[0];
      const arrayBuffer = await sourceFile.file.arrayBuffer();
      const srcPdf = await PDFDocument.load(arrayBuffer);
      const pdfBytes = await srcPdf.save({ useObjectStreams: true });
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
      setDownloadUrl(URL.createObjectURL(blob));
      setDownloadFilename(`compressed-${sourceFile.name}`);
      const savedBytes = sourceFile.size - blob.size;
      const pct = Math.max(0, Math.round((savedBytes / sourceFile.size) * 100));
      setStatusMessage(`Optimized PDF: ${formatSize(sourceFile.size)} → ${formatSize(blob.size)} (${pct}% reduction)!`);
    } catch (err: any) {
      setStatusMessage(`Compression failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const isMerge = toolId === 'merge-pdf';
  const isJpgToPdf = toolId === 'jpg-to-pdf';
  const isCompress = toolId === 'compress-pdf';

  return (
    <div
      data-hydrated={hydrated ? 'true' : undefined}
      class="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 mb-8"
    >
      <div
        onClick={() => fileInputRef.current?.click()}
        class="border-2 border-dashed border-slate-300 hover:border-emerald-700 rounded-xl p-8 sm:p-12 text-center bg-slate-50/60 hover:bg-emerald-50/20 transition cursor-pointer mb-6 group"
      >
        <input
          ref={fileInputRef}
          type="file"
          aria-label={isJpgToPdf ? 'Upload image files for PDF conversion' : 'Upload PDF documents'}
          multiple={isMerge || isJpgToPdf}
          accept={isJpgToPdf ? 'image/jpeg,image/png,image/webp' : 'application/pdf'}
          onChange={(e) => {
            if (e.currentTarget.files) handleFiles(e.currentTarget.files);
          }}
          class="hidden"
        />
        <div class="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center mx-auto mb-3.5 border border-emerald-100 text-emerald-600 group-hover:scale-105 group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600 transition-all">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 4v16m8-8H4" />
          </svg>
        </div>
        <p class="text-sm sm:text-base font-bold text-slate-900 mb-1">
          {isJpgToPdf ? 'Click to select JPG, PNG, or WebP images' : 'Click to select PDF document(s)'}
        </p>
        <p class="text-xs text-slate-500">
          Drag &amp; drop files here or browse from device
        </p>
      </div>

      {isJpgToPdf && files.length > 0 && (
        <div class="grid grid-cols-2 gap-4 bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 mb-6">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1.5">Page Size</label>
            <select
              value={pageSize}
              onChange={(e) => setPageSize((e.target as HTMLSelectElement).value as any)}
              class="w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="a4">Standard A4</option>
              <option value="letter">US Letter</option>
              <option value="fit">Fit to Image Size</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1.5">Orientation</label>
            <select
              value={orientation}
              onChange={(e) => setOrientation((e.target as HTMLSelectElement).value as any)}
              class="w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>
        </div>
      )}

      {files.length > 0 && (
        <div class="mb-6 space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-600 mb-2">
            <span>Selected Files ({files.length})</span>
            <button
              type="button"
              onClick={() => setFiles([])}
              class="text-rose-600 hover:underline cursor-pointer"
            >
              Clear All
            </button>
          </div>

          <div class="max-h-56 overflow-y-auto space-y-2 pr-1">
            {files.map((item) => (
              <div key={item.id} class="flex items-center justify-between p-3.5 bg-white border border-slate-200 rounded-xl text-xs shadow-2xs">
                <div class="truncate mr-3">
                  <p class="font-medium text-slate-900 truncate">{item.name}</p>
                  <p class="text-slate-500 font-mono mt-0.5">{formatSize(item.size)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(item.id)}
                  class="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer"
                  title="Remove file"
                >
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {statusMessage && (
        <div class={`p-3.5 rounded-xl text-xs font-semibold mb-6 ${downloadUrl ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-800 border border-slate-200'}`}>
          {statusMessage}
        </div>
      )}

      <div class="flex flex-wrap gap-3 items-center">
        {isMerge && (
          <button
            type="button"
            disabled={files.length < 2 || isProcessing}
            onClick={mergePdfs}
            class="px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-2xs hover:shadow-xs disabled:opacity-50 cursor-pointer active:scale-[0.99]"
          >
            {isProcessing ? 'Merging...' : 'Merge PDFs Now'}
          </button>
        )}

        {isJpgToPdf && (
          <button
            type="button"
            disabled={files.length === 0 || isProcessing}
            onClick={imagesToPdf}
            class="px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-2xs hover:shadow-xs disabled:opacity-50 cursor-pointer active:scale-[0.99]"
          >
            {isProcessing ? 'Converting...' : 'Convert to PDF Now'}
          </button>
        )}

        {isCompress && (
          <button
            type="button"
            disabled={files.length === 0 || isProcessing}
            onClick={compressPdf}
            class="px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-2xs hover:shadow-xs disabled:opacity-50 cursor-pointer active:scale-[0.99]"
          >
            {isProcessing ? 'Compressing...' : 'Compress PDF Now'}
          </button>
        )}

        {downloadUrl && (
          <a
            href={downloadUrl}
            download={downloadFilename}
            class="px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-2xs hover:shadow-xs active:scale-[0.99] flex items-center gap-1.5 cursor-pointer"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>Download {downloadFilename}</span>
          </a>
        )}
      </div>
    </div>
  );
}
