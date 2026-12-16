/**
 * Pure calculation utilities for interactive calculators.
 * Keeps business logic testable and shared cleanly across UI shells.
 */

export interface ReversePercentOutput {
  originalValue: number;
  difference: number;
  formula: string;
}

export function computeReversePercentage(
  finalVal: number,
  pct: number,
  direction: 'decrease' | 'increase'
): ReversePercentOutput | { error: string } {
  if (!Number.isFinite(finalVal) || !Number.isFinite(pct) || pct < 0) {
    return { error: 'Enter a valid final value and nonnegative percentage' };
  }
  const rate = pct / 100;
  if (direction === 'decrease') {
    if (rate >= 1) return { error: 'Discount must be less than 100% to recover original price' };
    const orig = finalVal / (1 - rate);
    return {
      originalValue: orig,
      difference: orig - finalVal,
      formula: `${finalVal} ÷ (1 − ${rate}) = ${orig.toLocaleString(undefined, { maximumFractionDigits: 4 })}`,
    };
  }
  const orig = finalVal / (1 + rate);
  return {
    originalValue: orig,
    difference: finalVal - orig,
    formula: `${finalVal} ÷ (1 + ${rate}) = ${orig.toLocaleString(undefined, { maximumFractionDigits: 4 })}`,
  };
}

export interface DiscountOutput {
  savings: string;
  discountedPrice: string;
  taxAmount: string;
  finalPrice: string;
  effectiveDiscountPct: string;
}

export function computeStackedDiscount(
  origPrice: number,
  firstPct: number,
  extraPct: number,
  taxPct: number
): DiscountOutput | null {
  if (
    !Number.isFinite(origPrice) ||
    !Number.isFinite(firstPct) ||
    origPrice < 0 ||
    firstPct < 0
  ) {
    return null;
  }
  const extra = Number.isFinite(extraPct) && extraPct > 0 ? Math.min(100, extraPct) : 0;
  const tax = Number.isFinite(taxPct) && taxPct > 0 ? taxPct : 0;

  const afterFirst = Math.max(0, origPrice * (1 - firstPct / 100));
  const afterSecond = Math.max(0, afterFirst * (1 - extra / 100));
  const totalSavings = Math.max(0, origPrice - afterSecond);
  const taxAmount = (afterSecond * tax) / 100;
  const finalPrice = afterSecond + taxAmount;
  const effectivePct = origPrice > 0 ? (totalSavings / origPrice) * 100 : firstPct;

  return {
    savings: totalSavings.toFixed(2),
    discountedPrice: afterSecond.toFixed(2),
    taxAmount: taxAmount.toFixed(2),
    finalPrice: finalPrice.toFixed(2),
    effectiveDiscountPct: effectivePct.toFixed(1),
  };
}

export interface SalesTaxOutput {
  netAmount: number;
  taxAmount: number;
  grossAmount: number;
}

export function computeSalesTax(
  amount: number,
  ratePct: number,
  mode: 'forward' | 'reverse'
): SalesTaxOutput | null {
  if (!Number.isFinite(amount) || !Number.isFinite(ratePct) || amount < 0 || ratePct < 0) return null;
  const r = ratePct / 100;
  if (mode === 'forward') {
    const taxAmount = amount * r;
    return { netAmount: amount, taxAmount, grossAmount: amount + taxAmount };
  }
  const netAmount = amount / (1 + r);
  return { netAmount, taxAmount: amount - netAmount, grossAmount: amount };
}

export interface MarginOutput {
  profit: number;
  revenue: number;
  grossMarginPct: number;
  markupPct: number;
}

