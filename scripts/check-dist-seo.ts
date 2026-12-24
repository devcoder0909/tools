import fs from 'node:fs';
import path from 'node:path';

const pages = [
  'index.html',
  'csv-to-vcf/index.html',
  'excel-to-vcf/index.html',
  'vcf-to-csv/index.html',
  'vcf-to-excel/index.html',
  'winmail-dat-opener/index.html',
  'eml-viewer/index.html',
  'dat-file-opener/index.html',
  '404.html'
];

const banned = /\b(unlock|seamless|effortless|revolutionise|delve)\b|in today's digital world/i;
let failures = 0;

for (const p of pages) {
  const html = fs.readFileSync(path.join('dist', p), 'utf8');
  const title = (html.match(/<title>(.*?)<\/title>/) ?? [])[1] ?? '';
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) ?? [])[1] ?? '';
  const h1Count = (html.match(/<h1\b/g) ?? []).length;
  const canon = (html.match(/<link rel="canonical" href="([^"]*)"/) ?? [])[1] ?? '';
  const badWord = html.match(banned);
  const ldJson = (html.match(/<script type="application\/ld\+json">(.*?)<\/script>/) ?? [])[1] ?? '';
  const parsed = JSON.parse(ldJson);
  const graphTypes = parsed['@graph'].map((n: { '@type': string }) => n['@type']);
  const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1] ?? '');
  const externalScripts = scripts.filter((s) => !s.includes('ld+json'));

  const is404 = p === '404.html';
  const okTitle = title.length > 0 && title.length <= 60;
  const okDesc = is404 || (desc.length >= 120 && desc.length <= 158);
  const okH1 = h1Count === 1;
  const okCanon = canon.startsWith('https://zixtool.online/');
  const okWord = !badWord;

  console.log(
    `${p}: title=${title.length}ch(${okTitle ? 'OK' : 'FAIL'}) desc=${desc.length}ch(${okDesc ? 'OK' : 'FAIL'}) h1=${h1Count}(${okH1 ? 'OK' : 'FAIL'}) canon=${canon} schema=[${graphTypes.join(',')}] scripts=${externalScripts.length} banned=${badWord?.[0] ?? 'none'}`
  );

  if (!okTitle || !okDesc || !okH1 || !okCanon || !okWord) failures++;
}

console.log('\n--- sitemap-0.xml ---');
console.log(fs.readFileSync('dist/sitemap-0.xml', 'utf8'));

if (failures > 0) {
  process.exit(1);
}
console.log('All static SEO gates passed.');
