import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  autoMapColumns,
  contactsToTable,
  detectDelimiter,
  neutralizeSpreadsheetFormula,
  parseCsvBytes,
  parseCsvString,
  parseXlsxBytes,
  ParserAbortError,
  rowsToContacts,
  serializeCsv,
  serializeToXlsx
} from '../src/parsers/index.ts';
import { buildHugeCsv } from './fixtures/generate-huge.ts';

const fixturePath = (name: string) => resolve('tests/fixtures', name);

describe('CSV / TSV / XLSX parsers', () => {
  it('parses multilingual CSV with Hindi, Odia, Arabic, Chinese, emoji, + phones, leading zeros, and quoted newlines', () => {
    const bytes = new Uint8Array(readFileSync(fixturePath('contacts-multilingual.csv')));
    const table = parseCsvBytes(bytes, { fileName: 'contacts-multilingual.csv' });

    expect(table.detectedEncoding).toBe('utf-8');
    expect(table.detectedDelimiter).toBe(',');
    expect(table.rows).toHaveLength(5);
    expect(table.rows[0]![0]).toBe('प्रिया');
    expect(table.rows[0]![2]).toBe('+91 98765 43210');
    expect(table.rows[0]![3]).toBe('0044123456');
    expect(table.rows[0]![11]).toContain('नमस्ते 🙏\nLine 2 with "quotes" and comma, here');
    expect(table.rows[1]![0]).toBe('ସୁମନ');
    expect(table.rows[2]![0]).toBe('أحمد');
    expect(table.rows[3]![0]).toBe('李');
    expect(table.rows[4]![9]).toBe('02108');
  });

  it('auto-detects semicolon delimiter and reports scientific notation, duplicates, malformed rows, and unclosed quote', () => {
    const bytes = new Uint8Array(readFileSync(fixturePath('contacts-broken.csv')));
    const table = parseCsvBytes(bytes, { fileName: 'contacts-broken.csv' });

    expect(table.detectedDelimiter).toBe(';');
    expect(table.issues.some((i) => i.code === 'SCIENTIFIC_NOTATION')).toBe(true);
    expect(table.issues.some((i) => i.code === 'MALFORMED_ROW')).toBe(true);

    const mappings = autoMapColumns(table.headers);
    const converted = rowsToContacts(table, mappings);
    expect(converted.duplicateIndices.length).toBeGreaterThanOrEqual(1);
    expect(converted.issues.some((i) => i.code === 'DUPLICATE_CONTACT')).toBe(true);
  });

  it('supports UTF-16LE BOM and Windows-1252 fallback with manual encoding/delimiter override', () => {
    const content = 'Name\tPhone\r\nCafé\t+33123456789\r\n';
    const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(content, 'utf16le')]);
    const parsed16 = parseCsvBytes(new Uint8Array(utf16));
    expect(parsed16.detectedEncoding).toBe('utf-16le');
    expect(parsed16.detectedDelimiter).toBe('\t');
    expect(parsed16.rows[0]![0]).toBe('Café');

    // Invalid UTF-8 byte 0xE9 ('é' in Windows-1252)
    const cp1252 = new Uint8Array(Buffer.from([
      ...Buffer.from('Name,Note\n'),
      0x4a, 0x6f, 0x73, 0xe9, 0x2c, 0x6f, 0x6b, 0x0a
    ]));
    const parsedFallback = parseCsvBytes(cp1252);
    expect(parsedFallback.detectedEncoding).toBe('windows-1252');
    expect(parsedFallback.rows[0]![0]).toBe('José');
    expect(parsedFallback.issues.some((i) => i.code === 'INVALID_ENCODING_FALLBACK')).toBe(true);
    expect(detectDelimiter('a|b|c\n1|2|3')).toBe('|');
  });

  it('rejects genomics Variant Call Format (##fileformat=VCF)', () => {
    const bytes = new Uint8Array(readFileSync(fixturePath('genomics-sample.vcf')));
    const table = parseCsvBytes(bytes, { fileName: 'genomics-sample.vcf' });
    expect(table.rows).toHaveLength(0);
    expect(table.issues.some((i) => i.code === 'GENOMICS_VCF_DETECTED')).toBe(true);
  });

  it('neutralises OWASP formula injection without corrupting strict + phone numbers', () => {
    expect(neutralizeSpreadsheetFormula('+91 98765 43210', { isPhoneField: true })).toEqual({
      value: '+91 98765 43210',
      neutralized: false
    });
    expect(neutralizeSpreadsheetFormula('+1 (555) 123-4567')).toEqual({
      value: '+1 (555) 123-4567',
      neutralized: false
    });
    expect(neutralizeSpreadsheetFormula('=cmd|"/C calc"!A0').neutralized).toBe(true);
    expect(neutralizeSpreadsheetFormula('=cmd|"/C calc"!A0').value.startsWith("'=")).toBe(true);
    expect(neutralizeSpreadsheetFormula('+SUM(1,2)').neutralized).toBe(true);
    expect(neutralizeSpreadsheetFormula('@SUM(A1:A2)').neutralized).toBe(true);
    expect(neutralizeSpreadsheetFormula('-1+1').neutralized).toBe(true);
    expect(neutralizeSpreadsheetFormula('＝HYPERLINK("https://evil")').neutralized).toBe(true);

    const csvOut = serializeCsv(
      ['Name', 'Phone', 'Note'],
      [['=Evil', '+44 20 7946 0958', '+SUM(1,2)']],
      { includeBom: true, phoneColumnIndices: new Set([1]) }
    );
    expect(csvOut.csv.startsWith('\uFEFF')).toBe(true);
    expect(csvOut.neutralizedCount).toBe(2);
    expect(csvOut.csv).toContain('"\'=Evil"');
    expect(csvOut.csv).toContain('"+44 20 7946 0958"');
    expect(csvOut.csv).toContain('"\'+SUM(1,2)"');
  });

  it('round-trips XLSX keeping phone numbers as text (leading zeros and + preserved) and neutralizing formulas', async () => {
    const csvBytes = new Uint8Array(readFileSync(fixturePath('contacts-multilingual.csv')));
    const parsedCsv = parseCsvBytes(csvBytes);
    const mappings = autoMapColumns(parsedCsv.headers);
    const { contacts } = rowsToContacts(parsedCsv, mappings);
    contacts[0]!.notes = '=1+1';

    const table = contactsToTable(contacts, 'generic');
    const xlsx = await serializeToXlsx(table.headers, table.rows, {
      sheetName: 'Contacts',
      phoneColumnIndices: table.phoneColumnIndices
    });
    expect(xlsx.neutralizedCount).toBe(1);

    const reRead = await parseXlsxBytes(xlsx.bytes, { fileName: 'out.xlsx' });
    expect(reRead.sheetNames).toEqual(['Contacts']);
    expect(reRead.rows).toHaveLength(5);
    expect(reRead.rows[0]![9]).toBe('+91 98765 43210');
    expect(reRead.rows[0]![10]).toBe('0044123456');
    expect(reRead.rows[0]![21]).toBe("'=1+1");
    expect(reRead.rows[1]![1]).toBe('ସୁମନ');
    expect(reRead.rows[2]![1]).toBe('أحمد');
    expect(reRead.rows[3]![1]).toBe('李');
  });

  it('supports cancellation via AbortSignal and processes 10,000 contacts quickly', () => {
    const ac = new AbortController();
    ac.abort();
    expect(() => parseCsvString('A,B\n1,2\n', { signal: ac.signal })).toThrow(ParserAbortError);

    const huge = buildHugeCsv(10_000);
    const t0 = performance.now();
    const parsed = parseCsvString(huge, { fileName: 'huge-10k.csv' });
    const elapsedMs = performance.now() - t0;

    expect(parsed.rows).toHaveLength(10_000);
    expect(parsed.rows[9999]![2]).toBe('+15550010000');
    expect(elapsedMs).toBeLessThan(5000);
  });

  it('enforces maxBytes limit honestly', () => {
    const result = parseCsvBytes(new Uint8Array(100), { maxBytes: 10 });
    expect(result.issues.some((i) => i.code === 'SIZE_LIMIT_EXCEEDED')).toBe(true);
  });
});
