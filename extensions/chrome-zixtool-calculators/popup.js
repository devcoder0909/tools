import {
  splitTip,
  computePercentage,
  computeStackedDiscount,
  calculateBodyFat,
} from './lib/math.js';

const WEB_LINKS = {
  tip: 'https://zixtool.online/tip-calculator/',
  percent: 'https://zixtool.online/percentage-calculator/',
  discount: 'https://zixtool.online/discount-calculator/',
  bodyfat: 'https://zixtool.online/army-body-fat-calculator/',
};

let activeTab = 'tip';
let lastSummaryText = '';

const $ = (id) => document.getElementById(id);

function setOutput(id, main, lines, copyText) {
  const el = $(id);
  el.textContent = '';
  const mainDiv = document.createElement('div');
  mainDiv.className = 'result-main';
  mainDiv.textContent = main;
  el.appendChild(mainDiv);

  const metaDiv = document.createElement('div');
  metaDiv.className = 'result-meta';
  metaDiv.textContent = lines.join(' · ');
  el.appendChild(metaDiv);

  lastSummaryText = copyText;
}

function renderTip() {
  const rate = $('tip-rate').value;
  document.querySelectorAll('#tip-presets button').forEach((btn) => {
    btn.classList.toggle('selected', btn.dataset.rate === rate);
  });

  const out = splitTip({
    bill: $('tip-bill').value,
    tipPercent: rate,
    guests: $('tip-guests').value,
    taxPercent: $('tip-tax').value,
  });
  if (!out) {
    setOutput('tip-output', 'Enter valid bill & guest count', ['Non-negative values only'], '');
    return;
  }
  const lines = [`Tip $${out.tip}`, `Total $${out.total}`, out.allocationText];
  setOutput('tip-output', `$${out.perPerson} / person`, lines, `Tip $${out.tip} | Total $${out.total} | ${out.allocationText}`);
}

function renderPercent() {
  const mode = $('pct-mode').value;
  const labels = {
    percentOf: ['Percentage (A %)', 'Value (B)'],
    whatPercent: ['Part (A)', 'Whole (B)'],
    change: ['Original (A)', 'New Value (B)'],
    reverseBeforeIncrease: ['Increase (A %)', 'Final Value (B)'],
  };
  $('pct-label-a').textContent = labels[mode][0];
  $('pct-label-b').textContent = labels[mode][1];

  const out = computePercentage({ mode, a: $('pct-a').value, b: $('pct-b').value });
  if (!out || out.error) {
    setOutput('pct-output', out?.error || 'Enter valid numbers', ['Check inputs'], '');
    return;
  }
  const formatted = `${out.value}${out.suffix || ''}`;
  setOutput('pct-output', formatted, [out.label], `${out.label} = ${formatted}`);
}

function renderDiscount() {
  const out = computeStackedDiscount({
    price: $('disc-price').value,
    firstPct: $('disc-first').value,
    extraPct: $('disc-extra').value,
    taxPct: $('disc-tax').value,
  });
  if (!out) {
    setOutput('disc-output', 'Enter 0-100% discount', ['Check price and rates'], '');
    return;
  }
  const lines = [
    `Saved $${out.savings.toFixed(2)} (${out.effectivePct}% off)`,
    out.taxAmount > 0 ? `Tax $${out.taxAmount.toFixed(2)}` : 'No tax added',
  ];
  setOutput('disc-output', `$${out.finalTotal.toFixed(2)} final`, lines, `Final $${out.finalTotal.toFixed(2)} | Saved $${out.savings.toFixed(2)} (${out.effectivePct}% off)`);
}

function renderBodyFat() {
  const gender = $('bf-gender').value;
  $('bf-hip-wrap').classList.toggle('hidden', gender !== 'female');

  const out = calculateBodyFat({
    gender,
    unit: $('bf-unit').value,
    age: $('bf-age').value,
    weight: $('bf-weight').value,
    height: $('bf-height').value,
    neck: $('bf-neck').value,
    waist: $('bf-waist').value,
    hip: $('bf-hip').value,
  });
  if (!out || out.error) {
    setOutput('bf-output', out?.error || 'Check measurements', ['Height, neck, waist, weight required'], '');
    return;
  }
  const status = out.armyPasses ? `Passes <=${out.armyMaxLimit}%` : `Exceeds ${out.armyMaxLimit}% limit`;
  setOutput(
    'bf-output',
    `Army ${out.armyOneSitePercent}% · Navy ${out.navyPercent}%`,
    [`AR 600-9 rounded ${out.armyRoundedPercent}% (${status})`],
    `Army One-Site: ${out.armyOneSitePercent}% (Rounded ${out.armyRoundedPercent}%, ${status}) | Navy: ${out.navyPercent}%`
  );
}

function renderActive() {
  if (activeTab === 'tip') renderTip();
  else if (activeTab === 'percent') renderPercent();
  else if (activeTab === 'discount') renderDiscount();
  else renderBodyFat();
}

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    activeTab = tab.dataset.tab;
    document.querySelectorAll('.tab').forEach((t) => {
      const isSelected = t === tab;
      t.classList.toggle('active', isSelected);
      t.setAttribute('aria-selected', String(isSelected));
    });
    document.querySelectorAll('.panel').forEach((p) => {
      p.classList.toggle('active', p.id === `panel-${activeTab}`);
    });
    $('open-full-link').href = WEB_LINKS[activeTab];
    renderActive();
  });
});

document.querySelectorAll('#tip-presets button').forEach((btn) => {
  btn.addEventListener('click', () => {
    $('tip-rate').value = btn.dataset.rate;
    renderTip();
  });
});

document.querySelectorAll('main input, main select').forEach((el) => {
  el.addEventListener('input', renderActive);
  el.addEventListener('change', renderActive);
});

$('copy-btn').addEventListener('click', async () => {
  if (!lastSummaryText || !navigator.clipboard) return;
  await navigator.clipboard.writeText(lastSummaryText);
  $('copy-status').textContent = 'Copied to clipboard';
  setTimeout(() => {
    $('copy-status').textContent = 'Works offline anytime';
  }, 1800);
});

renderActive();
