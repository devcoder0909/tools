import { decodeBytes } from './encoding.ts';
import { isGenomicsVcfContent } from './sanitize.ts';
import { hasTnefSignature, parseTnefBytes } from './tnef.ts';
import {
  LIMITS,
  type ConversionIssue,
  type DatDetectedKind,
  type DatInspectionResult,
  type ParseOptions
} from './types.ts';

/**
 * Inspects a `.dat` file honestly by file signature (magic bytes) rather than extension.
 * Parses TNEF (`winmail.dat`) automatically, previews plain text safely, and shows a
 * bounded hex/ASCII slice for unknown proprietary `.dat` files.
 */
export function inspectDatBytes(
  bytes: Uint8Array,
  options: ParseOptions & { fileName?: string } = {}
): DatInspectionResult {
  const fileName = options.fileName ?? 'unknown.dat';
  const signatureHex = formatHexInline(bytes.subarray(0, 16));
  const hexPreview = formatHexDump(bytes.subarray(0, LIMITS.MAX_HEX_PREVIEW_BYTES));
  const issues: ConversionIssue[] = [];

  if (bytes.byteLength > (options.maxBytes ?? LIMITS.MAX_ATTACHMENT_FILE_BYTES)) {
    return {
      fileName,
      byteLength: bytes.byteLength,
      detectedKind: 'unknown_binary',
      signatureHex,
      hexPreview,
      honestNote: 'File exceeds the browser safety size limit.',
      issues: [
        {
          rowIndex: null,
          severity: 'error',
          code: 'SIZE_LIMIT_EXCEEDED',
          message: `File size (${bytes.byteLength} bytes) exceeds the allowed limit.`
        }
      ]
    };
  }

  // 1. Binary magic-byte signatures.
  if (hasTnefSignature(bytes)) {
    const tnef = parseTnefBytes(bytes, options);
    return {
      fileName,
      byteLength: bytes.byteLength,
      detectedKind: 'tnef',
      signatureHex,
      hexPreview,
      tnef,
      honestNote: 'Detected Microsoft TNEF (winmail.dat) email container by signature 0x223E9F78.',
      issues: tnef.issues
    };
  }

  const binaryMatch = matchBinarySignature(bytes);
  if (binaryMatch) {
    return {
      fileName,
      byteLength: bytes.byteLength,
      detectedKind: binaryMatch.kind,
      signatureHex,
      hexPreview,
      honestNote: binaryMatch.note,
      issues: [
        {
          rowIndex: null,
          severity: 'info',
          code: 'UNSUPPORTED_DAT_FORMAT',
          message: binaryMatch.note
        }
      ]
    };
  }

  // 2. Text-based signatures & plain text inspection.
  if (looksLikeText(bytes)) {
    const decoded = decodeBytes(bytes);
    const sample = decoded.text.slice(0, LIMITS.MAX_TEXT_PREVIEW_CHARS);
    const trimmed = sample.trimStart();

    if (isGenomicsVcfContent(trimmed)) {
      return {
        fileName,
        byteLength: bytes.byteLength,
        detectedKind: 'genomics_vcf',
        signatureHex,
        previewText: sample,
        hexPreview,
        honestNote: 'Detected genomics Variant Call Format (##fileformat=VCF). Contact tools do not process genomic VCF files.',
        issues: [
          {
            rowIndex: 1,
            severity: 'error',
            code: 'GENOMICS_VCF_DETECTED',
            message: 'Genomics VCF files are not supported.'
          }
        ]
      };
    }

    if (/^BEGIN:VCARD/i.test(trimmed)) {
      return {
        fileName,
        byteLength: bytes.byteLength,
        detectedKind: 'vcf',
        signatureHex,
        previewText: sample,
        hexPreview,
        honestNote: 'This .dat file contains vCard contact data. Open it with the VCF to CSV or VCF to Excel tool.',
        issues
      };
    }

    if (/^BEGIN:VCALENDAR/i.test(trimmed)) {
      return {
        fileName,
        byteLength: bytes.byteLength,
        detectedKind: 'ics',
        signatureHex,
        previewText: sample,
        hexPreview,
        honestNote: 'This .dat file contains iCalendar (.ics) event data.',
        issues
      };
    }

    if (/^(From|Return-Path|Received|Subject|MIME-Version|Date):\s/im.test(trimmed.slice(0, 1024)) && /\r?\n\r?\n/.test(sample)) {
      return {
        fileName,
        byteLength: bytes.byteLength,
        detectedKind: 'eml',
        signatureHex,
        previewText: sample,
        hexPreview,
        honestNote: 'This .dat file looks like an email message (.eml). Open it with the EML viewer to read headers and attachments.',
        issues
      };
    }

    return {
      fileName,
      byteLength: bytes.byteLength,
      detectedKind: 'plain_text',
      signatureHex,
      previewText: sample,
      hexPreview,
      honestNote: 'This .dat file contains readable plain text. Previewed locally below.',
      issues
    };
  }

  // 3. Honest fallback for proprietary binary .dat files.
  const honestNote =
    'This .dat file does not match TNEF (winmail.dat), an email message, or readable plain text. Because .dat is a generic extension, its contents depend on the program that created it.';
  return {
    fileName,
    byteLength: bytes.byteLength,
    detectedKind: 'unknown_binary',
    signatureHex,
    hexPreview,
    honestNote,
    issues: [
      {
        rowIndex: null,
        severity: 'info',
        code: 'UNSUPPORTED_DAT_FORMAT',
        message: honestNote
      }
    ]
  };
}

