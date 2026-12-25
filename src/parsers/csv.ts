import { decodeBytes, stripBom } from './encoding.ts';
import { isGenomicsVcfContent, looksLikeScientificNotation, neutralizeSpreadsheetFormula } from './sanitize.ts';
import {
  checkAborted,
  LIMITS,
  type ConversionIssue,
  type CsvDelimiter,
  type ParseOptions,
  type ParsedTabularFile
} from './types.ts';

const CANDIDATE_DELIMITERS: readonly CsvDelimiter[] = [',', ';', '\t', '|'];

export interface ParseCsvOptions extends ParseOptions {
  fileName?: string;
  encoding?: string;
  delimiter?: CsvDelimiter;
  hasHeaderRow?: boolean;
}

export function detectDelimiter(text: string): CsvDelimiter {
  const sampleLines: string[] = [];
  let inQuotes = false;
  let start = 0;

  for (let i = 0; i < text.length && sampleLines.length < 20; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes && (ch === '\n' || ch === '\r')) {
      const line = text.slice(start, i);
      if (line.trim().length > 0) sampleLines.push(line);
      if (ch === '\r' && text[i + 1] === '\n') i++;
      start = i + 1;
    }
  }
  if (sampleLines.length < 20 && start < text.length) {
    const tail = text.slice(start);
    if (tail.trim().length > 0) sampleLines.push(tail);
  }
  if (sampleLines.length === 0) return ',';

  let best: CsvDelimiter = ',';
  let bestScore = -1;

  for (const delim of CANDIDATE_DELIMITERS) {
    const counts = sampleLines.map((line) => countUnquotedDelimiter(line, delim));
    const nonZero = counts.filter((c) => c > 0);
    if (nonZero.length === 0) continue;

    const first = counts[0] ?? 0;
    const consistent = counts.filter((c) => c === first && c > 0).length;
    const avg = counts.reduce((a, b) => a + b, 0) / counts.length;
    // Reward consistency across lines and presence on the first (header) line.
    const score = consistent * 10 + avg;
    if (score > bestScore) {
      bestScore = score;
      best = delim;
    }
  }

  return best;
}

function countUnquotedDelimiter(line: string, delim: CsvDelimiter): number {
  let count = 0;
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes && ch === delim) {
      count++;
    }
  }
  return count;
}

export function parseCsvBytes(bytes: Uint8Array, options: ParseCsvOptions = {}): ParsedTabularFile {
  const maxBytes = options.maxBytes ?? LIMITS.MAX_CONTACT_FILE_BYTES;
  const fileName = options.fileName ?? 'contacts.csv';

  if (bytes.byteLength > maxBytes) {
    return {
      format: fileName.toLowerCase().endsWith('.tsv') ? 'tsv' : 'csv',
      fileName,
      byteLength: bytes.byteLength,
      detectedEncoding: 'unknown',
      encodingOverridden: Boolean(options.encoding),
      detectedDelimiter: options.delimiter ?? ',',
      delimiterOverridden: Boolean(options.delimiter),
      headers: [],
      rows: [],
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
      message: 'File was not valid UTF-8; decoded using Windows-1252. You can override encoding manually.'
    });
  }

  const format = fileName.toLowerCase().endsWith('.tsv') ? 'tsv' : 'csv';
  const defaultDelim = options.delimiter ?? (format === 'tsv' ? '\t' : detectDelimiter(decoded.text));

  return parseCsvString(decoded.text, {
    ...options,
    fileName,
    format,
    byteLength: bytes.byteLength,
    detectedEncoding: decoded.detectedEncoding,
    encodingOverridden: Boolean(options.encoding),
    delimiter: defaultDelim,
    delimiterOverridden: Boolean(options.delimiter),
    initialIssues: issues
  });
}

