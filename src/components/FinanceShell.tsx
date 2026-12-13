import { useState, useMemo } from 'preact/hooks';

interface FinanceShellProps {
  toolId: string;
  toolName: string;
}

export default function FinanceShell({ toolId }: FinanceShellProps) {
  const [currency, setCurrency] = useState<'INR' | 'USD'>('USD');
  const currSym = currency === 'INR' ? '₹' : '$';
  const currLocale = currency === 'INR' ? 'en-IN' : 'en-US';
  const formatMoney = (val: number) => `${currSym}${Math.round(val).toLocaleString(currLocale)}`;

  // Loan Calculator State
  const [loanAmount, setLoanAmount] = useState<number>(250000);
  const [interestRate, setInterestRate] = useState<number>(7.5);
  const [loanTenureYears, setLoanTenureYears] = useState<number>(15);

  const loanCalc = useMemo(() => {
    const P = Math.max(0, loanAmount);
    const r = interestRate / 12 / 100;
    const n = Math.max(1, loanTenureYears * 12);

    if (P <= 0 || r <= 0 || n <= 0) {
      return { monthlyPayment: 0, totalInterest: 0, totalPayment: 0, principalRatio: 100, interestRatio: 0, schedule: [] };
    }

    const monthly = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPayment = monthly * n;
    const totalInterest = Math.max(0, totalPayment - P);
    const principalRatio = totalPayment > 0 ? (P / totalPayment) * 100 : 100;
    const interestRatio = totalPayment > 0 ? (totalInterest / totalPayment) * 100 : 0;

    const schedule: { month: number; principal: number; interest: number; balance: number }[] = [];
    let balance = P;
    for (let m = 1; m <= Math.min(n, 24); m++) {
      const monthInterest = balance * r;
      const monthPrincipal = monthly - monthInterest;
      balance = Math.max(0, balance - monthPrincipal);
      schedule.push({
        month: m,
        principal: Math.round(monthPrincipal),
        interest: Math.round(monthInterest),
        balance: Math.round(balance),
      });
    }

    return {
      monthlyPayment: Math.round(monthly),
      totalInterest: Math.round(totalInterest),
      totalPayment: Math.round(totalPayment),
      principalRatio: Math.round(principalRatio * 10) / 10,
      interestRatio: Math.round(interestRatio * 10) / 10,
      schedule,
    };
  }, [loanAmount, interestRate, loanTenureYears]);

  // BMI Calculator State
  const [bmiUnit, setBmiUnit] = useState<'metric' | 'imperial'>('metric');
  const [bmiWeightKg, setBmiWeightKg] = useState<number>(70);
  const [bmiHeightCm, setBmiHeightCm] = useState<number>(175);
  const [bmiWeightLbs, setBmiWeightLbs] = useState<number>(154);
  const [bmiHeightFt, setBmiHeightFt] = useState<number>(5);
  const [bmiHeightIn, setBmiHeightIn] = useState<number>(9);

  const bmiCalc = useMemo(() => {
    let bmi = 0;
    if (bmiUnit === 'metric') {
      const hM = bmiHeightCm / 100;
      if (hM > 0) bmi = bmiWeightKg / (hM * hM);
    } else {
      const totalInches = bmiHeightFt * 12 + bmiHeightIn;
      if (totalInches > 0) bmi = (bmiWeightLbs / (totalInches * totalInches)) * 703;
    }

    const rounded = Number(bmi.toFixed(1));
    let category = 'Normal Weight';
    let color = 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (rounded < 18.5) {
      category = 'Underweight';
      color = 'text-sky-700 bg-sky-50 border-sky-200';
    } else if (rounded >= 25 && rounded < 30) {
      category = 'Overweight';
      color = 'text-amber-700 bg-amber-50 border-amber-200';
    } else if (rounded >= 30) {
      category = 'Obese Class';
      color = 'text-rose-700 bg-rose-50 border-rose-200';
    }

    return { bmi: rounded, category, color };
  }, [bmiUnit, bmiWeightKg, bmiHeightCm, bmiWeightLbs, bmiHeightFt, bmiHeightIn]);

  return (
    <div class="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 mb-8">
      {toolId === 'loan-calculator' && (
        <div class="space-y-8">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 class="text-base sm:text-lg font-bold text-slate-900">Monthly Loan Payment &amp; Amortization</h2>
              <p class="text-xs text-slate-500">Adjust principal, APR interest rate, and term to view monthly costs and payoff breakdown.</p>
            </div>
            <div class="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                class={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                  currency === 'USD' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                $ USD
              </button>
              <button
                type="button"
                onClick={() => setCurrency('INR')}
                class={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                  currency === 'INR' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ₹ INR
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div class="lg:col-span-7 space-y-6">
              <div class="p-4 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-3">
                <div class="flex items-center justify-between gap-3">
                  <label for="loan-principal-input" class="text-xs sm:text-sm font-bold text-slate-800">Loan Principal Amount</label>
                  <div class="relative w-40 sm:w-48">
                    <span class="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500 select-none">{currSym}</span>
                    <input
                      id="loan-principal-input"
                      type="number"
                      min="1000"
                      max="100000000"
                      step="1000"
                      value={loanAmount}
                      onInput={(e) => {
                        const val = parseFloat((e.target as HTMLInputElement).value);
                        setLoanAmount(isNaN(val) ? 0 : val);
                      }}
                      class="w-full pl-7 pr-3 py-2 text-right text-sm sm:text-base font-bold font-mono text-slate-900 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    />
                  </div>
                </div>
                <input
                  type="range"
                  min="5000"
                  max="5000000"
                  step="5000"
                  value={Math.min(5000000, loanAmount)}
                  onInput={(e) => setLoanAmount(Number((e.target as HTMLInputElement).value))}
                  class="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
                <div class="flex flex-wrap items-center gap-1.5 pt-1">
                  <span class="text-2xs font-bold uppercase text-slate-400 mr-1">Presets:</span>
                  {(currency === 'INR'
                    ? [
                        { label: '₹10 Lakh', val: 1000000 },
                        { label: '₹25 Lakh', val: 2500000 },
                        { label: '₹50 Lakh', val: 5000000 },
                        { label: '₹1 Crore', val: 10000000 },
                      ]
                    : [
                        { label: '$25K', val: 25000 },
                        { label: '$100K', val: 100000 },
                        { label: '$250K', val: 250000 },
                        { label: '$500K', val: 500000 },
                      ]
                  ).map((p) => (
                    <button
                      key={p.val}
                      type="button"
                      onClick={() => setLoanAmount(p.val)}
                      class={`px-2.5 py-1 text-2xs font-semibold rounded-lg border transition cursor-pointer ${
                        loanAmount === p.val
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div class="p-4 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-3">
                <div class="flex items-center justify-between gap-3">
                  <label for="loan-rate-input" class="text-xs sm:text-sm font-bold text-slate-800">Annual Interest Rate (%)</label>
                  <div class="relative w-28 sm:w-32">
                    <input
                      id="loan-rate-input"
                      type="number"
                      min="0.5"
                      max="30"
                      step="0.05"
                      value={interestRate}
                      onInput={(e) => {
                        const val = parseFloat((e.target as HTMLInputElement).value);
                        setInterestRate(isNaN(val) ? 0 : val);
                      }}
                      class="w-full pl-3 pr-7 py-2 text-right text-sm sm:text-base font-bold font-mono text-slate-900 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    />
                    <span class="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500 select-none">%</span>
                  </div>
                </div>
                <input
                  type="range"
                  min="1"
                  max="20"
                  step="0.1"
                  value={interestRate}
                  onInput={(e) => setInterestRate(Number((e.target as HTMLInputElement).value))}
                  class="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
                <div class="flex flex-wrap items-center gap-1.5 pt-1">
                  <span class="text-2xs font-bold uppercase text-slate-400 mr-1">Rates:</span>
                  {[5.5, 6.5, 7.5, 8.5, 10.0, 12.0].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => setInterestRate(rate)}
                      class={`px-2.5 py-1 text-2xs font-semibold rounded-lg border transition cursor-pointer ${
                        interestRate === rate
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800'
                      }`}
                    >
                      {rate}%
                    </button>
                  ))}
                </div>
              </div>

              <div class="p-4 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-3">
                <div class="flex items-center justify-between gap-3">
                  <label for="loan-tenure-input" class="text-xs sm:text-sm font-bold text-slate-800">Loan Term (Years)</label>
                  <div class="relative w-28 sm:w-32">
                    <input
                      id="loan-tenure-input"
                      type="number"
                      min="1"
                      max="35"
                      step="1"
                      value={loanTenureYears}
                      onInput={(e) => {
                        const val = parseInt((e.target as HTMLInputElement).value, 10);
                        setLoanTenureYears(isNaN(val) ? 0 : val);
                      }}
                      class="w-full pl-3 pr-8 py-2 text-right text-sm sm:text-base font-bold font-mono text-slate-900 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    />
                    <span class="absolute right-2.5 top-1/2 -translate-y-1/2 text-2xs font-bold text-slate-500 uppercase select-none">Yrs</span>
                  </div>
                </div>
                <input
                  type="range"
                  min="1"
                  max="30"
                  step="1"
                  value={loanTenureYears}
                  onInput={(e) => setLoanTenureYears(Number((e.target as HTMLInputElement).value))}
                  class="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
                <div class="flex flex-wrap items-center gap-1.5 pt-1">
                  <span class="text-2xs font-bold uppercase text-slate-400 mr-1">Terms:</span>
                  {[5, 10, 15, 20, 25, 30].map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setLoanTenureYears(yr)}
                      class={`px-2.5 py-1 text-2xs font-semibold rounded-lg border transition cursor-pointer ${
                        loanTenureYears === yr
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800'
                      }`}
                    >
                      {yr} Yrs ({yr * 12} Mos)
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div class="lg:col-span-5 bg-slate-50 border border-slate-200 border-l-4 border-l-emerald-700 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <span class="text-2xs uppercase font-bold text-slate-500 tracking-wider block">Monthly Payment</span>
                <p class="text-3xl sm:text-4xl font-black text-slate-900 font-mono tracking-tight my-1">
                  {formatMoney(loanCalc.monthlyPayment)} <span class="text-xs font-semibold text-slate-500">/ mo</span>
                </p>
                <p class="text-xs text-slate-500 mb-6">
                  Fixed monthly payment across {loanTenureYears * 12} cycles.
                </p>

                <div class="space-y-1.5 mb-6">
                  <div class="flex justify-between text-2xs font-semibold text-slate-600">
                    <span>Principal ({loanCalc.principalRatio}%)</span>
                    <span class="text-amber-700">Interest ({loanCalc.interestRatio}%)</span>
                  </div>
                  <div class="w-full h-3 rounded-full bg-slate-200 overflow-hidden flex shadow-inner">
                    <div style={{ width: `${loanCalc.principalRatio}%` }} class="bg-slate-700 h-full transition-all duration-300"></div>
                    <div style={{ width: `${loanCalc.interestRatio}%` }} class="bg-amber-500 h-full transition-all duration-300"></div>
                  </div>
                </div>

                <div class="space-y-2 text-xs">
                  <div class="p-3 bg-white rounded-xl border border-slate-200 flex justify-between">
                    <span class="text-slate-600">Principal Borrowed:</span>
                    <span class="font-bold font-mono text-slate-900">{formatMoney(loanAmount)}</span>
                  </div>
                  <div class="p-3 bg-white rounded-xl border border-amber-200 flex justify-between">
                    <span class="text-amber-800 font-medium">Total Interest Payable:</span>
                    <span class="font-bold font-mono text-amber-700">+{formatMoney(loanCalc.totalInterest)}</span>
                  </div>
                  <div class="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 flex justify-between text-emerald-950 font-bold">
                    <span>Total Amount Repaid:</span>
                    <span class="font-mono">{formatMoney(loanCalc.totalPayment)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {loanCalc.schedule.length > 0 && (
            <div class="border-t border-slate-200 pt-6">
              <h3 class="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">
                Initial Amortization Schedule (First 24 Months)
              </h3>
              <div class="overflow-x-auto border border-slate-200 rounded-2xl shadow-2xs max-h-80">
                <table class="w-full text-left text-xs">
                  <thead class="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0">
                    <tr>
                      <th class="p-3">Payment #</th>
                      <th class="p-3">Principal Paid</th>
                      <th class="p-3">Interest Paid</th>
                      <th class="p-3">Outstanding Balance</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100 font-mono">
                    {loanCalc.schedule.map((row) => (
                      <tr key={row.month} class="hover:bg-slate-50 transition">
                        <td class="p-3 font-sans text-slate-600">Month {row.month}</td>
                        <td class="p-3 text-emerald-700 font-semibold">{formatMoney(row.principal)}</td>
                        <td class="p-3 text-amber-700">{formatMoney(row.interest)}</td>
                        <td class="p-3 text-slate-900 font-bold">{formatMoney(row.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {toolId === 'bmi-calculator' && (
        <div class="space-y-6 max-w-xl mx-auto">
          <div class="flex justify-center gap-2 mb-4">
            <button
              type="button"
              onClick={() => setBmiUnit('metric')}
              class={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                bmiUnit === 'metric' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Metric (kg, cm)
            </button>
            <button
              type="button"
              onClick={() => setBmiUnit('imperial')}
              class={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                bmiUnit === 'imperial' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Imperial (lbs, ft-in)
            </button>
          </div>

          {bmiUnit === 'metric' ? (
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label for="bmi-weight-kg" class="block text-xs font-bold text-slate-700 mb-1">Weight (kg)</label>
                <input
                  id="bmi-weight-kg"
                  type="number"
                  min="20"
                  max="300"
                  value={bmiWeightKg}
                  onInput={(e) => setBmiWeightKg(Number((e.target as HTMLInputElement).value))}
                  class="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label for="bmi-height-cm" class="block text-xs font-bold text-slate-700 mb-1">Height (cm)</label>
                <input
                  id="bmi-height-cm"
                  type="number"
                  min="50"
                  max="250"
                  value={bmiHeightCm}
                  onInput={(e) => setBmiHeightCm(Number((e.target as HTMLInputElement).value))}
                  class="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          ) : (
            <div class="grid grid-cols-3 gap-3">
              <div>
                <label for="bmi-weight-lbs" class="block text-xs font-bold text-slate-700 mb-1">Weight (lbs)</label>
                <input
                  id="bmi-weight-lbs"
                  type="number"
                  min="40"
                  max="600"
                  value={bmiWeightLbs}
                  onInput={(e) => setBmiWeightLbs(Number((e.target as HTMLInputElement).value))}
                  class="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label for="bmi-height-ft" class="block text-xs font-bold text-slate-700 mb-1">Feet (ft)</label>
                <input
                  id="bmi-height-ft"
                  type="number"
                  min="2"
                  max="8"
                  value={bmiHeightFt}
                  onInput={(e) => setBmiHeightFt(Number((e.target as HTMLInputElement).value))}
                  class="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label for="bmi-height-in" class="block text-xs font-bold text-slate-700 mb-1">Inches (in)</label>
                <input
                  id="bmi-height-in"
                  type="number"
                  min="0"
                  max="11"
                  value={bmiHeightIn}
                  onInput={(e) => setBmiHeightIn(Number((e.target as HTMLInputElement).value))}
                  class="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-xl"
                />
              </div>
            </div>
          )}

          <div class={`p-6 rounded-3xl border text-center ${bmiCalc.color}`}>
            <span class="text-xs uppercase font-bold text-slate-500">Your Body Mass Index (BMI)</span>
            <p class="text-4xl sm:text-5xl font-black text-slate-900 my-2">{bmiCalc.bmi}</p>
            <div class="inline-block px-3 py-1 rounded-full text-xs font-bold mb-2 shadow-2xs">
              {bmiCalc.category}
            </div>
            <p class="text-xs text-slate-600">Standard WHO healthy adult range: 18.5 – 24.9 kg/m&sup2;</p>
          </div>
        </div>
      )}
    </div>
  );
}
