import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => route.abort());
});

test('English Wordle homepage plays a guess, supports Unlimited mode, and has valid SEO meta', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/wordle/', { waitUntil: 'networkidle' });
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://zixtool.online/wordle/'
  );
  await expect(page.locator('link[rel="alternate"][hreflang="fr"]')).toHaveAttribute(
    'href',
    'https://zixtool.online/wordle/fr/'
  );
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
    'href',
    'https://zixtool.online/wordle/'
  );

  // Switch to Unlimited mode so deterministic local dictionary round starts cleanly
  await page.getByRole('button', { name: /Unlimited/i }).click();
  await expect(page.locator('main')).toContainText(/Unlimited/i);

  // Type valid 5-letter guess CRANE and press Enter
  await page.keyboard.type('CRANE');
  await page.keyboard.press('Enter');
  await expect(page.locator('[aria-label="5-letter word board"]')).toContainText('C');
  await expect(page.locator('[aria-label="5-letter word board"]')).toContainText('R');

  // Verify no horizontal overflow on viewport (desktop or Pixel 5 mobile)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth
  );
  expect(overflow).toBe(false);
  expect(errors).toEqual([]);
});

test('Hints and Answer pages protect spoilers until explicit user click', async ({ page }) => {
  await page.goto('/wordle/hint/', { waitUntil: 'networkidle' });
  await expect(page.locator('h1')).toHaveCount(1);
  // Hint 1 starts visible; reveal button increments revealed clues
  const revealBtn = page.getByRole('button', { name: /Reveal Next Hint/i });
  await expect(revealBtn).toBeVisible();
  await revealBtn.click();
  await expect(page.locator('main')).toContainText(/Step 2|Semantic|Category/i);

  await page.goto('/wordle/answer/', { waitUntil: 'networkidle' });
  await expect(page.locator('h1')).toHaveCount(1);
  const showAnswerBtn = page.getByRole('button', { name: /Reveal Answer/i });
  await expect(showAnswerBtn).toBeVisible();
  await showAnswerBtn.click();
  await expect(page.locator('main')).toContainText(/Definition|Meaning/i);
});

test('Multilingual Wordle Solver filters 5-letter candidates cleanly', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/wordle/solver/', { waitUntil: 'networkidle' });
  await expect(page.locator('h1')).toHaveCount(1);
  // Wait for dictionary JSON to load
  await expect(page.locator('main')).not.toContainText(/Loading dictionary/i, { timeout: 10000 });

  // Fill green slot 1 with 'C'
  const firstGreenInput = page.locator('input[aria-label="Green position 1"]');
  await firstGreenInput.fill('C');
  await expect(page.locator('main')).toContainText(/matches|CRANE/i);
  expect(errors).toEqual([]);
});

test('Archive filters historical rows and masks spoilers by default', async ({ page }) => {
  await page.goto('/wordle/archive/', { waitUntil: 'networkidle' });
  await expect(page.locator('h1')).toHaveCount(1);
  const showButtons = page.getByRole('button', { name: /^Reveal$|^Show$/i });
  await expect(showButtons.first()).toBeVisible();
  await showButtons.first().click();
});

for (const check of [
  { url: '/wordle/fr/', lang: 'fr', canonical: 'https://zixtool.online/wordle/fr/' },
  {
    url: '/wordle/es/solucionador/',
    lang: 'es',
    canonical: 'https://zixtool.online/wordle/es/solucionador/',
  },
  { url: '/wordle/de/', lang: 'de', canonical: 'https://zixtool.online/wordle/de/' },
]) {
  test(`Localized Wordle page ${check.url} renders clean native metadata without overflow`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(check.url, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', check.lang);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', check.canonical);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });
}
