import fs from 'node:fs';

const srcPath = '/home/antigravity/ase-2025-diastolic-grader/index.html';
const dstPath = '/home/antigravity/cardiology-helper/modules/diastolic/ui.js';

const html = fs.readFileSync(srcPath, 'utf8');

const bodyMatch = html.match(/<div class="max-w-7xl mx-auto px-3 sm:px-5 py-4 space-y-4">([\s\S]*?)<\/div>\s*<script>/);
if (!bodyMatch) throw new Error('Body markup not found');
const innerHtml = bodyMatch[1].trim()
  .replace('<main id="appRoot"', '<div id="appRoot"')
  .replace('</main>', '</div>')
  .replace(
    '<button id="togglePasteBtn"',
    `<button id="scanPhotoBtn" type="button"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] text-[var(--foreground)] transition-colors cursor-pointer">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          Scan Photo
        </button>
        <button id="togglePasteBtn"`
  )
  .replace('</header>', '</header>\n    <div id="scanFeedback" class="hidden"></div>');

const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
if (!scriptMatch) throw new Error('Inline script not found');
const rawJs = scriptMatch[1].trim();

const splitToken = '// Header & Quick-Paste Controls';
const idx = rawJs.indexOf(splitToken);
if (idx === -1) throw new Error('Header bindings marker not found');

const coreJs = rawJs.slice(0, idx).trim();

const moduleSource = `// Module 1: Diastolic Function & HFpEF Grader (auto-migrated modular wrapper)
import { openPhotoScanner, closePhotoScanner } from '../../shared/photo-scanner.js';
const TEMPLATE_HTML = ${JSON.stringify(`<div class="space-y-4">${innerHtml}</div>`)};

${coreJs}

let scanFeedbackTimer = null;

function bindModuleChrome(container) {
  const byId = (id) => container.querySelector('#' + id);

  byId('scanPhotoBtn')?.addEventListener('click', () => {
    openPhotoScanner({
      moduleId: 'diastolic',
      title: 'Scan Echo Measurements',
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
          sf.textContent = \`✓ Populated \${applied} \${applied === 1 ? 'value' : 'values'} from photo scan\`;
          scanFeedbackTimer = setTimeout(() => { if (sf) sf.className = 'hidden'; }, 4500);
        }
        mountTab();
      },
    });
  });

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
    if (fb) fb.innerHTML = matched.map((m) => \`<span class="pill-norm px-2 py-0.5 rounded font-mono">✓ \${esc(m)}</span>\`).join('');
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
    };
  },
};
`;

fs.writeFileSync(dstPath, moduleSource);
console.log('Generated', dstPath, '(' + moduleSource.length + ' bytes)');
