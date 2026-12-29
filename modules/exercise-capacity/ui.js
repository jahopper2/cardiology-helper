/**
 * Cardiology Helper — Module 2: Exercise Capacity Interactive UI
 * Non-destructive mountTab() / updateLiveOutputs() architecture.
 */

import {
  BRUCE_STAGES,
  MOD_BRUCE_STAGES,
  NAUGHTON_STAGES,
  DASI_ITEMS,
  gradeExerciseCapacity,
  gradeDASI,
  parseExerciseQuickPaste,
} from './engine.js';
import {
  posNum,
  numVal,
  esc,
  numInput,
  statusPill,
  copyTextWithFeedback,
} from '../../shared/utils.js';
import { openPhotoScanner, closePhotoScanner } from '../../shared/photo-scanner.js';
let exScanFeedbackTimer = null;

const DEFAULT_STATE = () => ({
  subTab: 'stress', // 'stress' | 'dasi' | 'reference'
  reportStyle: 'full', // 'concise' | 'full' | 'teaching'
  stress: {
    age: '',
    sex: 'male',
    protocol: 'bruce',
    duration: '',
    speed: '',
    speedUnit: 'mph',
    gradePct: '',
    gait: 'auto',
    watts: '',
    weight: '',
    weightUnit: 'kg',
    directMets: '',
    onBetaBlocker: false,
    mphrMode: 'auto_sex',
    recoveryMode: 'upright_cooldown',
    restHR: '',
    peakHR: '',
    hrRec1: '',
    hrRec2: '',
    restSBP: '',
    restDBP: '',
    peakSBP: '',
    peakDBP: '',
    stDeviationMm: '',
    anginaIndex: '',
  },
  dasi: {
    d1: true, d2: true, d3: true, d4: false, d5: false, d6: true,
    d7: false, d8: false, d9: false, d10: false, d11: false, d12: false,
  },
});

const PRESETS = {
  excellent_male: {
    subTab: 'stress',
    stress: {
      age: '52', sex: 'male', protocol: 'bruce', duration: '10:30',
      onBetaBlocker: false, mphrMode: 'auto_sex', recoveryMode: 'upright_cooldown',
      restHR: '64', peakHR: '162', hrRec1: '134', hrRec2: '112',
      restSBP: '124', restDBP: '78', peakSBP: '176', peakDBP: '82',
      stDeviationMm: '0', anginaIndex: '0',
    },
  },
  reduced_female_ci: {
    subTab: 'stress',
    stress: {
      age: '66', sex: 'female', protocol: 'mod_bruce', duration: '8:30',
      onBetaBlocker: false, mphrMode: 'auto_sex', recoveryMode: 'upright_cooldown',
      restHR: '72', peakHR: '118', hrRec1: '109', hrRec2: '',
      restSBP: '132', restDBP: '80', peakSBP: '164', peakDBP: '86',
      stDeviationMm: '0.5', anginaIndex: '0',
    },
  },
  high_risk_dts: {
    subTab: 'stress',
    stress: {
      age: '68', sex: 'male', protocol: 'bruce', duration: '4:30',
      onBetaBlocker: true, mphrMode: 'auto_sex', recoveryMode: 'supine_immediate',
      restHR: '62', peakHR: '114', hrRec1: '102', hrRec2: '',
      restSBP: '136', restDBP: '82', peakSBP: '122', peakDBP: '78',
      stDeviationMm: '2.5', anginaIndex: '2',
    },
  },
  hypertensive_bb: {
    subTab: 'stress',
    stress: {
      age: '59', sex: 'female', protocol: 'bruce', duration: '7:00',
      onBetaBlocker: true, mphrMode: 'auto_sex', recoveryMode: 'upright_cooldown',
      restHR: '58', peakHR: '124', hrRec1: '104', hrRec2: '90',
      restSBP: '138', restDBP: '84', peakSBP: '204', peakDBP: '96',
      stDeviationMm: '0', anginaIndex: '0',
    },
  },
  cycle_ergometer: {
    subTab: 'stress',
    stress: {
      age: '48', sex: 'male', protocol: 'cycle', watts: '175', weight: '80', weightUnit: 'kg',
      onBetaBlocker: false, mphrMode: 'auto_sex', recoveryMode: 'upright_cooldown',
      restHR: '66', peakHR: '158', hrRec1: '136', hrRec2: '',
      restSBP: '122', restDBP: '76', peakSBP: '178', peakDBP: '84',
      stDeviationMm: '0', anginaIndex: '0',
    },
  },
  dasi_periop: {
    subTab: 'dasi',
    dasi: {
      d1: true, d2: true, d3: true, d4: true, d5: false, d6: true,
      d7: true, d8: false, d9: true, d10: false, d11: false, d12: false,
    },
  },
};

let state = DEFAULT_STATE();
let rootEl = null;

function byId(id) {
  return rootEl ? rootEl.querySelector('#' + id) : null;
}

function computeCurrentResult() {
  if (state.subTab === 'dasi') {
    return gradeDASI(state.dasi);
  }
  if (state.subTab === 'stress') {
    const s = state.stress;
    return gradeExerciseCapacity({
      age: numVal(s.age),
      sex: s.sex,
      protocol: s.protocol,
      duration: s.duration,
      speed: numVal(s.speed),
      speedUnit: s.speedUnit,
      gradePct: numVal(s.gradePct),
      gait: s.gait,
      watts: numVal(s.watts),
      weight: numVal(s.weight),
      weightUnit: s.weightUnit,
      directMets: numVal(s.directMets),
      onBetaBlocker: s.onBetaBlocker,
      mphrMode: s.mphrMode,
      recoveryMode: s.recoveryMode,
      restHR: numVal(s.restHR),
      peakHR: numVal(s.peakHR),
      hrRec1: numVal(s.hrRec1),
      hrRec2: numVal(s.hrRec2),
      restSBP: numVal(s.restSBP),
      restDBP: numVal(s.restDBP),
      peakSBP: numVal(s.peakSBP),
      peakDBP: numVal(s.peakDBP),
      stDeviationMm: numVal(s.stDeviationMm),
      anginaIndex: s.anginaIndex === '' ? null : Number(s.anginaIndex),
      reportStyle: state.reportStyle,
    });
  }
  return null;
}

