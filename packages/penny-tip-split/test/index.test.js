import test from 'node:test';
import assert from 'node:assert/strict';
import { splitTip, reverseTipPercent } from '../src/index.js';

test('allocates indivisible cents across guests without losing pennies', () => {
  const res = splitTip({ subtotal: 25, tipPercent: 20, guests: 7 });
  assert.equal(res.total, '30.00');
  assert.equal(res.perPersonSharesCents.reduce((a, b) => a + b, 0), 3000);
  assert.deepEqual(res.perPersonSharesCents, [428, 428, 428, 429, 429, 429, 429]);
});

test('computes reverse tip percentage from receipt paid total', () => {
  assert.deepEqual(reverseTipPercent(60, 72), { tipAmount: 12, tipPercent: 20 });
});
