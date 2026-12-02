import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateBodyFat } from '../src/index.js';

test('calculates U.S. Navy, 2023+ Army AR 600-9 one-site, and BMI body fat', () => {
  const res = calculateBodyFat({
    gender: 'male',
    unit: 'imperial',
    age: 25,
    height: 70,
    weight: 170,
    neck: 15,
    waist: 34,
  });
  assert.ok(Math.abs(res.navyPercent - 17.43) < 0.1);
  assert.ok(Math.abs(res.armyOneSitePercent - 20.29) < 0.1);
  assert.equal(res.armyMaxLimit, 22);
  assert.equal(res.armyPasses, true);
});
