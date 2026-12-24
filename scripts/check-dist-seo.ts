import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');

const pages = [
  'index.html',
  'csv-to-vcf/index.html',
  'excel-to-vcf/index.html',
  'vcf-to-csv/index.html',
  'vcf-to-excel/index.html',
  'winmail-dat-opener/index.html',
  'how-to-open-winmail-dat/index.html',
  'eml-viewer/index.html',
  'dat-file-opener/index.html',
  'vcard-compatibility/index.html',
  'about/index.html',
  'contact/index.html',
  'privacy/index.html',
  'terms/index.html',
  'how-we-test/index.html',
  '404.html'
];

const banned = /\b(unlock|seamless|effortless|revolutionise|delve)\b|in today's digital world/i;
let failures = 0;

function resolveDistTarget(rawHref: string): boolean {
  const clean = rawHref.split('#')[0]?.split('?')[0] ?? '';
  if (!clean || !clean.startsWith('/')) return true;
  const target = path.join(distDir, clean);
  if (fs.existsSync(target) && fs.statSync(target).isFile()) return true;
  if (fs.existsSync(path.join(target, 'index.html'))) return true;
  return false;
}

const expectedSitemapUrls: string[] = [];

for (const p of pages) {
  const fullPath = path.join(distDir, p);
  if (!fs.existsSync(fullPath)) {
    console.log(`MISSING PAGE: ${p}`);
    failures++;
    continue;
  }
  const html = fs.readFileSync(fullPath, 'utf8');
  const title = (html.match(/<title>(.*?)<\/title>/) ?? [])[1] ?? '';
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) ?? [])[1] ?? '';
  const h1Count = (html.match(/<h1\b/g) ?? []).length;
  const canon = (html.match(/<link rel="canonical" href="([^"]*)"/) ?? [])[1] ?? '';
  const hasOgImage = /<meta property="og:image" content="https:\/\/zixtool\.online\/[^"]+"/.test(html);
  const hasFavicon = /<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg"/.test(html);
  const badWord = html.match(banned);
  const placeholder = html.match(/\{\{[^}]+\}\}/);

  const ldMatch = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/g) ?? [];
  const parsed = ldMatch.length === 1
    ? JSON.parse(ldMatch[0]!.replace(/^<script[^>]*>|<\/script>$/g, ''))
    : null;
  const graphTypes: string[] = parsed ? parsed['@graph'].map((n: { '@type': string }) => n['@type']) : [];
  const uniqueTypes = new Set(graphTypes);

  // Broken internal links (href="/..." and img src="/...")
  const brokenLinks: string[] = [];
  for (const m of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    const raw = m[1]!;
    if (!resolveDistTarget(raw)) brokenLinks.push(raw);
  }

  // Image attributes gate
  const badImgs: string[] = [];
  for (const m of html.matchAll(/<img\b([^>]*)>/g)) {
    const attrs = m[1] ?? '';
    const hasW = /\bwidth="\d+"/.test(attrs);
    const hasH = /\bheight="\d+"/.test(attrs);
    const altMatch = attrs.match(/\balt="([^"]*)"/);
    if (!hasW || !hasH || !altMatch || !altMatch[1]?.trim()) {
      badImgs.push(attrs.slice(0, 60));
    }
  }

  const is404 = p === '404.html';
  const expectedCanon = is404
    ? 'https://zixtool.online/404/'
    : p === 'index.html'
      ? 'https://zixtool.online/'
      : `https://zixtool.online/${p.replace(/index\.html$/, '')}`;
  if (!is404) expectedSitemapUrls.push(expectedCanon);

  const okTitle = title.length > 0 && title.length <= 60;
  const okDesc = is404 || (desc.length >= 120 && desc.length <= 158);
  const okH1 = h1Count === 1;
  const okCanon = canon === expectedCanon;
  const okSchema = ldMatch.length === 1 && graphTypes.length === uniqueTypes.size;
  const okWord = !badWord;
  const okPlaceholder = !placeholder;
  const okLinks = brokenLinks.length === 0;
  const okImgs = badImgs.length === 0;

  const ok =
    okTitle && okDesc && okH1 && okCanon && hasOgImage && hasFavicon &&
    okSchema && okWord && okPlaceholder && okLinks && okImgs;

  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${p}: title=${title.length}ch desc=${desc.length}ch h1=${h1Count} schema=[${graphTypes.join(',')}] broken=${brokenLinks.length} badImg=${badImgs.length} banned=${badWord?.[0] ?? 'none'} placeholder=${placeholder?.[0] ?? 'none'}`
  );
  if (!ok) {
    if (!okCanon) console.log(`  canonical mismatch: got ${canon}, expected ${expectedCanon}`);
    if (brokenLinks.length > 0) console.log(`  broken links: ${brokenLinks.join(', ')}`);
    if (badImgs.length > 0) console.log(`  bad imgs: ${badImgs.join(', ')}`);
    if (!okSchema) console.log(`  schema issue: count=${ldMatch.length}, types=[${graphTypes.join(',')}]`);
    failures++;
  }
}

// Verify sitemap-0.xml covers every indexable URL and excludes /404
const sitemapXml = fs.readFileSync(path.join(distDir, 'sitemap-0.xml'), 'utf8');
const sitemapUrls = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]!);
const missingInSitemap = expectedSitemapUrls.filter((u) => !sitemapUrls.includes(u));
const extraInSitemap = sitemapUrls.filter((u) => !expectedSitemapUrls.includes(u));
console.log(`\nSitemap URLs: ${sitemapUrls.length} (expected ${expectedSitemapUrls.length})`);
if (missingInSitemap.length > 0 || extraInSitemap.length > 0) {
  console.log('SITEMAP MISMATCH:', { missingInSitemap, extraInSitemap });
  failures++;
}

if (failures > 0) {
  console.error(`\nSEO gate failed with ${failures} issue(s).`);
  process.exit(1);
}
console.log('\nAll 16-page static SEO, schema, image, link, and sitemap gates passed.');
