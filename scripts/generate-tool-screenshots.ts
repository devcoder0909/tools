import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { buildSyntheticXls } from '../tests/fixtures/xls-builder.ts';

const DIST = path.resolve('dist');
const OUT = path.resolve('public/images/screenshots');
fs.mkdirSync(OUT, { recursive: true });

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.csv': 'text/csv; charset=utf-8',
  '.vcf': 'text/vcard; charset=utf-8'
};

const server = http.createServer((req, res) => {
  const reqPath = (req.url ?? '/').split('?')[0] ?? '/';
  let filePath = path.join(DIST, reqPath === '/' ? 'index.html' : reqPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, 'index.html');
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] ?? 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
const BASE = `http://127.0.0.1:${(server.address() as { port: number }).port}`;

const xlsTmp = path.resolve('tests/screenshots/sample-contacts.xls');
fs.mkdirSync(path.dirname(xlsTmp), { recursive: true });
fs.writeFileSync(
  xlsTmp,
  buildSyntheticXls({
    sheets: [
      {
        name: 'Contacts',
        rows: [
          ['First Name', 'Last Name', 'Mobile Phone', 'Postal Code', 'Email'],
          ['Priya', 'Sharma', '+91 98765 43210', '02108', 'priya@example.test'],
          [null, null, null, null, null],
          ['Emma', "O'Brien", '0044123456', '02108', 'emma@example.test'],
          ['Priya Dup', 'Sharma', '+919876543210', '110001', 'dup@example.test']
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
  })
);

const existingExe = path.join(
  process.env.LOCALAPPDATA ?? '',
  'ms-playwright',
  'chromium_headless_shell-1255',
  'chrome-headless-shell-win64',
  'chrome-headless-shell.exe'
);
const browser = await chromium.launch({
  headless: true,
  executablePath: fs.existsSync(existingExe) ? existingExe : undefined
});

async function saveAsWebp(
  page: import('playwright').Page,
  pngBuf: Buffer,
  outPath: string,
  maxWidth = 860
): Promise<{ width: number; height: number; bytes: number }> {
  const b64 = pngBuf.toString('base64');
  const res = await page.evaluate(
    async ({ src, maxW }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${src}`;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to decode PNG for WebP conversion'));
      });
      const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
      const w = Math.round(img.naturalWidth * scale);
      const h = Math.round(img.naturalHeight * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/webp', 0.85);
      return { dataUrl, width: w, height: h };
    },
    { src: b64, maxW: maxWidth }
  );
  const webpBuf = Buffer.from(res.dataUrl.split(',')[1]!, 'base64');
  fs.writeFileSync(outPath, webpBuf);
  return { width: res.width, height: res.height, bytes: webpBuf.byteLength };
}

const results: Record<string, { width: number; height: number; bytes: number }> = {};

try {
  const ctx = await browser.newContext({ viewport: { width: 1020, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const encoder = await ctx.newPage();

  const capturePanel = async (
    name: string,
    slug: string,
    prepare: () => Promise<void>,
    clipHeight?: number
  ) => {
    await page.goto(`${BASE}${slug}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await prepare();
    await page.waitForTimeout(150);
    const box = await page.locator('.tool-panel').boundingBox();
    if (!box) throw new Error(`Missing .tool-panel on ${slug}`);
    const height = Math.min(clipHeight ?? box.height, box.height);
    const png = await page.screenshot({
      clip: {
        x: Math.max(0, box.x - 8),
        y: Math.max(0, box.y - 8),
        width: box.width + 16,
        height: height + 16
      }
    });
    results[name] = await saveAsWebp(encoder, png, path.join(OUT, `${name}.webp`), 860);
  };

  await capturePanel(
    'csv-to-vcf-preview',
    '/csv-to-vcf/',
    async () => {
      await page.click('[data-sample-btn]');
      await page.waitForSelector('.mapping-row', { timeout: 10000 });
    },
    460
  );

  await capturePanel(
    'excel-to-vcf-preview',
    '/excel-to-vcf/',
    async () => {
      await page.setInputFiles('[data-file-input]', xlsTmp);
      await page.waitForSelector('.cleanup-box', { timeout: 10000 });
    },
    520
  );

  await capturePanel(
    'vcf-to-csv-preview',
    '/vcf-to-csv/',
    async () => {
      await page.click('[data-sample-btn]');
      await page.waitForSelector('.preview-wrap table', { timeout: 10000 });
    },
    480
  );

  await capturePanel(
    'vcf-to-excel-preview',
    '/vcf-to-excel/',
    async () => {
      await page.click('[data-sample-btn]');
      await page.waitForSelector('.preview-wrap table', { timeout: 10000 });
    },
    480
  );

  await capturePanel(
    'winmail-dat-opener-preview',
    '/winmail-dat-opener/',
    async () => {
      await page.click('[data-sample-btn]');
      await page.waitForSelector('.verdict-ok', { timeout: 10000 });
    },
    570
  );

  await capturePanel(
    'eml-viewer-preview',
    '/eml-viewer/',
    async () => {
      await page.click('[data-sample-btn]');
      await page.waitForSelector('.verdict-ok', { timeout: 10000 });
    },
    520
  );

  await capturePanel(
    'dat-file-opener-preview',
    '/dat-file-opener/',
    async () => {
      await page.setInputFiles('[data-file-input]', path.resolve('public/samples/sample-unknown.dat'));
      await page.waitForSelector('.verdict-warn', { timeout: 10000 });
    },
    420
  );

  console.log(JSON.stringify(results, null, 2));
  await ctx.close();
} finally {
  if (fs.existsSync(xlsTmp)) fs.unlinkSync(xlsTmp);
  await browser.close();
  server.close();
}
