import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  splitTip,
  reverseTipPercent,
  computePercentage,
  computeStackedDiscount,
  calculateBodyFat,
} from '../lib/math.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('manifest_version is 3 with zero permissions and existing icons', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions, []);
  for (const iconPath of Object.values(manifest.icons)) {
    assert.equal(fs.existsSync(path.join(ROOT, iconPath)), true, `Missing icon ${iconPath}`);
  }
  const html = fs.readFileSync(path.join(ROOT, 'popup.html'), 'utf8');
  assert.equal(/<script(?![^>]*\bsrc=)/i.test(html), false, 'Inline scripts violate MV3 CSP');
});

test('tip splitter handles penny-fair odd division and reverse tip', () => {
  const split = splitTip({ bill: 100, tipPercent: 0, guests: 3 });
  assert.equal(split.total, '100.00');
  assert.equal(split.allocationText, '2 guests pay $33.33 and 1 guest pays $33.34.');

  const rev = reverseTipPercent({ subtotal: 48, totalPaid: 57 });
  assert.equal(rev.tipPercent, 18.75);
});

test('percentage and stacked discount match exact math', () => {
  assert.equal(computePercentage({ mode: 'reverseBeforeIncrease', a: 10, b: 110 }).value, 100);
  const disc = computeStackedDiscount({ price: 100, firstPct: 30, extraPct: 20, taxPct: 10 });
  assert.equal(disc.subtotal, 56);
  assert.equal(disc.effectivePct, 44);
  assert.equal(disc.finalTotal, 61.6);
});

test('body fat matches US Navy metric/imperial parity and 2023+ US Army one-site formula', () => {
  const imp = calculateBodyFat({ gender: 'male', unit: 'imperial', age: 28, weight: 170, height: 70, neck: 15, waist: 34 });
  const met = calculateBodyFat({
    gender: 'male',
    unit: 'metric',
    age: 28,
    weight: 170 * 0.45359237,
    height: 70 * 2.54,
    neck: 15 * 2.54,
    waist: 34 * 2.54,
  });
  assert.ok(Math.abs(imp.navyPercent - met.navyPercent) <= 0.1);
  // Male 170 lbs, 34 in abdomen -> -26.97 - 20.4 + 67.66 = 20.29 -> 20.3% (passes <= 24% max for age 28)
  assert.equal(imp.armyOneSitePercent, 20.3);
  assert.equal(imp.armyPasses, true);

  const fem = calculateBodyFat({
    gender: 'female',
    unit: 'imperial',
    age: 26,
    weight: 145,
    height: 65,
    neck: 13,
    waist: 29,
    hip: 38,
  });
  // Female 145 lbs, 29 in -> -9.15 - 2.175 + 36.83 = 25.5% (passes <= 32%)
  assert.equal(fem.armyOneSitePercent, 25.5);
  assert.equal(fem.armyPasses, true);
});
