import { describe, expect, it } from 'vitest';
import {
  computeReversePercentage,
  computeStackedDiscount,
  computeSalesTax,
  computeMarginOrMarkup,
  computeSalaryBreakdown,
  computeReverseTip,
  computeReverseDiscount,
  computeAgeDifference,
  computeExactAge,
  computeWholeFromPartAndPercent,
  computeMarksPercentage,
  computeBodyFatSuite,
  computeProratedRent,
  computeTipTaxComparison,
  computeOriginalBillFromTip,
  computeTipOutPool,
  getBornWeekday,
  getNextAgeMilestone,
} from '../../src/utils/calculator-math';

describe('calculator math utilities', () => {
  it('computes reverse percentage before discount or tax', () => {
    const disc = computeReversePercentage(80, 20, 'decrease');
    expect('error' in disc).toBe(false);
    if (!('error' in disc)) {
      expect(disc.originalValue).toBeCloseTo(100, 6);
      expect(disc.difference).toBeCloseTo(20, 6);
    }

    const tax = computeReversePercentage(108, 8, 'increase');
    expect('error' in tax).toBe(false);
    if (!('error' in tax)) {
      expect(tax.originalValue).toBeCloseTo(100, 6);
      expect(tax.difference).toBeCloseTo(8, 6);
    }

    const invalid = computeReversePercentage(50, 100, 'decrease');
    expect('error' in invalid).toBe(true);
  });

  it('computes stacked double discounts sequentially plus tax', () => {
    const res = computeStackedDiscount(100, 40, 20, 10);
    expect(res).toEqual({
      savings: '52.00',
      discountedPrice: '48.00',
      taxAmount: '4.80',
      finalPrice: '52.80',
      effectiveDiscountPct: '52.0',
    });
  });

  it('computes forward and reverse sales tax', () => {
    const fwd = computeSalesTax(100, 13, 'forward');
    expect(fwd?.taxAmount).toBeCloseTo(13, 6);
    expect(fwd?.grossAmount).toBeCloseTo(113, 6);

    const rev = computeSalesTax(113, 13, 'reverse');
    expect(rev?.netAmount).toBeCloseTo(100, 6);
    expect(rev?.taxAmount).toBeCloseTo(13, 6);
  });

  it('computes gross margin vs markup and reverse pricing from target margin', () => {
    const fromPrice = computeMarginOrMarkup(100, 133.3333, 'from-price');
    expect('error' in fromPrice).toBe(false);
    if (!('error' in fromPrice)) {
      expect(fromPrice.grossMarginPct).toBeCloseTo(25, 2);
      expect(fromPrice.markupPct).toBeCloseTo(33.33, 2);
    }

    const fromMargin = computeMarginOrMarkup(100, 25, 'from-margin');
    expect('error' in fromMargin).toBe(false);
    if (!('error' in fromMargin)) {
      expect(fromMargin.revenue).toBeCloseTo(133.3333, 3);
      expect(fromMargin.markupPct).toBeCloseTo(33.3333, 3);
    }
  });

  it('computes salary to hourly breakdowns symmetrically', () => {
    const annual = computeSalaryBreakdown(52000, 'annual', 40, 52);
    expect(annual?.hourly).toBeCloseTo(25, 6);
    expect(annual?.biweekly).toBeCloseTo(2000, 6);

    const hourly = computeSalaryBreakdown(25, 'hourly', 40, 52);
    expect(hourly?.annual).toBeCloseTo(52000, 6);
  });

  it('computes weekday born and next day milestone accurately', () => {
    const birth = new Date('1998-05-15T00:00:00Z');
    const asOf = new Date('2025-01-01T00:00:00Z');
    expect(getBornWeekday(new Date('1998-05-15T12:00:00'))).toBe('Friday');
    const milestone = getNextAgeMilestone(birth, asOf);
    expect(milestone.label).toBe('10,000 days old');
    expect(milestone.dateIso).toBe('2025-09-30');
  });

  it('computes reverse tip and reverse discounts accurately', () => {
    const revTip = computeReverseTip(60, 72);
    expect('error' in revTip).toBe(false);
    if (!('error' in revTip)) {
      expect(revTip.tipAmount).toBeCloseTo(12, 6);
      expect(revTip.tipPercent).toBeCloseTo(20, 6);
    }

    const findPct = computeReverseDiscount('find-pct', 100, 72);
    expect('error' in findPct).toBe(false);
    if (!('error' in findPct)) {
      expect(findPct.discountPct).toBeCloseTo(28, 6);
      expect(findPct.savings).toBeCloseTo(28, 6);
    }

    const findOrig = computeReverseDiscount('find-original', 64, 20);
    expect('error' in findOrig).toBe(false);
    if (!('error' in findOrig)) {
      expect(findOrig.originalPrice).toBeCloseTo(80, 6);
    }
  });

  it('computes symmetric chronological age difference between birthdays', () => {
    const diff = computeAgeDifference('1998-05-15', '1995-05-15');
    expect(diff?.years).toBe(3);
    expect(diff?.months).toBe(0);
    expect(diff?.days).toBe(0);
    expect(diff?.olderLabel).toBe('Person 2 is older');
  });

  it('computes Navy, Army Directive 2023-11 one-site, BMI estimate, and fitness target weight', () => {
    const male = computeBodyFatSuite({
      gender: 'male',
      unit: 'imperial',
      age: 25,
      height: 70,
      weight: 170,
      neck: 15,
      waist: 34,
      hip: 38,
    });
    expect(male.navyPercent).toBeCloseTo(17.43, 1);
    expect(male.armyOneSitePercent).toBeCloseTo(20.29, 1);
    expect(male.armyMaxLimit).toBe(22);
    expect(male.armyPasses).toBe(true);
    expect(male.targetFitnessWeight).toBeCloseTo(165.1, 0);

    const female = computeBodyFatSuite({
      gender: 'female',
      unit: 'imperial',
      age: 25,
      height: 65,
      weight: 140,
      neck: 13,
      waist: 28,
      hip: 38,
    });
    expect(female.navyPercent).toBeCloseTo(25.67, 1);
    expect(female.armyOneSitePercent).toBeCloseTo(24.31, 1);
    expect(female.armyMaxLimit).toBe(32);
    expect(female.armyPasses).toBe(true);
  });

  it('computes exact UTC chronological age across DST and Feb 29 leap years', () => {
    const dstSpan = computeExactAge('2025-03-01', '2025-04-01');
    expect(dstSpan && !('error' in dstSpan)).toBe(true);
    if (dstSpan && !('error' in dstSpan)) {
      expect(dstSpan.years).toBe(0);
      expect(dstSpan.months).toBe(1);
      expect(dstSpan.days).toBe(0);
      expect(dstSpan.totalDays).toBe(31);
    }

    const leapBday = computeExactAge('2000-02-29', '2025-02-28');
    expect(leapBday && !('error' in leapBday)).toBe(true);
    if (leapBday && !('error' in leapBday)) {
      expect(leapBday.years).toBe(24);
      expect(leapBday.bornWeekday).toBe('Tuesday');
      expect(leapBday.daysToBirthday).toBe(1);
      expect(leapBday.leapYearNote).toBeDefined();
    }
  });

  it('solves X is Y% of what number and multi-subject marks percentage', () => {
    const whole = computeWholeFromPartAndPercent(30, 15);
    expect('error' in whole).toBe(false);
    if (!('error' in whole)) {
      expect(whole.whole).toBeCloseTo(200, 6);
    }

    const marks = computeMarksPercentage([
      { obtained: 85, max: 100 },
      { obtained: 92, max: 100 },
      { obtained: 73, max: 100 },
    ]);
    expect('error' in marks).toBe(false);
    if (!('error' in marks)) {
      expect(marks.totalObtained).toBe(250);
      expect(marks.totalMax).toBe(300);
      expect(marks.percentage).toBeCloseTo(83.3333, 3);
    }
  });

  it('computes prorated rent across leap-year February, 30-day, 365-day, and zero rent', () => {
    const leap = computeProratedRent({
      monthlyRent: 2900,
      moveDateIso: '2024-02-15',
      moveType: 'move-in',
      method: 'actual',
    });
    expect('error' in leap).toBe(false);
    if (!('error' in leap)) {
      expect(leap.daysInMonth).toBe(29);
      expect(leap.proratedDays).toBe(15);
      expect(leap.dailyRate).toBeCloseTo(100, 6);
      expect(leap.amountDue).toBeCloseTo(1500, 2);
    }

    const nonLeapMoveOut = computeProratedRent({
      monthlyRent: 2800,
      moveDateIso: '2026-02-10',
      moveType: 'move-out',
      method: 'actual',
    });
    expect('error' in nonLeapMoveOut).toBe(false);
    if (!('error' in nonLeapMoveOut)) {
      expect(nonLeapMoveOut.daysInMonth).toBe(28);
      expect(nonLeapMoveOut.proratedDays).toBe(10);
      expect(nonLeapMoveOut.amountDue).toBeCloseTo(1000, 2);
    }

    const thirtyDay = computeProratedRent({
      monthlyRent: 2400,
      moveDateIso: '2026-03-14',
      moveType: 'move-in',
      method: '30-day',
    });
    expect('error' in thirtyDay).toBe(false);
    if (!('error' in thirtyDay)) {
      expect(thirtyDay.proratedDays).toBe(18);
      expect(thirtyDay.dailyRate).toBeCloseTo(80, 6);
      expect(thirtyDay.amountDue).toBeCloseTo(1440, 2);
    }

    const annual = computeProratedRent({
      monthlyRent: 0,
      moveDateIso: '2026-03-15',
      moveType: 'move-in',
      method: '365-day',
    });
    expect('error' in annual).toBe(false);
    if (!('error' in annual)) {
      expect(annual.amountDue).toBe(0);
    }
  });

  it('computes pre-tax vs post-tax tip comparison and receipt total back-calculation', () => {
    const cmp = computeTipTaxComparison({
      inputMode: 'subtotal',
      amount: 100,
      taxPercent: 10,
      tipPercent: 20,
      splitCount: 2,
    });
    expect('error' in cmp).toBe(false);
    if (!('error' in cmp)) {
      expect(cmp.subtotal).toBe(100);
      expect(cmp.taxAmount).toBe(10);
      expect(cmp.postTaxBill).toBe(110);
      expect(cmp.preTaxTip).toBe(20);
      expect(cmp.postTaxTip).toBe(22);
      expect(cmp.savingsAmount).toBe(2);
      expect(cmp.preTaxGrandTotal).toBe(130);
      expect(cmp.preTaxPerPerson).toBe(65);
    }

    const fromTotal = computeTipTaxComparison({
      inputMode: 'total',
      amount: 110,
      taxPercent: 10,
      tipPercent: 15,
      splitCount: 1,
    });
    expect('error' in fromTotal).toBe(false);
    if (!('error' in fromTotal)) {
      expect(fromTotal.subtotal).toBe(100);
      expect(fromTotal.preTaxTip).toBe(15);
      expect(fromTotal.postTaxTip).toBe(16.5);
      expect(fromTotal.savingsAmount).toBe(1.5);
    }
  });

  it('recovers original pre-tip bill and tip dollars from final paid receipt', () => {
    const simple = computeOriginalBillFromTip({ finalTotal: 120, tipPercent: 20, taxPercent: 0 });
    expect('error' in simple).toBe(false);
    if (!('error' in simple)) {
      expect(simple.preTipBill).toBeCloseTo(100, 4);
      expect(simple.tipAmount).toBeCloseTo(20, 4);
    }

    const withTax = computeOriginalBillFromTip({ finalTotal: 128, tipPercent: 20, taxPercent: 8 });
    expect('error' in withTax).toBe(false);
    if (!('error' in withTax)) {
      expect(withTax.preTaxSubtotal).toBeCloseTo(100, 4);
      expect(withTax.taxAmount).toBeCloseTo(8, 4);
      expect(withTax.preTipBill).toBeCloseTo(108, 4);
      expect(withTax.tipAmount).toBeCloseTo(20, 4);
    }
  });

  it('computes server tip-out payouts across both tips and sales bases', () => {
    const byTips = computeTipOutPool({
      shiftTips: 200,
      grossSales: 1000,
      basis: 'tips',
      roles: [
        { name: 'Bartender', percent: 10 },
        { name: 'Busser', percent: 15 },
        { name: 'Food Runner', percent: 5 },
      ],
    });
    expect('error' in byTips).toBe(false);
    if (!('error' in byTips)) {
      expect(byTips.totalTipOut).toBe(60);
      expect(byTips.netTakeHome).toBe(140);
      expect(byTips.exceedsTips).toBe(false);
    }

    const bySales = computeTipOutPool({
      shiftTips: 200,
      grossSales: 1000,
      basis: 'sales',
      roles: [{ name: 'Bartender', percent: 3 }],
    });
    expect('error' in bySales).toBe(false);
    if (!('error' in bySales)) {
      expect(bySales.totalTipOut).toBe(30);
      expect(bySales.netTakeHome).toBe(170);
    }
  });
});
