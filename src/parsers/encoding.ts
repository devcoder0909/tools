/**
 * Encoding detection (UTF-8 BOM, UTF-16LE/BE BOM, strict UTF-8, Windows-1252 fallback),
 * manual override decoding, and Quoted-Printable byte-level decoding (RFC 2045 + vCard 2.1).
 */

export interface DecodedText {
  text: string;
  detectedEncoding: string;
  usedFallback: boolean;
}

export function normalizeCharset(label?: string): string {
  if (!label) return 'utf-8';
  const clean = label.trim().toLowerCase().replace(/^["']|["']$/g, '');
  if (clean === 'utf8' || clean === 'utf-8' || clean === 'unicode-1-1-utf-8') return 'utf-8';
  if (clean === 'utf16le' || clean === 'utf-16le' || clean === 'utf-16') return 'utf-16le';
  if (clean === 'utf16be' || clean === 'utf-16be') return 'utf-16be';
  if (clean === 'latin1' || clean === 'iso-8859-1' || clean === 'iso8859-1' || clean === 'cp1252' || clean === 'windows-1252' || clean === 'ansi') {
    return 'windows-1252';
  }
  if (clean === 'us-ascii' || clean === 'ascii') return 'utf-8';
  return clean;
}

export function decodeBytes(bytes: Uint8Array, overrideEncoding?: string): DecodedText {
  if (overrideEncoding) {
    const enc = normalizeCharset(overrideEncoding);
    const text = safeDecode(bytes, enc, false);
    return { text: stripBom(text), detectedEncoding: enc, usedFallback: false };
  }

  // BOM checks first.
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return {
      text: safeDecode(bytes.subarray(3), 'utf-8', false),
      detectedEncoding: 'utf-8',
      usedFallback: false
    };
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return {
      text: safeDecode(bytes.subarray(2), 'utf-16le', false),
      detectedEncoding: 'utf-16le',
      usedFallback: false
    };
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return {
      text: safeDecode(bytes.subarray(2), 'utf-16be', false),
      detectedEncoding: 'utf-16be',
      usedFallback: false
    };
  }

  // Try strict UTF-8 decoding first.
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    return {
      text: decoder.decode(bytes),
      detectedEncoding: 'utf-8',
      usedFallback: false
    };
  } catch {
    // Fallback to Windows-1252 (covers Excel ANSI / legacy Western European exports).
    return {
      text: safeDecode(bytes, 'windows-1252', false),
      detectedEncoding: 'windows-1252',
      usedFallback: true
    };
  }
}

export function decodeBytesWithCharset(bytes: Uint8Array, charset?: string): string {
  const enc = normalizeCharset(charset);
  try {
    return new TextDecoder(enc, { fatal: false }).decode(bytes);
  } catch {
    // Unknown charset label -> best-effort UTF-8 fallback.
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }
}

export function safeDecode(bytes: Uint8Array, encoding: string, fatal: boolean): string {
  try {
    return new TextDecoder(encoding, { fatal }).decode(bytes);
  } catch {
    if (fatal) throw new Error(`Failed to decode bytes as ${encoding}`);
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }
}

export function stripBom(text: string): string {
  return text.startsWith('\uFEFF') ? text.slice(1) : text;
}

/**
 * Decodes Quoted-Printable text into raw bytes first, then decodes with the target charset.
 * Properly preserves multi-byte UTF-8 sequences (Hindi, Odia, Arabic, Chinese, emoji)
 * even when broken across soft line breaks ("=\r\n" or "=\n").
 */
