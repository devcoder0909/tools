import { zipSync } from 'fflate';
import {
  decodeBytes,
  decodeQuotedPrintable,
  encodeQuotedPrintableVCard21,
  stripBom
} from './encoding.ts';
import { deduplicateFilename, isGenomicsVcfContent, sanitizeFilename } from './sanitize.ts';
import {
  checkAborted,
  LIMITS,
  type ContactRecord,
  type ConversionIssue,
  type ParseOptions,
  type PostalAddress,
  type TypedValue,
  type VCardVersion
} from './types.ts';

export interface ParseVCardResult {
  contacts: ContactRecord[];
  issues: ConversionIssue[];
}

export function parseVCardBytes(bytes: Uint8Array, options: ParseOptions & { encoding?: string } = {}): ParseVCardResult {
  const maxBytes = options.maxBytes ?? LIMITS.MAX_CONTACT_FILE_BYTES;
  if (bytes.byteLength > maxBytes) {
    return {
      contacts: [],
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

  checkAborted(options.signal);
  const decoded = decodeBytes(bytes, options.encoding);
  const issues: ConversionIssue[] = [];
  if (decoded.usedFallback) {
    issues.push({
      rowIndex: null,
      severity: 'warning',
      code: 'INVALID_ENCODING_FALLBACK',
      message: 'File was not valid UTF-8; decoded using Windows-1252.'
    });
  }
  const result = parseVCardString(decoded.text, options);
  return { contacts: result.contacts, issues: [...issues, ...result.issues] };
}

export function parseVCardString(rawText: string, options: ParseOptions = {}): ParseVCardResult {
  const text = stripBom(rawText);
  const issues: ConversionIssue[] = [];

  if (isGenomicsVcfContent(text)) {
    return {
      contacts: [],
      issues: [
        {
          rowIndex: 1,
          severity: 'error',
          code: 'GENOMICS_VCF_DETECTED',
          message: 'This file uses genomics Variant Call Format (##fileformat=VCF). ZixTool only supports contact vCard (.vcf) files.'
        }
      ]
    };
  }

  const maxContacts = options.maxContacts ?? LIMITS.MAX_CONTACTS;
  const physicalLines = text.split(/\r\n|\r|\n/);
  const logicalLines = unfoldVCardLines(physicalLines, issues);

  const contacts: ContactRecord[] = [];
  let activeProps: string[] | null = null;
  let cardStartLine = 0;

  for (let i = 0; i < logicalLines.length; i++) {
    if (i > 0 && i % 1000 === 0) {
      checkAborted(options.signal);
    }

    const line = logicalLines[i]!;
    if (!line.trim()) continue;

    const upper = line.trim().toUpperCase();
    if (upper === 'BEGIN:VCARD') {
      activeProps = [];
      cardStartLine = i + 1;
      continue;
    }

    if (upper === 'END:VCARD') {
      if (activeProps !== null) {
        if (contacts.length >= maxContacts) {
          issues.push({
            rowIndex: cardStartLine,
            severity: 'warning',
            code: 'ROW_LIMIT_EXCEEDED',
            message: `Reached the ${maxContacts}-contact limit; remaining vCards were skipped.`
          });
          activeProps = null;
          break;
        }
        const contact = buildContactFromProps(activeProps, contacts.length + 1, cardStartLine);
        issues.push(...contact.issues);
        contacts.push(contact);
        options.onProgress?.({ phase: 'parse-vcard', current: contacts.length, total: Math.max(contacts.length, 1) });
      }
      activeProps = null;
      continue;
    }

    if (activeProps !== null) {
      activeProps.push(line);
    }
  }

  if (activeProps !== null && activeProps.length > 0 && contacts.length < maxContacts) {
    issues.push({
      rowIndex: cardStartLine,
      severity: 'warning',
      code: 'MALFORMED_ROW',
      message: 'Final vCard was missing END:VCARD and was recovered best-effort.'
    });
    const contact = buildContactFromProps(activeProps, contacts.length + 1, cardStartLine);
    contacts.push(contact);
  }

  return { contacts, issues };
}

/**
 * Unfolds both RFC 2426/6350 continuation lines (leading space/tab) and vCard 2.1
 * QUOTED-PRINTABLE soft line breaks (trailing '=').
 */
function unfoldVCardLines(physicalLines: readonly string[], issues: ConversionIssue[]): string[] {
  const out: string[] = [];
  let inQuotedPrintable = false;
  let repairedQp = false;

  for (let i = 0; i < physicalLines.length; i++) {
    const raw = physicalLines[i]!;
    if (out.length === 0) {
      out.push(raw);
      inQuotedPrintable = isQuotedPrintablePropertyLine(raw);
      continue;
    }

    // vCard 2.1 QP continuation: previous line ends with '=' (while inside a QP property).
    if (inQuotedPrintable && out[out.length - 1]!.endsWith('=')) {
      const prev = out[out.length - 1]!;
      out[out.length - 1] = prev.slice(0, -1) + raw;
      repairedQp = true;
      continue;
    }

    // RFC 2426 / RFC 6350 folding: continuation starts with SP or HTAB.
    if (raw.startsWith(' ') || raw.startsWith('\t')) {
      out[out.length - 1] += raw.slice(1);
      continue;
    }

    // Fallback for malformed vCard 2.1 base64 photo continuations that lack leading space:
    // If previous line is a PHOTO/LOGO property and current line looks like pure base64 without ':'.
    const prevUpper = out[out.length - 1]!.slice(0, 24).toUpperCase();
    if (
      (prevUpper.startsWith('PHOTO') || prevUpper.startsWith('LOGO')) &&
      raw.length > 0 &&
      !raw.includes(':') &&
      /^[A-Za-z0-9+/=]+$/.test(raw.trim())
    ) {
      out[out.length - 1] += raw.trim();
      continue;
    }

    out.push(raw);
    inQuotedPrintable = isQuotedPrintablePropertyLine(raw);
  }

  if (repairedQp) {
    issues.push({
      rowIndex: null,
      severity: 'info',
      code: 'VCARD_FOLD_OR_QP_REPAIRED',
      message: 'Unfolded vCard 2.1 quoted-printable soft line breaks.'
    });
  }

  return out;
}

function isQuotedPrintablePropertyLine(line: string): boolean {
  const colonIdx = findUnquotedColon(line);
  if (colonIdx === -1) return false;
  const header = line.slice(0, colonIdx).toUpperCase();
  return /QUOTED-PRINTABLE/.test(header);
}

function findUnquotedColon(line: string): number {
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (ch === ':' && !inQuotes) return i;
  }
  return -1;
}

interface ParsedProp {
  name: string;
  params: Map<string, string[]>;
  rawValue: string;
}

function parsePropertyLine(line: string): ParsedProp | null {
  const colonIdx = findUnquotedColon(line);
  if (colonIdx === -1) return null;

  const left = line.slice(0, colonIdx);
  const rawValue = line.slice(colonIdx + 1);

  const segments = splitUnquoted(left, ';');
  const rawName = (segments[0] ?? '').trim();
  // Strip optional group prefix (e.g. "item1.TEL" -> "TEL").
  const dotIdx = rawName.lastIndexOf('.');
  const name = (dotIdx >= 0 ? rawName.slice(dotIdx + 1) : rawName).toUpperCase();
  if (!name) return null;

  const params = new Map<string, string[]>();
  for (let i = 1; i < segments.length; i++) {
    const seg = segments[i]!.trim();
    if (!seg) continue;
    const eqIdx = seg.indexOf('=');
    if (eqIdx === -1) {
      // Bare vCard 2.1 parameter token such as HOME, CELL, WORK, PREF, QUOTED-PRINTABLE, BASE64.
      const upper = seg.toUpperCase();
      if (upper === 'QUOTED-PRINTABLE' || upper === 'BASE64' || upper === 'B') {
        appendParam(params, 'ENCODING', upper);
      } else if (upper === 'PREF') {
        appendParam(params, 'PREF', '1');
      } else {
        appendParam(params, 'TYPE', upper);
      }
    } else {
      const k = seg.slice(0, eqIdx).trim().toUpperCase();
      const rawV = seg.slice(eqIdx + 1).trim();
      const unquoted = rawV.startsWith('"') && rawV.endsWith('"') ? rawV.slice(1, -1) : rawV;
      for (const part of unquoted.split(',')) {
        const clean = part.trim();
        if (clean) appendParam(params, k, clean);
      }
    }
  }

  return { name, params, rawValue };
}

function appendParam(map: Map<string, string[]>, key: string, val: string): void {
  const existing = map.get(key);
  if (existing) existing.push(val);
  else map.set(key, [val]);
}

function buildContactFromProps(lines: readonly string[], index: number, sourceLine: number): ContactRecord {
  const nameParts = { family: '', given: '', additional: '', prefix: '', suffix: '' };
  let formattedName = '';
  let nickname: string | undefined;
  let organization: string | undefined;
  let title: string | undefined;
  let role: string | undefined;
  let birthday: string | undefined;
  let anniversary: string | undefined;
  const noteParts: string[] = [];
  const categories: string[] = [];
  const phones: TypedValue[] = [];
  const emails: TypedValue[] = [];
  const urls: TypedValue[] = [];
  const addresses: PostalAddress[] = [];
  const unsupported: string[] = [];
  let rawVersion: VCardVersion | undefined;
  let photoMeta: ContactRecord['photoMeta'];
  const cardIssues: ConversionIssue[] = [];

  for (const line of lines) {
    const prop = parsePropertyLine(line);
    if (!prop) continue;

    if (prop.name === 'VERSION') {
      const v = prop.rawValue.trim();
      if (v === '2.1' || v === '3.0' || v === '4.0') rawVersion = v;
      continue;
    }

    // Handle PHOTO safely without storing megabytes of base64 in ContactRecord.
    if (prop.name === 'PHOTO') {
      const encoding = (prop.params.get('ENCODING') ?? []).join(',').toUpperCase();
      const rawVal = prop.rawValue.trim();
      const types = prop.params.get('TYPE') ?? [];
      const mediaType = prop.params.get('MEDIATYPE')?.[0];
      let byteLength = rawVal.length;
      if (encoding === 'B' || encoding === 'BASE64' || rawVal.startsWith('data:')) {
        const b64Part = rawVal.startsWith('data:') ? (rawVal.split(',')[1] ?? '') : rawVal;
        const cleanLen = b64Part.replace(/\s+/g, '').length;
        const padding = b64Part.endsWith('==') ? 2 : b64Part.endsWith('=') ? 1 : 0;
        byteLength = Math.max(0, Math.floor((cleanLen * 3) / 4) - padding);
      }
      photoMeta = {
        present: true,
        mimeType: mediaType ?? (types[0] ? `image/${types[0].toLowerCase()}` : undefined),
        byteLength,
        inlineHandling: 'skipped-in-table'
      };
      continue;
    }

    const encoding = (prop.params.get('ENCODING') ?? []).map((e) => e.toUpperCase());
    const charset = prop.params.get('CHARSET')?.[0] ?? 'utf-8';
    const isQp = encoding.includes('QUOTED-PRINTABLE');
    const types = (prop.params.get('TYPE') ?? []).map((t) => t.toUpperCase());
    const prefRaw = prop.params.get('PREF')?.[0];
    const pref = prefRaw ? Number.parseInt(prefRaw, 10) : undefined;

    const decodeScalar = (raw: string): string => {
      if (isQp) return decodeQuotedPrintable(raw, charset);
      return unescapeVCardValue(raw);
    };

    switch (prop.name) {
      case 'FN':
        formattedName = decodeScalar(prop.rawValue);
        break;
      case 'N': {
        const parts = splitEscapedSemicolon(prop.rawValue).map(decodeScalar);
        nameParts.family = parts[0] ?? '';
        nameParts.given = parts[1] ?? '';
        nameParts.additional = parts[2] ?? '';
        nameParts.prefix = parts[3] ?? '';
        nameParts.suffix = parts[4] ?? '';
        break;
      }
      case 'NICKNAME':
        nickname = decodeScalar(prop.rawValue);
        break;
      case 'ORG': {
        const parts = splitEscapedSemicolon(prop.rawValue).map(decodeScalar).filter(Boolean);
        organization = parts.join(' - ');
        break;
      }
      case 'TITLE':
        title = decodeScalar(prop.rawValue);
        break;
      case 'ROLE':
        role = decodeScalar(prop.rawValue);
        break;
      case 'TEL': {
        let val = decodeScalar(prop.rawValue).trim();
        if (/^tel:/i.test(val)) {
          val = val.slice(4);
          // Strip RFC 3966 parameters like ;ext=123 into readable form or keep verbatim.
          val = val.replace(/;ext=/i, ' ext. ');
        }
        if (val) phones.push({ value: val, types, pref: Number.isFinite(pref) ? pref : undefined, warnings: [] });
        break;
      }
      case 'EMAIL': {
        const val = decodeScalar(prop.rawValue).trim();
        if (val) emails.push({ value: val, types, pref: Number.isFinite(pref) ? pref : undefined, warnings: [] });
        break;
      }
      case 'ADR': {
        const parts = splitEscapedSemicolon(prop.rawValue).map(decodeScalar);
        addresses.push({
          poBox: parts[0] ?? '',
          extended: parts[1] ?? '',
          street: parts[2] ?? '',
          locality: parts[3] ?? '',
          region: parts[4] ?? '',
          postalCode: parts[5] ?? '',
          country: parts[6] ?? '',
          types
        });
        break;
      }
      case 'URL': {
        const val = decodeScalar(prop.rawValue).trim();
        if (val) urls.push({ value: val, types, warnings: [] });
        break;
      }
      case 'BDAY':
        birthday = decodeScalar(prop.rawValue).trim();
        break;
      case 'ANNIVERSARY':
        anniversary = decodeScalar(prop.rawValue).trim();
        break;
      case 'NOTE': {
        const val = decodeScalar(prop.rawValue);
        if (val) noteParts.push(val);
        break;
      }
      case 'CATEGORIES': {
        const items = isQp
          ? decodeQuotedPrintable(prop.rawValue, charset).split(',')
          : splitUnescapedComma(prop.rawValue).map(unescapeVCardValue);
        for (const item of items) {
          const clean = item.trim();
          if (clean) categories.push(clean);
        }
        break;
      }
      case 'REV':
      case 'UID':
      case 'PRODID':
      case 'KIND':
      case 'N_ALT':
        break;
      default:
        if (!unsupported.includes(prop.name)) unsupported.push(prop.name);
        break;
    }
  }

  if (!formattedName) {
    formattedName = [nameParts.prefix, nameParts.given, nameParts.additional, nameParts.family, nameParts.suffix]
      .filter(Boolean)
      .join(' ');
  }
  if (!formattedName) {
    formattedName = organization ?? emails[0]?.value ?? phones[0]?.value ?? '';
    if (!formattedName) {
      cardIssues.push({
        rowIndex: sourceLine,
        severity: 'warning',
        code: 'MISSING_NAME',
        message: `Contact #${index} has no FN, N, ORG, EMAIL, or TEL value.`
      });
    }
  }

  return {
    id: `contact-${index}`,
    sourceRow: sourceLine,
    formattedName,
    nameParts,
    nickname,
    organization,
    title,
    role,
    phones,
    emails,
    addresses,
    urls,
    birthday,
    anniversary,
    notes: noteParts.length > 0 ? noteParts.join('\n') : undefined,
    categories,
    photoMeta,
    rawVersion,
    unsupportedProperties: unsupported,
    issues: cardIssues
  };
}

function splitUnquoted(input: string, sep: string): string[] {
  const parts: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!;
    if (ch === '"') {
      inQuotes = !inQuotes;
      current += ch;
    } else if (ch === sep && !inQuotes) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return parts;
}

function splitEscapedSemicolon(input: string): string[] {
  return splitEscaped(input, ';');
}

function splitUnescapedComma(input: string): string[] {
  return splitEscaped(input, ',');
}

function splitEscaped(input: string, sep: string): string[] {
  const parts: string[] = [];
  let current = '';
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!;
    if (ch === '\\' && i + 1 < input.length) {
      current += ch + input[i + 1]!;
      i++;
    } else if (ch === sep) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return parts;
}

export function unescapeVCardValue(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!;
    if (ch === '\\' && i + 1 < input.length) {
      const next = input[i + 1]!;
      if (next === 'n' || next === 'N') {
        out += '\n';
        i++;
        continue;
      }
      if (next === '\\' || next === ',' || next === ';') {
        out += next;
        i++;
        continue;
      }
    }
    out += ch;
  }
  return out;
}

