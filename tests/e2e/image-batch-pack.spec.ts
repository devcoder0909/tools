import { test, expect, type Page } from '@playwright/test';
import zlib from 'node:zlib';

function makePngBuffer(width: number, height: number, rgb: [number, number, number] = [34, 139, 94], noisy = false): Buffer {
  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height);
  let seed = 1337;
  for (let y = 0; y < height; y++) {
    const rowStart = y * rowSize;
    raw[rowStart] = 0;
    for (let x = 0; x < width; x++) {
      const idx = rowStart + 1 + x * 3;
      if (noisy) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        raw[idx] = (seed >>> 16) & 0xff;
        raw[idx + 1] = ((seed >>> 8) ^ (x * 7)) & 0xff;
        raw[idx + 2] = (seed ^ (y * 13)) & 0xff;
      } else {
        raw[idx] = rgb[0];
        raw[idx + 1] = rgb[1];
        raw[idx + 2] = rgb[2];
      }
    }
  }

  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf: Buffer): number => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer): Buffer => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  };

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB color type
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

async function blockExternalFonts(page: Page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com/i, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' })
  );
}

const ROUTES = [
  '/shopify-image-resizer/',
  '/3000x3000-image-converter/',
  '/bulk-image-reducer/',
  '/2x2-to-4x6-photo-converter/',
  '/increase-image-size-kb/',
];

