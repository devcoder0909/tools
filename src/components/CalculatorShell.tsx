import { useState, useMemo, useEffect } from 'preact/hooks';
import { countDateRange } from '../utils/date-range';
import {
  computeReversePercentage,
  computeStackedDiscount,
  computeSalesTax,
  computeMarginOrMarkup,
  computeSalaryBreakdown,
  computeReverseTip,
  computeReverseDiscount,
  computeAgeDifference,
  computeBodyFatSuite,
  getBornWeekday,
  getNextAgeMilestone,
} from '../utils/calculator-math';
import BirthYearCalculator from './BirthYearCalculator';
import { CopyResultButton, WorkspaceChrome } from './CalculatorWorkspaceBar';

interface CalculatorShellProps {
  toolId: string;
  toolName: string;
}

export default function CalculatorShell({ toolId, toolName: _toolName }: CalculatorShellProps) {
  // Percentage Calculator State
  const [percMode, setPercMode] = useState<'calc' | 'isWhat' | 'change' | 'difference' | 'reverse'>(
    toolId === 'reverse-percentage-calculator'
      ? 'reverse'
      : toolId === 'percentage-difference-calculator'
      ? 'difference'
      : toolId === 'percentage-increase-calculator'
      ? 'change'
      : 'calc'
  );
  const [pVal1, setPVal1] = useState<string>(toolId === 'reverse-percentage-calculator' ? '80' : '15');
  const [pVal2, setPVal2] = useState<string>(toolId === 'reverse-percentage-calculator' ? '20' : '250');
  const [revDirection, setRevDirection] = useState<'decrease' | 'increase'>('decrease');

  // Age Calculator State
  const todayIso = new Date().toISOString().split('T')[0];
  const [birthDate, setBirthDate] = useState<string>('1998-05-15');
  const [targetDate, setTargetDate] = useState<string>(todayIso);
  const [ageMode, setAgeMode] = useState<'dob' | 'year' | 'difference'>('dob');
  const [ageSecondDob, setAgeSecondDob] = useState<string>('1995-08-22');

  // Date Difference Calculator State
  const [startDate, setStartDate] = useState<string>(todayIso);
  const nextMonthIso = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
  const [endDate, setEndDate] = useState<string>(nextMonthIso);
  const [includeEndDay, setIncludeEndDay] = useState<boolean>(true);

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
  const [tipCurrency, setTipCurrency] = useState<string>(toolId === 'canadian-tip-calculator' ? 'CA$' : '$');
  const [tipMode, setTipMode] = useState<'standard' | 'reverse'>('standard');
  const [tipRevTotal, setTipRevTotal] = useState<string>('78');
  const [billAmount, setBillAmount] = useState<string>(toolId === 'haircut-tip-calculator' ? '45' : '65');
  const [tipRate, setTipRate] = useState<string>(toolId === 'haircut-tip-calculator' ? '20' : '18');
  const [splitCount, setSplitCount] = useState<string>('2');
  const [tipTaxPercent, setTipTaxPercent] = useState<string>('0');
  const [hairAssistantTip, setHairAssistantTip] = useState<string>('0');
  const [tipPreTax, setTipPreTax] = useState<boolean>(true);
  const [tipRounding, setTipRounding] = useState<'none' | 'round-total' | 'round-person'>('none');
  const [tipCopied, setTipCopied] = useState<boolean>(false);

  // Sales Tax Calculator State
  const [stAmount, setStAmount] = useState<string>('100');
  const [stRate, setStRate] = useState<string>('8.25');
  const [stMode, setStMode] = useState<'forward' | 'reverse'>('forward');
  const [stCurrency, setStCurrency] = useState<string>('$');

  // Profit Margin & Markup Calculator State
  const [mgCost, setMgCost] = useState<string>('60');
  const [mgSecond, setMgSecond] = useState<string>('100');
  const [mgMode, setMgMode] = useState<'from-price' | 'from-margin'>('from-price');
  const [mgCurrency, setMgCurrency] = useState<string>('$');

  // Salary to Hourly Calculator State
  const [salAmount, setSalAmount] = useState<string>('75000');
  const [salPeriod, setSalPeriod] = useState<'annual' | 'hourly'>('annual');
  const [salHours, setSalHours] = useState<string>('40');
  const [salWeeks, setSalWeeks] = useState<string>('52');
  const [salCurrency, setSalCurrency] = useState<string>('$');

  // Body Fat Calculator State
  const [bfGender, setBfGender] = useState<'male' | 'female'>('male');
  const [bfUnit, setBfUnit] = useState<'metric' | 'imperial'>('imperial');
  const [bfAge, setBfAge] = useState<string>('28');
  const [bfHeight, setBfHeight] = useState<string>('70');
  const [bfWeight, setBfWeight] = useState<string>('170');
  const [bfNeck, setBfNeck] = useState<string>('15');
  const [bfWaist, setBfWaist] = useState<string>('34');
  const [bfHip, setBfHip] = useState<string>('38');

  const switchBfUnit = (nextUnit: 'metric' | 'imperial') => {
    if (nextUnit === bfUnit) return;
    const cmFactor = nextUnit === 'metric' ? 2.54 : 1 / 2.54;
    const kgFactor = nextUnit === 'metric' ? 0.45359237 : 1 / 0.45359237;
    const fmt = (val: string, f: number) => {
      const n = parseFloat(val);
      return Number.isFinite(n) ? (n * f).toFixed(1) : val;
    };
    setBfHeight(fmt(bfHeight, cmFactor));
    setBfNeck(fmt(bfNeck, cmFactor));
    setBfWaist(fmt(bfWaist, cmFactor));
    setBfHip(fmt(bfHip, cmFactor));
    setBfWeight(fmt(bfWeight, kgFactor));
    setBfUnit(nextUnit);
  };

  const bfResult = useMemo(
    () =>
      computeBodyFatSuite({
        gender: bfGender,
        unit: bfUnit,
        age: parseFloat(bfAge) || 28,
        height: parseFloat(bfHeight) || 0,
        weight: parseFloat(bfWeight) || 0,
        neck: parseFloat(bfNeck) || 0,
        waist: parseFloat(bfWaist) || 0,
        hip: parseFloat(bfHip) || 0,
      }),
    [bfGender, bfUnit, bfAge, bfHeight, bfWeight, bfNeck, bfWaist, bfHip]
  );

  const ageDiffResult = useMemo(
    () => computeAgeDifference(birthDate, ageSecondDob),
    [birthDate, ageSecondDob]
  );

  const tipRevResult = useMemo(
    () => computeReverseTip(parseFloat(billAmount), parseFloat(tipRevTotal)),
    [billAmount, tipRevTotal]
  );

  const discAltResult = useMemo(
    () =>
      discMode === 'sale'
        ? null
        : computeReverseDiscount(discMode, parseFloat(discAltVal1), parseFloat(discAltVal2)),
    [discMode, discAltVal1, discAltVal2]
  );

  const salesTaxResult = useMemo(
    () => computeSalesTax(parseFloat(stAmount), parseFloat(stRate), stMode),
    [stAmount, stRate, stMode]
  );

  const marginResult = useMemo(
    () => computeMarginOrMarkup(parseFloat(mgCost), parseFloat(mgSecond), mgMode),
    [mgCost, mgSecond, mgMode]
  );

  const salaryResult = useMemo(
    () => computeSalaryBreakdown(parseFloat(salAmount), salPeriod, parseFloat(salHours), parseFloat(salWeeks)),
    [salAmount, salPeriod, salHours, salWeeks]
  );

  // GPA Calculator State
  const [courses, setCourses] = useState([
    { id: 'c1', name: 'Course 1', grade: 'A', credits: 3 },
    { id: 'c2', name: 'Course 2', grade: 'A-', credits: 4 },
    { id: 'c3', name: 'Course 3', grade: 'B+', credits: 3 },
    { id: 'c4', name: 'Course 4', grade: 'A', credits: 3 },
  ]);

  const gradePointsMap: Record<string, number> = {
    'A+': 4.0, 'A': 4.0, 'A-': 3.7,
    'B+': 3.3, 'B': 3.0, 'B-': 2.7,
    'C+': 2.3, 'C': 2.0, 'C-': 1.7,
    'D+': 1.3, 'D': 1.0, 'F': 0.0,
  };

  const gpaResult = useMemo(() => {
    let totalPoints = 0;
    let totalCredits = 0;
    for (const c of courses) {
      const cr = Number(c.credits) || 0;
      const gp = gradePointsMap[c.grade] ?? 4.0;
      totalPoints += gp * cr;
      totalCredits += cr;
    }
    const gpa = totalCredits > 0 ? totalPoints / totalCredits : 0;
    let standing = 'Good Academic Standing';
    if (gpa >= 3.9) standing = 'Summa Cum Laude (Highest Honors)';
    else if (gpa >= 3.7) standing = 'Magna Cum Laude (High Honors)';
    else if (gpa >= 3.5) standing = 'Cum Laude (Dean\'s List)';
    else if (gpa < 2.0 && totalCredits > 0) standing = 'Academic Probation Warning';

    return {
      gpa: gpa.toFixed(2),
      totalCredits,
      totalPoints: totalPoints.toFixed(1),
      standing,
    };
  }, [courses]);

  // Aspect Ratio Calculator State
  const [arWidth, setArWidth] = useState<number>(1920);
  const [arHeight, setArHeight] = useState<number>(1080);
  const [arNewWidth, setArNewWidth] = useState<number>(1280);
  const [arNewHeight, setArNewHeight] = useState<number>(720);

  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

  const arRatio = useMemo(() => {
    const w = Math.round(arWidth) || 1;
    const h = Math.round(arHeight) || 1;
    const d = gcd(w, h);
    return `${w / d}:${h / d}`;
  }, [arWidth, arHeight]);

  // DPI / PPI Calculator State
  const [dpiMode, setDpiMode] = useState<'screen' | 'print'>('screen');
  const [dpiWidth, setDpiWidth] = useState<string>('3840');
  const [dpiHeight, setDpiHeight] = useState<string>('2160');
  const [dpiDiagonal, setDpiDiagonal] = useState<string>('27');

  const [printImageW, setPrintImageW] = useState<string>('3000');
  const [printImageH, setPrintImageH] = useState<string>('2000');
  const [printTargetDpi, setPrintTargetDpi] = useState<string>('300');

  const screenPresets = [
    { label: '27" 4K UHD', w: '3840', h: '2160', d: '27' },
    { label: '24" 1080p FHD', w: '1920', h: '1080', d: '24' },
    { label: '27" 1440p QHD', w: '2560', h: '1440', d: '27' },
    { label: '16" MacBook Pro', w: '3456', h: '2234', d: '16.2' },
    { label: 'iPhone 16 Pro', w: '2622', h: '1206', d: '6.3' },
    { label: '55" 4K TV', w: '3840', h: '2160', d: '55' },
  ];

  const printDpiPresets = ['72', '150', '300', '600'];

  const dpiResult = useMemo(() => {
    const w = parseFloat(dpiWidth) || 0;
    const h = parseFloat(dpiHeight) || 0;
    const d = parseFloat(dpiDiagonal) || 0;
    if (w <= 0 || h <= 0 || d <= 0) return null;

    const diagPx = Math.sqrt(w * w + h * h);
    const ppi = diagPx / d;
    const dotPitchMm = ppi > 0 ? 25.4 / ppi : 0;
    const totalPixels = w * h;
    const megapixels = totalPixels / 1000000;
    const div = gcd(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
    const aspectRatio = `${Math.round(w) / div}:${Math.round(h) / div}`;
    const widthInches = ppi > 0 ? w / ppi : 0;
    const heightInches = ppi > 0 ? h / ppi : 0;
    const viewingDistInches = ppi > 0 ? 3438 / ppi : 0;

    return {
      ppi: ppi.toFixed(2),
      dotPitchMm: dotPitchMm.toFixed(4),
      dotPitchMicrons: (dotPitchMm * 1000).toFixed(1),
      megapixels: megapixels.toFixed(2),
      aspectRatio,
      dimensionsInches: `${widthInches.toFixed(2)}" × ${heightInches.toFixed(2)}"`,
      dimensionsCm: `${(widthInches * 2.54).toFixed(1)} cm × ${(heightInches * 2.54).toFixed(1)} cm`,
      viewingDistance: `${viewingDistInches.toFixed(1)}" (${(viewingDistInches * 2.54).toFixed(1)} cm)`,
    };
  }, [dpiWidth, dpiHeight, dpiDiagonal]);

  const printResult = useMemo(() => {
    const pw = parseFloat(printImageW) || 0;
    const ph = parseFloat(printImageH) || 0;
    const pdpi = parseFloat(printTargetDpi) || 1;
    if (pw <= 0 || ph <= 0 || pdpi <= 0) return null;

    const widthInches = pw / pdpi;
    const heightInches = ph / pdpi;
    const widthCm = widthInches * 2.54;
    const heightCm = heightInches * 2.54;
    const megapixels = (pw * ph) / 1000000;

    let quality = 'Standard (Draft / Preview)';
    let qualityColor = 'text-amber-700 bg-amber-50 border-amber-200';
    if (pdpi >= 300) {
      quality = 'Gallery & Fine Art Offset Quality (300+ DPI)';
      qualityColor = 'text-emerald-700 bg-emerald-50 border-emerald-200';
    } else if (pdpi >= 200) {
      quality = 'High Quality Photo & Book Printing (200-299 DPI)';
      qualityColor = 'text-blue-700 bg-blue-50 border-blue-200';
    } else if (pdpi >= 150) {
      quality = 'Standard Poster & Large Display Print (150-199 DPI)';
      qualityColor = 'text-indigo-700 bg-indigo-50 border-indigo-200';
    }

    return {
      widthInches: widthInches.toFixed(2),
      heightInches: heightInches.toFixed(2),
      widthCm: widthCm.toFixed(1),
      heightCm: heightCm.toFixed(1),
      megapixels: megapixels.toFixed(2),
      quality,
      qualityColor,
    };
  }, [printImageW, printImageH, printTargetDpi]);

  // Scientific Calculator State
  const [calcExpr, setCalcExpr] = useState<string>('0');
  const [calcPrev, setCalcPrev] = useState<string>('');
  const [isRad, setIsRad] = useState<boolean>(true);

  const handleCalcBtn = (val: string) => {
    if (val === 'C' || val === 'AC') {
      setCalcExpr('0');
      setCalcPrev('');
    } else if (val === 'DEL') {
      setCalcExpr((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'));
    } else if (val === '=') {
      try {
        // Safe evaluation of standard math expressions
        let expr = calcExpr
          .replace(/×/g, '*')
          .replace(/÷/g, '/')
          .replace(/π/g, 'Math.PI')
          .replace(/e/g, 'Math.E')
          .replace(/sin\(/g, isRad ? 'Math.sin(' : 'Math.sin((Math.PI/180)*')
          .replace(/cos\(/g, isRad ? 'Math.cos(' : 'Math.cos((Math.PI/180)*')
          .replace(/tan\(/g, isRad ? 'Math.tan(' : 'Math.tan((Math.PI/180)*')
          .replace(/sqrt\(/g, 'Math.sqrt(')
          .replace(/ln\(/g, 'Math.log(')
          .replace(/log\(/g, 'Math.log10(')
          .replace(/\^/g, '**');

        // Only allow safe characters: digits, operators, Math functions, parens, decimal
        if (!/^[0-9+\-*/().,Math.PIEsincoztasqrtlog10 ]+$/.test(expr)) {
          throw new Error('Invalid input');
        }
        // eslint-disable-next-line no-new-func
        const res = Function(`'use strict'; return (${expr})`)();
        const rounded = Number(res.toFixed(8)).toString();
        setCalcPrev(`${calcExpr} =`);
        setCalcExpr(rounded);
      } catch {
        setCalcExpr('Error');
      }
    } else {
      setCalcExpr((prev) => (prev === '0' || prev === 'Error' ? val : prev + val));
    }
  };

  // 1. Percentage Calculations
  const percentageResult = useMemo(() => {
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
  }, [percMode, pVal1, pVal2, revDirection]);

  // 2. Age Calculations
  const ageResult = useMemo(() => {
    if (!birthDate || !targetDate) return null;
    const start = new Date(birthDate + 'T00:00:00');
    const end = new Date(targetDate + 'T00:00:00');
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
      return { error: 'Target date must be on or after birth date' };
    }

    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();

    if (days < 0) {
      months -= 1;
      const prevMonth = new Date(end.getFullYear(), end.getMonth(), 0);
      days += prevMonth.getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const totalDays = Math.floor((end.getTime() - start.getTime()) / 86400000);
    const totalMonths = years * 12 + months;
    const totalWeeks = Math.floor(totalDays / 7);
    const totalHours = totalDays * 24;
    const totalMinutes = totalHours * 60;
    const bornWeekday = getBornWeekday(start);
    const nextMilestone = getNextAgeMilestone(start, end);

    // Next birthday calculation
    const thisYearBirthday = new Date(end.getFullYear(), start.getMonth(), start.getDate());
    if (thisYearBirthday < end) {
      thisYearBirthday.setFullYear(end.getFullYear() + 1);
    }
    const daysToBirthday = Math.ceil((thisYearBirthday.getTime() - end.getTime()) / 86400000);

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
    };
  }, [birthDate, targetDate]);

  // 3. Date Difference Calculations
  const dateDiffResult = useMemo(() =>
    toolId === 'date-difference-calculator' ? countDateRange(startDate, endDate, includeEndDay) : null,
    [toolId, startDate, endDate, includeEndDay]);

  // 4. Discount Calculations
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

  // 5. Tip Calculations
  const tipResult = useMemo(() => {
    const bill = parseFloat(billAmount);
    const rate = parseFloat(tipRate);
    const count = Number(splitCount);
    const taxRate = Number(tipTaxPercent);
    if (!Number.isFinite(bill) || !Number.isFinite(rate) || !Number.isFinite(taxRate) ||
        bill < 0 || rate < 0 || taxRate < 0 || !Number.isSafeInteger(count) || count < 1) return null;

    const cents = (amount: number) => Math.round((amount + Number.EPSILON) * 100);
    const money = (amountInCents: number) => (amountInCents / 100).toFixed(2);
    const billCents = cents(bill);
    const taxCents = cents(billCents / 100 * taxRate / 100);
    const baseForTip = tipPreTax ? billCents : billCents + taxCents;
    let tipCents = cents(baseForTip / 100 * rate / 100);
    const assistantCents = toolId === 'haircut-tip-calculator'
      ? Math.max(0, cents(Number.isFinite(parseFloat(hairAssistantTip)) ? parseFloat(hairAssistantTip) : 0))
      : 0;
    let totalCents = billCents + taxCents + tipCents + assistantCents;
    if (tipRounding === 'round-total') totalCents = Math.ceil(totalCents / 100) * 100;
    if (tipRounding === 'round-person') totalCents = Math.ceil(totalCents / count / 100) * 100 * count;
    if (!Number.isSafeInteger(totalCents)) return null;
    tipCents = totalCents - billCents - taxCents - assistantCents;

    const lowerShare = Math.floor(totalCents / count);
    const higherCount = totalCents % count;
    const lowerCount = count - higherCount;
    const group = (size: number, share: number) =>
      size + (size === 1 ? ' guest pays ' : ' guests pay ') + tipCurrency + money(share);
    const allocation = higherCount ? group(lowerCount, lowerShare) + ' and ' + group(higherCount, lowerShare + 1) + '.' : '';
    const perPersonTip = (tipCents + assistantCents) / count / 100;
    const perPersonFoodAndTax = (billCents + taxCents) / count / 100;

    return {
      bill: money(billCents),
      taxAmount: money(taxCents),
      tip: money(tipCents),
      assistantTip: money(assistantCents),
      totalCombinedTip: money(tipCents + assistantCents),
      total: money(totalCents),
      allocation,
      perPersonTotal: money(lowerShare),
      perPersonTip: perPersonTip.toFixed(2),
      perPersonFoodAndTax: perPersonFoodAndTax.toFixed(2),
      effectiveTipPercent: baseForTip > 0 ? ((tipCents / baseForTip) * 100).toFixed(1) : rate.toFixed(1),
      comparisons: ['15', '18', '20', '25']
        .filter((r) => r !== tipRate)
        .map((r) => {
          const cmpTip = cents((baseForTip / 100) * (Number(r) / 100));
          const cmpTot = billCents + taxCents + cmpTip + assistantCents;
          return {
            rate: r,
            tip: money(cmpTip),
            total: money(cmpTot),
            perPerson: money(Math.round(cmpTot / count)),
          };
        }),
    };
  }, [billAmount, tipRate, splitCount, tipTaxPercent, tipPreTax, tipRounding, tipCurrency, toolId, hairAssistantTip]);

  const handleCopyTipSummary = () => {
    if (!tipResult) return;
    const count = parseInt(splitCount, 10) || 1;
    const isHaircut = toolId === 'haircut-tip-calculator';
    const summary = [
      isHaircut ? `Salon & Haircut Tip Summary:` : `🧾 Restaurant Bill Split Summary:`,
      `• ${isHaircut ? 'Service Subtotal' : 'Food Subtotal'}: ${tipCurrency}${tipResult.bill}`,
      parseFloat(tipResult.taxAmount) > 0 ? `• Tax: ${tipCurrency}${tipResult.taxAmount}` : null,
      `• ${isHaircut ? 'Stylist Gratuity' : 'Gratuity'} (${tipRate}%): ${tipCurrency}${tipResult.tip}`,
      parseFloat(tipResult.assistantTip) > 0 ? `• Shampoo / Assistant Tip: ${tipCurrency}${tipResult.assistantTip}` : null,
      `• Grand Total: ${tipCurrency}${tipResult.total}`,
      tipResult.allocation || `• Split between ${count} guests: ${tipCurrency}${tipResult.perPersonTotal} each (${tipCurrency}${tipResult.perPersonTip} tip/person)`,
      `Calculated via ZixTool (https://zixtool.online/${toolId}/)`
    ].filter(Boolean).join('\n');

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(summary);
      setTipCopied(true);
      setTimeout(() => setTipCopied(false), 2200);
    }
  };

  const [shareCopied, setShareCopied] = useState<boolean>(false);

  const isShareableTool = [
    'tip-calculator',
    'restaurant-tip-calculator',
    'canadian-tip-calculator',
    'haircut-tip-calculator',
    'percentage-calculator',
    'reverse-percentage-calculator',
    'percentage-increase-calculator',
    'percentage-difference-calculator',
    'age-calculator',
    'chronological-age-calculator',
    'discount-calculator',
    'body-fat-percentage-calculator',
    'army-body-fat-calculator',
  ].includes(toolId);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.search) return;
    const p = new URLSearchParams(window.location.search);
    const numOk = (v: string | null) => v !== null && /^-?\d+(?:\.\d+)?$/.test(v.trim());
    const dateOk = (v: string | null) => v !== null && /^\d{4}-\d{2}-\d{2}$/.test(v.trim());
    const currencies = ['$', 'CA$', '€', '£', 'zł'];

    if (toolId.includes('tip-calculator')) {
      if (numOk(p.get('bill'))) setBillAmount(p.get('bill')!);
      if (numOk(p.get('rate'))) setTipRate(p.get('rate')!);
      if (numOk(p.get('split'))) setSplitCount(p.get('split')!);
      if (numOk(p.get('tax'))) setTipTaxPercent(p.get('tax')!);
      if (p.get('pre') === '0') setTipPreTax(false);
      if (p.get('cur') && currencies.includes(p.get('cur')!)) setTipCurrency(p.get('cur')!);
    } else if (toolId.includes('percentage')) {
      const m = p.get('m');
      if (m && ['calc', 'isWhat', 'change', 'difference', 'reverse'].includes(m)) {
        setPercMode(m as typeof percMode);
      }
      if (numOk(p.get('p1'))) setPVal1(p.get('p1')!);
      if (numOk(p.get('p2'))) setPVal2(p.get('p2')!);
    } else if (toolId === 'age-calculator' || toolId === 'chronological-age-calculator') {
      if (p.get('m') === 'difference') setAgeMode('difference');
      if (dateOk(p.get('dob'))) setBirthDate(p.get('dob')!);
      if (dateOk(p.get('to'))) setTargetDate(p.get('to')!);
      if (dateOk(p.get('dob2'))) setAgeSecondDob(p.get('dob2')!);
    } else if (toolId === 'discount-calculator') {
      if (numOk(p.get('price'))) setOrigPrice(p.get('price')!);
      if (numOk(p.get('disc'))) setDiscountPercent(p.get('disc')!);
      if (numOk(p.get('extra'))) setExtraDiscountPercent(p.get('extra')!);
      if (numOk(p.get('tax'))) setSalesTaxPercent(p.get('tax')!);
      if (p.get('cur') && ['$', 'CA$', '€', '£'].includes(p.get('cur')!)) setDiscCurrency(p.get('cur')!);
    } else if (toolId === 'body-fat-percentage-calculator' || toolId === 'army-body-fat-calculator') {
      if (p.get('g') === 'female' || p.get('g') === 'male') setBfGender(p.get('g') as 'male' | 'female');
      if (p.get('u') === 'metric' || p.get('u') === 'imperial') setBfUnit(p.get('u') as 'metric' | 'imperial');
      if (numOk(p.get('age'))) setBfAge(p.get('age')!);
      if (numOk(p.get('h'))) setBfHeight(p.get('h')!);
      if (numOk(p.get('w'))) setBfWeight(p.get('w')!);
      if (numOk(p.get('n'))) setBfNeck(p.get('n')!);
      if (numOk(p.get('wa'))) setBfWaist(p.get('wa')!);
      if (numOk(p.get('hip'))) setBfHip(p.get('hip')!);
    }
  }, [toolId]);

  const handleCopyShareLink = () => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (toolId.includes('tip-calculator')) {
      params.set('bill', billAmount);
      params.set('rate', tipRate);
      params.set('split', splitCount);
      if (parseFloat(tipTaxPercent) > 0) params.set('tax', tipTaxPercent);
      params.set('cur', tipCurrency);
    } else if (toolId.includes('percentage')) {
      params.set('m', percMode);
      params.set('p1', pVal1);
      params.set('p2', pVal2);
    } else if (toolId === 'age-calculator' || toolId === 'chronological-age-calculator') {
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
    } else if (toolId === 'body-fat-percentage-calculator' || toolId === 'army-body-fat-calculator') {
      params.set('g', bfGender);
      params.set('u', bfUnit);
      params.set('age', bfAge);
      params.set('h', bfHeight);
      params.set('w', bfWeight);
      params.set('n', bfNeck);
      params.set('wa', bfWaist);
      if (bfGender === 'female') params.set('hip', bfHip);
    }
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
      {(toolId === 'percentage-calculator' || toolId === 'reverse-percentage-calculator' || toolId === 'percentage-increase-calculator' || toolId === 'percentage-difference-calculator') && (
        <div class="space-y-6">
          <div class="flex flex-wrap gap-2 border-b border-slate-200/80 pb-4">
            <button
              type="button"
              onClick={() => setPercMode('calc')}
              class={`px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                percMode === 'calc'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              What is X% of Y?
            </button>
            <button
              type="button"
              onClick={() => setPercMode('isWhat')}
              class={`px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                percMode === 'isWhat'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              X is what % of Y?
            </button>
            <button
              type="button"
              onClick={() => setPercMode('change')}
              class={`px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                percMode === 'change'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              % Change from X to Y
            </button>
            <button type="button" aria-pressed={percMode === 'difference'} onClick={() => setPercMode('difference')}
              class={`px-4 py-2 text-xs font-semibold rounded-xl ${percMode === 'difference' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              Percentage difference
            </button>
            <button type="button" aria-pressed={percMode === 'reverse'} onClick={() => setPercMode('reverse')}
              class={`px-4 py-2 text-xs font-semibold rounded-xl ${percMode === 'reverse' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              Reverse %
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            {percMode === 'calc' && (
              <>
                <div class="space-y-1.5">
                  <label class="block text-xs font-bold text-slate-700">Percentage (%)</label>
                  <input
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
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition ${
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
                  <label class="block text-xs font-bold text-slate-700">Of Number (Base Value)</label>
                  <input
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
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition ${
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
                  <label class="block text-xs font-bold text-slate-700">Number X (Numerator)</label>
                  <input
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
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition ${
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
                  <label class="block text-xs font-bold text-slate-700">Is what % of Number Y (Denominator)</label>
                  <input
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
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition ${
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
                  <label for="percentage-first" class="block text-xs font-bold text-slate-700">{percMode === 'difference' ? 'First measurement' : 'Initial Value (From)'}</label>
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
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition ${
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
                  <label for="percentage-second" class="block text-xs font-bold text-slate-700">{percMode === 'difference' ? 'Second measurement' : 'Final Value (To)'}</label>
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
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition ${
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

            {percMode === 'reverse' && (
              <>
                <div class="sm:col-span-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setRevDirection('decrease')}
                    class={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition ${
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
                    class={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition ${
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
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition ${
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
      {(toolId === 'age-calculator' || toolId === 'chronological-age-calculator') && (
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
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:border-emerald-500 font-medium"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Age as of Date</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:border-emerald-500 font-medium"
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
                  <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-emerald-200/80/60 text-sm">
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
                </div>
              )}
            </>
          ) : (
            <>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Person 1 Date of Birth</label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 font-medium"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Person 2 Date of Birth</label>
                  <input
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

      {(toolId === 'age-calculator' || toolId === 'chronological-age-calculator') && ageMode !== 'year' && <BirthYearCalculator />}

      {/* Date Difference Calculator */}
      {toolId === 'date-difference-calculator' && (
        <div class="space-y-6">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1" for="range-start">Start Date</label>
              <input
                type="date"
                id="range-start"
                value={startDate}
                onChange={(e) => setStartDate((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1" for="range-end">End Date</label>
              <input
                type="date"
                id="range-end"
                value={endDate}
                onChange={(e) => setEndDate((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
              />
            </div>
          </div>

          <label class="flex items-center space-x-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includeEndDay}
              onChange={(e) => setIncludeEndDay((e.target as HTMLInputElement).checked)}
              class="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            <span>Include end day in count (adds 1 calendar day)</span>
          </label>

          {dateDiffResult && (
            <div class="p-6 bg-emerald-50/70 border border-emerald-200/80 rounded-xl space-y-4">
              <div>
                <span class="text-xs uppercase font-bold tracking-wider text-emerald-700">Elapsed Calendar Time</span>
                <div class="text-3xl sm:text-4xl font-extrabold text-emerald-950 mt-1">
                  {dateDiffResult.totalDays.toLocaleString()} Days
                </div>
                <div class="text-sm text-emerald-800 mt-1">
                  Equivalent to {dateDiffResult.weeks} weeks and {dateDiffResult.remDays} days
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3 pt-4 border-t border-emerald-200/80/60 text-sm">
                <div class="bg-white/80 p-3 rounded-lg">
                  <div class="text-xs text-slate-500">Workdays (Mon–Fri)</div>
                  <div class="font-bold text-slate-900">{dateDiffResult.weekdays} days</div>
                </div>
                <div class="bg-white/80 p-3 rounded-lg">
                  <div class="text-xs text-slate-500">Weekend Days (Sat–Sun)</div>
                  <div class="font-bold text-slate-900">{dateDiffResult.weekends} days</div>
                </div>
                {dateDiffResult.federalWorkdays !== null && (
                  <div class="col-span-2 bg-white/80 p-3 rounded-lg">
                    <div class="text-xs text-slate-500">US federal workdays (observed holidays excluded)</div>
                    <div class="font-bold text-slate-900">{dateDiffResult.federalWorkdays} days</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Discount Calculator */}
      {toolId === 'discount-calculator' && (
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDiscMode('sale')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition ${
                  discMode === 'sale' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Sale Price &amp; Stacked Coupons
              </button>
              <button
                type="button"
                onClick={() => { setDiscMode('find-pct'); setDiscAltVal1('100'); setDiscAltVal2('72'); }}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition ${
                  discMode === 'find-pct' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Find % Off
              </button>
              <button
                type="button"
                onClick={() => { setDiscMode('find-original'); setDiscAltVal1('80'); setDiscAltVal2('20'); }}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition ${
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
              <option value="€">€ EUR</option>
              <option value="£">£ GBP</option>
            </select>
          </div>

          {discMode === 'sale' ? (
            <>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Original Price ({discCurrency})</label>
                  <input
                    type="number"
                    value={origPrice}
                    onInput={(e) => setOrigPrice((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-lg"
                    placeholder="100"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Discount (%)</label>
                  <input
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
                        class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition ${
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
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Extra Stacked Discount (%)</label>
                  <input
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
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Sales Tax (%) [Optional]</label>
                  <input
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
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    {discMode === 'find-pct' ? `Original Sticker Price (${discCurrency})` : `Discounted Sale Price (${discCurrency})`}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={discAltVal1}
                    onInput={(e) => setDiscAltVal1((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white font-mono text-lg font-bold"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    {discMode === 'find-pct' ? `Sale Price Paid (${discCurrency})` : 'Discount Rate (%)'}
                  </label>
                  <input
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
                    <CopyResultButton value={discMode === 'find-pct' ? `${discAltResult.discountPct.toFixed(2)}% off` : `${discCurrency}${discAltResult.originalPrice.toFixed(2)}`} />
                  </div>
                  <div class="grid grid-cols-2 gap-3 text-sm pt-2">
                    <div class="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
                      <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Amount Saved</div>
                      <div class="font-bold font-mono text-emerald-700 mt-0.5">{discCurrency}{discAltResult.savings.toFixed(2)}</div>
                    </div>
                    <div class="bg-white/80 p-3 rounded-lg">
                      <div class="text-xs text-slate-500">Original vs Sale</div>
                      <div class="font-bold text-slate-900">{discCurrency}{discAltResult.originalPrice.toFixed(2)} → {discCurrency}{discAltResult.salePrice.toFixed(2)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* Tip Calculator */}
      {(toolId === 'tip-calculator' || toolId === 'restaurant-tip-calculator' || toolId === 'canadian-tip-calculator' || toolId === 'haircut-tip-calculator') && (
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTipMode('standard')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition ${
                  tipMode === 'standard' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Calculate Tip &amp; Split
              </button>
              <button
                type="button"
                onClick={() => setTipMode('reverse')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition ${
                  tipMode === 'reverse' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Reverse Tip (What % Paid?)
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
                <option value="€">€ EUR</option>
                <option value="£">£ GBP</option>
                <option value="zł">zł PLN</option>
              </select>
            </div>
          </div>

          {tipMode === 'reverse' ? (
            <div class="space-y-5">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Bill Subtotal ({tipCurrency})</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={billAmount}
                    onInput={(e) => setBillAmount((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 font-mono text-lg"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Total Amount Paid ({tipCurrency})</label>
                  <input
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
            </div>
          ) : (
            <>
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-2xs font-bold text-slate-500 uppercase tracking-wider mr-1">Service Presets:</span>
                {[
                  { label: 'Cafe / Europe', rate: '10' },
                  { label: 'Delivery', rate: '15' },
                  { label: 'Restaurant', rate: '18' },
                  { label: 'Salon / Barber', rate: '20' },
                  { label: 'Fine Dining', rate: '25' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setTipRate(preset.rate)}
                    class={`px-2.5 py-1 text-2xs font-semibold rounded-lg border transition ${
                      tipRate === preset.rate
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Bill Subtotal ({tipCurrency})</label>
              <input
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
              <label class="block text-xs font-semibold text-slate-700 mb-1">Tip Percentage (%)</label>
              <div class="flex space-x-1 mb-2">
                {['10', '15', '18', '20', '25'].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setTipRate(rate)}
                    class={`flex-1 py-1 text-xs font-medium rounded transition-colors ${
                      tipRate === rate ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {rate}%
                  </button>
                ))}
              </div>
              <div class="relative">
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={tipRate}
                  onInput={(e) => setTipRate((e.target as HTMLInputElement).value)}
                  class="w-full px-4 py-1.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-sm"
                  placeholder="Custom %"
                />
                <span class="absolute right-3 top-1.5 text-xs text-slate-400 font-mono">%</span>
              </div>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Split Between (Guests)</label>
              <div class="flex items-center space-x-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const cur = parseInt(splitCount, 10) || 1;
                    if (cur > 1) setSplitCount(String(cur - 1));
                  }}
                  class="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-bold transition"
                  title="Decrease diners"
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  value={splitCount}
                  onInput={(e) => setSplitCount((e.target as HTMLInputElement).value)}
                  class="flex-1 px-3 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-lg text-center"
                />
                <button
                  type="button"
                  onClick={() => {
                    const cur = parseInt(splitCount, 10) || 1;
                    setSplitCount(String(cur + 1));
                  }}
                  class="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-bold transition"
                  title="Increase diners"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Advanced Tipping Controls: Tax & Rounding */}
          <div class="p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-3 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2">
                <label class="font-semibold text-slate-700">Optional Sales Tax (%):</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={tipTaxPercent}
                  onInput={(e) => setTipTaxPercent((e.target as HTMLInputElement).value)}
                  class="w-16 px-2 py-1 rounded border border-slate-300 focus:border-emerald-500 font-mono"
                  placeholder="0"
                />
              </div>
              {parseFloat(tipTaxPercent) > 0 && (
                <div class="flex items-center gap-2">
                  <span class="text-slate-600">Calculate tip on:</span>
                  <button
                    type="button"
                    onClick={() => setTipPreTax(true)}
                    class={`px-2.5 py-1 rounded font-medium transition ${
                      tipPreTax ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    Pre-tax Subtotal (Recommended)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipPreTax(false)}
                    class={`px-2.5 py-1 rounded font-medium transition ${
                      !tipPreTax ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    Post-tax Total
                  </button>
                </div>
              )}
            </div>

            <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/60">
              <span class="font-semibold text-slate-700">Rounding Options:</span>
              <button
                type="button"
                onClick={() => setTipRounding('none')}
                class={`px-2.5 py-1 rounded font-medium transition ${
                  tipRounding === 'none' ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Exact Cents
              </button>
              <button
                type="button"
                onClick={() => setTipRounding('round-total')}
                class={`px-2.5 py-1 rounded font-medium transition ${
                  tipRounding === 'round-total' ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Round Up Total Bill ({tipCurrency})
              </button>
              <button
                type="button"
                onClick={() => setTipRounding('round-person')}
                class={`px-2.5 py-1 rounded font-medium transition ${
                  tipRounding === 'round-person' ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Round Up Per Person ({tipCurrency})
              </button>
            </div>
            {toolId === 'haircut-tip-calculator' && (
              <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="font-semibold text-slate-700">Shampoo / Assistant Cash Tip:</span>
                  {['0', '3', '5', '10'].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setHairAssistantTip(amt)}
                      class={`px-2 py-0.5 rounded font-medium transition ${
                        hairAssistantTip === amt ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {amt === '0' ? 'None' : `+${tipCurrency}${amt}`}
                    </button>
                  ))}
                  <input
                    type="number"
                    min="0"
                    step="1"
                    aria-label="Shampoo or assistant tip amount"
                    value={hairAssistantTip}
                    onInput={(e) => setHairAssistantTip((e.target as HTMLInputElement).value)}
                    class="w-16 px-2 py-0.5 rounded border border-slate-300 font-mono"
                  />
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="text-slate-500">Presets:</span>
                  {[
                    { label: 'Barber $35', bill: '35', rate: '20' },
                    { label: 'Cut & Style $65', bill: '65', rate: '20' },
                    { label: 'Color $180', bill: '180', rate: '20' },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setBillAmount(p.bill);
                        setTipRate(p.rate);
                        setSplitCount('1');
                      }}
                      class="px-2 py-0.5 rounded bg-white border border-slate-300 text-slate-700 hover:border-emerald-500"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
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
                    <div class="text-3xl sm:text-4xl font-extrabold text-slate-900 tabular-nums mt-1">{tipCurrency}{tipResult.perPersonTotal}</div>
                  )}
                </div>
                <div class="sm:text-right text-xs text-slate-600 space-y-0.5">
                  <div>Food &amp; Tax: <strong>{tipCurrency}{tipResult.perPersonFoodAndTax}</strong> / person</div>
                  <div>Gratuity: <strong>{tipCurrency}{tipResult.perPersonTip}</strong> / person</div>
                </div>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-200 text-sm">
                <div class="bg-white p-3 rounded-lg border border-slate-200">
                  <div class="text-2xs text-slate-500 uppercase font-bold">Food Subtotal</div>
                  <div class="font-bold font-mono text-slate-900 mt-0.5">{tipCurrency}{tipResult.bill}</div>
                </div>
                {parseFloat(tipResult.taxAmount) > 0 && (
                  <div class="bg-white p-3 rounded-lg border border-slate-200">
                    <div class="text-2xs text-slate-500 uppercase font-bold">Sales Tax ({tipTaxPercent}%)</div>
                    <div class="font-bold font-mono text-slate-900 mt-0.5">{tipCurrency}{tipResult.taxAmount}</div>
                  </div>
                )}
                <div class="bg-white p-3 rounded-lg border border-slate-200">
                  <div class="text-2xs text-slate-500 uppercase font-bold">Total Gratuity ({tipRate}%)</div>
                  <div class="font-bold font-mono text-emerald-700 mt-0.5">{tipCurrency}{tipResult.tip}</div>
                </div>
                {parseFloat(tipResult.assistantTip) > 0 && (
                  <div class="bg-white p-3 rounded-lg border border-slate-200">
                    <div class="text-2xs text-slate-500 uppercase font-bold">Assistant Cash Tip</div>
                    <div class="font-bold font-mono text-emerald-700 mt-0.5">{tipCurrency}{tipResult.assistantTip}</div>
                  </div>
                )}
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
                      <span class="font-mono">{tipCurrency}{c.tip} tip · {tipCurrency}{c.total}</span>
                    </div>
                  ))}
                </div>
              )}

              <div class="pt-2 flex flex-wrap items-center justify-between gap-3">
                <span class="text-2xs text-slate-600">
                  {tipRounding !== 'none'
                    ? `* Rounded up: effective gratuity rate ${tipResult.effectiveTipPercent}%`
                    : `* Exact calculation: 100% computed locally in browser memory`}
                </span>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBillAmount(toolId === 'haircut-tip-calculator' ? '45' : '65');
                      setTipRate(toolId === 'haircut-tip-calculator' ? '20' : '18');
                      setSplitCount('2');
                      setTipTaxPercent('0');
                      setHairAssistantTip('0');
                      setTipRounding('none');
                    }}
                    class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyTipSummary}
                    class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition"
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

      {/* Body Fat & Army Body Fat Percentage Calculator */}
      {(toolId === 'body-fat-percentage-calculator' || toolId === 'army-body-fat-calculator') && (
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
            <div class="flex items-center gap-3">
              <span class="text-xs font-bold text-slate-700">Gender:</span>
              <div class="flex gap-2">
                <button
                  type="button"
                  onClick={() => setBfGender('male')}
                  class={`px-4 py-2 text-xs font-semibold rounded-xl transition ${
                    bfGender === 'male' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Male
                </button>
                <button
                  type="button"
                  onClick={() => setBfGender('female')}
                  class={`px-4 py-2 text-xs font-semibold rounded-xl transition ${
                    bfGender === 'female' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Female
                </button>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-xs font-bold text-slate-700">Units:</span>
              <button
                type="button"
                onClick={() => switchBfUnit('imperial')}
                class={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                  bfUnit === 'imperial' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                US (in / lbs)
              </button>
              <button
                type="button"
                onClick={() => switchBfUnit('metric')}
                class={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                  bfUnit === 'metric' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Metric (cm / kg)
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Age (Years)</label>
              <input
                type="number"
                min="14"
                max="100"
                value={bfAge}
                onInput={(e) => setBfAge((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-base"
              />
              <span class="text-2xs text-slate-500 mt-1 block">Used for Army AR 600-9 &amp; BMI comparison</span>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">
                Height ({bfUnit === 'imperial' ? 'inches' : 'cm'})
              </label>
              <input
                type="number"
                step="0.1"
                value={bfHeight}
                onInput={(e) => setBfHeight((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-base"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">
                Weight ({bfUnit === 'imperial' ? 'lbs' : 'kg'})
              </label>
              <input
                type="number"
                step="0.1"
                value={bfWeight}
                onInput={(e) => setBfWeight((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-base"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">
                Neck Circumference ({bfUnit === 'imperial' ? 'inches' : 'cm'})
              </label>
              <input
                type="number"
                step="0.1"
                value={bfNeck}
                onInput={(e) => setBfNeck((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-base"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">
                Waist / Abdomen ({bfUnit === 'imperial' ? 'inches' : 'cm'})
              </label>
              <input
                type="number"
                step="0.1"
                value={bfWaist}
                onInput={(e) => setBfWaist((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-base"
              />
              <span class="text-2xs text-slate-500 mt-1 block">Navel level (Army / men) or narrowest waist</span>
            </div>
            {bfGender === 'female' && (
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">
                  Hip Circumference ({bfUnit === 'imperial' ? 'inches' : 'cm'})
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={bfHip}
                  onInput={(e) => setBfHip((e.target as HTMLInputElement).value)}
                  class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-base"
                />
                <span class="text-2xs text-slate-500 mt-1 block">Widest part of hips / buttocks</span>
              </div>
            )}
          </div>

          <div class="p-5 sm:p-6 bg-slate-50 border border-slate-200 border-l-4 border-l-emerald-700 rounded-xl space-y-5">
            {toolId === 'army-body-fat-calculator' ? (
              <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <span class="text-xs font-bold text-emerald-800 uppercase tracking-wider">2023+ U.S. Army One-Site Body Fat (AR 600-9)</span>
                  <div class="text-3xl sm:text-4xl font-extrabold text-slate-900 font-mono mt-1">
                    {bfResult.armyOneSitePercent.toFixed(1)}% <span class="text-lg font-bold text-slate-600">(Rounded {bfResult.armyRoundedPercent}%)</span>
                  </div>
                </div>
                <span class={`inline-flex px-3 py-1 rounded-md text-xs font-bold border ${bfResult.armyPasses ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'}`}>
                  {bfResult.armyPasses ? `Passes ≤${bfResult.armyMaxLimit}% Army limit` : `Exceeds ${bfResult.armyMaxLimit}% Army limit`}
                </span>
              </div>
            ) : (
              <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <span class="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">Estimated Body Fat (U.S. Navy Method)</span>
                  <div class="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-mono mt-1">
                    {bfResult.navyPercent.toFixed(1)}%
                  </div>
                </div>
                <div class="flex items-center gap-2">
                  <span class={`inline-flex px-3 py-1 rounded-md text-xs font-bold border ${bfResult.badgeColor}`}>
                    {bfResult.category}
                  </span>
                  <CopyResultButton value={`${bfResult.navyPercent.toFixed(1)}%`} />
                </div>
              </div>
            )}

            <div class="space-y-1.5">
              <div class="flex justify-between text-2xs font-semibold text-slate-500">
                <span>Essential (2%)</span>
                <span>Athletes</span>
                <span>Fitness</span>
                <span>Average</span>
                <span>35%+</span>
              </div>
              <div class="relative h-2.5 rounded-full overflow-hidden bg-gradient-to-r from-amber-300 via-emerald-400 to-rose-400">
                <div
                  class="absolute top-0 bottom-0 w-1.5 -ml-0.75 bg-slate-900 rounded-full ring-2 ring-white transition-all duration-300"
                  style={`left: ${bfResult.markerPct}%`}
                />
              </div>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div class="p-3 bg-white rounded-lg border border-slate-200">
                <span class="text-2xs text-slate-500 uppercase font-bold tracking-wider">Fat Mass</span>
                <div class="font-bold text-slate-900 font-mono mt-0.5">{bfResult.fatMass.toFixed(1)} {bfUnit === 'imperial' ? 'lbs' : 'kg'}</div>
              </div>
              <div class="p-3 bg-white rounded-lg border border-slate-200">
                <span class="text-2xs text-slate-500 uppercase font-bold tracking-wider">Lean Body Mass</span>
                <div class="font-bold text-slate-900 font-mono mt-0.5">{bfResult.leanMass.toFixed(1)} {bfUnit === 'imperial' ? 'lbs' : 'kg'}</div>
              </div>
              {toolId === 'army-body-fat-calculator' ? (
                <div class="p-3 bg-white rounded-lg border border-slate-200">
                  <span class="text-2xs text-slate-500 uppercase font-bold tracking-wider">U.S. Navy Method</span>
                  <div class="font-bold text-slate-900 font-mono mt-0.5">{bfResult.navyPercent.toFixed(1)}%</div>
                  <span class="text-2xs text-slate-500">{bfResult.category}</span>
                </div>
              ) : (
                <div class="p-3 bg-white rounded-lg border border-slate-200">
                  <span class="text-2xs text-slate-500 uppercase font-bold tracking-wider">2023+ U.S. Army Tape</span>
                  <div class="font-bold text-slate-900 font-mono mt-0.5">{bfResult.armyOneSitePercent.toFixed(1)}% ({bfResult.armyRoundedPercent}%)</div>
                  <span class={`text-2xs font-semibold ${bfResult.armyPasses ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {bfResult.armyPasses ? `Passes ≤${bfResult.armyMaxLimit}% limit` : `Exceeds ${bfResult.armyMaxLimit}% limit`}
                  </span>
                </div>
              )}
              <div class="p-3 bg-white rounded-lg border border-slate-200">
                <span class="text-2xs text-slate-500 uppercase font-bold tracking-wider">BMI Estimate</span>
                <div class="font-bold text-slate-900 font-mono mt-0.5">{bfResult.bmiBodyFatPercent.toFixed(1)}%</div>
                <span class="text-2xs text-slate-500">BMI: {bfResult.bmi.toFixed(1)}</span>
              </div>
            </div>

            {toolId === 'army-body-fat-calculator' && (
              <div class="text-xs text-slate-700 bg-white px-3.5 py-2.5 rounded-lg border border-slate-200 leading-relaxed">
                <strong class="text-slate-900">AR 600-9 Directive 2023-11 Notes:</strong>{' '}
                Average 3 exhaled waist readings at the navel rounded down/nearest 0.5&nbsp;in (Table&nbsp;B-1 weight screen still governs first). Soldiers scoring <strong>540+ on ACFT (&ge;80/event)</strong> qualify for tape exemption; failures may request supplemental DXA, BOD&nbsp;POD, or InBody&nbsp;770 assessment.
              </div>
            )}

            <div class="text-xs text-slate-800 bg-white px-3.5 py-2.5 rounded-lg border border-slate-200 flex flex-wrap justify-between gap-2">
              <span>Target Fitness Body Fat Goal (<strong>{bfResult.targetFitnessPct}%</strong> keeping current lean mass):</span>
              <strong class="font-mono text-emerald-800">{bfResult.targetFitnessWeight.toFixed(1)} {bfUnit === 'imperial' ? 'lbs' : 'kg'}</strong>
            </div>
          </div>
        </div>
      )}

      {/* Sales Tax Calculator */}
      {toolId === 'sales-tax-calculator' && (
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
            <div class="inline-flex flex-wrap p-1 rounded-xl bg-slate-100/90 border border-slate-200/70 gap-1">
              <button
                type="button"
                onClick={() => setStMode('forward')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  stMode === 'forward' ? 'bg-white text-emerald-800 shadow-xs ring-1 ring-slate-950/[0.06]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Add Sales Tax (Before Tax)
              </button>
              <button
                type="button"
                onClick={() => setStMode('reverse')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  stMode === 'reverse' ? 'bg-white text-emerald-800 shadow-xs ring-1 ring-slate-950/[0.06]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Reverse Tax (Tax-Included)
              </button>
            </div>
            <select
              aria-label="Currency"
              value={stCurrency}
              onChange={(e) => setStCurrency((e.target as HTMLSelectElement).value)}
              class="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 shadow-2xs"
            >
              <option value="$">$ USD</option>
              <option value="CA$">CA$ CAD</option>
              <option value="€">€ EUR</option>
              <option value="£">£ GBP</option>
            </select>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">
                {stMode === 'forward' ? `Pre-Tax Subtotal (${stCurrency})` : `Tax-Inclusive Total (${stCurrency})`}
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={stAmount}
                onInput={(e) => setStAmount((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white font-mono text-lg font-bold"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Tax / VAT Rate (%)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={stRate}
                onInput={(e) => setStRate((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white font-mono text-lg font-bold"
              />
              <div class="flex flex-wrap gap-1 mt-1.5">
                {[
                  { label: 'AB 5%', r: '5' },
                  { label: 'CA 7.25%', r: '7.25' },
                  { label: 'NY 8.875%', r: '8.875' },
                  { label: 'ON 13%', r: '13' },
                  { label: 'EU 19%', r: '19' },
                  { label: 'UK 20%', r: '20' },
                ].map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setStRate(p.r)}
                    class={`px-2 py-0.5 text-2xs font-semibold rounded-md border transition cursor-pointer ${
                      stRate === p.r
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                        : 'border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {salesTaxResult && (
            <div class="p-5 sm:p-6 bg-slate-50 border border-slate-200 border-l-4 border-l-emerald-700 rounded-xl space-y-4">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <span class="text-[11px] uppercase font-bold tracking-wider text-emerald-800">
                    {stMode === 'forward' ? 'Final Total After Tax' : 'Pre-Tax Base Amount'}
                  </span>
                  <div class="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight tabular-nums mt-1 font-mono">
                    {stCurrency}{(stMode === 'forward' ? salesTaxResult.grossAmount : salesTaxResult.netAmount).toFixed(2)}
                  </div>
                </div>
                <CopyResultButton value={`${stCurrency}${(stMode === 'forward' ? salesTaxResult.grossAmount : salesTaxResult.netAmount).toFixed(2)}`} />
              </div>
              <div class="grid grid-cols-3 gap-3 pt-3.5 border-t border-slate-200 text-sm">
                <div class="bg-white p-3 rounded-lg border border-slate-200">
                  <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Before Tax</div>
                  <div class="font-bold font-mono text-slate-900 mt-0.5">{stCurrency}{salesTaxResult.netAmount.toFixed(2)}</div>
                </div>
                <div class="bg-white p-3 rounded-lg border border-slate-200">
                  <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Sales Tax ({stRate}%)</div>
                  <div class="font-bold font-mono text-emerald-700 mt-0.5">{stCurrency}{salesTaxResult.taxAmount.toFixed(2)}</div>
                </div>
                <div class="bg-white p-3 rounded-lg border border-slate-200">
                  <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Gross Total</div>
                  <div class="font-bold font-mono text-slate-900 mt-0.5">{stCurrency}{salesTaxResult.grossAmount.toFixed(2)}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Profit Margin & Markup Calculator */}
      {toolId === 'margin-calculator' && (
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
            <div class="inline-flex flex-wrap p-1 rounded-xl bg-slate-100/90 border border-slate-200/70 gap-1">
              <button
                type="button"
                onClick={() => setMgMode('from-price')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  mgMode === 'from-price' ? 'bg-white text-emerald-800 shadow-xs ring-1 ring-slate-950/[0.06]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cost &amp; Revenue &rarr; Margin
              </button>
              <button
                type="button"
                onClick={() => setMgMode('from-margin')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  mgMode === 'from-margin' ? 'bg-white text-emerald-800 shadow-xs ring-1 ring-slate-950/[0.06]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cost &amp; Target Margin % &rarr; Price
              </button>
            </div>
            <select
              aria-label="Currency"
              value={mgCurrency}
              onChange={(e) => setMgCurrency((e.target as HTMLSelectElement).value)}
              class="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 shadow-2xs"
            >
              <option value="$">$ USD</option>
              <option value="CA$">CA$ CAD</option>
              <option value="€">€ EUR</option>
              <option value="£">£ GBP</option>
            </select>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Unit Cost / COGS ({mgCurrency})</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={mgCost}
                onInput={(e) => setMgCost((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white font-mono text-lg font-bold"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">
                {mgMode === 'from-price' ? `Selling Price / Revenue (${mgCurrency})` : 'Target Gross Margin (%)'}
              </label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={mgSecond}
                onInput={(e) => setMgSecond((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white font-mono text-lg font-bold"
              />
            </div>
          </div>

          {'error' in marginResult ? (
            <p class="text-sm text-rose-600 font-semibold">{marginResult.error}</p>
          ) : (
            <div class="p-5 sm:p-6 bg-slate-50 border border-slate-200 border-l-4 border-l-emerald-700 rounded-xl grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div class="bg-white p-3.5 rounded-lg border border-slate-200">
                <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Gross Margin</div>
                <div class="text-xl font-extrabold text-emerald-800 font-mono mt-0.5">{marginResult.grossMarginPct.toFixed(2)}%</div>
              </div>
              <div class="bg-white p-3.5 rounded-lg border border-slate-200">
                <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Markup %</div>
                <div class="text-xl font-extrabold text-slate-900 font-mono mt-0.5">{marginResult.markupPct.toFixed(2)}%</div>
              </div>
              <div class="bg-white p-3.5 rounded-lg border border-slate-200">
                <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Gross Profit</div>
                <div class="text-xl font-extrabold text-emerald-700 font-mono mt-0.5">{mgCurrency}{marginResult.profit.toFixed(2)}</div>
              </div>
              <div class="bg-white p-3.5 rounded-lg border border-slate-200">
                <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Selling Price</div>
                <div class="text-xl font-extrabold text-slate-900 font-mono mt-0.5">{mgCurrency}{marginResult.revenue.toFixed(2)}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Salary to Hourly Calculator */}
      {toolId === 'salary-to-hourly-calculator' && (
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
            <div class="inline-flex flex-wrap p-1 rounded-xl bg-slate-100/90 border border-slate-200/70 gap-1">
              <button
                type="button"
                onClick={() => setSalPeriod('annual')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  salPeriod === 'annual' ? 'bg-white text-emerald-800 shadow-xs ring-1 ring-slate-950/[0.06]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Annual Salary &rarr; Hourly
              </button>
              <button
                type="button"
                onClick={() => setSalPeriod('hourly')}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  salPeriod === 'hourly' ? 'bg-white text-emerald-800 shadow-xs ring-1 ring-slate-950/[0.06]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Hourly Wage &rarr; Annual
              </button>
            </div>
            <select
              aria-label="Currency"
              value={salCurrency}
              onChange={(e) => setSalCurrency((e.target as HTMLSelectElement).value)}
              class="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 shadow-2xs"
            >
              <option value="$">$ USD</option>
              <option value="CA$">CA$ CAD</option>
              <option value="€">€ EUR</option>
              <option value="£">£ GBP</option>
            </select>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">
                {salPeriod === 'annual' ? `Annual Salary (${salCurrency})` : `Hourly Rate (${salCurrency})`}
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={salAmount}
                onInput={(e) => setSalAmount((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white font-mono text-lg font-bold"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Hours per Week</label>
              <input
                type="number"
                min="1"
                max="120"
                value={salHours}
                onInput={(e) => setSalHours((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white font-mono text-lg font-bold"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Weeks per Year</label>
              <input
                type="number"
                min="1"
                max="52"
                value={salWeeks}
                onInput={(e) => setSalWeeks((e.target as HTMLInputElement).value)}
                class="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white font-mono text-lg font-bold"
              />
            </div>
          </div>

          {salaryResult && (
            <div class="p-5 sm:p-6 bg-slate-50 border border-slate-200 border-l-4 border-l-emerald-700 rounded-xl space-y-4">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <span class="text-[11px] uppercase font-bold tracking-wider text-emerald-800">
                    {salPeriod === 'annual' ? 'Equivalent Hourly Rate' : 'Equivalent Annual Salary'}
                  </span>
                  <div class="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight tabular-nums mt-1 font-mono">
                    {salCurrency}{(salPeriod === 'annual' ? salaryResult.hourly : salaryResult.annual).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>
                <CopyResultButton value={`${salCurrency}${(salPeriod === 'annual' ? salaryResult.hourly : salaryResult.annual).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3.5 border-t border-slate-200 text-sm">
                <div class="bg-white p-3 rounded-lg border border-slate-200">
                  <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Hourly</div>
                  <div class="font-bold font-mono text-slate-900 mt-0.5">{salCurrency}{salaryResult.hourly.toFixed(2)}</div>
                </div>
                <div class="bg-white p-3 rounded-lg border border-slate-200">
                  <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Weekly</div>
                  <div class="font-bold font-mono text-slate-900 mt-0.5">{salCurrency}{salaryResult.weekly.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                </div>
                <div class="bg-white p-3 rounded-lg border border-slate-200">
                  <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Biweekly</div>
                  <div class="font-bold font-mono text-slate-900 mt-0.5">{salCurrency}{salaryResult.biweekly.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                </div>
                <div class="bg-white p-3 rounded-lg border border-slate-200">
                  <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Monthly</div>
                  <div class="font-bold font-mono text-slate-900 mt-0.5">{salCurrency}{salaryResult.monthly.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                </div>
                <div class="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
                  <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Daily (5-day)</div>
                  <div class="font-bold font-mono text-slate-900 mt-0.5">{salCurrency}{salaryResult.daily.toFixed(2)}</div>
                </div>
                <div class="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
                  <div class="text-2xs uppercase font-bold tracking-wider text-slate-500">Annual Total</div>
                  <div class="font-bold font-mono text-emerald-700 mt-0.5">{salCurrency}{salaryResult.annual.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. Scientific & Standard Calculator */}
      {(toolId === 'scientific-calculator' || toolId === 'online-calculator') && (
        <div class="max-w-md mx-auto space-y-4">
          <div class="bg-slate-900 text-white rounded-2xl p-5 shadow-inner">
            <div class="text-right text-xs font-mono text-slate-400 min-h-[1.25rem] truncate">{calcPrev}</div>
            <div class="text-right text-3xl sm:text-4xl font-mono font-bold tracking-tight text-white overflow-x-auto whitespace-nowrap mt-1">
              {calcExpr}
            </div>
          </div>

          <div class="flex justify-between items-center px-1">
            <button
              type="button"
              onClick={() => setIsRad(!isRad)}
              class="px-2.5 py-1 text-2xs font-bold rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              {isRad ? 'RAD' : 'DEG'}
            </button>
            <span class="text-2xs text-slate-400 font-medium">Standard & Scientific Mode</span>
          </div>

          <div class="grid grid-cols-5 gap-2">
            {[
              'sin(', 'cos(', 'tan(', 'ln(', 'C',
              'sqrt(', '(', ')', '^', '÷',
              'π', '7', '8', '9', '×',
              'e', '4', '5', '6', '-',
              'DEL', '1', '2', '3', '+',
              '+/-', '0', '.', '=', '%',
            ].map((btn) => (
              <button
                type="button"
                onClick={() => handleCalcBtn(btn)}
                class={`py-3 text-xs sm:text-sm font-bold rounded-xl transition cursor-pointer shadow-2xs ${
                  btn === '='
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700 col-span-1 text-base'
                    : btn === 'C' || btn === 'DEL'
                    ? 'bg-red-50 text-red-700 hover:bg-red-100'
                    : ['÷', '×', '-', '+'].includes(btn)
                    ? 'bg-amber-50 text-amber-800 hover:bg-amber-100 text-sm sm:text-base'
                    : ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.'].includes(btn)
                    ? 'bg-white border border-slate-200 text-slate-900 hover:bg-slate-50 text-base'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {btn}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* GPA Calculator */}
      {toolId === 'gpa-calculator' && (
        <div class="space-y-6 max-w-2xl mx-auto">
          {/* GPA Score Card */}
          <div class="bg-slate-50 border border-slate-200 border-l-4 border-l-emerald-700 rounded-xl p-6 text-center">
            <span class="text-xs uppercase font-bold text-emerald-800 tracking-wider">
              Cumulative Grade Point Average (GPA)
            </span>
            <p class="text-4xl sm:text-5xl font-extrabold text-slate-900 my-2 font-mono">
              {gpaResult.gpa} <span class="text-xl text-slate-400">/ 4.0</span>
            </p>
            <p class="text-xs font-semibold text-emerald-700">{gpaResult.standing}</p>
            <div class="flex justify-center gap-6 mt-4 pt-3 border-t border-slate-200 text-xs text-slate-600">
              <span>Total Credits: <strong>{gpaResult.totalCredits}</strong></span>
              <span>Total Grade Points: <strong>{gpaResult.totalPoints}</strong></span>
            </div>
          </div>

          {/* Courses Table */}
          <div class="border border-slate-200 rounded-xl overflow-hidden bg-white">
            <table class="w-full text-left text-xs">
              <thead class="bg-slate-50 font-bold text-slate-600 border-b border-slate-200">
                <tr>
                  <th class="p-3">Course Name</th>
                  <th class="p-3">Grade</th>
                  <th class="p-3">Credits</th>
                  <th class="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                {courses.map((c, idx) => (
                  <tr key={c.id}>
                    <td class="p-3">
                      <input
                        type="text"
                        value={c.name}
                        onInput={(e) => {
                          const updated = [...courses];
                          updated[idx].name = (e.target as HTMLInputElement).value;
                          setCourses(updated);
                        }}
                        class="w-full px-2 py-1 border border-slate-300 rounded text-xs"
                      />
                    </td>
                    <td class="p-3">
                      <select
                        value={c.grade}
                        onChange={(e) => {
                          const updated = [...courses];
                          updated[idx].grade = (e.target as HTMLSelectElement).value;
                          setCourses(updated);
                        }}
                        class="px-2 py-1 border border-slate-300 rounded text-xs font-bold"
                      >
                        {Object.keys(gradePointsMap).map((g) => (
                          <option value={g}>{g} ({gradePointsMap[g].toFixed(1)})</option>
                        ))}
                      </select>
                    </td>
                    <td class="p-3">
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={c.credits}
                        onInput={(e) => {
                          const updated = [...courses];
                          updated[idx].credits = Number((e.target as HTMLInputElement).value);
                          setCourses(updated);
                        }}
                        class="w-16 px-2 py-1 border border-slate-300 rounded text-xs font-mono"
                      />
                    </td>
                    <td class="p-3 text-right">
                      {courses.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setCourses(courses.filter((_, i) => i !== idx))}
                          class="text-red-500 hover:text-red-700 font-bold text-xs"
                        >
                          ✕
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={() => setCourses([...courses, { id: `c-${Date.now()}`, name: `Course ${courses.length + 1}`, grade: 'A', credits: 3 }])}
            class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold transition flex items-center gap-1.5"
          >
            + Add Another Course
          </button>
        </div>
      )}

      {/* Aspect Ratio Calculator */}
      {toolId === 'aspect-ratio-calculator' && (
        <div class="space-y-6 max-w-2xl mx-auto">
          {/* Quick Presets */}
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-xs font-bold text-slate-700 uppercase">Popular Ratios:</span>
            {[
              { label: '16:9 (HD Video)', w: 1920, h: 1080 },
              { label: '4:3 (Standard)', w: 1024, h: 768 },
              { label: '1:1 (Square)', w: 1080, h: 1080 },
              { label: '9:16 (Reels / TikTok)', w: 1080, h: 1920 },
              { label: '21:9 (Ultrawide)', w: 2560, h: 1080 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setArWidth(p.w);
                  setArHeight(p.h);
                  setArNewWidth(p.w);
                  setArNewHeight(p.h);
                }}
                class="px-2.5 py-1 text-xs bg-slate-100 hover:bg-emerald-100 hover:text-emerald-700 rounded-lg border border-slate-200 transition"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Original Dimensions */}
            <div class="p-5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Original Resolution
              </label>
              <div class="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  value={arWidth}
                  onInput={(e) => {
                    const w = Number((e.target as HTMLInputElement).value);
                    setArWidth(w);
                    if (w > 0 && arHeight > 0) {
                      setArNewHeight(Math.round((arNewWidth * arHeight) / w));
                    }
                  }}
                  class="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg font-bold"
                  placeholder="Width"
                />
                <span class="text-slate-400 font-bold">×</span>
                <input
                  type="number"
                  min="1"
                  value={arHeight}
                  onInput={(e) => {
                    const h = Number((e.target as HTMLInputElement).value);
                    setArHeight(h);
                    if (arWidth > 0 && h > 0) {
                      setArNewHeight(Math.round((arNewWidth * h) / arWidth));
                    }
                  }}
                  class="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg font-bold"
                  placeholder="Height"
                />
              </div>
              <p class="text-xs text-slate-500">Calculated Aspect Ratio: <strong class="text-emerald-700 font-mono">{arRatio}</strong></p>
            </div>

            {/* Resize Calculation */}
            <div class="p-5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Scaled Target Resolution
              </label>
              <div class="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  value={arNewWidth}
                  onInput={(e) => {
                    const nw = Number((e.target as HTMLInputElement).value);
                    setArNewWidth(nw);
                    if (arWidth > 0 && arHeight > 0 && nw > 0) {
                      setArNewHeight(Math.round((nw * arHeight) / arWidth));
                    }
                  }}
                  class="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg font-bold text-emerald-700"
                  placeholder="New Width"
                />
                <span class="text-slate-400 font-bold">×</span>
                <input
                  type="number"
                  min="1"
                  value={arNewHeight}
                  onInput={(e) => {
                    const nh = Number((e.target as HTMLInputElement).value);
                    setArNewHeight(nh);
                    if (arWidth > 0 && arHeight > 0 && nh > 0) {
                      setArNewWidth(Math.round((nh * arWidth) / arHeight));
                    }
                  }}
                  class="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg font-bold text-emerald-700"
                  placeholder="New Height"
                />
              </div>
              <p class="text-xs text-slate-500">Changing either value auto-calculates the other</p>
            </div>
          </div>
        </div>
      )}

      {/* DPI / PPI Calculator */}
      {toolId === 'dpi-calculator' && (
        <div class="space-y-6">
          {/* Mode Switcher Tabs */}
          <div class="flex border-b border-slate-200">
            <button
              type="button"
              onClick={() => setDpiMode('screen')}
              class={`pb-3 px-4 text-sm font-bold border-b-2 transition ${
                dpiMode === 'screen'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Screen PPI & Pixel Density
            </button>
            <button
              type="button"
              onClick={() => setDpiMode('print')}
              class={`pb-3 px-4 text-sm font-bold border-b-2 transition ${
                dpiMode === 'print'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Print Dimensions & Resolution
            </button>
          </div>

          {dpiMode === 'screen' ? (
            <div class="space-y-6">
              {/* Presets */}
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider">
                  Popular Device Presets
                </label>
                <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                  {screenPresets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setDpiWidth(preset.w);
                        setDpiHeight(preset.h);
                        setDpiDiagonal(preset.d);
                      }}
                      class="px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-300 border border-transparent rounded-lg transition text-center truncate"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Inputs */}
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    Horizontal Pixels (Width px)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={dpiWidth}
                    onInput={(e) => setDpiWidth((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-base font-bold"
                    placeholder="3840"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    Vertical Pixels (Height px)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={dpiHeight}
                    onInput={(e) => setDpiHeight((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-base font-bold"
                    placeholder="2160"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    Diagonal Screen Size (Inches)
                  </label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={dpiDiagonal}
                    onInput={(e) => setDpiDiagonal((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-base font-bold"
                    placeholder="27"
                  />
                </div>
              </div>

              {/* Result Summary */}
              {dpiResult && (
                <div class="space-y-4">
                  <div class="p-6 bg-emerald-50/70 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p class="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-1">
                        Pixel Density (PPI / DPI)
                      </p>
                      <div class="flex items-baseline gap-2">
                        <span class="text-3xl sm:text-4xl font-extrabold text-emerald-900 font-mono">
                          {dpiResult.ppi}
                        </span>
                        <span class="text-sm font-semibold text-emerald-700">Pixels Per Inch</span>
                      </div>
                    </div>
                    <div class="text-right sm:border-l sm:border-emerald-200/80 sm:pl-6 text-left sm:text-right">
                      <p class="text-xs font-semibold text-slate-600 mb-0.5">Pixel Pitch / Size</p>
                      <p class="text-base font-mono font-bold text-slate-900">
                        {dpiResult.dotPitchMm} mm ({dpiResult.dotPitchMicrons} µm)
                      </p>
                    </div>
                  </div>

                  {/* Metrics Grid */}
                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div class="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                      <p class="text-xs font-semibold text-slate-500 mb-1">Total Resolution</p>
                      <p class="text-sm font-bold text-slate-900 font-mono">
                        {dpiWidth} × {dpiHeight}
                      </p>
                      <p class="text-2xs text-slate-400 mt-0.5">{dpiResult.megapixels} Megapixels</p>
                    </div>
                    <div class="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                      <p class="text-xs font-semibold text-slate-500 mb-1">Aspect Ratio</p>
                      <p class="text-sm font-bold text-emerald-700 font-mono">
                        {dpiResult.aspectRatio}
                      </p>
                      <p class="text-2xs text-slate-400 mt-0.5">Standard Display Ratio</p>
                    </div>
                    <div class="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                      <p class="text-xs font-semibold text-slate-500 mb-1">Display Dimensions</p>
                      <p class="text-sm font-bold text-slate-900 font-mono">
                        {dpiResult.dimensionsInches}
                      </p>
                      <p class="text-2xs text-slate-400 mt-0.5">{dpiResult.dimensionsCm}</p>
                    </div>
                    <div class="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                      <p class="text-xs font-semibold text-slate-500 mb-1">Retina Viewing Dist.</p>
                      <p class="text-sm font-bold text-slate-900 font-mono">
                        {dpiResult.viewingDistance}
                      </p>
                      <p class="text-2xs text-slate-400 mt-0.5">Where pixels become invisible</p>
                    </div>
                  </div>

                  {/* Math Formula Card */}
                  <div class="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 font-mono">
                    <p class="font-bold text-slate-800 mb-1 font-sans">Calculation Formula:</p>
                    <p>
                      Diagonal Px = √({dpiWidth}² + {dpiHeight}²) = {Math.round(Math.sqrt(Number(dpiWidth) ** 2 + Number(dpiHeight) ** 2))} px
                    </p>
                    <p>
                      PPI = {Math.round(Math.sqrt(Number(dpiWidth) ** 2 + Number(dpiHeight) ** 2))} ÷ {dpiDiagonal}" = <strong class="text-emerald-700">{dpiResult.ppi} PPI</strong>
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div class="space-y-6">
              {/* Presets */}
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider">
                  Target Print Quality Presets
                </label>
                <div class="flex flex-wrap gap-2">
                  {printDpiPresets.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => setPrintTargetDpi(rate)}
                      class={`px-3 py-1.5 text-xs font-bold rounded-lg border transition ${
                        printTargetDpi === rate
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {rate} DPI {rate === '300' ? '(Standard Print)' : rate === '72' ? '(Web Screen)' : ''}
                    </button>
                  ))}
                </div>
              </div>

              {/* Inputs */}
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    Image Width (Pixels)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={printImageW}
                    onInput={(e) => setPrintImageW((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-base font-bold"
                    placeholder="3000"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    Image Height (Pixels)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={printImageH}
                    onInput={(e) => setPrintImageH((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-base font-bold"
                    placeholder="2000"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    Target Print Resolution (DPI)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={printTargetDpi}
                    onInput={(e) => setPrintTargetDpi((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono text-base font-bold"
                    placeholder="300"
                  />
                </div>
              </div>

              {/* Result Summary */}
              {printResult && (
                <div class="space-y-4">
                  <div class="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-4">
                      <div>
                        <p class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                          Maximum Physical Print Size at {printTargetDpi} DPI
                        </p>
                        <p class="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono">
                          {printResult.widthInches}" × {printResult.heightInches}"
                        </p>
                        <p class="text-sm font-semibold text-slate-600 mt-0.5">
                          {printResult.widthCm} cm × {printResult.heightCm} cm
                        </p>
                      </div>
                      <div class="self-start sm:self-auto">
                        <span class={`inline-block px-3 py-1.5 rounded-lg border text-xs font-bold ${printResult.qualityColor}`}>
                          {printResult.quality}
                        </span>
                      </div>
                    </div>

                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                      <div class="p-3 bg-white rounded-lg border border-slate-200">
                        <p class="text-xs text-slate-500">Total Megapixels</p>
                        <p class="text-sm font-bold font-mono text-slate-900">{printResult.megapixels} MP</p>
                      </div>
                      <div class="p-3 bg-white rounded-lg border border-slate-200">
                        <p class="text-xs text-slate-500">Width Formula</p>
                        <p class="text-sm font-bold font-mono text-slate-900">{printImageW} ÷ {printTargetDpi} = {printResult.widthInches}"</p>
                      </div>
                      <div class="p-3 bg-white rounded-lg border border-slate-200 col-span-2 sm:col-span-1">
                        <p class="text-xs text-slate-500">Height Formula</p>
                        <p class="text-sm font-bold font-mono text-slate-900">{printImageH} ÷ {printTargetDpi} = {printResult.heightInches}"</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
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
            <span>{shareCopied ? 'Copied Share Link!' : 'Copy Share Link'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
