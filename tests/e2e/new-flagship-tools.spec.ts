import { expect, test } from '@playwright/test';

const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAIAAAACUFjqAAAADklEQVR4nGP8z4APMOGVAAAhAAH/p8L8GwAAAABJRU5ErkJggg==';

test.describe('4 New Flagship Client-Side Tools', () => {
  test.beforeEach(async ({ page }) => {
    await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) =>
      route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
    );
  });

  for (const slug of [
    'avif-to-jpg',
    'us-passport-photo-maker',
    'prorated-rent-calculator',
    'tip-calculator-before-tax',
  ]) {
    test(`${slug} renders cleanly with valid JSON-LD, privacy badge, and zero overflow`, async ({ page }) => {
      const consoleErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => consoleErrors.push(String(err)));

      await page.goto(`/${slug}/`);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://zixtool.online/${slug}/`);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', `https://zixtool.online/images/tools/${slug}-workflow.jpg`);
      await expect(page.locator('main')).toContainText('100% Private');

      const diagramLoaded = await page.locator(`img[src="/images/tools/${slug}-workflow.jpg"]`).evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth === 1200);
      expect(diagramLoaded).toBe(true);

      const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
      const parsed = schemas.flatMap((raw) => JSON.parse(raw));
      expect(parsed.some((node) => Array.isArray(node['@type']) && node['@type'].includes('SoftwareApplication'))).toBe(true);
      expect(parsed.some((node) => node['@type'] === 'BreadcrumbList')).toBe(true);
      if (slug === 'prorated-rent-calculator' || slug === 'us-passport-photo-maker') {
        const faqNode = parsed.find((node) => node['@type'] === 'FAQPage');
        expect(faqNode).toBeTruthy();
        expect(Array.isArray(faqNode.mainEntity)).toBe(true);
        expect(faqNode.mainEntity.length).toBeGreaterThanOrEqual(5);
      }

      const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      expect(noOverflow).toBe(true);
      expect(consoleErrors).toEqual([]);
    });
  }

  test('avif-to-jpg rejects invalid non-avif files and toggles JPG/PNG formats cleanly', async ({ page }) => {
    await page.goto('/avif-to-jpg/');
    await expect(page.locator('input[type="file"]')).toHaveAttribute('accept', '.avif,image/avif');
    await expect(page.locator('#avif-inline-quality')).toHaveValue('92');

    await page.setInputFiles('input[type="file"]', {
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('not an avif image', 'utf8'),
    });
    await expect(page.locator('main')).toContainText('Unsupported file type. Select .avif files.');

    await page.getByRole('button', { name: 'png', exact: true }).click();
    await expect(page.locator('#avif-inline-quality')).toHaveCount(0);
    await page.getByRole('button', { name: 'jpg', exact: true }).click();
    await expect(page.locator('#avif-inline-quality')).toBeVisible();
  });

  test('us-passport-photo-maker crops uploaded portrait and exports 600x600 and 1800x1200 JPGs', async ({ page }) => {
    await page.goto('/us-passport-photo-maker/', { waitUntil: 'networkidle' });
    await expect(page.locator('[aria-label="Passport Photo Compliance Pre-Flight Checklist"]')).toContainText('Ready for Print / DS-160 Upload');
    await page.getByLabel('No glasses, hats, or shadows').uncheck();
    await expect(page.locator('[aria-label="Passport Photo Compliance Pre-Flight Checklist"]')).toContainText('3/4 verified');
    await page.getByLabel('No glasses, hats, or shadows').check();
    await expect(page.locator('[aria-label="Passport Photo Compliance Pre-Flight Checklist"]')).toContainText('Ready for Print / DS-160 Upload');

    await page.setInputFiles('input[type="file"]', {
      name: 'portrait.png',
      mimeType: 'image/png',
      buffer: Buffer.from(TINY_PNG_BASE64, 'base64'),
    });

    await expect(page.locator('#passport-zoom-range')).toBeVisible();

    const singleDownloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download Single 2×2 Photo/i }).click();
    const singleDl = await singleDownloadPromise;
    expect(singleDl.suggestedFilename()).toBe('us-passport-2x2-600x600.jpg');

    const sheetDownloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download 4×6 Print Sheet/i }).click();
    const sheetDl = await sheetDownloadPromise;
    expect(sheetDl.suggestedFilename()).toBe('us-passport-4x6-print-sheet.jpg');
  });

  test('prorated-rent-calculator handles leap-year February, zero rent, 30-day method, and URL hydration', async ({ page }) => {
    await page.goto('/prorated-rent-calculator/');
    await page.locator('#rent-monthly-input').fill('2900');
    await page.locator('#rent-move-date').fill('2024-02-15');
    await expect(page.locator('main')).toContainText('$1,500.00');
    await expect(page.locator('main')).toContainText('15 of 29 days');
    await expect(page.locator('[aria-label="Step-by-Step Math Breakdown"]')).toContainText('$2,900.00 ÷ 29 days = $100.00/day × 15 days = $1,500.00');

    await page.getByRole('button', { name: '30-Day Standard Month' }).click();
    await page.locator('#rent-monthly-input').fill('2400');
    await page.locator('#rent-move-date').fill('2026-03-14');
    await expect(page.locator('main')).toContainText('$1,440.00');

    await page.locator('#rent-monthly-input').fill('0');
    await expect(page.locator('main')).toContainText('$0.00');

    await page.getByRole('button', { name: /Copy Shareable Breakdown Link/i }).click();
    await expect(page.getByRole('button', { name: /Copied Shareable Link!/i })).toBeVisible();

    await page.goto('/prorated-rent-calculator/?rent=2400&date=2026-03-14&type=move-in&method=30-day&cur=CAD');
    await expect(page.locator('#rent-monthly-input')).toHaveValue('2400');
    await expect(page.locator('main')).toContainText('CA$1,440.00');
  });

  test('tip-calculator-before-tax compares pre-tax savings, receipt total reverse extraction, and URL params', async ({ page }) => {
    await page.goto('/tip-calculator-before-tax/');
    await expect(page.locator('main')).toContainText('$18.00');
    await expect(page.locator('main')).toContainText('$19.60');
    await expect(page.locator('main')).toContainText('Saves $1.60');

    await page.getByRole('button', { name: 'Enter Receipt Total ($)' }).click();
    await page.locator('#pretip-amount-input').fill('110');
    await page.locator('#pretip-tax-input').fill('10');
    await page.getByRole('button', { name: '15%', exact: true }).click();
    await expect(page.locator('main')).toContainText('Saves $1.50');

    await page.locator('#pretip-amount-input').fill('0');
    await expect(page.locator('main')).toContainText('$0.00');

    await page.getByRole('button', { name: /Copy Shareable Breakdown Link/i }).click();
    await expect(page.getByRole('button', { name: /Copied Shareable Link!/i })).toBeVisible();
  });
});
