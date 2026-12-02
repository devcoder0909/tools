// Pure client-side math module shared between ZixTool MV3 popup and node:test suite.

const roundTo = (value, decimals = 2) => {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

export function splitTip({
  bill,
  tipPercent,
  guests = 1,
  taxPercent = 0,
  preTax = true,
  rounding = 'none',
  currency = '$',
}) {
  const b = Number(bill);
  const r = Number(tipPercent);
  const g = Math.floor(Number(guests));
  const t = Number(taxPercent);
  if (![b, r, t].every(Number.isFinite) || b < 0 || r < 0 || t < 0 || !Number.isSafeInteger(g) || g < 1) {
    return null;
  }

  const cents = (n) => Math.round((n + Number.EPSILON) * 100);
  const money = (c) => (c / 100).toFixed(2);

  const billCents = cents(b);
  const taxCents = cents((billCents / 100) * (t / 100));
  const tipBaseCents = preTax ? billCents : billCents + taxCents;
  let tipCents = cents((tipBaseCents / 100) * (r / 100));
  let totalCents = billCents + taxCents + tipCents;

  if (rounding === 'round-total') {
    totalCents = Math.ceil(totalCents / 100) * 100;
  } else if (rounding === 'round-person') {
    totalCents = Math.ceil(totalCents / g / 100) * 100 * g;
  }
  tipCents = totalCents - billCents - taxCents;

  const lowerShare = Math.floor(totalCents / g);
  const higherCount = totalCents % g;
  const lowerCount = g - higherCount;
  const formatGroup = (count, share) =>
    `${count} ${count === 1 ? 'guest pays' : 'guests pay'} ${currency}${money(share)}`;
  const allocationText = higherCount
    ? `${formatGroup(lowerCount, lowerShare)} and ${formatGroup(higherCount, lowerShare + 1)}.`
    : `${g} ${g === 1 ? 'guest pays' : 'guests pay'} ${currency}${money(lowerShare)}`;

  return {
    billCents,
    taxCents,
    tipCents,
    totalCents,
    perPersonLowerCents: lowerShare,
    higherCount,
    bill: money(billCents),
    tax: money(taxCents),
    tip: money(tipCents),
    total: money(totalCents),
    perPerson: money(lowerShare),
    allocationText,
    effectiveTipPercent: tipBaseCents > 0 ? roundTo((tipCents / tipBaseCents) * 100, 1) : r,
  };
}

export function reverseTipPercent({ subtotal, totalPaid }) {
  const s = Number(subtotal);
  const p = Number(totalPaid);
  if (!Number.isFinite(s) || !Number.isFinite(p) || s <= 0 || p < s) return null;
  const tipAmount = p - s;
  return {
    tipAmount: roundTo(tipAmount, 2),
    tipPercent: roundTo((tipAmount / s) * 100, 2),
  };
}

export function computePercentage({ mode, a, b }) {
  const x = Number(a);
  const y = Number(b);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;

  if (mode === 'percentOf') {
    return {
      value: roundTo((x / 100) * y, 4),
      label: `${x}% of ${y}`,
    };
  }
  if (mode === 'whatPercent') {
    if (y === 0) return { error: 'Base value cannot be zero.' };
    return {
      value: roundTo((x / y) * 100, 4),
      suffix: '%',
      label: `${x} out of ${y}`,
    };
  }
  if (mode === 'change') {
    if (x === 0) return { error: 'Starting value cannot be zero.' };
    const pct = ((y - x) / x) * 100;
    return {
      value: roundTo(pct, 2),
      suffix: '%',
      label: `${pct >= 0 ? 'Increase' : 'Decrease'} from ${x} to ${y}`,
    };
  }
  if (mode === 'reverseBeforeIncrease') {
    const divisor = 1 + x / 100;
    if (divisor <= 0) return { error: 'Percentage must stay above -100%.' };
    return {
      value: roundTo(y / divisor, 4),
      label: `Original before +${x}%`,
    };
  }
  return null;
}

export function computeStackedDiscount({ price, firstPct, extraPct = 0, taxPct = 0 }) {
  const p = Number(price);
  const d1 = Number(firstPct);
  const d2 = Number(extraPct);
  const tax = Number(taxPct);
  if (![p, d1, d2, tax].every(Number.isFinite) || p < 0 || d1 < 0 || d1 > 100 || d2 < 0 || d2 > 100 || tax < 0) {
    return null;
  }
  const afterFirst = p * (1 - d1 / 100);
  const subtotal = afterFirst * (1 - d2 / 100);
  const savings = p - subtotal;
  const taxAmount = subtotal * (tax / 100);
  const finalTotal = subtotal + taxAmount;
  const effectivePct = p > 0 ? (savings / p) * 100 : 0;

  return {
    subtotal: roundTo(subtotal, 2),
    savings: roundTo(savings, 2),
    taxAmount: roundTo(taxAmount, 2),
    finalTotal: roundTo(finalTotal, 2),
    effectivePct: roundTo(effectivePct, 1),
  };
}

export function getArmyMaxLimit(gender, age) {
  if (gender === 'male') {
    if (age <= 20) return 20;
    if (age <= 27) return 22;
    if (age <= 39) return 24;
    return 26;
  }
  if (age <= 20) return 30;
  if (age <= 27) return 32;
  if (age <= 39) return 34;
  return 36;
}

export function calculateBodyFat({ gender, unit = 'imperial', age = 28, weight, height, neck, waist, hip = 0 }) {
  const isMetric = unit === 'metric';
  const heightCm = isMetric ? Number(height) : Number(height) * 2.54;
  const neckCm = isMetric ? Number(neck) : Number(neck) * 2.54;
  const waistCm = isMetric ? Number(waist) : Number(waist) * 2.54;
  const hipCm = isMetric ? Number(hip) : Number(hip) * 2.54;
  const weightKg = isMetric ? Number(weight) : Number(weight) * 0.45359237;
  const weightLbs = isMetric ? Number(weight) / 0.45359237 : Number(weight);
  const waistIn = isMetric ? Number(waist) / 2.54 : Number(waist);
  const ageYears = Math.max(14, Math.min(100, Number(age) || 28));

  if (![heightCm, neckCm, waistCm, weightKg].every((v) => Number.isFinite(v) && v > 0)) {
    return null;
  }

  let navyRaw = 0;
  if (gender === 'male') {
    const diff = waistCm - neckCm;
    if (diff <= 0) return { error: 'Waist must exceed neck measurement.' };
    const density = 1.0324 - 0.19077 * Math.log10(diff) + 0.15456 * Math.log10(heightCm);
    navyRaw = 495 / density - 450;
  } else {
    const circ = waistCm + hipCm - neckCm;
    if (hipCm <= 0 || circ <= 0) return { error: 'Waist + hip must exceed neck measurement.' };
    const density = 1.29579 - 0.35004 * Math.log10(circ) + 0.22100 * Math.log10(heightCm);
    navyRaw = 495 / density - 450;
  }

  const navyPercent = roundTo(Math.max(2, Math.min(60, navyRaw)), 1);
  const armyRaw =
    gender === 'male'
      ? -26.97 - 0.12 * weightLbs + 1.99 * waistIn
      : -9.15 - 0.015 * weightLbs + 1.27 * waistIn;
  const armyOneSitePercent = roundTo(Math.max(2, Math.min(60, armyRaw)), 1);
  const armyRoundedPercent = Math.round(armyOneSitePercent);
  const armyMaxLimit = getArmyMaxLimit(gender, ageYears);

  return {
    navyPercent,
    armyOneSitePercent,
    armyRoundedPercent,
    armyMaxLimit,
    armyPasses: armyRoundedPercent <= armyMaxLimit,
  };
}
