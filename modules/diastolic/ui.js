// Module 1: Diastolic Function & HFpEF Grader (auto-migrated modular wrapper)
import { openPhotoScanner, closePhotoScanner } from '../../shared/photo-scanner.js';
const TEMPLATE_HTML = "<div class=\"space-y-4\"><!-- Header -->\n    <header class=\"flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 pb-3 border-b border-[var(--border)]\">\n      <div class=\"min-w-0\">\n        <div class=\"flex flex-wrap items-center gap-2\">\n          <h1 class=\"text-lg sm:text-xl font-semibold tracking-tight text-[var(--foreground)]\">\n            2025 ASE LV Diastolic Function &amp; HFpEF Grader\n          </h1>\n          <span class=\"text-xs font-medium px-2 py-0.5 rounded-md bg-[var(--secondary)] text-[var(--secondary-foreground)] border border-[var(--border)]\">\n            JASE July 2025\n          </span>\n        </div>\n        <p class=\"text-xs text-[var(--muted-foreground)] mt-1\">\n          Nagueh et al., <em>J Am Soc Echocardiogr</em> 2025;38(7):537–569 · Unified resting LAP algorithm, special populations, exercise echo, HFpEF &amp; amyloidosis screening\n        </p>\n      </div>\n      <div class=\"flex flex-wrap items-center gap-2 shrink-0\">\n        <button id=\"scanPhotoBtn\" type=\"button\" title=\"Take photo, upload image, or paste screenshot (Ctrl/⌘+V)\"\n          class=\"inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] text-[var(--foreground)] transition-colors cursor-pointer\">\n          <svg width=\"14\" height=\"14\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z\"/><circle cx=\"12\" cy=\"13\" r=\"4\"/></svg>\n          Scan Photo\n        </button>\n        <button id=\"togglePasteBtn\" type=\"button\"\n          class=\"px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] text-[var(--foreground)] transition-colors cursor-pointer\">\n          Quick Paste\n        </button>\n        <select id=\"presetSelect\" aria-label=\"Load Clinical Vignette\"\n          class=\"field-input rounded-lg px-2.5 py-1.5 text-xs font-medium w-full sm:w-auto sm:min-w-[270px]\">\n          <option value=\"\">Load Clinical Vignette…</option>\n          <option value=\"normal_young\">Normal Adult (Age 32 · Normal DF)</option>\n          <option value=\"grade1_symptomatic\">Grade 1 — Symptomatic HFpEF Workup</option>\n          <option value=\"grade2_lars\">Grade 2 — 2/3 Primary + LARS 15%</option>\n          <option value=\"grade3_restrictive\">Grade 3 — Restrictive (All 3 + E/A 2.4)</option>\n          <option value=\"missing_tr_lvedp\">Missing TR Jet + Isolated ↑LVEDP</option>\n          <option value=\"af_borderline\">Atrial Fibrillation — 2/4 + Secondary ↑LAP</option>\n          <option value=\"mac_ivrt\">Moderate MAC — E/A 1.2 + IVRT 72 ms</option>\n          <option value=\"ph_group2\">Pulmonary HTN — Postcapillary (Group II)</option>\n          <option value=\"constriction_def\">Constrictive Pericarditis (100% PPV)</option>\n          <option value=\"exercise_pos\">Diastolic Exercise Echo — Positive HFpEF</option>\n          <option value=\"hfpef_confirmed\">HFpEF Confirmed (H₂FPEF 9/9)</option>\n          <option value=\"amyloid_redflag\">Cardiac Amyloidosis (Apical Sparing + 5-5-5)</option>\n        </select>\n        <button id=\"clearBtn\" type=\"button\" title=\"Reset current tab (Alt+R)\"\n          class=\"px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] text-[var(--foreground)] transition-colors cursor-pointer\">\n          Reset\n        </button>\n      </div>\n    </header>\n    <div id=\"scanFeedback\" class=\"hidden\"></div>\n\n    <!-- Collapsible Smart Quick-Paste Bar -->\n    <section id=\"quickPasteBar\" class=\"hidden rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 space-y-2\">\n      <div class=\"flex flex-wrap items-center justify-between gap-2\">\n        <label for=\"quickPasteInput\" class=\"text-xs font-semibold text-[var(--foreground)]\">\n          Smart Measurement Quick-Paste <span class=\"font-normal text-[var(--muted-foreground)]\">(paste echo workstation values or shorthand)</span>\n        </label>\n        <button id=\"pasteExampleBtn\" type=\"button\" class=\"text-xs text-[var(--link)] hover:underline cursor-pointer\">Insert sample</button>\n      </div>\n      <div class=\"flex flex-col sm:flex-row gap-2\">\n        <input id=\"quickPasteInput\" type=\"text\"\n          placeholder=\"e.g. Age 68, E 96, A 72, sep e' 5.0, lat e' 6.6, TR 2.4, RAP 5, LARS 15%, LAVi 38, IVRT 68, Ar-A 35\"\n          class=\"field-input flex-1 rounded-lg px-3 py-1.5 text-xs font-mono\" />\n        <button id=\"parsePasteBtn\" type=\"button\"\n          class=\"px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity cursor-pointer shrink-0\">\n          Parse &amp; Fill\n        </button>\n      </div>\n      <div id=\"pasteFeedback\" class=\"flex flex-wrap gap-1.5 text-xs empty:hidden\"></div>\n    </section>\n\n    <!-- Pathway Tabs -->\n    <nav aria-label=\"Clinical Pathways\" class=\"tab-scroll flex items-center gap-1.5 overflow-x-auto md:overflow-visible md:flex-wrap pb-1 md:pb-0 whitespace-nowrap\">\n      <button data-tab=\"sinus\" class=\"tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer\">Sinus Rhythm <span class=\"opacity-70\">(Fig. 3)</span></button>\n      <button data-tab=\"af\" class=\"tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer\">Atrial Fibrillation <span class=\"opacity-70\">(Fig. 8)</span></button>\n      <button data-tab=\"mac\" class=\"tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer\">Mod/Severe MAC <span class=\"opacity-70\">(Fig. 4)</span></button>\n      <button data-tab=\"ph\" class=\"tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer\">Pulmonary HTN <span class=\"opacity-70\">(Fig. 6)</span></button>\n      <button data-tab=\"htx\" class=\"tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer\">Heart Transplant <span class=\"opacity-70\">(Fig. 5)</span></button>\n      <button data-tab=\"constriction\" class=\"tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer\">Constriction vs RCM <span class=\"opacity-70\">(Fig. 7)</span></button>\n      <button data-tab=\"exercise\" class=\"tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer\">Exercise Echo <span class=\"opacity-70\">(Sec. 13)</span></button>\n      <button data-tab=\"hfpef\" class=\"tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer\">HFpEF &amp; Amyloid <span class=\"opacity-70\">(Fig. 9)</span></button>\n      <button data-tab=\"special\" class=\"tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer\">Valves &amp; Devices <span class=\"opacity-70\">(Table 7)</span></button>\n      <button data-tab=\"reference\" class=\"tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer\">Reference Tables <span class=\"opacity-70\">(Tables 5–6)</span></button>\n    </nav>\n\n    <!-- Main Dynamic Workspace -->\n    <div id=\"appRoot\" class=\"min-w-0\"></div>\n\n    <!-- Footer with Keyboard Shortcuts -->\n    <footer class=\"pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted-foreground)]\">\n      <span>Clinical decision-support reference based on 2025 ASE Guidelines (doi:10.1016/j.echo.2025.03.011). Correlate with rhythm, blood pressure, and image quality.</span>\n      <span class=\"font-mono\">Shortcuts: Ctrl/⌘+Shift+C Copy Report · Alt+R Reset</span>\n    </footer></div>";

// ============================================================================
// 2025 ASE DIASTOLIC FUNCTION, LAP, HFpEF & AMYLOIDOSIS ENGINE
// ============================================================================
const AGE_E_PRIME_CUTOFFS = {
  standard: { label: 'Standard (Figure 3 / >65 y)', septal: 6, lateral: 7, average: 6.5, op: '<=', opSym: '≤' },
  '20-39': { label: 'Age 20–39 y (Table 6)', septal: 7, lateral: 10, average: 9, op: '<', opSym: '<' },
  '40-65': { label: 'Age 40–65 y (Table 6)', septal: 6, lateral: 8, average: 7, op: '<', opSym: '<' },
  '>65': { label: 'Age >65 y (Table 6)', septal: 6, lateral: 7, average: 6.5, op: '<', opSym: '<' },
};

const TABLE5_NUMERIC = {
  '20-39': { label: '20–39 y', eaRatio: [0.88, 2.73], septalEPrime: [7.2, 16.4], lateralEPrime: [9.9, 22.1], avgEPrime: [8.7, 19.1], avgEE: [4.0, 9.1], lavi: [12.1, 39.4], trVel: [1.3, 2.7], lars: [29.5, 63.2] },
  '40-60': { label: '40–60 y', eaRatio: [0.69, 2.07], septalEPrime: [5.7, 13.5], lateralEPrime: [7.5, 17.5], avgEPrime: [6.7, 15.4], avgEE: [4.6, 11.5], lavi: [12.9, 38.3], trVel: [1.5, 2.7], lars: [26.8, 57.7] },
  '60-80': { label: '60–80 y', eaRatio: [0.50, 1.40], septalEPrime: [4.1, 10.6], lateralEPrime: [5.2, 13.0], avgEPrime: [4.7, 11.7], avgEE: [5.2, 14.0], lavi: [13.7, 37.1], trVel: [1.7, 2.8], lars: [24.1, 52.3] },
};

const TABLE5_ROWS = [
  ['E wave (m/s)', '0.54 – 1.11', '0.47 – 1.02', '0.39 – 0.92'],
  ['A wave (m/s)', '0.24 – 0.68', '0.33 – 0.82', '0.43 – 0.97'],
  ['E/A ratio', '0.88 – 2.73', '0.69 – 2.07', '0.50 – 1.40'],
  ["e' lateral (cm/s)", '9.9 – 22.1', '7.5 – 17.5', '5.2 – 13.0'],
  ["e' septal (cm/s)", '7.2 – 16.4', '5.7 – 13.5', '4.1 – 10.6'],
  ["e' average (cm/s)", '8.7 – 19.1', '6.7 – 15.4', '4.7 – 11.7'],
  ["E/e' lateral", '2.5 – 6.3', '3.6 – 9.4', '4.8 – 12.6'],
  ["E/e' septal", '4.0 – 9.1', '4.9 – 12.1', '5.9 – 15.2'],
  ["E/e' average", '4.0 – 9.1', '4.6 – 11.5', '5.2 – 14.0'],
  ['LAVi (mL/m²)', '12.1 – 39.4', '12.9 – 38.3', '13.7 – 37.1'],
  ['TR velocity (m/s)', '1.3 – 2.7', '1.5 – 2.7', '1.7 – 2.8'],
  ['LA Reservoir Strain (%)', '29.5 – 63.2', '26.8 – 57.7', '24.1 – 52.3'],
];

const HFPEF_MIMICS = [
  'Significant Valve Disease (MS/MR/AS/AR/TR)',
  'Significant CAD / Ischemia',
  'Cardiac Amyloidosis',
  'Hypertrophic Cardiomyopathy (HCM)',
  'Pericardial Constriction',
  'Non-Cardiac PH (PAH / Lung)',
  'Pulmonary Disease / Severe Anemia',
];