export function computeMarginOrMarkup(
  cost: number,
  secondVal: number,
  mode: 'from-price' | 'from-margin'
): MarginOutput | { error: string } {
  if (!Number.isFinite(cost) || !Number.isFinite(secondVal) || cost < 0) {
    return { error: 'Enter nonnegative values' };
  }
  if (mode === 'from-price') {
    const revenue = secondVal;
    const profit = revenue - cost;
    const grossMarginPct = revenue > 0 ? (profit / revenue) * 100 : 0;
    const markupPct = cost > 0 ? (profit / cost) * 100 : 0;
    return { profit, revenue, grossMarginPct, markupPct };
  }
  if (secondVal >= 100) {
    return { error: 'Target gross margin must be less than 100%' };
  }
  const revenue = cost / (1 - secondVal / 100);
  const profit = revenue - cost;
  const markupPct = cost > 0 ? (profit / cost) * 100 : 0;
  return { profit, revenue, grossMarginPct: secondVal, markupPct };
}

export interface PayBreakdown {
  annual: number;
  monthly: number;
  biweekly: number;
  weekly: number;
  daily: number;
  hourly: number;
}

export function computeSalaryBreakdown(
  inputAmount: number,
  period: 'annual' | 'hourly',
  hoursPerWeek: number,
  weeksPerYear: number
): PayBreakdown | null {
  if (
    !Number.isFinite(inputAmount) ||
    !Number.isFinite(hoursPerWeek) ||
    !Number.isFinite(weeksPerYear) ||
    inputAmount < 0 ||
    hoursPerWeek <= 0 ||
    weeksPerYear <= 0
  ) {
    return null;
  }
  const totalHoursYear = hoursPerWeek * weeksPerYear;
  const annual = period === 'annual' ? inputAmount : inputAmount * totalHoursYear;
  return {
    annual,
    monthly: annual / 12,
    biweekly: annual / 26,
    weekly: annual / weeksPerYear,
    daily: annual / (weeksPerYear * 5),
    hourly: annual / totalHoursYear,
  };
}

export interface AgeMilestone {
  label: string;
  dateIso: string;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function getNextAgeMilestone(birthDate: Date, asOfDate: Date): AgeMilestone {
  const elapsedDays = Math.floor((asOfDate.getTime() - birthDate.getTime()) / 86400000);
  const targets = [1000, 5000, 10000, 15000, 20000, 25000, 30000, 36500];
  const nextDays = targets.find((d) => d > elapsedDays) ?? Math.ceil((elapsedDays + 1) / 5000) * 5000;
  const milestoneDate = new Date(birthDate.getTime() + nextDays * 86400000);
  return {
    label: `${nextDays.toLocaleString()} days old`,
    dateIso: milestoneDate.toISOString().split('T')[0],
  };
}

export function getBornWeekday(birthDate: Date): string {
  return WEEKDAYS[birthDate.getUTCDay()] || '';
}

export function parseIsoUtcDate(iso: string): { year: number; month: number; day: number; utcMs: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso || '').trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day, utcMs: dt.getTime() };
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export interface ExactAgeOutput {
  years: number;
  months: number;
  days: number;
  totalMonths: number;
  totalDays: number;
  totalWeeks: number;
  totalHours: number;
  totalMinutes: number;
  daysToBirthday: number;
  bornWeekday: string;
  nextMilestone: AgeMilestone;
  leapYearNote?: string;
}