function renderCapacityGauge(res) {
  if (!posNum(res.achievedMets)) return '';
  const hasPct = posNum(res.pctPredictedMets);
  const pctClamped = hasPct ? Math.max(3, Math.min(97, (res.pctPredictedMets / 140) * 100)) : null;
  const capSev = res.capacitySeverity || res.severity;
  const dotColor = capSev === 'grade3' ? 'var(--error)' : capSev === 'grade2' || capSev === 'grade1' ? 'var(--warning)' : 'var(--success)';

  const dtsBlock = res.dts !== null ? (() => {
    // Map DTS [-20 .. +15] to [3% .. 97%]
    const dtsPct = Math.max(3, Math.min(97, ((res.dts + 20) / 35) * 100));
    const dtsColor = res.dtsStatus === 'abnormal' ? 'var(--error)' : res.dtsStatus === 'warn' ? 'var(--warning)' : 'var(--success)';
    return `<div class="pt-3 border-t border-[var(--border)] space-y-1.5">
      <div class="flex items-center justify-between gap-2 text-xs">
        <span class="font-medium text-[var(--foreground)]">Duke Treadmill Score: <span class="font-mono font-semibold">${res.dts >= 0 ? '+' : ''}${res.dts}</span></span>
        <span class="font-mono font-semibold" style="color:${dtsColor}">${esc(res.dtsRisk.split(' (')[0])}</span>
      </div>
      <div class="relative h-2.5 rounded-full overflow-hidden flex bg-[var(--secondary)]">
        <div style="width:25.7%; background:color-mix(in srgb, var(--error) 35%, transparent)" title="High Risk (≤ -11)"></div>
        <div style="width:45.7%; background:color-mix(in srgb, var(--warning) 35%, transparent)" title="Intermediate (-10 to +4)"></div>
        <div style="width:28.6%; background:color-mix(in srgb, var(--success) 35%, transparent)" title="Low Risk (≥ +5)"></div>
        <div class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-[var(--card)]" style="left:${dtsPct}%; background:${dtsColor}"></div>
      </div>
      <div class="flex justify-between text-xs font-mono text-[var(--muted-foreground)]">
        <span>High ≤−11</span><span>Interm −10..+4</span><span>Low ≥+5</span>
      </div>
    </div>`;
  })() : '';

  return `<section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
    <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Prognostic Gauges</h3>
    <div class="grid grid-cols-3 gap-2 text-center">
      <div class="p-2 rounded-lg bg-[var(--background)] border border-[var(--border)]">
        <div class="text-xs text-[var(--muted-foreground)]">Achieved (METs)</div>
        <div class="text-base font-bold font-mono tabular-nums text-[var(--foreground)]">${res.achievedMets}</div>
      </div>
      <div class="p-2 rounded-lg bg-[var(--background)] border border-[var(--border)]">
        <div class="text-xs text-[var(--muted-foreground)]">VO₂ (mL/kg/min)</div>
        <div class="text-base font-bold font-mono tabular-nums text-[var(--foreground)]">${res.estVO2}</div>
      </div>
      <div class="p-2 rounded-lg bg-[var(--background)] border border-[var(--border)]">
        <div class="text-xs text-[var(--muted-foreground)]">% Predicted</div>
        <div class="text-base font-bold font-mono tabular-nums" style="color:${hasPct ? dotColor : 'var(--muted-foreground)'}">${hasPct ? `${res.pctPredictedMets}%` : '—'}</div>
      </div>
    </div>
    ${hasPct ? `<div class="space-y-1.5">
      <div class="flex items-center justify-between text-xs">
        <span class="text-[var(--muted-foreground)]">Predicted: <span class="font-mono text-[var(--foreground)]">${res.predictedMets} METs</span></span>
        <span class="font-mono font-semibold" style="color:${dotColor}">${res.pctPredictedMets}% predicted</span>
      </div>
      <div class="relative h-2.5 rounded-full overflow-hidden flex bg-[var(--secondary)]">
        <div style="width:60.7%; background:color-mix(in srgb, var(--warning) 30%, transparent)" title="Reduced (< 85%)"></div>
        <div style="width:10.7%; background:color-mix(in srgb, var(--primary) 28%, transparent)" title="Normal (85–99%)"></div>
        <div style="width:28.6%; background:color-mix(in srgb, var(--success) 34%, transparent)" title="Preserved (≥ 100%)"></div>
        <div class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-[var(--card)]" style="left:${pctClamped}%; background:${dotColor}"></div>
      </div>
      <div class="flex flex-wrap justify-between gap-1 text-xs font-mono text-[var(--muted-foreground)]">
        <span>&lt;85% Reduced</span><span>85–99% Normal</span><span>≥100% Preserved</span>
      </div>
    </div>` : ''}
    ${dtsBlock}
  </section>`;
}

