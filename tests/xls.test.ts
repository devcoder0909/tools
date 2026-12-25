import { describe, expect, it } from 'vitest';
import {
  autoMapColumns,
  parseCsvString,
  parseXlsBytes,
  parseXlsxBytes,
  rowsToContacts,
  serializeToXlsx
} from '../src/parsers/index.ts';
import { buildSyntheticXls } from './fixtures/xls-builder.ts';

describe('XLS (BIFF8) parser & empty/duplicate tracking', () => {
  it('reads multi-sheet BIFF8 .xls workbooks with Unicode, leading zeros, empty rows, and duplicates', () => {
    const xlsBytes = buildSyntheticXls({
      sheets: [
        {
          name: 'Contacts',
          rows: [
            ['First Name', 'Last Name', 'Mobile Phone', 'Postal Code', 'Email'],
            ['प्रिया', 'शर्मा', '+91 98765 43210', '02108', 'priya@example.test'],
            [null, null, null, null, null], // row 3 empty
            ['Emma', "O'Brien", '0044123456', '02108', 'emma@example.test'],
            ['Priya Dup', 'Sharma', '+919876543210', '110001', 'other@example.test']
          ]
        },
        {
          name: 'Backup',
          rows: [
            ['Full Name', 'Email'],
            ['Bob Example', 'bob@example.test']
          ]
        }
      ]
    });

    const parsed = parseXlsBytes(xlsBytes, { fileName: 'legacy-contacts.xls' });
    expect(parsed.format).toBe('xls');
    expect(parsed.sheetNames).toEqual(['Contacts', 'Backup']);
    expect(parsed.selectedSheet).toBe('Contacts');
    expect(parsed.headers).toEqual(['First Name', 'Last Name', 'Mobile Phone', 'Postal Code', 'Email']);
    expect(parsed.rows).toHaveLength(3);
    expect(parsed.emptyRowNumbers).toEqual([3]);
    expect(parsed.rows[0]![0]).toBe('प्रिया');
    expect(parsed.rows[0]![2]).toBe('+91 98765 43210');
    expect(parsed.rows[0]![3]).toBe('02108');
    expect(parsed.rows[1]![2]).toBe('0044123456');

    const mappings = autoMapColumns(parsed.headers);
    const converted = rowsToContacts(parsed, mappings);
    expect(converted.duplicateIndices).toEqual([2]);

    const sheet2 = parseXlsBytes(xlsBytes, { fileName: 'legacy-contacts.xls', sheet: 'Backup' });
    expect(sheet2.selectedSheet).toBe('Backup');
    expect(sheet2.rows).toHaveLength(1);
    expect(sheet2.rows[0]![0]).toBe('Bob Example');
  });

  it('rejects password-protected, Excel 5.0/95, and non-xls bytes with helpful errors', () => {
    const encrypted = buildSyntheticXls({
      sheets: [{ name: 'Sheet1', rows: [['Name'], ['Alice']] }],
      encrypted: true
    });
    const encRes = parseXlsBytes(encrypted, { fileName: 'locked.xls' });
    expect(encRes.rows).toHaveLength(0);
    expect(encRes.issues[0]?.severity).toBe('error');
    expect(encRes.issues[0]?.message).toContain('password-protected');

    const biff5 = buildSyntheticXls({
      sheets: [{ name: 'Sheet1', rows: [['Name'], ['Alice']] }],
      biffVersion: 0x0500
    });
    const biff5Res = parseXlsBytes(biff5, { fileName: 'old95.xls' });
    expect(biff5Res.issues[0]?.severity).toBe('error');
    expect(biff5Res.issues[0]?.message).toContain('Excel 5.0/95');

    const fake = parseXlsBytes(new TextEncoder().encode('not an xls'), { fileName: 'fake.xls' });
    expect(fake.issues[0]?.severity).toBe('error');
    expect(fake.issues[0]?.message).toContain('not a valid Excel 97-2003');
  });

  it('tracks interior empty rows for CSV and XLSX without changing parsed row counts', async () => {
    const csv = parseCsvString('Name,Phone\nAlice,+15550001\n,\nBob,+15550002\n');
    expect(csv.rows).toHaveLength(2);
    expect(csv.emptyRowNumbers).toEqual([3]);

    const xlsx = await serializeToXlsx(
      ['Name', 'Phone'],
      [
        ['Alice', '+15550001'],
        ['', ''],
        ['Bob', '+15550002']
      ]
    );
    const parsedXlsx = await parseXlsxBytes(xlsx.bytes, { fileName: 'with-gap.xlsx' });
    expect(parsedXlsx.rows).toHaveLength(2);
    expect(parsedXlsx.emptyRowNumbers).toEqual([3]);
  });

  it('preserves original spreadsheet row numbers when blank rows appear before and between duplicates (CSV, XLSX, XLS)', async () => {
    const grid: (string | null)[][] = [
      [null, null, null], // row 1 blank (before header)
      ['First Name', 'Mobile Phone', 'Email'], // row 2 header
      [null, null, null], // row 3 blank (before first contact)
      ['Priya', '+91 98765 43210', 'priya@example.test'], // row 4 original
      [null, null, null], // row 5 blank (between original and dup 1)
      ['Priya Dup 1', '+919876543210', 'dup1@example.test'], // row 6 dup of row 4
      [null, null, null], // row 7 blank
      ['Emma', '+15550001', 'emma@example.test'], // row 8 unique
      [null, null, null], // row 9 blank (between Emma and dup 2)
      ['Priya Dup 2', '+91 98765 43210', 'dup2@example.test'] // row 10 dup of row 4
    ];

    const assertRows = (parsed: ReturnType<typeof parseCsvString>) => {
      expect(parsed.emptyRowNumbers).toEqual([1, 3, 5, 7, 9]);
      expect(parsed.rowNumbers).toEqual([4, 6, 8, 10]);
      const converted = rowsToContacts(parsed, autoMapColumns(parsed.headers));
      expect(converted.duplicateIndices).toEqual([1, 3]);
      expect(converted.contacts[0]?.sourceRow).toBe(4);
      expect(converted.contacts[1]?.sourceRow).toBe(6);
      expect(converted.contacts[1]?.issues.find((i) => i.code === 'DUPLICATE_CONTACT')?.message).toBe(
        'Possible duplicate of row 4 (matching phone or email).'
      );
      expect(converted.contacts[3]?.sourceRow).toBe(10);
      expect(converted.contacts[3]?.issues.find((i) => i.code === 'DUPLICATE_CONTACT')?.message).toBe(
        'Possible duplicate of row 4 (matching phone or email).'
      );
    };

    const csvText = grid.map((r) => r.map((c) => c ?? '').join(',')).join('\n') + '\n';
    assertRows(parseCsvString(csvText, { fileName: 'gaps.csv' }));

    const xlsxData = await serializeToXlsx(
      grid[0]!.map((c) => c ?? ''),
      grid.slice(1).map((r) => r.map((c) => c ?? ''))
    );
    assertRows(await parseXlsxBytes(xlsxData.bytes, { fileName: 'gaps.xlsx' }));

    const xlsData = buildSyntheticXls({ sheets: [{ name: 'Contacts', rows: grid }] });
    assertRows(parseXlsBytes(xlsData, { fileName: 'gaps.xls' }));
  });
});
