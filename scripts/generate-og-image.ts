import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const outDir = path.resolve('public/images');
fs.mkdirSync(outDir, { recursive: true });

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    width: 1200px;
    height: 630px;
    background: #ffffff;
    color: #17202a;
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  }
  .frame {
    width: 1200px;
    height: 630px;
    padding: 64px 72px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border: 12px solid #f6f8fa;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 16px;
    font-size: 30px;
    font-weight: 700;
  }
  .mark {
    width: 34px;
    height: 34px;
    border: 5px solid #1f4fd8;
    position: relative;
  }
  .mark::after {
    content: "";
    position: absolute;
    left: 5px;
    right: 5px;
    top: 50%;
    height: 5px;
    margin-top: -2.5px;
    background: #0f7b5f;
  }
  h1 {
    font-size: 56px;
    line-height: 1.12;
    letter-spacing: -0.02em;
    margin: 0 0 20px;
    max-width: 960px;
  }
  p {
    font-size: 26px;
    line-height: 1.4;
    color: #4b5563;
    margin: 0;
    max-width: 900px;
  }
  .strip {
    display: flex;
    gap: 24px;
    border-top: 2px solid #d8dee6;
    padding-top: 28px;
    font-size: 20px;
    font-weight: 600;
    color: #17202a;
  }
  .dot {
    color: #0f7b5f;
  }
  .domain {
    margin-left: auto;
    color: #1f4fd8;
  }
</style>
</head>
<body>
  <div class="frame">
    <div class="brand"><span class="mark"></span><span>ZixTool</span></div>
    <div>
      <h1>Private browser tools for contacts and email attachments</h1>
      <p>CSV, Excel, vCard, winmail.dat, EML, and DAT files processed locally in your browser. Zero uploads, zero sign-up.</p>
    </div>
    <div class="strip">
      <span><span class="dot">&#9632;</span> CSV &amp; Excel &harr; VCF</span>
      <span><span class="dot">&#9632;</span> winmail.dat &amp; EML</span>
      <span><span class="dot">&#9632;</span> DAT signature check</span>
      <span class="domain">zixtool.online</span>
    </div>
  </div>
</body>
</html>`;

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

try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(outDir, 'og-zixtool.png'), fullPage: false });
  console.log('Generated public/images/og-zixtool.png (1200x630)');
} finally {
  await browser.close();
}