function renderStressVerdict(res) {
  const sevClass = `sev-${res.severity || 'neutral'}`;
  const badgeText = res.highRiskEscalated
    ? 'High Risk'
    : {
        normal: 'Preserved / Normal',
        grade1: 'Mildly Reduced',
        grade2: 'Reduced',
        grade3: 'Severe',
        neutral: 'Pending',
      }[res.severity || 'neutral'];
  const style = state.reportStyle;

  return `<div class="space-y-4">
    <section class="rounded-xl border p-4 ${sevClass}">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-xs font-semibold uppercase tracking-wider opacity-80">${esc(res.branchLabel)}</div>
          <h2 class="text-lg font-bold tracking-tight mt-0.5 text-[var(--foreground)]">${esc(res.verdictTitle || res.functionalClass)}</h2>
          ${posNum(res.achievedMets) ? `<div class="text-xs font-medium mt-1 text-[var(--foreground)] opacity-90 font-mono">
            ${res.achievedMets} METs${posNum(res.pctPredictedMets) ? ` · ${res.pctPredictedMets}% Predicted` : ''}${res.rpp ? ` · RPP ${res.rpp.toLocaleString()}` : ''}
          </div>` : ''}
        </div>
        <span class="shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold border border-current whitespace-nowrap">${badgeText}</span>
      </div>
      <p class="mt-3 pt-3 border-t border-current/20 text-xs leading-relaxed text-[var(--foreground)]">${esc(res.recommendation)}</p>
    </section>

    ${renderCapacityGauge(res)}

    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
      <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Stress Test Domain Evaluation</h3>
      <div class="space-y-2">
        ${res.criteria.map((c) => `
          <div class="flex flex-nowrap items-start justify-between gap-3 text-xs py-1.5 border-b border-[var(--border)] last:border-0">
            <div class="min-w-0">
              <div class="font-medium text-[var(--foreground)]">${esc(c.name)}</div>
              <div class="text-[var(--muted-foreground)] font-mono tabular-nums break-words">${esc(c.detail)}</div>
            </div>
            ${statusPill(c.status, c.status === 'abnormal' ? 'Abnormal' : c.status === 'warn' ? 'Borderline' : c.status === 'normal' ? 'Normal' : 'Pending')}
          </div>`).join('')}
      </div>
    </section>

    ${(res.cautions?.length || res.notes?.length) ? `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2">
      <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Clinical Notes &amp; Red Flags</h3>
      ${(res.cautions || []).map((c) => `<div class="text-xs text-[var(--error)] font-medium leading-relaxed">⚠ ${esc(c)}</div>`).join('')}
      ${(res.notes || []).map((n) => `<div class="text-xs text-[var(--muted-foreground)] leading-relaxed">• ${esc(n)}</div>`).join('')}
    </section>` : ''}

    ${res.reportText ? `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Stress Report Draft</h3>
        <div class="flex items-center gap-2">
          <div class="inline-flex rounded-md border border-[var(--border)] overflow-hidden text-xs">
            ${[['concise', 'Concise'], ['full', 'Full Clinical'], ['teaching', 'Teaching']].map(([k, lbl]) => `
              <button type="button" data-rstyle="${k}" class="ex-rstyle-btn px-2 py-1 cursor-pointer ${style === k ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold' : 'bg-[var(--background)] text-[var(--muted-foreground)]'}">${lbl}</button>
            `).join('')}
          </div>
          <button id="exCopyReportBtn" type="button"
            class="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 cursor-pointer">
            Copy
          </button>
        </div>
      </div>
      <pre id="exReportPreview" class="text-xs font-mono whitespace-pre-wrap leading-relaxed p-2.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)] m-0">${esc(res.reportText)}</pre>
    </section>` : ''}
  </div>`;
}

function renderDasiVerdict(res) {
  const sevClass = `sev-${res.severity}`;
  return `<div class="space-y-4">
    <section class="rounded-xl border p-4 ${sevClass}">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-xs font-semibold uppercase tracking-wider opacity-80">Duke Activity Status Index (DASI)</div>
          <h2 class="text-lg font-bold tracking-tight mt-0.5 text-[var(--foreground)]">${esc(res.category)}</h2>
          <div class="text-xs font-mono mt-1 text-[var(--foreground)]">
            Score ${res.score} / 58.2 · Est. ${res.mets} METs · VO₂ ${res.vo2} mL/kg/min
          </div>
        </div>
        ${statusPill(res.meetsPeriOp4Mets ? 'normal' : 'abnormal', res.meetsPeriOp4Mets ? '≥ 4 METs' : '< 4 METs')}
      </div>
      <p class="mt-3 pt-3 border-t border-current/20 text-xs leading-relaxed text-[var(--foreground)]">${esc(res.recommendation)}</p>
    </section>

    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2">
      <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Perioperative Risk Benchmarks</h3>
      <div class="flex items-center justify-between text-xs py-1.5 border-b border-[var(--border)]">
        <span>ACC/AHA Functional Threshold (≥ 4 METs)</span>
        ${statusPill(res.meetsPeriOp4Mets ? 'normal' : 'abnormal', res.meetsPeriOp4Mets ? 'Met' : 'Below 4 METs')}
      </div>
      <div class="flex items-center justify-between text-xs py-1.5">
        <span>METS Multicenter Study (DASI &gt; 34)</span>
        ${statusPill(res.meetsMetsStudy34 ? 'normal' : 'warn', res.meetsMetsStudy34 ? 'Low Risk (>34)' : 'Score ≤ 34')}
      </div>
    </section>

    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">DASI Summary Note</h3>
        <button id="exCopyReportBtn" type="button"
          class="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 cursor-pointer">
          Copy
        </button>
      </div>
      <pre id="exReportPreview" class="text-xs font-mono whitespace-pre-wrap leading-relaxed p-2.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)] m-0">${esc(res.reportText)}</pre>
    </section>
  </div>`;
}

