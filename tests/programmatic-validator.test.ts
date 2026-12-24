import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  validateProgrammaticDataset,
  type ProgrammaticDataset,
  type ProgrammaticRecord
} from '../scripts/validate-programmatic.ts';

function validPublishedRecord(overrides: Partial<ProgrammaticRecord> = {}): ProgrammaticRecord {
  return {
    id: 'test-valid-1',
    status: 'published',
    template: 'import-vcf',
    slug: '/import-vcf/example-app/',
    target_product: 'Example App 2.1',
    exact_version_tested: 'Example App 2.1.4 on Windows 11',
    last_verified_date: '2026-12-25',
    official_sources: ['https://example.test/docs'],
    seo: {
      focus_keyword: 'import vcf example app',
      title: 'Import VCF to Example App: Verified Steps',
      description: 'Verified step-by-step instructions to import a vCard 3.0 contact file into Example App 2.1 with field mappings and troubleshooting tips.'
    },
    direct_answer: 'Open Example App 2.1, select Settings, then Import vCard and choose a 3.0 .vcf file containing your dummy or backup contacts.',
    unique_detail_table: {
      caption: 'Example App CSV mapping notes',
      columns: ['vCard', 'App Header'],
      rows: [
        ['FN', 'Display'],
        ['TEL', 'Mobile Number']
      ]
    },
    steps: [
      { heading: 'Open Settings', body: 'Click the top gear button and choose Accounts.' },
      { heading: 'Select Import vCard', body: 'Browse to your saved .vcf file and confirm.' }
    ],
    limits: ['Maximum 100 KB photo per card inside Example App 2.1.'],
    troubleshooting: [{ symptom: 'UTF-8 names split', fix: 'Re-export using vCard 3.0.' }],
    screenshots: [
      {
        file: '/images/csv-to-vcf-mapping.svg',
        alt: 'Verified dummy import diagram',
        width: 840,
        height: 240,
        dummy_contacts_confirmed: true
      }
    ],
    related_tool_url: '/csv-to-vcf/',
    related_urls: ['/vcard-compatibility/'],
    todo_verify_items: [],
    human_approved: true,
    approved_by: 'ZixTool Owner',
    ...overrides
  };
}

describe('Programmatic SEO validator', () => {
  it('passes real data/programmatic-pages.json in draft mode with zero dist/sitemap leaks', () => {
    const dataset = JSON.parse(
      fs.readFileSync(path.resolve('data/programmatic-pages.json'), 'utf8')
    ) as ProgrammaticDataset;

    const report = validateProgrammaticDataset(dataset, {
      publicDir: path.resolve('public'),
      distDir: path.resolve('dist')
    });

    expect(report.ok).toBe(true);
    expect(report.recordCount).toBe(18);
    expect(report.recordCount).toBeLessThanOrEqual(20);
    expect(report.draftCount).toBe(18);
    expect(report.publishedCount).toBe(0);
    expect(report.errors).toEqual([]);
  });

  it('rejects incomplete published records (TODO-VERIFY, missing screenshot, unapproved, banned word)', () => {
    const dataset = JSON.parse(
      fs.readFileSync(path.resolve('data/programmatic-pages.json'), 'utf8')
    ) as ProgrammaticDataset;
    const mutated: ProgrammaticDataset = {
      ...dataset,
      records: [
        {
          ...dataset.records[3]!,
          status: 'published',
          direct_answer: 'This seamless tool unlocks quick imports.'
        }
      ]
    };

    const report = validateProgrammaticDataset(mutated, { publicDir: path.resolve('public') });
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.includes('exact_version_tested'))).toBe(true);
    expect(report.errors.some((e) => e.includes('last_verified_date'))).toBe(true);
    expect(report.errors.some((e) => e.includes('TODO-VERIFY'))).toBe(true);
    expect(report.errors.some((e) => e.includes('human_approved'))).toBe(true);
    expect(report.errors.some((e) => e.includes('screenshot'))).toBe(true);
    expect(report.errors.some((e) => e.includes('banned copy word'))).toBe(true);
  });

  it('fails when dataset exceeds 20-record cap or contains year slug variants', () => {
    const records = Array.from({ length: 21 }, (_, idx) =>
      validPublishedRecord({ id: `r-${idx}`, slug: `/import-vcf/app-${idx}/` })
    );
    records[0]!.slug = '/import-vcf/app-2026/';
    const report = validateProgrammaticDataset({ schema_version: 1, max_records: 20, records });
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.includes('exceeds cap'))).toBe(true);
    expect(report.errors.some((e) => e.includes('year variant'))).toBe(true);
  });

  it('fails near-duplicate published sibling pages (<30% unique)', () => {
    const a = validPublishedRecord({ id: 'dup-a', slug: '/import-vcf/dup-a/' });
    const b = validPublishedRecord({ id: 'dup-b', slug: '/import-vcf/dup-b/' });
    const report = validateProgrammaticDataset({ schema_version: 1, max_records: 20, records: [a, b] });
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.includes('Near-duplicate'))).toBe(true);
  });

  it('passes a fully approved, unique, screenshot-backed published record', () => {
    const report = validateProgrammaticDataset({
      schema_version: 1,
      max_records: 20,
      records: [validPublishedRecord()]
    });
    expect(report.ok).toBe(true);
    expect(report.publishedCount).toBe(1);
    expect(report.errors).toEqual([]);
  });
});
