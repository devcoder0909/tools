import readXlsxFile, { type Cell as ReadCell } from 'read-excel-file/universal-single-thread';
import writeXlsxFile, { type Row as WriteRow } from 'write-excel-file/universal-single-thread';
import { looksLikeScientificNotation, neutralizeSpreadsheetFormula } from './sanitize.ts';
import {
  checkAborted,
  LIMITS,
  type ConversionIssue,
  type ParseOptions,
  type ParsedTabularFile
} from './types.ts';

export interface ParseXlsxOptions extends ParseOptions {
  fileName?: string;
  sheet?: number | string;
  hasHeaderRow?: boolean;
}

/**
 * Reads an XLSX workbook in-memory (Node or Web Worker) using dynamic raw number parsing
 * so scientific-notation strings from Excel are detected accurately instead of coerced.
 */
export async function parseXlsxBytes(
  bytes: Uint8Array,
  options: ParseXlsxOptions = {}
): Promise<ParsedTabularFile> {
  const fileName = options.fileName ?? 'contacts.xlsx';
  const maxBytes = options.maxBytes ?? LIMITS.MAX_CONTACT_FILE_BYTES;
  const maxContacts = options.maxContacts ?? LIMITS.MAX_CONTACTS;

  if (bytes.byteLength > maxBytes) {
    return {
      format: 'xlsx',
      fileName,
      byteLength: bytes.byteLength,
      detectedEncoding: 'xlsx',
      encodingOverridden: false,
      detectedDelimiter: ',',
      delimiterOverridden: false,
      sheetNames: [],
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
  options.onProgress?.({ phase: 'parse-xlsx', current: 0, total: 1 });

  const sheets = await readXlsxFile<string>(bytes, {
    detailed: true,
    trim: false,
    parseNumber: (raw) => raw
  });

  checkAborted(options.signal);
  const sheetNames = sheets.map((s) => s.sheet);

  if (sheets.length === 0) {
    return {
      format: 'xlsx',
      fileName,
      byteLength: bytes.byteLength,
      detectedEncoding: 'xlsx',
      encodingOverridden: false,
      detectedDelimiter: ',',
      delimiterOverridden: false,
      sheetNames: [],
      headers: [],
      rows: [],
      issues: []
    };
  }

  let target = sheets[0]!;
  if (typeof options.sheet === 'number' && sheets[options.sheet]) {
    target = sheets[options.sheet]!;
  } else if (typeof options.sheet === 'string') {
    const found = sheets.find((s) => s.sheet === options.sheet);
    if (found) target = found;
  }

  const issues: ConversionIssue[] = [];
  let lastNonEmpty = -1;
  for (let i = target.cells.length - 1; i >= 0; i--) {
    if (target.cells[i]!.some((cell) => formatCellValue(cell).trim().length > 0)) {
      lastNonEmpty = i;
      break;
    }
  }

  if (lastNonEmpty < 0) {
    return {
      format: 'xlsx',
      fileName,
      byteLength: bytes.byteLength,
      detectedEncoding: 'xlsx',
      encodingOverridden: false,
      detectedDelimiter: ',',
      delimiterOverridden: false,
      sheetNames,
      selectedSheet: target.sheet,
      headers: [],
      rows: [],
      emptyRowNumbers: [],
      issues
    };
  }

  const trimmed = target.cells.slice(0, lastNonEmpty + 1);
  const hasHeader = options.hasHeaderRow !== false;
  let headerIdx = -1;
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i]!.some((cell) => formatCellValue(cell).trim().length > 0)) {
      headerIdx = i;
      break;
    }
  }

  const maxCols = trimmed.reduce((m, r) => Math.max(m, r.length), 0);
  const headerRow = hasHeader && headerIdx >= 0 ? trimmed[headerIdx]! : [];
  const headers = Array.from({ length: maxCols }, (_, idx) => {
    const raw = hasHeader ? formatCellValue(headerRow[idx]).trim() : '';
    return raw || `Column ${idx + 1}`;
  });

  const dataStart = hasHeader && headerIdx >= 0 ? headerIdx + 1 : 0;
  const rows: string[][] = [];
  const rowNumbers: number[] = [];
  const emptyRowNumbers: number[] = [];
  for (let i = 0; i < Math.max(0, headerIdx); i++) {
    emptyRowNumbers.push(i + 1);
  }

  for (let i = dataStart; i < trimmed.length; i++) {
    if (i > dataStart && (i - dataStart) % 500 === 0) {
      checkAborted(options.signal);
      options.onProgress?.({ phase: 'parse-xlsx', current: i - dataStart, total: trimmed.length - dataStart });
    }
    if (rows.length >= maxContacts) {
      issues.push({
        rowIndex: i + 1,
        severity: 'warning',
        code: 'ROW_LIMIT_EXCEEDED',
        message: `Reached the ${maxContacts}-contact limit; remaining rows were skipped.`
      });
      break;
    }

    const cellRow = trimmed[i]!;
    const outRow: string[] = [];

    for (let col = 0; col < maxCols; col++) {
      const cell = cellRow[col];
      outRow.push(formatCellValue(cell));
    }

    if (outRow.every((v) => v.trim() === '')) {
      emptyRowNumbers.push(i + 1);
      continue;
    }

    for (let col = 0; col < maxCols; col++) {
      const cell = cellRow[col];
      const str = outRow[col]!;
      const fmt = cell?.format ?? '';
      if (
        looksLikeScientificNotation(str) ||
        (/0\.0+[eE]\+?0/.test(fmt) && /\d/.test(str))
      ) {
        issues.push({
          rowIndex: i + 1,
          columnIndex: col,
          severity: 'warning',
          code: 'SCIENTIFIC_NOTATION',
          message: `Cell "${str}" uses scientific notation (format "${fmt || 'general'}"). Excel may have dropped digits from this number.`
        });
      }
    }

    rows.push(outRow);
    rowNumbers.push(i + 1);
  }

  options.onProgress?.({ phase: 'parse-xlsx', current: trimmed.length - dataStart, total: Math.max(1, trimmed.length - dataStart) });

  return {
    format: 'xlsx',
    fileName,
    byteLength: bytes.byteLength,
    detectedEncoding: 'xlsx',
    encodingOverridden: false,
    detectedDelimiter: ',',
    delimiterOverridden: false,
    sheetNames,
    selectedSheet: target.sheet,
    headers,
    rows,
    rowNumbers,
    emptyRowNumbers,
    issues
  };
}

