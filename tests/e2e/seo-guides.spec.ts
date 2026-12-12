import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, route => route.abort());
});

test.use({ javaScriptEnabled: false });

for (const slug of [
  'heic-vs-jpg-apple-format-guide',
  'image-compression-lossy-vs-lossless',
  'image-upload-requirements',
  'pdf-file-size-limits',
  'restaurant-tipping-and-bill-splitting',
]) {
  test(`${slug} is complete and crawlable without JavaScript`, async ({ page }) => {
    await page.goto(`/guides/${slug}/`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]')).not.toHaveAttribute('content', /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://zixtool.online/guides/${slug}/`);
    const title = await page.locator('h1').innerText();
    const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(schemas.flatMap(text => JSON.parse(text)).some(item => item['@type'] === 'Article' && item.headline === title)).toBe(true);
    const anchors = page.getByRole('navigation', { name: 'Guide contents' }).locator('a');
    for (const anchor of await anchors.all()) {
      const href = await anchor.getAttribute('href');
      expect(href).toMatch(/^#[a-z-]+$/);
      await expect(page.locator(href!)).toHaveCount(1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test('flagship tool pages link to relevant guides in initial HTML', async ({ page }) => {
  await page.goto('/compress-image-to-50kb/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('a[href="/guides/image-upload-requirements/"]').first()).toBeVisible();
  await page.goto('/tip-calculator/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('a[href="/guides/restaurant-tipping-and-bill-splitting/"]').first()).toBeVisible();
  await page.goto('/guides/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('a[href="/guides/pdf-file-size-limits/"]')).toBeVisible();
  await expect(page.locator('a[href="/guides/restaurant-tipping-and-bill-splitting/"]')).toBeVisible();
});
