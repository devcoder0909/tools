export interface SkuFormatOptions {
  pattern: string;
  skuOverride?: string;
  originalName: string;
  index: number;
  ext: string;
}

/**
 * Parse 2-column CSV text (`original_filename,new_sku`) into a lowercase filename map.
 */
export function parseSkuCsv(csvText: string): Record<string, string> {
  const map: Record<string, string> = {};
  const lines = (csvText || '').split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i].trim();
    if (!rawLine) continue;
    const parts = rawLine
      .split(',')
      .map((cell) => cell.trim().replace(/^"(.*)"$/, '$1').trim());
    if (parts.length < 2) continue;

    const orig = parts[0].toLowerCase();
    const sku = parts[1];
    if (i === 0 && (orig === 'original_filename' || orig === 'filename' || sku.toLowerCase() === 'new_sku')) {
      continue;
    }
    if (orig && sku) {
      map[orig] = sku;
    }
  }
  return map;
}

/**
 * Format an output filename from `{SKU}-{INDEX}` patterns, optional CSV SKU override,
 * and normalized target extension.
 */
export function formatOutputFileName(opts: SkuFormatOptions): string {
  const cleanExt = (opts.ext || 'jpg').toLowerCase().replace(/^\./, '');
  const baseOriginal = opts.originalName.replace(/\.[^/.]+$/, '').trim() || `image-${opts.index}`;
  const paddedIndex = String(Math.max(1, opts.index)).padStart(3, '0');

  if (opts.skuOverride && opts.skuOverride.trim()) {
    const sanitizedSku = opts.skuOverride.trim().replace(/[\\/:*?"<>|]+/g, '-');
    return `${sanitizedSku}.${cleanExt}`;
  }

  const pattern = (opts.pattern || '{NAME}').trim();
  const formatted = pattern
    .replace(/\{NAME\}/gi, baseOriginal)
    .replace(/\{INDEX\}/gi, paddedIndex)
    .replace(/\{SKU\}/gi, 'SKU')
    .replace(/[\\/:*?"<>|]+/g, '-');

  return `${formatted || baseOriginal}.${cleanExt}`;
}

/**
 * Inject JFIF APP0 300 DPI metadata (when present/applicable) and optionally insert
 * valid JPEG COM (`0xFF 0xFE`) segments before EOI (`0xFF 0xD9`) so the JPEG file
 * reaches `targetMinBytes` cleanly with zero visual alteration.
 */
export function injectJpeg300DpiAndPad(input: {
  jpegBytes: Uint8Array;
  inject300Dpi?: boolean;
  targetMinBytes?: number;
}): Uint8Array {
  const src = new Uint8Array(input.jpegBytes);
  if (src.length < 4 || src[0] !== 0xff || src[1] !== 0xd8) {
    return src;
  }

  // Update JFIF APP0 DPI fields in-place when segment starts at offset 2
  if (
    input.inject300Dpi &&
    src.length >= 18 &&
    src[2] === 0xff &&
    src[3] === 0xe0 &&
    src[6] === 0x4a && // 'J'
    src[7] === 0x46 && // 'F'
    src[8] === 0x49 && // 'I'
    src[9] === 0x46 && // 'F'
    src[10] === 0x00
  ) {
    src[13] = 1; // units = dots per inch
    src[14] = (300 >> 8) & 0xff;
    src[15] = 300 & 0xff;
    src[16] = (300 >> 8) & 0xff;
    src[17] = 300 & 0xff;
  }

  const minBytes = Math.max(0, Math.floor(input.targetMinBytes || 0));
  if (src.length >= minBytes) {
    return src;
  }

  // Locate trailing EOI marker (0xFF 0xD9)
  let eoiIdx = src.length - 2;
  if (!(src[eoiIdx] === 0xff && src[eoiIdx + 1] === 0xd9)) {
    for (let i = src.length - 2; i >= 2; i--) {
      if (src[i] === 0xff && src[i + 1] === 0xd9) {
        eoiIdx = i;
        break;
      }
    }
  }

  const needed = minBytes - src.length;
  // Each COM segment: 2 bytes marker (FF FE) + 2 bytes length (including those 2 bytes) + payload (<= 65533 bytes)
  const segments: Uint8Array[] = [];
  let remaining = needed;

  while (remaining > 0) {
    // Total added bytes by 1 segment = 4 + payloadLen
    const payloadLen = Math.min(65531, Math.max(1, remaining - 4));
    const segLen = payloadLen + 2;
    const seg = new Uint8Array(4 + payloadLen);
    seg[0] = 0xff;
    seg[1] = 0xfe;
    seg[2] = (segLen >> 8) & 0xff;
    seg[3] = segLen & 0xff;
    seg.fill(0x20, 4); // clean ASCII space padding inside valid COM segment
    segments.push(seg);
    remaining -= seg.length;
  }

  const extraTotal = segments.reduce((acc, s) => acc + s.length, 0);
  const out = new Uint8Array(src.length + extraTotal);
  out.set(src.subarray(0, eoiIdx), 0);
  let cursor = eoiIdx;
  for (const seg of segments) {
    out.set(seg, cursor);
    cursor += seg.length;
  }
  out.set(src.subarray(eoiIdx), cursor);
  return out;
}
