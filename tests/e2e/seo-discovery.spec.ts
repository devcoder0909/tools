import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, route => route.abort());
});

for (const slug of [
  'heic-to-jpg',
  'image-compressor',
  'compress-image-to-50kb',
  'merge-pdf',
  'compress-pdf',
  'loan-calculator',
  'bmi-calculator',
  'qr-code-generator',
  'json-formatter',
  'word-counter',
]) {
  test(`${slug} is indexable and renders a working tool interface`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`/${slug}/`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://zixtool.online/${slug}/`);
    await expect(page.locator('meta[name="robots"]')).not.toHaveAttribute('content', /noindex/);
    await expect(page.locator('main input:visible, main textarea:visible, main button:visible, main label:visible').first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('internal diagnostics remains noindex and explains supported discovery', async ({ page }) => {
  await page.goto('/internal/indexing-tester/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('main')).toContainText("not eligible for Google's Indexing API");
  await expect(page.getByRole('link', { name: 'View the published XML sitemap' })).toHaveAttribute('href', '/sitemap-index.xml');
});