function buildStressTabHtml(res) {
  const s = state.stress;
  const isDurationProto = ['bruce', 'mod_bruce', 'naughton', 'balke_m', 'balke_f'].includes(s.protocol);
  const isCustomTM = s.protocol === 'custom_treadmill';
  const isCycle = s.protocol === 'cycle';

  let protocolInputs = '';
  if (isDurationProto) {
    protocolInputs = `<div class="min-w-0">
      <label for="duration" class="flex items-center justify-between gap-1 text-xs font-medium text-[var(--foreground)] mb-1">
        <span>Exercise Duration</span>
        <span class="text-xs text-[var(--muted-foreground)] font-normal">mm:ss or min</span>
      </label>
      <input id="duration" data-field="duration" type="text" value="${esc(s.duration)}" placeholder="e.g. 8:30 or 8.5"
        class="field-input w-full rounded-lg px-2.5 py-1.5 text-sm font-mono tabular-nums" />
    </div>
    ${numInput('directMets', 'Direct METs Override (optional)', s.directMets, 'METs', posNum(res.calcMets) ? `Auto: ${res.calcMets}` : 'e.g. 10.1', '0.1')}`;
  } else if (isCustomTM) {
    protocolInputs = `
      ${numInput('speed', 'Peak Speed', s.speed, s.speedUnit, s.speedUnit === 'mph' ? 'e.g. 3.4' : 'e.g. 5.5', 'any')}
      ${numInput('gradePct', 'Peak Incline Grade', s.gradePct, '%', 'e.g. 14', '0.5')}
      <div>
        <label for="speedUnit" class="block text-xs font-medium mb-1">Speed Unit / Gait</label>
        <div class="grid grid-cols-2 gap-1.5">
          <select id="speedUnit" data-field="speedUnit" data-remount="1" class="field-input rounded-lg px-2 py-1.5 text-xs">
            <option value="mph" ${s.speedUnit === 'mph' ? 'selected' : ''}>mph</option>
            <option value="km/h" ${s.speedUnit === 'km/h' ? 'selected' : ''}>km/h</option>
          </select>
          <select id="gait" data-field="gait" class="field-input rounded-lg px-2 py-1.5 text-xs">
            <option value="auto" ${s.gait === 'auto' ? 'selected' : ''}>Auto</option>
            <option value="walking" ${s.gait === 'walking' ? 'selected' : ''}>Walk</option>
            <option value="running" ${s.gait === 'running' ? 'selected' : ''}>Run</option>
          </select>
        </div>
      </div>
      ${numInput('directMets', 'Direct METs Override (optional)', s.directMets, 'METs', posNum(res.calcMets) ? `Auto: ${res.calcMets}` : 'e.g. 10.0', '0.1')}`;
  } else if (isCycle) {
    protocolInputs = `
      ${numInput('watts', 'Peak Power', s.watts, 'Watts', 'e.g. 150', '5')}
      ${numInput('weight', 'Body Weight', s.weight, s.weightUnit, s.weightUnit === 'kg' ? 'e.g. 78' : 'e.g. 172', 'any')}
      <div>
        <label for="weightUnit" class="block text-xs font-medium mb-1">Weight Unit</label>
        <select id="weightUnit" data-field="weightUnit" data-remount="1" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
          <option value="kg" ${s.weightUnit === 'kg' ? 'selected' : ''}>kg</option>
          <option value="lb" ${s.weightUnit === 'lb' ? 'selected' : ''}>lb</option>
        </select>
      </div>
      ${numInput('directMets', 'Direct METs Override (optional)', s.directMets, 'METs', posNum(res.calcMets) ? `Auto: ${res.calcMets}` : 'e.g. 8.5', '0.1')}`;
  } else {
    protocolInputs = `${numInput('directMets', 'Achieved Workload', s.directMets, 'METs', 'e.g. 9.5', '0.1')}`;
  }

  return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-7 space-y-4 min-w-0">
      <!-- Patient & Protocol -->
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-sm font-semibold">1. Patient Demographics &amp; Exercise Protocol</h2>
          <div id="ex_chip_mets"></div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          ${numInput('age', 'Age', s.age, 'yr', 'e.g. 60', '1')}
          <div>
            <label for="sex" class="block text-xs font-medium mb-1">Sex (Predicted METs)</label>
            <select id="sex" data-field="sex" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
              <option value="male" ${s.sex === 'male' ? 'selected' : ''}>Male (VA / Morris)</option>
              <option value="female" ${s.sex === 'female' ? 'selected' : ''}>Female (Gulati)</option>
            </select>
          </div>
          <div>
            <label for="protocol" class="block text-xs font-medium mb-1">Protocol / Modality</label>
            <select id="protocol" data-field="protocol" data-remount="1" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
              <option value="bruce" ${s.protocol === 'bruce' ? 'selected' : ''}>Standard Bruce (3-min)</option>
              <option value="mod_bruce" ${s.protocol === 'mod_bruce' ? 'selected' : ''}>Modified Bruce (3-min)</option>
              <option value="naughton" ${s.protocol === 'naughton' ? 'selected' : ''}>Naughton (2-min, +1 MET)</option>
              <option value="balke_m" ${s.protocol === 'balke_m' ? 'selected' : ''}>Balke-Ware (Men · 3.3 mph)</option>
              <option value="balke_f" ${s.protocol === 'balke_f' ? 'selected' : ''}>Balke-Ware (Women · 3.0 mph)</option>
              <option value="custom_treadmill" ${s.protocol === 'custom_treadmill' ? 'selected' : ''}>Custom Speed &amp; Grade (ACSM)</option>
              <option value="cycle" ${s.protocol === 'cycle' ? 'selected' : ''}>Cycle Ergometer (Watts)</option>
              <option value="direct" ${s.protocol === 'direct' ? 'selected' : ''}>Direct METs Entry</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
          ${protocolInputs}
        </div>
      </section>

      <!-- Heart Rate & Recovery -->
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-sm font-semibold">2. Heart Rate, Chronotropic Competence &amp; Recovery</h2>
          <div id="ex_chip_hr" class="flex flex-wrap gap-1.5 text-xs font-mono"></div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          ${numInput('restHR', 'Resting HR', s.restHR, 'bpm', '68', '1')}
          ${numInput('peakHR', 'Peak HR', s.peakHR, 'bpm', '152', '1')}
          ${numInput('hrRec1', '1-Min Rec. HR', s.hrRec1, 'bpm', '132', '1')}
          ${numInput('hrRec2', '2-Min Rec. HR', s.hrRec2, 'bpm', 'opt', '1')}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--border)] items-end">
          <div>
            <label for="mphrMode" class="block text-xs font-medium mb-1">MPHR Equation</label>
            <select id="mphrMode" data-field="mphrMode" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="auto_sex" ${s.mphrMode === 'auto_sex' ? 'selected' : ''}>Auto by Sex (Fox M / Gulati F)</option>
              <option value="fox" ${s.mphrMode === 'fox' ? 'selected' : ''}>Fox (220 − Age)</option>
              <option value="tanaka" ${s.mphrMode === 'tanaka' ? 'selected' : ''}>Tanaka (208 − 0.7×Age)</option>
            </select>
          </div>
          <div>
            <label for="recoveryMode" class="block text-xs font-medium mb-1">HRR-1 Recovery Protocol</label>
            <select id="recoveryMode" data-field="recoveryMode" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="upright_cooldown" ${s.recoveryMode === 'upright_cooldown' ? 'selected' : ''}>Active Walking Cooldown (≤12)</option>
              <option value="supine_immediate" ${s.recoveryMode === 'supine_immediate' ? 'selected' : ''}>Immediate Supine / Echo (≤18)</option>
            </select>
          </div>
          <div class="pb-1.5">
            <label class="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input type="checkbox" id="onBetaBlocker" data-field="onBetaBlocker" ${s.onBetaBlocker ? 'checked' : ''} class="accent-[var(--primary)]" />
              <span>On Beta-Blocker (CI &lt; 0.62)</span>
            </label>
          </div>
        </div>
      </section>

      <!-- BP & Duke Treadmill Score -->
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-sm font-semibold">3. Blood Pressure &amp; Duke Treadmill Score (DTS)</h2>
          <div id="ex_chip_dts" class="flex flex-wrap gap-1.5 text-xs font-mono"></div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          ${numInput('restSBP', 'Rest SBP', s.restSBP, 'mm Hg', '126', '1')}
          ${numInput('restDBP', 'Rest DBP', s.restDBP, 'mm Hg', '78', '1')}
          ${numInput('peakSBP', 'Peak SBP', s.peakSBP, 'mm Hg', '178', '1')}
          ${numInput('peakDBP', 'Peak DBP', s.peakDBP, 'mm Hg', '84', '1')}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
          ${numInput('stDeviationMm', 'Max Exercise ST Deviation', s.stDeviationMm, 'mm', '0 = none, e.g. 1.5', '0.5', 'horizontal/downsloping')}
          <div>
            <label for="anginaIndex" class="block text-xs font-medium mb-1">Treadmill Angina Index (DTS)</label>
            <select id="anginaIndex" data-field="anginaIndex" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
              <option value="" ${s.anginaIndex === '' ? 'selected' : ''}>Select to compute DTS…</option>
              <option value="0" ${s.anginaIndex === '0' ? 'selected' : ''}>0 — No Angina</option>
              <option value="1" ${s.anginaIndex === '1' ? 'selected' : ''}>1 — Non-Limiting Angina</option>
              <option value="2" ${s.anginaIndex === '2' ? 'selected' : ''}>2 — Exercise-Limiting Angina</option>
            </select>
          </div>
        </div>
      </section>
    </div>

    <div id="exVerdictRoot" class="lg:col-span-5 min-w-0"></div>
  </div>`;
}

function buildDasiTabHtml() {
  return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-7 space-y-4 min-w-0">
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-sm font-semibold">Duke Activity Status Index (DASI) Questionnaire</h2>
            <p class="text-xs text-[var(--muted-foreground)] mt-0.5">Check all activities the patient can perform independently. VO₂ = 0.43 × DASI + 9.6.</p>
          </div>
          <div class="flex gap-1.5 text-xs">
            <button type="button" id="dasiAllBtn" class="px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--background)] hover:bg-[var(--secondary)] cursor-pointer">Select All</button>
            <button type="button" id="dasiNoneBtn" class="px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--background)] hover:bg-[var(--secondary)] cursor-pointer">Clear All</button>
          </div>
        </div>
        <div class="space-y-1.5">
          ${DASI_ITEMS.map((it) => `
            <label class="flex items-start justify-between gap-3 p-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:border-[var(--primary)] cursor-pointer text-xs">
              <span class="inline-flex items-start gap-2.5">
                <input type="checkbox" data-dasi="${it.id}" ${state.dasi[it.id] ? 'checked' : ''} class="mt-0.5 accent-[var(--primary)]" />
                <span class="text-[var(--foreground)]">${esc(it.label)}</span>
              </span>
              <span class="font-mono text-[var(--muted-foreground)] shrink-0">+${it.weight.toFixed(2)}</span>
            </label>`).join('')}
        </div>
      </section>
    </div>
    <div id="exVerdictRoot" class="lg:col-span-5 min-w-0"></div>
  </div>`;
}

