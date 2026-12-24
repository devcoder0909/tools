import fs from 'node:fs';
import path from 'node:path';
import { resolve } from 'node:path';

export interface ProgrammaticScreenshot {
  file: string;
  alt: string;
  width: number;
  height: number;
  dummy_contacts_confirmed: boolean;
}

export interface ProgrammaticRecord {
  id: string;
  status: 'draft' | 'published';
  template: 'hub' | 'import-vcf' | 'export-contacts' | 'open-winmail-dat';
  slug: string;
  target_product: string;
  exact_version_tested: string;
  last_verified_date: string;
  official_sources: string[];
  seo: {
    focus_keyword: string;
    title: string;
    description: string;
  };
  direct_answer: string;
  unique_detail_table: {
    caption: string;
    columns: string[];
    rows: string[][];
  };
  steps: { heading: string; body: string }[];
  limits: string[];
  troubleshooting: { symptom: string; fix: string }[];
  screenshots: ProgrammaticScreenshot[];
  related_tool_url: string;
  related_urls: string[];
  todo_verify_items: string[];
  human_approved: boolean;
  approved_by: string;
}

export interface ProgrammaticDataset {
  schema_version: number;
  max_records: number;
  records: ProgrammaticRecord[];
}

export interface ValidationReport {
  ok: boolean;
  recordCount: number;
  draftCount: number;
  publishedCount: number;
  errors: string[];
  warnings: string[];
  lowestUniquenessPct: number;
  lowestUniquenessPair: [string, string] | null;
}

const BANNED_WORDS = /\b(unlock|seamless|effortless|revolutionise|delve)\b|in today's digital world/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const YEAR_SLUG_RE = /\/20\d{2}\b|-20\d{2}\b/;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'your', 'you', 'are',
  'not', 'can', 'use', 'into', 'via', 'all', 'any', 'but', 'has', 'have',
  'will', 'when', 'only', 'also', 'may', 'more', 'one', 'two', 'file', 'files',
  'todo', 'verify', 'before', 'after', 'how', 'open', 'import', 'export'
]);

