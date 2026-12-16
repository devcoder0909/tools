import { test, expect } from '@playwright/test';

test.describe('Tip Calculator E2E Tests', () => {
  test('allocates leftover cents without changing the restaurant total', async ({ page }) => {
    await page.goto('/tip-calculator/');
    const shell = page.locator('.calculator-shell');
    await shell.getByPlaceholder('65.00').fill('25');
    await shell.getByRole('button', { name: '20%', exact: true }).click();
    await shell.getByRole('spinbutton').nth(2).fill('7');
    await expect(shell.getByText('3 guests pay $4.28 and 4 guests pay $4.29.')).toBeVisible();
    await shell.getByRole('button', { name: 'Round Up Per Person ($)' }).click();
    await expect(shell.getByText('$35.00', { exact: true })).toBeVisible();
  });

  test('tip calculator computes accurate gratuities, split amounts, and renders guide', async ({ page }) => {
    await page.goto('/tip-calculator/', { waitUntil: 'domcontentloaded' });

    // 1. Heading and metadata
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toContainText('Tip Calculator');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://zixtool.online/tip-calculator/');

    // 2. Guide link present in content
    const guideLink = page.locator('a[href="/guides/restaurant-tipping-and-bill-splitting/"]').first();
    await expect(guideLink).toBeVisible();

    // 3. Images rendered with alt
    const etiquetteImg = page.locator('img[src="/images/tools/tipping-etiquette-chart.svg"]');
    await expect(etiquetteImg).toBeVisible();
    await expect(etiquetteImg).toHaveAttribute('alt', /Tipping Standards and Bill Splitting/i);

    const workflowImg = page.locator('img[src="/images/tools/tip-calculator-workflow.svg"]').first();
    await expect(workflowImg).toBeVisible();

    // 4. Interactive calculations in CalculatorShell
    const billInput = page.locator('input[placeholder="65.00"]');
    await billInput.fill('100');

    // Click 20% preset
    await page.getByRole('button', { name: '20%' }).click();

    // Split for 2 guests
    const splitInput = page.locator('input[type="number"]').nth(2);
    await splitInput.fill('2');

    // Verify per person share is $60.00 inside calculator shell
    const shell = page.locator('.calculator-shell');
    await expect(shell.getByText('$60.00')).toBeVisible();
    await expect(shell.getByText('$20.00')).toBeVisible(); // Total tip
    await expect(shell.getByText('$120.00')).toBeVisible(); // Grand total

    // 5. Stepper increment to 4 guests
    await page.getByRole('button', { name: '+' }).click();
    await page.getByRole('button', { name: '+' }).click();
    await expect(shell.getByText('$30.00')).toBeVisible(); // $120 / 4 = $30.00
  });

  test('supports service presets, tax dollar/percent pre-tax savings, reverse bill recovery, server tip-out pool, and FAQPage JSON-LD', async ({ page }) => {
    await page.goto('/tip-calculator/', { waitUntil: 'networkidle' });
    const shell = page.locator('.calculator-shell');

    // JSON-LD emits FAQPage and SoftwareApplication cleanly
    const jsonLdTypes = await page.evaluate(() => {
      const types: string[] = [];
      const walk = (n: any) => {
        if (!n) return;
        if (Array.isArray(n)) return n.forEach(walk);
        if (Array.isArray(n['@graph'])) n['@graph'].forEach(walk);
        if (Array.isArray(n['@type'])) n['@type'].forEach((t: string) => types.push(t));
        else if (typeof n['@type'] === 'string') types.push(n['@type']);
      };
      document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => walk(JSON.parse(s.textContent || '{}')));
      return types;
    });
    expect(jsonLdTypes).toContain('SoftwareApplication');
    expect(jsonLdTypes).toContain('FAQPage');

    // Service preset updates etiquette hint & tax pre-tax savings
    await shell.getByRole('button', { name: 'DoorDash / Uber Eats' }).click();
    await expect(shell).toContainText('$5.00 minimum on small deliveries');
    await shell.getByPlaceholder('65.00').fill('100');
    await shell.locator('#tip-tax-input').fill('10');
    await expect(shell).toContainText('Pre-tax tipping saves $1.80');

    // Tab 2: Recover pre-tip bill from final total paid
    await shell.getByRole('button', { name: 'Reverse Tip (What % Paid?)' }).click();
    await shell.getByRole('button', { name: /Recover Pre-Tip Bill/i }).click();
    await shell.locator('#tip-rev-final-paid').fill('128');
    await shell.locator('#tip-rev-pct-given').fill('20');
    await shell.locator('#tip-rev-tax-rate').fill('8');
    await expect(shell).toContainText('$108.00');
    await expect(shell).toContainText('$20.00');

    // Tab 3: Server Tip-Out Pool B2B mode
    await shell.getByRole('button', { name: 'Server Tip-Out Pool' }).click();
    await shell.locator('#tipout-shift-tips').fill('200');
    // Default roles: Bartender 10% ($20), Busser 15% ($30), Food Runner 5% ($10) => $60 out, $140 take-home
    await expect(shell).toContainText('$140.00');
    await expect(shell).toContainText('$60.00');
    await shell.getByRole('button', { name: '+ Add Support Role' }).click();
    await expect(shell).toContainText('$130.00');
  });
});
