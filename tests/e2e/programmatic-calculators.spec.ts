import { test, expect } from '@playwright/test';

test.describe('Upgraded & Programmatic Calculators', () => {
  test('Reverse Percentage Calculator defaults to Reverse % and solves tax-inclusive reversals', async ({ page }) => {
    await page.goto('/reverse-percentage-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');
    await expect(shell).toContainText('Original Value Before Percentage');
    await expect(shell).toContainText('100');

    await shell.getByRole('button', { name: 'After Tax / Increase (+%)' }).click();
    const inputs = shell.getByRole('spinbutton');
    await inputs.nth(0).fill('115');
    await inputs.nth(1).fill('15');
    await expect(shell).toContainText('100');
  });

  test('Sales Tax Calculator switches currencies, regional presets, and Reverse Tax mode', async ({ page }) => {
    await page.goto('/sales-tax-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');

    await shell.locator('select').selectOption('CA$');
    await shell.getByRole('button', { name: 'ON 13%' }).click();
    await expect(shell).toContainText('CA$113.00');

    await shell.getByRole('button', { name: 'Reverse Tax (Tax-Included)' }).click();
    await shell.getByRole('spinbutton').nth(0).fill('113');
    await expect(shell).toContainText('CA$100.00');
  });

  test('Profit Margin Calculator computes target selling price from gross margin', async ({ page }) => {
    await page.goto('/margin-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');
    await expect(shell).toContainText('40.00%');
    await expect(shell).toContainText('66.67%');

    await shell.getByRole('button', { name: 'Cost & Target Margin % → Price' }).click();
    const inputs = shell.getByRole('spinbutton');
    await inputs.nth(0).fill('70');
    await inputs.nth(1).fill('30');
    await expect(shell).toContainText('$100.00');
  });

  test('Salary to Hourly Calculator converts both annual and hourly wages', async ({ page }) => {
    await page.goto('/salary-to-hourly-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');
    await shell.getByRole('spinbutton').nth(0).fill('104000');
    await expect(shell).toContainText('$50.00');

    await shell.getByRole('button', { name: 'Hourly Wage → Annual' }).click();
    await shell.getByRole('spinbutton').nth(0).fill('50');
    await expect(shell).toContainText('$104,000');
  });

  test('Discount Calculator supports stacked extra coupons cleanly', async ({ page }) => {
    await page.goto('/discount-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');
    const inputs = shell.getByRole('spinbutton');
    await inputs.nth(0).fill('100');
    await shell.getByRole('button', { name: '20%', exact: true }).click();
    await inputs.nth(2).fill('10');
    await expect(shell).toContainText('$72.00');
    await expect(shell).toContainText('Effective Combined Discount: 28.0%');
  });

  test('US Passport Photo Resizer selects official 600x600px standard by default', async ({ page }) => {
    await page.goto('/us-passport-photo-resizer/', { waitUntil: 'networkidle' });
    const selectedPreset = page.locator('select').first().locator('option:checked');
    await expect(selectedPreset).toContainText('600×600px');
  });

  test('Tip Calculator reverses paid receipt percentage cleanly', async ({ page }) => {
    await page.goto('/tip-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');
    await shell.getByRole('button', { name: 'Reverse Tip (What % Paid?)' }).click();
    const inputs = shell.getByRole('spinbutton');
    await inputs.nth(0).fill('60');
    await inputs.nth(1).fill('72');
    await expect(shell).toContainText('20.0%');
    await expect(shell).toContainText('$12.00');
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

  test('Discount Calculator switches currency and computes Reverse Original Price', async ({ page }) => {
    await page.goto('/discount-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');
    await shell.getByLabel('Discount Currency').selectOption('€');
    await shell.getByRole('button', { name: 'Reverse Original Price' }).click();
    const inputs = shell.getByRole('spinbutton');
    await inputs.nth(0).fill('64');
    await inputs.nth(1).fill('20');
    await expect(shell).toContainText('€80.00');
  });

  test('Body Fat Calculator computes Navy %, 2023+ US Army one-site %, BMI BF%, and Target Goal', async ({ page }) => {
    await page.goto('/body-fat-percentage-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');
    await expect(shell).toContainText('U.S. Navy Method');
    await expect(shell).toContainText('2023+ U.S. Army Tape');
    await expect(shell).toContainText('BMI Estimate');
    await expect(shell).toContainText('Target Fitness Body Fat Goal');

    await shell.getByRole('button', { name: 'Female' }).click();
    await expect(shell).toContainText('Hip Circumference');
  });

  test('Tip Calculator hydrates shared URL parameters and renders embed drawer', async ({ page }) => {
    await page.goto('/tip-calculator/?bill=100&rate=20&split=4&cur=€', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');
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

  test('Army Body Fat Calculator leads with 2023+ AR 600-9 result and pass badge', async ({ page }) => {
    await page.goto('/army-body-fat-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');
    await expect(shell).toContainText('2023+ U.S. Army One-Site Body Fat (AR 600-9)');
    await expect(shell).toContainText('20.3%');
    await expect(shell).toContainText('Passes ≤24% Army limit');
    await expect(shell).toContainText('U.S. Navy Method');
  });

  test('Haircut Tip Calculator adds optional shampoo assistant cash tip cleanly', async ({ page }) => {
    await page.goto('/haircut-tip-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');
    await shell.getByRole('button', { name: '+$5' }).click();
    await expect(shell).toContainText('Assistant Cash Tip');
    await expect(shell).toContainText('$59.00');
  });

  test('Ad-free calculator comparison guide renders verifiable feature matrix', async ({ page }) => {
    await page.goto('/guides/best-ad-free-tip-and-percentage-calculators/', { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toContainText('Best Ad-Free Tip Calculator & Percentage Comparison');
    await expect(page.locator('table')).toContainText('Calculator.net');
    await expect(page.locator('table')).toContainText('Geekzilla.io');
  });
});
