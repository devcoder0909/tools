import { test, expect } from '@playwright/test';

test.describe('M0 Foundations Smoke Tests', () => {
  test('homepage renders hero, categories and has clean DOM', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/ZixTool/);
    const h1 = page.locator('h1');
    await expect(h1).toBeVisible();
    await expect(h1).toContainText('Free Online File Converters');

    const navLabels = await page.locator('nav[aria-label="Main Navigation"] a').allInnerTexts();
    expect(navLabels.map((s) => s.trim())).toEqual(['Wordle', 'Image Tools', 'PDF Tools', 'Calculators']);
    await expect(page.locator('#mobile-menu')).not.toContainText('Guides');
    await expect(page.locator('#mobile-menu')).not.toContainText('About');
    await expect(page.locator('#mobile-menu')).not.toContainText('70+');

    const tabs = page.locator('[role="tablist"] [role="tab"]');
    await expect(tabs).toHaveCount(4);
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'false');

    const stdLinkBox = await page.locator('footer a[href="https://www.rfc-editor.org/rfc/rfc7932"]').boundingBox();
    expect(stdLinkBox?.height ?? 0).toBeGreaterThanOrEqual(24);
  });

  test('heic-to-jpg tool page renders tool shell and how-to steps', async ({ page }) => {
    await page.goto('/heic-to-jpg/');
    await expect(page).toHaveTitle(/HEIC to JPG Converter/);
    const h1 = page.locator('h1');
    await expect(h1).toHaveCount(1);
    await expect(h1).toContainText('HEIC to JPG');

    // ToolShell dropzone should be visible above the fold
    const dropzone = page.locator('.tool-shell');
    await expect(dropzone).toBeVisible();

    // Verification explainer should be present
    await expect(page.getByRole('heading', { name: /100% In-Browser Privacy/i })).toBeVisible();
  });

  test('formats guide page lists format characteristics', async ({ page }) => {
    await page.goto('/formats/jpg/');
    await expect(page).toHaveTitle(/JPG File/);
    await expect(page.locator('h1')).toContainText('Format Guide');
  });

  test('404 page returns clean fallback directory', async ({ page }) => {
    await page.goto('/404/');
    await expect(page.locator('h1')).toContainText('Page Not Found');
  });

  test('interactive search filters tools, shows live count, and clears cleanly', async ({ page }) => {
    await page.goto('/tools/');
    await expect(page.locator('main')).not.toContainText('Audio, Video & Screen Recorders');
    await expect(page.locator('main a[href^="/guides/"]')).toHaveCount(0);
    await expect(page.locator('main a[href="/about/"]')).toHaveCount(0);
    const searchInput = page.locator('#tool-search-input');
    const kbdBadge = page.locator('#tool-search-kbd');
    await expect(searchInput).toBeVisible();
    await expect(page.locator('.tool-card')).toHaveCount(33);
    await expect(page.locator('h1 + p')).toContainText('33 fast, client-side tools');

    // Type query: clear button visible and shortcut badge hidden on both desktop & mobile
    await searchInput.fill('pdf');
    const feedback = page.locator('#tool-search-feedback');
    await expect(feedback).toBeVisible();
    await expect(kbdBadge).toBeHidden();
    const matches = await page.locator('.tool-card:visible, .guide-search-card:visible').count();
    expect(matches).toBeGreaterThan(1);
    await expect(feedback).toHaveText(`Found ${matches} matching results`);

    // Clear search: kbd badge remains hidden on mobile (< 640px)
    const clearBtn = page.locator('#tool-search-clear');
    await expect(clearBtn).toBeVisible();
    await clearBtn.click();
    await expect(searchInput).toHaveValue('');
    await expect(clearBtn).toBeHidden();
    const vw = page.viewportSize()?.width ?? 1280;
    if (vw < 640) {
      await expect(kbdBadge).toBeHidden();
    } else {
      await expect(kbdBadge).toBeVisible();
    }

    // Search nonexistent term for empty state
    await searchInput.fill('xyznonexistentquery');
    const emptyState = page.locator('#empty-search-state');
    await expect(emptyState).toBeVisible();
    await expect(page.locator('#empty-query-text')).toContainText('xyznonexistentquery');

    // Reset button
    const resetBtn = page.locator('#reset-search-btn');
    await expect(resetBtn).toBeVisible();
    await resetBtn.click();
    await expect(searchInput).toHaveValue('');
    await expect(emptyState).toBeHidden();
  });

  test('word-counter counts words and characters accurately in real time', async ({ page }) => {
    await page.goto('/word-counter/');
    await expect(page).toHaveTitle(/Word Counter/);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('main')).toContainText('Updated December 2026');
    const limitsCard = page.locator('[aria-label="Social Media and SMS Character Limits"]');
    await expect(limitsCard).toContainText('X / Twitter');
    await expect(limitsCard).toContainText('SMS Segments: 1');
    const textarea = page.locator('textarea').first();
    await expect(textarea).toBeVisible();
    await textarea.fill('ZixTool flagship utilities run fast');
    await expect(page.locator('main')).toContainText('5');
    await expect(limitsCard).toContainText('245 left');
  });

  test('compress-image-to-100kb portal presets adjust target KB limit without overflow', async ({ page }) => {
    await page.goto('/compress-image-to-100kb/');
    await expect(page.locator('main')).toContainText('Updated December 2026');
    const presetSelect = page.locator('#portal-preset-select');
    await expect(presetSelect).toBeVisible();
    await presetSelect.selectOption('uscis-ds160');
    await expect(page.locator('main')).toContainText(/240 KB per photo/);
    const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(noOverflow).toBe(true);
  });

  test('bmi-calculator renders metric and imperial controls cleanly', async ({ page }) => {
    await page.goto('/bmi-calculator/');
    await expect(page).toHaveTitle(/BMI Calculator/);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('astro-island')).toBeVisible();
    await expect(page.locator('main')).toContainText(/Body Mass Index|BMI/i);
  });
});
