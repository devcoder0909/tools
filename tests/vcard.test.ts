import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
  autoMapColumns,
  contactsToTable,
  foldVCardLine,
  parseCsvBytes,
  parseVCardBytes,
  parseVCardString,
  rowsToContacts,
  serializeContactsToVCard,
  serializeContactsToZip,
  serializeContactToVCard
} from '../src/parsers/index.ts';
import { buildHugeVCard } from './fixtures/generate-huge.ts';

const fixturePath = (name: string) => resolve('tests/fixtures', name);

describe('vCard 2.1 / 3.0 / 4.0 parser & writer', () => {
  it('parses vCard 2.1 with multi-byte UTF-8 quoted-printable soft breaks and folded base64 PHOTO', () => {
    const bytes = new Uint8Array(readFileSync(fixturePath('contacts-vcard21-qp-photo.vcf')));
    const res = parseVCardBytes(bytes);

    expect(res.contacts).toHaveLength(1);
    const c = res.contacts[0]!;
    expect(c.rawVersion).toBe('2.1');
    expect(c.nameParts.family).toBe('शर्मा');
    expect(c.nameParts.given).toBe('प्रिया');
    expect(c.formattedName).toBe('प्रिया शर्मा');
    expect(c.phones[0]?.value).toBe('+919876543210');
    expect(c.notes).toContain('Line one\r\n');
    expect(c.notes).toContain('ଓଡ଼ିଆ');
    expect(c.notes).toContain('中文');
    expect(c.notes).toContain('عربي');
    expect(c.notes).toContain('🚀');
    expect(c.photoMeta?.present).toBe(true);
    expect(c.photoMeta?.inlineHandling).toBe('skipped-in-table');
    expect(res.issues.some((i) => i.code === 'VCARD_FOLD_OR_QP_REPAIRED')).toBe(true);

    const table = contactsToTable(res.contacts, 'generic');
    expect(table.issues.some((i) => i.code === 'PHOTO_SKIPPED_IN_TABLE')).toBe(true);
  });

  it('parses vCard 4.0 escaping, VALUE=uri/text, ANNIVERSARY, folding, and multilingual text', () => {
    const bytes = new Uint8Array(readFileSync(fixturePath('contacts-vcard40.vcf')));
    const res = parseVCardBytes(bytes);

    expect(res.contacts).toHaveLength(1);
    const c = res.contacts[0]!;
    expect(c.rawVersion).toBe('4.0');
    expect(c.formattedName).toBe('Dr. Jane, PhD; Example');
    expect(c.organization).toBe('Acme, Inc.; Research');
    expect(c.phones[0]?.value).toBe('+1-555-555-1215 ext. 555');
    expect(c.phones[1]?.value).toBe('1-800-555-LABS (Ext. 42)');
    expect(c.addresses[0]?.street).toBe('123 Main St, Apt 4');
    expect(c.addresses[0]?.postalCode).toBe('01234');
    expect(c.anniversary).toBe('2020-06-15');
    expect(c.notes).toContain('First line\nSecond line');
    expect(c.notes).toContain('ଓଡ଼ିଆ');
    expect(c.notes).toContain('🎉');
    expect(c.categories).toEqual(['Work', 'VIP, Friends']);
  });

  it('rejects genomics Variant Call Format (##fileformat=VCF)', () => {
    const bytes = new Uint8Array(readFileSync(fixturePath('genomics-sample.vcf')));
    const res = parseVCardBytes(bytes);
    expect(res.contacts).toHaveLength(0);
    expect(res.issues.some((i) => i.code === 'GENOMICS_VCF_DETECTED')).toBe(true);
  });

  it('folds vCard 3.0 / 4.0 lines at <= 75 UTF-8 octets without splitting multi-byte characters', () => {
    const longLine = 'NOTE:प्रिया शर्मा ଓଡ଼ିଆ أحمد علي 李明 🚀🎉📞 ' + 'नमस्ते'.repeat(10);
    const folded = foldVCardLine(longLine, 75);
    const encoder = new TextEncoder();

    for (const part of folded.split('\r\n')) {
      expect(encoder.encode(part).byteLength).toBeLessThanOrEqual(75);
      expect(part).not.toContain('\uFFFD');
    }

    const unfolded = folded.replace(/\r\n /g, '');
    expect(unfolded).toBe(longLine);
  });

  it('round-trips CSV -> vCard 3.0, 4.0, and 2.1 preserving multilingual fields and escaping', () => {
    const csv = parseCsvBytes(new Uint8Array(readFileSync(fixturePath('contacts-multilingual.csv'))));
    const { contacts } = rowsToContacts(csv, autoMapColumns(csv.headers));

    for (const version of ['3.0', '4.0', '2.1'] as const) {
      const vcf = serializeContactsToVCard(contacts, version);
      expect(vcf).toContain(`VERSION:${version}`);

      const parsed = parseVCardString(vcf);
      expect(parsed.contacts).toHaveLength(5);
      expect(parsed.contacts[0]!.nameParts.given).toBe('प्रिया');
      expect(parsed.contacts[0]!.phones[0]!.value).toContain('+91');
      expect(parsed.contacts[1]!.nameParts.given).toBe('ସୁମନ');
      expect(parsed.contacts[2]!.nameParts.given).toBe('أحمد');
      expect(parsed.contacts[3]!.nameParts.given).toBe('李');
      expect(parsed.contacts[4]!.addresses[0]!.postalCode).toBe('02108');
    }

    const v4 = serializeContactToVCard(contacts[0]!, '4.0');
    expect(v4).toContain('TEL;VALUE=uri;TYPE="cell":tel:+919876543210');
  });

  it('exports individual vCards as a valid ZIP with sanitised unique filenames', () => {
    const csv = parseCsvBytes(new Uint8Array(readFileSync(fixturePath('contacts-multilingual.csv'))));
    const { contacts } = rowsToContacts(csv, autoMapColumns(csv.headers));
    contacts.push({ ...contacts[0]!, id: 'dup' });
    contacts[5]!.formattedName = '../../CON';

    const zipBytes = serializeContactsToZip(contacts, '3.0');
    const files = unzipSync(zipBytes);
    const names = Object.keys(files);
    expect(names).toHaveLength(6);
    expect(names.some((n) => n.includes('..') || n.includes('/'))).toBe(false);
    expect(names.some((n) => n === 'CON.vcf')).toBe(false);
  });

  it('parses 10,000 vCard contacts without error or excessive runtime', () => {
    const huge = buildHugeVCard(10_000);
    const t0 = performance.now();
    const res = parseVCardString(huge);
    const elapsedMs = performance.now() - t0;

    expect(res.contacts).toHaveLength(10_000);
    expect(res.contacts[0]!.phones[0]!.value).toBe('+15550000001');
    expect(res.contacts[9999]!.phones[0]!.value).toBe('+15550010000');
    expect(elapsedMs).toBeLessThan(5000);
  });
});