function formatCellValue(cell: ReadCell<string> | undefined): string {
  if (!cell || cell.value === null || cell.value === undefined) return '';
  if (cell.value instanceof Date) {
    return cell.value.toISOString().slice(0, 10);
  }
  return String(cell.value);
}

export interface SerializeXlsxOptions {
  sheetName?: string;
  neutralizeFormulas?: boolean;
  phoneColumnIndices?: ReadonlySet<number>;
}

export interface SerializeXlsxResult {
  bytes: Uint8Array;
  neutralizedCount: number;
}

/**
 * Exports headers and rows to an .xlsx Uint8Array with every cell explicitly typed as String
 * and formatted as Text ("@") so Excel preserves leading zeros and "+" phone numbers.
 * Never writes Excel formulas.
 */
export async function serializeToXlsx(
  headers: readonly string[],
  rows: readonly (readonly string[])[],
  options: SerializeXlsxOptions = {}
): Promise<SerializeXlsxResult> {
  const neutralize = options.neutralizeFormulas !== false;
  let neutralizedCount = 0;

  const toTextCell = (raw: string, colIdx: number) => {
    let val = raw ?? '';
    if (neutralize) {
      const safe = neutralizeSpreadsheetFormula(val, {
        isPhoneField: options.phoneColumnIndices?.has(colIdx) ?? false
      });
      if (safe.neutralized) neutralizedCount++;
      val = safe.value;
    }
    return {
      value: val,
      type: String,
      format: '@'
    };
  };

  const sheetData: WriteRow[] = [
    headers.map((h, idx) => ({
      ...toTextCell(h, idx),
      fontWeight: 'bold' as const
    })),
    ...rows.map((row) => headers.map((_, idx) => toTextCell(row[idx] ?? '', idx)))
  ];

  // Excel sheet names max 31 chars and cannot contain []:*?/\
  const safeSheetName = (options.sheetName ?? 'Contacts')
    .replace(/[\[\]:*?/\\]/g, ' ')
    .trim()
    .slice(0, 31) || 'Contacts';

  const arrayBuffer = await writeXlsxFile(sheetData, { sheet: safeSheetName }).toArrayBuffer();
  return {
    bytes: new Uint8Array(arrayBuffer),
    neutralizedCount
  };
}