function matchBinarySignature(bytes: Uint8Array): { kind: DatDetectedKind; note: string } | null {
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
    return { kind: 'pdf', note: 'Detected a PDF document (%PDF-). Rename a copy to .pdf to open it in a PDF viewer.' };
  }
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { kind: 'png', note: 'Detected a PNG image. Rename a copy to .png to view it.' };
  }
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return { kind: 'jpeg', note: 'Detected a JPEG image. Rename a copy to .jpg to view it.' };
  }
  if (startsWith(bytes, [0x47, 0x49, 0x46, 0x38])) {
    return { kind: 'gif', note: 'Detected a GIF image. Rename a copy to .gif to view it.' };
  }
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    return { kind: 'zip', note: 'Detected a ZIP archive (also used by .docx, .xlsx, and .odt files).' };
  }
  if (startsWith(bytes, [0x1f, 0x8b])) {
    return { kind: 'gzip', note: 'Detected a GZIP-compressed file (.gz).' };
  }
  if (startsWith(bytes, [0x53, 0x51, 0x4c, 0x69, 0x74, 0x65, 0x20, 0x66, 0x6f, 0x72, 0x6d, 0x61, 0x74, 0x20, 0x33, 0x00])) {
    return { kind: 'sqlite', note: 'Detected an SQLite database file. Open it with the application that created it or an SQLite viewer.' };
  }
  return null;
}

function startsWith(bytes: Uint8Array, prefix: readonly number[]): boolean {
  if (bytes.byteLength < prefix.length) return false;
  for (let i = 0; i < prefix.length; i++) {
    if (bytes[i] !== prefix[i]) return false;
  }
  return true;
}

function looksLikeText(bytes: Uint8Array): boolean {
  if (bytes.byteLength === 0) return true;
  // UTF-16 BOM check.
  if (
    bytes.byteLength >= 2 &&
    ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff))
  ) {
    return true;
  }
  const sample = bytes.subarray(0, Math.min(bytes.byteLength, 2048));
  let controlCount = 0;
  for (let i = 0; i < sample.byteLength; i++) {
    const b = sample[i]!;
    if (b === 0) return false;
    if (b < 0x20 && b !== 0x09 && b !== 0x0a && b !== 0x0d) controlCount++;
  }
  return controlCount / sample.byteLength < 0.02;
}

function formatHexInline(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
}

function formatHexDump(bytes: Uint8Array): string {
  const lines: string[] = [];
  for (let offset = 0; offset < bytes.byteLength; offset += 16) {
    const slice = bytes.subarray(offset, offset + 16);
    const addr = offset.toString(16).toUpperCase().padStart(4, '0');
    const hex = Array.from(slice, (b) => b.toString(16).toUpperCase().padStart(2, '0'))
      .join(' ')
      .padEnd(16 * 3 - 1, ' ');
    const ascii = Array.from(slice, (b) => (b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : '.')).join('');
    lines.push(`${addr}  ${hex}  |${ascii}|`);
  }
  return lines.join('\n');
}
