import {
  decodeBase64ToBytes,
  decodeBytesWithCharset,
  decodeQuotedPrintableToBytes
} from './encoding.ts';
import { deduplicateFilename, htmlToPlainText, sanitizeFilename } from './sanitize.ts';
import { hasTnefSignature, parseTnefBytes } from './tnef.ts';
import {
  checkAborted,
  LIMITS,
  type ConversionIssue,
  type EmailHeader,
  type ParseOptions,
  type ParsedEmail,
  type SafeAttachment,
  type TnefContainer
} from './types.ts';

/**
 * Parses an RFC 5322 / MIME `.eml` file completely in memory (zero network traffic).
 * Supports RFC 2047 encoded-words, RFC 2231 parameter continuations, nested multipart,
 * base64/quoted-printable decoding, inline cid: images, and nested winmail.dat (TNEF) parts.
 * `bodyHtml` is returned untrusted and MUST be rendered inside a sandboxed iframe.
 */
export function parseEmlBytes(
  bytes: Uint8Array,
  options: ParseOptions & { fileName?: string } = {}
): ParsedEmail {
  const fileName = options.fileName ?? 'message.eml';
  const maxBytes = options.maxBytes ?? LIMITS.MAX_ATTACHMENT_FILE_BYTES;
  const issues: ConversionIssue[] = [];

  if (bytes.byteLength > maxBytes) {
    return {
      fileName,
      byteLength: bytes.byteLength,
      headers: [],
      to: [],
      cc: [],
      bcc: [],
      inlineImages: {},
      attachments: [],
      nestedTnefParts: [],
      issues: [
        {
          rowIndex: null,
          severity: 'error',
          code: 'SIZE_LIMIT_EXCEEDED',
          message: `File size (${bytes.byteLength} bytes) exceeds the ${maxBytes}-byte limit.`
        }
      ]
    };
  }

  if (bytes.byteLength === 0) {
    return {
      fileName,
      byteLength: 0,
      headers: [],
      to: [],
      cc: [],
      bcc: [],
      inlineImages: {},
      attachments: [],
      nestedTnefParts: [],
      issues: [
        {
          rowIndex: null,
          severity: 'error',
          code: 'EMPTY_FILE',
          message: 'This email file is empty. Save the email again from your mail app as an .eml file and make sure the file size is greater than 0 bytes.'
        }
      ]
    };
  }

  checkAborted(options.signal);
  // Decode raw RFC 5322 container as latin1 so byte values 0x00–0xFF survive intact for MIME slicing.
  const raw = new TextDecoder('latin1').decode(bytes);
  const { headers, body } = splitHeadersAndBody(raw);
  const headerMap = indexHeaders(headers);

  const from = headerMap.get('from')?.[0] ? decodeRfc2047(headerMap.get('from')![0]!) : undefined;
  const to = (headerMap.get('to') ?? []).flatMap((v) => splitAddressList(decodeRfc2047(v)));
  const cc = (headerMap.get('cc') ?? []).flatMap((v) => splitAddressList(decodeRfc2047(v)));
  const bcc = (headerMap.get('bcc') ?? []).flatMap((v) => splitAddressList(decodeRfc2047(v)));
  const replyTo = headerMap.get('reply-to')?.[0] ? decodeRfc2047(headerMap.get('reply-to')![0]!) : undefined;
  const subject = headerMap.get('subject')?.[0] ? decodeRfc2047(headerMap.get('subject')![0]!) : undefined;
  const date = headerMap.get('date')?.[0]?.trim();
  const messageId = headerMap.get('message-id')?.[0]?.trim();

  const ctx = {
    bodyPlain: undefined as string | undefined,
    bodyHtml: undefined as string | undefined,
    inlineImages: {} as Record<string, SafeAttachment>,
    attachments: [] as SafeAttachment[],
    nestedTnefParts: [] as SafeAttachment[],
    usedNames: new Set<string>(),
    issues,
    signal: options.signal,
    depth: 0
  };

  walkMimeEntity(headerMap, body, ctx);

  if (!ctx.bodyPlain && ctx.bodyHtml) {
    ctx.bodyPlain = htmlToPlainText(ctx.bodyHtml);
  }

  return {
    fileName,
    byteLength: bytes.byteLength,
    headers: headers.map((h) => ({ name: h.name, value: decodeRfc2047(h.value) })),
    from,
    to,
    cc,
    bcc,
    replyTo,
    subject,
    date,
    messageId,
    bodyPlain: ctx.bodyPlain,
    bodyHtml: ctx.bodyHtml,
    inlineImages: ctx.inlineImages,
    attachments: ctx.attachments,
    nestedTnefParts: ctx.nestedTnefParts,
    issues
  };
}