export function decodeQuotedPrintableToBytes(input: string): Uint8Array {
  // Remove soft line breaks: '=' followed by optional whitespace + CRLF/LF.
  const unfolded = input.replace(/=[ \t]*\r?\n/g, '');
  const out: number[] = [];

  for (let i = 0; i < unfolded.length; i++) {
    const ch = unfolded.charCodeAt(i);
    if (ch === 0x3d /* '=' */ && i + 2 < unfolded.length) {
      const h1 = hexVal(unfolded.charCodeAt(i + 1));
      const h2 = hexVal(unfolded.charCodeAt(i + 2));
      if (h1 >= 0 && h2 >= 0) {
        out.push((h1 << 4) | h2);
        i += 2;
        continue;
      }
    }
    if (ch <= 0xff) {
      out.push(ch);
    } else {
      // Non-ASCII literal characters inside a malformed QP field: encode as UTF-8 bytes.
      const encoded = new TextEncoder().encode(unfolded[i]);
      for (const b of encoded) out.push(b);
    }
  }

  return new Uint8Array(out);
}

export function decodeQuotedPrintable(input: string, charset = 'utf-8'): string {
  return decodeBytesWithCharset(decodeQuotedPrintableToBytes(input), charset);
}

/**
 * Encodes a string as Quoted-Printable (UTF-8) for vCard 2.1, folding physical lines
 * at maxLen octets using trailing '=' soft breaks without splitting a '=XX' escape triplet.
 */
export function encodeQuotedPrintableVCard21(input: string, maxLen = 76): string {
  const bytes = new TextEncoder().encode(input.replace(/\r\n|\r|\n/g, '\r\n'));
  const tokens: string[] = [];

  for (const b of bytes) {
    // Encode control chars, non-ASCII, '=', ';', ',', and trailing space/tab safely.
    const isSafePrintable =
      b >= 0x20 && b <= 0x7e && b !== 0x3d && b !== 0x3b && b !== 0x2c;
    if (isSafePrintable) {
      tokens.push(String.fromCharCode(b));
    } else {
      tokens.push(`=${b.toString(16).toUpperCase().padStart(2, '0')}`);
    }
  }

  // Ensure a trailing space or tab is hex-encoded per RFC 2045.
  if (tokens.length > 0) {
    const last = tokens[tokens.length - 1];
    if (last === ' ') tokens[tokens.length - 1] = '=20';
    if (last === '\t') tokens[tokens.length - 1] = '=09';
  }

  // Fold lines leaving 1 char for trailing '=' when wrapping.
  const lines: string[] = [];
  let line = '';
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]!;
    const hasMore = i < tokens.length - 1;
    const limit = hasMore ? maxLen - 1 : maxLen;
    if (line.length + tok.length > limit && line.length > 0) {
      lines.push(`${line}=`);
      line = tok;
    } else {
      line += tok;
    }
  }
  if (line.length > 0 || lines.length === 0) lines.push(line);
  return lines.join('\r\n');
}

export function decodeBase64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/[\s\r\n]+/g, '');
  if (!clean) return new Uint8Array(0);
  if (typeof atob === 'function') {
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }
  return new Uint8Array(Buffer.from(clean, 'base64'));
}

export function hexVal(code: number): number {
  if (code >= 0x30 && code <= 0x39) return code - 0x30;
  if (code >= 0x41 && code <= 0x46) return code - 0x41 + 10;
  if (code >= 0x61 && code <= 0x66) return code - 0x61 + 10;
  return -1;
}

/**
 * Windows OEM/ANSI codepage integer (from TNEF attOemCodepage) to TextDecoder label.
 */
export function codepageToCharset(codepage?: number): string {
  switch (codepage) {
    case 65001: return 'utf-8';
    case 1200: return 'utf-16le';
    case 1201: return 'utf-16be';
    case 1250: return 'windows-1250';
    case 1251: return 'windows-1251';
    case 1252: return 'windows-1252';
    case 1253: return 'windows-1253';
    case 1254: return 'windows-1254';
    case 1255: return 'windows-1255';
    case 1256: return 'windows-1256';
    case 1257: return 'windows-1257';
    case 1258: return 'windows-1258';
    case 28591: return 'windows-1252';
    case 932: return 'shift_jis';
    case 936: return 'gbk';
    case 949: return 'euc-kr';
    case 950: return 'big5';
    default: return 'windows-1252';
  }
}
