import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { serializeContactsToVCard } from '../src/parsers/vcard.ts';
import type { ContactRecord } from '../src/parsers/types.ts';

const testContacts: ContactRecord[] = [
  {
    id: 'compat-1',
    sourceRow: 1,
    formattedName: 'Priya Sharma (Dummy Test)',
    nameParts: { family: 'Sharma', given: 'Priya', additional: 'K.', prefix: 'Dr.', suffix: '' },
    organization: 'Arya Tech; Research',
    title: 'Engineer',
    phones: [
      { value: '+91 98765 43210', types: ['CELL'], warnings: [] },
      { value: '0044123456', types: ['WORK'], warnings: [] }
    ],
    emails: [
      { value: 'priya@example.test', types: ['HOME'], warnings: [] },
      { value: 'priya.work@example.test', types: ['WORK'], warnings: [] }
    ],
    addresses: [
      { poBox: '', extended: 'Floor 3', street: '12 MG Road', locality: 'New Delhi', region: 'DL', postalCode: '110001', country: 'India', types: ['WORK'] }
    ],
    urls: [{ value: 'https://example.test/priya', types: [], warnings: [] }],
    birthday: '1992-04-18',
    notes: 'Multilingual test: नमस्ते ଓଡ଼ିଆ مرحبا 中文 🚀',
    categories: ['CompatTest'],
    unsupportedProperties: [],
    issues: []
  },
  {
    id: 'compat-2',
    sourceRow: 2,
    formattedName: "Emma O'Brien (Dummy Test)",
    nameParts: { family: "O'Brien", given: 'Emma', additional: '', prefix: '', suffix: 'PhD' },
    organization: 'North, West & Co.',
    title: 'Analyst',
    phones: [{ value: '+1 (555) 234-5678', types: ['CELL'], warnings: [] }],
    emails: [{ value: 'emma@example.test', types: ['WORK'], warnings: [] }],
    addresses: [
      { poBox: '', extended: '', street: '00105 Elm St', locality: 'Boston', region: 'MA', postalCode: '02108', country: 'USA', types: ['HOME'] }
    ],
    urls: [],
    birthday: '1988-11-02',
    notes: 'Leading zero ZIP (02108) and escaped punctuation test; note, line 1\nline 2',
    categories: [],
    unsupportedProperties: [],
    issues: []
  }
];

const outDir = resolve('public/samples');
mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, 'compat-test-v21.vcf'), serializeContactsToVCard(testContacts, '2.1'), 'utf8');
writeFileSync(resolve(outDir, 'compat-test-v30.vcf'), serializeContactsToVCard(testContacts, '3.0'), 'utf8');
writeFileSync(resolve(outDir, 'compat-test-v40.vcf'), serializeContactsToVCard(testContacts, '4.0'), 'utf8');
console.log('Generated compat-test-v21.vcf, compat-test-v30.vcf, compat-test-v40.vcf');