export function escapeVCardValue(input: string): string {
  return input
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

/**
 * Folds a logical vCard 3.0 / 4.0 line at <= maxOctets UTF-8 bytes using CRLF + single space.
 * Never splits a multi-byte UTF-8 sequence or UTF-16 surrogate pair.
 */
export function foldVCardLine(line: string, maxOctets = 75): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).byteLength <= maxOctets) return line;

  const parts: string[] = [];
  let current = '';
  let currentBytes = 0;
  let limit = maxOctets;

  for (const ch of line) {
    const chBytes = encoder.encode(ch).byteLength;
    if (currentBytes + chBytes > limit && current.length > 0) {
      parts.push(current);
      current = ch;
      currentBytes = chBytes;
      // Continuation lines start with a leading space (1 octet), leaving maxOctets - 1.
      limit = maxOctets - 1;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current.length > 0) parts.push(current);
  return parts.join('\r\n ');
}

function needsVCard21Qp(value: string): boolean {
  return /[^\x20-\x7E]|[\r\n]/.test(value);
}

function formatProp(name: string, params: string[], value: string, version: VCardVersion, isStructured = false): string {
  if (version === '2.1') {
    if (needsVCard21Qp(value)) {
      if (isStructured) {
        // Keep ';' separators literal in N/ADR while QP-encoding each component that needs it.
        const encodedParts = value.split(';').map((part) => encodeQuotedPrintableVCard21(part));
        const allParams = [...params, 'CHARSET=UTF-8', 'ENCODING=QUOTED-PRINTABLE'].join(';');
        return `${name};${allParams}:${encodedParts.join(';')}`;
      }
      const allParams = [...params, 'CHARSET=UTF-8', 'ENCODING=QUOTED-PRINTABLE'].join(';');
      const header = `${name};${allParams}:`;
      const qp = encodeQuotedPrintableVCard21(value, 76);
      // If header + first line fits, keep inline; otherwise start QP right after ':'.
      return `${header}${qp}`;
    }
    const pfx = params.length > 0 ? `${name};${params.join(';')}:` : `${name}:`;
    return `${pfx}${value}`;
  }

  // vCard 3.0 & 4.0: UTF-8 + backslash escaping + 75-octet folding.
  const pfx = params.length > 0 ? `${name};${params.join(';')}:` : `${name}:`;
  return foldVCardLine(`${pfx}${value}`, 75);
}