/**
 * Convenience helper to parse a nested winmail.dat attachment discovered inside an EML.
 */
export function parseNestedTnef(attachment: SafeAttachment, options: ParseOptions = {}): TnefContainer {
  return parseTnefBytes(attachment.data, options);
}

interface MimeWalkContext {
  bodyPlain?: string;
  bodyHtml?: string;
  inlineImages: Record<string, SafeAttachment>;
  attachments: SafeAttachment[];
  nestedTnefParts: SafeAttachment[];
  usedNames: Set<string>;
  issues: ConversionIssue[];
  signal?: AbortSignal;
  depth: number;
}

function walkMimeEntity(headerMap: Map<string, string[]>, bodyRaw: string, ctx: MimeWalkContext): void {
  checkAborted(ctx.signal);
  if (ctx.depth > 10) return;

  const ctRaw = headerMap.get('content-type')?.[0] ?? 'text/plain; charset=us-ascii';
  const ct = parseMimeHeaderValue(ctRaw);
  const mimeType = ct.mainType.toLowerCase();

  if (mimeType.startsWith('multipart/')) {
    const boundary = ct.params.get('boundary');
    if (!boundary) {
      return;
    }
    const parts = splitMultipartBody(bodyRaw, boundary);
    for (const part of parts) {
      const split = splitHeadersAndBody(part);
      ctx.depth++;
      walkMimeEntity(indexHeaders(split.headers), split.body, ctx);
      ctx.depth--;
    }
    return;
  }

  const cdRaw = headerMap.get('content-disposition')?.[0] ?? '';
  const cd = parseMimeHeaderValue(cdRaw);
  const disposition = cd.mainType.toLowerCase();
  const cte = (headerMap.get('content-transfer-encoding')?.[0] ?? '7bit').trim().toLowerCase();
  const contentIdRaw = headerMap.get('content-id')?.[0]?.trim();
  const contentId = contentIdRaw ? contentIdRaw.replace(/^<|>$/g, '') : undefined;

  const partBytes = decodeTransferEncoding(bodyRaw, cte);
  const charset = ct.params.get('charset') ?? 'utf-8';
  const rawFilename =
    cd.params.get('filename') ??
    ct.params.get('name') ??
    '';
  const decodedFilename = rawFilename ? decodeRfc2047(rawFilename) : '';

  const isTnef =
    mimeType === 'application/ms-tnef' ||
    mimeType === 'application/vnd.ms-tnef' ||
    decodedFilename.toLowerCase() === 'winmail.dat' ||
    hasTnefSignature(partBytes);

  const isAttachment =
    disposition === 'attachment' ||
    isTnef ||
    Boolean(decodedFilename && !mimeType.startsWith('text/')) ||
    (disposition !== 'inline' && mimeType !== 'text/plain' && mimeType !== 'text/html');

  if (isAttachment || (disposition === 'inline' && contentId && mimeType.startsWith('image/'))) {
    const idx = ctx.attachments.length + Object.keys(ctx.inlineImages).length + 1;
    const fallbackName = isTnef ? 'winmail.dat' : `attachment-${idx}${extForMime(mimeType)}`;
    const originalName = decodedFilename || fallbackName;
    const cleaned = sanitizeFilename(originalName, fallbackName);
    const sanitisedName = deduplicateFilename(cleaned.name, ctx.usedNames);

    if (cleaned.changed) {
      ctx.issues.push({
        rowIndex: null,
        severity: 'info',
        code: 'UNSAFE_FILENAME_SANITIZED',
        message: `Attachment filename "${originalName}" was sanitised to "${sanitisedName}".`
      });
    }

    const attachment: SafeAttachment = {
      id: `eml-att-${idx}`,
      sanitisedName,
      originalName,
      mimeType: isTnef ? 'application/ms-tnef' : mimeType,
      byteLength: partBytes.byteLength,
      data: partBytes,
      contentId,
      isInline: Boolean(contentId && mimeType.startsWith('image/') && disposition !== 'attachment'),
      isTnef,
      isVcard: sanitisedName.toLowerCase().endsWith('.vcf') || mimeType === 'text/vcard' || mimeType === 'text/x-vcard',
      isIcal: sanitisedName.toLowerCase().endsWith('.ics') || mimeType === 'text/calendar',
      warnings: cleaned.warnings
    };

    if (attachment.isInline && contentId) {
      ctx.inlineImages[contentId] = attachment;
    } else {
      ctx.attachments.push(attachment);
    }

    if (isTnef) {
      ctx.nestedTnefParts.push(attachment);
      ctx.issues.push({
        rowIndex: null,
        severity: 'info',
        code: 'NESTED_TNEF_FOUND',
        message: `Found nested TNEF attachment "${sanitisedName}".`
      });
    }
    return;
  }

  if (mimeType === 'text/plain' && ctx.bodyPlain === undefined) {
    ctx.bodyPlain = decodeBytesWithCharset(partBytes, charset);
  } else if (mimeType === 'text/html' && ctx.bodyHtml === undefined) {
    ctx.bodyHtml = decodeBytesWithCharset(partBytes, charset);
  }
}