export function parseCsvString(
  rawText: string,
  options: ParseCsvOptions & {
    format?: 'csv' | 'tsv';
    byteLength?: number;
    detectedEncoding?: string;
    encodingOverridden?: boolean;
    delimiterOverridden?: boolean;
    initialIssues?: ConversionIssue[];
  } = {}
): ParsedTabularFile {
  checkAborted(options.signal);
  const text = stripBom(rawText);
  const fileName = options.fileName ?? 'contacts.csv';
  const issues: ConversionIssue[] = [...(options.initialIssues ?? [])];
  const byteLength = options.byteLength ?? new TextEncoder().encode(rawText).byteLength;
  const maxContacts = options.maxContacts ?? LIMITS.MAX_CONTACTS;

  if (isGenomicsVcfContent(text)) {
    return {
      format: options.format ?? 'csv',
      fileName,
      byteLength,
      detectedEncoding: options.detectedEncoding ?? 'utf-8',
      encodingOverridden: options.encodingOverridden ?? false,
      detectedDelimiter: options.delimiter ?? ',',
      delimiterOverridden: Boolean(options.delimiter),
      headers: [],
      rows: [],
      issues: [
        {
          rowIndex: 1,
          severity: 'error',
          code: 'GENOMICS_VCF_DETECTED',
          message: 'This looks like a genomics Variant Call Format (##fileformat=VCF) file. ZixTool only supports contact files.'
        }
      ]
    };
  }

  const delimiter = options.delimiter ?? detectDelimiter(text);
  const records = tokenizeDelimitedText(text, delimiter, options, issues);

  // Drop trailing completely empty rows.
  while (records.length > 0 && records[records.length - 1]!.every((c) => c === '')) {
    records.pop();
  }

  if (records.length === 0) {
    return {
      format: options.format ?? (delimiter === '\t' ? 'tsv' : 'csv'),
      fileName,
      byteLength,
      detectedEncoding: options.detectedEncoding ?? 'utf-8',
      encodingOverridden: options.encodingOverridden ?? false,
      detectedDelimiter: delimiter,
      delimiterOverridden: options.delimiterOverridden ?? Boolean(options.delimiter),
      headers: [],
      rows: [],
      issues
    };
  }

  const hasHeader = options.hasHeaderRow !== false;
  const emptyRowNumbers: number[] = [];
  let headerIdx = -1;
  for (let i = 0; i < records.length; i++) {
    if (records[i]!.some((c) => c.trim() !== '')) {
      headerIdx = i;
      break;
    }
    emptyRowNumbers.push(i + 1);
  }

  if (headerIdx < 0) {
    return {
      format: options.format ?? (delimiter === '\t' ? 'tsv' : 'csv'),
      fileName,
      byteLength,
      detectedEncoding: options.detectedEncoding ?? 'utf-8',
      encodingOverridden: options.encodingOverridden ?? false,
      detectedDelimiter: delimiter,
      delimiterOverridden: options.delimiterOverridden ?? Boolean(options.delimiter),
      headers: [],
      rows: [],
      rowNumbers: [],
      emptyRowNumbers,
      issues
    };
  }

  const headerCells = records[headerIdx] ?? [];
  const rawHeaders = hasHeader ? headerCells : headerCells.map((_, idx) => `Column ${idx + 1}`);
  const headers = rawHeaders.map((h, idx) => h.trim() || `Column ${idx + 1}`);
  const dataStart = hasHeader ? headerIdx + 1 : headerIdx;
  const rows: string[][] = [];
  const rowNumbers: number[] = [];

  for (let i = dataStart; i < records.length; i++) {
    const sourceRowNum = i + 1;
    if (i > dataStart && (i - dataStart) % 500 === 0) {
      checkAborted(options.signal);
      options.onProgress?.({ phase: 'parse-csv', current: i - dataStart, total: records.length - dataStart });
    }
    if (rows.length >= maxContacts) {
      issues.push({
        rowIndex: sourceRowNum,
        severity: 'warning',
        code: 'ROW_LIMIT_EXCEEDED',
        message: `Reached the ${maxContacts}-contact limit; remaining rows were skipped.`
      });
      break;
    }

    const row = records[i]!;
    if (row.every((c) => c.trim() === '')) {
      emptyRowNumbers.push(sourceRowNum);
      continue;
    }

    if (row.length !== headers.length) {
      issues.push({
        rowIndex: sourceRowNum,
        severity: 'warning',
        code: 'MALFORMED_ROW',
        message: `Row has ${row.length} column(s), expected ${headers.length}. Missing cells padded; extra cells kept.`
      });
    }

    const padded = row.slice();
    while (padded.length < headers.length) padded.push('');

    for (let col = 0; col < padded.length; col++) {
      const val = padded[col] ?? '';
      if (looksLikeScientificNotation(val)) {
        issues.push({
          rowIndex: sourceRowNum,
          columnIndex: col,
          severity: 'warning',
          code: 'SCIENTIFIC_NOTATION',
          message: `Cell "${val}" uses scientific notation. Excel may have already dropped digits; fix in the source spreadsheet if possible.`
        });
      }
    }

    rows.push(padded);
    rowNumbers.push(sourceRowNum);
  }

  options.onProgress?.({ phase: 'parse-csv', current: records.length - dataStart, total: Math.max(1, records.length - dataStart) });

  return {
    format: options.format ?? (delimiter === '\t' ? 'tsv' : 'csv'),
    fileName,
    byteLength,
    detectedEncoding: options.detectedEncoding ?? 'utf-8',
    encodingOverridden: options.encodingOverridden ?? false,
    detectedDelimiter: delimiter,
    delimiterOverridden: Boolean(options.delimiter),
    headers,
    rows,
    rowNumbers,
    emptyRowNumbers,
    issues
  };
}