function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
function posNum(v) { return isNum(v) && v > 0; }
function nonNegNum(v) { return isNum(v) && v >= 0; }
function numVal(v) { if (v === '' || v === null || v === undefined) return null; const n = Number(v); return Number.isFinite(n) ? n : null; }
function round(v, d = 2) { if (!isNum(v)) return null; const f = 10 ** d; return Math.round(v * f) / f; }
function cmp(val, threshold, op) {
  if (!isNum(val)) return null;
  if (op === '<=') return val <= threshold;
  if (op === '<') return val < threshold;
  if (op === '>=') return val >= threshold;
  if (op === '>') return val > threshold;
  return null;
}
function normalizeVel(val, unit) { if (!posNum(val)) return null; return unit === 'm/s' ? round(val * 100, 4) : val; }
function fmtVelVal(cmVal, unit = 'cm/s', decCm = 1) { if (!posNum(cmVal)) return null; return unit === 'm/s' ? String(round(cmVal / 100, 4)) : String(round(cmVal, decCm)); }
function fmtVelCut(cmCut, unit = 'cm/s') {
  if (unit !== 'm/s') return String(cmCut);
  const m = round(cmCut / 100, 4);
  if (cmCut >= 10) return m.toFixed(2);
  return Number.isInteger(cmCut) ? m.toFixed(2) : m.toFixed(3);
}
function parseYN(v) { if (v === true || v === 'yes') return true; if (v === false || v === 'no') return false; return null; }
function esc(str) { return String(str ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
function ageToTable6Mode(age) { if (!posNum(age)) return null; if (age < 40) return '20-39'; if (age <= 65) return '40-65'; return '>65'; }
function ageToTable5Band(age) { if (!posNum(age)) return null; if (age < 40) return '20-39'; if (age <= 60) return '40-60'; return '60-80'; }

function collectInvalidFields(pairs) {
  const errs = [];
  for (const [label, val, allowZero] of pairs) {
    if (val === null || val === undefined || !isNum(val)) continue;
    if (allowZero ? val < 0 : val <= 0) errs.push(`${label} must be ${allowZero ? '≥ 0' : '> 0'} (entered ${val}; ignored).`);
  }
  return errs;
}

function detectUnitMistypes(input = {}) {
  const unit = input.velocityUnit || 'cm/s';
  const mistypes = [];
  for (const [field, label] of [['eVel', 'Mitral E'], ['aVel', 'Mitral A']]) {
    const v = input[field];
    if (!posNum(v)) continue;
    if (unit === 'cm/s' && v < 5) {
      const sv = round(v * 100, 1);
      mistypes.push({ field, label, currentVal: v, currentUnit: 'cm/s', suggestedVal: sv, targetUnit: 'cm/s', message: `${label} = ${v} looks like m/s while cm/s is selected — convert to ${sv} cm/s?` });
    } else if (unit === 'm/s' && v > 10) {
      const sv = round(v / 100, 3);
      mistypes.push({ field, label, currentVal: v, currentUnit: 'm/s', suggestedVal: sv, targetUnit: 'm/s', message: `${label} = ${v} looks like cm/s while m/s is selected — convert to ${sv} m/s?` });
    }
  }
  if (posNum(input.lWaveVel)) {
    const v = input.lWaveVel;
    if (unit === 'cm/s' && v < 5) {
      const sv = round(v * 100, 1);
      mistypes.push({ field: 'lWaveVel', label: 'Mitral L-Wave', currentVal: v, currentUnit: 'cm/s', suggestedVal: sv, targetUnit: 'cm/s', message: `Mitral L-Wave = ${v} looks like m/s while cm/s is selected — convert to ${sv} cm/s?` });
    } else if (unit === 'm/s' && v > 5) {
      const sv = round(v / 100, 3);
      mistypes.push({ field: 'lWaveVel', label: 'Mitral L-Wave', currentVal: v, currentUnit: 'm/s', suggestedVal: sv, targetUnit: 'm/s', message: `Mitral L-Wave = ${v} looks like cm/s while m/s is selected — convert to ${sv} m/s?` });
    }
  }
  for (const [field, label] of [['septalEPrime', "Septal e'"], ['lateralEPrime', "Lateral e'"], ['medialEPrime', "Medial e'"], ['sPrime', "Annular s'"], ['ePrime', "Annular e'"], ['aPrime', "Annular a'"]]) {
    if (field === 'septalEPrime' && input.lateralOnlyMode) continue;
    const v = input[field];
    if (!posNum(v)) continue;
    if (unit === 'cm/s' && v < 1) {
      const sv = round(v * 100, 1);
      mistypes.push({ field, label, currentVal: v, currentUnit: 'cm/s', suggestedVal: sv, targetUnit: 'cm/s', message: `${label} = ${v} looks like m/s while cm/s is selected — convert to ${sv} cm/s?` });
    } else if (unit === 'm/s' && v >= 1) {
      const sv = round(v / 100, 4);
      mistypes.push({ field, label, currentVal: v, currentUnit: 'm/s', suggestedVal: sv, targetUnit: 'm/s', message: `${label} = ${v} looks like cm/s while m/s is selected — convert to ${sv} m/s?` });
    }
  }
  return mistypes;
}

function detectCrossCheckDiscrepancies(input = {}, derived = {}) {
  const warnings = [];
  const unit = input.velocityUnit || 'cm/s';
  const eCm = normalizeVel(input.eVel, unit);
  const aCm = normalizeVel(input.aVel, unit);
  const sepCm = posNum(derived.septalEPrime) ? derived.septalEPrime : normalizeVel(input.septalEPrime, unit);
  const latCm = posNum(derived.lateralEPrime) ? derived.lateralEPrime : normalizeVel(input.lateralEPrime, unit);
  if (posNum(input.eaRatioOverride) && posNum(eCm) && posNum(aCm)) {
    const calc = round(eCm / aCm, 2);
    if (Math.abs(input.eaRatioOverride - calc) > 0.15) warnings.push(`Cross-check: Direct E/A override (${input.eaRatioOverride}) differs from E ÷ A (${calc}). Override takes precedence.`);
  }
  if (!input.lateralOnlyMode && posNum(input.avgEEOverride) && posNum(eCm) && posNum(derived.avgEPrime)) {
    const calc = round(eCm / derived.avgEPrime, 1);
    if (Math.abs(input.avgEEOverride - calc) > 1.5) warnings.push(`Cross-check: Direct Avg E/e' override (${input.avgEEOverride}) differs from E ÷ Avg e' (${calc}). Override takes precedence.`);
  }
  if (posNum(input.septalEEOverride) && posNum(eCm) && posNum(sepCm)) {
    const calc = round(eCm / sepCm, 1);
    if (Math.abs(input.septalEEOverride - calc) > 1.5) warnings.push(`Cross-check: Direct Septal E/e' override (${input.septalEEOverride}) differs from E ÷ Septal e' (${calc}). Override takes precedence.`);
  }
  if (posNum(input.lateralEEOverride) && posNum(eCm) && posNum(latCm)) {
    const calc = round(eCm / latCm, 1);
    if (Math.abs(input.lateralEEOverride - calc) > 1.5) warnings.push(`Cross-check: Direct Lateral E/e' override (${input.lateralEEOverride}) differs from E ÷ Lateral e' (${calc}).`);
  }
  if (posNum(input.paspOverride) && posNum(input.trVel) && nonNegNum(input.rap)) {
    const calc = round(4 * input.trVel * input.trVel + input.rap, 1);
    if (Math.abs(input.paspOverride - calc) > 5) warnings.push(`Cross-check: Direct PASP override (${input.paspOverride} mm Hg) differs from 4·TR² + RAP (${calc} mm Hg). Override takes precedence.`);
  }
  return warnings;
}

function evaluateTable5Percentiles(age, derived, input = {}) {
  const bandKey = ageToTable5Band(age);
  if (!bandKey) return null;
  const band = TABLE5_NUMERIC[bandKey];
  const unit = input.velocityUnit || 'cm/s';
  const defs = [
    { key: 'eaRatio', label: 'E/A Ratio', unit: '', val: derived.eaRatio, lowBad: true, highBad: false },
    { key: 'septalEPrime', label: "Septal e'", unit: 'cm/s', val: derived.septalEPrime, lowBad: true, highBad: false },
    { key: 'lateralEPrime', label: "Lateral e'", unit: 'cm/s', val: derived.lateralEPrime, lowBad: true, highBad: false },
    { key: 'avgEPrime', label: "Average e'", unit: 'cm/s', val: derived.avgEPrime, lowBad: true, highBad: false },
    { key: 'avgEE', label: "Average E/e'", unit: '', val: derived.avgEE, lowBad: false, highBad: true },
    { key: 'lavi', label: 'LAVi', unit: 'mL/m²', val: posNum(input.lavi) ? input.lavi : null, lowBad: false, highBad: true },
    { key: 'trVel', label: 'TR Velocity', unit: 'm/s', val: posNum(input.trVel) ? input.trVel : null, lowBad: false, highBad: true },
    { key: 'lars', label: 'LARS', unit: '%', val: posNum(input.lars) ? input.lars : null, lowBad: true, highBad: false },
  ];
  const items = [];
  for (const d of defs) {
    if (!posNum(d.val)) continue;
    const [p5, p95] = band[d.key];
    const span = p95 - p5;
    const minVis = p5 - span * 0.35;
    const maxVis = p95 + span * 0.35;
    const pct = Math.max(2, Math.min(98, round(((d.val - minVis) / (maxVis - minVis)) * 100, 1)));
    let zone = 'normal'; let zoneLabel = '5th–95th';
    if (d.val < p5) { zone = d.lowBad ? 'abnormal' : 'low'; zoneLabel = '< 5th pct'; }
    else if (d.val > p95) { zone = d.highBad ? 'abnormal' : 'high'; zoneLabel = '> 95th pct'; }
    const isTdi = d.key === 'septalEPrime' || d.key === 'lateralEPrime' || d.key === 'avgEPrime';
    const outUnit = isTdi && unit === 'm/s' ? 'm/s' : d.unit;
    const outVal = isTdi && unit === 'm/s' ? round(d.val / 100, 4) : d.val;
    const outP5 = isTdi && unit === 'm/s' ? round(p5 / 100, 3) : p5;
    const outP95 = isTdi && unit === 'm/s' ? round(p95 / 100, 3) : p95;
    items.push({ ...d, unit: outUnit, val: outVal, p5: outP5, p95: outP95, pct, zone, zoneLabel });
  }
  return { bandKey, bandLabel: band.label, items };
}

function buildPriorComparison(priorGrade, currentGrade) {
  if (!priorGrade || priorGrade === 'none') return null;
  const rankMap = { normal: 0, grade1: 1, grade2: 2, grade3: 3 };
  const labelMap = { normal: 'Normal diastolic function', grade1: 'Grade 1 diastolic dysfunction', grade2: 'Grade 2 diastolic dysfunction', grade3: 'Grade 3 diastolic dysfunction', indeterminate: 'Indeterminate diastolic function' };
  let curKey = null;
  if (currentGrade.startsWith('Normal Diastolic Function')) curKey = 'normal';
  else if (currentGrade.startsWith('Grade 1')) curKey = 'grade1';
  else if (currentGrade.startsWith('Grade 2')) curKey = 'grade2';
  else if (currentGrade.startsWith('Grade 3')) curKey = 'grade3';
  else if (currentGrade.includes('Indeterminate') || currentGrade.includes('Evaluate')) curKey = 'indeterminate';
  if (!curKey) return null;
  if (priorGrade === 'indeterminate' || curKey === 'indeterminate') return `Prior Comparison: Previously ${labelMap[priorGrade]}; current assessment is ${labelMap[curKey]}.`;
  const diff = rankMap[curKey] - rankMap[priorGrade];
  if (diff === 0) return `Prior Comparison: Unchanged compared with prior study (previously ${labelMap[priorGrade]}).`;
  if (diff > 0) return `Prior Comparison: Worsened compared with prior study (previously ${labelMap[priorGrade]}).`;
  return `Prior Comparison: Improved compared with prior study (previously ${labelMap[priorGrade]}).`;
}

function normalizeParsedVel(rawVal, explicitUnit, targetUnit, kind = 'inflow') {
  const val = Number(rawVal);
  if (!Number.isFinite(val)) return val;
  const u = explicitUnit ? explicitUnit.toLowerCase() : null;
  const isTdi = kind === 'tdi';
  const decM = isTdi ? 4 : 3;
  if (u === 'm/s' && targetUnit === 'cm/s') return round(val * 100, 1);
  if (u === 'cm/s' && targetUnit === 'm/s') return round(val / 100, decM);
  if (u) return val;
  if (kind === 'inflow') {
    if (val < 5 && targetUnit === 'cm/s') return round(val * 100, 1);
    if (val > 10 && targetUnit === 'm/s') return round(val / 100, 3);
  } else if (kind === 'lwave') {
    if (val < 5 && targetUnit === 'cm/s') return round(val * 100, 1);
    if (val > 5 && targetUnit === 'm/s') return round(val / 100, 3);
  } else if (isTdi) {
    if (val < 1 && targetUnit === 'cm/s') return round(val * 100, 1);
    if (val >= 1 && targetUnit === 'm/s') return round(val / 100, 4);
  }
  return val;
}

function parseQuickMeasurements(rawText = '', targetVelocityUnit = 'cm/s') {
  const text = String(rawText || '').trim();
  if (!text) return { fields: {}, matched: [] };
  const fields = {}; const matched = [];
  const grab = (re) => text.match(re);

  const mAge = grab(/\bage\s*[:=]?\s*(\d{2,3})\b/i);
  if (mAge) { fields.patientAge = Number(mAge[1]); matched.push(`Age ${fields.patientAge} y`); }
  const mEA = grab(/\be\s*\/\s*a(?:\s*ratio)?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mEA) { fields.eaRatioOverride = Number(mEA[1]); matched.push(`E/A ${fields.eaRatioOverride}`); }
  const mSepE = grab(/\b(?:sep(?:tal)?|med(?:ial)?)\s*e['’′]?(?!\s*\/)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i)
    || grab(/\be['’′]\s*(?:sep(?:tal)?|med(?:ial)?)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i);
  if (mSepE) { fields.septalEPrime = normalizeParsedVel(mSepE[1], mSepE[2], targetVelocityUnit, 'tdi'); matched.push(`Sep e' ${fields.septalEPrime} ${targetVelocityUnit}`); }
  const mLatE = grab(/\blat(?:eral)?\s*e['’′]?(?!\s*\/)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i)
    || grab(/\be['’′]\s*lat(?:eral)?\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i);
  if (mLatE) { fields.lateralEPrime = normalizeParsedVel(mLatE[1], mLatE[2], targetVelocityUnit, 'tdi'); matched.push(`Lat e' ${fields.lateralEPrime} ${targetVelocityUnit}`); }
  const mSepEE = grab(/(?:\b(?:sep(?:tal)?|med(?:ial)?)\s*e\s*\/\s*e['’′]?|\be\s*\/\s*e['’′]?\s*(?:sep(?:tal)?|med(?:ial)?))\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mSepEE) { fields.septalEEOverride = Number(mSepEE[1]); matched.push(`Sep E/e' ${fields.septalEEOverride}`); }
  const mLatEE = grab(/(?:\blat(?:eral)?\s*e\s*\/\s*e['’′]?|\be\s*\/\s*e['’′]?\s*lat(?:eral)?)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mLatEE) { fields.lateralEEOverride = Number(mLatEE[1]); matched.push(`Lat E/e' ${fields.lateralEEOverride}`); }
  const mAvgEEExplicit = grab(/(?:\b(?:avg|average|mean)\s*e\s*\/\s*e['’′]?|\be\s*\/\s*e['’′]?\s*(?:avg|average|mean))\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  const mAvgEEBare = grab(/(?:^|[\s,;])e\s*\/\s*e['’′]?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mAvgEEExplicit) { fields.avgEEOverride = Number(mAvgEEExplicit[1]); matched.push(`Avg E/e' ${fields.avgEEOverride}`); }
  else if (mAvgEEBare && !mSepEE && !mLatEE) { fields.avgEEOverride = Number(mAvgEEBare[1]); matched.push(`Avg E/e' ${fields.avgEEOverride}`); }

  const mE = grab(/(?:^|[\s,;])(?:mitral\s+)?e(?:\s*wave|\s*vel(?:ocity)?)?(?!\s*[\/'’′])\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i);
  if (mE) { fields.eVel = normalizeParsedVel(mE[1], mE[2], targetVelocityUnit, 'inflow'); matched.push(`E ${fields.eVel} ${targetVelocityUnit}`); }
  const mA = grab(/(?:^|[\s,;])(?:mitral\s+)?a(?:\s*wave|\s*vel(?:ocity)?)?(?!\s*(?:r\b|r-|ge\b|vg\b|f\b))\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i);
  if (mA) { fields.aVel = normalizeParsedVel(mA[1], mA[2], targetVelocityUnit, 'inflow'); matched.push(`A ${fields.aVel} ${targetVelocityUnit}`); }
  const mTR = grab(/\btr(?:v|\s*vel(?:ocity)?|\s*max|\s*peak)?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mTR) { fields.trVel = Number(mTR[1]); matched.push(`TR ${fields.trVel} m/s`); }
  const mRAP = grab(/\brap\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mRAP) { fields.rap = Number(mRAP[1]); matched.push(`RAP ${fields.rap}`); }
  const mPASP = grab(/\b(?:pasp|rvsp)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mPASP) { fields.paspOverride = Number(mPASP[1]); matched.push(`PASP ${fields.paspOverride}`); }
  const mPVSD = grab(/\b(?:pv\s*)?s\s*\/\s*d(?:\s*ratio)?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mPVSD) { fields.pvSD = Number(mPVSD[1]); matched.push(`PV S/D ${fields.pvSD}`); }
  const mSFF = grab(/\b(?:pv\s*)?sff\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mSFF) { fields.pvSFF = Number(mSFF[1]); matched.push(`PV SFF ${fields.pvSFF}%`); }
  const mLARS = grab(/\b(?:lars|lasr|la\s*(?:reservoir\s*)?strain)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mLARS) { fields.lars = Number(mLARS[1]); matched.push(`LARS ${fields.lars}%`); }
  const mLAVI = grab(/\blavi\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mLAVI) { fields.lavi = Number(mLAVI[1]); matched.push(`LAVi ${fields.lavi}`); }
  const mIVRT = grab(/\bivrt\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mIVRT) { fields.ivrt = Number(mIVRT[1]); matched.push(`IVRT ${fields.ivrt} ms`); }
  const mDT = grab(/\bdt\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mDT) { fields.dt = Number(mDT[1]); matched.push(`DT ${fields.dt} ms`); }
  const mArA = grab(/\bar\s*[-−]\s*a(?:\s*dur(?:ation)?)?\s*[:=]?\s*(-?\d+(?:\.\d+)?)/i);
  if (mArA) { fields.arMinusA = Number(mArA[1]); matched.push(`Ar−A ${fields.arMinusA} ms`); }
  const mLWave = grab(/\bl[\s-]?wave\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i);
  if (mLWave) { fields.lWaveVel = normalizeParsedVel(mLWave[1], mLWave[2], targetVelocityUnit, 'lwave'); matched.push(`L-wave ${fields.lWaveVel} ${targetVelocityUnit}`); }
  const mPR = grab(/\bpr(?:\s*(?:ed|end[\s-]?diastolic|vel(?:ocity)?))?\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(ms|m\/s)?/i);
  if (mPR && mPR[2]?.toLowerCase() !== 'ms' && Number(mPR[1]) < 10) {
    fields.prEndDiastolicVel = Number(mPR[1]); matched.push(`PR vel ${fields.prEndDiastolicVel}`);
  }
  const mPADP = grab(/\bpadp\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mPADP) { fields.padp = Number(mPADP[1]); matched.push(`PADP ${fields.padp}`); }
  const mLVMI = grab(/\blvmi\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mLVMI) { fields.lvmi = Number(mLVMI[1]); matched.push(`LVMI ${fields.lvmi}`); }
  const mGLS = grab(/\b(?:lv\s*)?gls\s*[:=]?\s*(-?\d+(?:\.\d+)?)/i);
  if (mGLS) { fields.lvGLS = Math.abs(Number(mGLS[1])); matched.push(`LV GLS ${fields.lvGLS}%`); }
  const mBMI = grab(/\bbmi\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mBMI) { fields.bmi = Number(mBMI[1]); matched.push(`BMI ${fields.bmi}`); }
  if (posNum(fields.eVel) && posNum(fields.aVel) && posNum(fields.eaRatioOverride)) {
    if (Math.abs((fields.eVel / fields.aVel) - fields.eaRatioOverride) < 0.08) delete fields.eaRatioOverride;
  }
  return { fields, matched };
}

function computeDerived(input) {
  const unit = input.velocityUnit || 'cm/s';
  const eCm = normalizeVel(input.eVel, unit);
  const aCm = normalizeVel(input.aVel, unit);
  const calcEA = posNum(eCm) && posNum(aCm) ? eCm / aCm : null;
  const eaRatio = posNum(input.eaRatioOverride) ? input.eaRatioOverride : calcEA;
  const septalE = normalizeVel(input.septalEPrime, unit);
  const lateralE = normalizeVel(input.lateralEPrime, unit);
  const avgEPrime = posNum(septalE) && posNum(lateralE) ? (septalE + lateralE) / 2 : null;
  const calcSepEE = posNum(eCm) && posNum(septalE) ? eCm / septalE : null;
  const calcLatEE = posNum(eCm) && posNum(lateralE) ? eCm / lateralE : null;
  const calcAvgEE = posNum(eCm) && posNum(avgEPrime) ? eCm / avgEPrime : null;
  const septalEE = posNum(input.septalEEOverride) ? input.septalEEOverride : calcSepEE;
  const lateralEE = posNum(input.lateralEEOverride) ? input.lateralEEOverride : calcLatEE;
  const avgEE = posNum(input.avgEEOverride) ? input.avgEEOverride : calcAvgEE;
  const calcPasp = posNum(input.trVel) && nonNegNum(input.rap) ? 4 * input.trVel * input.trVel + input.rap : null;
  const pasp = posNum(input.paspOverride) ? input.paspOverride : calcPasp;
  const laStiffness = posNum(input.lars) && posNum(avgEE) ? input.lars / avgEE : null;
  return {
    eCm: round(eCm, 1), aCm: round(aCm, 1), eaRatio: round(eaRatio, 2), calcEA: round(calcEA, 2),
    septalEPrime: round(septalE, 2), lateralEPrime: round(lateralE, 2), avgEPrime: round(avgEPrime, 2),
    septalEE: round(septalEE, 1), lateralEE: round(lateralEE, 1), avgEE: round(avgEE, 1),
    calcSepEE: round(calcSepEE, 1), calcLatEE: round(calcLatEE, 1), calcAvgEE: round(calcAvgEE, 1),
    pasp: round(pasp, 1), calcPasp: round(calcPasp, 1), laStiffness: round(laStiffness, 2),
  };
}

function gradeSinusRhythm(input = {}) {
  const unit = input.velocityUnit || 'cm/s';
  const derived = computeDerived(input);
  const autoAgeMode = posNum(input.patientAge) && input.ageCutoffMode === 'auto' ? ageToTable6Mode(input.patientAge) : null;
  const ageGroup = autoAgeMode || (AGE_E_PRIME_CUTOFFS[input.ageCutoffMode] ? input.ageCutoffMode : 'standard');
  const cutoffs = AGE_E_PRIME_CUTOFFS[ageGroup] || AGE_E_PRIME_CUTOFFS.standard;
  const lateralOnlyMode = Boolean(input.lateralOnlyMode);
  const symptomatic = Boolean(input.symptomatic);
  const lvefDepressed = input.lvefCategory === 'reduced';
  const confounders = input.confounders || {};
  const guards = input.conductionGuards || {};
  const reportStyle = input.reportStyle || 'full';

  const notes = [];
  const cautions = collectInvalidFields([
    ['Age', input.patientAge, false], ['Mitral E', input.eVel, false], ['Mitral A', input.aVel, false],
    ['Direct E/A', input.eaRatioOverride, false], ["Septal e'", input.septalEPrime, false], ["Lateral e'", input.lateralEPrime, false],
    ["Direct Avg E/e'", input.avgEEOverride, false], ["Direct Lateral E/e'", input.lateralEEOverride, false],
    ['Peak TR velocity', input.trVel, false], ['RAP', input.rap, true], ['PASP', input.paspOverride, false],
    ['PV S/D', input.pvSD, false], ['PV SFF', input.pvSFF, true], ['LARS', input.lars, false],
    ['LAVi', input.lavi, false], ['IVRT', input.ivrt, false], ['PR Vel', input.prEndDiastolicVel, false],
    ['PADP', input.padp, false], ['L-Wave', input.lWaveVel, false], ['LVMI', input.lvmi, false],
  ]);
  const trace = [];
  const mistypes = detectUnitMistypes(input);
  const discrepancies = detectCrossCheckDiscrepancies(input, derived);
  cautions.push(...discrepancies);
  if (posNum(input.patientAge) && input.patientAge < 20) {
    cautions.push(`Pediatric age (${input.patientAge} y): The 2025 ASE diastolic guidelines and Tables 5–6 apply to adults (≥ 20 years). Pediatric diastolic parameters require age/BSA-indexed pediatric reference standards.`);
  }

  if (guards.prProlonged) cautions.push('Conduction Guard (PR > 280–320 ms): E/A fusion lowers E/A and can mimic impaired relaxation; at PR > 320 ms uniphasic A wave and diastolic MR occur—rely on TR velocity (>2.8 m/s) and LA volume/strain (Section 15D).');
  if (guards.sinusTachy) cautions.push('Sinus Tachycardia Guard (HR > 100 bpm): E/A fusion may occur. Use compensatory pause after premature beat if present; IVRT ≤ 70 ms (79% spec), PV SFF ≤ 40% (88% spec), and Avg E/e\' > 14 support elevated LVFP.');
  if (guards.severeAR) cautions.push('Severe AR Guard (Section 15Ae): Avoid AR jet contamination of mitral PW sample. Premature MV closure/diastolic MR (acute AR) or LAE + Avg E/e\' > 14 + LARS < 18% + TR > 2.8 m/s (chronic AR) support elevated LVFP.');

  const laviConf = [];
  if (confounders.athlete) laviConf.push('athlete');
  if (confounders.anemiaHighOutput) laviConf.push('anemia/high-output');
  if (confounders.significantMR) laviConf.push('significant MR');
  const laviExcluded = laviConf.length > 0;

  const larsConf = [];
  if (confounders.significantMR) larsConf.push('significant MR');
  if (confounders.laStunning) larsConf.push('LA stunning');
  const larsExcluded = larsConf.length > 0;

  if (laviExcluded && posNum(input.lavi)) cautions.push(`LAVi (${input.lavi} mL/m²) excluded due to ${laviConf.join(', ')} (Figure 2 / Section 6).`);
  if (larsExcluded && posNum(input.lars)) cautions.push(`LARS (${input.lars}%) excluded due to ${larsConf.join(', ')} (Table 4 #7).`);

  // Primary 1: Reduced e'
  let c1Status = 'missing'; let c1Detail = 'Not entered';
  if (lateralOnlyMode) {
    if (posNum(derived.lateralEPrime)) {
      const abn = cmp(derived.lateralEPrime, cutoffs.lateral, cutoffs.op);
      c1Status = abn ? 'abnormal' : 'normal';
      c1Detail = `Lateral e' ${fmtVelVal(derived.lateralEPrime, unit, 2)} ${unit} (cutoff ${cutoffs.opSym} ${fmtVelCut(cutoffs.lateral, unit)} ${unit}, lateral-only)`;
    }
    cautions.push("Lateral-only TDI mode active (LBBB / RV pacing / CRT / septal infarct): septal e' and average E/e' excluded.");
  } else {
    const eChecks = [];
    if (posNum(derived.septalEPrime)) eChecks.push({ s: "Sep e'", cm: derived.septalEPrime, cutCm: cutoffs.septal, a: cmp(derived.septalEPrime, cutoffs.septal, cutoffs.op) });
    if (posNum(derived.lateralEPrime)) eChecks.push({ s: "Lat e'", cm: derived.lateralEPrime, cutCm: cutoffs.lateral, a: cmp(derived.lateralEPrime, cutoffs.lateral, cutoffs.op) });
    if (posNum(derived.avgEPrime)) eChecks.push({ s: "Avg e'", cm: derived.avgEPrime, cutCm: cutoffs.average, a: cmp(derived.avgEPrime, cutoffs.average, cutoffs.op) });
    if (eChecks.length > 0) {
      c1Status = eChecks.some((c) => c.a) ? 'abnormal' : 'normal';
      c1Detail = `${eChecks.map((c) => `${c.s} ${fmtVelVal(c.cm, unit, 2)} (${cutoffs.opSym}${fmtVelCut(c.cutCm, unit)})`).join(' · ')} ${unit}`;
    }
  }

  const lowVelocityRedFlag = posNum(derived.septalEPrime) && derived.septalEPrime <= 5 && (!posNum(derived.lateralEPrime) || derived.lateralEPrime <= 5);
  if (lowVelocityRedFlag) notes.push(`Markedly reduced mitral annular e' (≤ ${fmtVelCut(5, unit)} ${unit}): screen for cardiac amyloidosis ('5-5-5' sign & apical sparing in the HFpEF & Amyloid tab).`);

  // Primary 2: Increased E/e'
  let c2Status = 'missing'; let c2Detail = 'Not entered';
  if (lateralOnlyMode) {
    if (posNum(derived.lateralEE)) { c2Status = derived.lateralEE >= 13 ? 'abnormal' : 'normal'; c2Detail = `Lateral E/e' ${derived.lateralEE} (cutoff ≥ 13)`; }
  } else if (posNum(derived.avgEE)) {
    const abn = derived.avgEE >= 14; c2Status = abn ? 'abnormal' : 'normal'; c2Detail = `Avg E/e' ${derived.avgEE} (cutoff ≥ 14)`;
    if (!abn && ((posNum(derived.septalEE) && derived.septalEE >= 15) || (posNum(derived.lateralEE) && derived.lateralEE >= 13))) {
      notes.push(`Single-site discordance: Avg E/e' is ${derived.avgEE} (<14), while ${derived.septalEE >= 15 ? `septal E/e' is ${derived.septalEE} (≥15)` : `lateral E/e' is ${derived.lateralEE} (≥13)`}. Per Section 12, average E/e' is preferred when both sites are satisfactory.`);
    }
  } else if (posNum(derived.septalEE) && posNum(derived.lateralEE)) {
    c2Status = (derived.septalEE >= 15 || derived.lateralEE >= 13) ? 'abnormal' : 'normal';
    c2Detail = `Sep E/e' ${derived.septalEE} (≥15) · Lat E/e' ${derived.lateralEE} (≥13)`;
  } else if (posNum(derived.septalEE)) { c2Status = derived.septalEE >= 15 ? 'abnormal' : 'normal'; c2Detail = `Sep E/e' ${derived.septalEE} (cutoff ≥ 15, single-site)`; }
  else if (posNum(derived.lateralEE)) { c2Status = derived.lateralEE >= 13 ? 'abnormal' : 'normal'; c2Detail = `Lat E/e' ${derived.lateralEE} (cutoff ≥ 13, single-site)`; }

  // Primary 3: TR / PASP
  let c3Status = 'missing'; let c3Detail = 'Not entered / no TR jet';
  if (posNum(derived.pasp)) { c3Status = derived.pasp >= 35 ? 'abnormal' : 'normal'; c3Detail = `PASP ${derived.pasp} mm Hg (cutoff ≥ 35 mm Hg)`; }
  else if (posNum(input.trVel)) { c3Status = input.trVel >= 2.8 ? 'abnormal' : 'normal'; c3Detail = `TR vel ${input.trVel} m/s (RAP unestimated; cutoff ≥ 2.8 m/s)`; }

  const primaryCriteria = [
    { id: 'c1', name: "1. Reduced e' velocity", status: c1Status, detail: c1Detail },
    { id: 'c2', name: "2. Increased E/e' ratio", status: c2Status, detail: c2Detail },
    { id: 'c3', name: '3. Increased TR / PASP', status: c3Status, detail: c3Detail },
  ];
  const measuredCount = primaryCriteria.filter((c) => c.status !== 'missing').length;
  const abnormalCount = primaryCriteria.filter((c) => c.status === 'abnormal').length;

  // Second-tier Additional Variables
  const sec = [];
  if (posNum(input.pvSD)) {
    const abn = input.pvSD <= 0.67;
    sec.push({ name: 'PV S/D ratio', value: `${input.pvSD}`, cutoff: '≤ 0.67', abnormal: abn, tier: 'additional' });
    if (abn && !lvefDepressed && c1Status === 'normal') cautions.push('PV S/D ≤ 0.67 can occur in healthy young subjects with normal LVEF.');
    if (!abn && !lvefDepressed) notes.push('In preserved LVEF, PV S/D > 0.67 can occur despite elevated LAP; confirm with LARS, LAVi, IVRT, or supplemental indices.');
  }
  if (nonNegNum(input.pvSFF)) sec.push({ name: 'PV Systolic Filling Fraction', value: `${input.pvSFF}%`, cutoff: '≤ 40%', abnormal: input.pvSFF <= 40, tier: 'additional' });
  if (posNum(input.lars) && !larsExcluded) {
    sec.push({ name: 'LARS', value: `${input.lars}%`, cutoff: '≤ 18%', abnormal: input.lars <= 18, tier: 'additional' });
    if (input.lars > 18 && input.lars <= 24) notes.push(`LARS ${input.lars}% is in the low-normal 19–24% zone (higher sensitivity, lower specificity for elevated LAP).`);
    if (isNum(input.lvGLS) && Math.abs(input.lvGLS) > 18 && !lvefDepressed) cautions.push('LARS should not be used alone to exclude elevated LVFP in normal EF with preserved LV GLS (>18%).');
  }
  if (posNum(input.lavi) && !laviExcluded) sec.push({ name: 'LAVi', value: `${input.lavi} mL/m²`, cutoff: '> 34 mL/m²', abnormal: input.lavi > 34, tier: 'additional' });
  if (posNum(input.ivrt)) {
    sec.push({ name: 'IVRT', value: `${input.ivrt} ms`, cutoff: '≤ 70 ms', abnormal: input.ivrt <= 70, tier: 'alternative' });
    if (input.ivrt > 110) notes.push(`Markedly prolonged IVRT (${input.ivrt} ms > 110 ms) favors normal LAP.`);
  }
  if (posNum(input.prEndDiastolicVel)) sec.push({ name: 'PR End-Diastolic Vel', value: `${input.prEndDiastolicVel} m/s`, cutoff: '≥ 2.0 m/s', abnormal: input.prEndDiastolicVel >= 2.0, tier: 'supplemental' });
  if (posNum(input.padp)) sec.push({ name: 'PA Diastolic Pressure', value: `${input.padp} mm Hg`, cutoff: '≥ 16 mm Hg', abnormal: input.padp >= 16, tier: 'supplemental' });
  const lWaveCm = normalizeVel(input.lWaveVel, unit);
  if (posNum(lWaveCm)) sec.push({ name: 'Mitral L-Wave', value: `${fmtVelVal(lWaveCm, unit, 1)} ${unit}`, cutoff: `≥ ${fmtVelCut(50, unit)} ${unit}`, abnormal: lWaveCm >= 50, tier: 'supplemental' });
  if (isNum(input.arMinusA)) sec.push({ name: 'PV Ar − A Duration', value: `${input.arMinusA} ms`, cutoff: '> 30 ms', abnormal: input.arMinusA > 30, tier: 'supplemental' });
  if (input.valsalvaDrop50 === true) sec.push({ name: 'Valsalva ΔE/A ≥50%', value: 'Positive', cutoff: '≥ 50% drop', abnormal: true, tier: 'supplemental' });
  else if (input.valsalvaDrop50 === false) sec.push({ name: 'Valsalva ΔE/A ≥50%', value: 'Negative', cutoff: '≥ 50% drop', abnormal: false, tier: 'supplemental' });
  if (input.diastolicMR === true && !guards.prProlonged) sec.push({ name: 'Diastolic MR', value: 'Present', cutoff: 'Present (no AV block)', abnormal: true, tier: 'supplemental' });
  else if (input.diastolicMR === true && guards.prProlonged) cautions.push('Diastolic MR excluded because prolonged PR / AV block is selected (Section 11c).');

  const secMeasured = sec.length;
  const addChecks = sec.filter((x) => x.tier === 'additional' || x.tier === 'alternative');
  const supChecks = sec.filter((x) => x.tier === 'supplemental');
  const meanLapSupPos = supChecks.filter((x) => x.abnormal && x.name !== 'PV Ar − A Duration');
  const secPos = addChecks.length > 0 ? [...addChecks.filter((x) => x.abnormal), ...meanLapSupPos] : supChecks.filter((x) => x.abnormal);

  // Figure 2 Cross-Check
  const fig2Step2 = [];
  if (posNum(derived.avgEE) && derived.avgEE > 14) fig2Step2.push("Avg E/e' > 14");
  if (posNum(input.lars) && !larsExcluded && input.lars <= 18) fig2Step2.push('LARS ≤ 18%');
  if (posNum(derived.eaRatio) && (derived.eaRatio <= 0.8 || derived.eaRatio >= 2)) fig2Step2.push(`E/A ${derived.eaRatio <= 0.8 ? '≤ 0.8' : '≥ 2.0'}`);
  if (posNum(input.lavi) && !laviExcluded && input.lavi > 34) fig2Step2.push('LAVi > 34 mL/m²');
  if (posNum(input.lvmi) && input.sex && !confounders.athlete) {
    const lc = input.sex === 'female' ? 95 : 115;
    if (input.lvmi > lc) fig2Step2.push(`LVMI > ${lc} g/m²`);
  }
  const fig2DDPresent = (c1Status === 'abnormal' && fig2Step2.length >= 1) || (c1Status === 'normal' && fig2Step2.length >= 2);
  const isolatedElevatedLVEDP = isNum(input.arMinusA) && input.arMinusA > 30;

  let grade = 'Enter Primary Parameters'; let lapStatus = 'Awaiting Inputs'; let severity = 'neutral';
  let branchLabel = 'Figure 3 — Step 1';
  let recommendation = "Enter mitral annular e' velocity, E/e' ratio (or E velocity + e'), and peak TR velocity / PASP to run the 2025 ASE Figure 3 algorithm.";
  let needSecondary = false; let needEA = false;

  const assignElevated = () => {
    lapStatus = 'Elevated LAP'; trace.push('elevated_lap');
    if (posNum(derived.eaRatio)) {
      if (derived.eaRatio >= 2) {
        grade = 'Grade 3 Diastolic Dysfunction'; lapStatus = 'Markedly Elevated LAP'; severity = 'grade3'; trace.push('ea_ge_2', 'grade3');
        recommendation = 'Markedly elevated resting LAP (restrictive filling pattern). Diastolic exercise stress echo is NOT indicated since elevated filling pressure is established at rest.';
      } else {
        grade = 'Grade 2 Diastolic Dysfunction'; lapStatus = 'Mild/Mod Elevated LAP'; severity = 'grade2'; trace.push('ea_lt_2', 'grade2');
        recommendation = 'Mildly to moderately elevated resting LAP (pseudonormal filling). Diastolic exercise stress echo is NOT indicated at rest.';
      }
    } else {
      grade = 'Elevated LAP — Enter E/A for Grade 2 vs 3'; severity = 'grade2'; needEA = true;
      recommendation = 'Mean LAP is elevated. Enter mitral E and A velocities (or E/A ratio) to distinguish Grade 2 (E/A < 2) from Grade 3 (E/A ≥ 2).';
    }
  };

  const evalPurple = (reason) => {
    needSecondary = true; trace.push('purple_box');
    if (secPos.length >= 1) {
      trace.push('purple_pos'); notes.push(`Additional/supplemental criterion met: ${secPos.map((x) => `${x.name} (${x.value})`).join(', ')}.`); assignElevated();
    } else if (secMeasured > 0) {
      trace.push('purple_none', 'normal_lap'); lapStatus = 'Normal LAP';
      if (c1Status === 'abnormal') {
        grade = 'Grade 1 Diastolic Dysfunction'; severity = 'grade1'; trace.push('grade1');
        recommendation = symptomatic
          ? 'Grade 1 diastolic dysfunction with normal resting LAP. Because patient has symptoms, refer for Diastolic Exercise Echocardiography (Figure 3 / Section 13) to assess for exertional HFpEF.'
          : 'Grade 1 diastolic dysfunction with normal resting LAP. Consider Diastolic Exercise Echocardiography if patient develops exertional dyspnea.';
        if (symptomatic) trace.push('exercise_echo');
      } else {
        grade = fig2DDPresent ? 'Diastolic Dysfunction (Normal Resting LAP)' : 'Normal Diastolic Function';
        severity = fig2DDPresent ? 'grade1' : 'normal'; trace.push(fig2DDPresent ? 'grade1' : 'normal_df');
        recommendation = symptomatic
          ? 'Normal resting LAP with negative second-tier markers. If unexplained dyspnea persists with abnormal LA/LV structure, consider Diastolic Exercise Echo or non-cardiac causes of isolated TR/PASP elevation.'
          : 'Resting LAP is likely normal. Investigate non-cardiac causes if TR/PASP was elevated in isolation.';
        if (symptomatic && fig2DDPresent) trace.push('exercise_echo');
      }
    } else {
      lapStatus = 'Indeterminate — Step 2 Needed'; grade = 'Indeterminate (Evaluate Step 2 Variables)'; severity = 'indeterminate';
      recommendation = `${reason} Enter PV S/D (≤0.67), LARS (≤18%), LAVi (>34 mL/m²), IVRT (≤70 ms), or Supplemental parameters.`;
    }
  };

  if (measuredCount >= 2) {
    if (abnormalCount === 3) { branchLabel = 'All 3 Primary Abnormal'; trace.push('branch_3of3'); assignElevated(); }
    else if (measuredCount === 3 && abnormalCount === 0) {
      branchLabel = 'All 3 Primary Normal'; trace.push('branch_all_normal', 'normal_lap', 'normal_df');
      lapStatus = 'Normal LAP'; grade = 'Normal Diastolic Function'; severity = 'normal';
      recommendation = "Normal LV diastolic function and normal resting LAP. Diastolic stress testing is generally not required when diastolic function is completely normal with preserved e'.";
      if (fig2DDPresent) notes.push(`Figure 2 note: ≥2 Step 2 remodeling/filling markers present (${fig2Step2.join(', ')}) despite preserved e' and normal resting LAP.`);
    } else if (c1Status === 'abnormal' && c2Status === 'normal' && c3Status === 'normal') {
      branchLabel = "Reduced e' Only"; trace.push('branch_e_only');
      if (posNum(derived.eaRatio)) {
        if (derived.eaRatio <= 0.8) {
          trace.push('ea_le_08', 'normal_lap', 'grade1'); lapStatus = 'Normal LAP'; grade = 'Grade 1 Diastolic Dysfunction'; severity = 'grade1';
          recommendation = symptomatic ? 'Grade 1 diastolic dysfunction (impaired relaxation, normal resting LAP). Because patient is symptomatic, refer for Diastolic Exercise Echocardiography (Figure 3 / Section 13).' : 'Grade 1 diastolic dysfunction (impaired relaxation, normal resting LAP). Consider Diastolic Exercise Echo if patient has exertional dyspnea.';
          if (symptomatic) trace.push('exercise_echo');
        } else { trace.push('ea_gt_08'); evalPurple("Reduced e' with E/A > 0.8 requires Step 2 evaluation."); }
      } else {
        needEA = true; grade = "Reduced e' Only — Enter E/A Ratio"; lapStatus = 'Awaiting E/A Ratio'; severity = 'indeterminate';
        recommendation = "Enter E/A ratio: ≤ 0.8 assigns Grade 1 (Normal LAP); > 0.8 routes to Step 2 Additional Variables.";
      }
    } else if (measuredCount === 3) {
      branchLabel = abnormalCount === 2 ? 'Any 2 Primary Abnormal' : (c2Status === 'abnormal' ? "Increased E/e' Only" : 'Increased TR/PASP Only');
      trace.push('branch_mixed'); evalPurple(`${branchLabel} routes to Step 2 Additional Variables.`);
    } else {
      const missName = primaryCriteria.find((c) => c.status === 'missing')?.name || '1 primary variable';
      cautions.push(`${missName} unavailable. Consider multiple windows or agitated saline / UEA for incomplete TR jet.`);
      if (abnormalCount === 2) { branchLabel = `2 of 2 Measured Abnormal (${missName} missing)`; trace.push('branch_mixed'); evalPurple(`2 primary criteria abnormal with ${missName} unavailable.`); }
      else if (abnormalCount === 1) {
        if (c1Status === 'abnormal' && c2Status === 'normal') {
          branchLabel = `Reduced e' (${missName} missing)`; trace.push('branch_e_only');
          if (posNum(derived.eaRatio) && derived.eaRatio <= 0.8) {
            if (secPos.length >= 1) { trace.push('purple_box', 'purple_pos'); notes.push(`Positive Step 2 marker (${secPos.map((x) => x.name).join(', ')}) confirms elevated LAP despite missing ${missName}.`); assignElevated(); }
            else {
              trace.push('ea_le_08', 'normal_lap', 'grade1'); lapStatus = 'Normal LAP (Provisional)'; grade = 'Grade 1 Diastolic Dysfunction'; severity = 'grade1';
              recommendation = symptomatic ? `Provisional Grade 1 (${missName} unavailable). Confirm with Step 2 markers if available, and refer for Diastolic Exercise Echo given symptoms.` : `Provisional Grade 1 (${missName} unavailable; E/A ≤ 0.8 and normal E/e'). Confirm with LAVi/LARS/PV S/D/IVRT if available.`;
              if (symptomatic) trace.push('exercise_echo');
            }
          } else if (posNum(derived.eaRatio) && derived.eaRatio > 0.8) { trace.push('ea_gt_08'); evalPurple(`Reduced e' with E/A > 0.8 (${missName} missing).`); }
          else { needEA = true; grade = 'Enter E/A Ratio (or Step 2 Variables)'; lapStatus = 'Awaiting E/A Ratio'; severity = 'indeterminate'; recommendation = `Enter mitral E/A ratio and/or Step 2 additional variables (${missName} missing).`; }
        } else { branchLabel = `1 of 2 Measured Abnormal (${missName} missing)`; trace.push('branch_mixed'); evalPurple(`1 abnormal primary criterion with ${missName} missing.`); }
      } else {
        branchLabel = `0 of 2 Measured Abnormal (${missName} missing)`;
        if (secPos.length >= 1) { trace.push('branch_mixed', 'purple_box', 'purple_pos'); notes.push(`Positive Step 2 marker (${secPos.map((x) => x.name).join(', ')}) with ${missName} unmeasured supports elevated LAP.`); assignElevated(); }
        else { trace.push('branch_all_normal', 'normal_lap', 'normal_df'); lapStatus = 'Normal LAP (Provisional)'; grade = 'Normal Diastolic Function'; severity = 'normal'; recommendation = `Measured primary criteria normal${secMeasured > 0 ? ' and Step 2 markers normal' : ''}. Because ${missName} was unavailable, confirm TR velocity with saline/UEA if elevated LAP or PH is clinically suspected.`; }
      }
    }
  }

  if (isolatedElevatedLVEDP && lapStatus.startsWith('Normal')) notes.push(`Isolated elevated LVEDP detected (Ar − A = ${input.arMinusA} ms > 30 ms). Per Section 12, report isolated elevated LVEDP as it predisposes to elevated mean LAP with exercise, tachycardia, or increased afterload.`);
  if (posNum(derived.laStiffness) && !larsExcluded) notes.push(`Noninvasive LA Stiffness Index (LARS ÷ Avg E/e') = ${derived.laStiffness} (lower values indicate higher LA stiffness; correlates with HFpEF diagnosis & HF hospitalization).`);

  const priorComparison = buildPriorComparison(input.priorGrade, grade);
  const percentiles = evaluateTable5Percentiles(input.patientAge, derived, input);
  const meas = [];
  if (posNum(derived.eCm)) meas.push(`Mitral E = ${fmtVelVal(derived.eCm, unit, 1)} ${unit}`);
  if (posNum(derived.aCm)) meas.push(`Mitral A = ${fmtVelVal(derived.aCm, unit, 1)} ${unit}`);
  if (posNum(derived.eaRatio)) meas.push(`E/A = ${derived.eaRatio}`);
  if (posNum(derived.septalEPrime) && !lateralOnlyMode) meas.push(`Septal e' = ${fmtVelVal(derived.septalEPrime, unit, 2)} ${unit}`);
  if (posNum(derived.lateralEPrime)) meas.push(`Lateral e' = ${fmtVelVal(derived.lateralEPrime, unit, 2)} ${unit}`);
  if (posNum(derived.avgEPrime) && !lateralOnlyMode) meas.push(`Average e' = ${fmtVelVal(derived.avgEPrime, unit, 2)} ${unit}`);
  if (lateralOnlyMode && posNum(derived.lateralEE)) meas.push(`Lateral E/e' = ${derived.lateralEE}`);
  else if (posNum(derived.avgEE)) meas.push(`Average E/e' = ${derived.avgEE}`);
  else if (posNum(derived.septalEE)) meas.push(`Septal E/e' = ${derived.septalEE}`);
  else if (posNum(derived.lateralEE)) meas.push(`Lateral E/e' = ${derived.lateralEE}`);
  if (posNum(input.trVel)) meas.push(`Peak TR velocity = ${input.trVel} m/s`);
  if (posNum(derived.pasp)) meas.push(`PASP = ${derived.pasp} mm Hg`);

  const hasAnyData = measuredCount > 0 || meas.length > 0 || sec.length > 0;
  let reportText = '';
  if (hasAnyData) {
    if (reportStyle === 'concise') {
      reportText = [
        `${grade}; estimated resting mean LAP is ${lapStatus.toLowerCase()}.`,
        isolatedElevatedLVEDP && lapStatus.startsWith('Normal') ? 'Isolated elevation in LVEDP (PV Ar − A > 30 ms).' : null,
        priorComparison,
        symptomatic && (grade.startsWith('Grade 1') || severity === 'indeterminate') ? 'Consider diastolic exercise stress echocardiography.' : null,
      ].filter(Boolean).join(' ');
    } else {
      const lines = [
        `LV Diastolic Function (ASE 2025): ${grade}.`,
        `Estimated Mean LA Pressure (LAP) at Rest: ${lapStatus}.`,
        priorComparison,
        isolatedElevatedLVEDP && lapStatus.startsWith('Normal') ? 'Note: Isolated elevation in LVEDP (PV Ar − A > 30 ms), predisposing to elevated LAP with exercise, tachycardia, or increased afterload.' : null,
        meas.length ? `Measurements: ${meas.join('; ')}.` : null,
        sec.length ? `Additional/Supplemental Parameters: ${sec.map((s) => `${s.name} = ${s.value}`).join('; ')}.` : null,
        ageGroup !== 'standard' ? `Annular e' Cutoffs: ${cutoffs.label}.` : null,
        symptomatic && (grade.startsWith('Grade 1') || severity === 'indeterminate') ? 'Recommendation: Consider diastolic exercise stress echocardiography given symptoms with normal/indeterminate resting LAP.' : null,
      ].filter(Boolean);
      if (reportStyle === 'teaching') {
        lines.push(`Algorithm Path (Figure 3): ${branchLabel}.`);
        lines.push(`Criteria Breakdown: ${primaryCriteria.map((c) => `${c.name} [${c.status.toUpperCase()}: ${c.detail}]`).join(' | ')}.`);
        if (cautions.length) lines.push(`Caveats: ${cautions.join(' ')}`);
        lines.push(`Guidance: ${recommendation}`);
      }
      reportText = lines.join('\n');
    }
  }

  return {
    grade, lapStatus, severity, branchLabel, primaryCriteria, secondaryChecks: sec,
    derived, fig2: { present: fig2DDPresent, markers: fig2Step2 }, isolatedElevatedLVEDP,
    lowVelocityRedFlag, priorComparison, percentiles, mistypes, discrepancies, laviExcluded, larsExcluded,
    needSecondary, needEA, trace, notes, cautions, recommendation, reportText, ageGroup,
  };
}

function gradeAF(input = {}) {
  const unit = input.velocityUnit || 'cm/s';
  const eCm = normalizeVel(input.eVel, unit);
  const sepECm = normalizeVel(input.septalEPrime, unit);
  const calcSepEE = posNum(eCm) && posNum(sepECm) ? round(eCm / sepECm, 1) : null;
  const sepEE = posNum(input.septalEEOverride) ? input.septalEEOverride : calcSepEE;
  const calcPasp = posNum(input.trVel) && nonNegNum(input.rap) ? round(4 * input.trVel * input.trVel + input.rap, 1) : null;
  const pasp = posNum(input.paspOverride) ? input.paspOverride : calcPasp;
  const mistypes = detectUnitMistypes(input);
  const cautions = [
    ...collectInvalidFields([
      ['Mitral E', input.eVel, false], ["Septal e'", input.septalEPrime, false], ["Direct Septal E/e'", input.septalEEOverride, false],
      ['Peak TR velocity', input.trVel, false], ['RAP', input.rap, true], ['PASP', input.paspOverride, false], ['DT', input.dt, false],
      ['LARS', input.lars, false], ['PV S/D', input.pvSD, false], ['BMI', input.bmi, false],
    ]),
    ...detectCrossCheckDiscrepancies(input, { septalEPrime: sepECm }),
  ];
  const primary = [
    { name: `1. Mitral E velocity ≥ ${fmtVelCut(100, unit)} ${unit}`, status: posNum(eCm) ? (eCm >= 100 ? 'abnormal' : 'normal') : 'missing', detail: posNum(eCm) ? `${fmtVelVal(eCm, unit, 1)} ${unit}` : 'Not entered' },
    { name: "2. Septal E/e' ratio > 11", status: posNum(sepEE) ? (sepEE > 11 ? 'abnormal' : 'normal') : 'missing', detail: posNum(sepEE) ? `${sepEE}` : 'Not entered' },
    { name: '3. TR > 2.8 m/s or PASP > 35 mm Hg', status: posNum(pasp) ? (pasp > 35 ? 'abnormal' : 'normal') : (posNum(input.trVel) ? (input.trVel > 2.8 ? 'abnormal' : 'normal') : 'missing'), detail: posNum(pasp) ? `PASP ${pasp} mm Hg` : (posNum(input.trVel) ? `TR ${input.trVel} m/s` : 'Not entered') },
    { name: '4. Mitral E DT ≤ 160 ms', status: posNum(input.dt) ? (input.dt <= 160 ? 'abnormal' : 'normal') : 'missing', detail: posNum(input.dt) ? `${input.dt} ms` : 'Not entered' },
  ];
  const measured = primary.filter((c) => c.status !== 'missing').length;
  const pos = primary.filter((c) => c.status === 'abnormal').length;
  const secondary = [
    { name: 'LARS < 18%', status: posNum(input.lars) ? (input.lars < 18 ? 'abnormal' : 'normal') : 'missing', detail: posNum(input.lars) ? `${input.lars}%` : 'Not entered' },
    { name: 'Pulm Vein S/D < 1.0', status: posNum(input.pvSD) ? (input.pvSD < 1.0 ? 'abnormal' : 'normal') : 'missing', detail: posNum(input.pvSD) ? `${input.pvSD}` : 'Not entered' },
    { name: 'BMI > 30 kg/m²', status: posNum(input.bmi) ? (input.bmi > 30 ? 'abnormal' : 'normal') : 'missing', detail: posNum(input.bmi) ? `${input.bmi} kg/m²` : 'Not entered' },
  ];
  const secM = secondary.filter((s) => s.status !== 'missing').length;
  const secPos = secondary.filter((s) => s.status === 'abnormal').length;
  const supportive = [];
  if (posNum(input.ivrt) && input.ivrt <= 65) supportive.push(`IVRT ${input.ivrt} ms (≤65)`);
  if (posNum(input.pvDDT) && input.pvDDT <= 220) supportive.push(`PV D-wave DT ${input.pvDDT} ms (≤220)`);
  if (posNum(input.eVp) && input.eVp >= 1.4) supportive.push(`E/Vp ${input.eVp} (≥1.4)`);
  if (posNum(input.peakAccel) && input.peakAccel >= 1900) supportive.push(`Peak E accel ${input.peakAccel} cm/s² (≥1,900)`);

  let lapStatus = 'Enter Primary AF Criteria'; let severity = 'neutral'; let branchLabel = 'Figure 8 — Primary Tier';
  let recommendation = "Enter average values across cardiac cycles reflective of average HR: Mitral E, Septal E/e', TR/PASP, and Mitral E DT.";
  let needSecondary = false; const trace = [];
  const notes = ["Use averages from multiple beats at average heart rate (or dual-Doppler simultaneous E & e'). Reduced beat-to-beat mitral inflow variability at 50 mm/s sweep speed also suggests elevated LAP."];

  if (measured > 0) {
    if (pos >= 3) { lapStatus = 'Elevated LAP'; severity = 'grade2'; branchLabel = `${pos} of 4 Primary Positive (≥3)`; trace.push('af_3plus', 'af_elevated'); recommendation = 'Elevated mean LAP in atrial fibrillation (≥3 of 4 primary criteria met).'; }
    else if (pos <= 1 && (measured === 4 || (4 - measured + pos) <= 1)) { lapStatus = 'Normal LAP'; severity = 'normal'; branchLabel = `${pos} of 4 Primary Positive (0–1)`; trace.push('af_0or1', 'af_normal'); recommendation = 'Normal mean LAP in atrial fibrillation (0 or 1 of 4 primary criteria met).'; }
    else if (pos === 2) {
      needSecondary = true; branchLabel = '2 of 4 Primary Positive → Secondary Tier'; trace.push('af_2of4', 'af_secondary');
      if (secPos >= 2) { lapStatus = 'Elevated LAP'; severity = 'grade2'; trace.push('af_sec_2or3', 'af_elevated'); recommendation = `Elevated mean LAP (${secPos}/3 secondary criteria positive: LARS < 18%, PV S/D < 1, BMI > 30).`; }
      else if (secM === 3 && secPos === 0) { lapStatus = 'Normal LAP'; severity = 'normal'; trace.push('af_sec_0', 'af_normal'); recommendation = 'Normal mean LAP (0 of 3 secondary criteria positive).'; }
      else if (secM > 0 && secPos === 0) { lapStatus = 'Normal LAP (Provisional)'; severity = 'normal'; trace.push('af_sec_0', 'af_normal'); recommendation = `0 of ${secM} entered secondary criteria positive. Enter remaining secondary markers (LARS, PV S/D, BMI) to confirm Normal LAP.`; }
      else { lapStatus = 'Indeterminate LAP'; severity = 'indeterminate'; trace.push('af_sec_1', 'af_indeterminate'); recommendation = secM === 0 ? '2 of 4 primary criteria positive. Enter secondary variables: LARS (<18%), PV S/D (<1.0), and BMI (>30 kg/m²).' : 'Indeterminate LAP per Figure 8 (only 1 of 3 secondary criteria positive, or parameters unavailable/unreliable).'; }
    } else { lapStatus = 'Incomplete — Enter Remaining Criteria'; severity = 'indeterminate'; branchLabel = `${pos} positive of ${measured} measured`; recommendation = `Complete remaining primary criteria (${measured}/4 entered) to finalize Figure 8 classification.`; }
  }
  if (supportive.length) notes.push(`Table 7 supportive AF markers: ${supportive.join('; ')}.`);

  const style = input.reportStyle || 'full';
  let reportText = '';
  if (measured > 0) {
    reportText = style === 'concise'
      ? `Atrial fibrillation: estimated mean LAP is ${lapStatus.toLowerCase()} (ASE 2025 Figure 8).`
      : [
          `LV Filling Pressure in Atrial Fibrillation (ASE 2025 Figure 8): ${lapStatus}.`,
          `Primary Criteria (${pos}/${measured} abnormal): ${primary.filter((p) => p.status !== 'missing').map((p) => `${p.name}: ${p.detail}`).join('; ')}.`,
          needSecondary && secM > 0 ? `Secondary Criteria (${secPos}/${secM} abnormal): ${secondary.filter((s) => s.status !== 'missing').map((s) => `${s.name}: ${s.detail}`).join('; ')}.` : null,
          supportive.length ? `Supportive Table 7 Findings: ${supportive.join('; ')}.` : null,
          style === 'teaching' ? `Branch: ${branchLabel}. ${recommendation}` : null,
        ].filter(Boolean).join('\n');
  }
  return { grade: lapStatus, lapStatus, severity, branchLabel, primaryCriteria: primary, secondaryChecks: secondary, needSecondary, mistypes, trace, notes, cautions, recommendation, reportText, sepEE, calcSepEE, pasp, calcPasp };
}

function gradeMAC(input = {}) {
  const d = computeDerived(input);
  const ea = d.eaRatio; const ivrt = posNum(input.ivrt) ? input.ivrt : null;
  const mistypes = detectUnitMistypes(input);
  const cautions = [...collectInvalidFields([['Mitral E', input.eVel, false], ['Mitral A', input.aVel, false], ['Direct E/A', input.eaRatioOverride, false], ['IVRT', input.ivrt, false]]), ...detectCrossCheckDiscrepancies(input, d)];
  let lapStatus = 'Enter Mitral E/A Ratio'; let severity = 'neutral'; let branchLabel = 'Figure 4 — Mod/Severe MAC';
  let recommendation = 'Enter Mitral E and A velocities (or E/A ratio) to estimate LAP in moderate or severe MAC.';
  const trace = []; const notes = ["Standard Figure 3 algorithm does NOT apply in moderate/severe MAC because calcification alters E velocity and restricts lateral e' excursion."];

  if (posNum(ea)) {
    if (ea < 0.8) { lapStatus = 'Normal LA Pressure'; severity = 'normal'; branchLabel = 'Mitral E/A < 0.8'; trace.push('mac_lt08', 'mac_norm'); recommendation = `Normal LA pressure in moderate/severe MAC (E/A = ${ea} < 0.8).`; }
    else if (ea > 1.8) { lapStatus = 'Elevated LA Pressure'; severity = 'grade2'; branchLabel = 'Mitral E/A > 1.8'; trace.push('mac_gt18', 'mac_elev'); recommendation = `Elevated LA pressure in moderate/severe MAC (E/A = ${ea} > 1.8).`; }
    else {
      branchLabel = 'Mitral E/A 0.8–1.8 → Check IVRT'; trace.push('mac_mid');
      if (!posNum(ivrt)) { lapStatus = 'Measure IVRT'; severity = 'indeterminate'; recommendation = `E/A (${ea}) is 0.8–1.8. Enter IVRT: ≥ 80 ms → Normal LAP; < 80 ms → Elevated LAP.`; }
      else if (ivrt >= 80) { lapStatus = 'Normal LA Pressure'; severity = 'normal'; trace.push('mac_ivrt_hi', 'mac_norm'); recommendation = `Normal LA pressure (E/A = ${ea} and IVRT = ${ivrt} ms ≥ 80 ms).`; }
      else { lapStatus = 'Elevated LA Pressure'; severity = 'grade2'; trace.push('mac_ivrt_lo', 'mac_elev'); recommendation = `Elevated LA pressure (E/A = ${ea} and IVRT = ${ivrt} ms < 80 ms).`; }
    }
  }
  const style = input.reportStyle || 'full';
  const reportText = posNum(ea)
    ? (style === 'concise'
        ? `Moderate/severe MAC: ${lapStatus} (E/A ${ea}${posNum(ivrt) ? `, IVRT ${ivrt} ms` : ''}).`
        : `LAP Estimation in Moderate/Severe MAC (ASE 2025 Figure 4): ${lapStatus}.\nMitral E/A = ${ea}${posNum(ivrt) ? `; IVRT = ${ivrt} ms` : ''}.${style === 'teaching' ? `\nPath: ${branchLabel}.` : ''}`)
    : '';
  return { grade: lapStatus, lapStatus, severity, branchLabel, derived: d, mistypes, trace, notes, cautions, recommendation, reportText };
}

function gradePH(input = {}) {
  const unit = input.velocityUnit || 'cm/s';
  const d = computeDerived(input);
  const ea = d.eaRatio; const eCm = d.eCm; const lars = posNum(input.lars) ? input.lars : null; const latEE = d.lateralEE; const lavi = posNum(input.lavi) ? input.lavi : null;
  const mistypes = detectUnitMistypes(input);
  const cautions = [...collectInvalidFields([['Mitral E', input.eVel, false], ['Mitral A', input.aVel, false], ['Direct E/A', input.eaRatioOverride, false], ["Lateral e'", input.lateralEPrime, false], ["Direct Lateral E/e'", input.lateralEEOverride, false], ['LARS', input.lars, false], ['LAVi', input.lavi, false]]), ...detectCrossCheckDiscrepancies(input, d)];
  const eRed = input.eReducedOverride === true || input.eReducedOverride === 'yes'
    ? true
    : (input.eReducedOverride === false || input.eReducedOverride === 'no')
      ? false
      : (posNum(d.lateralEPrime) ? d.lateralEPrime <= 7 : (posNum(d.septalEPrime) ? d.septalEPrime <= 6 : null));
  const e50Label = `${fmtVelCut(50, unit)} ${unit}`;

  let lapStatus = 'Enter Mitral E & E/A'; let pheno = ''; let severity = 'neutral'; let branchLabel = 'Figure 6 — Pulmonary HTN';
  let recommendation = "Enter Mitral E velocity, E/A ratio, LARS, and Lateral E/e' (avoid septal/avg E/e' due to RV-induced septal flattening).";
  const trace = []; const notes = ["Use Lateral E/e' (NOT septal or average) in PH because RV overload causes interventricular septal flattening."];
  if (posNum(lavi) && lavi > 34) notes.push(`LAVi ${lavi} mL/m² (>34 mL/m²) favors postcapillary (Group II) PH.`);

  if (posNum(ea)) {
    if (ea <= 0.8 && posNum(eCm) && eCm <= 50) { lapStatus = 'Normal LAP'; pheno = 'Favors Precapillary PH (Groups I, III–V)'; severity = 'normal'; branchLabel = `E/A ≤ 0.8 & E ≤ ${e50Label}`; trace.push('ph_left', 'ph_norm'); recommendation = 'Normal LAP favoring precapillary (non-cardiac) PH.'; }
    else if (ea >= 2 && eRed === true) { lapStatus = 'Elevated LAP'; pheno = 'Favors Postcapillary PH (Group II)'; severity = 'grade2'; branchLabel = "E/A ≥ 2 & Reduced e'"; trace.push('ph_right', 'ph_elev'); recommendation = 'Elevated LAP favoring postcapillary (Group II) PH.'; }
    else if (ea >= 2 && eRed === null) { lapStatus = "Specify e' Status"; severity = 'indeterminate'; branchLabel = "E/A ≥ 2 — Confirm Reduced e'"; trace.push('ph_right'); recommendation = "Mitral E/A ≥ 2. Enter lateral e' velocity or select e' status to confirm reduced e' for Elevated LAP."; }
    else if (ea <= 0.8 && !posNum(eCm)) { lapStatus = 'Enter Mitral E Velocity'; severity = 'indeterminate'; branchLabel = `E/A ≤ 0.8 — Check E ≤ ${e50Label}`; recommendation = `Enter Mitral E velocity to distinguish E ≤ ${e50Label} (Normal LAP) from E > ${e50Label}.`; }
    else {
      branchLabel = ea >= 2 ? "E/A ≥ 2 with Preserved e' → LARS" : (ea <= 0.8 ? `E/A ≤ 0.8 & E > ${e50Label} → LARS` : 'E/A > 0.8 to < 2 → LARS');
      trace.push('ph_mid');
      if (posNum(lars)) {
        trace.push('ph_lars');
        if (lars > 18) { lapStatus = 'Normal LAP'; pheno = 'Favors Precapillary PH'; severity = 'normal'; trace.push('ph_lars_hi', 'ph_norm'); recommendation = `Normal LAP (LARS ${lars}% > 18%).`; }
        else { lapStatus = 'Elevated LAP'; pheno = 'Favors Postcapillary PH (Group II)'; severity = 'grade2'; trace.push('ph_lars_lo', 'ph_elev'); recommendation = `Elevated LAP (LARS ${lars}% ≤ 18%${lars <= 16 ? '; also ≤16% high-specificity text cutoff' : ''}), favoring Group II PH.`; }
      } else if (posNum(latEE)) {
        trace.push('ph_ee');
        if (latEE < 8) { lapStatus = 'Normal LAP'; pheno = 'Favors Precapillary PH'; severity = 'normal'; trace.push('ph_ee_lo', 'ph_norm'); recommendation = `Normal LAP (LARS unavailable; Lateral E/e' ${latEE} < 8).`; }
        else if (latEE > 13) { lapStatus = 'Elevated LAP'; pheno = 'Favors Postcapillary PH (Group II)'; severity = 'grade2'; trace.push('ph_ee_hi', 'ph_elev'); recommendation = `Elevated LAP (LARS unavailable; Lateral E/e' ${latEE} > 13), favoring Group II PH.`; }
        else { lapStatus = 'Indeterminate LAP'; pheno = 'Indeterminate PH Phenotype'; severity = 'indeterminate'; trace.push('ph_ee_mid', 'ph_indet'); recommendation = `LAP indeterminate (Lateral E/e' = ${latEE} in 8–13 zone). Obtain LARS, assess LAVi (>34 favors Group II), or consider RHC.`; }
      } else { lapStatus = "Enter LARS or Lateral E/e'"; severity = 'indeterminate'; recommendation = "Enter LARS (>18% Normal; ≤18% Elevated). If unavailable, enter Lateral E/e' (<8 Normal; >13 Elevated; 8–13 Indeterminate)."; }
    }
  }
  const phMeas = [posNum(eCm) ? `E = ${fmtVelVal(eCm, unit, 1)} ${unit}` : null, posNum(ea) ? `E/A = ${ea}` : null, posNum(lars) ? `LARS = ${lars}%` : null, posNum(latEE) ? `Lateral E/e' = ${latEE}` : null, posNum(lavi) ? `LAVi = ${lavi} mL/m²` : null].filter(Boolean);
  const style = input.reportStyle || 'full';
  const reportText = phMeas.length > 0
    ? (style === 'concise'
        ? `Pulmonary hypertension: ${lapStatus}${pheno ? ` (${pheno})` : ''}.`
        : `LAP Estimation in Pulmonary Hypertension (ASE 2025 Figure 6): ${lapStatus}${pheno ? ` — ${pheno}` : ''}.\nMeasurements: ${phMeas.join('; ')}.${style === 'teaching' ? `\nPath: ${branchLabel}.` : ''}`)
    : '';
  return { grade: pheno ? `${lapStatus} — ${pheno}` : lapStatus, lapStatus, severity, branchLabel, derived: d, mistypes, trace, notes, cautions, recommendation, reportText };
}

function gradeHTX(input = {}) {
  const d = computeDerived(input);
  const avgEE = d.avgEE; const sr = posNum(input.eSrIvr) ? input.eSrIvr : null; const tr = posNum(input.trVel) ? input.trVel : null;
  const mistypes = detectUnitMistypes(input);
  const cautions = [...collectInvalidFields([['Mitral E', input.eVel, false], ["Septal e'", input.septalEPrime, false], ["Lateral e'", input.lateralEPrime, false], ["Direct Avg E/e'", input.avgEEOverride, false], ['E/SR_IVR', input.eSrIvr, false], ['Peak TR velocity', input.trVel, false]]), ...detectCrossCheckDiscrepancies(input, d)];
  let lapStatus = "Enter Average E/e'"; let severity = 'neutral'; let branchLabel = 'Figure 5 — Heart Transplant';
  let recommendation = "Enter Average E/e' (or E + septal/lateral e') to start Figure 5 Heart Transplant algorithm.";
  const trace = []; const notes = ['E/A ≥ 2 is common in normal donor hearts with preserved EF and does not imply elevated LAP.', 'No single diastolic parameter reliably predicts acute graft rejection.'];

  if (posNum(avgEE)) {
    if (avgEE < 7) { lapStatus = 'Normal LAP (< 15 mm Hg)'; severity = 'normal'; branchLabel = "Avg E/e' < 7"; trace.push('htx_lt7', 'htx_norm'); recommendation = `Normal LV filling pressure (< 15 mm Hg) based on Average E/e' = ${avgEE} (< 7).`; }
    else if (avgEE > 14) { lapStatus = 'Elevated LAP (≥ 15 mm Hg)'; severity = 'grade2'; branchLabel = "Avg E/e' > 14"; trace.push('htx_gt14', 'htx_elev'); recommendation = `Elevated LV filling pressure (≥ 15 mm Hg) based on Average E/e' = ${avgEE} (> 14).`; }
    else {
      branchLabel = "Avg E/e' 7–14 → E/SR_IVR or TR"; trace.push('htx_mid');
      if (posNum(sr)) {
        trace.push('htx_sr');
        if (posNum(tr)) notes.push(`Both E/SR_IVR (${sr} cm) and TR (${tr} m/s) entered; per Figure 5, E/SR_IVR takes precedence when feasible.`);
        if (sr <= 200) { lapStatus = 'Normal LAP (< 15 mm Hg)'; severity = 'normal'; trace.push('htx_sr_lo', 'htx_norm'); recommendation = `Normal LAP (< 15 mm Hg) based on E/SR_IVR = ${sr} cm (≤ 200 cm).`; }
        else { lapStatus = 'Elevated LAP (≥ 15 mm Hg)'; severity = 'grade2'; trace.push('htx_sr_hi', 'htx_elev'); recommendation = `Elevated LAP (≥ 15 mm Hg) based on E/SR_IVR = ${sr} cm (> 200 cm).`; }
      } else if (posNum(tr)) {
        trace.push('htx_tr');
        if (tr <= 2.8) { lapStatus = 'Normal LAP (< 15 mm Hg)'; severity = 'normal'; trace.push('htx_tr_lo', 'htx_norm'); recommendation = `Normal LAP (< 15 mm Hg) based on Peak TR = ${tr} m/s (≤ 2.8 m/s).`; }
        else { lapStatus = 'Elevated LAP (≥ 15 mm Hg)'; severity = 'grade2'; trace.push('htx_tr_hi', 'htx_elev'); recommendation = `Elevated LAP (≥ 15 mm Hg) based on Peak TR = ${tr} m/s (> 2.8 m/s).`; }
      } else { lapStatus = 'Indeterminate LAP'; severity = 'indeterminate'; trace.push('htx_indet'); recommendation = "Avg E/e' is 7–14. Measure E/SR_IVR from all 3 apical views (≤200 vs >200 cm) or Peak TR velocity (≤2.8 vs >2.8 m/s)."; }
    }
  }
  const htxMeas = [posNum(avgEE) ? `Avg E/e' = ${avgEE}` : null, posNum(sr) ? `E/SR_IVR = ${sr} cm` : null, posNum(tr) ? `Peak TR = ${tr} m/s` : null].filter(Boolean);
  const style = input.reportStyle || 'full';
  const reportText = htxMeas.length > 0
    ? (style === 'concise' ? `Heart transplant (sinus rhythm): ${lapStatus}.` : `LAP Estimation in Heart Transplant Recipient (ASE 2025 Figure 5): ${lapStatus}.\nMeasurements: ${htxMeas.join('; ')}.${style === 'teaching' ? `\nPath: ${branchLabel}.` : ''}`)
    : '';
  return { grade: lapStatus, lapStatus, severity, branchLabel, derived: d, mistypes, trace, notes, cautions, recommendation, reportText };
}

function gradeConstriction(input = {}) {
  const unit = input.velocityUnit || 'cm/s';
  const eaGt08 = parseYN(input.eaGt08); const ivc = parseYN(input.dilatedIVC); const shift = parseYN(input.septalShift);
  const medE = normalizeVel(input.medialEPrime, unit);
  const latE = normalizeVel(input.lateralEPrime, unit);
  const hv = nonNegNum(input.hvRevRatio) ? input.hvRevRatio : null;
  const svc = parseYN(input.svcAugmentation ?? input.svcAug);
  const mistypes = detectUnitMistypes(input);
  const cautions = collectInvalidFields([["Medial e'", input.medialEPrime, false], ["Lateral e'", input.lateralEPrime, false], ['HV Rev/Fwd Ratio', input.hvRevRatio, true]]);
  const annRev = posNum(medE) && posNum(latE) ? medE > latE : parseYN(input.annulusReversus);
  const cut8 = fmtVelCut(8, unit); const cut6 = fmtVelCut(6, unit); const cut5 = fmtVelCut(5, unit);
  const medDisp = posNum(medE) ? `${fmtVelVal(medE, unit, 1)} ${unit}` : null;
  const latDisp = posNum(latE) ? `${fmtVelVal(latE, unit, 1)} ${unit}` : null;

  let grade = 'Enter Prerequisite Findings'; let severity = 'neutral'; let branchLabel = 'Figure 7 — Mayo/Klein Algorithm';
  let recommendation = "Confirm E/A > 0.8 and dilated IVC, then evaluate Step 1 (Septal shift), Step 2 (Medial e'), Step 3 (Annulus reversus), and Step 4 (Hepatic vein expiratory reversal).";
  const stats = []; const notes = []; const trace = [];

  if (eaGt08 === false || ivc === false) {
    grade = 'Constriction / Restriction Unlikely'; severity = 'normal'; branchLabel = 'Prerequisite Not Met'; trace.push('cp_unlikely');
    recommendation = 'Without both mitral E/A > 0.8 and a dilated IVC, significant pericardial constriction or advanced restrictive cardiomyopathy is unlikely.';
  } else if (eaGt08 === true && ivc === true) {
    trace.push('cp_prereq');
    if (shift === false) {
      trace.push('cp_s1_no');
      if (posNum(medE) && medE < 6) {
        grade = 'Restrictive Cardiomyopathy Favored'; severity = 'grade3'; branchLabel = `Step 1 Negative & Medial e' < ${cut6} ${unit}`; trace.push('cp_rcm');
        recommendation = `No respirophasic septal shift with reduced medial e' (${medDisp} < ${cut6} ${unit}) favors Restrictive Cardiomyopathy per Figure 7. Pursue CMR, CT, or catheterization only if constriction remains clinically suspected.`;
      } else {
        grade = 'Further Imaging / Cath If Still Suspected'; severity = 'indeterminate'; branchLabel = 'Step 1 Negative'; trace.push('cp_cath');
        recommendation = 'No respirophasic ventricular septal shift (Step 1 Sensitivity 94%, NPV 77%). If clinical suspicion persists, pursue CMR, CT, or simultaneous biventricular catheterization.';
      }
    } else if (shift === true) {
      trace.push('cp_s1_yes');
      stats.push('Step 1 (Septal shift): Sens 94% · Spec 73% · PPV 93% · NPV 77%');
      if (!posNum(medE)) { grade = "Step 1 (+) — Enter Medial (Septal) e'"; severity = 'indeterminate'; branchLabel = 'Step 1 Positive'; recommendation = `Enter Medial (Septal) e': >${cut8} ${unit} favors Constrictive Pericarditis; ${cut6}–${cut8} ${unit} Mixed; <${cut6} ${unit} Restrictive Cardiomyopathy.`; }
      else if (medE > 8) {
        trace.push('cp_s2_hi', 'cp_cp');
        stats.push(`Step 2 (Medial e' > ${cut8}): Sens 81% · Spec 91% · PPV 97%`);
        stats.push('Steps 1 + 2 combined: Sens 80% · Spec 96% · PPV 99%');
        branchLabel = `Step 1 (+) & Medial e' > ${cut8} ${unit}`;
        if (nonNegNum(hv) && hv >= 0.8) { grade = 'Definite Constrictive Pericarditis'; severity = 'grade3'; trace.push('cp_s4_yes', 'cp_definite'); stats.push('Steps 1 + 2 + 4: Sens 67% · Spec 99% · PPV 100%'); recommendation = `Definite constrictive pericarditis (Steps 1, 2 & 4 positive: PPV 100%, Spec 99%). HV expiratory diastolic reversal/forward ratio = ${hv} (≥ 0.8).`; }
        else if (nonNegNum(hv) && hv < 0.8 && svc === true) { grade = 'Exaggerated Intrathoracic Pressure (Lung Disease / Obesity)'; severity = 'grade1'; trace.push('cp_lung'); recommendation = 'Inspiratory SVC systolic forward flow augmentation without hepatic vein expiratory reversal ≥ 0.8 points to COPD/lung disease or obesity.'; }
        else if (annRev === true) { grade = 'Most Likely Constrictive Pericarditis'; severity = 'grade2'; trace.push('cp_s3_yes'); stats.push('Step 3 (Annulus reversus): Sens 71% · Spec 79% · PPV 93%'); recommendation = nonNegNum(hv) ? `Constrictive pericarditis highly likely (Steps 1–3 positive), though HV expiratory reversal ratio is < 0.8 (${hv}). Assess SVC inspiratory flow augmentation.` : 'Constrictive pericarditis highly likely (Steps 1, 2 & 3 positive). Check Step 4 hepatic vein expiratory reversal ratio (≥0.8 confirms Definite Constriction).'; }
        else { grade = 'Constrictive Pericarditis Likely'; severity = 'grade2'; recommendation = nonNegNum(hv) ? `Steps 1 & 2 positive (PPV 99%, Spec 96%), with HV expiratory reversal ratio < 0.8 (${hv}). Check Annulus Reversus and SVC inspiratory flow augmentation.` : 'Steps 1 & 2 positive (PPV 99%, Spec 96%). Assess Annulus Reversus (Step 3) and Hepatic Vein expiratory reversal ≥ 0.8 (Step 4).'; }
      } else if (medE >= 6) {
        trace.push('cp_s2_mid'); branchLabel = `Step 1 (+) & Medial e' ${cut6}–${cut8} ${unit} (Mixed Zone)`;
        if (nonNegNum(hv) && hv >= 0.8) { grade = 'Definite Constriction (Mixed Physiology Possible)'; severity = 'grade3'; trace.push('cp_s4_yes', 'cp_definite'); recommendation = `Medial e' ${medDisp} (${cut6}–${cut8} mixed zone) with HV expiratory reversal ${hv} ≥ 0.8 confirms constrictive physiology.`; }
        else if (nonNegNum(hv) && hv < 0.8 && svc === true) { grade = 'Exaggerated Intrathoracic Pressure (Lung Disease / Obesity)'; severity = 'grade1'; trace.push('cp_lung'); recommendation = 'Inspiratory SVC systolic forward flow augmentation without hepatic vein expiratory reversal ≥ 0.8 points to COPD/lung disease or obesity.'; }
        else if (annRev === true) { grade = 'Most Likely Constriction (or Mixed Physiology)'; severity = 'grade2'; trace.push('cp_s3_yes'); recommendation = `Medial e' ${medDisp} with Annulus Reversus favors constriction (consider mixed physiology such as radiation heart disease).`; }
        else { grade = 'Mixed Constriction and Restriction'; severity = 'indeterminate'; recommendation = `Medial e' ${cut6}–${cut8} ${unit} suggests mixed constriction and myocardial restriction. Check Annulus Reversus, HV Doppler, strain reversus, and CMR/cath.`; }
      } else {
        trace.push('cp_s2_lo', 'cp_rcm'); branchLabel = `Medial e' < ${cut6} ${unit}`; grade = 'Restrictive Cardiomyopathy'; severity = 'grade3';
        recommendation = `Medial e' ${medDisp} (< ${cut6} ${unit}) favors Restrictive Cardiomyopathy over pure constriction. Screen for cardiac amyloidosis red flags in the HFpEF & Amyloid tab.`;
        if (medE <= 5 && posNum(latE) && latE <= 5) notes.push(`Both medial & lateral e' ≤ ${cut5} ${unit}: check cardiac amyloidosis "5-5-5" sign and apical sparing.`);
      }
    }
  }
  const fList = [eaGt08 !== null ? `E/A > 0.8: ${eaGt08 ? 'yes' : 'no'}` : null, ivc !== null ? `Dilated IVC: ${ivc ? 'yes' : 'no'}` : null, shift !== null ? `Septal shift: ${shift ? 'yes' : 'no'}` : null, medDisp ? `Medial e' = ${medDisp}` : null, latDisp ? `Lateral e' = ${latDisp}` : null, annRev !== null ? `Annulus reversus: ${annRev ? 'yes' : 'no'}` : null, nonNegNum(hv) ? `HV rev/fwd = ${hv}` : null].filter(Boolean);
  const style = input.reportStyle || 'full';
  const reportText = fList.length > 0 ? (style === 'concise' ? `Constriction vs. restriction: ${grade}.` : `Constriction vs. Restriction Evaluation (ASE 2025 Figure 7): ${grade}.\nFindings: ${fList.join('; ')}.`) : '';
  return { grade, lapStatus: grade, severity, branchLabel, stats, mistypes, trace, notes, cautions, recommendation, reportText, annRev };
}

function gradeExercise(input = {}) {
  const avgEE = posNum(input.exAvgEE) ? input.exAvgEE : null; const sepEE = posNum(input.exSeptalEE) ? input.exSeptalEE : null;
  const tr = posNum(input.exTRVel) ? input.exTRVel : null; const pasp = posNum(input.exPASP) ? input.exPASP : null;
  const cautions = collectInvalidFields([["Exercise Avg E/e'", input.exAvgEE, false], ["Exercise Septal E/e'", input.exSeptalEE, false], ['Exercise TR Velocity', input.exTRVel, false], ['Exercise PASP', input.exPASP, false]]);
  const hasEE = posNum(avgEE) || posNum(sepEE); const hasTR = posNum(tr) || posNum(pasp);
  const eeHi = (posNum(avgEE) && avgEE >= 14) || (posNum(sepEE) && sepEE >= 15);
  const eeNorm = hasEE && (!posNum(avgEE) || avgEE < 10) && (!posNum(sepEE) || sepEE < 10);
  const trHi = (posNum(tr) && tr >= 3.2) || (posNum(pasp) && pasp > 50);
  const trMid = posNum(tr) && tr > 2.8 && tr < 3.2;
  const trNorm = (posNum(tr) && tr < 2.8) || (!posNum(tr) && posNum(pasp) && pasp < 35);

  let grade = 'Enter Exercise Doppler Values'; let severity = 'neutral'; let branchLabel = 'Section 13 — Diastolic Exercise Echo';
  let recommendation = "Enter Exercise Average E/e' (or Septal E/e') and Exercise Peak TR velocity (or PASP).";
  const notes = ['Use supine bicycle or treadmill exercise (dobutamine is strongly discouraged).', 'Indicated for symptomatic patients with Grade 1 or indeterminate diastolic function at rest.'];

  if (hasEE || hasTR) {
    if (!hasTR) { grade = 'Enter Exercise Peak TR Velocity (or PASP)'; severity = 'indeterminate'; branchLabel = 'Awaiting Companion TR / PASP'; recommendation = "Exercise E/e' entered without peak TR velocity or PASP. Both are required to classify diastolic exercise stress echo."; }
    else if (!hasEE) { grade = "Enter Exercise E/e' Ratio"; severity = 'indeterminate'; branchLabel = "Awaiting Companion E/e'"; recommendation = "Exercise TR/PASP entered without E/e'. An isolated TR elevation does not support HFpEF without elevated E/e'."; }
    else if (eeHi && trHi) { grade = 'Definitely Abnormal — Elevated Exercise LVFP'; severity = 'grade3'; branchLabel = "E/e' ≥14 (or Sep ≥15) AND TR ≥3.2 m/s"; recommendation = 'Positive diastolic exercise stress echo confirming exertional elevation of LV filling pressure (supports HFpEF diagnosis; TR ≥ 3.2 m/s / PASP > 50 mm Hg portends worse prognosis).'; }
    else if (eeHi && trMid) { grade = 'Likely HFpEF — Probable Exercise ↑LVFP'; severity = 'grade2'; branchLabel = "E/e' ≥14 AND TR >2.8 to <3.2 m/s"; recommendation = 'HFpEF diagnosis considered likely per Section 13C. Correlate with symptoms, lung B-lines, natriuretic peptides, or exercise RHC if needed.'; }
    else if (eeNorm && trNorm) { grade = 'Normal Exercise LV Filling Pressure'; severity = 'normal'; branchLabel = posNum(tr) ? "E/e' <10 AND TR <2.8 m/s" : "E/e' <10 AND Exercise PASP <35 mm Hg"; recommendation = 'Normal diastolic stress echo.' + (!posNum(tr) ? ' Confirm peak TR velocity < 2.8 m/s if an adequate TR Doppler jet is available.' : '') + ' If clinical suspicion for HFpEF remains high despite negative stress echo, invasive exercise RHC may still be warranted.'; }
    else if (!eeHi && trHi) { grade = 'Does Not Support HFpEF (Isolated ↑TR)'; severity = 'indeterminate'; branchLabel = "E/e' <14 with TR ≥3.2 m/s"; recommendation = "HFpEF is NOT supported by E/e' < 14 even when peak TR ≥ 3.2 m/s. Consider pulmonary vascular disease or exercise RHC."; }
    else { grade = 'Indeterminate Exercise Result'; severity = 'indeterminate'; branchLabel = 'Borderline / Discordant Exercise Metrics'; recommendation = 'Values fall in the indeterminate zone. Consider lung B-lines, clinical pretest probability, or invasive exercise catheterization.'; }
  }
  const exVals = [posNum(avgEE) ? `Avg E/e' = ${avgEE}` : null, posNum(sepEE) ? `Sep E/e' = ${sepEE}` : null, posNum(tr) ? `Peak TR = ${tr} m/s` : null, posNum(pasp) ? `PASP = ${pasp} mm Hg` : null].filter(Boolean);
  const style = input.reportStyle || 'full';
  const reportText = exVals.length > 0 ? (style === 'concise' ? `Diastolic exercise stress echo: ${grade}.` : `Diastolic Exercise Stress Echocardiography (ASE 2025 Section 13): ${grade}.\nExercise Values: ${exVals.join('; ')}.`) : '';
  return { grade, lapStatus: grade, severity, branchLabel, notes, cautions, recommendation, reportText };
}

function gradeHFpEF(input = {}) {
  const symptoms = Boolean(input.hfSymptoms);
  const lvef = posNum(input.lvef) ? input.lvef : null;
  const activeMimics = Object.entries(input.mimics || {}).filter(([, v]) => v).map(([k]) => k);
  const npElevated = input.npStatus === 'elevated';
  const restLap = input.restLapStatus || 'unknown';
  const stressOrRhc = input.stressOrRhc || 'not_done';

  let h2fpef = 0; const h2Parts = [];
  if (posNum(input.bmi) && input.bmi > 30) { h2fpef += 2; h2Parts.push('BMI > 30 (+2)'); }
  if (input.htnMeds2Plus) { h2fpef += 1; h2Parts.push('≥ 2 HTN meds (+1)'); }
  if (input.afHistory) { h2fpef += 3; h2Parts.push('Atrial Fibrillation (+3)'); }
  if (posNum(input.pasp) && input.pasp > 35) { h2fpef += 1; h2Parts.push('PASP > 35 (+1)'); }
  if (posNum(input.age) && input.age > 60) { h2fpef += 1; h2Parts.push('Age > 60 y (+1)'); }
  if (posNum(input.septalEE) && input.septalEE > 9) { h2fpef += 1; h2Parts.push("Septal E/e' > 9 (+1)"); }
  const h2Prob = h2fpef >= 6 ? 'High (6–9; >80%)' : h2fpef >= 2 ? 'Intermediate (2–5; 40–80%)' : 'Low (0–1)';

  const notes = [];
  if (posNum(input.bmi) && input.bmi > 30 && input.npStatus === 'normal') notes.push('Obesity caveat (Section 16C): Up to 30% of HFpEF patients—especially obese patients—have normal natriuretic peptides despite elevated filling pressures.');
  notes.push('Invasive gold standard (Section 16F): End-expiratory PCWP > 15 mm Hg at rest or ≥ 25 mm Hg with exercise confirms HFpEF.');

  let grade = 'Complete HFpEF Inputs'; let severity = 'neutral'; let branchLabel = 'Figure 9 — HFpEF Diagnosis';
  let recommendation = 'Confirm HF symptoms/signs, LVEF ≥ 50%, exclude Table 9 mimics, and integrate resting LAP (Figure 3) plus exercise echo / RHC if resting LAP is normal.';
  const trace = [];

  if (posNum(lvef) && lvef < 50) { grade = `Not HFpEF (LVEF ${lvef}% < 50%)`; severity = 'indeterminate'; branchLabel = 'Reduced / Mildly Reduced EF'; recommendation = `LVEF ${lvef}% is below 50%. Evaluate as HFrEF or HFmrEF rather than HFpEF.`; }
  else if (activeMimics.length > 0) { grade = 'Alternative Cardiac / Non-Cardiac Cause Present'; severity = 'grade2'; branchLabel = 'Table 9 Mimic Flagged'; trace.push('hf_mimic'); recommendation = `Exclude or treat alternative diagnosis (${activeMimics.join(', ')}) before diagnosing primary HFpEF. Note: TTR cardiac amyloidosis accounts for 5–14% of suspected HFpEF.`; }
  else if (!symptoms) { grade = 'No Clinical HF Symptoms Reported'; severity = 'normal'; branchLabel = 'Clinical Syndrome Required'; recommendation = 'HFpEF requires clinical signs/symptoms of HF (e.g., exertional dyspnea, fatigue, congestion) alongside LVEF ≥ 50% and diastolic/filling abnormalities.'; }
  else if (restLap === 'elevated') { grade = 'HFpEF Confirmed'; severity = 'grade3'; branchLabel = 'Symptomatic + EF ≥ 50% + Elevated Rest LAP'; trace.push('hf_rest_elev', 'hf_confirmed'); recommendation = 'HFpEF confirmed per ASE 2025 Figure 9 (symptoms + LVEF ≥ 50% + mimics excluded + elevated resting LAP from Figure 3).'; }
  else if (stressOrRhc === 'positive') {
    if (restLap === 'normal' || restLap === 'indeterminate') trace.push('hf_rest_norm');
    grade = 'HFpEF Confirmed (Exercise Echo / RHC)'; severity = 'grade3'; branchLabel = 'Positive Exertional / Invasive Test'; trace.push('hf_stress', 'hf_confirmed');
    recommendation = 'HFpEF confirmed by positive diastolic exercise echo or invasive hemodynamic testing (exercise PCWP ≥ 25 mm Hg or resting PCWP > 15 mm Hg).';
  } else if (restLap === 'normal' || restLap === 'indeterminate') {
    trace.push('hf_rest_norm');
    if (stressOrRhc === 'negative') { grade = 'Non-Cardiac Dyspnea Favored'; severity = 'normal'; branchLabel = 'Negative Exercise Echo / RHC'; trace.push('hf_stress', 'hf_noncardiac'); recommendation = 'Negative exercise stress echo / RHC with normal resting LAP favors non-cardiac dyspnea (consider invasive RHC if clinical suspicion remains high after negative stress echo).'; }
    else { grade = 'Refer for Diastolic Exercise Echo or RHC'; severity = 'grade1'; branchLabel = 'Dyspnea with Normal/Indeterminate Rest LAP'; trace.push('hf_stress'); recommendation = `Up to 50% of HFpEF patients have normal resting LAP. Proceed to Diastolic Exercise Stress Echo or RHC with exercise (H₂FPEF = ${h2fpef}/9: ${h2Prob}).`; }
  }

  const accMet = symptoms && (!posNum(lvef) || lvef >= 50) && (restLap === 'elevated' || stressOrRhc === 'positive' || input.ddPresent);
  const escMet = symptoms && (!posNum(lvef) || lvef >= 50) && npElevated && (restLap === 'elevated' || stressOrRhc === 'positive' || input.ddPresent || input.structuralAbn);

  const hasData = symptoms || posNum(lvef) || h2fpef > 0 || restLap !== 'unknown' || stressOrRhc !== 'not_done' || activeMimics.length > 0;
  const style = input.reportStyle || 'full';
  const reportText = hasData
    ? (style === 'concise'
        ? `HFpEF workup (Figure 9): ${grade}; H₂FPEF ${h2fpef}/9 (${h2Prob}).`
        : [
            `HFpEF Diagnostic Evaluation (ASE 2025 Figure 9): ${grade}.`,
            `H₂FPEF Score: ${h2fpef}/9 — ${h2Prob}${h2Parts.length ? ` (${h2Parts.join('; ')})` : ''}.`,
            `Table 8 Consensus Definitions: ACC/AHA/HFSA ${accMet ? 'Met' : 'Not yet met'} · ESC ${escMet ? 'Met' : 'Not yet met'}.`,
            activeMimics.length ? `Table 9 Alternative Diagnoses Flagged: ${activeMimics.join(', ')}.` : null,
          ].filter(Boolean).join('\n'))
    : '';
  return { grade, lapStatus: `H₂FPEF ${h2fpef}/9 · ${h2Prob}`, severity, branchLabel, h2fpef, h2Prob, h2Parts, accMet, escMet, trace, notes, cautions: [], recommendation, reportText };
}

function gradeAmyloidosis(input = {}) {
  const unit = input.velocityUnit === 'm/s' ? 'm/s' : 'cm/s';
  const apical = isNum(input.apicalLS) ? Math.abs(input.apicalLS) : null;
  const mid = isNum(input.midLS) ? Math.abs(input.midLS) : null;
  const basal = isNum(input.basalLS) ? Math.abs(input.basalLS) : null;
  const sepAp = isNum(input.sepApicalLS) ? Math.abs(input.sepApicalLS) : null;
  const sepBa = isNum(input.sepBasalLS) ? Math.abs(input.sepBasalLS) : null;
  const lvef = posNum(input.lvef) ? input.lvef : null;
  const gls = isNum(input.lvGLS) ? Math.abs(input.lvGLS) : null;
  const sP = normalizeVel(input.sPrime, unit);
  const eP = normalizeVel(input.ePrime, unit);
  const aP = normalizeVel(input.aPrime, unit);
  const cautions = collectInvalidFields([['LVEF', input.lvef, false], ["Annular s'", input.sPrime, false], ["Annular e'", input.ePrime, false], ["Annular a'", input.aPrime, false]]);
  const mistypes = detectUnitMistypes({ ...input, velocityUnit: unit });

  const indicators = [];
  if (posNum(apical) && posNum(mid) && posNum(basal)) {
    const r = round(apical / (mid + basal), 2);
    indicators.push({ name: 'Relative Apical Sparing [Apical ÷ (Mid+Basal) > 1.0]', val: `${r}`, abn: r > 1.0 });
  }
  if (posNum(sepAp) && posNum(sepBa)) {
    const r = round(sepAp / sepBa, 2);
    indicators.push({ name: '4Ch Septal Apical-to-Basal Ratio (> 2.1)', val: `${r}`, abn: r > 2.1 });
  }
  if (posNum(lvef) && posNum(gls)) {
    const r = round(lvef / gls, 2);
    indicators.push({ name: 'LVEF ÷ |LV GLS| Ratio (> 4.1)', val: `${r}`, abn: r > 4.1 });
  }
  if (posNum(sP) && posNum(eP) && posNum(aP)) {
    const abn = sP < 5 && eP < 5 && aP < 5;
    const sDisp = unit === 'm/s' ? round(sP / 100, 4) : round(sP, 2);
    const eDisp = unit === 'm/s' ? round(eP / 100, 4) : round(eP, 2);
    const aDisp = unit === 'm/s' ? round(aP / 100, 4) : round(aP, 2);
    const cutStr = unit === 'm/s' ? '0.05 m/s' : '5 cm/s';
    indicators.push({ name: `"5-5-5" Mitral Annular TDI Sign (s', e', a' all < ${cutStr})`, val: `${sDisp} / ${eDisp} / ${aDisp} ${unit}`, abn });
  }

  const pos = indicators.filter((i) => i.abn).length;
  let grade = 'Enter Strain or TDI Values'; let severity = 'neutral';
  let recommendation = "Enter segmental longitudinal strain, LVEF/GLS, or mitral annular s'/e'/a' to compute Section 15E cardiac amyloidosis indices.";
  if (indicators.length > 0) {
    if (pos >= 2) { grade = `High Suspicion for Cardiac Amyloidosis (${pos}/${indicators.length} Positive)`; severity = 'grade3'; recommendation = 'Multiple quantitative amyloidosis markers positive. Order AL screening (serum/urine immunofixation + free light chains) and Tc-99m PYP/DPD scintigraphy or CMR.'; }
    else if (pos === 1) { grade = `Amyloidosis Red Flag Present (${pos}/${indicators.length} Positive)`; severity = 'grade2'; recommendation = 'One quantitative amyloidosis marker positive. Correlate with LV/RV wall thickening, biatrial enlargement, low-flow low-gradient AS, and consider CMR/PYP.'; }
    else { grade = `0/${indicators.length} Quantitative Amyloidosis Ratios Positive`; severity = 'normal'; recommendation = 'Quantitative ratios are below Section 15E cutoffs; correlate clinically if red flags remain.'; }
  }
  const reportText = indicators.length > 0 ? `Cardiac Amyloidosis Red Flag Screen (ASE 2025 Section 15E): ${grade}.\n${indicators.map((i) => `${i.name}: ${i.val} (${i.abn ? 'Positive' : 'Negative'})`).join('; ')}.` : '';
  return { grade, lapStatus: grade, severity, branchLabel: 'Section 15E · Cardiac Amyloidosis', indicators, primaryCriteria: indicators.map((i) => ({ name: i.name, status: i.abn ? 'abnormal' : 'normal', detail: i.val })), notes: ['TTR cardiac amyloidosis prevalence in suspected HFpEF is 5–14% (Section 16E).'], cautions, mistypes, recommendation, reportText };
}

function gradeSpecial(sub, input = {}) {
  const inds = []; let lapEst = null; const notes = [];
  const ivrtTe = input.ivrtTeRatio ?? input.ivrtTe;
  const iasPos = input.iasPosition ?? input.iasPos;
  const cautions = collectInvalidFields([['IVRT', input.ivrt, false], ['Mitral A', input.aVelMs, false], ["IVRT/T(E-e')", ivrtTe, false], ["Avg E/e'", input.avgEE, false], ["Septal E/e'", input.sepEE, false], ['IAS Velocity', input.iasVel, false], ['RAP', input.rap, true], ['E/A', input.ea, false], ['PASP', input.pasp, false], ['LAVi', input.lavi, false], ['TR Velocity', input.trVel, false], ['Mitral DT', input.dt, false], ['PV SFF', input.pvSFF, true]]);
  if (sub === 'ms') {
    if (posNum(input.ivrt)) inds.push({ name: 'IVRT < 60 ms*', val: `${input.ivrt} ms`, abn: input.ivrt < 60 });
    if (posNum(input.aVelMs)) inds.push({ name: 'Mitral A peak > 1.5 m/s', val: `${input.aVelMs} m/s`, abn: input.aVelMs > 1.5 });
    if (posNum(ivrtTe)) inds.push({ name: "IVRT / T(E-e') < 4.2", val: `${ivrtTe}`, abn: ivrtTe < 4.2 });
    notes.push("E/e' is NOT useful in mitral stenosis. Indicators reflect mean LAP rather than LV diastolic pressure.");
  } else if (sub === 'mr') {
    if (posNum(input.ivrt)) inds.push({ name: 'IVRT < 60 ms*', val: `${input.ivrt} ms`, abn: input.ivrt < 60 });
    if (isNum(input.arMinusA)) inds.push({ name: 'PV Ar − Mitral A ≥ 30 ms', val: `${input.arMinusA} ms`, abn: input.arMinusA >= 30 });
    if (posNum(ivrtTe)) inds.push({ name: "IVRT / T(E-e') < 5.6 (< 3 predicts PCWP > 15)", val: `${ivrtTe}`, abn: ivrtTe < 5.6 });
    if (posNum(input.avgEE)) {
      if (input.depressedEF) inds.push({ name: "Avg E/e' > 14 (depressed EF only)", val: `${input.avgEE}`, abn: input.avgEE > 14 });
      else cautions.push(`Average E/e' (${input.avgEE}) is excluded in preserved-EF MR (unreliable per Section 15Ab); check "Depressed LVEF (<50%)" if EF is reduced.`);
    }
    notes.push("In primary MR with preserved EF, E/e' and LARS are unreliable. Ar − A and IVRT/T(E-e') remain useful irrespective of EF.");
  } else if (sub === 'teer') {
    if (posNum(input.iasVel) && nonNegNum(input.rap)) { lapEst = round(4 * input.iasVel * input.iasVel + input.rap, 1); inds.push({ name: 'Estimated LAP = 4V² + RAP', val: `${lapEst} mm Hg`, abn: lapEst >= 15 }); }
    if (posNum(input.iasVel)) inds.push({ name: 'IAS Left-to-Right Shunt V > 1.7 m/s', val: `${input.iasVel} m/s`, abn: input.iasVel > 1.7 });
    notes.push('Applies to residual interatrial septal shunts after M-TEER, AF ablation, LAAO, transseptal access, or congenital ASD.');
  } else if (sub === 'lvad') {
    if (posNum(input.ea)) inds.push({ name: 'Mitral E/A > 2.0', val: `${input.ea}`, abn: input.ea > 2 });
    if (nonNegNum(input.rap)) inds.push({ name: 'RAP > 10 mm Hg', val: `${input.rap} mm Hg`, abn: input.rap > 10 });
    if (posNum(input.pasp)) inds.push({ name: 'PASP > 40 mm Hg', val: `${input.pasp} mm Hg`, abn: input.pasp > 40 });
    if (posNum(input.avgEE)) inds.push({ name: "Avg E/e' > 14", val: `${input.avgEE}`, abn: input.avgEE > 14 });
    if (posNum(input.sepEE)) inds.push({ name: "Septal E/e' ≥ 15", val: `${input.sepEE}`, abn: input.sepEE >= 15 });
    if (posNum(input.lavi)) inds.push({ name: 'LAVi > 33 mL/m²', val: `${input.lavi} mL/m²`, abn: input.lavi > 33 });
    if (nonNegNum(input.rap) && iasPos) { const delta = iasPos === 'right' ? 5 : iasPos === 'left' ? -5 : 0; lapEst = round(input.rap + delta, 1); inds.push({ name: `IAS Position (${iasPos}) → Est. LAP`, val: `${lapEst} mm Hg`, abn: lapEst >= 15 }); }
    notes.push('Table 7†: LAP ≈ RAP if IAS neutral; +5 mm Hg if bulging right; −5 mm Hg if bulging left.');
  } else if (sub === 'hcm') {
    if (posNum(input.avgEE)) inds.push({ name: "Avg E/e' > 14", val: `${input.avgEE}`, abn: input.avgEE > 14 });
    if (isNum(input.arMinusA)) inds.push({ name: 'PV Ar − Mitral A ≥ 30 ms', val: `${input.arMinusA} ms`, abn: input.arMinusA >= 30 });
    if (posNum(input.trVel)) inds.push({ name: 'Peak TR > 2.8 m/s', val: `${input.trVel} m/s`, abn: input.trVel > 2.8 });
    if (posNum(input.lavi)) inds.push({ name: 'LAVi > 34 mL/m²', val: `${input.lavi} mL/m²`, abn: input.lavi > 34 });
    notes.push('Diastolic dysfunction is ubiquitous in HCM; use a comprehensive multiparametric approach.');
  } else if (sub === 'rcm') {
    if (posNum(input.avgEE)) inds.push({ name: "Avg E/e' > 14", val: `${input.avgEE}`, abn: input.avgEE > 14 });
    if (posNum(input.dt)) inds.push({ name: 'Mitral DT < 140 ms*', val: `${input.dt} ms`, abn: input.dt < 140 });
    if (posNum(input.ea)) inds.push({ name: 'Mitral E/A > 2.5*', val: `${input.ea}`, abn: input.ea > 2.5 });
    if (posNum(input.ivrt)) inds.push({ name: 'IVRT < 50 ms*', val: `${input.ivrt} ms`, abn: input.ivrt < 50 });
    notes.push('*Specific but not sensitive. Advanced RCM shows Grade 3 physiology with markedly reduced e\' (3–4 cm/s).');
  } else if (sub === 'tachy') {
    if (posNum(input.ivrt)) inds.push({ name: 'IVRT ≤ 70 ms (79% specific)', val: `${input.ivrt} ms`, abn: input.ivrt <= 70 });
    if (nonNegNum(input.pvSFF)) inds.push({ name: 'PV SFF ≤ 40% (88% specific)', val: `${input.pvSFF}%`, abn: input.pvSFF <= 40 });
    if (posNum(input.avgEE)) inds.push({ name: "Avg E/e' > 14 (high spec, low sens)", val: `${input.avgEE}`, abn: input.avgEE > 14 });
    notes.push('If E and A fuse during sinus tachycardia, utilize a compensatory pause after premature beats.');
  }
  const pos = inds.filter((i) => i.abn).length;
  let grade = 'Enter Table 7 Parameters'; let severity = 'neutral';
  if (inds.length > 0) {
    if (pos === 0) { grade = `0/${inds.length} Positive — Supports Normal LAP`; severity = 'normal'; }
    else if (pos === inds.length || pos >= 2) { grade = `${pos}/${inds.length} Positive — Supports Elevated LAP`; severity = 'grade2'; }
    else { grade = `${pos}/${inds.length} Positive — Equivocal / Correlate Clinically`; severity = 'indeterminate'; }
  }
  const reportText = inds.length > 0 ? `Special Population Assessment (ASE 2025 Table 7 — ${sub.toUpperCase()}): ${grade}.\n${inds.map((i) => `${i.name}: ${i.val} (${i.abn ? 'Abnormal' : 'Normal'})`).join('; ')}.` : '';
  return { grade, lapStatus: lapEst != null ? `Est. LAP ${lapEst} mm Hg` : grade, severity, indicators: inds, lapEst, notes, cautions, reportText };
}

// ============================================================================
// APPLICATION STATE & CLINICAL PRESETS
// ============================================================================
const DEFAULT_STATE = () => ({
  tab: 'sinus',
  specialSub: 'ms',
  hfSub: 'hfpef', // 'hfpef' | 'amyloid'
  reportStyle: 'full', // 'concise' | 'full' | 'teaching'
  step2Pref: null,
  guardsPref: null,
  sinus: {
    velocityUnit: 'cm/s', patientAge: '', ageCutoffMode: 'standard', lvefCategory: 'preserved', priorGrade: 'none',
    symptomatic: false, lateralOnlyMode: false,
    confounders: { athlete: false, anemiaHighOutput: false, significantMR: false, laStunning: false },
    conductionGuards: { prProlonged: false, sinusTachy: false, severeAR: false },
    eVel: '', aVel: '', eaRatioOverride: '',
    septalEPrime: '', lateralEPrime: '', avgEEOverride: '', lateralEEOverride: '',
    trVel: '', rap: '', paspOverride: '',
    pvSD: '', pvSFF: '', lars: '', lavi: '', ivrt: '',
    prEndDiastolicVel: '', padp: '', lWaveVel: '', arMinusA: '',
    valsalvaDrop50: '', diastolicMR: false,
    lvmi: '', sex: 'male', lvGLS: '',
  },
  af: { velocityUnit: 'cm/s', eVel: '', septalEPrime: '', septalEEOverride: '', trVel: '', rap: '', paspOverride: '', dt: '', lars: '', pvSD: '', bmi: '', ivrt: '', pvDDT: '', eVp: '', peakAccel: '' },
  mac: { velocityUnit: 'cm/s', eVel: '', aVel: '', eaRatioOverride: '', ivrt: '' },
  ph: { velocityUnit: 'cm/s', eVel: '', aVel: '', eaRatioOverride: '', lateralEPrime: '', lateralEEOverride: '', eReducedOverride: '', lars: '', lavi: '' },
  htx: { velocityUnit: 'cm/s', eVel: '', septalEPrime: '', lateralEPrime: '', avgEEOverride: '', eSrIvr: '', trVel: '' },
  constriction: { velocityUnit: 'cm/s', eaGt08: '', dilatedIVC: '', septalShift: '', medialEPrime: '', lateralEPrime: '', annulusReversus: '', hvRevRatio: '', svcAug: '' },
  exercise: { exAvgEE: '', exSeptalEE: '', exTRVel: '', exPASP: '' },
  hfpef: {
    hfSymptoms: false, lvef: '', restLapStatus: 'unknown', stressOrRhc: 'not_done', npStatus: 'unknown',
    ddPresent: false, structuralAbn: false,
    bmi: '', htnMeds2Plus: false, afHistory: false, pasp: '', age: '', septalEE: '',
    mimics: {},
  },
  amyloid: { velocityUnit: 'cm/s', apicalLS: '', midLS: '', basalLS: '', sepApicalLS: '', sepBasalLS: '', lvef: '', lvGLS: '', sPrime: '', ePrime: '', aPrime: '' },
  special: { ivrt: '', aVelMs: '', ivrtTe: '', arMinusA: '', avgEE: '', sepEE: '', depressedEF: false, iasVel: '', rap: '', ea: '', pasp: '', lavi: '', iasPos: 'neutral', trVel: '', dt: '', pvSFF: '' },
});

let state = DEFAULT_STATE();

const PRESETS = {
  normal_young: { tab: 'sinus', step2Pref: null, sinus: { velocityUnit: 'cm/s', patientAge: 32, ageCutoffMode: 'auto', eVel: 82, aVel: 54, septalEPrime: 10.5, lateralEPrime: 14.0, trVel: 2.2, rap: 3, lavi: 24, lars: 42, symptomatic: false } },
  grade1_symptomatic: { tab: 'sinus', step2Pref: null, sinus: { velocityUnit: 'cm/s', patientAge: 68, ageCutoffMode: 'auto', priorGrade: 'normal', eVel: 54, aVel: 78, septalEPrime: 5.2, lateralEPrime: 6.8, trVel: 2.3, rap: 5, symptomatic: true } },
  grade2_lars: { tab: 'sinus', step2Pref: null, sinus: { velocityUnit: 'cm/s', patientAge: 71, ageCutoffMode: 'standard', priorGrade: 'grade1', eVel: 96, aVel: 72, septalEPrime: 5.0, lateralEPrime: 6.6, trVel: 2.4, rap: 5, lars: 15, lavi: 38, pvSD: 0.9, symptomatic: true } },
  grade3_restrictive: { tab: 'sinus', step2Pref: null, sinus: { velocityUnit: 'cm/s', patientAge: 74, ageCutoffMode: 'standard', priorGrade: 'grade2', eVel: 118, aVel: 49, septalEPrime: 4.2, lateralEPrime: 5.4, trVel: 3.1, rap: 10, lavi: 48, lars: 12, symptomatic: true } },
  missing_tr_lvedp: { tab: 'sinus', step2Pref: null, sinus: { velocityUnit: 'cm/s', ageCutoffMode: 'standard', eVel: 56, aVel: 76, septalEPrime: 5.4, lateralEPrime: 6.8, trVel: '', rap: '', arMinusA: 42, lavi: 31, symptomatic: true } },
  af_borderline: { tab: 'af', af: { velocityUnit: 'cm/s', eVel: 106, septalEPrime: 8.5, trVel: 2.5, dt: 185, lars: 14, pvSD: 0.72, bmi: 28 } },
  mac_ivrt: { tab: 'mac', mac: { velocityUnit: 'cm/s', eVel: 96, aVel: 80, ivrt: 72 } },
  ph_group2: { tab: 'ph', ph: { velocityUnit: 'cm/s', eVel: 88, aVel: 72, lateralEPrime: 6.2, lars: 14, lavi: 42 } },
  constriction_def: { tab: 'constriction', constriction: { velocityUnit: 'cm/s', eaGt08: 'yes', dilatedIVC: 'yes', septalShift: 'yes', medialEPrime: 11.2, lateralEPrime: 8.1, hvRevRatio: 0.92 } },
  exercise_pos: { tab: 'exercise', exercise: { exAvgEE: 16.5, exTRVel: 3.4, exPASP: 54 } },
  hfpef_confirmed: { tab: 'hfpef', hfSub: 'hfpef', hfpef: { hfSymptoms: true, lvef: 60, restLapStatus: 'elevated', npStatus: 'elevated', ddPresent: true, structuralAbn: true, bmi: 33, htnMeds2Plus: true, afHistory: true, pasp: 40, age: 69, septalEE: 14, mimics: {} } },
  amyloid_redflag: { tab: 'hfpef', hfSub: 'amyloid', amyloid: { velocityUnit: 'cm/s', apicalLS: -20, midLS: -10, basalLS: -6, sepApicalLS: -19, sepBasalLS: -7, lvef: 56, lvGLS: -11, sPrime: 4.1, ePrime: 3.7, aPrime: 4.2 } },
};

function buildSinusInput(s, reportStyle) {
  return {
    velocityUnit: s.velocityUnit, patientAge: numVal(s.patientAge), ageCutoffMode: s.ageCutoffMode, lvefCategory: s.lvefCategory, priorGrade: s.priorGrade,
    symptomatic: s.symptomatic, lateralOnlyMode: s.lateralOnlyMode, confounders: s.confounders, conductionGuards: s.conductionGuards,
    ...(reportStyle ? { reportStyle } : {}),
    eVel: numVal(s.eVel), aVel: numVal(s.aVel), eaRatioOverride: numVal(s.eaRatioOverride),
    septalEPrime: numVal(s.septalEPrime), lateralEPrime: numVal(s.lateralEPrime), avgEEOverride: numVal(s.avgEEOverride), lateralEEOverride: numVal(s.lateralEEOverride),
    trVel: numVal(s.trVel), rap: numVal(s.rap), paspOverride: numVal(s.paspOverride),
    pvSD: numVal(s.pvSD), pvSFF: numVal(s.pvSFF), lars: numVal(s.lars), lavi: numVal(s.lavi), ivrt: numVal(s.ivrt),
    prEndDiastolicVel: numVal(s.prEndDiastolicVel), padp: numVal(s.padp), lWaveVel: numVal(s.lWaveVel), arMinusA: numVal(s.arMinusA),
    valsalvaDrop50: s.valsalvaDrop50 === 'yes' ? true : s.valsalvaDrop50 === 'no' ? false : null,
    diastolicMR: s.diastolicMR, lvmi: numVal(s.lvmi), sex: s.sex, lvGLS: numVal(s.lvGLS),
  };
}

function computeCurrentResult() {
  const style = state.reportStyle;
  if (state.tab === 'sinus') {
    return gradeSinusRhythm(buildSinusInput(state.sinus, style));
  }
  if (state.tab === 'af') {
    const a = state.af;
    return gradeAF({ velocityUnit: a.velocityUnit, reportStyle: style, eVel: numVal(a.eVel), septalEPrime: numVal(a.septalEPrime), septalEEOverride: numVal(a.septalEEOverride), trVel: numVal(a.trVel), rap: numVal(a.rap), paspOverride: numVal(a.paspOverride), dt: numVal(a.dt), lars: numVal(a.lars), pvSD: numVal(a.pvSD), bmi: numVal(a.bmi), ivrt: numVal(a.ivrt), pvDDT: numVal(a.pvDDT), eVp: numVal(a.eVp), peakAccel: numVal(a.peakAccel) });
  }
  if (state.tab === 'mac') {
    const m = state.mac;
    return gradeMAC({ velocityUnit: m.velocityUnit, reportStyle: style, eVel: numVal(m.eVel), aVel: numVal(m.aVel), eaRatioOverride: numVal(m.eaRatioOverride), ivrt: numVal(m.ivrt) });
  }
  if (state.tab === 'ph') {
    const p = state.ph;
    return gradePH({ velocityUnit: p.velocityUnit, reportStyle: style, eVel: numVal(p.eVel), aVel: numVal(p.aVel), eaRatioOverride: numVal(p.eaRatioOverride), lateralEPrime: numVal(p.lateralEPrime), lateralEEOverride: numVal(p.lateralEEOverride), eReducedOverride: p.eReducedOverride, lars: numVal(p.lars), lavi: numVal(p.lavi) });
  }
  if (state.tab === 'htx') {
    const h = state.htx;
    return gradeHTX({ velocityUnit: h.velocityUnit, reportStyle: style, eVel: numVal(h.eVel), septalEPrime: numVal(h.septalEPrime), lateralEPrime: numVal(h.lateralEPrime), avgEEOverride: numVal(h.avgEEOverride), eSrIvr: numVal(h.eSrIvr), trVel: numVal(h.trVel) });
  }
  if (state.tab === 'constriction') {
    const c = state.constriction;
    return gradeConstriction({ velocityUnit: c.velocityUnit, reportStyle: style, eaGt08: c.eaGt08, dilatedIVC: c.dilatedIVC, septalShift: c.septalShift, medialEPrime: numVal(c.medialEPrime), lateralEPrime: numVal(c.lateralEPrime), annulusReversus: c.annulusReversus, hvRevRatio: numVal(c.hvRevRatio), svcAug: c.svcAug });
  }
  if (state.tab === 'exercise') {
    const e = state.exercise;
    return gradeExercise({ reportStyle: style, exAvgEE: numVal(e.exAvgEE), exSeptalEE: numVal(e.exSeptalEE), exTRVel: numVal(e.exTRVel), exPASP: numVal(e.exPASP) });
  }
  if (state.tab === 'hfpef') {
    if (state.hfSub === 'amyloid') {
      const am = state.amyloid;
      return gradeAmyloidosis({ velocityUnit: am.velocityUnit, apicalLS: numVal(am.apicalLS), midLS: numVal(am.midLS), basalLS: numVal(am.basalLS), sepApicalLS: numVal(am.sepApicalLS), sepBasalLS: numVal(am.sepBasalLS), lvef: numVal(am.lvef), lvGLS: numVal(am.lvGLS), sPrime: numVal(am.sPrime), ePrime: numVal(am.ePrime), aPrime: numVal(am.aPrime) });
    }
    const hf = state.hfpef;
    return gradeHFpEF({ reportStyle: style, hfSymptoms: hf.hfSymptoms, lvef: numVal(hf.lvef), restLapStatus: hf.restLapStatus, stressOrRhc: hf.stressOrRhc, npStatus: hf.npStatus, ddPresent: hf.ddPresent, structuralAbn: hf.structuralAbn, bmi: numVal(hf.bmi), htnMeds2Plus: hf.htnMeds2Plus, afHistory: hf.afHistory, pasp: numVal(hf.pasp), age: numVal(hf.age), septalEE: numVal(hf.septalEE), mimics: hf.mimics });
  }
  if (state.tab === 'special') {
    const sp = state.special;
    const subNames = { ms: 'Mitral Stenosis', mr: 'Mitral Regurgitation', teer: 'Post-TEER / IAS Shunt', lvad: 'LVAD', hcm: 'HCM', rcm: 'Restrictive CM', tachy: 'Sinus Tachycardia' };
    const r = gradeSpecial(state.specialSub, { ivrt: numVal(sp.ivrt), aVelMs: numVal(sp.aVelMs), ivrtTe: numVal(sp.ivrtTe), arMinusA: numVal(sp.arMinusA), avgEE: numVal(sp.avgEE), sepEE: numVal(sp.sepEE), depressedEF: sp.depressedEF, iasVel: numVal(sp.iasVel), rap: numVal(sp.rap), ea: numVal(sp.ea), pasp: numVal(sp.pasp), lavi: numVal(sp.lavi), iasPos: sp.iasPos, trVel: numVal(sp.trVel), dt: numVal(sp.dt), pvSFF: numVal(sp.pvSFF) });
    return { ...r, branchLabel: `Table 7 · ${subNames[state.specialSub]}`, recommendation: r.notes[0] || '', notes: r.notes.slice(1), primaryCriteria: r.indicators.map((i) => ({ name: i.name, status: i.abn ? 'abnormal' : 'normal', detail: i.val })) };
  }
  return null;
}

// ============================================================================
// 7 LIVE PATH-HIGHLIGHTING SVG FLOWCHARTS (FIGS. 3, 4, 5, 6, 7, 8, 9)
// ============================================================================
function renderSinusSVG(res) {
  const has = (id) => res.trace.includes(id);
  const cls = (id, kind = 'active') => has(id) ? `flow-node-${kind}` : 'flow-node';
  const eCls = (id) => has(id) ? 'flow-edge-active' : 'flow-edge';
  return `<svg viewBox="0 0 640 315" class="w-full min-w-[520px] sm:min-w-0 h-auto" role="img" aria-label="Figure 3 Algorithm Path">
    <rect x="70" y="8" width="500" height="58" rx="8" class="flow-node-active" />
    <text x="320" y="26" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Primary Criteria (Sinus Rhythm, Irrespective of LVEF)</text>
    <text x="320" y="43" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">1. Reduced e'   ·   2. Elevated E/e'   ·   3. TR ≥ 2.8 m/s or PASP ≥ 35</text>
    <text x="320" y="59" text-anchor="middle" font-size="12" font-weight="600" fill="var(--primary)">${esc(res.branchLabel)}</text>
    <path d="M320 66 L320 82 M80 82 L560 82 M80 82 L80 96 M225 82 L225 96 M395 82 L395 96 M560 82 L560 96" class="flow-edge" />
    ${has('branch_all_normal') ? '<path d="M320 66 L320 82 L80 82 L80 96" class="flow-edge-active" />' : ''}
    ${has('branch_e_only') ? '<path d="M320 66 L320 82 L225 82 L225 96" class="flow-edge-active" />' : ''}
    ${has('branch_mixed') ? '<path d="M320 66 L320 82 L395 82 L395 96" class="flow-edge-active" />' : ''}
    ${has('branch_3of3') ? '<path d="M320 66 L320 82 L560 82 L560 96" class="flow-edge-active" />' : ''}
    <rect x="14" y="96" width="132" height="34" rx="6" class="${cls('branch_all_normal', 'normal')}" /><text x="80" y="117" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">All Normal</text>
    <rect x="160" y="96" width="130" height="34" rx="6" class="${cls('branch_e_only', 'active')}" /><text x="225" y="117" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Reduced e' Only</text>
    <rect x="304" y="96" width="182" height="34" rx="6" class="${cls('branch_mixed', 'warn')}" /><text x="395" y="117" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">TR/E/e' Only or Any 2</text>
    <rect x="500" y="96" width="126" height="34" rx="6" class="${cls('branch_3of3', 'elevated')}" /><text x="563" y="117" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">All 3 Abnormal</text>
    <path d="M225 130 L225 142 M186 142 L264 142 M186 142 L186 154 M264 142 L264 154" class="${eCls('branch_e_only')}" />
    <rect x="146" y="154" width="80" height="28" rx="5" class="${cls('ea_le_08', 'active')}" /><text x="186" y="172" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">E/A ≤ 0.8</text>
    <rect x="232" y="154" width="76" height="28" rx="5" class="${cls('ea_gt_08', 'warn')}" /><text x="270" y="172" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">E/A &gt; 0.8</text>
    <path d="M308 168 L322 168" class="${eCls('ea_gt_08')}" /><path d="M395 130 L395 154" class="${eCls('branch_mixed')}" />
    <rect x="322" y="154" width="166" height="62" rx="7" class="${cls('purple_box', 'warn')}" />
    <text x="405" y="173" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Step 2 Additional</text>
    <text x="405" y="190" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">PV S/D · LARS · LAVi</text>
    <text x="405" y="206" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">IVRT ≤70 · Suppl.</text>
    <path d="M80 130 L80 202" class="${eCls('branch_all_normal')}" /><path d="M186 182 L186 202" class="${eCls('ea_le_08')}" />
    <path d="M322 206 L220 206" class="${eCls('purple_none')}" /><path d="M488 206 L510 206" class="${eCls('purple_pos')}" /><path d="M563 130 L563 190" class="${eCls('branch_3of3')}" />
    <rect x="14" y="202" width="206" height="32" rx="6" class="${cls('normal_lap', 'normal')}" /><text x="117" y="222" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Normal LAP</text>
    <rect x="502" y="190" width="124" height="32" rx="6" class="${cls('elevated_lap', 'elevated')}" /><text x="564" y="210" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Increased LAP</text>
    <path d="M62 234 L62 262" class="${eCls('normal_df')}" /><path d="M172 234 L172 262" class="${eCls('grade1')}" /><path d="M228 282 L274 282" class="${eCls('exercise_echo')}" />
    <path d="M564 222 L564 242 M514 242 L604 242 M514 242 L514 262 M604 242 L604 262" class="${eCls('elevated_lap')}" />
    <rect x="14" y="262" width="100" height="40" rx="6" class="${cls('normal_df', 'normal')}" /><text x="64" y="286" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Normal DF</text>
    <rect x="122" y="262" width="106" height="40" rx="6" class="${cls('grade1', 'active')}" /><text x="175" y="286" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Grade 1</text>
    <rect x="274" y="262" width="150" height="40" rx="6" class="${cls('exercise_echo', 'warn')}" /><text x="349" y="280" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Exercise Echo</text><text x="349" y="295" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">if symptomatic</text>
    <rect x="460" y="262" width="84" height="40" rx="6" class="${cls('grade2', 'warn')}" /><text x="502" y="280" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Grade 2</text><text x="502" y="295" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">E/A &lt; 2</text>
    <rect x="552" y="262" width="80" height="40" rx="6" class="${cls('grade3', 'elevated')}" /><text x="592" y="280" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Grade 3</text><text x="592" y="295" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">E/A ≥ 2</text>
  </svg>`;
}

function renderAFSVG(res) {
  const u = state.af.velocityUnit;
  const has = (id) => res.trace.includes(id);
  const cls = (id, kind = 'active') => has(id) ? `flow-node-${kind}` : 'flow-node';
  return `<svg viewBox="0 0 600 245" class="w-full min-w-[480px] sm:min-w-0 h-auto" role="img" aria-label="Figure 8 AF Algorithm">
    <rect x="70" y="8" width="460" height="44" rx="7" class="flow-node-active" />
    <text x="300" y="27" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">AF Primary Criteria (4 Variables)</text>
    <text x="300" y="43" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">E ≥${fmtVelCut(100, u)} ${u} · Sep E/e' &gt;11 · TR &gt;2.8/PASP &gt;35 · DT ≤160</text>
    <path d="M300 52 L300 68 M95 68 L505 68 M95 68 L95 82 M300 68 L300 82 M505 68 L505 82" class="flow-edge" />
    <rect x="20" y="82" width="150" height="32" rx="6" class="${cls('af_0or1', 'normal')}" /><text x="95" y="102" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">0 or 1 of 4</text>
    <rect x="225" y="82" width="150" height="32" rx="6" class="${cls('af_2of4', 'warn')}" /><text x="300" y="102" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">2 of 4</text>
    <rect x="430" y="82" width="150" height="32" rx="6" class="${cls('af_3plus', 'elevated')}" /><text x="505" y="102" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">≥ 3 of 4</text>
    <path d="M300 114 L300 130" class="${has('af_secondary') ? 'flow-edge-active' : 'flow-edge'}" />
    <rect x="170" y="130" width="260" height="44" rx="6" class="${cls('af_secondary', 'warn')}" />
    <text x="300" y="149" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Secondary (3 Variables)</text>
    <text x="300" y="165" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">LARS &lt;18% · PV S/D &lt;1 · BMI &gt;30</text>
    <path d="M95 114 L95 198 M505 114 L505 198 M210 174 L135 198 M300 174 L300 198 M390 174 L465 198" class="flow-edge" />
    <rect x="20" y="198" width="150" height="36" rx="6" class="${cls('af_normal', 'normal')}" /><text x="95" y="220" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Normal LAP</text>
    <rect x="225" y="198" width="150" height="36" rx="6" class="${cls('af_indeterminate', 'warn')}" /><text x="300" y="220" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Indeterminate (1/3)</text>
    <rect x="430" y="198" width="150" height="36" rx="6" class="${cls('af_elevated', 'elevated')}" /><text x="505" y="220" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Elevated LAP</text>
  </svg>`;
}

function renderMACSVG(res) {
  const has = (id) => res.trace.includes(id);
  const cls = (id, kind = 'active') => has(id) ? `flow-node-${kind}` : 'flow-node';
  const eCls = (id) => has(id) ? 'flow-edge-active' : 'flow-edge';
  return `<svg viewBox="0 0 560 220" class="w-full min-w-[460px] sm:min-w-0 h-auto" role="img" aria-label="Figure 4 MAC Algorithm">
    <rect x="180" y="10" width="200" height="34" rx="7" class="flow-node-active" />
    <text x="280" y="31" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Mitral E/A Ratio (MAC)</text>
    <path d="M280 44 L280 60 M95 60 L465 60 M95 60 L95 76 M280 60 L280 76 M465 60 L465 76" class="flow-edge" />
    <rect x="25" y="76" width="140" height="32" rx="6" class="${cls('mac_lt08', 'normal')}" /><text x="95" y="96" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">E/A &lt; 0.8</text>
    <rect x="210" y="76" width="140" height="32" rx="6" class="${cls('mac_mid', 'warn')}" /><text x="280" y="96" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">E/A 0.8 – 1.8</text>
    <rect x="395" y="76" width="140" height="32" rx="6" class="${cls('mac_gt18', 'elevated')}" /><text x="465" y="96" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">E/A &gt; 1.8</text>
    <path d="M280 108 L280 124 M220 124 L340 124 M220 124 L220 136 M340 124 L340 136" class="${eCls('mac_mid')}" />
    <rect x="172" y="136" width="96" height="28" rx="5" class="${cls('mac_ivrt_hi', 'normal')}" /><text x="220" y="154" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">IVRT ≥ 80</text>
    <rect x="292" y="136" width="96" height="28" rx="5" class="${cls('mac_ivrt_lo', 'elevated')}" /><text x="340" y="154" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">IVRT &lt; 80</text>
    <path d="M95 108 L95 178" class="${eCls('mac_lt08')}" /><path d="M220 164 L160 178" class="${eCls('mac_ivrt_hi')}" />
    <path d="M340 164 L400 178" class="${eCls('mac_ivrt_lo')}" /><path d="M465 108 L465 178" class="${eCls('mac_gt18')}" />
    <rect x="25" y="178" width="190" height="34" rx="6" class="${cls('mac_norm', 'normal')}" /><text x="120" y="199" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Normal LA Pressure</text>
    <rect x="345" y="178" width="190" height="34" rx="6" class="${cls('mac_elev', 'elevated')}" /><text x="440" y="199" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Elevated LA Pressure</text>
  </svg>`;
}

function renderPHSVG(res) {
  const u = state.ph.velocityUnit;
  const has = (id) => res.trace.includes(id);
  const cls = (id, kind = 'active') => has(id) ? `flow-node-${kind}` : 'flow-node';
  const eCls = (id) => has(id) ? 'flow-edge-active' : 'flow-edge';
  return `<svg viewBox="0 0 600 250" class="w-full min-w-[480px] sm:min-w-0 h-auto" role="img" aria-label="Figure 6 PH Algorithm">
    <rect x="16" y="10" width="160" height="42" rx="6" class="${cls('ph_left', 'normal')}" /><text x="96" y="28" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">E/A ≤ 0.8 &amp;</text><text x="96" y="44" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">E ≤ ${fmtVelCut(50, u)} ${u}</text>
    <rect x="192" y="10" width="216" height="42" rx="6" class="${cls('ph_mid', 'warn')}" /><text x="300" y="28" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">E/A ≤ 0.8 &amp; E &gt; ${fmtVelCut(50, u)}</text><text x="300" y="44" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">or E/A &gt; 0.8 to &lt; 2</text>
    <rect x="424" y="10" width="160" height="42" rx="6" class="${cls('ph_right', 'elevated')}" /><text x="504" y="28" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">E/A ≥ 2 &amp;</text><text x="504" y="44" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Reduced e'</text>
    <path d="M300 52 L300 72" class="${eCls('ph_mid')}" />
    <rect x="210" y="72" width="180" height="32" rx="6" class="${cls('ph_lars', 'active')}" /><text x="300" y="92" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">LARS (&gt;18% vs ≤18%)</text>
    <path d="M300 104 L300 128" class="${eCls('ph_ee')}" />
    <rect x="140" y="128" width="320" height="34" rx="6" class="${cls('ph_ee', 'warn')}" /><text x="300" y="149" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">If LARS N/A: Lat E/e' (&lt;8 · 8–13 · &gt;13)</text>
    <path d="M96 52 L96 202" class="${eCls('ph_left')}" /><path d="M504 52 L504 202" class="${eCls('ph_right')}" />
    <path d="M210 88 L120 202" class="${eCls('ph_lars_hi')}" /><path d="M390 88 L480 202" class="${eCls('ph_lars_lo')}" />
    <path d="M210 162 L140 202" class="${eCls('ph_ee_lo')}" /><path d="M300 162 L300 202" class="${eCls('ph_ee_mid')}" /><path d="M390 162 L460 202" class="${eCls('ph_ee_hi')}" />
    <rect x="16" y="202" width="166" height="38" rx="6" class="${cls('ph_norm', 'normal')}" /><text x="99" y="225" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Normal LAP (Precap.)</text>
    <rect x="208" y="202" width="184" height="38" rx="6" class="${cls('ph_indet', 'warn')}" /><text x="300" y="225" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Indeterminate (8–13)</text>
    <rect x="418" y="202" width="166" height="38" rx="6" class="${cls('ph_elev', 'elevated')}" /><text x="501" y="225" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Elevated LAP (Grp II)</text>
  </svg>`;
}

function renderHTXSVG(res) {
  const has = (id) => res.trace.includes(id);
  const cls = (id, kind = 'active') => has(id) ? `flow-node-${kind}` : 'flow-node';
  const eCls = (id) => has(id) ? 'flow-edge-active' : 'flow-edge';
  return `<svg viewBox="0 0 660 235" class="w-full min-w-[500px] sm:min-w-0 h-auto" role="img" aria-label="Figure 5 Heart Transplant Algorithm">
    <rect x="230" y="8" width="200" height="32" rx="7" class="flow-node-active" /><text x="330" y="28" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Average E/e' (HTX)</text>
    <path d="M330 40 L330 54 M100 54 L560 54 M100 54 L100 68 M330 54 L330 68 M560 54 L560 68" class="flow-edge" />
    <rect x="20" y="68" width="160" height="30" rx="6" class="${cls('htx_lt7', 'normal')}" /><text x="100" y="87" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Avg E/e' &lt; 7</text>
    <rect x="250" y="68" width="160" height="30" rx="6" class="${cls('htx_mid', 'warn')}" /><text x="330" y="87" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Avg E/e' 7 – 14</text>
    <rect x="480" y="68" width="160" height="30" rx="6" class="${cls('htx_gt14', 'elevated')}" /><text x="560" y="87" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Avg E/e' &gt; 14</text>
    <path d="M330 98 L330 112 M210 112 L450 112 M210 112 L210 126 M450 112 L450 126" class="${eCls('htx_mid')}" />
    <rect x="102" y="126" width="216" height="34" rx="6" class="${cls('htx_sr', 'active')}" /><text x="210" y="147" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">E/SR_IVR (≤200 vs &gt;200)</text>
    <rect x="342" y="126" width="216" height="34" rx="6" class="${cls('htx_tr', 'active')}" /><text x="450" y="147" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">If N/A: TR (≤2.8 vs &gt;2.8)</text>
    <path d="M100 98 L100 190" class="${eCls('htx_lt7')}" /><path d="M560 98 L560 190" class="${eCls('htx_gt14')}" />
    <path d="M180 160 L130 190" class="${eCls('htx_sr_lo')}" /><path d="M240 160 L500 190" class="${eCls('htx_sr_hi')}" />
    <path d="M400 160 L155 190" class="${eCls('htx_tr_lo')}" /><path d="M450 160 L330 190" class="${eCls('htx_indet')}" /><path d="M490 160 L525 190" class="${eCls('htx_tr_hi')}" />
    <rect x="20" y="190" width="180" height="36" rx="6" class="${cls('htx_norm', 'normal')}" /><text x="110" y="212" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">LAP &lt; 15 mm Hg</text>
    <rect x="240" y="190" width="180" height="36" rx="6" class="${cls('htx_indet', 'warn')}" /><text x="330" y="212" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Indeterminate</text>
    <rect x="460" y="190" width="180" height="36" rx="6" class="${cls('htx_elev', 'elevated')}" /><text x="550" y="212" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">LAP ≥ 15 mm Hg</text>
  </svg>`;
}

function renderConstrictionSVG(res) {
  const u = state.constriction.velocityUnit;
  const fSz = u === 'm/s' ? '11' : '12';
  const cpLbl = `e' &gt; ${fmtVelCut(8, u)} (CP)`;
  const mixLbl = u === 'm/s' ? `${fmtVelCut(6, u)}–${fmtVelCut(8, u)} Mix` : '6–8 (Mixed)';
  const rcmLbl = `&lt; ${fmtVelCut(6, u)} (RCM)`;
  const has = (id) => res.trace.includes(id);
  const cls = (id, kind = 'active') => has(id) ? `flow-node-${kind}` : 'flow-node';
  const eCls = (id) => has(id) ? 'flow-edge-active' : 'flow-edge';
  return `<svg viewBox="0 0 660 265" class="w-full min-w-[520px] sm:min-w-0 h-auto" role="img" aria-label="Figure 7 Constriction vs RCM">
    <rect x="180" y="8" width="300" height="34" rx="7" class="${cls('cp_prereq', 'active')}" /><text x="330" y="29" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Prereq: Mitral E/A &gt; 0.8 &amp; Dilated IVC</text>
    <path d="M330 42 L330 56 M170 56 L545 56 M170 56 L170 68 M545 56 L545 68" class="flow-edge" />
    <rect x="445" y="68" width="200" height="32" rx="6" class="${cls('cp_unlikely', 'normal')}" /><text x="545" y="88" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">No → CP/RCM Unlikely</text>
    <rect x="16" y="68" width="308" height="32" rx="6" class="${cls('cp_s1_yes', 'active')}" /><text x="170" y="88" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Step 1 · Respirophasic Septal Shift</text>
    <path d="M170 100 L170 120" class="${eCls('cp_s1_yes')}" /><path d="M324 84 L445 128" class="${eCls('cp_s1_no')}" />
    <rect x="445" y="114" width="200" height="32" rx="6" class="${cls('cp_cath', 'warn')}" /><text x="545" y="134" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">No → CMR / CT / Cath</text>
    <rect x="16" y="120" width="100" height="34" rx="6" class="${cls('cp_s2_hi', 'warn')}" /><text x="66" y="141" text-anchor="middle" font-size="${fSz}" font-weight="600" fill="var(--foreground)">${cpLbl}</text>
    <rect x="124" y="120" width="106" height="34" rx="6" class="${cls('cp_s2_mid', 'warn')}" /><text x="177" y="141" text-anchor="middle" font-size="${fSz}" font-weight="600" fill="var(--foreground)">${mixLbl}</text>
    <rect x="238" y="120" width="118" height="34" rx="6" class="${cls('cp_rcm', 'elevated')}" /><text x="297" y="141" text-anchor="middle" font-size="${fSz}" font-weight="600" fill="var(--foreground)">${rcmLbl}</text>
    <path d="M66 154 L66 174 M177 154 L177 174" class="flow-edge" />
    <rect x="16" y="174" width="290" height="32" rx="6" class="${cls('cp_s3_yes', 'warn')}" /><text x="161" y="194" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Step 3 · Annulus Reversus (Most Likely)</text>
    <rect x="322" y="174" width="224" height="32" rx="6" class="${cls('cp_s4_yes', 'elevated')}" /><text x="434" y="194" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Step 4 · HV Rev/Fwd ≥ 0.8</text>
    <path d="M434 206 L434 222" class="${eCls('cp_definite')}" />
    <rect x="16" y="222" width="290" height="34" rx="6" class="${cls('cp_lung', 'active')}" /><text x="161" y="243" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">SVC Aug (+), HV &lt;0.8 → Lung/Obesity</text>
    <rect x="322" y="222" width="322" height="34" rx="6" class="${cls('cp_definite', 'elevated')}" /><text x="483" y="243" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Definite Constrictive Pericarditis (PPV 100%)</text>
  </svg>`;
}

function renderHFpEFSVG(res) {
  const has = (id) => res.trace.includes(id);
  const cls = (id, kind = 'active') => has(id) ? `flow-node-${kind}` : 'flow-node';
  const eCls = (id) => has(id) ? 'flow-edge-active' : 'flow-edge';
  return `<svg viewBox="0 0 600 230" class="w-full min-w-[480px] sm:min-w-0 h-auto" role="img" aria-label="Figure 9 HFpEF Algorithm">
    <rect x="60" y="8" width="480" height="34" rx="7" class="flow-node-active" /><text x="300" y="29" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">HF Symptoms + LVEF ≥ 50% · Exclude Table 9 Mimics</text>
    <path d="M300 42 L300 58 M140 58 L460 58 M140 58 L140 72 M460 58 L460 72" class="flow-edge" />
    <rect x="30" y="72" width="220" height="34" rx="6" class="${cls('hf_rest_elev', 'elevated')}" /><text x="140" y="93" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Rest LAP Elevated (Fig. 3)</text>
    <rect x="320" y="72" width="250" height="34" rx="6" class="${cls('hf_rest_norm', 'warn')}" /><text x="445" y="93" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Dyspnea + Rest LAP Normal</text>
    <path d="M445 106 L445 126" class="${eCls('hf_stress')}" />
    <rect x="320" y="126" width="250" height="34" rx="6" class="${cls('hf_stress', 'active')}" /><text x="445" y="147" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Diastolic Exercise Echo or RHC</text>
    <path d="M140 106 L140 184" class="${eCls('hf_rest_elev')}" /><path d="M380 160 L230 184" class="${eCls('hf_confirmed')}" /><path d="M475 160 L475 184" class="${eCls('hf_noncardiac')}" />
    <rect x="30" y="184" width="240" height="36" rx="6" class="${cls('hf_confirmed', 'elevated')}" /><text x="150" y="206" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">HFpEF Confirmed</text>
    <rect x="340" y="184" width="230" height="36" rx="6" class="${cls('hf_noncardiac', 'normal')}" /><text x="455" y="206" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Non-Cardiac Dyspnea</text>
  </svg>`;
}

// ============================================================================
// UI HELPERS
// ============================================================================
function numInput(id, label, value, unit, placeholder, step = 'any', hint = '', disabled = false) {
  return `<div class="min-w-0">
    <label for="${id}" class="flex items-center justify-between gap-1 text-xs font-medium text-[var(--foreground)] mb-1">
      <span class="truncate">${label}</span>
      ${hint ? `<span id="hint_${id}" class="text-xs text-[var(--muted-foreground)] font-normal shrink-0">${hint}</span>` : ''}
    </label>
    <div class="field-input flex items-center w-full rounded-lg px-2.5 py-1.5 gap-1.5 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}">
      <input id="${id}" data-field="${id}" type="number" step="${step}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${disabled ? 'disabled' : ''}
        class="w-full min-w-0 flex-1 bg-transparent border-0 p-0 text-sm font-mono tabular-nums text-[var(--foreground)] placeholder:text-[var(--placeholder)] focus:outline-none disabled:cursor-not-allowed" />
      ${unit ? `<span class="text-xs text-[var(--muted-foreground)] pointer-events-none shrink-0 whitespace-nowrap">${unit}</span>` : ''}
    </div>
  </div>`;
}

function unitToggleHtml(currentUnit) {
  return `<div class="inline-flex rounded-lg border border-[var(--border)] overflow-hidden text-xs shrink-0">
    <button type="button" data-unit="cm/s" class="unit-btn px-2.5 py-1 cursor-pointer ${currentUnit === 'cm/s' ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold' : 'bg-[var(--background)] text-[var(--muted-foreground)]'}">cm/s</button>
    <button type="button" data-unit="m/s" class="unit-btn px-2.5 py-1 cursor-pointer ${currentUnit === 'm/s' ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold' : 'bg-[var(--background)] text-[var(--muted-foreground)]'}">m/s</button>
  </div>`;
}

function statusPill(status, text) {
  const c = status === 'abnormal' ? 'pill-abn' : status === 'normal' ? 'pill-norm' : 'pill-miss';
  const icon = status === 'abnormal' ? '▲' : status === 'normal' ? '✓' : '—';
  return `<span class="${c} inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium shrink-0 whitespace-nowrap">${icon} ${esc(text)}</span>`;
}

function renderMistypeBanner(mistypes) {
  if (!mistypes || mistypes.length === 0) return '';
  return `<div class="space-y-1.5">
    ${mistypes.map((m) => `
      <div class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[var(--background)] border border-[var(--warning)] text-xs">
        <span class="text-[var(--warning)] font-medium">⚠ ${esc(m.message)}</span>
        <button type="button" data-fix-field="${esc(m.field)}" data-fix-val="${esc(m.suggestedVal)}"
          class="fix-mistype-btn px-2.5 py-1 rounded-md font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 cursor-pointer shrink-0">
          Convert → ${esc(m.suggestedVal)} ${esc(m.targetUnit)}
        </button>
      </div>`).join('')}
  </div>`;
}

function renderPercentileCard(percentiles) {
  if (!percentiles || !percentiles.items.length) return '';
  return `<section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
    <div class="flex items-center justify-between gap-2">
      <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Age Normal Range (Table 5 · ${esc(percentiles.bandLabel)})</h3>
      <span class="text-xs text-[var(--muted-foreground)]">5th–95th pct</span>
    </div>
    <div class="space-y-2.5">
      ${percentiles.items.map((it) => {
        const dotColor = it.zone === 'abnormal' ? 'var(--error)' : it.zone === 'normal' ? 'var(--success)' : 'var(--warning)';
        return `<div class="space-y-1">
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="font-medium text-[var(--foreground)]">${esc(it.label)}: <span class="font-mono tabular-nums">${esc(it.val)}${it.unit ? ' ' + it.unit : ''}</span></span>
            <span class="font-mono text-[var(--muted-foreground)] tabular-nums">${it.p5}–${it.p95} · <span style="color:${dotColor}" class="font-semibold">${esc(it.zoneLabel)}</span></span>
          </div>
          <div class="relative h-2 rounded-full bg-[var(--secondary)] overflow-visible">
            <div class="absolute top-0 bottom-0 rounded-full opacity-35" style="left:20.6%; width:58.8%; background:var(--success)"></div>
            <div class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full border-2 border-[var(--card)]" style="left:${it.pct}%; background:${dotColor}"></div>
          </div>
        </div>`;
      }).join('')}
    </div>
  </section>`;
}

function renderVerdictPanel(res, svgHtml = '') {
  const sevClass = `sev-${res.severity || 'neutral'}`;
  const badgeText = { normal: 'Normal', grade1: 'Grade 1 / Mild', grade2: 'Elevated LAP', grade3: 'Markedly Elevated', indeterminate: 'Indeterminate', neutral: 'Pending' }[res.severity || 'neutral'];
  const showLapSubline = res.lapStatus && res.lapStatus !== res.grade;
  const hasPrimaryList = Array.isArray(res.primaryCriteria) && res.primaryCriteria.length > 0;
  const style = state.reportStyle;

  return `<div class="space-y-4">
    <!-- Verdict Banner -->
    <section class="rounded-xl border p-4 ${sevClass}">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-xs font-semibold uppercase tracking-wider opacity-80">${esc(res.branchLabel || 'Assessment')}</div>
          <h2 class="text-lg font-bold tracking-tight mt-0.5 text-[var(--foreground)]">${esc(res.grade)}</h2>
          ${showLapSubline ? `<div class="text-xs font-medium mt-1 text-[var(--foreground)] opacity-90">Filling Pressure / Score: <span class="font-semibold">${esc(res.lapStatus)}</span></div>` : ''}
        </div>
        <span class="shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold border border-current whitespace-nowrap">${badgeText}</span>
      </div>

      ${res.priorComparison ? `<div class="mt-2.5 text-xs font-medium text-[var(--foreground)]">↕ ${esc(res.priorComparison)}</div>` : ''}

      ${res.isolatedElevatedLVEDP && res.lapStatus.startsWith('Normal') ? `
        <div class="mt-3 p-2.5 rounded-lg bg-[var(--card)] border border-[var(--warning)] text-xs text-[var(--foreground)]">
          <strong class="text-[var(--warning)]">Isolated ↑ LVEDP Alert:</strong> PV Ar − Mitral A &gt; 30 ms despite normal resting mean LAP. Report explicitly per ASE 2025 Section 12.
        </div>` : ''}

      <p class="mt-3 pt-3 border-t border-current/20 text-xs leading-relaxed text-[var(--foreground)]">${esc(res.recommendation)}</p>
    </section>

    <!-- Primary Criteria Summary -->
    ${hasPrimaryList ? `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
      <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Criteria Evaluation</h3>
      <div class="space-y-2">
        ${res.primaryCriteria.map((c) => `
          <div class="flex flex-nowrap items-start justify-between gap-3 text-xs py-1.5 border-b border-[var(--border)] last:border-0">
            <div class="min-w-0">
              <div class="font-medium text-[var(--foreground)]">${esc(c.name)}</div>
              <div class="text-[var(--muted-foreground)] font-mono tabular-nums break-words">${esc(c.detail)}</div>
            </div>
            ${statusPill(c.status, c.status === 'abnormal' ? 'Abnormal' : c.status === 'normal' ? 'Normal' : 'Unmeasured')}
          </div>`).join('')}
      </div>
      ${res.secondaryChecks && res.secondaryChecks.length > 0 ? `
        <div class="pt-2 border-t border-[var(--border)]">
          <div class="text-xs font-semibold text-[var(--muted-foreground)] mb-1.5">Step 2 / Secondary Variables</div>
          <div class="flex flex-wrap gap-1.5">
            ${res.secondaryChecks.map((s) => statusPill(s.status ? s.status : (s.abnormal ? 'abnormal' : 'normal'), `${s.name}: ${s.value || s.detail}`)).join('')}
          </div>
        </div>` : ''}
    </section>` : ''}

    <!-- HFpEF Table 8 Consensus Summary -->
    ${res.h2fpef !== undefined ? `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2">
      <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">H₂FPEF Score &amp; Table 8 Consensus</h3>
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span class="font-semibold text-[var(--foreground)]">H₂FPEF: <span class="font-mono">${res.h2fpef} / 9</span> (${esc(res.h2Prob)})</span>
        <div class="flex gap-1.5">
          ${statusPill(res.accMet ? 'abnormal' : 'normal', `ACC/AHA ${res.accMet ? 'Met' : 'Not Met'}`)}
          ${statusPill(res.escMet ? 'abnormal' : 'normal', `ESC ${res.escMet ? 'Met' : 'Not Met'}`)}
        </div>
      </div>
      ${res.h2Parts.length ? `<div class="text-xs text-[var(--muted-foreground)]">${esc(res.h2Parts.join(' · '))}</div>` : ''}
    </section>` : ''}

    <!-- Age-Specific Percentile Gauge (Table 5) -->
    ${renderPercentileCard(res.percentiles)}

    <!-- Diagnostic Accuracy Stats (Fig 7B) -->
    ${res.stats && res.stats.length > 0 ? `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-1.5">
      <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Mayo / Klein Diagnostic Performance (Figure 7B)</h3>
      ${res.stats.map((s) => `<div class="text-xs font-mono text-[var(--foreground)]">• ${esc(s)}</div>`).join('')}
    </section>` : ''}

    <!-- Live Algorithm SVG -->
    ${svgHtml ? `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Active Algorithm Path</h3>
        <span class="text-xs text-[var(--muted-foreground)]">Live highlighted</span>
      </div>
      <div class="overflow-x-auto pb-1">${svgHtml}</div>
    </section>` : ''}

    <!-- Notes & Cautions -->
    ${(res.cautions?.length || res.notes?.length) ? `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2">
      <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Clinical Notes &amp; Caveats</h3>
      ${(res.cautions || []).map((c) => `<div class="text-xs text-[var(--warning)] leading-relaxed">⚠ ${esc(c)}</div>`).join('')}
      ${(res.notes || []).map((n) => `<div class="text-xs text-[var(--muted-foreground)] leading-relaxed">• ${esc(n)}</div>`).join('')}
    </section>` : ''}

    <!-- Echo Report Draft with 3 Report Styles -->
    ${res.reportText ? `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Echo Report Draft</h3>
        <div class="flex items-center gap-2">
          <div class="inline-flex rounded-md border border-[var(--border)] overflow-hidden text-xs">
            ${[['concise', 'Concise'], ['full', 'Full ASE'], ['teaching', 'Teaching']].map(([k, lbl]) => `
              <button type="button" data-rstyle="${k}" class="rstyle-btn px-2 py-1 cursor-pointer ${style === k ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold' : 'bg-[var(--background)] text-[var(--muted-foreground)]'}">${lbl}</button>
            `).join('')}
          </div>
          <button id="copyReportBtn" type="button"
            class="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity cursor-pointer">
            Copy
          </button>
        </div>
      </div>
      <pre id="reportPreview" class="text-xs font-mono whitespace-pre-wrap leading-relaxed p-2.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)] m-0">${esc(res.reportText)}</pre>
    </section>` : ''}
  </div>`;
}

// ============================================================================
// TAB MOUNT TEMPLATES
// ============================================================================
function isStep2Open(res) {
  if (state.step2Pref === true) return true;
  if (state.step2Pref === false) return false;
  return Boolean(res && (res.needSecondary || res.secondaryChecks.length > 0));
}

function buildSinusTabHtml(res) {
  const s = state.sinus; const d = res.derived; const u = s.velocityUnit;
  const cut = AGE_E_PRIME_CUTOFFS[res.ageGroup] || AGE_E_PRIME_CUTOFFS.standard;
  const step2Open = isStep2Open(res);
  const activeGuardCount = Object.values(s.confounders).filter(Boolean).length + Object.values(s.conductionGuards).filter(Boolean).length;
  const guardsOpen = state.guardsPref !== null ? state.guardsPref : activeGuardCount > 0;

  return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-7 space-y-4 min-w-0">

      <!-- Clinical Context, Age, Prior Grade & Cutoffs -->
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Clinical Context &amp; Cutoffs</span>
          ${unitToggleHtml(s.velocityUnit)}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          ${numInput('patientAge', 'Patient Age', s.patientAge, 'yr', 'Table 5–6', '1')}
          <div>
            <label for="ageCutoffMode" class="block text-xs font-medium mb-1">Annular e' Cutoffs</label>
            <select id="ageCutoffMode" data-field="ageCutoffMode" data-remount="1" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="standard" ${s.ageCutoffMode === 'standard' ? 'selected' : ''}>Standard Fig. 3 (≤${fmtVelCut(6, u)}/${fmtVelCut(7, u)}/${fmtVelCut(6.5, u)})</option>
              <option value="auto" ${s.ageCutoffMode === 'auto' ? 'selected' : ''}>Auto by Age (Table 6)</option>
              <option value="20-39" ${s.ageCutoffMode === '20-39' ? 'selected' : ''}>20–39 y (&lt;${fmtVelCut(7, u)}/&lt;${fmtVelCut(10, u)}/&lt;${fmtVelCut(9, u)})</option>
              <option value="40-65" ${s.ageCutoffMode === '40-65' ? 'selected' : ''}>40–65 y (&lt;${fmtVelCut(6, u)}/&lt;${fmtVelCut(8, u)}/&lt;${fmtVelCut(7, u)})</option>
              <option value=">65" ${s.ageCutoffMode === '>65' ? 'selected' : ''}>&gt;65 y (&lt;${fmtVelCut(6, u)}/&lt;${fmtVelCut(7, u)}/&lt;${fmtVelCut(6.5, u)})</option>
            </select>
          </div>
          <div>
            <label for="lvefCategory" class="block text-xs font-medium mb-1">LVEF Context</label>
            <select id="lvefCategory" data-field="lvefCategory" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="preserved" ${s.lvefCategory === 'preserved' ? 'selected' : ''}>Preserved (≥ 50%)</option>
              <option value="reduced" ${s.lvefCategory === 'reduced' ? 'selected' : ''}>Reduced (&lt; 50%)</option>
            </select>
          </div>
          <div>
            <label for="priorGrade" class="block text-xs font-medium mb-1">Prior Study Grade</label>
            <select id="priorGrade" data-field="priorGrade" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="none" ${s.priorGrade === 'none' ? 'selected' : ''}>None / First Study</option>
              <option value="normal" ${s.priorGrade === 'normal' ? 'selected' : ''}>Normal DF</option>
              <option value="grade1" ${s.priorGrade === 'grade1' ? 'selected' : ''}>Grade 1</option>
              <option value="grade2" ${s.priorGrade === 'grade2' ? 'selected' : ''}>Grade 2</option>
              <option value="grade3" ${s.priorGrade === 'grade3' ? 'selected' : ''}>Grade 3</option>
              <option value="indeterminate" ${s.priorGrade === 'indeterminate' ? 'selected' : ''}>Indeterminate</option>
            </select>
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-1 text-xs">
          <div class="flex flex-wrap gap-x-4 gap-y-1.5">
            <label class="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" id="symptomatic" data-field="symptomatic" ${s.symptomatic ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Dyspnea / HF symptoms</span></label>
            <label class="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" id="lateralOnlyMode" data-field="lateralOnlyMode" data-remount="1" ${s.lateralOnlyMode ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Lateral-only TDI (LBBB/Pacing)</span></label>
          </div>
          <button type="button" id="toggleGuardsBtn" class="text-xs font-medium text-[var(--link)] hover:underline cursor-pointer">
            Confounders &amp; Guards ${activeGuardCount > 0 ? `(${activeGuardCount}) ` : ''}${guardsOpen ? '▴' : '▾'}
          </button>
        </div>

        <div id="guardsDrawer" class="pt-2.5 border-t border-[var(--border)] space-y-2 text-xs ${guardsOpen ? '' : 'hidden'}">
          <div class="flex flex-wrap gap-x-4 gap-y-1.5">
            <span class="font-semibold text-[var(--muted-foreground)]">LAVi/LARS Confounders:</span>
            <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" data-nested="confounders.athlete" data-remount="1" ${s.confounders.athlete ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Athlete</span></label>
            <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" data-nested="confounders.anemiaHighOutput" data-remount="1" ${s.confounders.anemiaHighOutput ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Anemia / High Output</span></label>
            <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" data-nested="confounders.significantMR" data-remount="1" ${s.confounders.significantMR ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Significant MR</span></label>
            <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" data-nested="confounders.laStunning" data-remount="1" ${s.confounders.laStunning ? 'checked' : ''} class="accent-[var(--primary)]" /><span>LA Stunning</span></label>
          </div>
          <div class="flex flex-wrap gap-x-4 gap-y-1.5">
            <span class="font-semibold text-[var(--muted-foreground)]">Conduction / Valve Guards:</span>
            <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" data-nested="conductionGuards.prProlonged" ${s.conductionGuards.prProlonged ? 'checked' : ''} class="accent-[var(--primary)]" /><span>PR &gt; 280 ms (AV Block)</span></label>
            <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" data-nested="conductionGuards.sinusTachy" ${s.conductionGuards.sinusTachy ? 'checked' : ''} class="accent-[var(--primary)]" /><span>HR &gt; 100 bpm (Tachycardia)</span></label>
            <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" data-nested="conductionGuards.severeAR" ${s.conductionGuards.severeAR ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Severe AR</span></label>
          </div>
        </div>
      </section>

      <!-- Step 1: Primary Measurements -->
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-4">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-sm font-semibold text-[var(--foreground)]">Step 1 · Primary Parameters (Figure 3)</h2>
          <span class="text-xs text-[var(--muted-foreground)]">Auto-calculates ratios &amp; PASP</span>
        </div>

        <div id="mistypeBannerSlot"></div>

        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Mitral Inflow Doppler</span>
            <div id="chip_ea"></div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            ${numInput('eVel', 'Mitral E Velocity', s.eVel, s.velocityUnit, s.velocityUnit === 'cm/s' ? 'e.g. 80' : 'e.g. 0.80')}
            ${numInput('aVel', 'Mitral A Velocity', s.aVel, s.velocityUnit, s.velocityUnit === 'cm/s' ? 'e.g. 65' : 'e.g. 0.65')}
            ${numInput('eaRatioOverride', 'Direct E/A (optional)', s.eaRatioOverride, '', posNum(d.calcEA) ? `Auto: ${d.calcEA}` : 'e.g. 1.2')}
          </div>
        </div>

        <div class="space-y-2 pt-3 border-t border-[var(--border)]">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Mitral Annular Tissue Doppler (e')</span>
            <div id="chip_eprime" class="flex flex-wrap gap-1.5 text-xs font-mono"></div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            ${numInput('septalEPrime', s.lateralOnlyMode ? "Septal e' (excluded)" : "Septal e'", s.septalEPrime, u, u === 'cm/s' ? 'e.g. 8.0' : 'e.g. 0.08', 'any', `${cut.opSym} ${fmtVelCut(cut.septal, u)}`, s.lateralOnlyMode)}
            ${numInput('lateralEPrime', "Lateral e'", s.lateralEPrime, u, u === 'cm/s' ? 'e.g. 10.5' : 'e.g. 0.105', 'any', `${cut.opSym} ${fmtVelCut(cut.lateral, u)}`)}
            ${s.lateralOnlyMode
              ? numInput('lateralEEOverride', "Direct Lat E/e'", s.lateralEEOverride, '', posNum(d.calcLatEE) ? `Auto: ${d.calcLatEE}` : '≥ 13 abn')
              : numInput('avgEEOverride', "Direct Avg E/e'", s.avgEEOverride, '', posNum(d.calcAvgEE) ? `Auto: ${d.calcAvgEE}` : '≥ 14 abn')}
          </div>
        </div>

        <div class="space-y-2 pt-3 border-t border-[var(--border)]">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">TR Jet &amp; Pulmonary Artery Systolic Pressure</span>
            <div id="chip_pasp"></div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            ${numInput('trVel', 'Peak TR Velocity', s.trVel, 'm/s', 'e.g. 2.5', '0.1', '≥ 2.8')}
            ${numInput('rap', 'Estimated RAP', s.rap, 'mm Hg', 'e.g. 3, 8, 15', '1', 'IVC')}
            ${numInput('paspOverride', 'Direct PASP (optional)', s.paspOverride, 'mm Hg', posNum(d.calcPasp) ? `Auto: ${d.calcPasp}` : '≥ 35 abn')}
          </div>
        </div>
      </section>

      <!-- Step 2: Additional & Supplemental Variables -->
      <section id="step2Card" class="rounded-xl border ${res.needSecondary ? 'border-[var(--warning)]' : 'border-[var(--border)]'} bg-[var(--card)] p-4 space-y-4">
        <div class="flex items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-sm font-semibold text-[var(--foreground)]">Step 2 · Additional &amp; Supplemental Variables</h2>
            <span id="step2ReqBadge" class="${res.needSecondary ? '' : 'hidden'} pill-abn text-xs px-2 py-0.5 rounded font-semibold">Required by Figure 3</span>
          </div>
          <button type="button" id="toggleStep2Btn" class="text-xs font-medium text-[var(--link)] hover:underline cursor-pointer shrink-0">${step2Open ? 'Collapse' : 'Expand'}</button>
        </div>

        <div id="step2Body" class="${step2Open ? 'space-y-4' : 'hidden'}">
          <div>
            <div class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-2">Primary Additional Variables (≥ 1 Positive → Increased LAP)</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              ${numInput('pvSD', 'Pulm Vein S/D Ratio', s.pvSD, '', 'e.g. 1.1', '0.01', '≤ 0.67')}
              ${numInput('lars', res.larsExcluded ? 'LARS (confounded)' : 'LA Reservoir Strain', s.lars, '%', 'e.g. 28', '0.5', '≤ 18%', res.larsExcluded)}
              ${numInput('lavi', res.laviExcluded ? 'LAVi (confounded)' : 'LA Volume Index', s.lavi, 'mL/m²', 'e.g. 30', '0.5', '> 34', res.laviExcluded)}
              ${numInput('ivrt', 'IVRT (Alternative)', s.ivrt, 'ms', 'e.g. 85', '1', '≤ 70')}
              ${numInput('pvSFF', 'PV Systolic Filling Frac.', s.pvSFF, '%', 'e.g. 52', '1', '≤ 40%')}
            </div>
          </div>

          <div class="pt-3 border-t border-[var(--border)]">
            <div class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-2">Supplemental Methods (If Additional Unavailable / Unreliable)</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              ${numInput('prEndDiastolicVel', 'PR End-Diastolic Vel', s.prEndDiastolicVel, 'm/s', 'e.g. 1.5', '0.1', '≥ 2.0')}
              ${numInput('padp', 'PA Diastolic Pressure', s.padp, 'mm Hg', 'e.g. 12', '1', '≥ 16')}
              ${numInput('lWaveVel', 'Mitral L-Wave Vel', s.lWaveVel, u, u === 'cm/s' ? 'e.g. 35' : 'e.g. 0.35', 'any', `≥ ${fmtVelCut(50, u)}`)}
              ${numInput('arMinusA', 'PV Ar − Mitral A Dur.', s.arMinusA, 'ms', 'e.g. 15', '1', '> 30')}
              <div>
                <label for="valsalvaDrop50" class="block text-xs font-medium mb-1">Valsalva ΔE/A ≥ 50% Drop</label>
                <select id="valsalvaDrop50" data-field="valsalvaDrop50" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
                  <option value="" ${s.valsalvaDrop50 === '' ? 'selected' : ''}>Not performed</option>
                  <option value="no" ${s.valsalvaDrop50 === 'no' ? 'selected' : ''}>Negative (&lt; 50%)</option>
                  <option value="yes" ${s.valsalvaDrop50 === 'yes' ? 'selected' : ''}>Positive (≥ 50% drop)</option>
                </select>
              </div>
              <div class="flex items-end pb-1.5">
                <label class="inline-flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" id="diastolicMR" data-field="diastolicMR" ${s.diastolicMR ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Diastolic MR (no AV block)</span></label>
              </div>
            </div>
          </div>

          <div class="pt-3 border-t border-[var(--border)]">
            <div class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-2">Optional Structural &amp; Strain Context (Figure 2 &amp; Table 4)</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              ${numInput('lvmi', 'LV Mass Index', s.lvmi, 'g/m²', 'e.g. 88', '1', '>95F / >115M')}
              <div>
                <label for="sex" class="block text-xs font-medium mb-1">Sex (for LVMI cutoff)</label>
                <select id="sex" data-field="sex" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
                  <option value="male" ${s.sex === 'male' ? 'selected' : ''}>Male (&gt;115 g/m²)</option>
                  <option value="female" ${s.sex === 'female' ? 'selected' : ''}>Female (&gt;95 g/m²)</option>
                </select>
              </div>
              ${numInput('lvGLS', 'LV GLS (magnitude)', s.lvGLS, '%', 'e.g. 19', '0.5', '>18% preserved')}
            </div>
          </div>
        </div>
        <p id="step2CollapsedNote" class="${step2Open ? 'hidden' : ''} text-xs text-[var(--muted-foreground)] m-0">Expand to enter PV S/D, LARS, LAVi, IVRT, supplemental markers, or LV mass index.</p>
      </section>
    </div>

    <div id="verdictRoot" class="lg:col-span-5 min-w-0"></div>
  </div>`;
}

function buildAFTabHtml(res) {
  const a = state.af; const u = a.velocityUnit;
  return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-7 space-y-4 min-w-0">
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-4">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-sm font-semibold">Primary AF Criteria (Figure 8 · 4 Variables)</h2>
          ${unitToggleHtml(u)}
        </div>
        <div id="mistypeBannerSlot"></div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${numInput('eVel', 'Mitral E Velocity', a.eVel, u, u === 'cm/s' ? '≥ 100' : '≥ 1.00', 'any', `≥ ${fmtVelCut(100, u)} ${u}`)}
          ${numInput('septalEPrime', "Septal e' Velocity", a.septalEPrime, u, u === 'cm/s' ? 'e.g. 8.0' : 'e.g. 0.08')}
          ${numInput('septalEEOverride', "Direct Septal E/e'", a.septalEEOverride, '', posNum(res.calcSepEE) ? `Auto: ${res.calcSepEE}` : '> 11 abn', 'any', '> 11')}
          ${numInput('dt', 'Mitral E Deceleration Time', a.dt, 'ms', 'e.g. 155', '1', '≤ 160')}
          ${numInput('trVel', 'Peak TR Velocity', a.trVel, 'm/s', 'e.g. 2.9', '0.1', '> 2.8')}
          ${numInput('rap', 'Estimated RAP (optional)', a.rap, 'mm Hg', 'e.g. 8', '1')}
          ${numInput('paspOverride', 'Direct PASP (optional)', a.paspOverride, 'mm Hg', posNum(res.calcPasp) ? `Auto: ${res.calcPasp}` : '> 35 abn', '1', '> 35')}
        </div>
      </section>
      <section id="afSecCard" class="rounded-xl border ${res.needSecondary ? 'border-[var(--warning)]' : 'border-[var(--border)]'} bg-[var(--card)] p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-sm font-semibold">Secondary AF Criteria (Used When 2 of 4 Primary Positive)</h2>
          <span id="afSecBadge" class="${res.needSecondary ? '' : 'hidden'} pill-abn text-xs px-2 py-0.5 rounded font-semibold">Required</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          ${numInput('lars', 'LA Reservoir Strain', a.lars, '%', 'e.g. 15', '0.5', '< 18%')}
          ${numInput('pvSD', 'Pulm Vein S/D Ratio', a.pvSD, '', 'e.g. 0.8', '0.05', '< 1.0')}
          ${numInput('bmi', 'Body Mass Index', a.bmi, 'kg/m²', 'e.g. 32', '0.1', '> 30')}
        </div>
        <div class="pt-3 border-t border-[var(--border)]">
          <div class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-2">Additional Table 7 Supportive AF Markers</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            ${numInput('ivrt', 'IVRT', a.ivrt, 'ms', '≤ 65', '1')}
            ${numInput('pvDDT', 'PV D-Wave DT', a.pvDDT, 'ms', '≤ 220', '1')}
            ${numInput('eVp', 'E/Vp Ratio', a.eVp, '', '≥ 1.4', '0.1')}
            ${numInput('peakAccel', 'Peak E Accel.', a.peakAccel, 'cm/s²', '≥ 1900', '10')}
          </div>
        </div>
      </section>
    </div>
    <div id="verdictRoot" class="lg:col-span-5 min-w-0"></div>
  </div>`;
}

function buildMACTabHtml(res) {
  const m = state.mac;
  return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-7 space-y-4 min-w-0">
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-4">
        <div class="flex items-center justify-between gap-2"><h2 class="text-sm font-semibold">Moderate or Severe MAC (Figure 4, p. 558)</h2>${unitToggleHtml(m.velocityUnit)}</div>
        <div id="mistypeBannerSlot"></div>
        <p class="text-xs text-[var(--muted-foreground)]">E/A &lt; 0.8 → Normal LAP · E/A &gt; 1.8 → Elevated LAP · E/A 0.8–1.8 → Use IVRT (≥ 80 ms Normal; &lt; 80 ms Elevated).</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${numInput('eVel', 'Mitral E Velocity', m.eVel, m.velocityUnit, m.velocityUnit === 'cm/s' ? 'e.g. 95' : 'e.g. 0.95')}
          ${numInput('aVel', 'Mitral A Velocity', m.aVel, m.velocityUnit, m.velocityUnit === 'cm/s' ? 'e.g. 80' : 'e.g. 0.80')}
          ${numInput('eaRatioOverride', 'Direct E/A Ratio', m.eaRatioOverride, '', posNum(res.derived.calcEA) ? `Auto: ${res.derived.calcEA}` : '0.8–1.8 → IVRT')}
          ${numInput('ivrt', 'IVRT', m.ivrt, 'ms', 'e.g. 75', '1', '< 80 ↑LAP')}
        </div>
      </section>
    </div>
    <div id="verdictRoot" class="lg:col-span-5 min-w-0"></div>
  </div>`;
}

function buildPHTabHtml(res) {
  const p = state.ph; const u = p.velocityUnit;
  return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-7 space-y-4 min-w-0">
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-4">
        <div class="flex items-center justify-between gap-2"><h2 class="text-sm font-semibold">Pulmonary Hypertension — Pre- vs Postcapillary LAP (Figure 6, p. 560)</h2>${unitToggleHtml(u)}</div>
        <div id="mistypeBannerSlot"></div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          ${numInput('eVel', 'Mitral E Velocity', p.eVel, u, u === 'cm/s' ? '≤ 50 cm/s' : '≤ 0.50 m/s')}
          ${numInput('aVel', 'Mitral A Velocity', p.aVel, u, u === 'cm/s' ? 'e.g. 70' : 'e.g. 0.70')}
          ${numInput('eaRatioOverride', 'Direct E/A Ratio', p.eaRatioOverride, '', posNum(res.derived.calcEA) ? `Auto: ${res.derived.calcEA}` : 'e.g. 1.2')}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--border)]">
          ${numInput('lars', 'LA Reservoir Strain (Primary Tiebreaker)', p.lars, '%', '>18% Norm / ≤18% ↑LAP', '0.5')}
          ${numInput('lavi', 'LAVi (Supportive)', p.lavi, 'mL/m²', '> 34 favors Group II', '0.5')}
          ${numInput('lateralEPrime', "Lateral e' Velocity", p.lateralEPrime, u, u === 'cm/s' ? 'e.g. 6.5' : 'e.g. 0.065')}
          ${numInput('lateralEEOverride', "Direct Lateral E/e' (If LARS N/A)", p.lateralEEOverride, '', posNum(res.derived.calcLatEE) ? `Auto: ${res.derived.calcLatEE}` : '<8 Norm / >13 ↑LAP')}
          <div>
            <label for="eReducedOverride" class="block text-xs font-medium mb-1">Annular e' Status (for E/A ≥ 2)</label>
            <select id="eReducedOverride" data-field="eReducedOverride" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
              <option value="" ${p.eReducedOverride === '' ? 'selected' : ''}>Auto from Lateral e' (≤ ${fmtVelCut(7, u)} ${u})</option>
              <option value="yes" ${p.eReducedOverride === 'yes' ? 'selected' : ''}>Reduced e'</option>
              <option value="no" ${p.eReducedOverride === 'no' ? 'selected' : ''}>Preserved e'</option>
            </select>
          </div>
        </div>
      </section>
    </div>
    <div id="verdictRoot" class="lg:col-span-5 min-w-0"></div>
  </div>`;
}

function buildHTXTabHtml(res) {
  const h = state.htx; const u = h.velocityUnit;
  return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-7 space-y-4 min-w-0">
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-4">
        <div class="flex items-center justify-between gap-2"><h2 class="text-sm font-semibold">Heart Transplant Recipients in Sinus Rhythm (Figure 5, p. 559)</h2>${unitToggleHtml(u)}</div>
        <div id="mistypeBannerSlot"></div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${numInput('eVel', 'Mitral E Velocity', h.eVel, u, u === 'cm/s' ? 'e.g. 90' : 'e.g. 0.90')}
          ${numInput('septalEPrime', "Septal e'", h.septalEPrime, u, u === 'cm/s' ? 'e.g. 8' : 'e.g. 0.08')}
          ${numInput('lateralEPrime', "Lateral e'", h.lateralEPrime, u, u === 'cm/s' ? 'e.g. 10' : 'e.g. 0.10')}
          ${numInput('avgEEOverride', "Direct Average E/e'", h.avgEEOverride, '', posNum(res.derived.calcAvgEE) ? `Auto: ${res.derived.calcAvgEE}` : '<7 Norm / >14 ↑LAP')}
          ${numInput('eSrIvr', 'E / SR_IVR (if feasible)', h.eSrIvr, 'cm', '≤ 200 Norm / > 200 ↑LAP', '1')}
          ${numInput('trVel', 'Peak TR Velocity (if SR_IVR N/A)', h.trVel, 'm/s', '≤ 2.8 Norm / > 2.8 ↑LAP', '0.1')}
        </div>
      </section>
    </div>
    <div id="verdictRoot" class="lg:col-span-5 min-w-0"></div>
  </div>`;
}

function buildConstrictionTabHtml() {
  const c = state.constriction; const u = c.velocityUnit;
  const yn = (id, label, val) => `<div><label for="${id}" class="block text-xs font-medium mb-1">${label}</label><select id="${id}" data-field="${id}" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs"><option value="" ${val === '' ? 'selected' : ''}>Select…</option><option value="yes" ${val === 'yes' ? 'selected' : ''}>Yes</option><option value="no" ${val === 'no' ? 'selected' : ''}>No</option></select></div>`;
  return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-7 space-y-4 min-w-0">
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-4">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-sm font-semibold">Pericardial Constriction vs. Restrictive Cardiomyopathy (Figure 7, p. 562)</h2>
          ${unitToggleHtml(u)}
        </div>
        <div id="mistypeBannerSlot"></div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${yn('eaGt08', 'Prerequisite: Mitral E/A > 0.8?', c.eaGt08)}
          ${yn('dilatedIVC', 'Prerequisite: Dilated IVC?', c.dilatedIVC)}
          ${yn('septalShift', 'Step 1 · Respirophasic Septal Motion?', c.septalShift)}
          ${numInput('medialEPrime', "Step 2 · Medial (Septal) e'", c.medialEPrime, u, u === 'cm/s' ? '>8 CP · 6-8 Mixed · <6 RCM' : '>0.08 CP · 0.06-0.08 · <0.06 RCM')}
          ${numInput('lateralEPrime', "Step 3 · Lateral e' (Annulus Reversus)", c.lateralEPrime, u, 'Medial > Lateral = Reversus')}
          ${yn('annulusReversus', 'Step 3 · Annulus Reversus Override', c.annulusReversus)}
          ${numInput('hvRevRatio', 'Step 4 · HV Expiratory Rev/Fwd Ratio', c.hvRevRatio, '', '≥ 0.8 = Definite CP', '0.05')}
          ${yn('svcAug', 'Inspiratory SVC Systolic Forward Augmentation?', c.svcAug)}
        </div>
      </section>
    </div>
    <div id="verdictRoot" class="lg:col-span-5 min-w-0"></div>
  </div>`;
}

function buildExerciseTabHtml() {
  const e = state.exercise;
  return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-7 space-y-4 min-w-0">
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-4">
        <h2 class="text-sm font-semibold">Diastolic Exercise Stress Echocardiography (Section 13, p. 556)</h2>
        <p class="text-xs text-[var(--muted-foreground)]">Definitely Abnormal: Avg E/e' ≥ 14 (or Septal ≥ 15) AND Peak TR ≥ 3.2 m/s (or PASP &gt; 50 mm Hg) · Likely HFpEF: E/e' ≥ 14 AND TR &gt; 2.8–3.2 m/s · Normal: E/e' &lt; 10 AND TR &lt; 2.8 m/s.</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${numInput('exAvgEE', "Exercise Average E/e'", e.exAvgEE, '', '≥ 14 abn / < 10 norm', '0.1')}
          ${numInput('exSeptalEE', "Exercise Septal E/e'", e.exSeptalEE, '', '≥ 15 abn / < 10 norm', '0.1')}
          ${numInput('exTRVel', 'Exercise Peak TR Velocity', e.exTRVel, 'm/s', '≥ 3.2 abn / < 2.8 norm', '0.1')}
          ${numInput('exPASP', 'Exercise PASP (optional)', e.exPASP, 'mm Hg', '> 50 prognostic cutoff', '1')}
        </div>
      </section>
    </div>
    <div id="verdictRoot" class="lg:col-span-5 min-w-0"></div>
  </div>`;
}

function buildHFpEFTabHtml() {
  const sub = state.hfSub;
  const hf = state.hfpef;
  const am = state.amyloid;

  const subToggle = `<div class="flex flex-wrap items-center justify-between gap-2">
    <div class="flex gap-1.5">
      <button type="button" data-hfsub="hfpef" class="hfsub-btn px-3 py-1 rounded-md text-xs font-medium border cursor-pointer ${sub === 'hfpef' ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--background)] text-[var(--foreground)] border-[var(--border)]'}">HFpEF Pathway (Fig. 9 &amp; H₂FPEF)</button>
      <button type="button" data-hfsub="amyloid" class="hfsub-btn px-3 py-1 rounded-md text-xs font-medium border cursor-pointer ${sub === 'amyloid' ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--background)] text-[var(--foreground)] border-[var(--border)]'}">Cardiac Amyloidosis (Sec. 15E)</button>
    </div>
    ${sub === 'hfpef' ? `<button type="button" id="syncSinusBtn" class="text-xs font-medium text-[var(--link)] hover:underline cursor-pointer">Sync from Sinus Rhythm</button>` : ''}
  </div>`;

  const body = sub === 'hfpef' ? `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
      ${numInput('lvef', 'LVEF', hf.lvef, '%', '≥ 50% for HFpEF', '1')}
      <div>
        <label for="restLapStatus" class="block text-xs font-medium mb-1">Resting LAP (Figure 3)</label>
        <select id="restLapStatus" data-field="restLapStatus" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
          <option value="unknown" ${hf.restLapStatus === 'unknown' ? 'selected' : ''}>Select…</option>
          <option value="elevated" ${hf.restLapStatus === 'elevated' ? 'selected' : ''}>Elevated LAP (Grade 2 or 3)</option>
          <option value="normal" ${hf.restLapStatus === 'normal' ? 'selected' : ''}>Normal LAP (Normal DF / Grade 1)</option>
          <option value="indeterminate" ${hf.restLapStatus === 'indeterminate' ? 'selected' : ''}>Indeterminate</option>
        </select>
      </div>
      <div>
        <label for="stressOrRhc" class="block text-xs font-medium mb-1">Diastolic Exercise Echo / RHC</label>
        <select id="stressOrRhc" data-field="stressOrRhc" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
          <option value="not_done" ${hf.stressOrRhc === 'not_done' ? 'selected' : ''}>Not performed yet</option>
          <option value="positive" ${hf.stressOrRhc === 'positive' ? 'selected' : ''}>Positive (Exercise ↑LVFP / PCWP ≥ 25)</option>
          <option value="negative" ${hf.stressOrRhc === 'negative' ? 'selected' : ''}>Negative</option>
        </select>
      </div>
      <div>
        <label for="npStatus" class="block text-xs font-medium mb-1">Natriuretic Peptides (BNP / NT-proBNP)</label>
        <select id="npStatus" data-field="npStatus" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
          <option value="unknown" ${hf.npStatus === 'unknown' ? 'selected' : ''}>Not checked</option>
          <option value="elevated" ${hf.npStatus === 'elevated' ? 'selected' : ''}>Elevated</option>
          <option value="normal" ${hf.npStatus === 'normal' ? 'selected' : ''}>Normal</option>
        </select>
      </div>
    </div>
    <div class="flex flex-wrap gap-x-5 gap-y-2 text-xs pt-1">
      <label class="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" data-field="hfSymptoms" ${hf.hfSymptoms ? 'checked' : ''} class="accent-[var(--primary)]" /><span>HF Symptoms / Signs (Dyspnea, Congestion)</span></label>
      <label class="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" data-field="ddPresent" ${hf.ddPresent ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Diastolic Dysfunction Present</span></label>
      <label class="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" data-field="structuralAbn" ${hf.structuralAbn ? 'checked' : ''} class="accent-[var(--primary)]" /><span>LVH or LAE (Table 8 ESC)</span></label>
    </div>

    <div class="pt-3 border-t border-[var(--border)] space-y-2.5">
      <div class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">H₂FPEF Probability Score (Section 16D · 0–9 pts)</div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        ${numInput('bmi', 'BMI', hf.bmi, 'kg/m²', '>30 (+2)', '0.1')}
        ${numInput('pasp', 'PASP', hf.pasp, 'mm Hg', '>35 (+1)', '1')}
        ${numInput('age', 'Age', hf.age, 'yr', '>60 (+1)', '1')}
        ${numInput('septalEE', "Septal E/e'", hf.septalEE, '', '>9 (+1)', '0.1')}
      </div>
      <div class="flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
        <label class="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" data-field="htnMeds2Plus" ${hf.htnMeds2Plus ? 'checked' : ''} class="accent-[var(--primary)]" /><span>≥ 2 Antihypertensive Meds (+1)</span></label>
        <label class="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" data-field="afHistory" ${hf.afHistory ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Paroxysmal / Persistent AF (+3)</span></label>
      </div>
    </div>

    <div class="pt-3 border-t border-[var(--border)] space-y-2">
      <div class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Table 9 Mimic Exclusion Checklist (Check if Present)</div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
        ${HFPEF_MIMICS.map((m) => `<label class="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" data-mimic="${esc(m)}" ${hf.mimics[m] ? 'checked' : ''} class="accent-[var(--primary)]" /><span>${esc(m)}</span></label>`).join('')}
      </div>
    </div>` : `
    <p class="text-xs text-[var(--muted-foreground)] pt-1">Quantitative cardiac amyloidosis red flags from Section 15E (p. 561). Enter strain as positive or negative percentages (absolute magnitudes used automatically).</p>
    <div class="space-y-3 pt-1">
      <div class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Relative Apical Longitudinal Strain [Apical ÷ (Mid + Basal) &gt; 1.0]</div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        ${numInput('apicalLS', 'Mean Apical LS', am.apicalLS, '%', 'e.g. -20')}
        ${numInput('midLS', 'Mean Mid LS', am.midLS, '%', 'e.g. -10')}
        ${numInput('basalLS', 'Mean Basal LS', am.basalLS, '%', 'e.g. -6')}
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
        ${numInput('sepApicalLS', '4Ch Septal Apical LS', am.sepApicalLS, '%', 'e.g. -19')}
        ${numInput('sepBasalLS', '4Ch Septal Basal LS', am.sepBasalLS, '%', 'Ratio > 2.1')}
        ${numInput('lvef', 'LVEF', am.lvef, '%', 'e.g. 56')}
        ${numInput('lvGLS', 'LV GLS', am.lvGLS, '%', 'EF/GLS > 4.1')}
      </div>
      <div class="pt-2 border-t border-[var(--border)] space-y-2">
        <div class="flex items-center justify-between gap-2">
          <div class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">"5-5-5" Mitral Annular TDI Sign (s', e', a' all &lt; ${fmtVelCut(5, am.velocityUnit)} ${am.velocityUnit})</div>
          ${unitToggleHtml(am.velocityUnit)}
        </div>
        <div id="mistypeBannerSlot"></div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          ${numInput('sPrime', "Annular s'", am.sPrime, am.velocityUnit, am.velocityUnit === 'cm/s' ? '< 5' : '< 0.05')}
          ${numInput('ePrime', "Annular e'", am.ePrime, am.velocityUnit, am.velocityUnit === 'cm/s' ? '< 5' : '< 0.05')}
          ${numInput('aPrime', "Annular a'", am.aPrime, am.velocityUnit, am.velocityUnit === 'cm/s' ? '< 5' : '< 0.05')}
        </div>
      </div>
    </div>`;

  return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-7 space-y-4 min-w-0">
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        ${subToggle}
        ${body}
      </section>
    </div>
    <div id="verdictRoot" class="lg:col-span-5 min-w-0"></div>
  </div>`;
}

function buildSpecialTabHtml() {
  const sub = state.specialSub; const sp = state.special;
  const subs = [['ms', 'Mitral Stenosis'], ['mr', 'Mitral Regurgitation'], ['teer', 'Post-TEER / IAS Shunt'], ['lvad', 'LVAD'], ['hcm', 'HCM'], ['rcm', 'Restrictive CM'], ['tachy', 'Sinus Tachycardia']];
  let fields = '';
  if (sub === 'ms') fields = `${numInput('ivrt', 'IVRT', sp.ivrt, 'ms', '< 60 ms*', '1')}${numInput('aVelMs', 'Mitral A Peak Velocity', sp.aVelMs, 'm/s', '> 1.5 m/s', '0.1')}${numInput('ivrtTe', "IVRT / T(E-e') Ratio", sp.ivrtTe, '', '< 4.2', '0.1')}`;
  else if (sub === 'mr') fields = `${numInput('ivrt', 'IVRT', sp.ivrt, 'ms', '< 60 ms*', '1')}${numInput('arMinusA', 'PV Ar − Mitral A', sp.arMinusA, 'ms', '≥ 30 ms', '1')}${numInput('ivrtTe', "IVRT / T(E-e') Ratio", sp.ivrtTe, '', '< 5.6 (<3 PCWP>15)', '0.1')}${numInput('avgEE', "Average E/e' (Depressed EF only)", sp.avgEE, '', '> 14', '0.1')}<div class="flex items-end pb-1.5"><label class="inline-flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" id="depressedEF" data-field="depressedEF" ${sp.depressedEF ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Depressed LVEF (&lt;50%)</span></label></div>`;
  else if (sub === 'teer') fields = `${numInput('iasVel', 'IAS Shunt Peak Velocity (CW)', sp.iasVel, 'm/s', '> 1.7 m/s ↑LAP', '0.1')}${numInput('rap', 'Estimated RAP', sp.rap, 'mm Hg', 'e.g. 8', '1')}`;
  else if (sub === 'lvad') fields = `${numInput('ea', 'Mitral E/A Ratio', sp.ea, '', '> 2.0', '0.1')}${numInput('rap', 'RAP', sp.rap, 'mm Hg', '> 10', '1')}${numInput('pasp', 'PASP', sp.pasp, 'mm Hg', '> 40', '1')}${numInput('avgEE', "Average E/e'", sp.avgEE, '', '> 14', '0.1')}${numInput('sepEE', "Septal E/e'", sp.sepEE, '', '≥ 15', '0.1')}${numInput('lavi', 'LAVi', sp.lavi, 'mL/m²', '> 33', '1')}<div><label for="iasPos" class="block text-xs font-medium mb-1">Interatrial Septum Position</label><select id="iasPos" data-field="iasPos" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs"><option value="neutral" ${sp.iasPos === 'neutral' ? 'selected' : ''}>Neutral (LAP ≈ RAP)</option><option value="right" ${sp.iasPos === 'right' ? 'selected' : ''}>Bulging Right (LAP ≈ RAP + 5)</option><option value="left" ${sp.iasPos === 'left' ? 'selected' : ''}>Bulging Left (LAP ≈ RAP − 5)</option></select></div>`;
  else if (sub === 'hcm') fields = `${numInput('avgEE', "Average E/e'", sp.avgEE, '', '> 14', '0.1')}${numInput('arMinusA', 'PV Ar − Mitral A', sp.arMinusA, 'ms', '≥ 30', '1')}${numInput('trVel', 'Peak TR Velocity', sp.trVel, 'm/s', '> 2.8', '0.1')}${numInput('lavi', 'LAVi', sp.lavi, 'mL/m²', '> 34', '1')}`;
  else if (sub === 'rcm') fields = `${numInput('avgEE', "Average E/e'", sp.avgEE, '', '> 14', '0.1')}${numInput('dt', 'Mitral Deceleration Time', sp.dt, 'ms', '< 140*', '1')}${numInput('ea', 'Mitral E/A Ratio', sp.ea, '', '> 2.5*', '0.1')}${numInput('ivrt', 'IVRT', sp.ivrt, 'ms', '< 50*', '1')}`;
  else fields = `${numInput('ivrt', 'IVRT', sp.ivrt, 'ms', '≤ 70 (79% spec)', '1')}${numInput('pvSFF', 'PV Systolic Filling Fraction', sp.pvSFF, '%', '≤ 40% (88% spec)', '1')}${numInput('avgEE', "Average E/e'", sp.avgEE, '', '> 14', '0.1')}`;

  return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-7 space-y-4 min-w-0">
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-4">
        <div class="flex flex-wrap gap-1.5">${subs.map(([k, lbl]) => `<button type="button" data-sub="${k}" class="sub-btn px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer ${sub === k ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--background)] text-[var(--foreground)] border-[var(--border)] hover:bg-[var(--secondary)]'}">${lbl}</button>`).join('')}</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${fields}</div>
      </section>
    </div>
    <div id="verdictRoot" class="lg:col-span-5 min-w-0"></div>
  </div>`;
}

function buildReferenceTabHtml() {
  return `<div class="space-y-4">
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
        <h2 class="text-sm font-semibold">Table 6 · Age-Adjusted Annular e' Cutoffs for Impaired LV Relaxation</h2>
        <div class="overflow-x-auto"><table class="w-full text-xs text-left border-collapse">
          <thead><tr class="border-b border-[var(--border)] text-[var(--muted-foreground)] whitespace-nowrap"><th class="py-2 pr-2 sm:pr-3 font-semibold">Parameter</th><th class="py-2 px-1.5 sm:px-3 font-semibold">20–39 y</th><th class="py-2 px-1.5 sm:px-3 font-semibold">40–65 y</th><th class="py-2 pl-1.5 sm:pl-3 font-semibold">&gt; 65 y</th></tr></thead>
          <tbody class="font-mono tabular-nums whitespace-nowrap">
            <tr class="border-b border-[var(--border)]"><td class="py-2 pr-2 sm:pr-3 font-sans">Septal e' (cm/s)</td><td class="py-2 px-1.5 sm:px-3">&lt; 7</td><td class="py-2 px-1.5 sm:px-3">&lt; 6</td><td class="py-2 pl-1.5 sm:pl-3">&lt; 6</td></tr>
            <tr class="border-b border-[var(--border)]"><td class="py-2 pr-2 sm:pr-3 font-sans">Lateral e' (cm/s)</td><td class="py-2 px-1.5 sm:px-3">&lt; 10</td><td class="py-2 px-1.5 sm:px-3">&lt; 8</td><td class="py-2 pl-1.5 sm:pl-3">&lt; 7</td></tr>
            <tr><td class="py-2 pr-2 sm:pr-3 font-sans">Average e' (cm/s)</td><td class="py-2 px-1.5 sm:px-3">&lt; 9</td><td class="py-2 px-1.5 sm:px-3">&lt; 7</td><td class="py-2 pl-1.5 sm:pl-3">&lt; 6.5</td></tr>
          </tbody>
        </table></div>
      </section>
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
        <h2 class="text-sm font-semibold">Figure 2 · Steps for Diagnosing LV Diastolic Dysfunction</h2>
        <div class="text-xs space-y-2 text-[var(--foreground)]">
          <div><strong>Step 1 (LV Relaxation):</strong> Septal e' ≤ 6, Lateral e' ≤ 7, or Average e' ≤ 6.5 cm/s (or age-adjusted Table 6 cutoffs).</div>
          <div><strong>Step 2 (LA/LV Remodeling &amp; ↑LAP):</strong> Average E/e' &gt; 14 · LARS ≤ 18% · E/A ≤ 0.8 (or age-adjusted) or ≥ 2 · LAVi &gt; 34 mL/m² (excluding athlete/anemia/AF/MV disease) · LVMI &gt; 95 g/m² (women) or &gt; 115 g/m² (men).</div>
          <div class="p-2.5 rounded-lg bg-[var(--background)] border border-[var(--border)]"><strong>Diagnosis Present If:</strong> Reduced e' + ≥ 1 Step 2 marker, <strong>OR</strong> Preserved e' + ≥ 2 Step 2 markers.</div>
        </div>
      </section>
    </div>
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
      <h2 class="text-sm font-semibold">Table 5 · Normal Reference Ranges by Age Category (5th – 95th Percentile)</h2>
      <div class="overflow-x-auto"><table class="w-full text-xs text-left border-collapse">
        <thead><tr class="border-b border-[var(--border)] text-[var(--muted-foreground)] whitespace-nowrap"><th class="py-2 pr-4 font-semibold">Diastolic Measure</th><th class="py-2 px-4 font-semibold">20–39 y</th><th class="py-2 px-4 font-semibold">40–60 y</th><th class="py-2 pl-4 font-semibold">60–80 y</th></tr></thead>
        <tbody class="font-mono tabular-nums whitespace-nowrap">${TABLE5_ROWS.map((r) => `<tr class="border-b border-[var(--border)] last:border-0"><td class="py-1.5 pr-4 font-sans font-medium">${r[0]}</td><td class="py-1.5 px-4">${r[1]}</td><td class="py-1.5 px-4">${r[2]}</td><td class="py-1.5 pl-4">${r[3]}</td></tr>`).join('')}</tbody>
      </table></div>
    </section>
  </div>`;
}

// ============================================================================
// NON-DESTRUCTIVE LIVE UPDATE ENGINE & EVENT BINDINGS
// ============================================================================
function updateTabButtons() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const active = btn.dataset.tab === state.tab;
    btn.className = `tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${active ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--card)] text-[var(--foreground)] border-[var(--border)] hover:bg-[var(--secondary)]'}`;
  });
}

async function copyCurrentReport() {
  const txt = document.getElementById('reportPreview')?.textContent || '';
  if (!txt) return;
  let copied = false;
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(txt); copied = true; } } catch (_) {}
  if (!copied) {
    try {
      const ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      copied = document.execCommand('copy'); document.body.removeChild(ta);
    } catch (_) {}
  }
  const btn = document.getElementById('copyReportBtn');
  if (btn) { btn.textContent = copied ? 'Copied ✓' : 'Select & Copy'; setTimeout(() => { if (btn) btn.textContent = 'Copy'; }, 1600); }
}

function bindVerdictControls() {
  const copyBtn = document.getElementById('copyReportBtn');
  if (copyBtn) copyBtn.addEventListener('click', copyCurrentReport);
  document.querySelectorAll('.rstyle-btn').forEach((btn) => {
    btn.addEventListener('click', () => { state.reportStyle = btn.dataset.rstyle; updateLiveOutputs(); });
  });
}

function getSvgForTab(res) {
  if (state.tab === 'sinus') return renderSinusSVG(res);
  if (state.tab === 'af') return renderAFSVG(res);
  if (state.tab === 'mac') return renderMACSVG(res);
  if (state.tab === 'ph') return renderPHSVG(res);
  if (state.tab === 'htx') return renderHTXSVG(res);
  if (state.tab === 'constriction') return renderConstrictionSVG(res);
  if (state.tab === 'hfpef' && state.hfSub === 'hfpef') return renderHFpEFSVG(res);
  return '';
}

function updateLiveOutputs() {
  const res = computeCurrentResult();
  if (!res) return;

  const verdictRoot = document.getElementById('verdictRoot');
  if (verdictRoot) {
    verdictRoot.innerHTML = renderVerdictPanel(res, getSvgForTab(res));
    bindVerdictControls();
  }

  // Mistype guardrail banner with 1-click convert
  const mistypeSlot = document.getElementById('mistypeBannerSlot');
  if (mistypeSlot) {
    mistypeSlot.innerHTML = renderMistypeBanner(res.mistypes);
    mistypeSlot.querySelectorAll('.fix-mistype-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bucket = getActiveStateBucket();
        if (!bucket) return;
        bucket[btn.dataset.fixField] = btn.dataset.fixVal;
        const inp = document.getElementById(btn.dataset.fixField);
        if (inp) inp.value = btn.dataset.fixVal;
        updateLiveOutputs();
      });
    });
  }

  if (state.tab === 'sinus') {
    const d = res.derived;
    const chipEA = document.getElementById('chip_ea');
    if (chipEA) chipEA.innerHTML = posNum(d.eaRatio) ? `<span class="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">E/A = ${d.eaRatio}</span>` : (res.needEA ? `<span class="pill-abn text-xs px-2 py-0.5 rounded font-medium">E/A needed</span>` : '');
    const chipEP = document.getElementById('chip_eprime');
    if (chipEP) {
      const chips = [];
      if (state.sinus.lateralOnlyMode) { if (posNum(d.lateralEE)) chips.push(`Lat E/e' = ${d.lateralEE}`); }
      else {
        if (posNum(d.avgEPrime)) chips.push(`Avg e' = ${fmtVelVal(d.avgEPrime, state.sinus.velocityUnit, 2)} ${state.sinus.velocityUnit}`);
        if (posNum(d.avgEE)) chips.push(`Avg E/e' = ${d.avgEE}`);
        else if (posNum(d.septalEE)) chips.push(`Sep E/e' = ${d.septalEE}`);
        else if (posNum(d.lateralEE)) chips.push(`Lat E/e' = ${d.lateralEE}`);
      }
      chipEP.innerHTML = chips.map((c) => `<span class="px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">${esc(c)}</span>`).join('');
    }
    const chipPASP = document.getElementById('chip_pasp');
    if (chipPASP) chipPASP.innerHTML = posNum(d.pasp) ? `<span class="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">PASP = ${d.pasp} mm Hg</span>` : '';

    const cut = AGE_E_PRIME_CUTOFFS[res.ageGroup] || AGE_E_PRIME_CUTOFFS.standard;
    const hSep = document.getElementById('hint_septalEPrime'); if (hSep) hSep.textContent = `${cut.opSym} ${fmtVelCut(cut.septal, state.sinus.velocityUnit)}`;
    const hLat = document.getElementById('hint_lateralEPrime'); if (hLat) hLat.textContent = `${cut.opSym} ${fmtVelCut(cut.lateral, state.sinus.velocityUnit)}`;

    const setPh = (id, ph) => { const el = document.getElementById(id); if (el) el.placeholder = ph; };
    setPh('eaRatioOverride', posNum(d.calcEA) ? `Auto: ${d.calcEA}` : 'e.g. 1.2');
    setPh('avgEEOverride', posNum(d.calcAvgEE) ? `Auto: ${d.calcAvgEE}` : '≥ 14 abn');
    setPh('lateralEEOverride', posNum(d.calcLatEE) ? `Auto: ${d.calcLatEE}` : '≥ 13 abn');
    setPh('paspOverride', posNum(d.calcPasp) ? `Auto: ${d.calcPasp}` : '≥ 35 abn');

    const open = isStep2Open(res);
    const step2Card = document.getElementById('step2Card');
    if (step2Card) { step2Card.classList.toggle('border-[var(--warning)]', res.needSecondary); step2Card.classList.toggle('border-[var(--border)]', !res.needSecondary); }
    document.getElementById('step2ReqBadge')?.classList.toggle('hidden', !res.needSecondary);
    document.getElementById('step2Body')?.classList.toggle('hidden', !open);
    document.getElementById('step2CollapsedNote')?.classList.toggle('hidden', open);
    const step2Btn = document.getElementById('toggleStep2Btn');
    if (step2Btn) step2Btn.textContent = open ? 'Collapse' : 'Expand';
  } else if (state.tab === 'af') {
    const sepOvr = document.getElementById('septalEEOverride'); if (sepOvr) sepOvr.placeholder = posNum(res.calcSepEE) ? `Auto: ${res.calcSepEE}` : '> 11 abn';
    const paspOvr = document.getElementById('paspOverride'); if (paspOvr) paspOvr.placeholder = posNum(res.calcPasp) ? `Auto: ${res.calcPasp}` : '> 35 abn';
    const afCard = document.getElementById('afSecCard');
    if (afCard) { afCard.classList.toggle('border-[var(--warning)]', res.needSecondary); afCard.classList.toggle('border-[var(--border)]', !res.needSecondary); }
    document.getElementById('afSecBadge')?.classList.toggle('hidden', !res.needSecondary);
  } else if (state.tab === 'mac' || state.tab === 'ph') {
    const eaOvr = document.getElementById('eaRatioOverride');
    if (eaOvr && res.derived) eaOvr.placeholder = posNum(res.derived.calcEA) ? `Auto: ${res.derived.calcEA}` : (state.tab === 'mac' ? '0.8–1.8 → IVRT' : 'e.g. 1.2');
    const latOvr = document.getElementById('lateralEEOverride');
    if (latOvr && res.derived) latOvr.placeholder = posNum(res.derived.calcLatEE) ? `Auto: ${res.derived.calcLatEE}` : '<8 Norm / >13 ↑LAP';
  } else if (state.tab === 'htx') {
    const avgOvr = document.getElementById('avgEEOverride');
    if (avgOvr && res.derived) avgOvr.placeholder = posNum(res.derived.calcAvgEE) ? `Auto: ${res.derived.calcAvgEE}` : '<7 Norm / >14 ↑LAP';
  }
}

function convertVelocities(bucket, fromUnit, toUnit) {
  if (!bucket || fromUnit === toUnit) return;
  const factor = toUnit === 'm/s' ? 0.01 : 100;
  const decimals = toUnit === 'm/s' ? 4 : 2;
  for (const key of ['eVel', 'aVel', 'septalEPrime', 'lateralEPrime', 'medialEPrime', 'lWaveVel', 'sPrime', 'ePrime', 'aPrime']) {
    if (bucket[key] !== undefined && bucket[key] !== '') {
      const n = Number(bucket[key]);
      if (Number.isFinite(n) && n > 0) bucket[key] = String(round(n * factor, decimals));
    }
  }
}

function getActiveStateBucket() {
  if (state.tab === 'hfpef') return state.hfSub === 'amyloid' ? state.amyloid : state.hfpef;
  return state[state.tab];
}

function syncSinusToHFpEF() {
  const s = state.sinus;
  const sr = gradeSinusRhythm(buildSinusInput(s));
  const hf = state.hfpef;
  if (s.symptomatic) hf.hfSymptoms = true;
  if (s.patientAge !== '') hf.age = String(s.patientAge);
  if (posNum(sr.derived.pasp)) hf.pasp = String(sr.derived.pasp);
  if (posNum(sr.derived.septalEE)) hf.septalEE = String(sr.derived.septalEE);
  if (sr.lapStatus.includes('Elevated')) { hf.restLapStatus = 'elevated'; hf.ddPresent = true; }
  else if (sr.lapStatus.startsWith('Normal')) { hf.restLapStatus = 'normal'; hf.ddPresent = sr.grade.startsWith('Grade 1') || sr.fig2.present; }
  else if (sr.severity === 'indeterminate') { hf.restLapStatus = 'indeterminate'; }
  if (sr.fig2?.markers?.some((m) => m.includes('LVMI') || m.includes('LAVi'))) {
    hf.structuralAbn = true;
  }
  mountTab();
}

function mountTab() {
  updateTabButtons();
  const root = document.getElementById('appRoot');
  const res = computeCurrentResult();
  if (state.tab === 'sinus') root.innerHTML = buildSinusTabHtml(res);
  else if (state.tab === 'af') root.innerHTML = buildAFTabHtml(res);
  else if (state.tab === 'mac') root.innerHTML = buildMACTabHtml(res);
  else if (state.tab === 'ph') root.innerHTML = buildPHTabHtml(res);
  else if (state.tab === 'htx') root.innerHTML = buildHTXTabHtml(res);
  else if (state.tab === 'constriction') root.innerHTML = buildConstrictionTabHtml();
  else if (state.tab === 'exercise') root.innerHTML = buildExerciseTabHtml();
  else if (state.tab === 'hfpef') root.innerHTML = buildHFpEFTabHtml();
  else if (state.tab === 'special') root.innerHTML = buildSpecialTabHtml();
  else root.innerHTML = buildReferenceTabHtml();

  bindFormHandlers();
  updateLiveOutputs();
}

function bindFormHandlers() {
  const bucket = getActiveStateBucket();
  document.querySelectorAll('[data-field]').forEach((el) => {
    const handler = (ev) => {
      const f = ev.target.dataset.field;
      if (!bucket) return;
      bucket[f] = ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value;
      if (ev.target.dataset.remount === '1') mountTab();
      else updateLiveOutputs();
    };
    el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input', handler);
  });

  document.querySelectorAll('[data-nested]').forEach((el) => {
    el.addEventListener('change', (ev) => {
      const [grp, key] = ev.target.dataset.nested.split('.');
      if (bucket && bucket[grp]) bucket[grp][key] = ev.target.checked;
      if (ev.target.dataset.remount === '1') mountTab();
      else updateLiveOutputs();
    });
  });

  document.querySelectorAll('[data-mimic]').forEach((el) => {
    el.addEventListener('change', (ev) => {
      state.hfpef.mimics[ev.target.dataset.mimic] = ev.target.checked;
      updateLiveOutputs();
    });
  });

  document.querySelectorAll('.unit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!bucket) return;
      const next = btn.dataset.unit;
      if (bucket.velocityUnit !== next) {
        convertVelocities(bucket, bucket.velocityUnit, next);
        bucket.velocityUnit = next;
        mountTab();
      }
    });
  });

  document.querySelectorAll('.sub-btn').forEach((btn) => {
    btn.addEventListener('click', () => { state.specialSub = btn.dataset.sub; mountTab(); });
  });

  document.querySelectorAll('.hfsub-btn').forEach((btn) => {
    btn.addEventListener('click', () => { state.hfSub = btn.dataset.hfsub; mountTab(); });
  });

  document.getElementById('syncSinusBtn')?.addEventListener('click', syncSinusToHFpEF);

  document.getElementById('toggleStep2Btn')?.addEventListener('click', () => {
    state.step2Pref = !isStep2Open(computeCurrentResult());
    updateLiveOutputs();
  });

  document.getElementById('toggleGuardsBtn')?.addEventListener('click', () => {
    const d = document.getElementById('guardsDrawer');
    if (!d) return;
    const isOpen = !d.classList.contains('hidden');
    state.guardsPref = !isOpen;
    d.classList.toggle('hidden', isOpen);
    const btn = document.getElementById('toggleGuardsBtn');
    if (btn) {
      btn.textContent = btn.textContent.replace(/[▾▴]\s*$/, '').trimEnd() + ' ' + (!isOpen ? '▴' : '▾');
    }
  });
}

let scanFeedbackTimer = null;

function openDiastolicScanner(container, initialFile) {
  const byId = (id) => container.querySelector('#' + id);
  openPhotoScanner({
    moduleId: 'diastolic',
    title: 'Scan Echo Measurements',
    initialFile,
    context: () => {
      const targetBucket = state.tab === 'reference' ? state.sinus : getActiveStateBucket();
      return {
        activeTab: state.tab,
        hfSub: state.hfSub,
        specialSub: state.specialSub,
        velocityUnit: targetBucket?.velocityUnit || 'cm/s',
      };
    },
    onApply(fields) {
      const targetTab = state.tab === 'reference' ? 'sinus' : state.tab;
      if (state.tab !== targetTab) state.tab = targetTab;
      const bucket = getActiveStateBucket();
      if (!bucket) return;
      let applied = 0;
      for (const [k, v] of Object.entries(fields)) {
        if (k in bucket) {
          bucket[k] = typeof bucket[k] === 'boolean' ? Boolean(v) : String(v);
          applied++;
        }
      }
      if (fields.patientAge && targetTab === 'sinus' && bucket.ageCutoffMode === 'standard') {
        bucket.ageCutoffMode = 'auto';
      }
      const ps = byId('presetSelect');
      if (ps) ps.value = '';
      const sf = byId('scanFeedback');
      if (sf && applied > 0) {
        if (scanFeedbackTimer) clearTimeout(scanFeedbackTimer);
        sf.className = 'pill-norm inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium';
        sf.textContent = `✓ Populated ${applied} ${applied === 1 ? 'value' : 'values'} from photo scan`;
        scanFeedbackTimer = setTimeout(() => { if (sf) sf.className = 'hidden'; }, 4500);
      }
      mountTab();
    },
  });
}

function bindModuleChrome(container) {
  const byId = (id) => container.querySelector('#' + id);

  byId('scanPhotoBtn')?.addEventListener('click', () => openDiastolicScanner(container));

  byId('togglePasteBtn')?.addEventListener('click', () => {
    const bar = byId('quickPasteBar');
    if (!bar) return;
    bar.classList.toggle('hidden');
    if (!bar.classList.contains('hidden')) byId('quickPasteInput')?.focus();
  });

  byId('pasteExampleBtn')?.addEventListener('click', () => {
    const inp = byId('quickPasteInput');
    if (inp) inp.value = "Age 68, E 0.96 m/s, A 72, sep e' 5.0, lat e' 6.6, TR 2.4, RAP 5, LARS 15%, LAVi 38, IVRT 68, Ar-A 35";
  });

  function runQuickPaste() {
    const raw = byId('quickPasteInput')?.value || '';
    const targetTab = ['sinus', 'af', 'mac', 'ph', 'htx'].includes(state.tab) ? state.tab : 'sinus';
    if (state.tab !== targetTab) state.tab = targetTab;
    const bucket = state[targetTab];
    const { fields, matched } = parseQuickMeasurements(raw, bucket.velocityUnit || 'cm/s');
    const fb = byId('pasteFeedback');
    if (matched.length === 0) {
      if (fb) fb.innerHTML = '<span class="pill-warn px-2 py-0.5 rounded">No recognized measurements found</span>';
      return;
    }
    for (const [k, v] of Object.entries(fields)) {
      if (k in bucket) bucket[k] = String(v);
    }
    if (fields.patientAge && targetTab === 'sinus' && bucket.ageCutoffMode === 'standard') bucket.ageCutoffMode = 'auto';
    const ps = byId('presetSelect');
    if (ps) ps.value = '';
    if (fb) fb.innerHTML = matched.map((m) => `<span class="pill-norm px-2 py-0.5 rounded font-mono">✓ ${esc(m)}</span>`).join('');
    mountTab();
  }

  byId('parsePasteBtn')?.addEventListener('click', runQuickPaste);
  byId('quickPasteInput')?.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { ev.preventDefault(); runQuickPaste(); }
  });

  container.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tab = btn.dataset.tab;
      const ps = byId('presetSelect');
      if (ps) ps.value = '';
      mountTab();
    });
  });

  byId('clearBtn')?.addEventListener('click', resetActiveTab);

  byId('presetSelect')?.addEventListener('change', (ev) => {
    const key = ev.target.value;
    if (!key || !PRESETS[key]) return;
    const p = PRESETS[key];
    const curStyle = state.reportStyle;
    state = DEFAULT_STATE();
    state.tab = p.tab;
    state.reportStyle = curStyle;
    if (p.hfSub) state.hfSub = p.hfSub;
    if (p.step2Pref !== undefined) state.step2Pref = p.step2Pref;
    const bucketKey = p.tab === 'hfpef' && p.hfSub === 'amyloid' ? 'amyloid' : p.tab;
    if (p[bucketKey]) Object.assign(state[bucketKey], p[bucketKey]);
    mountTab();
  });
}

function resetActiveTab() {
  const curTab = state.tab;
  const curStyle = state.reportStyle;
  const curSpecialSub = state.specialSub;
  const curHfSub = state.hfSub;
  state = DEFAULT_STATE();
  state.tab = curTab;
  state.reportStyle = curStyle;
  state.specialSub = curSpecialSub;
  state.hfSub = curHfSub;
  const ps = document.getElementById('presetSelect');
  if (ps) ps.value = '';
  const fb = document.getElementById('pasteFeedback');
  if (fb) fb.innerHTML = '';
  mountTab();
}

export const diastolicModule = {
  id: 'diastolic',
  title: 'LV Diastolic Function & HFpEF',
  shortTitle: 'Diastolic Function',
  category: 'Echocardiography',
  badge: 'ASE 2025',
  guidelineRef: '2025 ASE Diastolic Guidelines',
  subtitle: 'Unified EF-independent resting LAP grading, AF/MAC/PH/HTX/Constriction pathways, Exercise Echo, HFpEF & H₂FPEF, Cardiac Amyloidosis, and Table 5–6 references.',
  highlights: ['10 Clinical Pathways', '7 Live SVG Flowcharts', 'Quick-Paste Parser', 'Age Percentiles'],
  tags: ['diastolic', 'lap', 'hfpef', 'h2fpef', 'amyloid', 'af', 'mac', 'ph', 'constriction', 'echo', 'ase'],
  iconSvg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.3l7.8-7.8 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
  mount(container) {
    container.innerHTML = TEMPLATE_HTML;
    bindModuleChrome(container);
    mountTab();
    return {
      unmount() {
        if (scanFeedbackTimer) clearTimeout(scanFeedbackTimer);
        closePhotoScanner();
        container.innerHTML = '';
      },
      copyReport() {
        return copyCurrentReport();
      },
      reset() {
        resetActiveTab();
      },
      openScanner(initialFile) {
        openDiastolicScanner(container, initialFile);
      },
    };
  },
};
