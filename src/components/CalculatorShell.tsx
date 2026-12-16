import { useState, useMemo, useEffect, useRef } from 'preact/hooks';
import {
  computeReversePercentage,
  computeWholeFromPartAndPercent,
  computeMarksPercentage,
  computeStackedDiscount,
  computeReverseTip,
  computeReverseDiscount,
  computeExactAge,
  computeAgeDifference,
  computeProratedRent,
  computeTipTaxComparison,
  computeOriginalBillFromTip,
  computeTipOutPool,
  type ProrationMethod,
} from '../utils/calculator-math';
import BirthYearCalculator from './BirthYearCalculator';
import { CopyResultButton, WorkspaceChrome } from './CalculatorWorkspaceBar';

interface CalculatorShellProps {
  toolId: string;
  toolName: string;
}

export default function CalculatorShell({ toolId, toolName: _toolName }: CalculatorShellProps) {
  // Percentage Calculator State
  const [percMode, setPercMode] = useState<'calc' | 'isWhat' | 'wholeOf' | 'change' | 'difference' | 'reverse' | 'marks'>('calc');
  const [pVal1, setPVal1] = useState<string>('15');
  const [pVal2, setPVal2] = useState<string>('250');
  const [revDirection, setRevDirection] = useState<'decrease' | 'increase'>('decrease');
  const [marksSubjects, setMarksSubjects] = useState([
    { id: 's1', name: 'Subject 1', obtained: '85', max: '100' },
    { id: 's2', name: 'Subject 2', obtained: '92', max: '100' },
    { id: 's3', name: 'Subject 3', obtained: '78', max: '100' },
    { id: 's4', name: 'Subject 4', obtained: '88', max: '100' },
    { id: 's5', name: 'Subject 5', obtained: '90', max: '100' },
  ]);

  // Age Calculator State
  const todayIso = new Date().toISOString().split('T')[0];
  const [birthDate, setBirthDate] = useState<string>('1998-05-15');
  const [targetDate, setTargetDate] = useState<string>(todayIso);
  const [ageMode, setAgeMode] = useState<'dob' | 'year' | 'difference'>('dob');
  const [ageSecondDob, setAgeSecondDob] = useState<string>('1995-08-22');

  // Discount Calculator State
  const [origPrice, setOrigPrice] = useState<string>('80');
  const [discountPercent, setDiscountPercent] = useState<string>('20');
  const [extraDiscountPercent, setExtraDiscountPercent] = useState<string>('0');
  const [salesTaxPercent, setSalesTaxPercent] = useState<string>('0');
  const [discMode, setDiscMode] = useState<'sale' | 'find-pct' | 'find-original'>('sale');
  const [discCurrency, setDiscCurrency] = useState<string>('$');
  const [discAltVal1, setDiscAltVal1] = useState<string>('100');
  const [discAltVal2, setDiscAltVal2] = useState<string>('72');

  // Tip Calculator State
  const [tipCurrency, setTipCurrency] = useState<string>('$');
  const [tipMode, setTipMode] = useState<'standard' | 'reverse' | 'tip-out'>('standard');
  const [tipServicePreset, setTipServicePreset] = useState<'restaurant' | 'salon' | 'tattoo' | 'delivery' | 'nails' | 'catering'>('restaurant');
  const [tipRevSubMode, setTipRevSubMode] = useState<'find-pct' | 'find-bill'>('find-pct');
  const [tipRevTotal, setTipRevTotal] = useState<string>('78');
  const [tipRevFinalTotal, setTipRevFinalTotal] = useState<string>('102.40');
  const [tipRevTipPct, setTipRevTipPct] = useState<string>('20');
  const [tipRevTaxPct, setTipRevTaxPct] = useState<string>('8');
  const [billAmount, setBillAmount] = useState<string>('65');
  const [tipRate, setTipRate] = useState<string>('18');
  const [splitCount, setSplitCount] = useState<string>('2');
  const [tipTaxPercent, setTipTaxPercent] = useState<string>('0');
  const [tipTaxMode, setTipTaxMode] = useState<'percent' | 'dollar'>('percent');
  const [tipPreTax, setTipPreTax] = useState<boolean>(true);
  const [tipRounding, setTipRounding] = useState<'none' | 'round-total' | 'round-person'>('none');
  const [tipCopied, setTipCopied] = useState<boolean>(false);
  const [shiftTips, setShiftTips] = useState<string>('240');
  const [grossSales, setGrossSales] = useState<string>('1200');
  const [tipOutBasis, setTipOutBasis] = useState<'tips' | 'sales'>('tips');
  const [tipOutRoles, setTipOutRoles] = useState<Array<{ id: string; name: string; percent: string }>>([
    { id: 'r1', name: 'Bartender', percent: '10' },
    { id: 'r2', name: 'Busser / Barback', percent: '15' },
    { id: 'r3', name: 'Food Runner / Expo', percent: '5' },
  ]);

  // Prorated Rent Calculator State
  const [rentAmount, setRentAmount] = useState<string>('2400');
  const [rentCurrency, setRentCurrency] = useState<'USD' | 'CAD'>('USD');
  const [rentMoveDate, setRentMoveDate] = useState<string>('2026-03-14');
  const [rentMoveType, setRentMoveType] = useState<'move-in' | 'move-out'>('move-in');
  const [rentMethod, setRentMethod] = useState<ProrationMethod>('actual');
  const [rentCustomDays, setRentCustomDays] = useState<string>('');
  const [rentSummaryCopied, setRentSummaryCopied] = useState<boolean>(false);

  // Tip Calculator Before vs After Tax State
  const [preTipInputMode, setPreTipInputMode] = useState<'subtotal' | 'total'>('subtotal');
  const [preTipAmount, setPreTipAmount] = useState<string>('100');
  const [preTipTaxRate, setPreTipTaxRate] = useState<string>('8.875');
  const [preTipRate, setPreTipRate] = useState<string>('18');
  const [preTipSplit, setPreTipSplit] = useState<string>('2');
  const [preTipBasis, setPreTipBasis] = useState<'pre' | 'post'>('pre');

  const rentResult = useMemo(() => {
    const base = computeProratedRent({
      monthlyRent: parseFloat(rentAmount),
      moveDateIso: rentMoveDate,
      moveType: rentMoveType,
      method: rentMethod,
    });
    if ('error' in base) return base;
    const overrideDays = parseInt(rentCustomDays, 10);
    if (rentCustomDays.trim() !== '' && Number.isFinite(overrideDays) && overrideDays >= 0) {
      const clampedDays = Math.min(365, overrideDays);
      const due = Math.round((base.dailyRate * clampedDays + Number.EPSILON) * 100) / 100;
      return {
        ...base,
        proratedDays: clampedDays,
        amountDue: due,
        formula: `${base.dailyRate.toFixed(2)}/day × ${clampedDays} days = ${due.toFixed(2)}`,
      };
    }
    return base;
  }, [rentAmount, rentMoveDate, rentMoveType, rentMethod, rentCustomDays]);

  const tipTaxCmpResult = useMemo(
    () =>
      computeTipTaxComparison({
        inputMode: preTipInputMode,
        amount: parseFloat(preTipAmount),
        taxPercent: parseFloat(preTipTaxRate || '0'),
        tipPercent: parseFloat(preTipRate || '0'),
        splitCount: parseInt(preTipSplit, 10) || 1,
      }),
    [preTipInputMode, preTipAmount, preTipTaxRate, preTipRate, preTipSplit]
  );

  const fmtUsdCad = (value: number, cur: 'USD' | 'CAD' = 'USD') =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: cur,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);

  const ageDiffResult = useMemo(
    () => computeAgeDifference(birthDate, ageSecondDob),
    [birthDate, ageSecondDob]
  );

  const tipRevResult = useMemo(
    () => computeReverseTip(parseFloat(billAmount), parseFloat(tipRevTotal)),
    [billAmount, tipRevTotal]
  );

  const tipRevBillResult = useMemo(
    () =>
      computeOriginalBillFromTip({
        finalTotal: parseFloat(tipRevFinalTotal),
        tipPercent: parseFloat(tipRevTipPct || '0'),
        taxPercent: parseFloat(tipRevTaxPct || '0'),
      }),
    [tipRevFinalTotal, tipRevTipPct, tipRevTaxPct]
  );

  const tipOutResult = useMemo(
    () =>
      computeTipOutPool({
        shiftTips: parseFloat(shiftTips),
        grossSales: parseFloat(grossSales),
        basis: tipOutBasis,
        roles: tipOutRoles.map((r) => ({ name: r.name, percent: parseFloat(r.percent || '0') })),
      }),
    [shiftTips, grossSales, tipOutBasis, tipOutRoles]
  );

  const discAltResult = useMemo(
    () =>
      discMode === 'sale'
        ? null
        : computeReverseDiscount(discMode, parseFloat(discAltVal1), parseFloat(discAltVal2)),
    [discMode, discAltVal1, discAltVal2]
  );

  // Percentage Calculations
  const percentageResult = useMemo(() => {
    if (percMode === 'marks') {
      const parsedRows = marksSubjects.map((r) => ({
        obtained: parseFloat(r.obtained),
        max: parseFloat(r.max),
      }));
      const out = computeMarksPercentage(parsedRows);
      if ('error' in out) return { main: out.error, formula: '' };
      return {
        main: `${out.percentage.toFixed(2)}%`,
        subLabel: `Total Marks Scored: ${out.totalObtained} out of ${out.totalMax}`,
        formula: out.formula,
      };
    }

    const v1 = parseFloat(pVal1);
    const v2 = parseFloat(pVal2);
    if (isNaN(v1) || isNaN(v2)) return null;

    if (percMode === 'calc') {
      const res = (v1 / 100) * v2;
      return {
        main: res.toLocaleString(undefined, { maximumFractionDigits: 4 }),
        formula: `${v1}% × ${v2} = (${v1} ÷ 100) × ${v2} = ${res.toLocaleString(undefined, { maximumFractionDigits: 4 })}`,
      };
    } else if (percMode === 'isWhat') {
      if (v2 === 0) return { main: 'Cannot divide by zero', formula: '' };
      const res = (v1 / v2) * 100;
      return {
        main: `${res.toLocaleString(undefined, { maximumFractionDigits: 4 })}%`,
        formula: `(${v1} ÷ ${v2}) × 100 = ${res.toLocaleString(undefined, { maximumFractionDigits: 4 })}%`,
      };
    } else if (percMode === 'wholeOf') {
      const out = computeWholeFromPartAndPercent(v1, v2);
      if ('error' in out) return { main: out.error, formula: '' };
      return {
        main: out.whole.toLocaleString(undefined, { maximumFractionDigits: 4 }),
        subLabel: `${v1} is ${v2}% of ${out.whole.toLocaleString(undefined, { maximumFractionDigits: 4 })}`,
        formula: out.formula,
      };
    } else if (percMode === 'difference') {
      if (v1 < 0 || v2 < 0) return { main: 'Enter two nonnegative measurements', formula: '' };
      const scale = Math.max(v1, v2);
      if (scale === 0) return { main: 'Undefined because both values are zero', formula: '' };
      const difference = 200 * (Math.abs(v1 - v2) / scale) / (v1 / scale + v2 / scale);
      const main = difference.toLocaleString(undefined, { maximumFractionDigits: 2 }) + '%';
      return { main, formula: `|${v1} − ${v2}| ÷ ((${v1} + ${v2}) ÷ 2) × 100 ≈ ${main}` };
    } else if (percMode === 'reverse') {
      const out = computeReversePercentage(v1, v2, revDirection);
      if ('error' in out) return { main: out.error, formula: '' };
      return {
        main: out.originalValue.toLocaleString(undefined, { maximumFractionDigits: 4 }),
        formula: out.formula,
        subLabel: `${revDirection === 'decrease' ? 'Discount saved' : 'Tax / increase added'}: ${out.difference.toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
      };
    } else {
      if (v1 === 0) return { main: 'Cannot compute change from zero', formula: '' };
      const diff = v2 - v1;
      const denom = Math.abs(v1);
      const res = (diff / denom) * 100;
      const direction = res >= 0 ? 'increase' : 'decrease';
      const signedDiff = `${diff >= 0 ? '+' : ''}${diff.toLocaleString(undefined, { maximumFractionDigits: 4 })}`;
      const ratio = (diff / denom).toLocaleString(undefined, { maximumFractionDigits: 4 });
      return {
        main: `${Math.abs(res).toLocaleString(undefined, { maximumFractionDigits: 2 })}% ${direction}`,
        subLabel: `Step 1: Diff = ${signedDiff} · Step 2: Ratio = ${ratio} · Step 3: ×100 = ${res >= 0 ? '+' : ''}${res.toLocaleString(undefined, { maximumFractionDigits: 2 })}%`,
        formula: `((${v2} − ${v1}) ÷ ${v1 < 0 ? `|${v1}|` : v1}) × 100 = ${res.toLocaleString(undefined, { maximumFractionDigits: 4 })}%`,
      };
    }
  }, [percMode, pVal1, pVal2, revDirection, marksSubjects]);

  // Age Calculations (Strict UTC + Leap Year boundary handling)
  const ageResult = useMemo(() => computeExactAge(birthDate, targetDate), [birthDate, targetDate]);

  // Discount Calculations
  const discountResult = useMemo(
    () =>
      computeStackedDiscount(
        parseFloat(origPrice),
        parseFloat(discountPercent),
        parseFloat(extraDiscountPercent || '0'),
        parseFloat(salesTaxPercent || '0')
      ),
    [origPrice, discountPercent, extraDiscountPercent, salesTaxPercent]
  );

  // Tip Calculations
  const tipResult = useMemo(() => {
    const bill = parseFloat(billAmount);
    const rate = parseFloat(tipRate);
    const rawCount = Number(splitCount);
    const taxInput = Number(tipTaxPercent || '0');
    if (
      !Number.isFinite(bill) ||
      !Number.isFinite(rate) ||
      !Number.isFinite(taxInput) ||
      bill < 0 ||
      rate < 0 ||
      taxInput < 0 ||
      !Number.isSafeInteger(rawCount) ||
      rawCount < 1
    ) {
      return null;
    }
    const count = Math.min(50, rawCount);

    const cents = (amount: number) => Math.round((amount + Number.EPSILON) * 100);
    const money = (amountInCents: number) => (amountInCents / 100).toFixed(2);
    const billCents = cents(bill);
    const taxCents = tipTaxMode === 'dollar' ? cents(taxInput) : cents((billCents / 100) * (taxInput / 100));
    const baseForTip = tipPreTax ? billCents : billCents + taxCents;
    let tipCents = cents((baseForTip / 100) * (rate / 100));
    let totalCents = billCents + taxCents + tipCents;
    if (tipRounding === 'round-total') totalCents = Math.ceil(totalCents / 100) * 100;
    if (tipRounding === 'round-person') totalCents = Math.ceil(totalCents / count / 100) * 100 * count;
    if (!Number.isSafeInteger(totalCents)) return null;
    tipCents = totalCents - billCents - taxCents;

    const preTaxOnlyCents = cents((billCents / 100) * (rate / 100));
    const postTaxOnlyCents = cents(((billCents + taxCents) / 100) * (rate / 100));
    const preTaxSavings = money(Math.max(0, postTaxOnlyCents - preTaxOnlyCents));

    const lowerShare = Math.floor(totalCents / count);
    const higherCount = totalCents % count;
    const lowerCount = count - higherCount;
    const group = (size: number, share: number) =>
      size + (size === 1 ? ' guest pays ' : ' guests pay ') + tipCurrency + money(share);
    const allocation = higherCount
      ? group(lowerCount, lowerShare) + ' and ' + group(higherCount, lowerShare + 1) + '.'
      : '';
    const perPersonTip = tipCents / count / 100;
    const perPersonFoodAndTax = (billCents + taxCents) / count / 100;

    return {
      bill: money(billCents),
      taxAmount: money(taxCents),
      tip: money(tipCents),
      total: money(totalCents),
      preTaxSavings,
      allocation,
      perPersonTotal: money(lowerShare),
      perPersonTip: perPersonTip.toFixed(2),
      perPersonFoodAndTax: perPersonFoodAndTax.toFixed(2),
      effectiveTipPercent: billCents > 0 ? ((tipCents / billCents) * 100).toFixed(1) : rate.toFixed(1),
      comparisons: ['15', '18', '20', '25']
        .filter((r) => r !== tipRate)
        .map((r) => {
          const cmpTip = cents((baseForTip / 100) * (Number(r) / 100));
          const cmpTot = billCents + taxCents + cmpTip;
          return {
            rate: r,
            tip: money(cmpTip),
            total: money(cmpTot),
            perPerson: money(Math.round(cmpTot / count)),
          };
        }),
    };
  }, [billAmount, tipRate, splitCount, tipTaxPercent, tipTaxMode, tipPreTax, tipRounding, tipCurrency]);

  const handleCopyTipSummary = () => {
    if (!tipResult) return;
    const count = parseInt(splitCount, 10) || 1;
    const summary = [
      'Restaurant Bill Split Summary:',
      `- Food Subtotal: ${tipCurrency}${tipResult.bill}`,
      parseFloat(tipResult.taxAmount) > 0 ? `- Tax: ${tipCurrency}${tipResult.taxAmount}` : null,
      `- Gratuity (${tipRate}%): ${tipCurrency}${tipResult.tip}`,
      `- Grand Total: ${tipCurrency}${tipResult.total}`,
      tipResult.allocation ||
        `- Split between ${count} guests: ${tipCurrency}${tipResult.perPersonTotal} each (${tipCurrency}${tipResult.perPersonTip} tip/person)`,
      `Calculated via ZixTool (https://zixtool.online/${toolId}/)`,
    ]
      .filter(Boolean)
      .join('\n');

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(summary);
      setTipCopied(true);
      setTimeout(() => setTipCopied(false), 2200);
    }
  };

  const [shareCopied, setShareCopied] = useState<boolean>(false);
  const urlHydratedRef = useRef<boolean>(false);

  const isShareableTool = [
    'tip-calculator',
    'percentage-calculator',
    'age-calculator',
    'discount-calculator',
    'prorated-rent-calculator',
    'tip-calculator-before-tax',
  ].includes(toolId);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.search) return;
    const p = new URLSearchParams(window.location.search);
    const numOk = (v: string | null) => v !== null && /^-?\d+(?:\.\d+)?$/.test(v.trim());
    const dateOk = (v: string | null) => v !== null && /^\d{4}-\d{2}-\d{2}$/.test(v.trim());
    const currencies = ['$', 'CA$', 'A$', '€', '£', '₹', 'zł'];

    if (toolId === 'tip-calculator') {
      if (p.get('m') === 'reverse' || p.get('m') === 'tip-out') setTipMode(p.get('m') as 'reverse' | 'tip-out');
      if (numOk(p.get('bill'))) setBillAmount(p.get('bill')!);
      if (numOk(p.get('rate'))) setTipRate(p.get('rate')!);
      if (numOk(p.get('split'))) setSplitCount(p.get('split')!);
      if (numOk(p.get('tax'))) setTipTaxPercent(p.get('tax')!);
      if (p.get('taxmode') === 'dollar') setTipTaxMode('dollar');
      if (p.get('pre') === '0') setTipPreTax(false);
      if (p.get('cur') && currencies.includes(p.get('cur')!)) setTipCurrency(p.get('cur')!);
    } else if (toolId === 'percentage-calculator') {
      const m = p.get('m');
      if (m && ['calc', 'isWhat', 'wholeOf', 'change', 'difference', 'reverse', 'marks'].includes(m)) {
        setPercMode(m as typeof percMode);
      }
      if (numOk(p.get('p1'))) setPVal1(p.get('p1')!);
      if (numOk(p.get('p2'))) setPVal2(p.get('p2')!);
    } else if (toolId === 'age-calculator') {
      if (p.get('m') === 'difference') setAgeMode('difference');
      if (p.get('m') === 'year') setAgeMode('year');
      if (dateOk(p.get('dob'))) setBirthDate(p.get('dob')!);
      if (dateOk(p.get('to'))) setTargetDate(p.get('to')!);
      if (dateOk(p.get('dob2'))) setAgeSecondDob(p.get('dob2')!);
    } else if (toolId === 'discount-calculator') {
      if (numOk(p.get('price'))) setOrigPrice(p.get('price')!);
      if (numOk(p.get('disc'))) setDiscountPercent(p.get('disc')!);
      if (numOk(p.get('extra'))) setExtraDiscountPercent(p.get('extra')!);
      if (numOk(p.get('tax'))) setSalesTaxPercent(p.get('tax')!);
      if (p.get('cur') && ['$', 'CA$', 'A$', '€', '£', '₹'].includes(p.get('cur')!)) setDiscCurrency(p.get('cur')!);
    } else if (toolId === 'prorated-rent-calculator') {
      if (numOk(p.get('rent'))) setRentAmount(p.get('rent')!);
      if (dateOk(p.get('date'))) setRentMoveDate(p.get('date')!);
      if (p.get('type') === 'move-out') setRentMoveType('move-out');
      if (p.get('method') === '30-day' || p.get('method') === '365-day') setRentMethod(p.get('method') as ProrationMethod);
      if (p.get('cur') === 'CAD') setRentCurrency('CAD');
      if (numOk(p.get('days'))) setRentCustomDays(p.get('days')!);
    } else if (toolId === 'tip-calculator-before-tax') {
      if (p.get('mode') === 'total') setPreTipInputMode('total');
      if (numOk(p.get('bill'))) setPreTipAmount(p.get('bill')!);
      if (numOk(p.get('tax'))) setPreTipTaxRate(p.get('tax')!);
      if (numOk(p.get('rate'))) setPreTipRate(p.get('rate')!);
      if (numOk(p.get('split'))) setPreTipSplit(p.get('split')!);
      if (p.get('basis') === 'post') setPreTipBasis('post');
    }
  }, [toolId]);

  const buildShareParams = () => {
    const params = new URLSearchParams();
    if (toolId === 'tip-calculator') {
      if (tipMode !== 'standard') params.set('m', tipMode);
      params.set('bill', billAmount);
      params.set('rate', tipRate);
      params.set('split', splitCount);
      if (parseFloat(tipTaxPercent) > 0) params.set('tax', tipTaxPercent);
      if (tipTaxMode === 'dollar') params.set('taxmode', 'dollar');
      if (!tipPreTax) params.set('pre', '0');
      params.set('cur', tipCurrency);
    } else if (toolId === 'percentage-calculator') {
      params.set('m', percMode);
      params.set('p1', pVal1);
      params.set('p2', pVal2);
    } else if (toolId === 'age-calculator') {
      params.set('m', ageMode);
      params.set('dob', birthDate);
      if (ageMode === 'difference') params.set('dob2', ageSecondDob);
      else params.set('to', targetDate);
    } else if (toolId === 'discount-calculator') {
      params.set('price', origPrice);
      params.set('disc', discountPercent);
      if (parseFloat(extraDiscountPercent) > 0) params.set('extra', extraDiscountPercent);
      if (parseFloat(salesTaxPercent) > 0) params.set('tax', salesTaxPercent);
      params.set('cur', discCurrency);
    } else if (toolId === 'prorated-rent-calculator') {
      params.set('rent', rentAmount);
      params.set('date', rentMoveDate);
      params.set('type', rentMoveType);
      params.set('method', rentMethod);
      params.set('cur', rentCurrency);
      if (!('error' in rentResult)) params.set('days', String(rentResult.proratedDays));
    } else if (toolId === 'tip-calculator-before-tax') {
      params.set('mode', preTipInputMode);
      params.set('bill', preTipAmount);
      params.set('tax', preTipTaxRate);
      params.set('rate', preTipRate);
      params.set('split', preTipSplit);
      params.set('basis', preTipBasis);
    }
    return params;
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (toolId !== 'prorated-rent-calculator' && toolId !== 'tip-calculator-before-tax') return;
    if (!urlHydratedRef.current) {
      urlHydratedRef.current = true;
      return;
    }
    const params = buildShareParams();
    const qs = params.toString();
    if (qs) window.history.replaceState({}, '', `${window.location.pathname}?${qs}`);
  }, [
    toolId,
    rentAmount,
    rentMoveDate,
    rentMoveType,
    rentMethod,
    rentCurrency,
    rentCustomDays,
    preTipInputMode,
    preTipAmount,
    preTipTaxRate,
    preTipRate,
    preTipSplit,
    preTipBasis,
  ]);

  const handleCopyShareLink = () => {
    if (typeof window === 'undefined') return;
    const params = buildShareParams();
    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
    }
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2200);
  };

  return (
    <div class="calculator-shell bg-white border border-slate-200 rounded-xl p-5 sm:p-7 my-6">
      <WorkspaceChrome toolId={toolId} toolName={_toolName} />

      {/* Percentage Calculator */}
      {toolId === 'percentage-calculator' && (
        <div class="space-y-6">
          <div class="flex flex-wrap gap-2 border-b border-slate-200/80 pb-4">
            <button
              type="button"
              onClick={() => setPercMode('calc')}
              class={`px-4 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                percMode === 'calc' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              What is X% of Y?
            </button>
            <button
              type="button"
              onClick={() => setPercMode('isWhat')}
              class={`px-4 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                percMode === 'isWhat' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              X is what % of Y?
            </button>
            <button
              type="button"
              aria-pressed={percMode === 'wholeOf'}
              onClick={() => setPercMode('wholeOf')}
              class={`px-4 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                percMode === 'wholeOf' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              X is Y% of what?
            </button>
            <button
              type="button"
              onClick={() => setPercMode('change')}
              class={`px-4 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                percMode === 'change' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              % Increase / Decrease
            </button>
            <button
              type="button"
              aria-pressed={percMode === 'difference'}
              onClick={() => setPercMode('difference')}
              class={`px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer ${
                percMode === 'difference' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Percentage difference
            </button>
            <button
              type="button"
              aria-pressed={percMode === 'reverse'}
              onClick={() => setPercMode('reverse')}
              class={`px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer ${
                percMode === 'reverse' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Reverse %
            </button>
            <button
              type="button"
              aria-pressed={percMode === 'marks'}
              onClick={() => setPercMode('marks')}
              class={`px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer ${
                percMode === 'marks' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Marks / Exam %
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            {percMode === 'calc' && (
              <>
                <div class="space-y-1.5">
                  <label for="perc-pct-input" class="block text-xs font-bold text-slate-700">Percentage (%)</label>
                  <input
                    id="perc-pct-input"
                    type="number"
                    value={pVal1}
                    onInput={(e) => setPVal1((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-base sm:text-lg font-bold"
                    placeholder="e.g. 15"
                  />
                  <div class="flex flex-wrap gap-1 pt-1">
                    {['5', '10', '15', '20', '25', '30', '50', '75'].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setPVal1(pct)}
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition cursor-pointer ${
                          pVal1 === pct
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
                <div class="space-y-1.5">
                  <label for="perc-base-input" class="block text-xs font-bold text-slate-700">Of Number (Base Value)</label>
                  <input
                    id="perc-base-input"
                    type="number"
                    value={pVal2}
                    onInput={(e) => setPVal2((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-base sm:text-lg font-bold"
                    placeholder="e.g. 250"
                  />
                  <div class="flex flex-wrap gap-1 pt-1">
                    {['50', '100', '250', '500', '1000', '5000'].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPVal2(num)}
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition cursor-pointer ${
                          pVal2 === num
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {percMode === 'isWhat' && (
              <>
                <div class="space-y-1.5">
                  <label for="perc-iswhat-num" class="block text-xs font-bold text-slate-700">Number X (Numerator)</label>
                  <input
                    id="perc-iswhat-num"
                    type="number"
                    value={pVal1}
                    onInput={(e) => setPVal1((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-base sm:text-lg font-bold"
                    placeholder="e.g. 35"
                  />
                  <div class="flex flex-wrap gap-1 pt-1">
                    {['10', '25', '35', '50', '75', '100'].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPVal1(num)}
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition cursor-pointer ${
                          pVal1 === num
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
                <div class="space-y-1.5">
                  <label for="perc-iswhat-den" class="block text-xs font-bold text-slate-700">Is what % of Number Y (Denominator)</label>
                  <input
                    id="perc-iswhat-den"
                    type="number"
                    value={pVal2}
                    onInput={(e) => setPVal2((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-base sm:text-lg font-bold"
                    placeholder="e.g. 140"
                  />
                  <div class="flex flex-wrap gap-1 pt-1">
                    {['50', '100', '140', '200', '500', '1000'].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPVal2(num)}
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition cursor-pointer ${
                          pVal2 === num
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {(percMode === 'change' || percMode === 'difference') && (
              <>
                <div class="space-y-1.5">
                  <label for="percentage-first" class="block text-xs font-bold text-slate-700">
                    {percMode === 'difference' ? 'First measurement' : 'Initial Value (From)'}
                  </label>
                  <input
                    id="percentage-first"
                    type="number"
                    value={pVal1}
                    onInput={(e) => setPVal1((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-base sm:text-lg font-bold"
                    placeholder="e.g. 100"
                  />
                  <div class="flex flex-wrap gap-1 pt-1">
                    {['50', '100', '200', '500'].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPVal1(num)}
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition cursor-pointer ${
                          pVal1 === num
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
                <div class="space-y-1.5">
                  <label for="percentage-second" class="block text-xs font-bold text-slate-700">
                    {percMode === 'difference' ? 'Second measurement' : 'Final Value (To)'}
                  </label>
                  <input
                    id="percentage-second"
                    type="number"
                    value={pVal2}
                    onInput={(e) => setPVal2((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-base sm:text-lg font-bold"
                    placeholder="e.g. 125"
                  />
                  <div class="flex flex-wrap gap-1 pt-1">
                    {['75', '125', '150', '250', '500'].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPVal2(num)}
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition cursor-pointer ${
                          pVal2 === num
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {percMode === 'wholeOf' && (
              <>
                <div class="space-y-1.5">
                  <label for="whole-part" class="block text-xs font-bold text-slate-700">Part Number (X)</label>
                  <input
                    id="whole-part"
                    type="number"
                    value={pVal1}
                    onInput={(e) => setPVal1((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-base sm:text-lg font-bold"
                    placeholder="e.g. 30"
                  />
                </div>
                <div class="space-y-1.5">
                  <label for="whole-pct" class="block text-xs font-bold text-slate-700">Equals Percentage (Y%)</label>
                  <input
                    id="whole-pct"
                    type="number"
                    value={pVal2}
                    onInput={(e) => setPVal2((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-base sm:text-lg font-bold"
                    placeholder="e.g. 15"
                  />
                </div>
              </>
            )}

            {percMode === 'marks' && (
              <div class="sm:col-span-2 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="text-xs font-bold text-slate-700">Subject Marks Breakdown</span>
                  <button
                    type="button"
                    onClick={() =>
                      setMarksSubjects((prev) => [
                        ...prev,
                        { id: `s-${Date.now()}`, name: `Subject ${prev.length + 1}`, obtained: '80', max: '100' },
                      ])
                    }
                    class="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 text-xs font-semibold cursor-pointer"
                  >
                    + Add Subject
                  </button>
                </div>
                <div class="space-y-2">
                  {marksSubjects.map((row, idx) => (
                    <div key={row.id} class="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        aria-label={`Subject ${idx + 1} name`}
                        value={row.name}
                        onInput={(e) =>
                          setMarksSubjects((prev) =>
                            prev.map((r) => (r.id === row.id ? { ...r, name: (e.target as HTMLInputElement).value } : r))
                          )
                        }
                        class="col-span-5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium"
                        placeholder={`Subject ${idx + 1}`}
                      />
                      <input
                        type="number"
                        min="0"
                        aria-label={`${row.name} obtained marks`}
                        value={row.obtained}
                        onInput={(e) =>
                          setMarksSubjects((prev) =>
                            prev.map((r) => (r.id === row.id ? { ...r, obtained: (e.target as HTMLInputElement).value } : r))
                          )
                        }
                        class="col-span-3 px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs font-bold"
                        placeholder="Scored"
                      />
                      <input
                        type="number"
                        min="1"
                        aria-label={`${row.name} maximum marks`}
                        value={row.max}
                        onInput={(e) =>
                          setMarksSubjects((prev) =>
                            prev.map((r) => (r.id === row.id ? { ...r, max: (e.target as HTMLInputElement).value } : r))
                          )
                        }
                        class="col-span-3 px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs"
                        placeholder="Out of"
                      />
                      <div class="col-span-1 text-right">
                        {marksSubjects.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setMarksSubjects((prev) => prev.filter((r) => r.id !== row.id))}
                            class="px-2 py-1 text-xs text-slate-400 hover:text-rose-600 cursor-pointer"
                            aria-label={`Remove ${row.name}`}
                          >
                            &times;
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {percMode === 'reverse' && (
              <>
                <div class="sm:col-span-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setRevDirection('decrease')}
                    class={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition cursor-pointer ${
                      revDirection === 'decrease'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    After Discount / Decrease (-%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRevDirection('increase')}
                    class={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition cursor-pointer ${
                      revDirection === 'increase'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    After Tax / Increase (+%)
                  </button>
                </div>
                <div class="space-y-1.5">
                  <label for="reverse-final" class="block text-xs font-bold text-slate-700">Final Value (After %)</label>
                  <input
                    id="reverse-final"
                    type="number"
                    value={pVal1}
                    onInput={(e) => setPVal1((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-base sm:text-lg font-bold"
                    placeholder="e.g. 80"
                  />
                </div>
                <div class="space-y-1.5">
                  <label for="reverse-pct" class="block text-xs font-bold text-slate-700">
                    {revDirection === 'decrease' ? 'Discount Applied (%)' : 'Increase / Tax Applied (%)'}
                  </label>
                  <input
                    id="reverse-pct"
                    type="number"
                    min="0"
                    value={pVal2}
                    onInput={(e) => setPVal2((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-base sm:text-lg font-bold"
                    placeholder="e.g. 20"
                  />
                  <div class="flex flex-wrap gap-1 pt-1">
                    {['5', '8', '10', '13', '15', '20', '25', '30'].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setPVal2(pct)}
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition cursor-pointer ${
                          pVal2 === pct
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {percentageResult && (
            <div class="mt-6 p-5 sm:p-6 bg-slate-50 border border-slate-200 border-l-4 border-l-emerald-700 rounded-xl">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <span class="text-[11px] uppercase font-bold tracking-wider text-emerald-800">
                    {percMode === 'reverse' ? 'Original Value Before Percentage' : 'Calculation Result'}
                  </span>
                  <div class="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight tabular-nums mt-1 mb-2">
                    {percentageResult.main}
                  </div>
                </div>
                <CopyResultButton value={percentageResult.main} />
              </div>
              {'subLabel' in percentageResult && percentageResult.subLabel && (
                <div class="text-xs font-semibold text-emerald-800 mb-2">{percentageResult.subLabel}</div>
              )}
              {percentageResult.formula && (
                <div class="text-xs font-mono text-slate-800 bg-white border border-slate-200 px-3 py-1.5 rounded-lg inline-block">
                  Formula: {percentageResult.formula}
                </div>
              )}
              {percMode === 'calc' && Number.isFinite(parseFloat(pVal2)) && (
                <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4 pt-3.5 border-t border-slate-200 text-xs">
                  {[10, 15, 20, 25, 50].map((pct) => (
                    <div key={pct} class="bg-white px-3 py-2 rounded-lg border border-slate-200">
                      <span class="text-2xs font-bold text-slate-500 block">{pct}% of {pVal2}</span>
                      <span class="font-mono font-bold text-slate-900">
                        {((pct / 100) * parseFloat(pVal2)).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Age Calculator */}
      {toolId === 'age-calculator' && (
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3.5">
            <div class="inline-flex flex-wrap p-1 rounded-xl bg-slate-100/90 border border-slate-200/70 gap-1">
              <button
                type="button"
                onClick={() => setAgeMode('dob')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  ageMode === 'dob' ? 'bg-white text-emerald-800 shadow-xs ring-1 ring-slate-950/[0.06]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Exact Date of Birth
              </button>
              <button
                type="button"
                onClick={() => setAgeMode('year')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  ageMode === 'year' ? 'bg-white text-emerald-800 shadow-xs ring-1 ring-slate-950/[0.06]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Age in Any Year
              </button>
              <button
                type="button"
                onClick={() => setAgeMode('difference')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  ageMode === 'difference' ? 'bg-white text-emerald-800 shadow-xs ring-1 ring-slate-950/[0.06]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Age Difference Between Two People
              </button>
            </div>
            <button
              type="button"
              onClick={() => setAgeMode('year')}
              class="text-xs sm:text-sm font-semibold text-emerald-800 hover:text-emerald-700 underline underline-offset-2 cursor-pointer"
            >
              Only know the birth year?
            </button>
          </div>

          {ageMode === 'year' ? (
            <BirthYearCalculator />
          ) : ageMode === 'dob' ? (
            <>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label for="age-dob-input" class="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
                  <input
                    id="age-dob-input"
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
                  />
                </div>
                <div>
                  <label for="age-target-input" class="block text-xs font-semibold text-slate-700 mb-1">Age as of Date</label>
                  <input
                    id="age-target-input"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
                  />
                </div>
              </div>

              {ageResult && 'error' in ageResult && <p role="status">{ageResult.error}</p>}
              {ageResult && !('error' in ageResult) && (
                <div class="p-6 bg-emerald-50/70 border border-emerald-200/80 rounded-xl space-y-4">
                  <div>
                    <span class="text-xs uppercase font-bold tracking-wider text-emerald-700">Exact Chronological Age</span>
                    <div class="text-2xl sm:text-3xl font-extrabold text-emerald-950 mt-1">
                      {ageResult.years} years, {ageResult.months} months, {ageResult.days} days
                    </div>
                  </div>
                  <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-emerald-200/60 text-sm">
                    <div class="bg-white/80 p-3 rounded-lg">
                      <div class="text-xs text-slate-500">Total Months</div>
                      <div class="font-bold text-slate-900">{ageResult.totalMonths.toLocaleString()}</div>
                    </div>
                    <div class="bg-white/80 p-3 rounded-lg">
                      <div class="text-xs text-slate-500">Total Weeks</div>
                      <div class="font-bold text-slate-900">{ageResult.totalWeeks.toLocaleString()}</div>
                    </div>
                    <div class="bg-white/80 p-3 rounded-lg">
                      <div class="text-xs text-slate-500">Total Days</div>
                      <div class="font-bold text-slate-900">{ageResult.totalDays.toLocaleString()}</div>
                    </div>
                    <div class="bg-white/80 p-3 rounded-lg">
                      <div class="text-xs text-slate-500">Total Hours ({ageResult.totalMinutes.toLocaleString()} min)</div>
                      <div class="font-bold text-slate-900">{ageResult.totalHours.toLocaleString()}</div>
                    </div>
                    <div class="bg-white/80 p-3 rounded-lg">
                      <div class="text-xs text-slate-500">Born on a</div>
                      <div class="font-bold text-slate-900">{ageResult.bornWeekday}</div>
                    </div>
                    <div class="bg-white/80 p-3 rounded-lg">
                      <div class="text-xs text-slate-500">Next Birthday (Turns {ageResult.years + 1})</div>
                      <div class="font-bold text-emerald-700">In {ageResult.daysToBirthday} days</div>
                    </div>
                  </div>
                  <div class="text-xs text-emerald-900/90 bg-white/70 px-3.5 py-2 rounded-lg border border-emerald-200/60 flex flex-wrap justify-between gap-2">
                    <span>Next Milestone: <strong>{ageResult.nextMilestone.label}</strong></span>
                    <span class="font-mono font-semibold">{ageResult.nextMilestone.dateIso}</span>
                  </div>
                  {ageResult.leapYearNote && (
                    <p class="text-xs text-emerald-900 bg-white/80 px-3.5 py-2 rounded-lg border border-emerald-200/60">
                      {ageResult.leapYearNote}
                    </p>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label for="age-diff-dob1" class="block text-xs font-semibold text-slate-700 mb-1">Person 1 Date of Birth</label>
                  <input
                    id="age-diff-dob1"
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 font-medium"
                  />
                </div>
                <div>
                  <label for="age-diff-dob2" class="block text-xs font-semibold text-slate-700 mb-1">Person 2 Date of Birth</label>
                  <input
                    id="age-diff-dob2"
                    type="date"
                    value={ageSecondDob}
                    onChange={(e) => setAgeSecondDob((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 font-medium"
                  />
                </div>
              </div>
              {ageDiffResult && (
                <div class="p-6 bg-emerald-50/70 border border-emerald-200/80 rounded-xl space-y-3">
                  <span class="text-xs uppercase font-bold tracking-wider text-emerald-700">{ageDiffResult.olderLabel}</span>
                  <div class="text-2xl sm:text-3xl font-extrabold text-emerald-950">
                    {ageDiffResult.years} years, {ageDiffResult.months} months, {ageDiffResult.days} days
                  </div>
                  <div class="text-xs text-slate-600 font-mono">
                    Total calendar gap: {ageDiffResult.totalDays.toLocaleString()} days
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {toolId === 'age-calculator' && ageMode !== 'year' && <BirthYearCalculator />}

      {/* Discount Calculator */}
      {toolId === 'discount-calculator' && (
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDiscMode('sale')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition cursor-pointer ${
                  discMode === 'sale' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Sale Price &amp; Stacked Coupons
              </button>
              <button
                type="button"
                onClick={() => { setDiscMode('find-pct'); setDiscAltVal1('100'); setDiscAltVal2('72'); }}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition cursor-pointer ${
                  discMode === 'find-pct' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Find % Off
              </button>
              <button
                type="button"
                onClick={() => { setDiscMode('find-original'); setDiscAltVal1('80'); setDiscAltVal2('20'); }}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition cursor-pointer ${
                  discMode === 'find-original' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Reverse Original Price
              </button>
            </div>
            <select
              aria-label="Discount Currency"
              value={discCurrency}
              onChange={(e) => setDiscCurrency((e.target as HTMLSelectElement).value)}
              class="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800"
            >
              <option value="$">$ USD</option>
              <option value="CA$">CA$ CAD</option>
              <option value="A$">A$ AUD</option>
              <option value="£">£ GBP</option>
              <option value="€">€ EUR</option>
              <option value="₹">₹ INR</option>
            </select>
          </div>

          {discMode === 'sale' ? (
            <>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label for="disc-orig-price" class="block text-xs font-semibold text-slate-700 mb-1">Original Price ({discCurrency})</label>
                  <input
                    id="disc-orig-price"
                    type="number"
                    value={origPrice}
                    onInput={(e) => setOrigPrice((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-lg"
                    placeholder="100"
                  />
                </div>
                <div>
                  <label for="disc-pct-input" class="block text-xs font-semibold text-slate-700 mb-1">Discount (%)</label>
                  <input
                    id="disc-pct-input"
                    type="number"
                    value={discountPercent}
                    onInput={(e) => setDiscountPercent((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-lg"
                    placeholder="20"
                  />
                  <div class="flex flex-wrap gap-1 mt-1.5">
                    {['10', '15', '20', '25', '30', '50'].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDiscountPercent(d)}
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition cursor-pointer ${
                          discountPercent === d
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                        }`}
                      >
                        {d}%
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label for="disc-extra-pct" class="block text-xs font-semibold text-slate-700 mb-1">Extra Stacked Discount (%)</label>
                  <input
                    id="disc-extra-pct"
                    type="number"
                    min="0"
                    max="100"
                    value={extraDiscountPercent}
                    onInput={(e) => setExtraDiscountPercent((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-lg"
                    placeholder="0"
                  />
                  <span class="text-2xs text-slate-500 mt-1 block">Optional extra coupon / clearance off</span>
                </div>
                <div>
                  <label for="disc-tax-pct" class="block text-xs font-semibold text-slate-700 mb-1">Sales Tax (%) [Optional]</label>
                  <input
                    id="disc-tax-pct"
                    type="number"
                    value={salesTaxPercent}
                    onInput={(e) => setSalesTaxPercent((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-lg"
                    placeholder="0"
                  />
                </div>
              </div>

              {discountResult && (
                <div class="p-5 sm:p-6 bg-slate-50 border border-slate-200 border-l-4 border-l-emerald-700 rounded-xl space-y-4">
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span class="text-[11px] uppercase font-bold tracking-wider text-emerald-800">Final Discounted Price</span>
                      <div class="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight tabular-nums mt-1 font-mono">
                        {discCurrency}{discountResult.finalPrice}
                      </div>
                    </div>
                    <div class="flex items-center gap-2">
                      {parseFloat(extraDiscountPercent) > 0 && (
                        <span class="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          Effective Combined Discount: {discountResult.effectiveDiscountPct}%
                        </span>
                      )}
                      <CopyResultButton value={`${discCurrency}${discountResult.finalPrice}`} />
                    </div>
                  </div>
                  <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-200 text-sm">
                    <div class="bg-white p-3 rounded-lg border border-slate-200">
                      <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Total Savings</div>
                      <div class="font-bold font-mono text-emerald-700 mt-0.5">{discCurrency}{discountResult.savings}</div>
                    </div>
                    <div class="bg-white p-3 rounded-lg border border-slate-200">
                      <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Price Before Tax</div>
                      <div class="font-bold font-mono text-slate-900 mt-0.5">{discCurrency}{discountResult.discountedPrice}</div>
                    </div>
                    <div class="bg-white p-3 rounded-lg border border-slate-200">
                      <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Estimated Sales Tax</div>
                      <div class="font-bold font-mono text-slate-900 mt-0.5">{discCurrency}{discountResult.taxAmount}</div>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label for="disc-alt-val1" class="block text-xs font-semibold text-slate-700 mb-1">
                    {discMode === 'find-pct' ? `Original Sticker Price (${discCurrency})` : `Discounted Sale Price (${discCurrency})`}
                  </label>
                  <input
                    id="disc-alt-val1"
                    type="number"
                    min="0"
                    step="0.01"
                    value={discAltVal1}
                    onInput={(e) => setDiscAltVal1((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white font-mono text-lg font-bold"
                  />
                </div>
                <div>
                  <label for="disc-alt-val2" class="block text-xs font-semibold text-slate-700 mb-1">
                    {discMode === 'find-pct' ? `Sale Price Paid (${discCurrency})` : 'Discount Rate (%)'}
                  </label>
                  <input
                    id="disc-alt-val2"
                    type="number"
                    min="0"
                    step="0.01"
                    value={discAltVal2}
                    onInput={(e) => setDiscAltVal2((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white font-mono text-lg font-bold"
                  />
                </div>
              </div>
              {discAltResult && ('error' in discAltResult ? (
                <p role="status" class="text-sm text-rose-700 font-medium">{discAltResult.error}</p>
              ) : (
                <div class="p-5 sm:p-6 bg-slate-50 border border-slate-200 border-l-4 border-l-emerald-700 rounded-xl space-y-3">
                  <div class="flex items-start justify-between gap-3">
                    <div>
                      <span class="text-[11px] uppercase font-bold tracking-wider text-emerald-800">
                        {discMode === 'find-pct' ? 'Effective Discount Rate' : 'Original Pre-Discount Price'}
                      </span>
                      <div class="text-3xl font-extrabold text-slate-900 font-mono tracking-tight mt-1">
                        {discMode === 'find-pct'
                          ? `${discAltResult.discountPct.toFixed(2)}% off`
                          : `${discCurrency}${discAltResult.originalPrice.toFixed(2)}`}
                      </div>
                    </div>
                    <CopyResultButton
                      value={
                        discMode === 'find-pct'
                          ? `${discAltResult.discountPct.toFixed(2)}% off`
                          : `${discCurrency}${discAltResult.originalPrice.toFixed(2)}`
                      }
                    />
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* Tip Calculator */}
      {toolId === 'tip-calculator' && (
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Tip calculator modes">
              <button
                type="button"
                aria-pressed={tipMode === 'standard'}
                onClick={() => setTipMode('standard')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition cursor-pointer ${
                  tipMode === 'standard' ? 'bg-emerald-700 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Calculate Tip &amp; Split
              </button>
              <button
                type="button"
                aria-pressed={tipMode === 'reverse'}
                onClick={() => setTipMode('reverse')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition cursor-pointer ${
                  tipMode === 'reverse' ? 'bg-emerald-700 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Reverse Tip (What % Paid?)
              </button>
              <button
                type="button"
                aria-pressed={tipMode === 'tip-out'}
                onClick={() => setTipMode('tip-out')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition cursor-pointer ${
                  tipMode === 'tip-out' ? 'bg-emerald-700 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Server Tip-Out Pool
              </button>
            </div>
            <div class="flex items-center gap-1.5">
              <label for="tip-currency" class="text-2xs font-bold text-slate-500 uppercase">Currency:</label>
              <select
                id="tip-currency"
                value={tipCurrency}
                onChange={(e) => setTipCurrency((e.target as HTMLSelectElement).value)}
                class="text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-800 cursor-pointer"
              >
                <option value="$">$ USD</option>
                <option value="CA$">CA$ CAD</option>
                <option value="A$">A$ AUD</option>
                <option value="£">£ GBP</option>
                <option value="€">€ EUR</option>
                <option value="₹">₹ INR</option>
                <option value="zł">zł PLN</option>
              </select>
            </div>
          </div>

          {tipMode === 'reverse' ? (
            <div class="space-y-5">
              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTipRevSubMode('find-pct')}
                  class={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition cursor-pointer ${
                    tipRevSubMode === 'find-pct'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Find Tip % Paid
                </button>
                <button
                  type="button"
                  onClick={() => setTipRevSubMode('find-bill')}
                  class={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition cursor-pointer ${
                    tipRevSubMode === 'find-bill'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Recover Pre-Tip Bill (Total &rarr; Subtotal)
                </button>
              </div>

              {tipRevSubMode === 'find-pct' ? (
                <>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label for="tip-rev-bill" class="block text-xs font-semibold text-slate-700 mb-1">Bill Subtotal ({tipCurrency})</label>
                      <input
                        id="tip-rev-bill"
                        type="number"
                        min="0"
                        step="0.01"
                        value={billAmount}
                        onInput={(e) => setBillAmount((e.target as HTMLInputElement).value)}
                        class="w-full px-4 py-2.5 rounded-lg border border-slate-300 font-mono text-lg"
                      />
                    </div>
                    <div>
                      <label for="tip-rev-total" class="block text-xs font-semibold text-slate-700 mb-1">Total Amount Paid ({tipCurrency})</label>
                      <input
                        id="tip-rev-total"
                        type="number"
                        min="0"
                        step="0.01"
                        value={tipRevTotal}
                        onInput={(e) => setTipRevTotal((e.target as HTMLInputElement).value)}
                        class="w-full px-4 py-2.5 rounded-lg border border-slate-300 font-mono text-lg"
                      />
                    </div>
                  </div>
                  {tipRevResult && ('error' in tipRevResult ? (
                    <p role="status" class="text-sm text-rose-700 font-medium">{tipRevResult.error}</p>
                  ) : (
                    <div class="p-6 bg-emerald-50/70 border border-emerald-200/80 rounded-xl space-y-3">
                      <span class="text-xs uppercase font-bold tracking-wider text-emerald-700">Tip Percentage Paid</span>
                      <div class="text-3xl sm:text-4xl font-extrabold text-emerald-950 font-mono">
                        {tipRevResult.tipPercent.toFixed(1)}%
                      </div>
                      <div class="text-xs text-slate-700 font-medium">
                        Tip Amount Paid: <strong class="text-emerald-800">{tipCurrency}{tipRevResult.tipAmount.toFixed(2)}</strong>
                      </div>
                    </div>
                  ))}
                </>
              ) : (
                <>
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label for="tip-rev-final-paid" class="block text-xs font-semibold text-slate-700 mb-1">Final Total Paid ({tipCurrency})</label>
                      <input
                        id="tip-rev-final-paid"
                        type="number"
                        min="0"
                        step="0.01"
                        value={tipRevFinalTotal}
                        onInput={(e) => setTipRevFinalTotal((e.target as HTMLInputElement).value)}
                        class="w-full px-4 py-2.5 rounded-lg border border-slate-300 font-mono text-lg"
                      />
                    </div>
                    <div>
                      <label for="tip-rev-pct-given" class="block text-xs font-semibold text-slate-700 mb-1">Tip Percentage Given (%)</label>
                      <input
                        id="tip-rev-pct-given"
                        type="number"
                        min="0"
                        step="0.5"
                        value={tipRevTipPct}
                        onInput={(e) => setTipRevTipPct((e.target as HTMLInputElement).value)}
                        class="w-full px-4 py-2.5 rounded-lg border border-slate-300 font-mono text-lg"
                      />
                    </div>
                    <div>
                      <label for="tip-rev-tax-rate" class="block text-xs font-semibold text-slate-700 mb-1">Optional Sales Tax (%)</label>
                      <input
                        id="tip-rev-tax-rate"
                        type="number"
                        min="0"
                        step="0.1"
                        value={tipRevTaxPct}
                        onInput={(e) => setTipRevTaxPct((e.target as HTMLInputElement).value)}
                        class="w-full px-4 py-2.5 rounded-lg border border-slate-300 font-mono text-lg"
                      />
                    </div>
                  </div>
                  {tipRevBillResult && ('error' in tipRevBillResult ? (
                    <p role="status" class="text-sm text-rose-700 font-medium">{tipRevBillResult.error}</p>
                  ) : (
                    <div class="p-5 sm:p-6 bg-slate-50 border border-slate-200 border-l-4 border-l-emerald-700 rounded-xl space-y-4">
                      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div class="bg-white p-3.5 rounded-lg border border-slate-200">
                          <div class="text-2xs text-slate-500 uppercase font-bold">Original Pre-Tip Bill</div>
                          <div class="text-2xl font-extrabold text-slate-900 font-mono mt-1">{tipCurrency}{tipRevBillResult.preTipBill.toFixed(2)}</div>
                          {tipRevBillResult.taxAmount > 0 && (
                            <div class="text-2xs text-slate-500 mt-0.5">
                              {tipCurrency}{tipRevBillResult.preTaxSubtotal.toFixed(2)} subtotal + {tipCurrency}{tipRevBillResult.taxAmount.toFixed(2)} tax
                            </div>
                          )}
                        </div>
                        <div class="bg-white p-3.5 rounded-lg border border-slate-200">
                          <div class="text-2xs text-slate-500 uppercase font-bold">Exact Tip Dollar Amount</div>
                          <div class="text-2xl font-extrabold text-emerald-700 font-mono mt-1">{tipCurrency}{tipRevBillResult.tipAmount.toFixed(2)}</div>
                        </div>
                        <div class="bg-white p-3.5 rounded-lg border border-slate-200">
                          <div class="text-2xs text-slate-500 uppercase font-bold">Formula</div>
                          <div class="text-xs font-mono text-slate-700 mt-1.5">{tipRevBillResult.formula}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          ) : tipMode === 'tip-out' ? (
            <div class="space-y-5">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label for="tipout-shift-tips" class="block text-xs font-semibold text-slate-700 mb-1">Total Shift Tips Collected ({tipCurrency})</label>
                  <input
                    id="tipout-shift-tips"
                    type="number"
                    min="0"
                    step="1"
                    value={shiftTips}
                    onInput={(e) => setShiftTips((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 font-mono text-lg"
                  />
                </div>
                <div>
                  <label for="tipout-gross-sales" class="block text-xs font-semibold text-slate-700 mb-1">Total Food / Bar Sales ({tipCurrency})</label>
                  <input
                    id="tipout-gross-sales"
                    type="number"
                    min="0"
                    step="10"
                    value={grossSales}
                    onInput={(e) => setGrossSales((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 font-mono text-lg"
                  />
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-bold text-slate-700">Tip-Out Pool Basis:</span>
                  <button
                    type="button"
                    onClick={() => setTipOutBasis('tips')}
                    class={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                      tipOutBasis === 'tips' ? 'bg-emerald-700 text-white' : 'bg-white border border-slate-300 text-slate-700'
                    }`}
                  >
                    % of Total Shift Tips
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipOutBasis('sales')}
                    class={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                      tipOutBasis === 'sales' ? 'bg-emerald-700 text-white' : 'bg-white border border-slate-300 text-slate-700'
                    }`}
                  >
                    % of Gross Sales
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTipOutRoles((prev) => [
                      ...prev,
                      { id: `r-${Date.now()}`, name: `Support Role ${prev.length + 1}`, percent: '5' },
                    ])
                  }
                  class="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 font-semibold text-slate-800 cursor-pointer"
                >
                  + Add Support Role
                </button>
              </div>

              <div class="space-y-2">
                {tipOutRoles.map((role, idx) => (
                  <div key={role.id} class="grid grid-cols-12 gap-2 items-center text-xs">
                    <input
                      type="text"
                      aria-label={`Support role ${idx + 1} name`}
                      value={role.name}
                      onInput={(e) => {
                        const v = (e.target as HTMLInputElement).value;
                        setTipOutRoles((prev) => prev.map((r) => (r.id === role.id ? { ...r, name: v } : r)));
                      }}
                      class="col-span-6 sm:col-span-6 px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
                    />
                    <div class="col-span-4 sm:col-span-4 relative">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        aria-label={`${role.name} tip-out percentage`}
                        value={role.percent}
                        onInput={(e) => {
                          const v = (e.target as HTMLInputElement).value;
                          setTipOutRoles((prev) => prev.map((r) => (r.id === role.id ? { ...r, percent: v } : r)));
                        }}
                        class="w-full px-3 py-2 pr-7 rounded-lg border border-slate-300 bg-white font-mono text-slate-900"
                      />
                      <span class="absolute right-2.5 top-2 text-slate-500 font-bold">%</span>
                    </div>
                    <button
                      type="button"
                      disabled={tipOutRoles.length <= 1}
                      onClick={() => setTipOutRoles((prev) => prev.filter((r) => r.id !== role.id))}
                      aria-label={`Remove ${role.name}`}
                      class="col-span-2 py-2 rounded-lg border border-slate-200 bg-white text-rose-700 hover:bg-rose-50 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              {tipOutResult && ('error' in tipOutResult ? (
                <p role="status" class="text-sm text-rose-700 font-medium">{tipOutResult.error}</p>
              ) : (
                <div class="p-5 sm:p-6 bg-slate-50 border border-slate-200 border-l-4 border-l-emerald-700 rounded-xl space-y-4">
                  <div class="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <span class="text-xs uppercase font-bold tracking-wider text-emerald-800">Net Take-Home Tips</span>
                      <div class={`text-3xl sm:text-4xl font-extrabold font-mono mt-1 ${tipOutResult.exceedsTips ? 'text-rose-700' : 'text-slate-900'}`}>
                        {tipCurrency}{tipOutResult.netTakeHome.toFixed(2)}
                      </div>
                    </div>
                    <div class="text-xs text-slate-600 sm:text-right space-y-0.5">
                      <div>Total Support Tip-Out: <strong class="font-mono text-slate-900">{tipCurrency}{tipOutResult.totalTipOut.toFixed(2)}</strong></div>
                      <div>Pool Base ({tipOutBasis === 'tips' ? 'Shift Tips' : 'Gross Sales'}): <strong class="font-mono text-slate-900">{tipCurrency}{tipOutResult.poolBase.toFixed(2)}</strong></div>
                    </div>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-200 text-xs">
                    {tipOutResult.rolePayouts.map((rp) => (
                      <div key={rp.name} class="bg-white p-3 rounded-lg border border-slate-200 flex items-center justify-between">
                        <div>
                          <div class="font-bold text-slate-800">{rp.name}</div>
                          <div class="text-2xs text-slate-500">{rp.percent}% of {tipOutBasis === 'tips' ? 'tips' : 'sales'}</div>
                        </div>
                        <span class="font-mono font-bold text-emerald-700 text-sm">{tipCurrency}{rp.amount.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              {(() => {
                const servicePresets: Array<{
                  id: typeof tipServicePreset;
                  label: string;
                  rate: string;
                  hint: string;
                }> = [
                  { id: 'restaurant', label: 'Restaurant / Sit-Down', rate: '20', hint: '15% acceptable · 18% good · 20% standard · 25% exceptional on pre-tax subtotal.' },
                  { id: 'salon', label: 'Hair Stylist / Barber', rate: '20', hint: '20% of total cut, color, or styling service price.' },
                  { id: 'tattoo', label: 'Tattoo Artist', rate: '20', hint: '20%–25% per session ($20–$30 minimum for small flash tattoos).' },
                  { id: 'delivery', label: 'DoorDash / Uber Eats', rate: '18', hint: '15%–20% of food subtotal, or $5.00 minimum on small deliveries.' },
                  { id: 'nails', label: 'Nail Salon / Massage', rate: '20', hint: '20% on full pre-discount service value.' },
                  { id: 'catering', label: 'Catering / Bartender', rate: '18', hint: '15%–20% or $1–$2 per drink (check invoice for auto-gratuity first).' },
                ];
                const activePreset = servicePresets.find((s) => s.id === tipServicePreset);
                return (
                  <div class="space-y-2">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="text-2xs font-bold text-slate-500 uppercase tracking-wider mr-1">Service Presets:</span>
                      {servicePresets.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setTipServicePreset(preset.id);
                            setTipRate(preset.rate);
                          }}
                          class={`px-2.5 py-1 text-2xs font-semibold rounded-lg border transition cursor-pointer ${
                            tipServicePreset === preset.id
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-400'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    {activePreset && (
                      <p class="text-2xs text-emerald-800 bg-emerald-50/60 border border-emerald-200/70 rounded-lg px-3 py-1.5">
                        <strong>Etiquette Rule ({activePreset.label}):</strong> {activePreset.hint}
                      </p>
                    )}
                  </div>
                );
              })()}

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label for="tip-bill-subtotal" class="block text-xs font-semibold text-slate-700 mb-1">Bill Subtotal ({tipCurrency})</label>
                  <input
                    id="tip-bill-subtotal"
                    type="number"
                    min="0"
                    step="0.01"
                    value={billAmount}
                    onInput={(e) => setBillAmount((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-lg"
                    placeholder="65.00"
                  />
                </div>
                <div>
                  <label for="tip-rate-input" class="block text-xs font-semibold text-slate-700 mb-1">Tip Percentage (%)</label>
                  <div class="flex space-x-1 mb-2">
                    {['10', '15', '18', '20', '25'].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setTipRate(rate)}
                        class={`flex-1 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                          tipRate === rate ? 'bg-emerald-700 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {rate}%
                      </button>
                    ))}
                  </div>
                  <input
                    id="tip-rate-input"
                    type="number"
                    min="0"
                    step="0.5"
                    value={tipRate}
                    onInput={(e) => setTipRate((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-1.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-base"
                  />
                  <input
                    type="range"
                    aria-label="Tip percentage slider"
                    min="0"
                    max="40"
                    step="1"
                    value={Math.min(40, Math.max(0, parseFloat(tipRate) || 0))}
                    onInput={(e) => setTipRate((e.target as HTMLInputElement).value)}
                    class="mt-2 w-full accent-emerald-700 cursor-pointer"
                  />
                </div>
                <div>
                  <label for="tip-split-input" class="block text-xs font-semibold text-slate-700 mb-1">Split Between (1–50 Guests)</label>
                  <div class="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const cur = parseInt(splitCount, 10) || 1;
                        if (cur > 1) setSplitCount(String(cur - 1));
                      }}
                      class="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-bold transition cursor-pointer"
                      title="Decrease diners"
                    >
                      -
                    </button>
                    <input
                      id="tip-split-input"
                      type="number"
                      min="1"
                      max="50"
                      value={splitCount}
                      onInput={(e) => setSplitCount((e.target as HTMLInputElement).value)}
                      class="flex-1 px-3 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-lg text-center"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const cur = parseInt(splitCount, 10) || 1;
                        if (cur < 50) setSplitCount(String(cur + 1));
                      }}
                      class="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-bold transition cursor-pointer"
                      title="Increase diners"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div class="p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-3 text-xs">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div class="flex flex-wrap items-center gap-2">
                    <label for="tip-tax-input" class="font-semibold text-slate-700">
                      Optional Sales Tax ({tipTaxMode === 'percent' ? '%' : tipCurrency}):
                    </label>
                    <input
                      id="tip-tax-input"
                      type="number"
                      min="0"
                      step="0.1"
                      value={tipTaxPercent}
                      onInput={(e) => setTipTaxPercent((e.target as HTMLInputElement).value)}
                      class="w-20 px-2 py-1 rounded border border-slate-300 focus:border-emerald-500 font-mono bg-white"
                      placeholder="0"
                    />
                    <div class="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-2xs font-bold">
                      <button
                        type="button"
                        onClick={() => setTipTaxMode('percent')}
                        class={`px-2 py-0.5 rounded cursor-pointer ${tipTaxMode === 'percent' ? 'bg-emerald-700 text-white' : 'text-slate-600'}`}
                      >
                        %
                      </button>
                      <button
                        type="button"
                        onClick={() => setTipTaxMode('dollar')}
                        class={`px-2 py-0.5 rounded cursor-pointer ${tipTaxMode === 'dollar' ? 'bg-emerald-700 text-white' : 'text-slate-600'}`}
                      >
                        {tipCurrency}
                      </button>
                    </div>
                  </div>
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-slate-600">Tip basis:</span>
                    <button
                      type="button"
                      onClick={() => setTipPreTax(true)}
                      class={`px-2.5 py-1 rounded font-medium transition cursor-pointer ${
                        tipPreTax ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      }`}
                    >
                      Tip on Pre-Tax Subtotal (Recommended)
                    </button>
                    <button
                      type="button"
                      onClick={() => setTipPreTax(false)}
                      class={`px-2.5 py-1 rounded font-medium transition cursor-pointer ${
                        !tipPreTax ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      }`}
                    >
                      Tip on Total After Tax
                    </button>
                  </div>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="font-semibold text-slate-700">Rounding Options:</span>
                    <button
                      type="button"
                      onClick={() => setTipRounding('none')}
                      class={`px-2.5 py-1 rounded font-medium transition cursor-pointer ${
                        tipRounding === 'none' ? 'bg-emerald-700 text-white' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      Exact Cents
                    </button>
                    <button
                      type="button"
                      onClick={() => setTipRounding('round-total')}
                      class={`px-2.5 py-1 rounded font-medium transition cursor-pointer ${
                        tipRounding === 'round-total' ? 'bg-emerald-700 text-white' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      Round Up Total Bill ({tipCurrency})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTipRounding('round-person')}
                      class={`px-2.5 py-1 rounded font-medium transition cursor-pointer ${
                        tipRounding === 'round-person' ? 'bg-emerald-700 text-white' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      Round Up Per Person ({tipCurrency})
                    </button>
                  </div>
                  {tipResult && parseFloat(tipResult.taxAmount) > 0 && parseFloat(tipResult.preTaxSavings) > 0 && (
                    <span class="font-semibold text-emerald-800">
                      {tipPreTax
                        ? `Pre-tax tipping saves ${tipCurrency}${tipResult.preTaxSavings}`
                        : `Post-tax adds ${tipCurrency}${tipResult.preTaxSavings} extra`}
                    </span>
                  )}
                </div>
              </div>

              {tipResult && (
                <div class="p-5 sm:p-6 bg-slate-50 border border-slate-200 border-l-4 border-l-emerald-700 rounded-xl space-y-5">
                  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3">
                    <div>
                      <span class="text-xs uppercase font-bold tracking-wider text-emerald-800">
                        Per Person Share ({splitCount} {parseInt(splitCount, 10) === 1 ? 'Guest' : 'Guests'})
                      </span>
                      {tipResult.allocation ? (
                        <div class="mt-1 text-xl font-bold text-slate-900">{tipResult.allocation}</div>
                      ) : (
                        <div class="text-3xl sm:text-4xl font-extrabold text-slate-900 tabular-nums mt-1">
                          {tipCurrency}{tipResult.perPersonTotal}
                        </div>
                      )}
                    </div>
                    <div class="sm:text-right text-xs text-slate-600 space-y-0.5">
                      <div>Food &amp; Tax: <strong>{tipCurrency}{tipResult.perPersonFoodAndTax}</strong> / person</div>
                      <div>Gratuity: <strong>{tipCurrency}{tipResult.perPersonTip}</strong> / person · Effective on Subtotal: <strong>{tipResult.effectiveTipPercent}%</strong></div>
                    </div>
                  </div>

                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-200 text-sm">
                    <div class="bg-white p-3 rounded-lg border border-slate-200">
                      <div class="text-2xs text-slate-500 uppercase font-bold">Food Subtotal</div>
                      <div class="font-bold font-mono text-slate-900 mt-0.5">{tipCurrency}{tipResult.bill}</div>
                    </div>
                    {parseFloat(tipResult.taxAmount) > 0 && (
                      <div class="bg-white p-3 rounded-lg border border-slate-200">
                        <div class="text-2xs text-slate-500 uppercase font-bold">
                          Sales Tax {tipTaxMode === 'percent' ? `(${tipTaxPercent}%)` : ''}
                        </div>
                        <div class="font-bold font-mono text-slate-900 mt-0.5">{tipCurrency}{tipResult.taxAmount}</div>
                      </div>
                    )}
                    <div class="bg-white p-3 rounded-lg border border-slate-200">
                      <div class="text-2xs text-slate-500 uppercase font-bold">Total Gratuity ({tipRate}%)</div>
                      <div class="font-bold font-mono text-emerald-700 mt-0.5">{tipCurrency}{tipResult.tip}</div>
                    </div>
                    <div class="bg-white p-3 rounded-lg border border-slate-200">
                      <div class="text-2xs text-slate-500 uppercase font-bold">Grand Total (Bill + Tip)</div>
                      <div class="font-bold font-mono text-slate-900 mt-0.5">{tipCurrency}{tipResult.total}</div>
                    </div>
                  </div>

                  {tipResult.comparisons.length > 0 && (
                    <div class="grid grid-cols-3 gap-2 text-2xs text-slate-600 pt-1">
                      {tipResult.comparisons.map((c) => (
                        <div key={c.rate} class="bg-white px-2.5 py-2 rounded-lg border border-slate-200">
                          <span class="font-bold text-slate-800">{c.rate}% option:</span>{' '}
                          <span class="font-mono">{tipCurrency}{c.tip} tip &middot; {tipCurrency}{c.total}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div class="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <span class="text-2xs text-slate-600">
                      {tipRounding !== 'none'
                        ? `* Rounded up: effective gratuity rate ${tipResult.effectiveTipPercent}%`
                        : '* Exact calculation computed locally in browser memory'}
                    </span>
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setBillAmount('65');
                          setTipRate('18');
                          setSplitCount('2');
                          setTipTaxPercent('0');
                          setTipTaxMode('percent');
                          setTipRounding('none');
                        }}
                        class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyTipSummary}
                        class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                      >
                        <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                        </svg>
                        <span>{tipCopied ? 'Copied Breakdown!' : 'Copy Split Summary'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
          <div class="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-2.5 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
            <span><strong class="text-slate-800">How to calculate tip fast:</strong> 10% = move decimal 1 digit left &middot; 15% = 10% + half &middot; 20% = 2&times; 10%</span>
            <a href="/guides/restaurant-tipping-and-bill-splitting/" class="font-semibold text-emerald-800 hover:underline">Full tipping rules &rarr;</a>
          </div>
        </div>
      )}

      {/* Prorated Rent Calculator */}
      {toolId === 'prorated-rent-calculator' && (
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setRentMoveType('move-in');
                  setRentCustomDays('');
                }}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition cursor-pointer ${
                  rentMoveType === 'move-in' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Move-In Proration
              </button>
              <button
                type="button"
                onClick={() => {
                  setRentMoveType('move-out');
                  setRentCustomDays('');
                }}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition cursor-pointer ${
                  rentMoveType === 'move-out' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Move-Out Proration
              </button>
            </div>
            <div class="flex items-center gap-2">
              <label for="rent-currency-select" class="text-2xs font-bold text-slate-500 uppercase">Currency:</label>
              <select
                id="rent-currency-select"
                value={rentCurrency}
                onChange={(e) => setRentCurrency((e.target as HTMLSelectElement).value as 'USD' | 'CAD')}
                class="text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-800 cursor-pointer"
              >
                <option value="USD">$ USD</option>
                <option value="CAD">CA$ CAD</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label for="rent-monthly-input" class="block text-xs font-semibold text-slate-700 mb-1">
                Monthly Rent ({rentCurrency === 'CAD' ? 'CA$' : '$'})
              </label>
              <input
                id="rent-monthly-input"
                type="number"
                min="0"
                step="10"
                value={rentAmount}
                onInput={(e) => setRentAmount((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-lg"
                placeholder="2400"
              />
            </div>
            <div>
              <label for="rent-move-date" class="block text-xs font-semibold text-slate-700 mb-1">
                {rentMoveType === 'move-in' ? 'Move-In Date' : 'Move-Out Date'}
              </label>
              <input
                id="rent-move-date"
                type="date"
                value={rentMoveDate}
                onChange={(e) => {
                  setRentMoveDate((e.target as HTMLInputElement).value);
                  setRentCustomDays('');
                }}
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
              />
            </div>
            <div>
              <label for="rent-days-override" class="block text-xs font-semibold text-slate-700 mb-1">
                Occupied Days Override (Optional)
              </label>
              <input
                id="rent-days-override"
                type="number"
                min="0"
                max="365"
                value={rentCustomDays}
                onInput={(e) => setRentCustomDays((e.target as HTMLInputElement).value)}
                placeholder={'error' in rentResult ? 'Auto' : String(rentResult.proratedDays)}
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-lg"
              />
            </div>
          </div>

          <div class="p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-2 text-xs">
            <span class="block font-semibold text-slate-700">Billing Cycle Proration Method:</span>
            <div class="flex flex-wrap gap-2">
              {[
                { id: 'actual', label: 'Exact Days in Month (Standard Lease)' },
                { id: '30-day', label: '30-Day Standard Month' },
                { id: '365-day', label: '365-Day Annualized' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setRentMethod(m.id as ProrationMethod)}
                  class={`px-3 py-1.5 rounded-lg font-medium border transition cursor-pointer ${
                    rentMethod === m.id
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {'error' in rentResult ? (
            <p role="status" class="text-sm text-rose-700 font-medium">{rentResult.error}</p>
          ) : (
            <div class="p-5 sm:p-6 bg-slate-50 border border-slate-200 border-l-4 border-l-emerald-700 rounded-xl space-y-4">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span class="text-xs uppercase font-bold tracking-wider text-emerald-800">
                    Total Prorated Rent Due ({rentResult.monthLabel})
                  </span>
                  <div class="text-3xl sm:text-4xl font-extrabold text-slate-900 tabular-nums mt-1 font-mono">
                    {fmtUsdCad(rentResult.amountDue, rentCurrency)}
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100/80 text-emerald-900 text-xs font-semibold">
                  100% Private — Files never leave your browser.
                </span>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-200 text-sm">
                <div class="bg-white p-3 rounded-lg border border-slate-200">
                  <div class="text-2xs text-slate-500 uppercase font-bold">Daily Rate</div>
                  <div class="font-bold font-mono text-slate-900 mt-0.5">{fmtUsdCad(rentResult.dailyRate, rentCurrency)} / day</div>
                </div>
                <div class="bg-white p-3 rounded-lg border border-slate-200">
                  <div class="text-2xs text-slate-500 uppercase font-bold">Total Prorated Days</div>
                  <div class="font-bold font-mono text-slate-900 mt-0.5">{rentResult.proratedDays} of {rentResult.daysInMonth} days</div>
                </div>
                <div class="bg-white p-3 rounded-lg border border-slate-200">
                  <div class="text-2xs text-slate-500 uppercase font-bold">Formula Used</div>
                  <div class="font-mono text-xs text-slate-700 mt-1">{rentResult.formula}</div>
                </div>
              </div>

              <div class="bg-white rounded-lg border border-emerald-200/80 p-4 text-xs text-slate-700 space-y-2" aria-label="Step-by-Step Math Breakdown">
                <div class="font-bold text-slate-900 uppercase tracking-wider text-2xs text-emerald-800">
                  Step-by-Step Math Breakdown
                </div>
                <div class="font-mono text-xs sm:text-sm text-slate-800 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2.5">
                  {rentMethod === '30-day'
                    ? `${fmtUsdCad(parseFloat(rentAmount) || 0, rentCurrency)} ÷ 30 days = ${fmtUsdCad(rentResult.dailyRate, rentCurrency)}/day × ${rentResult.proratedDays} days = `
                    : rentMethod === '365-day'
                    ? `(${fmtUsdCad(parseFloat(rentAmount) || 0, rentCurrency)} × 12) ÷ 365 days = ${fmtUsdCad(rentResult.dailyRate, rentCurrency)}/day × ${rentResult.proratedDays} days = `
                    : `${fmtUsdCad(parseFloat(rentAmount) || 0, rentCurrency)} ÷ ${rentResult.daysInMonth} days = ${fmtUsdCad(rentResult.dailyRate, rentCurrency)}/day × ${rentResult.proratedDays} days = `}
                  <strong class="text-emerald-800">{fmtUsdCad(rentResult.amountDue, rentCurrency)}</strong>
                </div>
                <ol class="list-decimal pl-5 space-y-1 text-slate-600">
                  <li>
                    <strong>Daily Rent Rate:</strong>{' '}
                    {rentMethod === '30-day'
                      ? `Monthly rent divided by 30 standard days = ${fmtUsdCad(rentResult.dailyRate, rentCurrency)}/day.`
                      : rentMethod === '365-day'
                      ? `Annualized rent divided by 365 days = ${fmtUsdCad(rentResult.dailyRate, rentCurrency)}/day.`
                      : `Monthly rent divided by ${rentResult.daysInMonth} exact calendar days in ${rentResult.monthLabel} = ${fmtUsdCad(rentResult.dailyRate, rentCurrency)}/day.`}
                  </li>
                  <li>
                    <strong>Total Prorated Days:</strong>{' '}
                    {rentCustomDays.trim() !== ''
                      ? `${rentResult.proratedDays} custom occupied days entered.`
                      : `${rentResult.proratedDays} calendar days occupied (${rentMoveType === 'move-in' ? 'move-in date through end of month' : 'day 1 through move-out date'}).`}
                  </li>
                  <li>
                    <strong>Final Prorated Total:</strong>{' '}
                    {fmtUsdCad(rentResult.dailyRate, rentCurrency)}/day &times; {rentResult.proratedDays} days = <strong class="text-slate-900">{fmtUsdCad(rentResult.amountDue, rentCurrency)}</strong>.
                  </li>
                </ol>
              </div>

              <div class="bg-white rounded-lg border border-slate-200 p-4 text-xs text-slate-700 space-y-2">
                <div class="flex items-center justify-between font-bold text-slate-900">
                  <span>Itemized Summary for Landlord / Tenant</span>
                  <button
                    type="button"
                    onClick={() => {
                      const summaryText = [
                        `Prorated Rent Breakdown (${rentResult.monthLabel})`,
                        `- Base Monthly Rent: ${fmtUsdCad(parseFloat(rentAmount) || 0, rentCurrency)} (${rentCurrency})`,
                        `- ${rentMoveType === 'move-in' ? 'Move-In Date' : 'Move-Out Date'}: ${rentMoveDate}`,
                        `- Method: ${rentMethod} (${rentResult.daysInMonth} days in month)`,
                        `- Daily Rate: ${fmtUsdCad(rentResult.dailyRate, rentCurrency)}/day`,
                        `- Total Prorated Days: ${rentResult.proratedDays}`,
                        `- Total Amount Due: ${fmtUsdCad(rentResult.amountDue, rentCurrency)}`,
                      ].join('\n');
                      if (typeof navigator !== 'undefined' && navigator.clipboard) {
                        navigator.clipboard.writeText(summaryText);
                      }
                      setRentSummaryCopied(true);
                      setTimeout(() => setRentSummaryCopied(false), 2200);
                    }}
                    class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    {rentSummaryCopied ? 'Copied Summary!' : 'Copy Summary for Landlord/Tenant'}
                  </button>
                </div>
                <p class="font-mono text-slate-600">
                  {fmtUsdCad(parseFloat(rentAmount) || 0, rentCurrency)}/mo &middot; {rentMoveType === 'move-in' ? 'Move-In' : 'Move-Out'} {rentMoveDate} &middot; {rentResult.proratedDays} days @ {fmtUsdCad(rentResult.dailyRate, rentCurrency)}/day = <strong class="text-slate-900">{fmtUsdCad(rentResult.amountDue, rentCurrency)}</strong>
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tip Calculator (Before vs After Sales Tax) */}
      {toolId === 'tip-calculator-before-tax' && (
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPreTipInputMode('subtotal')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition cursor-pointer ${
                  preTipInputMode === 'subtotal' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Enter Pre-Tax Subtotal ($)
              </button>
              <button
                type="button"
                onClick={() => setPreTipInputMode('total')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition cursor-pointer ${
                  preTipInputMode === 'total' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Enter Receipt Total ($)
              </button>
            </div>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              100% Private — Files never leave your browser.
            </span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label for="pretip-amount-input" class="block text-xs font-semibold text-slate-700 mb-1">
                {preTipInputMode === 'subtotal' ? 'Pre-Tax Subtotal ($)' : 'Total Receipt Amount ($)'}
              </label>
              <input
                id="pretip-amount-input"
                type="number"
                min="0"
                step="0.01"
                value={preTipAmount}
                onInput={(e) => setPreTipAmount((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 font-mono text-lg"
                placeholder="100.00"
              />
            </div>
            <div>
              <label for="pretip-tax-input" class="block text-xs font-semibold text-slate-700 mb-1">Sales Tax Rate (%)</label>
              <input
                id="pretip-tax-input"
                type="number"
                min="0"
                step="0.01"
                value={preTipTaxRate}
                onInput={(e) => setPreTipTaxRate((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 font-mono text-lg"
                placeholder="8.875"
              />
            </div>
            <div>
              <label for="pretip-rate-input" class="block text-xs font-semibold text-slate-700 mb-1">Tip Percentage (%)</label>
              <div class="flex space-x-1 mb-1.5">
                {['15', '18', '20', '25'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setPreTipRate(r)}
                    class={`flex-1 py-1 text-xs font-medium rounded transition cursor-pointer ${
                      preTipRate === r ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {r}%
                  </button>
                ))}
              </div>
              <input
                id="pretip-rate-input"
                type="number"
                min="0"
                step="0.5"
                value={preTipRate}
                onInput={(e) => setPreTipRate((e.target as HTMLInputElement).value)}
                class="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-mono text-base"
              />
            </div>
            <div>
              <label for="pretip-split-select" class="block text-xs font-semibold text-slate-700 mb-1">Split Between (1–20)</label>
              <select
                id="pretip-split-select"
                value={preTipSplit}
                onChange={(e) => setPreTipSplit((e.target as HTMLSelectElement).value)}
                class="w-full px-3 py-2.5 rounded-lg border border-slate-300 bg-white font-mono text-base font-bold cursor-pointer"
              >
                {Array.from({ length: 20 }, (_, i) => String(i + 1)).map((n) => (
                  <option key={n} value={n}>{n} {n === '1' ? 'Person' : 'People'}</option>
                ))}
              </select>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs">
            <span class="font-semibold text-slate-700">Active Comparison Focus:</span>
            <button
              type="button"
              onClick={() => setPreTipBasis('pre')}
              class={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                preTipBasis === 'pre' ? 'bg-emerald-600 text-white shadow-2xs' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              Tip on Pre-Tax Subtotal (Etiquette Standard)
            </button>
            <button
              type="button"
              onClick={() => setPreTipBasis('post')}
              class={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                preTipBasis === 'post' ? 'bg-slate-900 text-white shadow-2xs' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              Tip on Post-Tax Total
            </button>
          </div>

          {'error' in tipTaxCmpResult ? (
            <p role="status" class="text-sm text-rose-700 font-medium">{tipTaxCmpResult.error}</p>
          ) : (
            <div class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class={`p-5 rounded-xl border-2 transition ${preTipBasis === 'pre' ? 'bg-emerald-50/60 border-emerald-500' : 'bg-white border-slate-200'}`}>
                  <div class="flex items-center justify-between gap-2 mb-1">
                    <span class="text-xs font-bold uppercase tracking-wider text-emerald-800">Pre-Tax Subtotal (Recommended)</span>
                    <span class="text-2xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                      Saves {fmtUsdCad(tipTaxCmpResult.savingsAmount)}
                    </span>
                  </div>
                  <div class="text-3xl font-extrabold font-mono text-slate-900 mt-1">
                    {fmtUsdCad(tipTaxCmpResult.preTaxTip)} <span class="text-sm font-semibold text-slate-600">tip</span>
                  </div>
                  <div class="text-xs text-slate-700 mt-2 space-y-1 font-mono">
                    <div>Final Total: <strong>{fmtUsdCad(tipTaxCmpResult.preTaxGrandTotal)}</strong></div>
                    <div>Per-Person ({preTipSplit}): <strong>{fmtUsdCad(tipTaxCmpResult.preTaxPerPerson)}</strong></div>
                  </div>
                </div>

                <div class={`p-5 rounded-xl border-2 transition ${preTipBasis === 'post' ? 'bg-slate-100 border-slate-700' : 'bg-white border-slate-200'}`}>
                  <div class="flex items-center justify-between gap-2 mb-1">
                    <span class="text-xs font-bold uppercase tracking-wider text-slate-700">Post-Tax Total</span>
                    <span class="text-2xs font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                      {tipTaxCmpResult.effectivePreTaxRatePct.toFixed(2)}% on food
                    </span>
                  </div>
                  <div class="text-3xl font-extrabold font-mono text-slate-900 mt-1">
                    {fmtUsdCad(tipTaxCmpResult.postTaxTip)} <span class="text-sm font-semibold text-slate-600">tip</span>
                  </div>
                  <div class="text-xs text-slate-700 mt-2 space-y-1 font-mono">
                    <div>Final Total: <strong>{fmtUsdCad(tipTaxCmpResult.postTaxGrandTotal)}</strong></div>
                    <div>Per-Person ({preTipSplit}): <strong>{fmtUsdCad(tipTaxCmpResult.postTaxPerPerson)}</strong></div>
                  </div>
                </div>
              </div>

              <div class="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
                <span>
                  Extracted Pre-Tax Subtotal: <strong class="font-mono">{fmtUsdCad(tipTaxCmpResult.subtotal)}</strong> &middot; Tax ({preTipTaxRate}%): <strong class="font-mono">{fmtUsdCad(tipTaxCmpResult.taxAmount)}</strong>
                </span>
                <span class="font-semibold text-emerald-800">
                  Tipping pre-tax saves {fmtUsdCad(tipTaxCmpResult.savingsAmount)} on this check
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {isShareableTool && (
        <div class="mt-6 pt-4 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span class="inline-flex items-center gap-2">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
            <span>Pre-fill &amp; bookmark this calculation with a direct permalink.</span>
          </span>
          <button
            type="button"
            onClick={handleCopyShareLink}
            class={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer shadow-2xs ${
              shareCopied
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-emerald-800'
            }`}
          >
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
            <span>
              {shareCopied
                ? toolId === 'prorated-rent-calculator' || toolId === 'tip-calculator-before-tax'
                  ? 'Copied Shareable Link!'
                  : 'Copied Link!'
                : toolId === 'prorated-rent-calculator' || toolId === 'tip-calculator-before-tax'
                ? 'Copy Shareable Breakdown Link'
                : 'Copy Share Link'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