function extractBodyWords(r: ProgrammaticRecord): Set<string> {
  const parts = [
    r.target_product,
    r.direct_answer,
    r.unique_detail_table.caption,
    ...r.unique_detail_table.columns,
    ...r.unique_detail_table.rows.flat(),
    ...r.steps.flatMap((s) => [s.heading, s.body]),
    ...r.limits,
    ...r.troubleshooting.flatMap((t) => [t.symptom, t.fix])
  ];
  const tokens = parts
    .join(' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return new Set(tokens);
}

export function validateProgrammaticDataset(
  dataset: ProgrammaticDataset,
  options: { publicDir?: string; distDir?: string } = {}
): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const publicDir = options.publicDir ?? path.resolve('public');
  const maxRecords = Math.min(dataset.max_records || 20, 20);

  if (dataset.records.length > maxRecords) {
    errors.push(`Record count (${dataset.records.length}) exceeds cap of ${maxRecords}.`);
  }

  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  let draftCount = 0;
  let publishedCount = 0;

  for (const r of dataset.records) {
    if (seenIds.has(r.id)) errors.push(`Duplicate record id: "${r.id}".`);
    seenIds.add(r.id);

    if (seenSlugs.has(r.slug)) errors.push(`Duplicate record slug: "${r.slug}".`);
    seenSlugs.add(r.slug);

    if (!/^\/[a-z0-9-/]+\/$/.test(r.slug)) {
      errors.push(`[${r.id}] Slug "${r.slug}" must be lowercase hyphenated with leading & trailing slashes.`);
    }
    if (YEAR_SLUG_RE.test(r.slug)) {
      errors.push(`[${r.id}] Slug "${r.slug}" contains a year variant (disallowed by spec).`);
    }

    const fullText = JSON.stringify(r);
    const bannedMatch = fullText.match(BANNED_WORDS);
    if (bannedMatch) {
      errors.push(`[${r.id}] Contains banned copy word "${bannedMatch[0]}".`);
    }

    if (r.seo.title.length === 0 || r.seo.title.length > 60) {
      errors.push(`[${r.id}] SEO title length ${r.seo.title.length} outside 1..60 chars.`);
    }
    if (r.seo.description.length < 120 || r.seo.description.length > 158) {
      errors.push(`[${r.id}] Meta description length ${r.seo.description.length} outside 120..158 chars.`);
    }

    if (r.status === 'draft') {
      draftCount++;
      // Verify draft URLs never leak into built dist/ or sitemap-0.xml.
      if (options.distDir && fs.existsSync(options.distDir)) {
        const outHtml = path.join(options.distDir, r.slug.replace(/^\//, ''), 'index.html');
        if (fs.existsSync(outHtml)) {
          errors.push(`[${r.id}] Draft route leaked into dist/: ${outHtml}`);
        }
        const sitemapPath = path.join(options.distDir, 'sitemap-0.xml');
        if (fs.existsSync(sitemapPath)) {
          const sm = fs.readFileSync(sitemapPath, 'utf8');
          if (sm.includes(`https://zixtool.online${r.slug}`)) {
            errors.push(`[${r.id}] Draft URL leaked into sitemap-0.xml: ${r.slug}`);
          }
        }
      }
      continue;
    }

    publishedCount++;
    // Hard publish gates (BUILD_SPEC.md section 9).
    if (!r.exact_version_tested.trim() || /TODO-VERIFY/i.test(r.exact_version_tested)) {
      errors.push(`[${r.id}] Published record missing verified exact_version_tested.`);
    }
    if (!ISO_DATE_RE.test(r.last_verified_date)) {
      errors.push(`[${r.id}] Published record missing valid ISO last_verified_date.`);
    }
    if (r.official_sources.length === 0) {
      errors.push(`[${r.id}] Published record requires at least one official_sources URL.`);
    }
    if (!r.seo.focus_keyword.trim()) {
      errors.push(`[${r.id}] Published record missing seo.focus_keyword.`);
    }
    if (!r.direct_answer.trim()) {
      errors.push(`[${r.id}] Published record missing direct_answer.`);
    }
    if (
      !r.unique_detail_table.caption.trim() ||
      r.unique_detail_table.columns.length < 2 ||
      r.unique_detail_table.rows.length < 2
    ) {
      errors.push(`[${r.id}] Published record requires a unique_detail_table with >=2 columns and >=2 rows.`);
    }
    if (r.steps.length < 2) {
      errors.push(`[${r.id}] Published record requires at least 2 verified steps.`);
    }
    if (r.limits.length === 0) {
      errors.push(`[${r.id}] Published record requires at least 1 product-specific limit.`);
    }
    if (r.troubleshooting.length === 0) {
      errors.push(`[${r.id}] Published record requires at least 1 troubleshooting item.`);
    }
    if (r.todo_verify_items.length > 0 || /TODO-VERIFY/i.test(fullText)) {
      errors.push(`[${r.id}] Published record still contains TODO-VERIFY marker(s).`);
    }
    if (!r.human_approved || !r.approved_by.trim()) {
      errors.push(`[${r.id}] Published record requires human_approved=true and non-empty approved_by.`);
    }
    if (r.screenshots.length === 0) {
      errors.push(`[${r.id}] Published record requires at least 1 real screenshot.`);
    } else {
      for (const shot of r.screenshots) {
        const diskPath = path.join(publicDir, shot.file.replace(/^\//, ''));
        if (!fs.existsSync(diskPath)) {
          errors.push(`[${r.id}] Screenshot file missing on disk: ${shot.file}`);
        }
        if (shot.width <= 0 || shot.height <= 0 || !shot.alt.trim()) {
          errors.push(`[${r.id}] Screenshot metadata incomplete for: ${shot.file}`);
        }
        if (!shot.dummy_contacts_confirmed) {
          errors.push(`[${r.id}] Screenshot must confirm dummy contacts only: ${shot.file}`);
        }
      }
    }
  }

  // Pairwise body uniqueness across sibling spoke records sharing a template.
  let lowestUniquenessPct = 100;
  let lowestUniquenessPair: [string, string] | null = null;
  const wordSets = new Map<string, Set<string>>();
  for (const r of dataset.records) {
    wordSets.set(r.id, extractBodyWords(r));
  }

  const spokes = dataset.records.filter((r) => r.template !== 'hub');
  for (let i = 0; i < spokes.length; i++) {
    for (let j = i + 1; j < spokes.length; j++) {
      const a = spokes[i]!;
      const b = spokes[j]!;
      const setA = wordSets.get(a.id)!;
      const setB = wordSets.get(b.id)!;
      if (setA.size === 0 || setB.size === 0) continue;

      const shared = [...setA].filter((w) => setB.has(w)).length;
      const minSize = Math.min(setA.size, setB.size);
      const uniquePct = Math.round(((minSize - shared) / minSize) * 100);

      if (uniquePct < lowestUniquenessPct) {
        lowestUniquenessPct = uniquePct;
        lowestUniquenessPair = [a.id, b.id];
      }

      if (uniquePct < 30 && (a.status === 'published' || b.status === 'published')) {
        errors.push(`Near-duplicate published pair (${uniquePct}% unique): ${a.id} <-> ${b.id}`);
      } else if (uniquePct < 40) {
        warnings.push(`Low body uniqueness (${uniquePct}% unique) between ${a.id} <-> ${b.id}`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    recordCount: dataset.records.length,
    draftCount,
    publishedCount,
    errors,
    warnings,
    lowestUniquenessPct,
    lowestUniquenessPair
  };
}

// CLI execution
if (process.argv[1] && resolve(process.argv[1]).endsWith('validate-programmatic.ts')) {
  const dataPath = path.resolve('data/programmatic-pages.json');
  const dataset = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as ProgrammaticDataset;
  const checkDist = process.argv.includes('--check-dist');
  const report = validateProgrammaticDataset(dataset, {
    publicDir: path.resolve('public'),
    distDir: checkDist ? path.resolve('dist') : undefined
  });

  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) {
    process.exit(1);
  }
}
