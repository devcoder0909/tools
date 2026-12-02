import test from 'node:test';
import assert from 'node:assert/strict';
import { compressToTargetBytes } from '../src/index.js';

test('binary search meets exact KB budget without unnecessary resolution loss', async () => {
  const out = await compressToTargetBytes({
    targetBytes: 51200,
    width: 1200,
    height: 1200,
    encodeAt: async (w, h, q) => ({
      size: Math.round((w * h * q) / 16),
    }),
  });
  assert.ok(out !== null);
  assert.ok(out.size <= 51200);
  assert.equal(out.width, 1200);
});

test('adapts pixel dimensions cleanly when minimum quality still exceeds targetBytes', async () => {
  const out = await compressToTargetBytes({
    targetBytes: 20480,
    width: 1600,
    height: 1600,
    encodeAt: async (w, h, q) => ({
      size: Math.round((w * h * q) / 5),
    }),
  });
  assert.ok(out !== null);
  assert.ok(out.width < 1600);
});