function buildReferenceTabHtml() {
  const stageTable = (title, rows) => `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
      <h2 class="text-sm font-semibold">${title}</h2>
      <div class="overflow-x-auto"><table class="w-full text-xs text-left border-collapse">
        <thead><tr class="border-b border-[var(--border)] text-[var(--muted-foreground)] whitespace-nowrap">
          <th class="py-1.5 pr-2 font-semibold">Stage</th>
          <th class="py-1.5 px-2 font-semibold">End Min</th>
          <th class="py-1.5 px-2 font-semibold">Speed (mph)</th>
          <th class="py-1.5 px-2 font-semibold">Grade (%)</th>
          <th class="py-1.5 pl-2 font-semibold">Est. METs</th>
        </tr></thead>
        <tbody class="font-mono tabular-nums whitespace-nowrap">
          ${rows.map((r) => `<tr class="border-b border-[var(--border)] last:border-0">
            <td class="py-1.5 pr-2 font-sans font-medium">Stage ${r.stage}</td>
            <td class="py-1.5 px-2">${r.minEnd} min</td>
            <td class="py-1.5 px-2">${r.mph.toFixed(1)}</td>
            <td class="py-1.5 px-2">${r.grade}%</td>
            <td class="py-1.5 pl-2 font-semibold">${r.mets.toFixed(1)}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>
    </section>`;

  return `<div class="space-y-4">
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      ${stageTable('Standard Bruce Protocol (3-Min Stages)', BRUCE_STAGES)}
      ${stageTable('Modified Bruce Protocol (3-Min Stages)', MOD_BRUCE_STAGES)}
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      ${stageTable('Naughton Protocol (2-Min Stages · +1 MET/Stage)', NAUGHTON_STAGES)}
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3 text-xs">
        <h2 class="text-sm font-semibold">Key Prognostic &amp; Hemodynamic Cutoffs</h2>
        <div class="space-y-2">
          <div><strong>Predicted METs:</strong> Men = <span class="font-mono">18 − 0.15 × Age</span> (VA/Morris) · Women = <span class="font-mono">14.7 − 0.13 × Age</span> (Gulati). Achieving &lt; 85% predicted or &lt; 5 METs signals higher mortality risk.</div>
          <div><strong>Duke Treadmill Score:</strong> <span class="font-mono">Time − 5×ST(mm) − 4×Angina</span>. Low ≥ +5 (~0.25%/yr) · Intermediate −10 to +4 (~1.25%/yr) · High ≤ −11 (≥5%/yr).</div>
          <div><strong>Chronotropic Index:</strong> <span class="font-mono">(Peak HR − Rest HR) ÷ (MPHR − Rest HR)</span>. Abnormal &lt; 0.80 off beta-blockers, or &lt; 0.62 on beta-blockers (Khan et al.).</div>
          <div><strong>Heart Rate Recovery (HRR):</strong> 1-min ≤ 12 bpm (active walking cooldown, Cole), 1-min ≤ 18 bpm (immediate supine post-stress echo, Watanabe), 2-min ≤ 22 bpm (passive).</div>
          <div><strong>Blood Pressure Response:</strong> Exertional hypotension (drop ≥ 10 mm Hg below baseline) is a high-risk marker. Hypertensive response: peak SBP ≥ 210 mm Hg (men) or ≥ 190 mm Hg (women).</div>
        </div>
      </section>
    </div>
  </div>`;
}

function updateSubTabButtons() {
  if (!rootEl) return;
  rootEl.querySelectorAll('.ex-tab-btn').forEach((btn) => {
    const active = btn.dataset.subtab === state.subTab;
    btn.className = `ex-tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${active ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--card)] text-[var(--foreground)] border-[var(--border)] hover:bg-[var(--secondary)]'}`;
  });
}

