import { test, expect } from '@playwright/test';

test.describe('SaaS Workspace & Command Palette', () => {
  test('Command Palette opens with Ctrl+K, searches /search-index.json, and closes with Escape', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/', { waitUntil: 'networkidle' });
    await page.keyboard.press('Control+k');

    const dialog = page.getByRole('dialog', { name: 'Quick command and tool search' });
    await expect(dialog).toBeVisible();

    const input = page.getByLabel('Filter tools and calculators');
    await input.fill('army body fat');
    await expect(dialog.getByRole('option', { name: /Army Body Fat Calculator/i })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(hasOverflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test('Calculator Workspace saves and restores snapshots without breaking inputs', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/tip-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');

    await shell.getByPlaceholder('65.00').fill('100');
    await shell.getByRole('button', { name: '20%', exact: true }).click();
    await expect(shell.getByText('$120.00')).toBeVisible();

    await shell.getByRole('button', { name: 'Save Snapshot' }).click();
    await expect(shell.getByRole('button', { name: /History/i })).toBeVisible();

    await shell.getByPlaceholder('65.00').fill('40');
    await expect(shell.getByText('$48.00')).toBeVisible();

    await shell.getByRole('button', { name: /History/i }).click();
    await shell.getByRole('button', { name: /Restore/i }).first().click();
    await expect(shell.getByText('$120.00')).toBeVisible();

    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(hasOverflow).toBe(false);
    expect(errors).toEqual([]);
  });
});
