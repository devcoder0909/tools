import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Deterministic 10,000-contact CSV & vCard generator for stress/performance tests.
 * Includes leading zeros, '+' country codes, and multilingual rows.
 */
const SAMPLES = [
  { first: 'Priya', last: 'Sharma', org: 'Arya Tech', city: 'New Delhi', note: 'नमस्ते 🙏' },
  { first: 'ସୁମନ', last: 'ପଟ୍ଟନାୟକ', org: 'ଓଡ଼ିଆ ସଫ୍ଟ', city: 'ଭୁବନେଶ୍ୱର', note: 'ଓଡ଼ିଆ' },
  { first: 'أحمد', last: 'علي', org: 'شركة النور', city: 'دبي', note: 'مرحبا' },
  { first: '李', last: '明', org: '星辰科技', city: '北京', note: '中文测试' },
  { first: 'Alex', last: 'Rivera', org: 'North Co', city: 'Boston', note: 'ASCII control' }
];

export function buildHugeCsv(count = 10_000): string {
  const lines = ['First Name,Last Name,Mobile Phone,Email,Organization,City,Notes'];
  for (let i = 1; i <= count; i++) {
    const s = SAMPLES[(i - 1) % SAMPLES.length]!;
    const phone = `+1555${String(i).padStart(7, '0')}`;
    lines.push(`${s.first}${i},${s.last},${phone},user${i}@example.test,${s.org},${s.city},${s.note}`);
  }
  return lines.join('\r\n') + '\r\n';
}

export function buildHugeVCard(count = 10_000): string {
  const chunks: string[] = [];
  for (let i = 1; i <= count; i++) {
    const s = SAMPLES[(i - 1) % SAMPLES.length]!;
    const phone = `+1555${String(i).padStart(7, '0')}`;
    chunks.push(
      `BEGIN:VCARD\r\nVERSION:3.0\r\nN:${s.last};${s.first}${i};;;\r\nFN:${s.first}${i} ${s.last}\r\nTEL;TYPE=CELL:${phone}\r\nEMAIL;TYPE=HOME:user${i}@example.test\r\nORG:${s.org}\r\nNOTE:${s.note}\r\nEND:VCARD`
    );
  }
  return chunks.join('\r\n') + '\r\n';
}

// Allow CLI execution to materialize files locally on demand.
if (process.argv[1] && resolve(process.argv[1]).endsWith('generate-huge.ts')) {
  const outDir = resolve('tests/fixtures');
  writeFileSync(resolve(outDir, 'huge-10k.csv'), buildHugeCsv(10_000), 'utf8');
  writeFileSync(resolve(outDir, 'huge-10k.vcf'), buildHugeVCard(10_000), 'utf8');
  console.log('Generated tests/fixtures/huge-10k.csv and huge-10k.vcf');
}