function copyCurrentReport() {
  const txt = byId('exReportPreview')?.textContent || '';
  return copyTextWithFeedback(txt, byId('exCopyReportBtn'));
}

function updateLiveOutputs() {
  const res = computeCurrentResult();
  if (!res) return;

  const vRoot = byId('exVerdictRoot');
  if (vRoot) {
    vRoot.innerHTML = state.subTab === 'dasi' ? renderDasiVerdict(res) : renderStressVerdict(res);
    byId('exCopyReportBtn')?.addEventListener('click', copyCurrentReport);
    vRoot.querySelectorAll('.ex-rstyle-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.reportStyle = btn.dataset.rstyle;
        updateLiveOutputs();
      });
    });
  }

  if (state.subTab === 'stress') {
    const chipM = byId('ex_chip_mets');
    if (chipM) {
      chipM.innerHTML = posNum(res.achievedMets)
        ? `<span class="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">${res.achievedMets} METs${posNum(res.pctPredictedMets) ? ` (${res.pctPredictedMets}%)` : ''}</span>`
        : '';
    }
    const chipHR = byId('ex_chip_hr');
    if (chipHR) {
      const items = [];
      if (posNum(res.pctMPHR)) items.push(`${res.pctMPHR}% MPHR`);
      if (res.chronotropicIndex !== null) items.push(`CI ${res.chronotropicIndex}`);
      if (res.hrr1 !== null) items.push(`HRR1 −${res.hrr1}`);
      chipHR.innerHTML = items.map((t) => `<span class="px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">${esc(t)}</span>`).join('');
    }
    const chipDts = byId('ex_chip_dts');
    if (chipDts) {
      const items = [];
      if (res.rpp) items.push(`RPP ${res.rpp.toLocaleString()}`);
      if (res.dts !== null) items.push(`DTS ${res.dts >= 0 ? '+' : ''}${res.dts}`);
      chipDts.innerHTML = items.map((t) => `<span class="px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">${esc(t)}</span>`).join('');
    }
    const directEl = byId('directMets');
    if (directEl) {
      directEl.placeholder = state.stress.protocol === 'direct'
        ? 'e.g. 9.5'
        : (posNum(res.calcMets) ? `Auto: ${res.calcMets}` : 'e.g. 10.1');
    }
  }
}

function mountSubTab() {
  updateSubTabButtons();
  const host = byId('exAppRoot');
  if (!host) return;
  const res = computeCurrentResult();

  if (state.subTab === 'stress') host.innerHTML = buildStressTabHtml(res);
  else if (state.subTab === 'dasi') host.innerHTML = buildDasiTabHtml();
  else host.innerHTML = buildReferenceTabHtml();

  // Bind form controls
  host.querySelectorAll('[data-field]').forEach((el) => {
    const handler = (ev) => {
      const f = ev.target.dataset.field;
      const val = ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value;
      if (f === 'speedUnit' && val !== state.stress.speedUnit && state.stress.speed !== '') {
        const sp = Number(state.stress.speed);
        if (Number.isFinite(sp) && sp > 0) {
          const factor = val === 'km/h' ? 1.60934 : 1 / 1.60934;
          state.stress.speed = String(Math.round(sp * factor * 100) / 100);
        }
      } else if (f === 'weightUnit' && val !== state.stress.weightUnit && state.stress.weight !== '') {
        const wt = Number(state.stress.weight);
        if (Number.isFinite(wt) && wt > 0) {
          const factor = val === 'lb' ? 1 / 0.45359237 : 0.45359237;
          state.stress.weight = String(Math.round(wt * factor * 10) / 10);
        }
      }
      state.stress[f] = val;
      if (ev.target.dataset.remount === '1') mountSubTab();
      else updateLiveOutputs();
    };
    el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input', handler);
  });

  host.querySelectorAll('[data-dasi]').forEach((el) => {
    el.addEventListener('change', (ev) => {
      state.dasi[ev.target.dataset.dasi] = ev.target.checked;
      updateLiveOutputs();
    });
  });

  byId('dasiAllBtn')?.addEventListener('click', () => {
    for (const it of DASI_ITEMS) state.dasi[it.id] = true;
    mountSubTab();
  });
  byId('dasiNoneBtn')?.addEventListener('click', () => {
    for (const it of DASI_ITEMS) state.dasi[it.id] = false;
    mountSubTab();
  });

  updateLiveOutputs();
}

