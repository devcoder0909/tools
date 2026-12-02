/**
 * Integer-cent gratuity and fair remainder bill splitting utility.
 * Live interactive UI: https://zixtool.online/tip-calculator/
 */
export function splitTip({
  subtotal,
  tipPercent = 18,
  guests = 1,
  taxPercent = 0,
  tipOnPreTax = true,
  rounding = 'none',
}) {
  if (!Number.isFinite(subtotal) || subtotal < 0 || !Number.isFinite(tipPercent) || tipPercent < 0) {
    throw new RangeError('subtotal and tipPercent must be finite nonnegative numbers.');
  }
  if (!Number.isSafeInteger(guests) || guests < 1) {
    throw new RangeError('guests must be an integer >= 1.');
  }
  const toCents = (n) => Math.round((n + Number.EPSILON) * 100);
  const billCents = toCents(subtotal);
  const taxCents = toCents(((billCents / 100) * Math.max(0, taxPercent)) / 100);
  const baseCents = tipOnPreTax ? billCents : billCents + taxCents;
  let tipCents = toCents(((baseCents / 100) * tipPercent) / 100);
  let totalCents = billCents + taxCents + tipCents;

  if (rounding === 'round-total') totalCents = Math.ceil(totalCents / 100) * 100;
  if (rounding === 'round-person') totalCents = Math.ceil(totalCents / guests / 100) * 100 * guests;
  tipCents = totalCents - billCents - taxCents;

  const baseShareCents = Math.floor(totalCents / guests);
  const remainderCents = totalCents % guests;

  return {
    bill: (billCents / 100).toFixed(2),
    tax: (taxCents / 100).toFixed(2),
    tip: (tipCents / 100).toFixed(2),
    total: (totalCents / 100).toFixed(2),
    perPersonSharesCents: Array.from({ length: guests }, (_, i) =>
      baseShareCents + (i >= guests - remainderCents ? 1 : 0)
    ),
    effectiveTipPercent: baseCents > 0 ? Number(((tipCents / baseCents) * 100).toFixed(2)) : 0,
  };
}

export function reverseTipPercent(subtotal, totalPaid) {
  if (!Number.isFinite(subtotal) || !Number.isFinite(totalPaid) || subtotal <= 0 || totalPaid < 0) {
    throw new RangeError('subtotal must be > 0 and totalPaid must be >= 0.');
  }
  const tipAmount = totalPaid - subtotal;
  return {
    tipAmount: Number(tipAmount.toFixed(2)),
    tipPercent: Number(((tipAmount / subtotal) * 100).toFixed(2)),
  };
}