function splitHeadersAndBody(raw: string): { headers: EmailHeader[]; body: string } {
  const crlfSplit = raw.indexOf('\r\n\r\n');
  const lfSplit = raw.indexOf('\n\n');

  let headerBlock = raw;
  let body = '';
  if (crlfSplit !== -1 && (lfSplit === -1 || crlfSplit < lfSplit)) {
    headerBlock = raw.slice(0, crlfSplit);
    body = raw.slice(crlfSplit + 4);
  } else if (lfSplit !== -1) {
    headerBlock = raw.slice(0, lfSplit);
    body = raw.slice(lfSplit + 2);
  }

  // Unfold header continuation lines starting with space or tab.
  const unfolded = headerBlock.replace(/\r?\n[ \t]+/g, ' ');
  const headers: EmailHeader[] = [];
  for (const line of unfolded.split(/\r?\n/)) {
    const colon = line.indexOf(':');
    if (colon <= 0) continue;
    headers.push({
      name: line.slice(0, colon).trim(),
      value: line.slice(colon + 1).trim()
    });
  }
  return { headers, body };
}

function indexHeaders(headers: readonly EmailHeader[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const h of headers) {
    const key = h.name.toLowerCase();
    const list = map.get(key);
    if (list) list.push(h.value);
    else map.set(key, [h.value]);
  }
  return map;
}