function resetModule() {
  const curSub = state.subTab;
  const curStyle = state.reportStyle;
  state = DEFAULT_STATE();
  state.subTab = curSub;
  state.reportStyle = curStyle;
  const ps = byId('exPresetSelect');
  if (ps) ps.value = '';
  const fb = byId('exPasteFeedback');
  if (fb) fb.innerHTML = '';
  mountSubTab();
}

function buildModuleShellHtml() {
  return `<div class="space-y-4">
    <header class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 pb-3 border-b border-[var(--border)]">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h1 class="text-lg sm:text-xl font-semibold tracking-tight text-[var(--foreground)]">
            Exercise Capacity &amp; Stress Test Interpreter
          </h1>
          <span class="text-xs font-medium px-2 py-0.5 rounded-md bg-[var(--secondary)] text-[var(--secondary-foreground)] border border-[var(--border)]">
            ACC/AHA · ACSM
          </span>
        </div>
        <p class="text-xs text-[var(--muted-foreground)] mt-1">
          Bruce / Modified Bruce / Naughton / Cycle METs · Age/Sex % Predicted (VA/Morris &amp; Gulati) · Duke Treadmill Score · Chronotropic Index · HRR · DASI
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <button id="exScanPhotoBtn" type="button" title="Take photo, upload image, or paste screenshot (Ctrl/⌘+V)"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] text-[var(--foreground)] cursor-pointer">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          Scan Photo
        </button>
        <button id="exTogglePasteBtn" type="button"
          class="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] text-[var(--foreground)] cursor-pointer">
          Quick Paste
        </button>
        <select id="exPresetSelect" aria-label="Load Exercise Case"
          class="field-input rounded-lg px-2.5 py-1.5 text-xs font-medium w-full sm:w-auto sm:min-w-[260px]">
          <option value="">Load Exercise Vignette…</option>
          <option value="excellent_male">Preserved — 52M Bruce 10:30 (11.5 METs)</option>
          <option value="reduced_female_ci">Reduced + CI + Abn HRR — 66F Mod Bruce 8:30</option>
          <option value="high_risk_dts">High-Risk DTS + Exertional Hypotension (68M)</option>
          <option value="hypertensive_bb">Hypertensive BP + On Beta-Blocker (59F)</option>
          <option value="cycle_ergometer">Cycle Ergometer — 48M 175 W / 80 kg</option>
          <option value="dasi_periop">Pre-Op Functional Capacity (DASI)</option>
        </select>
        <button id="exClearBtn" type="button" title="Reset module (Alt+R)"
          class="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] text-[var(--foreground)] cursor-pointer">
          Reset
        </button>
      </div>
    </header>
    <div id="exScanFeedback" class="hidden"></div>

    <section id="exQuickPasteBar" class="hidden rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <label for="exQuickPasteInput" class="text-xs font-semibold text-[var(--foreground)]">
          Smart Stress Test Quick-Paste <span class="font-normal text-[var(--muted-foreground)]">(paste stress summary or shorthand)</span>
        </label>
        <button id="exPasteExampleBtn" type="button" class="text-xs text-[var(--link)] hover:underline cursor-pointer">Insert sample</button>
      </div>
      <div class="flex flex-col sm:flex-row gap-2">
        <input id="exQuickPasteInput" type="text"
          placeholder="e.g. 62M, Bruce 8:30, Rest HR 68, Peak HR 148, HR 1min 132, Rest BP 128/78, Peak BP 178/82, ST 1.5mm, angina 1"
          class="field-input flex-1 rounded-lg px-3 py-1.5 text-xs font-mono" />
        <button id="exParsePasteBtn" type="button"
          class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 cursor-pointer shrink-0">
          Parse &amp; Fill
        </button>
      </div>
      <div id="exPasteFeedback" class="flex flex-wrap gap-1.5 text-xs empty:hidden"></div>
    </section>

    <nav aria-label="Exercise Capacity Views" class="tab-scroll flex items-center gap-1.5 overflow-x-auto md:overflow-visible md:flex-wrap pb-1 md:pb-0 whitespace-nowrap">
      <button type="button" data-subtab="stress" class="ex-tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer">Exercise Stress Test &amp; METs</button>
      <button type="button" data-subtab="dasi" class="ex-tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer">DASI &amp; Peri-Op METs</button>
      <button type="button" data-subtab="reference" class="ex-tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer">Protocol Reference Tables</button>
    </nav>

    <div id="exAppRoot" class="min-w-0"></div>

    <footer class="pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted-foreground)]">
      <span>Reference equations: ACSM, VA/Morris (Men), Gulati (Women), Mark et al. (DTS), Khan et al. (BB Chronotropic Index), Cole/Watanabe (HRR), Hlatky et al. (DASI).</span>
      <span class="font-mono">Shortcuts: Ctrl/⌘+Shift+C Copy Report · Alt+R Reset</span>
    </footer>
  </div>`;
}

