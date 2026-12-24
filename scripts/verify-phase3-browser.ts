import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const DIST = path.resolve('dist');
const SHOTS_DIR = path.resolve('tests/screenshots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.csv': 'text/csv; charset=utf-8',
  '.vcf': 'text/vcard; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

// Strict CSP matching public/_headers.
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; child-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

const server = http.createServer((req, res) => {
  const reqPath = (req.url ?? '/').split('?')[0] ?? '/';
  let filePath = path.join(DIST, reqPath === '/' ? 'index.html' : reqPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': CSP });
    res.end(fs.readFileSync(path.join(DIST, '404.html')));
    return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, {
    'Content-Type': MIME[ext] ?? 'application/octet-stream',
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff'
  });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
const port = (server.address() as { port: number }).port;
const baseUrl = `http://127.0.0.1:${port}`;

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
const errors: string[] = [];
const outboundRequests: string[] = [];

try {
  // 1. Mobile 390x844 above-the-fold check on /csv-to-vcf/
  const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobPage = await mobCtx.newPage();
  mobPage.on('pageerror', (e) => errors.push(`mob pageerror: ${e.message}`));
  mobPage.on('console', (m) => {
    if (m.type() === 'error') errors.push(`mob console.error: ${m.text()}`);
  });
  await mobPage.goto(`${baseUrl}/csv-to-vcf/`, { waitUntil: 'networkidle' });
  const dropBox = await mobPage.locator('[data-dropzone]').boundingBox();
  if (!dropBox || dropBox.y + dropBox.height > 844) {
    throw new Error(`Mobile 390px tool dropzone overflows fold: ${JSON.stringify(dropBox)}`);
  }
  const overflowX = await mobPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  if (overflowX) throw new Error('Mobile 390px horizontal overflow detected on /csv-to-vcf/');
  await mobPage.screenshot({ path: path.join(SHOTS_DIR, 'csv-to-vcf-390.png'), fullPage: false });
  await mobCtx.close();

  // 2. Desktop 1440x900 full interaction + ZERO network upload test
  const deskCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await deskCtx.newPage();
  page.on('pageerror', (e) => errors.push(`desk pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`desk console.error: ${m.text()}`);
  });
  page.on('request', (req) => {
    const url = req.url();
    const method = req.method();
    if (!url.startsWith(baseUrl) && !url.startsWith('blob:') && !url.startsWith('data:')) {
      outboundRequests.push(`${method} ${url}`);
    }
    if (method !== 'GET' && method !== 'HEAD') {
      outboundRequests.push(`NON-GET ${method} ${url}`);
    }
  });

  // Home page screenshot
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SHOTS_DIR, 'home-1440.png'), fullPage: true });

  // CSV -> VCF live field mapping screenshot + zero-network proof
  await page.goto(`${baseUrl}/csv-to-vcf/`, { waitUntil: 'networkidle' });
  const reqCountBeforeFile = await page.evaluate(() => performance.getEntriesByType('resource').length);
  await page.click('[data-sample-btn]');
  await page.waitForSelector('.mapping-row', { timeout: 5000 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'csv-to-vcf-mapped-1440.png'), fullPage: false });

  // Trigger single .vcf download
  const [vcfDl] = await Promise.all([
    page.waitForEvent('download'),
    page.click('button:has-text("Download sample-contacts.vcf")')
  ]);
  const vcfContent = fs.readFileSync(await vcfDl.path(), 'utf8');
  if (!vcfContent.includes('BEGIN:VCARD') || !vcfContent.includes('+91 98765 43210')) {
    throw new Error('Downloaded VCF missing expected contact data');
  }

  // Test genomics VCF rejection on /vcf-to-csv/
  await page.goto(`${baseUrl}/vcf-to-csv/`, { waitUntil: 'networkidle' });
  await page.setInputFiles('[data-file-input]', path.resolve('tests/fixtures/genomics-sample.vcf'));
  await page.waitForSelector('[data-error-box]:not([hidden])', { timeout: 5000 });
  const errText = await page.textContent('[data-error-box]');
  if (!errText?.includes('Variant Call Format')) {
    throw new Error(`Expected genomics VCF error, got: ${errText}`);
  }

  // Test VCF -> Excel lazy-load & text export
  await page.goto(`${baseUrl}/vcf-to-excel/`, { waitUntil: 'networkidle' });
  await page.click('[data-sample-btn]');
  await page.waitForSelector('.preview-wrap table', { timeout: 5000 });
  await page.screenshot({ path: path.join(SHOTS_DIR, 'vcf-to-excel-1440.png'), fullPage: false });
  const [xlsxDl] = await Promise.all([
    page.waitForEvent('download'),
    page.click('button:has-text("Download sample-contacts.xlsx")')
  ]);
  const xlsxStat = fs.statSync(await xlsxDl.path());
  if (xlsxStat.size < 1000) throw new Error(`XLSX output unexpectedly small: ${xlsxStat.size} bytes`);

  const reqCountAfter = await page.evaluate(() => performance.getEntriesByType('resource').length);
  console.log(
    JSON.stringify({
      ok: true,
      mobileDropzoneBottom: Math.round(dropBox.y + dropBox.height),
      reqCountBeforeFile,
      reqCountAfter,
      vcfDownloadBytes: Buffer.byteLength(vcfContent, 'utf8'),
      xlsxDownloadBytes: xlsxStat.size,
      outboundRequests,
      errors
    }, null, 2)
  );

  if (outboundRequests.length > 0) {
    throw new Error(`Outbound/non-GET requests detected: ${outboundRequests.join(', ')}`);
  }
  if (errors.length > 0) {
    throw new Error(`Console/page errors detected: ${errors.join(' | ')}`);
  }

  await deskCtx.close();
} finally {
  await browser.close();
  server.close();
}