function splitMultipartBody(body: string, boundary: string): string[] {
  const escaped = boundary.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:^|\\r?\\n)--${escaped}(--)?(?:[ \\t]*\\r?\\n|$)`, 'g');
  const matches: { index: number; end: number; closing: boolean }[] = [];

  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    matches.push({ index: m.index, end: m.index + m[0].length, closing: Boolean(m[1]) });
    if (m[1]) break;
  }

  const parts: string[] = [];
  for (let i = 0; i < matches.length - 1; i++) {
    const current = matches[i]!;
    const next = matches[i + 1]!;
    if (current.closing) break;
    parts.push(body.slice(current.end, next.index));
  }
  return parts;
}

function decodeTransferEncoding(bodyRaw: string, cte: string): Uint8Array {
  if (cte === 'base64') {
    return decodeBase64ToBytes(bodyRaw);
  }
  if (cte === 'quoted-printable') {
    return decodeQuotedPrintableToBytes(bodyRaw);
  }
  // 7bit, 8bit, binary: raw latin1 string maps 1:1 to byte values.
  const out = new Uint8Array(bodyRaw.length);
  for (let i = 0; i < bodyRaw.length; i++) {
    out[i] = bodyRaw.charCodeAt(i) & 0xff;
  }
  return out;
}

/**
 * Decodes RFC 2047 encoded-words (`=?charset?B?...?=` and `=?charset?Q?...?=`).
 * Removes whitespace separating two consecutive encoded-words per RFC 2047 section 6.2.
 */
export function decodeRfc2047(input: string): string {
  // Collapse whitespace strictly between adjacent encoded-words.
  const collapsed = input.replace(/(\?=)[ \t\r\n]+(=\?)/g, '$1$2');
  return collapsed.replace(
    /=\?([^?\s]+)\?([bBqQ])\?([^?]*)\?=/g,
    (full, charset: string, encoding: string, text: string) => {
      try {
        if (encoding.toUpperCase() === 'B') {
          return decodeBytesWithCharset(decodeBase64ToBytes(text), charset);
        }
        // RFC 2047 Q-encoding treats '_' as space (0x20).
        const qNorm = text.replace(/_/g, ' ');
        return decodeBytesWithCharset(decodeQuotedPrintableToBytes(qNorm), charset);
      } catch {
        return full;
      }
    }
  );
}

/**
 * Parses a MIME Content-Type / Content-Disposition header value including
 * RFC 2231 extended parameters (`filename*=UTF-8''...`) and continuations (`filename*0*=...`).
 */
export function parseMimeHeaderValue(raw: string): { mainType: string; params: Map<string, string> } {
  const parts: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!;
    if (ch === '\\' && inQuotes && i + 1 < raw.length) {
      current += raw[i + 1]!;
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
      current += ch;
    } else if (ch === ';' && !inQuotes) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current);

  const mainType = (parts[0] ?? '').trim();
  const params = new Map<string, string>();
  const continuations = new Map<string, { encoded: boolean; chunks: { idx: number; val: string }[] }>();

  for (let i = 1; i < parts.length; i++) {
    const seg = parts[i]!.trim();
    const eq = seg.indexOf('=');
    if (eq === -1) continue;

    const rawKey = seg.slice(0, eq).trim().toLowerCase();
    let val = seg.slice(eq + 1).trim();
    if (val.startsWith('"') && val.endsWith('"')) {
      val = val.slice(1, -1);
    }

    // RFC 2231 continuation: key*0*=... or key*1=...
    const contMatch = /^([a-z0-9-]+)\*(\d+)(\*)?$/.exec(rawKey);
    if (contMatch) {
      const baseKey = contMatch[1]!;
      const idx = Number.parseInt(contMatch[2]!, 10);
      const isEncoded = Boolean(contMatch[3]);
      let entry = continuations.get(baseKey);
      if (!entry) {
        entry = { encoded: false, chunks: [] };
        continuations.set(baseKey, entry);
      }
      if (isEncoded) entry.encoded = true;
      entry.chunks.push({ idx, val });
      continue;
    }

    // RFC 2231 single extended param: key*=utf-8''percent%20encoded
    if (rawKey.endsWith('*')) {
      const baseKey = rawKey.slice(0, -1);
      params.set(baseKey, decodeRfc2231Value(val));
    } else if (!params.has(rawKey)) {
      params.set(rawKey, val);
    }
  }

  // Reassemble RFC 2231 continuations (takes precedence over plain fallback parameter).
  for (const [baseKey, entry] of continuations.entries()) {
    entry.chunks.sort((a, b) => a.idx - b.idx);
    const joined = entry.chunks.map((c) => c.val).join('');
    params.set(baseKey, entry.encoded ? decodeRfc2231Value(joined) : joined);
  }

  return { mainType, params };
}

function decodeRfc2231Value(raw: string): string {
  const m = /^([^']*)'[^']*'(.*)$/.exec(raw);
  const charset = m ? m[1] || 'utf-8' : 'utf-8';
  const encoded = m ? m[2]! : raw;

  const bytes: number[] = [];
  for (let i = 0; i < encoded.length; i++) {
    if (encoded[i] === '%' && i + 2 < encoded.length) {
      const hex = encoded.slice(i + 1, i + 3);
      if (/^[0-9a-fA-F]{2}$/.test(hex)) {
        bytes.push(Number.parseInt(hex, 16));
        i += 2;
        continue;
      }
    }
    bytes.push(encoded.charCodeAt(i) & 0xff);
  }
  return decodeBytesWithCharset(new Uint8Array(bytes), charset);
}

function splitAddressList(raw: string): string[] {
  const out: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!;
    if (ch === '"') inQuotes = !inQuotes;
    if (ch === ',' && !inQuotes) {
      const item = current.trim();
      if (item) out.push(item);
      current = '';
    } else {
      current += ch;
    }
  }
  const tail = current.trim();
  if (tail) out.push(tail);
  return out;
}

function extForMime(mime: string): string {
  if (mime === 'image/png') return '.png';
  if (mime === 'image/jpeg') return '.jpg';
  if (mime === 'image/gif') return '.gif';
  if (mime === 'application/pdf') return '.pdf';
  if (mime === 'text/vcard' || mime === 'text/x-vcard') return '.vcf';
  if (mime === 'text/calendar') return '.ics';
  return '.bin';
}
