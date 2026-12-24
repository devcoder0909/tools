import { zipSync } from 'fflate';
import { codepageToCharset, decodeBytesWithCharset } from './encoding.ts';
import { decompressRtf } from './rtf.ts';
import { deduplicateFilename, htmlToPlainText, sanitizeFilename } from './sanitize.ts';
import { parseVCardBytes } from './vcard.ts';
import {
  checkAborted,
  LIMITS,
  type ContactRecord,
  type ConversionIssue,
  type EmbeddedCalendarEvent,
  type ParseOptions,
  type SafeAttachment,
  type TnefContainer,
  type TnefRtfBody
} from './types.ts';

// [MS-OXTNEF] 4-byte little-endian magic signature (bytes: 78 9F 3E 22).
export const TNEF_SIGNATURE = 0x223e9f78;

const LVL_MESSAGE = 0x01;
const LVL_ATTACHMENT = 0x02;

// Attribute IDs (lower 16 bits of 32-bit TNEF attribute ID).
const ATT_FROM = 0x8000;
const ATT_SUBJECT = 0x8004;
const ATT_DATE_SENT = 0x8005;
const ATT_MESSAGE_CLASS = 0x8008;
const ATT_BODY = 0x800c;
const ATT_ATTACH_DATA = 0x800f;
const ATT_ATTACH_TITLE = 0x8010;
const ATT_ATTACH_RENDDATA = 0x9002;
const ATT_MAPI_PROPS = 0x9003;
const ATT_RECIP_TABLE = 0x9004;
const ATT_ATTACHMENT = 0x9005;
const ATT_TNEF_VERSION = 0x9006;
const ATT_OEM_CODEPAGE = 0x9007;

// MAPI property types ([MS-OXCDATA]).
const PT_SHORT = 0x0002;
const PT_LONG = 0x0003;
const PT_FLOAT = 0x0004;
const PT_DOUBLE = 0x0005;
const PT_CURRENCY = 0x0006;
const PT_APPTIME = 0x0007;
const PT_ERROR = 0x000a;
const PT_BOOLEAN = 0x000b;
const PT_OBJECT = 0x000d;
const PT_I8 = 0x0014;
const PT_STRING8 = 0x001e;
const PT_UNICODE = 0x001f;
const PT_SYSTIME = 0x0040;
const PT_CLSID = 0x0048;
const PT_BINARY = 0x0102;
const MV_FLAG = 0x1000;

// Common MAPI property IDs.
const PID_TAG_SUBJECT = 0x0037;
const PID_TAG_SENDER_NAME = 0x0c1a;
const PID_TAG_BODY = 0x1000;
const PID_TAG_RTF_COMPRESSED = 0x1009;
const PID_TAG_BODY_HTML = 0x1013;
const PID_TAG_ATTACH_FILENAME = 0x3001;
const PID_TAG_ATTACH_LONG_FILENAME = 0x3707;
const PID_TAG_ATTACH_MIME_TAG = 0x370e;
const PID_TAG_ATTACH_CONTENT_ID = 0x3712;
const PID_TAG_ATTACH_DATA_BINARY = 0x3701;

export function hasTnefSignature(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 4) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return view.getUint32(0, true) === TNEF_SIGNATURE;
}

interface PendingAttachment {
  title?: string;
  longFilename?: string;
  mimeType?: string;
  contentId?: string;
  data?: Uint8Array;
}

/**
 * Parses a Microsoft TNEF (`winmail.dat`) byte stream per [MS-OXTNEF].
 * Never executes scripts or loads remote content; bodyHtml is returned untrusted for sandboxed rendering.
 */
