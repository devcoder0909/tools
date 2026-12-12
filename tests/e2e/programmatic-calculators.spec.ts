import { test, expect } from '@playwright/test';

test.describe('Flagship Calculators & Embeds', () => {
  test('Discount Calculator supports stacked extra coupons and Reverse Original Price', async ({ page }) => {
    await page.goto('/discount-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');
    const inputs = shell.getByRole('spinbutton');
    await inputs.nth(0).fill('100');
    await shell.getByRole('button', { name: '20%', exact: true }).click();
    await inputs.nth(2).fill('10');
    await expect(shell).toContainText('$72.00');
    await expect(shell).toContainText('Effective Combined Discount: 28.0%');

    await shell.getByLabel('Discount Currency').selectOption('€');
    await shell.getByRole('button', { name: 'Reverse Original Price' }).click();
    await inputs.nth(0).fill('64');
    await inputs.nth(1).fill('20');
    await expect(shell).toContainText('€80.00');
  });

  test('Tip Calculator reverses paid receipt percentage and hydrates shared URL parameters', async ({ page }) => {
    await page.goto('/tip-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');
    await shell.getByRole('button', { name: 'Reverse Tip (What % Paid?)' }).click();
    const inputs = shell.getByRole('spinbutton');
    await inputs.nth(0).fill('60');
    await inputs.nth(1).fill('72');
    await expect(shell).toContainText('20.0%');
    await expect(shell).toContainText('$12.00');

    await page.goto('/tip-calculator/?bill=100&rate=20&split=4&cur=€', { waitUntil: 'networkidle' });
    await expect(shell).toContainText('€30.00');
    await expect(shell).toContainText('€120.00');
    await expect(shell.getByRole('button', { name: 'Copy Share Link' })).toBeVisible();

    const embedToggle = page.locator('summary', { hasText: 'Embed this Tip Calculator free on your website' });
    await embedToggle.click();
    await expect(page.getByLabel('Embed HTML for Tip Calculator')).toHaveValue(/https:\/\/zixtool\.online\/embed\/tip-calculator\//);
  });

  test('Embed Tip Calculator route is noindex, functional, and credits canonical page', async ({ page }) => {
    await page.goto('/embed/tip-calculator/', { waitUntil: 'networkidle' });
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://zixtool.online/tip-calculator/');
    await expect(page.getByRole('link', { name: 'Tip Calculator on ZixTool' })).toHaveAttribute('href', 'https://zixtool.online/tip-calculator/');
    await expect(page.locator('.calculator-shell')).toContainText('$38.35');
  });

  test('Percentage Calculator displays instant multiples for base value', async ({ page }) => {
    await page.goto('/percentage-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');
    await shell.getByRole('spinbutton').nth(1).fill('200');
    await expect(shell).toContainText('10% of 200');
    await expect(shell).toContainText('20');
    await expect(shell).toContainText('50% of 200');
    await expect(shell).toContainText('100');
  });

  test('Age Calculator compares two birthdays in Age Difference mode', async ({ page }) => {
    await page.goto('/age-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');
    await shell.getByRole('button', { name: 'Age Difference Between Two People' }).click();
    const inputs = shell.locator('input[type="date"]');
    await inputs.nth(0).fill('1995-05-15');
    await inputs.nth(1).fill('1998-05-15');
    await expect(shell).toContainText('Person 1 is older');
    await expect(shell).toContainText('3 years, 0 months, 0 days');
  });
});
