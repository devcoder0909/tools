import { cellToString, readXls, XlsError, type Cell } from 'xls-reader';
import { looksLikeScientificNotation } from './sanitize.ts';
import {
  checkAborted,
  LIMITS,
  type ConversionIssue,
  type ParseOptions,
  type ParsedTabularFile
} from './types.ts';

export const XLS_MAX_CELLS = 500_000;

export interface ParseXlsOptions extends ParseOptions {
  fileName?: string;
  sheet?: number | string;
  hasHeaderRow?: boolean;
}

function formatXlsError(err: unknown): string {
  if (err instanceof XlsError) {
    switch (err.reason) {
      case 'encrypted':
        return 'This .xls file is password-protected. Open it in Excel or LibreOffice, remove the password (or save an unprotected copy), and try again.';
      case 'unsupported-version':
        return 'This file uses an older Excel 5.0/95 format that cannot be read directly. Open it in Excel or LibreOffice, choose Save As → Excel Workbook (.xlsx), and drop the new file.';
      case 'too-large':
        return 'This .xls workbook has too many cells to read safely in a browser tab. Delete unused blank rows/columns or save just the contacts sheet as .xlsx or .csv and retry.';
      case 'not-ole2':
      case 'not-xls':
        return 'This file is not a valid Excel 97-2003 (.xls) workbook. If it is actually a CSV, TSV, or newer .xlsx file renamed to .xls, open it in Excel or LibreOffice and save it as .xlsx or .csv.';
      case 'corrupt':
        return 'This .xls file appears damaged or incomplete. Re-download or re-save a fresh copy from Excel or LibreOffice as .xlsx, then try again.';
      default:
        return err.message;
    }
  }
  return err instanceof Error ? err.message : 'Could not read this .xls workbook.';
}

function emptyResult(fileName: string, byteLength: number, issues: ConversionIssue[]): ParsedTabularFile {
  return {
    format: 'xls',
    fileName,
    byteLength,
    detectedEncoding: 'xls',
    encodingOverridden: false,
    detectedDelimiter: ',',
    delimiterOverridden: false,
    sheetNames: [],
    headers: [],
    rows: [],
    emptyRowNumbers: [],
    issues
  };
}

function xlsCellToString(cell: Cell | undefined): string {
  if (cell === undefined || cell === null) return '';
  return cellToString(cell, { dateFormat: 'compact' });
}

/**
 * Parses legacy binary Excel 97-2003 (.xls / BIFF8) files in memory using the
 * zero-dependency xls-reader package, with an explicit cell cap for DoS safety.
 */
export function parseXlsBytes(
  bytes: Uint8Array,
  options: ParseXlsOptions = {}
): ParsedTabularFile {
  const fileName = options.fileName ?? 'contacts.xls';
  const maxBytes = options.maxBytes ?? LIMITS.MAX_CONTACT_FILE_BYTES;
  const maxContacts = options.maxContacts ?? LIMITS.MAX_CONTACTS;

  if (bytes.byteLength > maxBytes) {
    return emptyResult(fileName, bytes.byteLength, [
      {
        rowIndex: null,
        severity: 'error',
        code: 'SIZE_LIMIT_EXCEEDED',
        message: `File size (${bytes.byteLength} bytes) exceeds the ${maxBytes}-byte limit.`
      }
    ]);
  }

  checkAborted(options.signal);
  options.onProgress?.({ phase: 'parse-xls', current: 0, total: 1 });

  let workbook;
  try {
    workbook = readXls(bytes, { maxCells: XLS_MAX_CELLS });
  } catch (err) {
    return emptyResult(fileName, bytes.byteLength, [
      {
        rowIndex: null,
        severity: 'error',
        code: 'MALFORMED_ROW',
        message: formatXlsError(err)
      }
    ]);
  }

  checkAborted(options.signal);
  const sheetNames = workbook.sheets.map((s) => s.name);
  if (workbook.sheets.length === 0) {
    return emptyResult(fileName, bytes.byteLength, []);
  }

  let target = workbook.sheets[0]!;
  if (typeof options.sheet === 'number' && workbook.sheets[options.sheet]) {
    target = workbook.sheets[options.sheet]!;
  } else if (typeof options.sheet === 'string') {
    const found = workbook.sheets.find((s) => s.name === options.sheet);
    if (found) target = found;
  }

  // Find last non-empty row so trailing spreadsheet padding is not treated as data.
  let lastNonEmptyIdx = -1;
  for (let i = target.rows.length - 1; i >= 0; i--) {
    const r = target.rows[i]!;
    if (r.some((c) => xlsCellToString(c).trim().length > 0)) {
      lastNonEmptyIdx = i;
      break;
    }
  }

  if (lastNonEmptyIdx < 0) {
    return {
      ...emptyResult(fileName, bytes.byteLength, []),
      sheetNames,
      selectedSheet: target.name
    };
  }

  const trimmedRows = target.rows.slice(0, lastNonEmptyIdx + 1);
  const hasHeader = options.hasHeaderRow !== false;

  // Locate first non-empty row (header if present).
  let headerIdx = -1;
  for (let i = 0; i < trimmedRows.length; i++) {
    if (trimmedRows[i]!.some((c) => xlsCellToString(c).trim().length > 0)) {
      headerIdx = i;
      break;
    }
  }

  const maxCols = trimmedRows.reduce((m, r) => Math.max(m, r.length), 0);
  const headerCells = hasHeader && headerIdx >= 0 ? trimmedRows[headerIdx]! : [];
  const headers = Array.from({ length: maxCols }, (_, idx) => {
    const raw = hasHeader ? xlsCellToString(headerCells[idx]).trim() : '';
    return raw || `Column ${idx + 1}`;
  });

  const dataStart = hasHeader && headerIdx >= 0 ? headerIdx + 1 : 0;
  const rows: string[][] = [];
  const rowNumbers: number[] = [];
  const emptyRowNumbers: number[] = [];
  for (let i = 0; i < Math.max(0, headerIdx); i++) {
    emptyRowNumbers.push(i + 1);
  }
  const issues: ConversionIssue[] = [];

  for (let i = dataStart; i < trimmedRows.length; i++) {
    if (i > dataStart && (i - dataStart) % 500 === 0) {
      checkAborted(options.signal);
      options.onProgress?.({ phase: 'parse-xls', current: i - dataStart, total: trimmedRows.length - dataStart });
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

    const cellRow = trimmedRows[i]!;
    const outRow = Array.from({ length: maxCols }, (_, col) => xlsCellToString(cellRow[col]));
    if (outRow.every((v) => v.trim() === '')) {
      emptyRowNumbers.push(i + 1);
      continue;
    }

    for (let col = 0; col < maxCols; col++) {
      const val = outRow[col]!;
      if (looksLikeScientificNotation(val)) {
        issues.push({
          rowIndex: i + 1,
          columnIndex: col,
          severity: 'warning',
          code: 'SCIENTIFIC_NOTATION',
          message: `Cell "${val}" uses scientific notation. Excel may have already dropped digits from this number.`
        });
      }
    }

    rows.push(outRow);
    rowNumbers.push(i + 1);
  }

  options.onProgress?.({ phase: 'parse-xls', current: trimmedRows.length - dataStart, total: Math.max(1, trimmedRows.length - dataStart) });

  return {
    format: 'xls',
    fileName,
    byteLength: bytes.byteLength,
    detectedEncoding: 'xls',
    encodingOverridden: false,
    detectedDelimiter: ',',
    delimiterOverridden: false,
    sheetNames,
    selectedSheet: target.name,
    headers,
    rows,
    rowNumbers,
    emptyRowNumbers,
    issues
  };
}