function tokenizeDelimitedText(
  text: string,
  delimiter: CsvDelimiter,
  options: ParseOptions,
  issues: ConversionIssue[]
): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let fieldStarted = false;
  let lineNumber = 1;
  const len = text.length;

  for (let i = 0; i < len; i++) {
    if (i > 0 && i % 65_536 === 0) {
      checkAborted(options.signal);
    }

    const ch = text[i]!;

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        if (ch === '\n') lineNumber++;
        else if (ch === '\r') {
          if (text[i + 1] === '\n') {
            field += '\n';
            i++;
          } else {
            field += '\n';
          }
          lineNumber++;
          continue;
        }
        field += ch;
      }
      continue;
    }

    if (ch === '"' && !fieldStarted) {
      inQuotes = true;
      fieldStarted = true;
      continue;
    }

    if (ch === delimiter) {
      row.push(field);
      field = '';
      fieldStarted = false;
      continue;
    }

    if (ch === '\r' || ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      fieldStarted = false;
      if (ch === '\r' && text[i + 1] === '\n') i++;
      lineNumber++;
      continue;
    }

    field += ch;
    fieldStarted = true;
  }

  if (inQuotes) {
    issues.push({
      rowIndex: lineNumber,
      severity: 'warning',
      code: 'MALFORMED_ROW',
      message: 'Unclosed double quote detected near end of file; remaining text was kept in the last cell.'
    });
  }

  if (fieldStarted || field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

export interface SerializeCsvOptions {
  delimiter?: CsvDelimiter;
  includeBom?: boolean;
  neutralizeFormulas?: boolean;
  phoneColumnIndices?: ReadonlySet<number>;
}

export interface SerializeCsvResult {
  csv: string;
  neutralizedCount: number;
}

/**
 * Serializes headers + rows to RFC 4180 CSV (CRLF, every cell double-quoted, internal quotes doubled).
 * Applies OWASP formula-injection neutralisation by default while preserving strict '+' phone strings.
 */
export function serializeCsv(
  headers: readonly string[],
  rows: readonly (readonly string[])[],
  options: SerializeCsvOptions = {}
): SerializeCsvResult {
  const delimiter = options.delimiter ?? ',';
  const neutralize = options.neutralizeFormulas !== false;
  let neutralizedCount = 0;

  const formatCell = (raw: string, colIdx: number): string => {
    let val = raw ?? '';
    if (neutralize) {
      const safe = neutralizeSpreadsheetFormula(val, {
        isPhoneField: options.phoneColumnIndices?.has(colIdx) ?? false
      });
      if (safe.neutralized) neutralizedCount++;
      val = safe.value;
    }
    return `"${val.replace(/"/g, '""')}"`;
  };

  const lines: string[] = [];
  lines.push(headers.map((h, idx) => formatCell(h, idx)).join(delimiter));
  for (const row of rows) {
    lines.push(headers.map((_, idx) => formatCell(row[idx] ?? '', idx)).join(delimiter));
  }

  const body = lines.join('\r\n') + '\r\n';
  return {
    csv: options.includeBom ? `\uFEFF${body}` : body,
    neutralizedCount
  };
}