export function computeExactAge(birthIso: string, targetIso: string): ExactAgeOutput | { error: string } | null {
  if (!birthIso || !targetIso) return null;
  const start = parseIsoUtcDate(birthIso);
  const end = parseIsoUtcDate(targetIso);
  if (!start || !end) return { error: 'Enter valid calendar dates (YYYY-MM-DD)' };
  if (end.utcMs < start.utcMs) return { error: 'Target date must be on or after birth date' };

  let years = end.year - start.year;
  let months = end.month - start.month;
  let days = end.day - start.day;

  if (days < 0) {
    months -= 1;
    // Days in the calendar month immediately preceding end.month (in UTC)
    const prevMonthDays = new Date(Date.UTC(end.year, end.month - 1, 0)).getUTCDate();
    days += prevMonthDays;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalDays = Math.round((end.utcMs - start.utcMs) / 86400000);
  const totalMonths = years * 12 + months;
  const totalWeeks = Math.floor(totalDays / 7);
  const totalHours = totalDays * 24;
  const totalMinutes = totalHours * 60;

  const startDate = new Date(start.utcMs);
  const endDate = new Date(end.utcMs);
  const bornWeekday = WEEKDAYS[startDate.getUTCDay()] || '';
  const nextMilestone = getNextAgeMilestone(startDate, endDate);

  // Leap-year safe next birthday calculation in UTC
  const birthdayInYear = (y: number): number => {
    if (start.month === 2 && start.day === 29 && !isLeapYear(y)) {
      return Date.UTC(y, 2, 1); // March 1 in non-leap years
    }
    return Date.UTC(y, start.month - 1, start.day);
  };

  let nextBdayMs = birthdayInYear(end.year);
  if (nextBdayMs < end.utcMs) {
    nextBdayMs = birthdayInYear(end.year + 1);
  }
  const daysToBirthday = Math.round((nextBdayMs - end.utcMs) / 86400000);
  const leapYearNote =
    start.month === 2 && start.day === 29
      ? 'Feb 29 leap-day birthday: common non-leap years count March 1 as the legal milestone rollover (some regions celebrate Feb 28).'
      : undefined;

  return {
    years,
    months,
    days,
    totalMonths,
    totalDays,
    totalWeeks,
    totalHours,
    totalMinutes,
    daysToBirthday,
    bornWeekday,
    nextMilestone,
    leapYearNote,
  };
}

export interface WholeFromPartOutput {
  whole: number;
  formula: string;
}

export function computeWholeFromPartAndPercent(
  part: number,
  percent: number
): WholeFromPartOutput | { error: string } {
  if (!Number.isFinite(part) || !Number.isFinite(percent)) {
    return { error: 'Enter valid numeric values' };
  }
  if (percent === 0) {
    return { error: 'Percentage cannot be 0% when finding the base whole' };
  }
  const whole = (part * 100) / percent;
  return {
    whole,
    formula: `${part} ÷ (${percent} ÷ 100) = ${whole.toLocaleString(undefined, { maximumFractionDigits: 4 })}`,
  };
}

export interface SubjectMark {
  obtained: number;
  max: number;
}

export interface MarksPercentageOutput {
  totalObtained: number;
  totalMax: number;
  percentage: number;
  formula: string;
}

export function computeMarksPercentage(
  subjects: SubjectMark[]
): MarksPercentageOutput | { error: string } {
  if (!subjects.length) return { error: 'Add at least one subject row' };
  let totalObtained = 0;
  let totalMax = 0;
  for (const row of subjects) {
    if (!Number.isFinite(row.obtained) || !Number.isFinite(row.max) || row.obtained < 0 || row.max <= 0) {
      return { error: 'Obtained marks must be nonnegative and maximum marks must exceed zero' };
    }
    totalObtained += row.obtained;
    totalMax += row.max;
  }
  const percentage = (totalObtained / totalMax) * 100;
  return {
    totalObtained,
    totalMax,
    percentage,
    formula: `(${totalObtained} ÷ ${totalMax}) × 100 = ${percentage.toFixed(2)}%`,
  };
}

export interface ReverseTipOutput {
  tipAmount: number;
  tipPercent: number;
}

export function computeReverseTip(subtotal: number, totalPaid: number): ReverseTipOutput | { error: string } {
  if (!Number.isFinite(subtotal) || !Number.isFinite(totalPaid) || subtotal <= 0 || totalPaid < 0) {
    return { error: 'Enter a positive bill subtotal and total paid' };
  }
  const tipAmount = totalPaid - subtotal;
  return {
    tipAmount,
    tipPercent: (tipAmount / subtotal) * 100,
  };
}

export interface ReverseDiscountOutput {
  originalPrice: number;
  salePrice: number;
  savings: number;
  discountPct: number;
}

export function computeReverseDiscount(
  mode: 'find-pct' | 'find-original',
  val1: number,
  val2: number
): ReverseDiscountOutput | { error: string } {
  if (!Number.isFinite(val1) || !Number.isFinite(val2) || val1 < 0 || val2 < 0) {
    return { error: 'Enter valid nonnegative amounts' };
  }
  if (mode === 'find-pct') {
    if (val1 <= 0) return { error: 'Original price must be greater than zero' };
    const savings = val1 - val2;
    return {
      originalPrice: val1,
      salePrice: val2,
      savings,
      discountPct: (savings / val1) * 100,
    };
  }
  if (val2 >= 100) return { error: 'Discount percentage must be below 100%' };
  const originalPrice = val1 / (1 - val2 / 100);
  return {
    originalPrice,
    salePrice: val1,
    savings: originalPrice - val1,
    discountPct: val2,
  };
}

export interface AgeDifferenceOutput {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  olderLabel: string;
}

export function computeAgeDifference(dob1Iso: string, dob2Iso: string): AgeDifferenceOutput | null {
  const p1 = parseIsoUtcDate(dob1Iso);
  const p2 = parseIsoUtcDate(dob2Iso);
  if (!p1 || !p2) return null;

  const olderLabel =
    p1.utcMs === p2.utcMs
      ? 'Exact same birthday'
      : p1.utcMs < p2.utcMs
      ? 'Person 1 is older'
      : 'Person 2 is older';
  const start = p1.utcMs <= p2.utcMs ? p1 : p2;
  const end = p1.utcMs <= p2.utcMs ? p2 : p1;

  let years = end.year - start.year;
  let months = end.month - start.month;
  let days = end.day - start.day;

  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(Date.UTC(end.year, end.month - 1, 0)).getUTCDate();
    days += prevMonthDays;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  return {
    years,
    months,
    days,
    totalDays: Math.round((end.utcMs - start.utcMs) / 86400000),
    olderLabel,
  };
}

export interface BodyFatSuiteInput {
  gender: 'male' | 'female';
  unit: 'imperial' | 'metric';
  age: number;
  height: number;
  weight: number;
  neck: number;
  waist: number;
  hip: number;
}

export interface BodyFatSuiteOutput {
  navyPercent: number;
  armyOneSitePercent: number;
  armyRoundedPercent: number;
  armyMaxLimit: number;
  armyPasses: boolean;
  bmi: number;
  bmiBodyFatPercent: number;
  fatMass: number;
  leanMass: number;
  targetFitnessPct: number;
  targetFitnessWeight: number;
  category: string;
  badgeColor: string;
  markerPct: number;
}

export function computeBodyFatSuite(input: BodyFatSuiteInput): BodyFatSuiteOutput {
  const toCm = input.unit === 'imperial' ? 2.54 : 1;
  const toIn = input.unit === 'imperial' ? 1 : 1 / 2.54;
  const toLbs = input.unit === 'imperial' ? 1 : 1 / 0.45359237;
  const toKg = input.unit === 'imperial' ? 0.45359237 : 1;

  const hCm = Math.max(1, input.height * toCm);
  const neckCm = Math.max(1, input.neck * toCm);
  const waistCm = Math.max(1, input.waist * toCm);
  const hipCm = Math.max(1, input.hip * toCm);
  const weightLbs = Math.max(1, input.weight * toLbs);
  const waistIn = Math.max(1, input.waist * toIn);
  const weightKg = Math.max(1, input.weight * toKg);
  const hM = hCm / 100;
  const ageVal = Number.isFinite(input.age) && input.age > 0 ? input.age : 28;

  let navy = 0;
  if (input.gender === 'male') {
    if (waistCm > neckCm) {
      const density = 1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(hCm);
      navy = density > 0 ? 495 / density - 450 : 0;
    }
  } else if (waistCm + hipCm > neckCm) {
    const density = 1.29579 - 0.35004 * Math.log10(waistCm + hipCm - neckCm) + 0.22100 * Math.log10(hCm);
    navy = density > 0 ? 495 / density - 450 : 0;
  }
  const navyPercent = Math.max(2, Math.min(65, navy));

  // U.S. Army Directive 2023-11 (AR 600-9) One-Site Abdominal Tape Formula
  const armyRaw =
    input.gender === 'male'
      ? -26.97 - 0.12 * weightLbs + 1.99 * waistIn
      : -9.15 - 0.015 * weightLbs + 1.27 * waistIn;
  const armyOneSitePercent = Math.max(2, Math.min(65, armyRaw));
  const armyRoundedPercent = Math.round(armyOneSitePercent);

  const armyMaxLimit =
    input.gender === 'male'
      ? ageVal <= 20 ? 20 : ageVal <= 27 ? 22 : ageVal <= 39 ? 24 : 26
      : ageVal <= 20 ? 30 : ageVal <= 27 ? 32 : ageVal <= 39 ? 34 : 36;
  const armyPasses = armyRoundedPercent <= armyMaxLimit;

  const bmi = weightKg / (hM * hM);
  const bmiRaw = 1.20 * bmi + 0.23 * ageVal - 10.8 * (input.gender === 'male' ? 1 : 0) - 5.4;
  const bmiBodyFatPercent = Math.max(2, Math.min(65, bmiRaw));

  const displayWeight = Math.max(0, input.weight);
  const fatMass = (displayWeight * navyPercent) / 100;
  const leanMass = Math.max(0, displayWeight - fatMass);
  const targetFitnessPct = input.gender === 'male' ? 15 : 22;
  const targetFitnessWeight = leanMass / (1 - targetFitnessPct / 100);

  let category = 'Fitness';
  let badgeColor = 'bg-emerald-100 text-emerald-800 border-emerald-300';
  if (input.gender === 'male') {
    if (navyPercent < 6) { category = 'Essential Fat'; badgeColor = 'bg-amber-100 text-amber-800 border-amber-300'; }
    else if (navyPercent < 14) { category = 'Athletes'; badgeColor = 'bg-blue-100 text-blue-800 border-blue-300'; }
    else if (navyPercent < 18) { category = 'Fitness'; badgeColor = 'bg-emerald-100 text-emerald-800 border-emerald-300'; }
    else if (navyPercent < 25) { category = 'Acceptable / Average'; badgeColor = 'bg-slate-100 text-slate-800 border-slate-300'; }
    else { category = 'Above Average / Obesity Risk'; badgeColor = 'bg-rose-100 text-rose-800 border-rose-300'; }
  } else {
    if (navyPercent < 14) { category = 'Essential Fat'; badgeColor = 'bg-amber-100 text-amber-800 border-amber-300'; }
    else if (navyPercent < 21) { category = 'Athletes'; badgeColor = 'bg-blue-100 text-blue-800 border-blue-300'; }
    else if (navyPercent < 25) { category = 'Fitness'; badgeColor = 'bg-emerald-100 text-emerald-800 border-emerald-300'; }
    else if (navyPercent < 32) { category = 'Acceptable / Average'; badgeColor = 'bg-slate-100 text-slate-800 border-slate-300'; }
    else { category = 'Above Average / Obesity Risk'; badgeColor = 'bg-rose-100 text-rose-800 border-rose-300'; }
  }

  // Normalize onto 2%-40% visual slider band
  const markerPct = Math.max(2, Math.min(98, ((navyPercent - 2) / 38) * 100));

  return {
    navyPercent,
    armyOneSitePercent,
    armyRoundedPercent,
    armyMaxLimit,
    armyPasses,
    bmi,
    bmiBodyFatPercent,
    fatMass,
    leanMass,
    targetFitnessPct,
    targetFitnessWeight,
    category,
    badgeColor,
    markerPct,
  };
}

export type ProrationMethod = 'actual' | '30-day' | '365-day';

export interface ProratedRentInput {
  monthlyRent: number;
  moveDateIso: string;
  moveType: 'move-in' | 'move-out';
  method: ProrationMethod;
}

export interface ProratedRentOutput {
  daysInMonth: number;
  proratedDays: number;
  dailyRate: number;
  amountDue: number;
  monthLabel: string;
  formula: string;
}

/**
 * Computes prorated residential rent using pure UTC calendar boundaries so
 * leap-year February dates (28 vs. 29 days) and 30/31-day months never drift.
 */
export function computeProratedRent(
  input: ProratedRentInput
): ProratedRentOutput | { error: string } {
  const { monthlyRent, moveDateIso, moveType, method } = input;
  if (!Number.isFinite(monthlyRent) || monthlyRent < 0) {
    return { error: 'Monthly rent cannot be negative' };
  }
  const parsed = parseIsoUtcDate(moveDateIso);
  if (!parsed) {
    return { error: 'Enter a valid move date (YYYY-MM-DD)' };
  }

  const daysInMonth = new Date(Date.UTC(parsed.year, parsed.month, 0)).getUTCDate();
  const proratedDays =
    moveType === 'move-in' ? daysInMonth - parsed.day + 1 : parsed.day;

  const dailyRate =
    method === '30-day'
      ? monthlyRent / 30
      : method === '365-day'
      ? (monthlyRent * 12) / 365
      : monthlyRent / daysInMonth;

  const amountDueCents = Math.round((dailyRate * proratedDays + Number.EPSILON) * 100);
  const amountDue = amountDueCents / 100;
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const monthLabel = `${monthNames[parsed.month - 1]} ${parsed.year}`;

  const rateExpr =
    method === '30-day'
      ? `${monthlyRent.toFixed(2)} ÷ 30`
      : method === '365-day'
      ? `(${monthlyRent.toFixed(2)} × 12) ÷ 365`
      : `${monthlyRent.toFixed(2)} ÷ ${daysInMonth}`;

  return {
    daysInMonth,
    proratedDays,
    dailyRate,
    amountDue,
    monthLabel,
    formula: `(${rateExpr}) × ${proratedDays} days = ${amountDue.toFixed(2)}`,
  };
}

export interface TipTaxComparisonInput {
  inputMode: 'subtotal' | 'total';
  amount: number;
  taxPercent: number;
  tipPercent: number;
  splitCount: number;
}

export interface TipTaxComparisonOutput {
  subtotal: number;
  taxAmount: number;
  postTaxBill: number;
  preTaxTip: number;
  preTaxGrandTotal: number;
  preTaxPerPerson: number;
  postTaxTip: number;
  postTaxGrandTotal: number;
  postTaxPerPerson: number;
  savingsAmount: number;
  effectivePreTaxRatePct: number;
}

/**
 * Compares pre-tax etiquette tipping against post-tax tipping to the exact cent,
 * supporting either pre-tax subtotal entry or credit-card receipt total extraction.
 */
export function computeTipTaxComparison(
  input: TipTaxComparisonInput
): TipTaxComparisonOutput | { error: string } {
  const { inputMode, amount, taxPercent, tipPercent, splitCount } = input;
  if (
    !Number.isFinite(amount) ||
    !Number.isFinite(taxPercent) ||
    !Number.isFinite(tipPercent) ||
    amount < 0 ||
    taxPercent < 0 ||
    tipPercent < 0
  ) {
    return { error: 'Bill, tax %, and tip % must be zero or positive numbers' };
  }
  const guests = Math.max(1, Math.min(20, Math.round(splitCount || 1)));
  const taxRatio = taxPercent / 100;
  const tipRatio = tipPercent / 100;

  let subtotalCents: number;
  let postTaxBillCents: number;
  if (inputMode === 'subtotal') {
    subtotalCents = Math.round((amount + Number.EPSILON) * 100);
    postTaxBillCents = Math.round(subtotalCents * (1 + taxRatio) + Number.EPSILON);
  } else {
    postTaxBillCents = Math.round((amount + Number.EPSILON) * 100);
    subtotalCents = Math.round(postTaxBillCents / (1 + taxRatio) + Number.EPSILON);
  }
  const taxCents = postTaxBillCents - subtotalCents;

  const preTaxTipCents = Math.round(subtotalCents * tipRatio + Number.EPSILON);
  const preTaxGrandCents = postTaxBillCents + preTaxTipCents;

  const postTaxTipCents = Math.round(postTaxBillCents * tipRatio + Number.EPSILON);
  const postTaxGrandCents = postTaxBillCents + postTaxTipCents;

  const savingsCents = postTaxTipCents - preTaxTipCents;
  const effectivePreTaxRatePct =
    subtotalCents > 0 ? (postTaxTipCents / subtotalCents) * 100 : tipPercent;

  return {
    subtotal: subtotalCents / 100,
    taxAmount: taxCents / 100,
    postTaxBill: postTaxBillCents / 100,
    preTaxTip: preTaxTipCents / 100,
    preTaxGrandTotal: preTaxGrandCents / 100,
    preTaxPerPerson: Math.round(preTaxGrandCents / guests) / 100,
    postTaxTip: postTaxTipCents / 100,
    postTaxGrandTotal: postTaxGrandCents / 100,
    postTaxPerPerson: Math.round(postTaxGrandCents / guests) / 100,
    savingsAmount: savingsCents / 100,
    effectivePreTaxRatePct,
  };
}

export interface OriginalBillOutput {
  preTaxSubtotal: number;
  taxAmount: number;
  preTipBill: number;
  tipAmount: number;
  finalTotal: number;
  formula: string;
}

export function computeOriginalBillFromTip(input: {
  finalTotal: number;
  tipPercent: number;
  taxPercent?: number;
}): OriginalBillOutput | { error: string } {
  const { finalTotal, tipPercent, taxPercent = 0 } = input;
  if (
    !Number.isFinite(finalTotal) ||
    !Number.isFinite(tipPercent) ||
    !Number.isFinite(taxPercent) ||
    finalTotal < 0 ||
    tipPercent < 0 ||
    taxPercent < 0
  ) {
    return { error: 'Final total, tip %, and tax % must be zero or positive numbers' };
  }
  const tipRate = tipPercent / 100;
  const taxRate = taxPercent / 100;
  const divisor = 1 + taxRate + tipRate;
  if (divisor <= 0) return { error: 'Invalid tip and tax divisor' };

  const preTaxSubtotal = finalTotal / divisor;
  const taxAmount = preTaxSubtotal * taxRate;
  const preTipBill = preTaxSubtotal + taxAmount;
  const tipAmount = finalTotal - preTipBill;

  return {
    preTaxSubtotal,
    taxAmount,
    preTipBill,
    tipAmount,
    finalTotal,
    formula:
      taxRate > 0
        ? `${finalTotal.toFixed(2)} ÷ (1 + ${taxRate.toFixed(4)} + ${tipRate.toFixed(4)}) = ${preTaxSubtotal.toFixed(2)} subtotal`
        : `${finalTotal.toFixed(2)} ÷ (1 + ${tipRate.toFixed(2)}) = ${preTipBill.toFixed(2)}`,
  };
}

export interface TipOutRoleInput {
  name: string;
  percent: number;
}

export interface TipOutPoolOutput {
  poolBase: number;
  totalTipOut: number;
  netTakeHome: number;
  exceedsTips: boolean;
  rolePayouts: Array<{ name: string; percent: number; amount: number }>;
}

export function computeTipOutPool(input: {
  shiftTips: number;
  grossSales: number;
  basis: 'tips' | 'sales';
  roles: TipOutRoleInput[];
}): TipOutPoolOutput | { error: string } {
  const { shiftTips, grossSales, basis, roles } = input;
  if (!Number.isFinite(shiftTips) || !Number.isFinite(grossSales) || shiftTips < 0 || grossSales < 0) {
    return { error: 'Shift tips and gross sales must be zero or positive amounts' };
  }
  const poolBase = basis === 'tips' ? shiftTips : grossSales;
  const rolePayouts = roles.map((r) => {
    const pct = Number.isFinite(r.percent) && r.percent >= 0 ? r.percent : 0;
    const cents = Math.round(((poolBase * pct) / 100 + Number.EPSILON) * 100);
    return {
      name: r.name.trim() || 'Support Role',
      percent: pct,
      amount: cents / 100,
    };
  });
  const totalTipOutCents = rolePayouts.reduce((sum, r) => sum + Math.round((r.amount + Number.EPSILON) * 100), 0);
  const shiftCents = Math.round((shiftTips + Number.EPSILON) * 100);
  return {
    poolBase,
    totalTipOut: totalTipOutCents / 100,
    netTakeHome: (shiftCents - totalTipOutCents) / 100,
    exceedsTips: totalTipOutCents > shiftCents,
    rolePayouts,
  };
}