export function parseTnefBytes(bytes: Uint8Array, options: ParseOptions = {}): TnefContainer {
  const issues: ConversionIssue[] = [];
  const maxBytes = options.maxBytes ?? LIMITS.MAX_ATTACHMENT_FILE_BYTES;

  if (bytes.byteLength > maxBytes) {
    return emptyTnef(false, [
      {
        rowIndex: null,
        severity: 'error',
        code: 'SIZE_LIMIT_EXCEEDED',
        message: `File size (${bytes.byteLength} bytes) exceeds the ${maxBytes}-byte limit.`
      }
    ]);
  }

  if (!hasTnefSignature(bytes)) {
    return emptyTnef(false, [
      {
        rowIndex: null,
        severity: 'error',
        code: 'INVALID_TNEF_SIGNATURE',
        message: 'File does not start with the TNEF magic signature (0x223E9F78 / 78 9F 3E 22). It is not a valid winmail.dat file.'
      }
    ]);
  }

  if (bytes.byteLength < 15) {
    return emptyTnef(true, [
      {
        rowIndex: null,
        severity: 'error',
        code: 'TNEF_TRUNCATED',
        message: `This winmail.dat file is cut off (${bytes.byteLength} bytes). Download it again from your email app or ask the sender to resend it.`
      }
    ]);
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 6; // 4-byte signature + 2-byte legacy key.

  let tnefVersion: number | undefined;
  let oemCodepage = 1252;
  let messageClass: string | undefined;
  let subject: string | undefined;
  let from: string | undefined;
  const recipients: string[] = [];
  let sentDate: string | undefined;
  let bodyPlain: string | undefined;
  let bodyHtml: string | undefined;
  let bodyRtf: TnefRtfBody | undefined;
  const pendingAttachments: PendingAttachment[] = [];
  let currentAttach: PendingAttachment | null = null;
  const skippedAttributes: string[] = [];

  const flushAttachment = () => {
    if (currentAttach && (currentAttach.data || currentAttach.longFilename || currentAttach.title)) {
      pendingAttachments.push(currentAttach);
    }
    currentAttach = null;
  };

  while (pos < bytes.byteLength) {
    checkAborted(options.signal);

    // Minimum TLV header: 1 level + 4 id + 4 length + 2 checksum = 11 bytes.
    if (pos + 9 > bytes.byteLength) {
      issues.push({
        rowIndex: null,
        severity: 'warning',
        code: 'TNEF_TRUNCATED',
        message: `Unexpected end of TNEF stream at byte ${pos}.`
      });
      break;
    }

    const level = bytes[pos]!;
    const attrTypeId = view.getUint32(pos + 1, true);
    const attrId = attrTypeId & 0xffff;
    const length = view.getUint32(pos + 5, true);
    pos += 9;

    if (pos + length + 2 > bytes.byteLength) {
      issues.push({
        rowIndex: null,
        severity: 'warning',
        code: 'TNEF_TRUNCATED',
        message: `Attribute 0x${attrId.toString(16)} length (${length}) exceeds remaining bytes.`
      });
      break;
    }

    const payload = bytes.subarray(pos, pos + length);
    const storedChecksum = view.getUint16(pos + length, true);
    pos += length + 2;

    const computedChecksum = computeTnefChecksum(payload);
    if (computedChecksum !== storedChecksum) {
      issues.push({
        rowIndex: null,
        severity: 'warning',
        code: 'TNEF_CHECKSUM_MISMATCH',
        message: `Checksum mismatch on TNEF attribute 0x${attrId.toString(16)} (expected ${storedChecksum}, got ${computedChecksum}).`
      });
    }

    const charset = codepageToCharset(oemCodepage);

    if (level === LVL_MESSAGE) {
      switch (attrId) {
        case ATT_TNEF_VERSION:
          if (payload.byteLength >= 4) {
            tnefVersion = new DataView(payload.buffer, payload.byteOffset, payload.byteLength).getUint32(0, true);
          }
          break;
        case ATT_OEM_CODEPAGE:
          if (payload.byteLength >= 4) {
            oemCodepage = new DataView(payload.buffer, payload.byteOffset, payload.byteLength).getUint32(0, true);
          }
          break;
        case ATT_SUBJECT:
          subject = decodeNullTerminated(payload, charset);
          break;
        case ATT_FROM:
          from = decodeNullTerminated(payload, charset);
          break;
        case ATT_MESSAGE_CLASS:
          messageClass = decodeNullTerminated(payload, 'ascii');
          break;
        case ATT_DATE_SENT:
          sentDate = parseTnefDate(payload);
          break;
        case ATT_BODY:
          bodyPlain = decodeNullTerminated(payload, charset);
          break;
        case ATT_RECIP_TABLE: {
          const parsedRecips = decodeRecipientTable(payload, charset);
          recipients.push(...parsedRecips);
          break;
        }
        case ATT_MAPI_PROPS: {
          const props = parseMapiProps(payload, charset);
          if (!subject && typeof props.get(PID_TAG_SUBJECT) === 'string') {
            subject = props.get(PID_TAG_SUBJECT) as string;
          }
          if (!from && typeof props.get(PID_TAG_SENDER_NAME) === 'string') {
            from = props.get(PID_TAG_SENDER_NAME) as string;
          }
          if (!bodyPlain && typeof props.get(PID_TAG_BODY) === 'string') {
            bodyPlain = props.get(PID_TAG_BODY) as string;
          }
          const htmlVal = props.get(PID_TAG_BODY_HTML);
          if (htmlVal instanceof Uint8Array) {
            bodyHtml = new TextDecoder('utf-8', { fatal: false }).decode(htmlVal);
          } else if (typeof htmlVal === 'string') {
            bodyHtml = htmlVal;
          }
          const rtfVal = props.get(PID_TAG_RTF_COMPRESSED);
          if (rtfVal instanceof Uint8Array) {
            try {
              bodyRtf = decompressRtf(rtfVal);
            } catch (err) {
              issues.push({
                rowIndex: null,
                severity: 'warning',
                code: 'RTF_DECOMPRESS_ERROR',
                message: err instanceof Error ? err.message : 'Failed to decompress RTF body.'
              });
            }
          }
          break;
        }
        default:
          skippedAttributes.push(`msg:0x${attrId.toString(16)}`);
          break;
      }
    } else if (level === LVL_ATTACHMENT) {
      if (attrId === ATT_ATTACH_RENDDATA) {
        flushAttachment();
        currentAttach = {};
      } else {
        if (!currentAttach) currentAttach = {};
        switch (attrId) {
          case ATT_ATTACH_TITLE:
            currentAttach.title = decodeNullTerminated(payload, charset);
            break;
          case ATT_ATTACH_DATA:
            currentAttach.data = payload.slice();
            break;
          case ATT_ATTACHMENT: {
            const props = parseMapiProps(payload, charset);
            const longName = props.get(PID_TAG_ATTACH_LONG_FILENAME) ?? props.get(PID_TAG_ATTACH_FILENAME);
            if (typeof longName === 'string' && longName) currentAttach.longFilename = longName;
            const mime = props.get(PID_TAG_ATTACH_MIME_TAG);
            if (typeof mime === 'string' && mime) currentAttach.mimeType = mime;
            const cid = props.get(PID_TAG_ATTACH_CONTENT_ID);
            if (typeof cid === 'string' && cid) currentAttach.contentId = cid;
            const bin = props.get(PID_TAG_ATTACH_DATA_BINARY);
            if (!currentAttach.data && bin instanceof Uint8Array) {
              currentAttach.data = bin.slice();
            }
            break;
          }
          default:
            skippedAttributes.push(`att:0x${attrId.toString(16)}`);
            break;
        }
      }
    } else {
      skippedAttributes.push(`lvl${level}:0x${attrId.toString(16)}`);
    }
  }
  flushAttachment();

  // Build sanitised attachments & extract embedded vCard / iCalendar payloads.
  const usedNames = new Set<string>();
  const attachments: SafeAttachment[] = [];
  const embeddedContacts: ContactRecord[] = [];
  const embeddedEvents: EmbeddedCalendarEvent[] = [];

  for (let i = 0; i < pendingAttachments.length; i++) {
    const p = pendingAttachments[i]!;
    if (!p.data) continue;

    const originalName = (p.longFilename ?? p.title ?? `attachment-${i + 1}.bin`).trim();
    const cleaned = sanitizeFilename(originalName, `attachment-${i + 1}.bin`);
    const sanitisedName = deduplicateFilename(cleaned.name, usedNames);

    if (cleaned.changed) {
      issues.push({
        rowIndex: null,
        severity: 'info',
        code: 'UNSAFE_FILENAME_SANITIZED',
        message: `Attachment filename "${originalName}" was sanitised to "${sanitisedName}".`
      });
    }

    const lower = sanitisedName.toLowerCase();
    const isTnef = hasTnefSignature(p.data) || p.mimeType === 'application/ms-tnef';
    const isVcard = lower.endsWith('.vcf') || p.mimeType === 'text/vcard' || p.mimeType === 'text/x-vcard';
    const isIcal = lower.endsWith('.ics') || p.mimeType === 'text/calendar';

    if (isVcard) {
      const parsed = parseVCardBytes(p.data);
      embeddedContacts.push(...parsed.contacts);
    }
    if (isIcal) {
      const rawIcs = new TextDecoder('utf-8', { fatal: false }).decode(p.data);
      embeddedEvents.push(...parseSimpleIcsEvents(rawIcs));
    }

    attachments.push({
      id: `tnef-att-${i + 1}`,
      sanitisedName,
      originalName,
      mimeType: p.mimeType ?? guessMimeFromExtension(lower),
      byteLength: p.data.byteLength,
      data: p.data,
      contentId: p.contentId,
      isTnef,
      isVcard,
      isIcal,
      warnings: cleaned.warnings
    });
  }

  // Provide plain text fallback when only HTML or RTF exists.
  if (!bodyPlain && bodyHtml) {
    bodyPlain = htmlToPlainText(bodyHtml);
  } else if (!bodyPlain && bodyRtf?.plainFallback) {
    bodyPlain = bodyRtf.plainFallback;
  }

  const hasContent = Boolean(bodyPlain || bodyHtml || bodyRtf?.rawRtf || attachments.length > 0 || embeddedContacts.length > 0 || embeddedEvents.length > 0 || subject || from);
  if (!hasContent && issues.some((i) => i.code === 'TNEF_TRUNCATED')) {
    issues.push({
      rowIndex: null,
      severity: 'error',
      code: 'TNEF_TRUNCATED',
      message: 'This winmail.dat file appears incomplete and no message or attachments could be read. Download it again or ask the sender to resend it.'
    });
  }

  return {
    validSignature: true,
    tnefVersion,
    oemCodepage,
    messageClass,
    subject,
    from,
    recipients,
    sentDate,
    bodyPlain,
    bodyHtml,
    bodyRtf,
    attachments,
    embeddedContacts,
    embeddedEvents,
    skippedAttributes,
    issues
  };
}

function emptyTnef(validSignature: boolean, issues: ConversionIssue[]): TnefContainer {
  return {
    validSignature,
    recipients: [],
    attachments: [],
    embeddedContacts: [],
    embeddedEvents: [],
    skippedAttributes: [],
    issues
  };
}

export function computeTnefChecksum(payload: Uint8Array): number {
  let sum = 0;
  for (let i = 0; i < payload.byteLength; i++) {
    sum = (sum + payload[i]!) & 0xffff;
  }
  return sum;
}

function decodeNullTerminated(bytes: Uint8Array, charset: string): string {
  let end = bytes.byteLength;
  while (end > 0 && bytes[end - 1] === 0) end--;
  return decodeBytesWithCharset(bytes.subarray(0, end), charset).trim();
}

function align4(n: number): number {
  return (n + 3) & ~3;
}

function parseTnefDate(payload: Uint8Array): string | undefined {
  // TNEF DTR struct: 6 uint16 LE fields (year, month, day, hour, minute, second, [dayOfWeek]).
  if (payload.byteLength < 12) return undefined;
  const v = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
  const year = v.getUint16(0, true);
  const month = v.getUint16(2, true);
  const day = v.getUint16(4, true);
  const hour = v.getUint16(6, true);
  const min = v.getUint16(8, true);
  const sec = v.getUint16(10, true);
  if (year < 1970 || month < 1 || month > 12 || day < 1 || day > 31) return undefined;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(min)}:${pad(sec)}Z`;
}

function decodeRecipientTable(payload: Uint8Array, charset: string): string[] {
  if (payload.byteLength < 4) return [];
  const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
  const count = view.getUint32(0, true);
  const out: string[] = [];
  let pos = 4;

  for (let i = 0; i < count && pos + 4 <= payload.byteLength; i++) {
    const propsCount = view.getUint32(pos, true);
    pos += 4;
    const { props, nextPos } = readMapiPropList(payload, pos, propsCount, charset);
    pos = nextPos;
    const display = props.get(0x3001); // PidTagDisplayName
    const addr = props.get(0x3003); // PidTagEmailAddress
    if (typeof display === 'string' && typeof addr === 'string' && addr) {
      out.push(`${display} <${addr}>`);
    } else if (typeof addr === 'string' && addr) {
      out.push(addr);
    } else if (typeof display === 'string' && display) {
      out.push(display);
    }
  }
  return out;
}

function parseMapiProps(payload: Uint8Array, charset: string): Map<number, string | Uint8Array | number | boolean> {
  if (payload.byteLength < 4) return new Map();
  const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
  const count = view.getUint32(0, true);
  return readMapiPropList(payload, 4, count, charset).props;
}

function readMapiPropList(
  payload: Uint8Array,
  startPos: number,
  count: number,
  charset: string
): { props: Map<number, string | Uint8Array | number | boolean>; nextPos: number } {
  const props = new Map<number, string | Uint8Array | number | boolean>();
  const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
  let pos = startPos;

  for (let i = 0; i < count; i++) {
    if (pos + 4 > payload.byteLength) break;
    const propTypeRaw = view.getUint16(pos, true);
    const propId = view.getUint16(pos + 2, true);
    pos += 4;

    // Skip named property GUID/kind/id header if propId >= 0x8000.
    if (propId >= 0x8000) {
      if (pos + 20 > payload.byteLength) break;
      const kind = view.getUint32(pos + 16, true);
      pos += 20;
      if (kind === 0x0000) {
        if (pos + 4 > payload.byteLength) break;
        pos += 4;
      } else if (kind === 0x0001) {
        if (pos + 4 > payload.byteLength) break;
        const nameLen = view.getUint32(pos, true);
        pos += 4 + align4(nameLen);
      }
    }

    const isMulti = (propTypeRaw & MV_FLAG) !== 0;
    const propType = propTypeRaw & ~MV_FLAG;

    if (isMulti) {
      if (pos + 4 > payload.byteLength) break;
      const mvCount = view.getUint32(pos, true);
      pos += 4;
      for (let m = 0; m < mvCount && pos < payload.byteLength; m++) {
        const res = readSingleMapiValue(payload, view, pos, propType, charset);
        if (!res) return { props, nextPos: pos };
        pos = res.nextPos;
      }
      continue;
    }

    if (propType === PT_STRING8 || propType === PT_UNICODE || propType === PT_BINARY || propType === PT_OBJECT) {
      if (pos + 4 > payload.byteLength) break;
      const valCount = view.getUint32(pos, true);
      pos += 4;
      let lastVal: string | Uint8Array | undefined;
      for (let v = 0; v < valCount; v++) {
        const res = readSingleMapiValue(payload, view, pos, propType, charset);
        if (!res) return { props, nextPos: pos };
        pos = res.nextPos;
        lastVal = res.value as string | Uint8Array;
      }
      if (lastVal !== undefined) props.set(propId, lastVal);
    } else {
      const res = readSingleMapiValue(payload, view, pos, propType, charset);
      if (!res) break;
      pos = res.nextPos;
      if (res.value !== undefined) props.set(propId, res.value);
    }
  }

  return { props, nextPos: pos };
}

function readSingleMapiValue(
  payload: Uint8Array,
  view: DataView,
  pos: number,
  propType: number,
  charset: string
): { value: string | Uint8Array | number | boolean | undefined; nextPos: number } | null {
  switch (propType) {
    case PT_SHORT:
      if (pos + 4 > payload.byteLength) return null;
      return { value: view.getInt16(pos, true), nextPos: pos + 4 };
    case PT_BOOLEAN:
      if (pos + 4 > payload.byteLength) return null;
      return { value: view.getUint16(pos, true) !== 0, nextPos: pos + 4 };
    case PT_LONG:
    case PT_ERROR:
      if (pos + 4 > payload.byteLength) return null;
      return { value: view.getInt32(pos, true), nextPos: pos + 4 };
    case PT_FLOAT:
      if (pos + 4 > payload.byteLength) return null;
      return { value: view.getFloat32(pos, true), nextPos: pos + 4 };
    case PT_DOUBLE:
    case PT_APPTIME:
    case PT_CURRENCY:
    case PT_I8:
    case PT_SYSTIME:
      if (pos + 8 > payload.byteLength) return null;
      return { value: undefined, nextPos: pos + 8 };
    case PT_CLSID:
      if (pos + 16 > payload.byteLength) return null;
      return { value: undefined, nextPos: pos + 16 };
    case PT_STRING8: {
      if (pos + 4 > payload.byteLength) return null;
      const len = view.getUint32(pos, true);
      const start = pos + 4;
      const padded = align4(len);
      if (start + padded > payload.byteLength) return null;
      const text = decodeNullTerminated(payload.subarray(start, start + len), charset);
      return { value: text, nextPos: start + padded };
    }
    case PT_UNICODE: {
      if (pos + 4 > payload.byteLength) return null;
      const len = view.getUint32(pos, true);
      const start = pos + 4;
      const padded = align4(len);
      if (start + padded > payload.byteLength) return null;
      let end = len;
      while (end >= 2 && payload[start + end - 2] === 0 && payload[start + end - 1] === 0) end -= 2;
      const text = new TextDecoder('utf-16le', { fatal: false }).decode(payload.subarray(start, start + end));
      return { value: text, nextPos: start + padded };
    }
    case PT_BINARY:
    case PT_OBJECT: {
      if (pos + 4 > payload.byteLength) return null;
      const len = view.getUint32(pos, true);
      const start = pos + 4;
      const padded = align4(len);
      if (start + padded > payload.byteLength) return null;
      return { value: payload.subarray(start, start + len), nextPos: start + padded };
    }
    default:
      return null;
  }
}

export function parseSimpleIcsEvents(rawIcs: string): EmbeddedCalendarEvent[] {
  const unfolded = rawIcs.replace(/\r?\n[ \t]/g, '');
  const events: EmbeddedCalendarEvent[] = [];
  const blocks = unfolded.split(/BEGIN:VEVENT/i).slice(1);

  for (const block of blocks) {
    const endIdx = block.search(/END:VEVENT/i);
    const body = endIdx >= 0 ? block.slice(0, endIdx) : block;
    const getField = (key: string) => {
      const m = new RegExp(`^${key}(?:;[^:]*)?:(.*)$`, 'im').exec(body);
      return m?.[1]?.trim();
    };
    events.push({
      summary: getField('SUMMARY'),
      dtStart: getField('DTSTART'),
      dtEnd: getField('DTEND'),
      location: getField('LOCATION'),
      rawIcs: `BEGIN:VEVENT${body}END:VEVENT`
    });
  }
  return events;
}

export function createZipFromAttachments(attachments: readonly SafeAttachment[]): Uint8Array {
  const files: Record<string, Uint8Array> = {};
  const used = new Set<string>();
  for (const att of attachments) {
    const name = deduplicateFilename(sanitizeFilename(att.sanitisedName).name, used);
    files[name] = att.data;
  }
  return zipSync(files, { level: 6 });
}

function guessMimeFromExtension(lowerName: string): string {
  if (lowerName.endsWith('.pdf')) return 'application/pdf';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  if (lowerName.endsWith('.gif')) return 'image/gif';
  if (lowerName.endsWith('.txt')) return 'text/plain';
  if (lowerName.endsWith('.csv')) return 'text/csv';
  if (lowerName.endsWith('.vcf')) return 'text/vcard';
  if (lowerName.endsWith('.ics')) return 'text/calendar';
  if (lowerName.endsWith('.zip')) return 'application/zip';
  if (lowerName.endsWith('.dat')) return 'application/octet-stream';
  return 'application/octet-stream';
}
