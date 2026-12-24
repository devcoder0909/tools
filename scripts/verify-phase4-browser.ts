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
  '.dat': 'application/octet-stream',
  '.eml': 'message/rfc822',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

// Exact strict CSP matching public/_headers.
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
  // 1. Mobile 390x844 checks across all 3 new tools
  const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobPage = await mobCtx.newPage();
  mobPage.on('pageerror', (e) => errors.push(`mob pageerror: ${e.message}`));
  mobPage.on('console', (m) => {
    if (m.type() === 'error') errors.push(`mob console.error: ${m.text()}`);
  });

  const mobBottoms: Record<string, number> = {};
  for (const slug of ['/winmail-dat-opener/', '/eml-viewer/', '/dat-file-opener/']) {
    await mobPage.goto(`${baseUrl}${slug}`, { waitUntil: 'networkidle' });
    const box = await mobPage.locator('[data-dropzone]').boundingBox();
    if (!box || box.y + box.height > 844) {
      throw new Error(`Mobile 390px dropzone overflows fold on ${slug}: ${JSON.stringify(box)}`);
    }
    const overflowX = await mobPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (overflowX) throw new Error(`Mobile 390px horizontal overflow on ${slug}`);
    mobBottoms[slug] = Math.round(box.y + box.height);
    if (slug === '/winmail-dat-opener/') {
      await mobPage.screenshot({ path: path.join(SHOTS_DIR, 'winmail-dat-390.png'), fullPage: false });
    }
  }
  await mobCtx.close();

  // 2. Desktop 1440x900 full interaction + zero-network + sandbox checks
  const deskCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await deskCtx.newPage();
  page.on('pageerror', (e) => errors.push(`desk pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`desk console.error: ${m.text()}`);
  });
  page.on('dialog', (d) => {
    errors.push(`unexpected dialog fired: ${d.message()}`);
    void d.dismiss();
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

  // 2a. Home page screenshot (all 7 tools live)
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(SHOTS_DIR, 'home-phase4-1440.png'), fullPage: true });

  // 2b. Winmail.dat opener
  await page.goto(`${baseUrl}/winmail-dat-opener/`, { waitUntil: 'networkidle' });
  const reqBeforeWinmail = await page.evaluate(() => performance.getEntriesByType('resource').length);
  await page.click('[data-sample-btn]');
  await page.waitForSelector('.verdict-ok', { timeout: 5000 });
  const xssAfterTnef = await page.evaluate(() => Boolean((window as { __zixtoolXss?: boolean }).__zixtoolXss));
  if (xssAfterTnef) throw new Error('XSS executed on winmail.dat preview!');
  const sandboxAttr = await page.locator('iframe.sandbox-frame').getAttribute('sandbox');
  const srcdocAttr = (await page.locator('iframe.sandbox-frame').getAttribute('srcdoc')) ?? '';
  if (sandboxAttr !== '') throw new Error(`Expected empty sandbox attribute, got: ${String(sandboxAttr)}`);
  if (/<script\b/i.test(srcdocAttr) || /tracker\.invalid/i.test(srcdocAttr)) {
    throw new Error('Sanitised srcdoc still contains script or remote tracker URL!');
  }
  await page.screenshot({ path: path.join(SHOTS_DIR, 'winmail-dat-body-1440.png'), fullPage: false });

  await page.click('button[role="tab"]:has-text("Attachments")');
  const attText = (await page.textContent('.tab-panel')) ?? '';
  if (!attText.includes('quarterly-summary.txt') || !attText.includes('Path prefix removed')) {
    throw new Error(`Expected sanitised attachment warning, got: ${attText}`);
  }
  const [zipDl] = await Promise.all([
    page.waitForEvent('download'),
    page.click('button:has-text("Save all as ZIP")')
  ]);
  const zipSize = fs.statSync(await zipDl.path()).size;
  if (zipSize < 200) throw new Error(`ZIP unexpectedly small: ${zipSize}`);

  await page.click('button[role="tab"]:has-text("Contacts / Invites")');
  const embText = (await page.textContent('.tab-panel')) ?? '';
  if (!embText.includes('Alice Example') || !embText.includes('Project Review')) {
    throw new Error(`Embedded vCard/iCal missing: ${embText}`);
  }
  const reqAfterWinmail = await page.evaluate(() => performance.getEntriesByType('resource').length);

  // Invalid TNEF rejection test
  await page.click('button:has-text("Open another file")');
  await page.setInputFiles('[data-file-input]', path.resolve('public/samples/sample-unknown.dat'));
  await page.waitForSelector('[data-error-box]:not([hidden])', { timeout: 5000 });
  const badTnefErr = (await page.textContent('[data-error-box]')) ?? '';
  if (!badTnefErr.includes('not an Outlook winmail.dat')) {
    throw new Error(`Expected invalid TNEF message, got: ${badTnefErr}`);
  }

  // 2c. EML viewer + inline cid: + nested winmail.dat inspection
  await page.goto(`${baseUrl}/eml-viewer/`, { waitUntil: 'networkidle' });
  await page.click('[data-sample-btn]');
  await page.waitForSelector('.verdict-ok', { timeout: 5000 });
  const emlHeaderText = (await page.textContent('.kv-list')) ?? '';
  if (!emlHeaderText.includes('रिपोर्ट')) {
    throw new Error(`RFC 2047 subject failed to decode: ${emlHeaderText}`);
  }
  const emlSrcdoc = (await page.locator('iframe.sandbox-frame').getAttribute('srcdoc')) ?? '';
  if (!emlSrcdoc.includes('data:image/png;base64,')) {
    throw new Error('Inline cid: PNG was not embedded as safe data URI');
  }
  if (/tracker\.invalid/i.test(emlSrcdoc) || /<script\b/i.test(emlSrcdoc)) {
    throw new Error('EML srcdoc still contains script or remote URL');
  }
  await page.screenshot({ path: path.join(SHOTS_DIR, 'eml-viewer-1440.png'), fullPage: false });

  await page.click('button[role="tab"]:has-text("Attachments")');
  const emlAttText = (await page.textContent('.tab-panel')) ?? '';
  if (!emlAttText.includes('रिपोर्ट-notes.txt') || !emlAttText.includes('winmail.dat')) {
    throw new Error(`EML attachments missing expected items: ${emlAttText}`);
  }
  // Inspect nested winmail.dat inline
  await page.click('td button:has-text("Open")');
  await page.waitForSelector('button:has-text("Back to email")', { timeout: 5000 });
  const nestedBadge = (await page.textContent('.verdict-badge')) ?? '';
  if (!nestedBadge.includes('Outlook attachment')) {
    throw new Error(`Nested TNEF inspect failed: ${nestedBadge}`);
  }

  // 2d. DAT file opener — unknown binary honest preview + hex dump
  await page.goto(`${baseUrl}/dat-file-opener/`, { waitUntil: 'networkidle' });
  await page.setInputFiles('[data-file-input]', path.resolve('public/samples/sample-unknown.dat'));
  await page.waitForSelector('.verdict-warn', { timeout: 5000 });
  const datText = (await page.textContent('[data-workspace]')) ?? '';
  if (!datText.includes('depend on the program that created it') || !datText.includes('5A 58 44 41 54')) {
    throw new Error(`Honest DAT unknown binary preview failed: ${datText}`);
  }
  await page.screenshot({ path: path.join(SHOTS_DIR, 'dat-unknown-1440.png'), fullPage: false });

  console.log(
    JSON.stringify(
      {
        ok: true,
        mobBottoms,
        reqBeforeWinmail,
        reqAfterWinmail,
        zipSize,
        outboundRequests,
        errors
      },
      null,
      2
    )
  );

  if (reqBeforeWinmail !== reqAfterWinmail) {
    throw new Error(`Extra network requests fired during file processing: ${reqBeforeWinmail} -> ${reqAfterWinmail}`);
  }
  if (outboundRequests.length > 0) {
    throw new Error(`Outbound/non-GET requests detected: ${outboundRequests.join(', ')}`);
  }
  if (errors.length > 0) {
    throw new Error(`Console/page/dialog errors detected: ${errors.join(' | ')}`);
  }

  await deskCtx.close();
} finally {
  await browser.close();
  server.close();
}