function openExerciseScanner(initialFile) {
  openPhotoScanner({
    moduleId: 'exercise-capacity',
    title: 'Scan Stress Test Data',
    initialFile,
    context: () => ({
      subTab: state.subTab,
      speedUnit: state.stress.speedUnit,
      weightUnit: state.stress.weightUnit,
    }),
    onApply(fields) {
      state.subTab = 'stress';
      const ps = byId('exPresetSelect');
      if (ps) ps.value = '';
      let applied = 0;
      for (const [k, v] of Object.entries(fields)) {
        if (k in state.stress) {
          state.stress[k] = typeof state.stress[k] === 'boolean' ? Boolean(v) : String(v);
          applied++;
        }
      }
      if ((fields.duration || fields.watts || fields.speed) && fields.directMets === undefined) {
        state.stress.directMets = '';
      }
      if (fields.protocol === 'direct') {
        state.stress.duration = '';
      }
      const sf = byId('exScanFeedback');
      if (sf && applied > 0) {
        if (exScanFeedbackTimer) clearTimeout(exScanFeedbackTimer);
        sf.className = 'pill-norm inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium';
        sf.textContent = `✓ Populated ${applied} ${applied === 1 ? 'value' : 'values'} from photo scan`;
        exScanFeedbackTimer = setTimeout(() => { if (sf) sf.className = 'hidden'; }, 4500);
      }
      mountSubTab();
    },
  });
}

function bindChrome() {
  byId('exScanPhotoBtn')?.addEventListener('click', () => openExerciseScanner());

  byId('exTogglePasteBtn')?.addEventListener('click', () => {
    const bar = byId('exQuickPasteBar');
    if (!bar) return;
    bar.classList.toggle('hidden');
    if (!bar.classList.contains('hidden')) byId('exQuickPasteInput')?.focus();
  });

  byId('exPasteExampleBtn')?.addEventListener('click', () => {
    const inp = byId('exQuickPasteInput');
    if (inp) inp.value = '62M, Bruce 8:30, Rest HR 68, Peak HR 148, HR 1min 132, Rest BP 128/78, Peak BP 178/82, ST 1.5mm, angina 1';
  });

  function runQuickPaste() {
    const raw = byId('exQuickPasteInput')?.value || '';
    const { fields, matched } = parseExerciseQuickPaste(raw);
    const fb = byId('exPasteFeedback');
    if (matched.length === 0) {
      if (fb) fb.innerHTML = '<span class="pill-warn px-2 py-0.5 rounded">No recognized exercise metrics found — try "62M, Bruce 8:30, Peak HR 148, Peak BP 178/82"</span>';
      return;
    }
    state.subTab = 'stress';
    const ps = byId('exPresetSelect');
    if (ps) ps.value = '';
    for (const [k, v] of Object.entries(fields)) {
      if (k in state.stress) {
        state.stress[k] = typeof state.stress[k] === 'boolean' ? Boolean(v) : String(v);
      }
    }
    if ((fields.duration || fields.watts || fields.speed) && fields.directMets === undefined) {
      state.stress.directMets = '';
    }
    if (fields.protocol === 'direct') {
      state.stress.duration = '';
    }
    if (fb) fb.innerHTML = matched.map((m) => `<span class="pill-norm px-2 py-0.5 rounded font-mono">✓ ${esc(m)}</span>`).join('');
    mountSubTab();
  }

  byId('exParsePasteBtn')?.addEventListener('click', runQuickPaste);
  byId('exQuickPasteInput')?.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { ev.preventDefault(); runQuickPaste(); }
  });

  rootEl.querySelectorAll('.ex-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.subTab = btn.dataset.subtab;
      const ps = byId('exPresetSelect');
      if (ps) ps.value = '';
      mountSubTab();
    });
  });

  byId('exClearBtn')?.addEventListener('click', resetModule);

  byId('exPresetSelect')?.addEventListener('change', (ev) => {
    const key = ev.target.value;
    if (!key || !PRESETS[key]) return;
    const p = PRESETS[key];
    const curStyle = state.reportStyle;
    state = DEFAULT_STATE();
    state.reportStyle = curStyle;
    state.subTab = p.subTab;
    if (p.stress) Object.assign(state.stress, p.stress);
    if (p.dasi) Object.assign(state.dasi, p.dasi);
    mountSubTab();
  });
}

export const exerciseCapacityModule = {
  id: 'exercise-capacity',
  title: 'Exercise Capacity & Stress Test',
  shortTitle: 'Exercise Capacity',
  category: 'Exercise & Stress Testing',
  badge: 'ACC/AHA · ACSM',
  guidelineRef: 'ACSM · VA/Morris · Gulati · Duke Score',
  subtitle: 'Protocol METs (Bruce, Mod Bruce, Naughton, Balke, Cycle), age/sex % predicted fitness, Duke Treadmill Score, chronotropic index, HRR-1/2, BP response, and DASI.',
  highlights: ['7 Exercise Protocols', 'Duke Treadmill Score', 'Chronotropic & HRR', 'DASI Peri-Op METs'],
  tags: ['exercise', 'capacity', 'mets', 'bruce', 'naughton', 'duke', 'dts', 'hrr', 'chronotropic', 'dasi', 'stress', 'treadmill', 'vo2'],
  iconSvg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2.5-6.5L13 18l2.5-6H21"/></svg>',
  mount(container) {
    rootEl = container;
    container.innerHTML = buildModuleShellHtml();
    bindChrome();
    mountSubTab();
    return {
      unmount() {
        if (exScanFeedbackTimer) clearTimeout(exScanFeedbackTimer);
        closePhotoScanner();
        container.innerHTML = '';
        rootEl = null;
      },
      copyReport() {
        return copyCurrentReport();
      },
      reset() {
        resetModule();
      },
      openScanner(initialFile) {
        openExerciseScanner(initialFile);
      },
    };
  },
};
