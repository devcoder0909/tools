import { useState } from 'preact/hooks';

export default function BirthYearCalculator() {
  const currentYear = new Date().getFullYear();
  const [birthYear, setBirthYear] = useState('1998');
  const [targetYear, setTargetYear] = useState(() => String(currentYear));
  const years = [
    { label: 'Birth year', value: birthYear, set: setBirthYear },
    { label: 'Year to check', value: targetYear, set: setTargetYear },
  ];
  const complete = birthYear !== '' && targetYear !== '';
  const valid = years.every(({ value }) => /^\d{4}$/.test(value) && Number(value) > 0);
  const age = Number(targetYear) - Number(birthYear);
  let answer = '';
  if (complete) {
    if (!valid) answer = 'Enter both years as four digits, for example 1998 and 2026.';
    else if (age < 0) answer = 'The year to check is before the birth year.';
    else if (age === 0) answer = 'This is the birth year. From the date of birth through December 31, the age is 0 years.';
    else answer = `In ${targetYear}, someone born in ${birthYear} is ${age - 1} before their birthday and ${age} from their birthday onward.`;
  }
  return (
    <section id="age-by-year" aria-labelledby="age-by-year-heading" class="scroll-mt-20 rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="age-by-year-heading" class="text-lg font-bold text-slate-900">Age on a Specific Year (Birth Year Calculator)</h2>
          <p class="text-xs sm:text-sm text-slate-600">Find the age someone turns in any past, present, or future calendar year.</p>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          {['1985', '1990', '1995', '2000', '2005', '2010'].map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setBirthYear(yr)}
              class={`px-2 py-1 rounded-md text-xs font-semibold border transition cursor-pointer ${
                birthYear === yr
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
              }`}
            >
              {yr}
            </button>
          ))}
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        {years.map(({ label, value, set }) => (
          <label key={label} class="text-sm font-semibold text-slate-700">{label}
            <input type="text" inputMode="numeric" value={value}
              onInput={event => set(event.currentTarget.value)}
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-mono" />
          </label>
        ))}
      </div>
      <output aria-live="polite" class="block text-sm font-semibold text-emerald-900 bg-emerald-50/80 border border-emerald-200/80 rounded-lg px-3.5 py-2.5">{answer}</output>
    </section>
  );
}
