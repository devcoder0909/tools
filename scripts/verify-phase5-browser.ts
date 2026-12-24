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
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.csv': 'text/csv; charset=utf-8',
  '.vcf': 'text/vcard; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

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
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
  });
  page.on('request', (req) => {
    const url = req.url();
    if (!url.startsWith(baseUrl) && !url.startsWith('blob:') && !url.startsWith('data:')) {
      outboundRequests.push(`${req.method()} ${url}`);
    }
  });

  const editorialSlugs = [
    '/how-to-open-winmail-dat/',
    '/vcard-compatibility/',
    '/about/',
    '/contact/',
    '/privacy/',
    '/terms/',
    '/how-we-test/'
  ];

  const toolBundleHits: string[] = [];
  for (const slug of editorialSlugs) {
    await page.goto(`${baseUrl}${slug}`, { waitUntil: 'networkidle' });
    const loadedScripts = await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .filter((e) => e.name.endsWith('.js'))
        .map((e) => e.name)
    );
    const bad = loadedScripts.filter((u) => !u.endsWith('/site-ui.js'));
    if (bad.length > 0) toolBundleHits.push(`${slug}: ${bad.join(', ')}`);

    // Check every image loaded properly (naturalWidth > 0)
    const brokenImgs = await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll('img'));
      for (const img of imgs) {
        img.loading = 'eager';
        if (!img.complete) {
          await new Promise((res) => {
            img.onload = res;
            img.onerror = res;
          });
        }
      }
      return imgs.filter((i) => i.naturalWidth === 0).map((i) => i.getAttribute('src'));
    });
    if (brokenImgs.length > 0) errors.push(`broken imgs on ${slug}: ${brokenImgs.join(', ')}`);

    if (slug === '/how-to-open-winmail-dat/') {
      await page.screenshot({ path: path.join(SHOTS_DIR, 'guide-winmail-1440.png'), fullPage: false });
    }
    if (slug === '/vcard-compatibility/') {
      await page.screenshot({ path: path.join(SHOTS_DIR, 'vcard-compatibility-1440.png'), fullPage: false });
    }
  }

  // Screenshot SVG diagram inside /csv-to-vcf/
  await page.goto(`${baseUrl}/csv-to-vcf/`, { waitUntil: 'networkidle' });
  const csvFig = page.locator('.diagram-figure').first();
  await csvFig.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await csvFig.screenshot({ path: path.join(SHOTS_DIR, 'csv-mapping-diagram.png') });

  // Mobile 390px overflow check on /vcard-compatibility/ & /how-to-open-winmail-dat/
  await page.setViewportSize({ width: 390, height: 844 });
  for (const slug of ['/how-to-open-winmail-dat/', '/vcard-compatibility/']) {
    await page.goto(`${baseUrl}${slug}`, { waitUntil: 'networkidle' });
    const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (overflowX) errors.push(`390px horizontal overflow on ${slug}`);
  }

  console.log(
    JSON.stringify(
      {
        ok: errors.length === 0 && outboundRequests.length === 0 && toolBundleHits.length === 0,
        checkedPages: editorialSlugs.length,
        toolBundleHits,
        outboundRequests,
        errors
      },
      null,
      2
    )
  );

  if (toolBundleHits.length > 0 || outboundRequests.length > 0 || errors.length > 0) {
    process.exit(1);
  }
  await ctx.close();
} finally {
  await browser.close();
  server.close();
}