test.describe('Image Batch Pack (5 SEO Landing Tools)', () => {
  for (const routePath of ROUTES) {
    test(`renders cleanly with valid JSON-LD and zero mobile overflow: ${routePath}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });

      await blockExternalFonts(page);
      await page.setViewportSize({ width: 375, height: 812 });
      const res = await page.goto(routePath, { waitUntil: 'domcontentloaded' });
      expect(res?.status()).toBe(200);

      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('.pack-shell')).toBeVisible();
      await expect(page.locator(`nav[aria-label="ZixTool Image & E-Commerce Utilities"] a[href="${routePath}"]`)).toHaveAttribute('aria-current', 'page');

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(overflow).toBe(false);

      const jsonLdTypes = await page.evaluate(() => {
        const types: string[] = [];
        const collect = (node: any) => {
          if (!node) return;
          if (Array.isArray(node)) {
            node.forEach(collect);
            return;
          }
          if (Array.isArray(node['@graph'])) {
            node['@graph'].forEach(collect);
          }
          if (Array.isArray(node['@type'])) {
            node['@type'].forEach((t: string) => types.push(t));
          } else if (typeof node['@type'] === 'string') {
            types.push(node['@type']);
          }
        };
        document.querySelectorAll('script[type="application/ld+json"]').forEach((el) => {
          collect(JSON.parse(el.textContent || '{}'));
        });
        return types;
      });

      expect(jsonLdTypes).toContain('SoftwareApplication');
      expect(jsonLdTypes).toContain('FAQPage');
      expect(jsonLdTypes).toContain('BreadcrumbList');
      expect(errors).toEqual([]);
    });
  }

  test('supports URL ?preset=4x6 override', async ({ page }) => {
    await blockExternalFonts(page);
    await page.goto('/shopify-image-resizer/?preset=4x6', { waitUntil: 'networkidle' });
    const btn = page.getByRole('button', { name: '2×2 → 4×6 Sheet' });
    await expect(btn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#pack-sheet-copies')).toBeVisible();
  });

  test('Shopify preset resizes to 2048x2048 WebP and applies CSV SKU filenames', async ({ page }) => {
    await blockExternalFonts(page);
    await page.goto('/shopify-image-resizer/', { waitUntil: 'networkidle' });

    const imgA = makePngBuffer(80, 40, [20, 80, 160]);
    const imgB = makePngBuffer(40, 80, [160, 80, 20]);

    await page.locator('input[type="file"][multiple]').setInputFiles([
      { name: 'prod-a.png', mimeType: 'image/png', buffer: imgA },
      { name: 'prod-b.png', mimeType: 'image/png', buffer: imgB },
    ]);

    await page.locator('input[accept=".csv,text/csv"]').setInputFiles({
      name: 'skus.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('original_filename,new_sku\nprod-a.png,ceramic-mug-white\nprod-b.png,bamboo-spoon\n'),
    });

    await expect(page.getByText('CSV Loaded (2 SKUs)')).toBeVisible();
    await expect(page.getByLabel('Output filename for prod-a.png')).toHaveValue('ceramic-mug-white.webp');
    await expect(page.getByLabel('Output filename for prod-b.png')).toHaveValue('bamboo-spoon.webp');

    await page.getByRole('button', { name: 'Convert All' }).click();
    await expect(page.getByText('Processed 2 images locally in browser memory.')).toBeVisible();
    await expect(page.getByText('2048×2048px').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Download All as ZIP' })).toBeVisible();
  });

  test('3000x3000 converter exports exact 3000x3000px artwork', async ({ page }) => {
    await blockExternalFonts(page);
    await page.goto('/3000x3000-image-converter/', { waitUntil: 'networkidle' });

    await page.locator('input[type="file"][multiple]').setInputFiles({
      name: 'cover.png',
      mimeType: 'image/png',
      buffer: makePngBuffer(60, 40, [12, 12, 12]),
    });

    await page.getByRole('button', { name: 'Convert All' }).click();
    await expect(page.getByText('Processed 1 image locally in browser memory.')).toBeVisible();
    await expect(page.locator('.pack-shell').getByText('3000×3000px')).toBeVisible();
  });

  test('Bulk Image Reducer hits 20KB ceiling cleanly', async ({ page }) => {
    await blockExternalFonts(page);
    await page.goto('/bulk-image-reducer/', { waitUntil: 'networkidle' });

    await page.locator('input[type="file"][multiple]').setInputFiles({
      name: 'scan.png',
      mimeType: 'image/png',
      buffer: makePngBuffer(400, 300, [120, 45, 90], true),
    });

    await page.locator('button', { hasText: /^20$/ }).click();
    await page.getByRole('button', { name: 'Convert All' }).click();
    await expect(page.getByText('Processed 1 image locally in browser memory.')).toBeVisible();
    const outBadge = page.locator('strong.text-emerald-800');
    await expect(outBadge).toBeVisible();
    const sizeText = ((await outBadge.textContent()) || '').trim();
    const num = parseFloat(sizeText);
    const bytes = sizeText.endsWith('KB') ? num * 1024 : sizeText.endsWith('MB') ? num * 1024 * 1024 : num;
    expect(bytes).toBeGreaterThan(0);
    expect(bytes).toBeLessThanOrEqual(20 * 1024);
    await expect(page.getByRole('link', { name: 'Download' })).toBeVisible();
  });

  test('2x2 to 4x6 converter generates single 600x600 and 6-up 4x6 print sheet', async ({ page }) => {
    await blockExternalFonts(page);
    await page.goto('/2x2-to-4x6-photo-converter/', { waitUntil: 'networkidle' });

    await page.locator('input[type="file"][multiple]').setInputFiles({
      name: 'portrait.png',
      mimeType: 'image/png',
      buffer: makePngBuffer(120, 160, [210, 220, 230]),
    });

    await page.locator('#pack-sheet-copies').selectOption('6');
    await page.getByRole('button', { name: 'Convert All' }).click();

    await expect(page.locator('.pack-shell').getByText('600×600px')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Download 4×6 Sheet (6×)' })).toBeVisible();
  });

  test('Increase Image Size in KB expands tiny image to >= 50KB', async ({ page }) => {
    await blockExternalFonts(page);
    await page.goto('/increase-image-size-kb/', { waitUntil: 'networkidle' });

    await page.locator('input[type="file"][multiple]').setInputFiles({
      name: 'tiny-id.png',
      mimeType: 'image/png',
      buffer: makePngBuffer(40, 40, [240, 240, 240]),
    });

    await page.locator('button', { hasText: /^50$/ }).click();
    await page.getByRole('button', { name: 'Convert All' }).click();

    await expect(page.getByText('Processed 1 image locally in browser memory.')).toBeVisible();
    const outBadge = page.locator('strong.text-emerald-800');
    await expect(outBadge).toBeVisible();
    const text = (await outBadge.textContent()) || '';
    expect(parseFloat(text)).toBeGreaterThanOrEqual(50);
  });
});