export function serializeContactToVCard(contact: ContactRecord, version: VCardVersion = '3.0'): string {
  const lines: string[] = ['BEGIN:VCARD', `VERSION:${version}`];

  const fn = contact.formattedName || [contact.nameParts.given, contact.nameParts.family].filter(Boolean).join(' ') || 'Unnamed';
  const np = contact.nameParts;

  if (version === '2.1') {
    const nRaw = [np.family, np.given, np.additional, np.prefix, np.suffix].join(';');
    lines.push(formatProp('N', [], nRaw, version, true));
    lines.push(formatProp('FN', [], fn, version));
  } else {
    const nEsc = [np.family, np.given, np.additional, np.prefix, np.suffix].map(escapeVCardValue).join(';');
    lines.push(formatProp('N', [], nEsc, version, true));
    lines.push(formatProp('FN', [], escapeVCardValue(fn), version));
  }

  if (contact.nickname) {
    lines.push(formatProp('NICKNAME', [], version === '2.1' ? contact.nickname : escapeVCardValue(contact.nickname), version));
  }
  if (contact.organization) {
    lines.push(formatProp('ORG', [], version === '2.1' ? contact.organization : escapeVCardValue(contact.organization), version));
  }
  if (contact.title) {
    lines.push(formatProp('TITLE', [], version === '2.1' ? contact.title : escapeVCardValue(contact.title), version));
  }
  if (contact.role) {
    lines.push(formatProp('ROLE', [], version === '2.1' ? contact.role : escapeVCardValue(contact.role), version));
  }

  for (const tel of contact.phones) {
    const types = tel.types.length > 0 ? tel.types : ['CELL'];
    if (version === '4.0') {
      const typeParam = `TYPE="${types.map((t) => t.toLowerCase()).join(',')}"`;
      const telUriCandidate = tel.value.replace(/[\s().-]/g, '');
      if (/^\+?\d+$/.test(telUriCandidate)) {
        lines.push(formatProp('TEL', ['VALUE=uri', typeParam], `tel:${telUriCandidate}`, version));
      } else {
        lines.push(formatProp('TEL', ['VALUE=text', typeParam], escapeVCardValue(tel.value), version));
      }
    } else if (version === '3.0') {
      lines.push(formatProp('TEL', [`TYPE=${types.join(',')}`], tel.value, version));
    } else {
      lines.push(formatProp('TEL', types, tel.value, version));
    }
  }

  for (const email of contact.emails) {
    const types = email.types.length > 0 ? email.types : ['INTERNET'];
    if (version === '4.0') {
      lines.push(formatProp('EMAIL', [`TYPE="${types.map((t) => t.toLowerCase()).join(',')}"`], escapeVCardValue(email.value), version));
    } else if (version === '3.0') {
      lines.push(formatProp('EMAIL', [`TYPE=${types.join(',')}`], email.value, version));
    } else {
      lines.push(formatProp('EMAIL', types.includes('INTERNET') ? types : ['INTERNET', ...types], email.value, version));
    }
  }

  for (const adr of contact.addresses) {
    const types = adr.types.length > 0 ? adr.types : ['HOME'];
    const parts = [adr.poBox, adr.extended, adr.street, adr.locality, adr.region, adr.postalCode, adr.country];
    if (version === '4.0') {
      lines.push(formatProp('ADR', [`TYPE="${types.map((t) => t.toLowerCase()).join(',')}"`], parts.map(escapeVCardValue).join(';'), version, true));
    } else if (version === '3.0') {
      lines.push(formatProp('ADR', [`TYPE=${types.join(',')}`], parts.map(escapeVCardValue).join(';'), version, true));
    } else {
      lines.push(formatProp('ADR', types, parts.join(';'), version, true));
    }
  }

  for (const url of contact.urls) {
    lines.push(formatProp('URL', [], version === '2.1' ? url.value : escapeVCardValue(url.value), version));
  }
  if (contact.birthday) {
    lines.push(formatProp('BDAY', [], contact.birthday, version));
  }
  if (contact.anniversary && version === '4.0') {
    lines.push(formatProp('ANNIVERSARY', [], contact.anniversary, version));
  }
  if (contact.notes) {
    lines.push(formatProp('NOTE', [], version === '2.1' ? contact.notes : escapeVCardValue(contact.notes), version));
  }
  if (contact.categories.length > 0) {
    const val = version === '2.1' ? contact.categories.join(',') : contact.categories.map(escapeVCardValue).join(',');
    lines.push(formatProp('CATEGORIES', [], val, version));
  }

  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export function serializeContactsToVCard(contacts: readonly ContactRecord[], version: VCardVersion = '3.0'): string {
  if (contacts.length === 0) return '';
  return contacts.map((c) => serializeContactToVCard(c, version)).join('\r\n') + '\r\n';
}

export function serializeContactsToZip(contacts: readonly ContactRecord[], version: VCardVersion = '3.0'): Uint8Array {
  const used = new Set<string>();
  const encoder = new TextEncoder();
  const files: Record<string, Uint8Array> = {};

  for (let i = 0; i < contacts.length; i++) {
    const contact = contacts[i]!;
    const rawBase = (contact.formattedName || `contact-${i + 1}`).trim();
    const clean = sanitizeFilename(`${rawBase}.vcf`, `contact-${i + 1}.vcf`).name;
    const unique = deduplicateFilename(clean, used);
    files[unique] = encoder.encode(`${serializeContactToVCard(contact, version)}\r\n`);
  }

  return zipSync(files, { level: 6 });
}
