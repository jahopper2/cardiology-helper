/**
 * Pure photo-extraction prompt builders, Vision AI JSON parser, and OCR text
 * normalizers/parsers for Cardiology Helper (Diastolic Function, Exercise Capacity & Myocardial Blood Flow).
 */

import { parseQuickMeasurements } from '../modules/diastolic/engine.js';
import { parseExerciseQuickPaste } from '../modules/exercise-capacity/engine.js';
import { parseMbfQuickPaste } from '../modules/myocardial-blood-flow/engine.js';
import { isNum, numVal, posNum, nonNegNum, round } from './utils.js';

export const DIASTOLIC_FIELDS = {
  patientAge: { label: 'Patient Age', unit: 'yr', kind: 'number', min: 1, max: 120 },
  age: { label: 'Age', unit: 'yr', kind: 'number', min: 1, max: 120 },
  eVel: { label: 'Mitral E Velocity', unit: 'vel', kind: 'vel_inflow', min: 5, max: 350 },
  aVel: { label: 'Mitral A Velocity', unit: 'vel', kind: 'vel_inflow', min: 5, max: 350 },
  eaRatioOverride: { label: 'Direct E/A Ratio', unit: '', kind: 'number', min: 0.1, max: 10 },
  ea: { label: 'Mitral E/A Ratio', unit: '', kind: 'number', min: 0.1, max: 10 },
  septalEPrime: { label: "Septal e'", unit: 'vel', kind: 'vel_tdi', min: 0.5, max: 40 },
  lateralEPrime: { label: "Lateral e'", unit: 'vel', kind: 'vel_tdi', min: 0.5, max: 40 },
  medialEPrime: { label: "Medial (Septal) e'", unit: 'vel', kind: 'vel_tdi', min: 0.5, max: 40 },
  avgEEOverride: { label: "Direct Avg E/e'", unit: '', kind: 'number', min: 1, max: 80 },
  avgEE: { label: "Avg E/e'", unit: '', kind: 'number', min: 1, max: 80 },
  septalEEOverride: { label: "Direct Septal E/e'", unit: '', kind: 'number', min: 1, max: 80 },
  septalEE: { label: "Septal E/e'", unit: '', kind: 'number', min: 1, max: 80 },
  sepEE: { label: "Septal E/e'", unit: '', kind: 'number', min: 1, max: 80 },
  lateralEEOverride: { label: "Direct Lateral E/e'", unit: '', kind: 'number', min: 1, max: 80 },
  trVel: { label: 'Peak TR Velocity', unit: 'm/s', kind: 'number', min: 0.5, max: 7 },
  rap: { label: 'Estimated RAP', unit: 'mm Hg', kind: 'nonneg', min: 0, max: 40 },
  paspOverride: { label: 'Direct PASP / RVSP', unit: 'mm Hg', kind: 'number', min: 5, max: 180 },
  pasp: { label: 'PASP', unit: 'mm Hg', kind: 'number', min: 5, max: 180 },
  pvSD: { label: 'PV S/D Ratio', unit: '', kind: 'number', min: 0.05, max: 6 },
  pvSFF: { label: 'PV Systolic Filling Frac.', unit: '%', kind: 'nonneg', min: 0, max: 100 },
  lars: { label: 'LA Reservoir Strain', unit: '%', kind: 'number', min: 1, max: 80 },
  lavi: { label: 'LA Volume Index', unit: 'mL/m²', kind: 'number', min: 5, max: 200 },
  ivrt: { label: 'IVRT', unit: 'ms', kind: 'number', min: 10, max: 250 },
  dt: { label: 'Mitral DT', unit: 'ms', kind: 'number', min: 40, max: 600 },
  arMinusA: { label: 'PV Ar − Mitral A', unit: 'ms', kind: 'signed', min: -150, max: 200 },
  lWaveVel: { label: 'Mitral L-Wave Vel', unit: 'vel', kind: 'vel_lwave', min: 5, max: 200 },
  prEndDiastolicVel: { label: 'PR End-Diastolic Vel', unit: 'm/s', kind: 'number', min: 0.2, max: 6 },
  padp: { label: 'PA Diastolic Pressure', unit: 'mm Hg', kind: 'number', min: 2, max: 100 },
  lvmi: { label: 'LV Mass Index', unit: 'g/m²', kind: 'number', min: 20, max: 450 },
  lvGLS: { label: 'LV GLS', unit: '%', kind: 'abs_pct', min: 1, max: 40 },
  bmi: { label: 'BMI', unit: 'kg/m²', kind: 'number', min: 10, max: 90 },
  lvef: { label: 'LVEF', unit: '%', kind: 'number', min: 5, max: 95 },
  eSrIvr: { label: 'E / SR_IVR', unit: 'cm', kind: 'number', min: 10, max: 2000 },
  hvRevRatio: { label: 'HV Rev/Fwd Ratio', unit: '', kind: 'nonneg', min: 0, max: 5 },
  pvDDT: { label: 'PV D-Wave DT', unit: 'ms', kind: 'number', min: 50, max: 600 },
  eVp: { label: 'E/Vp Ratio', unit: '', kind: 'number', min: 0.2, max: 10 },
  peakAccel: { label: 'Peak E Accel.', unit: 'cm/s²', kind: 'number', min: 100, max: 15000 },
  exAvgEE: { label: "Exercise Avg E/e'", unit: '', kind: 'number', min: 1, max: 80 },
  exSeptalEE: { label: "Exercise Septal E/e'", unit: '', kind: 'number', min: 1, max: 80 },
  exTRVel: { label: 'Exercise Peak TR Vel', unit: 'm/s', kind: 'number', min: 0.5, max: 7 },
  exPASP: { label: 'Exercise PASP', unit: 'mm Hg', kind: 'number', min: 5, max: 200 },
  apicalLS: { label: 'Mean Apical LS', unit: '%', kind: 'signed_pct', min: -50, max: 50 },
  midLS: { label: 'Mean Mid LS', unit: '%', kind: 'signed_pct', min: -50, max: 50 },
  basalLS: { label: 'Mean Basal LS', unit: '%', kind: 'signed_pct', min: -50, max: 50 },
  sepApicalLS: { label: '4Ch Septal Apical LS', unit: '%', kind: 'signed_pct', min: -50, max: 50 },
  sepBasalLS: { label: '4Ch Septal Basal LS', unit: '%', kind: 'signed_pct', min: -50, max: 50 },
  sPrime: { label: "Annular s'", unit: 'vel', kind: 'vel_tdi', min: 0.5, max: 40 },
  ePrime: { label: "Annular e'", unit: 'vel', kind: 'vel_tdi', min: 0.5, max: 40 },
  aPrime: { label: "Annular a'", unit: 'vel', kind: 'vel_tdi', min: 0.5, max: 40 },
  aVelMs: { label: 'Mitral A Peak (MS)', unit: 'm/s', kind: 'number', min: 0.1, max: 5 },
  ivrtTe: { label: "IVRT / T(E-e')", unit: '', kind: 'number', min: 0.1, max: 30 },
  iasVel: { label: 'IAS Shunt Velocity', unit: 'm/s', kind: 'number', min: 0.1, max: 6 },
};

export const EXERCISE_FIELDS = {
  age: { label: 'Age', unit: 'yr', kind: 'number', min: 10, max: 120 },
  sex: { label: 'Sex', unit: '', kind: 'enum', options: [['male', 'Male'], ['female', 'Female']] },
  protocol: {
    label: 'Protocol',
    unit: '',
    kind: 'enum',
    options: [
      ['bruce', 'Standard Bruce'],
      ['mod_bruce', 'Modified Bruce'],
      ['naughton', 'Naughton'],
      ['balke_m', 'Balke-Ware (Men)'],
      ['balke_f', 'Balke-Ware (Women)'],
      ['custom_treadmill', 'Custom Treadmill'],
      ['cycle', 'Cycle Ergometer'],
      ['direct', 'Direct METs'],
    ],
  },
  duration: { label: 'Duration', unit: 'mm:ss', kind: 'duration' },
  speed: { label: 'Peak Speed', unit: '', kind: 'number', min: 0.5, max: 35 },
  speedUnit: { label: 'Speed Unit', unit: '', kind: 'enum', options: [['mph', 'mph'], ['km/h', 'km/h']] },
  gradePct: { label: 'Peak Grade', unit: '%', kind: 'nonneg', min: 0, max: 40 },
  watts: { label: 'Peak Power', unit: 'W', kind: 'number', min: 5, max: 800 },
  weight: { label: 'Body Weight', unit: '', kind: 'number', min: 20, max: 450 },
  weightUnit: { label: 'Weight Unit', unit: '', kind: 'enum', options: [['kg', 'kg'], ['lb', 'lb']] },
  directMets: { label: 'Direct METs (Override)', unit: 'METs', kind: 'number', min: 1, max: 30 },
  onBetaBlocker: { label: 'On Beta-Blocker', unit: '', kind: 'boolean' },
  restHR: { label: 'Resting HR', unit: 'bpm', kind: 'number', min: 25, max: 200 },
  peakHR: { label: 'Peak HR', unit: 'bpm', kind: 'number', min: 40, max: 250 },
  hrRec1: { label: '1-min Recovery HR', unit: 'bpm', kind: 'number', min: 25, max: 240 },
  hrRec2: { label: '2-min Recovery HR', unit: 'bpm', kind: 'number', min: 25, max: 240 },
  restSBP: { label: 'Resting SBP', unit: 'mm Hg', kind: 'number', min: 50, max: 280 },
  restDBP: { label: 'Resting DBP', unit: 'mm Hg', kind: 'number', min: 25, max: 180 },
  peakSBP: { label: 'Peak SBP', unit: 'mm Hg', kind: 'number', min: 50, max: 340 },
  peakDBP: { label: 'Peak DBP', unit: 'mm Hg', kind: 'number', min: 20, max: 200 },
  stDeviationMm: { label: 'Max ST Depression', unit: 'mm', kind: 'nonneg', min: 0, max: 15 },
  anginaIndex: {
    label: 'Angina Index',
    unit: '',
    kind: 'enum',
    options: [
      ['0', '0 — None'],
      ['1', '1 — Non-limiting'],
      ['2', '2 — Exercise-limiting'],
    ],
  },
};

export const MBF_FIELDS = {
  age: { label: 'Age', unit: 'yr', kind: 'number', min: 18, max: 115 },
  sex: { label: 'Sex', unit: '', kind: 'enum', options: [['male', 'Male'], ['female', 'Female']] },
  tracer: {
    label: 'Radiotracer',
    unit: '',
    kind: 'enum',
    options: [
      ['rb82', 'Rb-82 Chloride'],
      ['n13', 'N-13 Ammonia'],
      ['o15', 'O-15 Water'],
      ['f18_flurpiridaz', 'F-18 Flurpiridaz'],
    ],
  },
  software: {
    label: 'Software',
    unit: '',
    kind: 'enum',
    options: [
      ['4dm', 'INVIA 4DM'],
      ['qpet', 'Cedars QPET'],
      ['ectb', 'Syntermed ECTb'],
      ['syngo', 'Syngo.MBF'],
      ['heartsee', 'HeartSee'],
    ],
  },
  stressor: {
    label: 'Stressor',
    unit: '',
    kind: 'enum',
    options: [
      ['regadenoson', 'Regadenoson'],
      ['adenosine', 'Adenosine'],
      ['dipyridamole', 'Dipyridamole'],
      ['dobutamine', 'Dobutamine'],
    ],
  },
  globalRest: { label: 'Global Rest MBF', unit: 'mL/min/g', kind: 'number', min: 0.05, max: 6 },
  globalStress: { label: 'Global Stress MBF', unit: 'mL/min/g', kind: 'number', min: 0.05, max: 10 },
  globalMfrOverride: { label: 'Global MFR', unit: '', kind: 'number', min: 0.2, max: 10 },
  ladRest: { label: 'LAD Rest MBF', unit: 'mL/min/g', kind: 'number', min: 0.05, max: 6 },
  ladStress: { label: 'LAD Stress MBF', unit: 'mL/min/g', kind: 'number', min: 0.05, max: 10 },
  ladMfrOverride: { label: 'LAD MFR', unit: '', kind: 'number', min: 0.2, max: 10 },
  lcxRest: { label: 'LCx Rest MBF', unit: 'mL/min/g', kind: 'number', min: 0.05, max: 6 },
  lcxStress: { label: 'LCx Stress MBF', unit: 'mL/min/g', kind: 'number', min: 0.05, max: 10 },
  lcxMfrOverride: { label: 'LCx MFR', unit: '', kind: 'number', min: 0.2, max: 10 },
  rcaRest: { label: 'RCA Rest MBF', unit: 'mL/min/g', kind: 'number', min: 0.05, max: 6 },
  rcaStress: { label: 'RCA Stress MBF', unit: 'mL/min/g', kind: 'number', min: 0.05, max: 10 },
  rcaMfrOverride: { label: 'RCA MFR', unit: '', kind: 'number', min: 0.2, max: 10 },
  worstSegRest: { label: 'Worst Seg Rest MBF', unit: 'mL/min/g', kind: 'number', min: 0.05, max: 6 },
  worstSegStress: { label: 'Worst Seg Stress MBF', unit: 'mL/min/g', kind: 'number', min: 0.05, max: 10 },
  worstSegMfrOverride: { label: 'Worst Seg MFR', unit: '', kind: 'number', min: 0.2, max: 10 },
  restHR: { label: 'Rest HR', unit: 'bpm', kind: 'number', min: 25, max: 200 },
  restSBP: { label: 'Rest SBP', unit: 'mm Hg', kind: 'number', min: 50, max: 280 },
  stressHR: { label: 'Stress HR', unit: 'bpm', kind: 'number', min: 30, max: 240 },
  stressSBP: { label: 'Stress SBP', unit: 'mm Hg', kind: 'number', min: 50, max: 300 },
  restLvef: { label: 'Rest LVEF', unit: '%', kind: 'number', min: 5, max: 95 },
  stressLvef: { label: 'Stress LVEF', unit: '%', kind: 'number', min: 5, max: 95 },
  tidRatio: { label: 'TID Ratio', unit: '', kind: 'number', min: 0.5, max: 3.0 },
  cacs: { label: 'CACS', unit: 'Agatston', kind: 'nonneg', min: 0, max: 20000 },
  sss: { label: 'SSS', unit: 'pts', kind: 'nonneg', min: 0, max: 68 },
  sds: { label: 'SDS', unit: 'pts', kind: 'nonneg', min: 0, max: 68 },
};

const DIASTOLIC_BUCKET_KEYS = {
  sinus: ['patientAge', 'eVel', 'aVel', 'eaRatioOverride', 'septalEPrime', 'lateralEPrime', 'avgEEOverride', 'lateralEEOverride', 'trVel', 'rap', 'paspOverride', 'pvSD', 'pvSFF', 'lars', 'lavi', 'ivrt', 'prEndDiastolicVel', 'padp', 'lWaveVel', 'arMinusA', 'lvmi', 'lvGLS'],
  af: ['eVel', 'septalEPrime', 'septalEEOverride', 'trVel', 'rap', 'paspOverride', 'dt', 'lars', 'pvSD', 'bmi', 'ivrt', 'pvDDT', 'eVp', 'peakAccel'],
  mac: ['eVel', 'aVel', 'eaRatioOverride', 'ivrt'],
  ph: ['eVel', 'aVel', 'eaRatioOverride', 'lateralEPrime', 'lateralEEOverride', 'lars', 'lavi'],
  htx: ['eVel', 'septalEPrime', 'lateralEPrime', 'avgEEOverride', 'eSrIvr', 'trVel'],
  constriction: ['medialEPrime', 'lateralEPrime', 'hvRevRatio'],
  exercise: ['exAvgEE', 'exSeptalEE', 'exTRVel', 'exPASP'],
  hfpef: ['lvef', 'bmi', 'pasp', 'age', 'septalEE'],
  amyloid: ['apicalLS', 'midLS', 'basalLS', 'sepApicalLS', 'sepBasalLS', 'lvef', 'lvGLS', 'sPrime', 'ePrime', 'aPrime'],
  special: ['ivrt', 'aVelMs', 'ivrtTe', 'arMinusA', 'avgEE', 'sepEE', 'iasVel', 'rap', 'ea', 'pasp', 'lavi', 'trVel', 'dt', 'pvSFF'],
};

function getEffectiveDiastolicTab(context = {}) {
  if (!context || !context.activeTab) return null;
  if (context.activeTab === 'reference') return 'sinus';
  if (context.activeTab === 'hfpef' && context.hfSub === 'amyloid') return 'amyloid';
  return context.activeTab;
}

function getDiastolicUnitLabel(meta, context = {}) {
  if (meta.unit === 'vel') return context.velocityUnit === 'm/s' ? 'm/s' : 'cm/s';
  return meta.unit || '';
}

function cleanNumberCommas(str) {
  return String(str || '')
    .replace(/(\d),(\d{3})(?!\d)/g, '$1$2')
    .replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2');
}

export function parseNumWithUnit(val) {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? { num: val, unit: null } : { num: null, unit: null };
  }
  if (val === null || val === undefined) return { num: null, unit: null };
  const s = cleanNumberCommas(String(val).trim()).replace(/[−–—]/g, '-');
  if (!s) return { num: null, unit: null };
  const m = s.match(/([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*(cm\/s²|cm\/s\^2|cm\/s|m\/s|km\/h|kph|mph|lbs?|kg|mm\s*hg|mm|ms|ml\/m²|ml\/m2|g\/m²|g\/m2|bpm|watts?|w|mets?|yrs?|y|%)?/i);
  if (!m) return { num: null, unit: null };
  const num = Number(m[1]);
  if (!Number.isFinite(num)) return { num: null, unit: null };
  const rawU = (m[2] || '').toLowerCase().replace(/\s+/g, '');
  let unit = null;
  if (rawU === 'cm/s') unit = 'cm/s';
  else if (rawU === 'm/s') unit = 'm/s';
  else if (rawU === 'km/h' || rawU === 'kph') unit = 'km/h';
  else if (rawU === 'mph') unit = 'mph';
  else if (rawU === 'lb' || rawU === 'lbs') unit = 'lb';
  else if (rawU === 'kg') unit = 'kg';
  return { num, unit };
}

function convertVelocityValue(rawVal, batchUnit, toUnit, kind, meta) {
  const { num: n, unit: explicitUnit } = parseNumWithUnit(rawVal);
  if (!posNum(n)) return null;

  let srcUnit = explicitUnit === 'm/s' || explicitUnit === 'cm/s' ? explicitUnit : null;
  if (!srcUnit) {
    srcUnit = batchUnit === 'm/s' || batchUnit === 'cm/s' ? batchUnit : null;
    // Physiological sanity override for mixed-unit echo screens (e.g., E/A in m/s alongside e' in cm/s)
    if (kind === 'vel_tdi') {
      if (n >= 1.5) srcUnit = 'cm/s';
      else if (n < 0.6) srcUnit = 'm/s';
    } else if (n >= 10) {
      srcUnit = 'cm/s';
    } else if (n < 5) {
      srcUnit = 'm/s';
    }
    if (!srcUnit) srcUnit = 'cm/s';
  }

  const cmVal = srcUnit === 'm/s' ? round(n * 100, 4) : n;
  if (meta && (cmVal < meta.min || cmVal > meta.max)) return null;
  return toUnit === 'm/s' ? round(cmVal * 0.01, 4) : round(cmVal, 2);
}

function formatDurationFromAny(val) {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    const mmss = trimmed.match(/^(\d{1,2})\s*:\s*(\d{2})$/);
    if (mmss) return `${Number(mmss[1])}:${mmss[2]}`;
    const minSec = trimmed.match(/^(\d{1,2})\s*m(?:in(?:utes?)?)?\s*(\d{1,2})\s*s(?:ec(?:onds?)?)?/i);
    if (minSec) return `${Number(minSec[1])}:${String(Number(minSec[2])).padStart(2, '0')}`;
    const decMin = trimmed.match(/^(\d+(?:\.\d+)?)\s*(?:m|min(?:utes?)?)\s*$/i);
    if (decMin) {
      const n = Number(decMin[1]);
      if (posNum(n) && n <= 60) {
        const totalSec = Math.round(n * 60);
        return `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}`;
      }
    }
  }
  const n = numVal(val);
  if (posNum(n) && n <= 60) {
    const totalSec = Math.round(n * 60);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }
  return null;
}

function normalizeProtocol(val) {
  if (!val) return null;
  const s = String(val).trim().toLowerCase();
  if (['bruce', 'mod_bruce', 'naughton', 'balke_m', 'balke_f', 'custom_treadmill', 'cycle', 'direct'].includes(s)) return s;
  if (s.includes('mod') && s.includes('bruce')) return 'mod_bruce';
  if (s.includes('bruce')) return 'bruce';
  if (s.includes('naughton')) return 'naughton';
  if (s.includes('balke')) return s.includes('f') || s.includes('wom') ? 'balke_f' : 'balke_m';
  if (s.includes('cycle') || s.includes('bike') || s.includes('erg')) return 'cycle';
  if (s.includes('custom') || s.includes('treadmill') || s.includes('acsm')) return 'custom_treadmill';
  if (s.includes('direct') || s.includes('met')) return 'direct';
  return null;
}

function normalizeSex(val) {
  if (!val) return null;
  const s = String(val).trim().toLowerCase();
  if (s === 'f' || s.startsWith('fem') || s === 'woman') return 'female';
  if (s === 'm' || s.startsWith('mal') || s === 'man') return 'male';
  return null;
}

function normalizeAngina(val) {
  if (val === '' || val === null || val === undefined) return null;
  if (val === 0 || val === '0') return '0';
  if (val === 1 || val === '1') return '1';
  if (val === 2 || val === '2') return '2';
  const s = String(val).trim().toLowerCase();
  if (s.includes('limit') && !s.includes('non')) return '2';
  if (s.includes('non')) return '1';
  if (s.includes('none') || s === 'no') return '0';
  return null;
}

function remapDiastolicFieldsForContext(rawFields, context = {}) {
  const out = { ...rawFields };
  const tab = getEffectiveDiastolicTab(context);
  const velUnit = context.velocityUnit === 'm/s' ? 'm/s' : 'cm/s';

  if (tab === 'constriction') {
    if (out.septalEPrime !== undefined && out.medialEPrime === undefined) {
      out.medialEPrime = out.septalEPrime;
      delete out.septalEPrime;
    }
  } else if (tab === 'exercise') {
    if (out.avgEEOverride !== undefined && out.exAvgEE === undefined) out.exAvgEE = out.avgEEOverride;
    if (out.septalEEOverride !== undefined && out.exSeptalEE === undefined) out.exSeptalEE = out.septalEEOverride;
    if (out.trVel !== undefined && out.exTRVel === undefined) out.exTRVel = out.trVel;
    if (out.paspOverride !== undefined && out.exPASP === undefined) out.exPASP = out.paspOverride;
  } else if (tab === 'hfpef') {
    if (out.patientAge !== undefined && out.age === undefined) out.age = out.patientAge;
    if (out.paspOverride !== undefined && out.pasp === undefined) out.pasp = out.paspOverride;
    if (out.septalEEOverride !== undefined && out.septalEE === undefined) out.septalEE = out.septalEEOverride;
  } else if (tab === 'amyloid') {
    if (out.septalEPrime !== undefined && out.ePrime === undefined) out.ePrime = out.septalEPrime;
  } else if (tab === 'special') {
    if (out.avgEEOverride !== undefined && out.avgEE === undefined) out.avgEE = out.avgEEOverride;
    if (out.septalEEOverride !== undefined && out.sepEE === undefined) out.sepEE = out.septalEEOverride;
    if (out.paspOverride !== undefined && out.pasp === undefined) out.pasp = out.paspOverride;
    if (out.eaRatioOverride !== undefined && out.ea === undefined) out.ea = out.eaRatioOverride;
    if (context.specialSub === 'ms' && out.aVel !== undefined && out.aVelMs === undefined) {
      const aMs = velUnit === 'm/s' ? out.aVel : round(out.aVel * 0.01, 2);
      if (posNum(aMs) && aMs >= 0.1 && aMs <= 5) out.aVelMs = aMs;
    }
  }

  if (tab && DIASTOLIC_BUCKET_KEYS[tab]) {
    const allowed = new Set(DIASTOLIC_BUCKET_KEYS[tab]);
    const filtered = {};
    for (const [k, v] of Object.entries(out)) {
      if (allowed.has(k)) filtered[k] = v;
    }
    return filtered;
  }
  return out;
}

function markRedundantDiastolicOverrides(items, fields, context = {}) {
  const unit = context.velocityUnit === 'm/s' ? 'm/s' : 'cm/s';
  const toCm = (v) => (posNum(v) ? (unit === 'm/s' ? round(v * 100, 4) : v) : null);
  const eCm = toCm(fields.eVel);
  const aCm = toCm(fields.aVel);
  const sepCm = toCm(fields.septalEPrime);
  const latCm = toCm(fields.lateralEPrime);

  for (const it of items) {
    if (it.key === 'eaRatioOverride' && posNum(eCm) && posNum(aCm) && posNum(fields.eaRatioOverride)) {
      if (Math.abs(eCm / aCm - fields.eaRatioOverride) <= 0.1) {
        it.selected = false;
        it.hint = 'auto-calc';
      }
    } else if (it.key === 'avgEEOverride' && posNum(eCm) && posNum(sepCm) && posNum(latCm) && posNum(fields.avgEEOverride)) {
      const avgE = (sepCm + latCm) / 2;
      if (Math.abs(eCm / avgE - fields.avgEEOverride) <= 0.6) {
        it.selected = false;
        it.hint = 'auto-calc';
      }
    } else if (it.key === 'paspOverride' && posNum(fields.trVel) && nonNegNum(fields.rap) && posNum(fields.paspOverride)) {
      const calcPasp = 4 * fields.trVel * fields.trVel + fields.rap;
      if (Math.abs(calcPasp - fields.paspOverride) <= 2) {
        it.selected = false;
        it.hint = 'auto-calc';
      }
    }
  }
  return items;
}

function markRedundantMbfOverrides(items, fields) {
  for (const reg of ['global', 'lad', 'lcx', 'rca', 'worstSeg']) {
    const rest = fields[`${reg}Rest`];
    const stress = fields[`${reg}Stress`];
    const ovr = fields[`${reg}MfrOverride`];
    if (posNum(rest) && posNum(stress) && posNum(ovr)) {
      if (Math.abs(stress / rest - ovr) <= 0.12) {
        const it = items.find((x) => x.key === `${reg}MfrOverride`);
        if (it) {
          it.selected = false;
          it.hint = 'auto-calc';
        }
      }
    }
  }
  return items;
}

function buildReviewItems(moduleId, fields, source, context = {}) {
  const dict = moduleId === 'diastolic'
    ? DIASTOLIC_FIELDS
    : moduleId === 'myocardial-blood-flow'
      ? MBF_FIELDS
      : EXERCISE_FIELDS;
  const items = [];
  for (const [key, value] of Object.entries(fields)) {
    const meta = dict[key];
    if (!meta || value === undefined || value === null || value === '') continue;
    let unit = meta.unit || '';
    if (moduleId === 'diastolic') unit = getDiastolicUnitLabel(meta, context);
    else if (key === 'speed') unit = fields.speedUnit || context.speedUnit || 'mph';
    else if (key === 'weight') unit = fields.weightUnit || context.weightUnit || 'kg';
    items.push({
      key,
      label: meta.label,
      value: meta.kind === 'boolean' ? Boolean(value) : String(value),
      unit,
      kind: meta.kind,
      options: meta.options || null,
      selected: true,
      hint: '',
      source,
    });
  }
  return items;
}

function sanitizeDiastolicNumber(meta, val) {
  const { num: n } = parseNumWithUnit(val);
  if (meta.kind === 'abs_pct') {
    if (!isNum(n)) return null;
    const abs = round(Math.abs(n), 2);
    return abs >= meta.min && abs <= meta.max ? abs : null;
  }
  if (meta.kind === 'signed' || meta.kind === 'signed_pct') {
    if (!isNum(n)) return null;
    const r = round(n, 2);
    return r >= meta.min && r <= meta.max ? r : null;
  }
  if (meta.kind === 'nonneg') {
    if (!nonNegNum(n)) return null;
    const r = round(n, 2);
    return r >= meta.min && r <= meta.max ? r : null;
  }
  if (!posNum(n)) return null;
  const r = round(n, 4);
  return r >= meta.min && r <= meta.max ? r : null;
}

export function buildVisionPrompt(moduleId, context = {}) {
  if (moduleId === 'diastolic') {
    const tab = getEffectiveDiastolicTab(context) || 'sinus';
    const targetUnit = context.velocityUnit === 'm/s' ? 'm/s' : 'cm/s';
    const keys = Object.keys(DIASTOLIC_FIELDS).join(', ');
    return [
      'You are reading a photograph or screenshot of an echocardiogram measurement screen or report (e.g., GE EchoPAC/Vivid, Philips EPIQ/IntelliSpace, Siemens Syngo, TomTec, or printed report).',
      'Extract ONLY measurements that are explicitly visible in the image. Never calculate, estimate, or invent missing values.',
      `Active calculator pathway: "${tab}". Target velocity unit: "${targetUnit}".`,
      'Return STRICT JSON ONLY (no prose outside JSON) in this exact schema:',
      '{ "velocityUnit": "cm/s" or "m/s", "values": { ... }, "notes": "brief caveats or unclear digits" }',
      `Allowed keys inside "values": ${keys}.`,
      'Rules:',
      '- Report velocityUnit matching the predominant unit for mitral E/A and e\' velocities (e.g. "m/s" if E is 0.85, "cm/s" if E is 85).',
      '- Mixed-unit screens are common (e.g., Mitral E/A in m/s and TDI e\' in cm/s on the same screen). When units differ per row, include the printed unit directly in the string value (e.g., "0.96 m/s" and "6.5 cm/s").',
      '- TR velocity and PR end-diastolic velocity are always in m/s.',
      '- DT, IVRT, and Ar−A are in ms. LAVi is mL/m². LVMI is g/m². Strain values (LARS, LV GLS, apical/mid/basal LS) are in %.',
      '- Omit any field that is not clearly visible.',
    ].join('\n');
  }

  if (moduleId === 'myocardial-blood-flow') {
    const keys = Object.keys(MBF_FIELDS).join(', ');
    return [
      'You are reading a photograph or screenshot of a cardiac PET myocardial blood flow (MBF / MFR / MBFR / CFR) workstation screen or report (e.g., INVIA 4DM, Cedars QPET, Syntermed ECTb, Siemens Syngo.MBF, HeartSee).',
      'Extract ONLY numbers and labels explicitly visible in the image. Never calculate, estimate, or invent missing values.',
      'CRITICAL COLUMN ORDER CHECK: Some tables display Stress | Rest | Reserve (e.g., ASNC/4DM), while others display Rest | Stress | Reserve (e.g., QPET/Syngo). Inspect the column headers carefully before mapping *Rest vs *Stress!',
      'Return STRICT JSON ONLY (no prose outside JSON) in this exact schema:',
      '{ "values": { ... }, "notes": "brief caveats, unclear digits, or column header order observed" }',
      `Allowed keys inside "values": ${keys}.`,
      'Rules:',
      '- "tracer" must be one of: rb82, n13, o15, f18_flurpiridaz.',
      '- "software" must be one of: 4dm, qpet, ectb, syngo, heartsee.',
      '- "stressor" must be one of: regadenoson, adenosine, dipyridamole, dobutamine.',
      '- "sex" must be "male" or "female".',
      '- All *Rest and *Stress MBF values are in mL/min/g (mL/g/min).',
      '- Map Global / Total / TOT / LV summary row to globalRest / globalStress / globalMfrOverride.',
      '- Omit any field that is not clearly visible.',
    ].join('\n');
  }

  const keys = Object.keys(EXERCISE_FIELDS).join(', ');
  return [
    'You are reading a photograph or screenshot of an exercise stress test summary or treadmill/cycle report (e.g., GE CASE, Mortara, Philips, Bruce/Modified Bruce/Naughton/Balke/Cycle printout).',
    'Extract ONLY values that are explicitly visible in the image. Never calculate, estimate, or invent missing values.',
    'Return STRICT JSON ONLY (no prose outside JSON) in this exact schema:',
    '{ "values": { ... }, "notes": "brief caveats or unclear digits" }',
    `Allowed keys inside "values": ${keys}.`,
    'Rules:',
    '- "protocol" must be one of: bruce, mod_bruce, naughton, balke_m, balke_f, custom_treadmill, cycle, direct.',
    '- "sex" must be "male" or "female".',
    '- "duration" must be formatted as "mm:ss" (e.g. "8:30").',
    '- "stDeviationMm" is absolute ST depression magnitude in mm (positive number, e.g. 1.5).',
    '- "anginaIndex" must be 0 (none), 1 (non-limiting), or 2 (exercise-limiting).',
    '- "onBetaBlocker" is true/false only if explicitly stated.',
    '- If 1-min or 2-min recovery HR (absolute bpm) is visible, use hrRec1 / hrRec2. If only HRR-1 / HRR-2 drop is shown, you may include hrr1 / hrr2 alongside peakHR.',
    '- Omit any field that is not clearly visible.',
  ].join('\n');
}

function extractJsonObject(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    return { parsed: null, error: 'Response did not contain a JSON object.' };
  }
  try {
    return { parsed: JSON.parse(cleaned.slice(start, end + 1)), error: null };
  } catch (err) {
    return { parsed: null, error: `Could not parse JSON: ${err.message}` };
  }
}

export function parseVisionResponse(moduleId, rawText, context = {}) {
  const { parsed, error } = extractJsonObject(rawText);
  if (!parsed || typeof parsed !== 'object') {
    return { items: [], rawText: String(rawText || ''), notes: '', error: error || 'Invalid Vision response.' };
  }
  const sourceObj = parsed.values && typeof parsed.values === 'object' ? parsed.values : parsed;
  const notes = typeof parsed.notes === 'string' ? parsed.notes.trim() : '';

  if (moduleId === 'diastolic') {
    const srcUnit = parsed.velocityUnit === 'm/s' ? 'm/s' : (parsed.velocityUnit === 'cm/s' ? 'cm/s' : null);
    const targetUnit = context.velocityUnit === 'm/s' ? 'm/s' : 'cm/s';
    const rawFields = {};

    for (const [k, v] of Object.entries(sourceObj)) {
      const meta = DIASTOLIC_FIELDS[k];
      if (!meta || v === null || v === undefined || v === '') continue;
      if (meta.kind === 'vel_inflow' || meta.kind === 'vel_tdi' || meta.kind === 'vel_lwave') {
        const converted = convertVelocityValue(v, srcUnit, targetUnit, meta.kind, meta);
        if (converted !== null) rawFields[k] = converted;
      } else {
        const num = sanitizeDiastolicNumber(meta, v);
        if (num !== null) rawFields[k] = num;
      }
    }

    const mapped = remapDiastolicFieldsForContext(rawFields, context);
    const items = markRedundantDiastolicOverrides(
      buildReviewItems('diastolic', mapped, 'Vision AI', context),
      mapped,
      context
    );
    return { items, rawText: String(rawText || ''), notes, error: null };
  }

  if (moduleId === 'myocardial-blood-flow') {
    const fields = {};
    for (const [k, v] of Object.entries(sourceObj)) {
      const meta = MBF_FIELDS[k];
      if (!meta || v === null || v === undefined || v === '') continue;
      if (k === 'sex') {
        const s = normalizeSex(v);
        if (s) fields.sex = s;
      } else if (k === 'tracer') {
        const s = String(v).toLowerCase();
        if (/flurp|f[\s-]?18|18f/.test(s)) fields.tracer = 'f18_flurpiridaz';
        else if (/n[\s-]?13|13n|nh3|ammon/.test(s)) fields.tracer = 'n13';
        else if (/o[\s-]?15|15o|h2o|water/.test(s)) fields.tracer = 'o15';
        else if (/rb|rubid/.test(s)) fields.tracer = 'rb82';
      } else if (k === 'software') {
        const s = String(v).toLowerCase();
        if (/4dm|corridor/.test(s)) fields.software = '4dm';
        else if (/qpet|cedar/.test(s)) fields.software = 'qpet';
        else if (/ectb|syntermed|emory/.test(s)) fields.software = 'ectb';
        else if (/syngo/.test(s)) fields.software = 'syngo';
        else if (/heartsee/.test(s)) fields.software = 'heartsee';
      } else if (k === 'stressor') {
        const s = String(v).toLowerCase();
        if (/regad|lexis/.test(s)) fields.stressor = 'regadenoson';
        else if (/aden/.test(s)) fields.stressor = 'adenosine';
        else if (/dipyr|persan/.test(s)) fields.stressor = 'dipyridamole';
        else if (/dobut/.test(s)) fields.stressor = 'dobutamine';
      } else {
        const { num: n } = parseNumWithUnit(v);
        if (!isNum(n)) continue;
        if (meta.kind === 'nonneg' ? nonNegNum(n) : posNum(n)) {
          if (n >= meta.min && n <= meta.max) {
            fields[k] = round(n, 2);
          }
        }
      }
    }
    const items = markRedundantMbfOverrides(
      buildReviewItems('myocardial-blood-flow', fields, 'Vision AI', context),
      fields
    );
    return { items, rawText: String(rawText || ''), notes, error: null };
  }

  // Exercise Capacity
  const fields = {};
  for (const [k, v] of Object.entries(sourceObj)) {
    if (v === null || v === undefined || v === '') continue;
    if (k === 'protocol') {
      const p = normalizeProtocol(v);
      if (p) fields.protocol = p;
    } else if (k === 'sex') {
      const s = normalizeSex(v);
      if (s) fields.sex = s;
    } else if (k === 'duration') {
      const d = formatDurationFromAny(v);
      if (d) fields.duration = d;
    } else if (k === 'anginaIndex') {
      const a = normalizeAngina(v);
      if (a !== null) fields.anginaIndex = a;
    } else if (k === 'onBetaBlocker') {
      if (typeof v === 'boolean') fields.onBetaBlocker = v;
      else if (/^(true|yes|1)$/i.test(String(v).trim())) fields.onBetaBlocker = true;
      else if (/^(false|no|0)$/i.test(String(v).trim())) fields.onBetaBlocker = false;
    } else if (k === 'speedUnit') {
      const su = String(v).toLowerCase();
      fields.speedUnit = /km|kph/.test(su) ? 'km/h' : 'mph';
    } else if (k === 'weightUnit') {
      const wu = String(v).toLowerCase();
      fields.weightUnit = /lb/.test(wu) ? 'lb' : 'kg';
    } else if (EXERCISE_FIELDS[k]) {
      const meta = EXERCISE_FIELDS[k];
      const { num: n, unit: parsedUnit } = parseNumWithUnit(v);
      if (!isNum(n)) continue;
      const clean = k === 'stDeviationMm' ? Math.abs(n) : n;
      if (meta.kind === 'nonneg' ? nonNegNum(clean) : posNum(clean)) {
        if (clean >= meta.min && clean <= meta.max) {
          fields[k] = round(clean, 2);
          if (k === 'speed' && (parsedUnit === 'mph' || parsedUnit === 'km/h') && !fields.speedUnit) {
            fields.speedUnit = parsedUnit;
          }
          if (k === 'weight' && (parsedUnit === 'kg' || parsedUnit === 'lb') && !fields.weightUnit) {
            fields.weightUnit = parsedUnit;
          }
        }
      }
    }
  }

  // Auto-select female Balke-Ware protocol if sex is female and male wasn't explicitly specified
  if (fields.protocol === 'balke_m' && fields.sex === 'female') {
    const rawProto = String(sourceObj.protocol || '').toLowerCase();
    if (!/\b(?:balke_m|male|men)\b/.test(rawProto)) {
      fields.protocol = 'balke_f';
    }
  }

  // Optional HRR-1 / HRR-2 back-calculation if model returned drops alongside peakHR
  const hrr1Parsed = parseNumWithUnit(sourceObj.hrr1).num;
  if (fields.hrRec1 === undefined && posNum(fields.peakHR) && posNum(hrr1Parsed) && fields.peakHR > hrr1Parsed) {
    fields.hrRec1 = Math.round(fields.peakHR - hrr1Parsed);
  }
  const hrr2Parsed = parseNumWithUnit(sourceObj.hrr2).num;
  if (fields.hrRec2 === undefined && posNum(fields.peakHR) && posNum(hrr2Parsed) && fields.peakHR > hrr2Parsed) {
    fields.hrRec2 = Math.round(fields.peakHR - hrr2Parsed);
  }

  const items = buildReviewItems('exercise-capacity', fields, 'Vision AI', context);
  return { items, rawText: String(rawText || ''), notes, error: null };
}

function joinLabelValueLines(lines) {
  const joined = [];
  for (let i = 0; i < lines.length; i++) {
    const cur = lines[i].trim();
    if (!cur) continue;
    const next = i + 1 < lines.length ? lines[i + 1].trim() : '';
    const curStripped = cur.replace(/[12][-\s]*min\b/gi, '').replace(/4\s*ch\b/gi, '');
    const isLabelOnly = next && !/\d/.test(curStripped) && /^[+-]?(?:\d|\.\d)/.test(next);
    if (isLabelOnly) {
      joined.push(`${cur} ${next}`);
      i++;
    } else {
      joined.push(cur);
    }
  }
  return joined.join(', ');
}

export function normalizeEchoOcrText(raw = '') {
  let text = cleanNumberCommas(String(raw || ''))
    .replace(/([esaESA])[’′`"″*°]/g, "$1'")
    .replace(/[’′`]/g, "'")
    .replace(/[–—−]/g, '-')
    .replace(/\|/g, ' ')
    .replace(/cm\s*\/\s*5\b/gi, 'cm/s')
    .replace(/\bm\s*\/\s*5\b/gi, 'm/s')
    .replace(/\b[Oo](\.\d+)/g, '0$1')
    .replace(/(\s|^)(\.\d+)/g, '$10$2');

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  text = joinLabelValueLines(lines);

  // Strip parenthetical method qualifiers (e.g. "LA Vol Ind (BP) 38") before label mapping
  text = text.replace(/\s*\((?:bp|biplane|4ch|2ch|3ch|ap[234]|simpson'?s?|avg|mean|med|lat|sep|tdi|pw|cw)\)/gi, '');

  // Order multi-word & E/e' vendor labels BEFORE bare E'/E/A labels
  return text
    .replace(/\be\s*\/\s*e'\s*(?:avg|mean|average)\b/gi, "Avg E/e'")
    .replace(/\b(?:avg|mean|average)\s+e\s*\/\s*e'\b/gi, "Avg E/e'")
    .replace(/\be\s*\/\s*e'\s*(?:med(?:ial)?|sep(?:t|tal)?)\b/gi, "Sep E/e'")
    .replace(/\b(?:med(?:ial)?|sep(?:t|tal)?)\s+e\s*\/\s*e'\b/gi, "Sep E/e'")
    .replace(/\be\s*\/\s*e'\s*lat(?:eral)?\b/gi, "Lat E/e'")
    .replace(/\blat(?:eral)?\s+e\s*\/\s*e'\b/gi, "Lat E/e'")
    .replace(/\b(?:mv|mitral)\s*e\s*\/\s*a(?:\s*ratio)?\b/gi, 'E/A')
    .replace(/\b(?:mv|mitral)\s*(?:dec(?:el(?:eration)?)?\s*t(?:ime)?|dect|dt)\b/gi, 'DT')
    .replace(/\bpv\s*d(?:-?wave)?\s*(?:dec(?:el(?:eration)?)?\s*t(?:ime)?|dect|dt)\b/gi, 'PVDDT')
    .replace(/\bdec(?:el(?:eration)?)?\s*t(?:ime)?\b/gi, 'DT')
    .replace(/\b(?:mv|mitral)\s*e\s*(?:peak\s*)?(?:vel(?:ocity)?|max)?\b/gi, 'E')
    .replace(/\b(?:mv|mitral)\s*a\s*(?:peak\s*)?(?:vel(?:ocity)?|max)?\b/gi, 'A')
    .replace(/\b(?:tdi\s*)?(?:med(?:ial)?|sep(?:t|tal)?)\s*e'\s*(?:vel(?:ocity)?)?\b/gi, "sep e'")
    .replace(/\be'\s*(?:med(?:ial)?|sep(?:t|tal)?)\s*(?:vel(?:ocity)?)?\b/gi, "sep e'")
    .replace(/\b(?:tdi\s*)?lat(?:eral)?\s*e'\s*(?:vel(?:ocity)?)?\b/gi, "lat e'")
    .replace(/\be'\s*lat(?:eral)?\s*(?:vel(?:ocity)?)?\b/gi, "lat e'")
    .replace(/\b(?:tdi\s*)?(?:med(?:ial)?|sep(?:t|tal)?|annular)\s*s'\s*(?:vel(?:ocity)?)?\b/gi, "s'")
    .replace(/\bs'\s*(?:med(?:ial)?|sep(?:t|tal)?)\s*(?:vel(?:ocity)?)?\b/gi, "s'")
    .replace(/\b(?:tdi\s*)?(?:med(?:ial)?|sep(?:t|tal)?|annular)\s*a'\s*(?:vel(?:ocity)?)?\b/gi, "a'")
    .replace(/\ba'\s*(?:med(?:ial)?|sep(?:t|tal)?)\s*(?:vel(?:ocity)?)?\b/gi, "a'")
    .replace(/\btr\s*(?:vmax|peak\s*vel(?:ocity)?|max\s*vel(?:ocity)?|vel(?:ocity)?)\b/gi, 'TR')
    .replace(/\bla\s*vol(?:ume)?\s*(?:\/|\s*per\s*)\s*bsa\b/gi, 'LAVi')
    .replace(/\bla\s*vol(?:ume)?\s*ind(?:ex)?\b/gi, 'LAVi')
    .replace(/\blavi\b/gi, 'LAVi')
    .replace(/\bla\s*(?:reservoir\s*)?strain\b/gi, 'LARS')
    .replace(/\blasr\b/gi, 'LARS')
    .replace(/\bpulm(?:onary)?\s*vein\s*s\s*\/\s*d\b/gi, 'PV S/D')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function normalizeStressOcrText(raw = '') {
  let text = cleanNumberCommas(String(raw || ''))
    .replace(/[–—−]/g, '-')
    .replace(/\|/g, ' ')
    .replace(/\b[Oo](\d:\d{2})\b/g, '0$1')
    .replace(/(\d)\s*:\s*(\d{2})/g, '$1:$2')
    .replace(/\bbpm\b/gi, '')
    .replace(/\bmm\s*hg\b/gi, '');

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  text = joinLabelValueLines(lines);

  return text
    .replace(/\bprotocol\s*[:=]\s*/gi, '')
    .replace(/\bstandard\s+bruce\b/gi, 'Bruce')
    .replace(/\bmodified\s+bruce\b/gi, 'Mod Bruce')
    .replace(/\bbalke[\s-]?ware\b/gi, 'Balke')
    .replace(/\b(?:total\s*)?ex(?:ercise)?\s*(?:time|dur(?:ation)?)\b/gi, 'Time')
    .replace(/\bduration\b/gi, 'Time')
    .replace(/\b(?:max(?:imum)?|peak)\s*(?:ex(?:ercise)?\s*)?(?:heart\s*rate|hr)\b/gi, 'Peak HR')
    .replace(/\b(?:rest(?:ing)?|pre[\s-]?ex(?:ercise)?|baseline)\s*(?:heart\s*rate|hr)\b/gi, 'Rest HR')
    .replace(/\b(?:1[-\s]*min(?:ute)?\s*(?:hr\s*)?rec(?:overy)?(?:\s*hr)?|rec(?:overy)?\s*(?:hr\s*)?1[-\s]*min(?:ute)?(?:\s*hr)?|rec\s*hr\s*1['’′])\b/gi, 'HR 1min')
    .replace(/\b(?:2[-\s]*min(?:ute)?\s*(?:hr\s*)?rec(?:overy)?(?:\s*hr)?|rec(?:overy)?\s*(?:hr\s*)?2[-\s]*min(?:ute)?(?:\s*hr)?|rec\s*hr\s*2['’′])\b/gi, 'HR 2min')
    .replace(/\b(?:rest(?:ing)?|pre[\s-]?ex(?:ercise)?|baseline)\s*(?:blood\s*pressure|bp)\b/gi, 'Rest BP')
    .replace(/\b(?:max(?:imum)?|peak)\s*(?:ex(?:ercise)?\s*)?(?:blood\s*pressure|bp)\b/gi, 'Peak BP')
    .replace(/\b(?:max(?:imum)?|peak)\s*st(?:\s*(?:depression|level|change|deviation))?\b/gi, 'ST')
    .replace(/\b(?:max(?:imum)?\s*workload|peak\s*mets?|achieved\s*mets?)\b/gi, 'METs')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function normalizeMbfOcrText(raw = '') {
  return String(raw || '')
    .split(/\r?\n/)
    .flatMap((line) => line
      .split(/\s*\|\s*(?=(?:global|tot(?:al)?|lv(?:\s+global)?|whole\s*lv|myocardium|myo|lad|lcx|cx|circumflex|rca|worst(?:\s*seg)?|min\s*seg)\b|(?:stress\b[^|]{0,25}\brest\b|rest\b[^|]{0,25}\bstress\b))/i))
    .map((line) => cleanNumberCommas(line)
      .replace(/[–—−]/g, '-')
      .replace(/\|/g, ' ')
      .replace(/\b[Oo](\.\d+)/g, '0$1')
      .replace(/(\s|^)(\.\d+)/g, '$10$2')
      .replace(/m\s*l\s*\/\s*(?:min\s*\/\s*g|g\s*\/\s*min)/gi, ' ')
      .replace(/\b(?:ml\/g|cc\/min\/g)\b/gi, ' ')
      .replace(/\blcx\b|\bcx\b/gi, 'LCx')
      .replace(/^\s*(?:tot(?:al)?|lv(?:\s+global)?|whole\s*lv|myocardium|myo|global)\b/i, 'Global')
      .replace(/\s{2,}/g, ' ')
      .trim()
    )
    .filter(Boolean)
    .join('\n');
}

export function parseOcrText(moduleId, rawText, context = {}) {
  const raw = String(rawText || '').trim();
  if (!raw) return { items: [], rawText: '', normalizedText: '', notes: '' };

  if (moduleId === 'myocardial-blood-flow') {
    const normalizedText = normalizeMbfOcrText(raw);
    const { fields } = parseMbfQuickPaste(normalizedText);
    const cleaned = {};
    for (const [k, v] of Object.entries(fields)) {
      const meta = MBF_FIELDS[k];
      if (!meta) continue;
      if (meta.kind === 'enum') {
        if (meta.options && meta.options.some(([opt]) => opt === v)) {
          cleaned[k] = v;
        }
      } else if (meta.kind === 'nonneg') {
        if (nonNegNum(v) && v >= meta.min && v <= meta.max) cleaned[k] = v;
      } else if (posNum(v) && v >= meta.min && v <= meta.max) {
        cleaned[k] = v;
      }
    }
    const items = markRedundantMbfOverrides(
      buildReviewItems('myocardial-blood-flow', cleaned, 'On-Device OCR', context),
      cleaned
    );
    return { items, rawText: raw, normalizedText, notes: '' };
  }

  if (moduleId === 'diastolic') {
    const targetUnit = context.velocityUnit === 'm/s' ? 'm/s' : 'cm/s';
    const normalizedText = normalizeEchoOcrText(raw);

    // Extract PVDDT first and strip it so parseQuickMeasurements won't collide with mitral DT
    const extraFields = {};
    let forBaseParser = normalizedText;
    const mPvDdt = normalizedText.match(/\bpvddt\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(?:ms)?\b/i);
    if (mPvDdt) {
      extraFields.pvDDT = Number(mPvDdt[1]);
      forBaseParser = normalizedText.replace(mPvDdt[0], ' ');
    }

    const { fields: baseFields } = parseQuickMeasurements(forBaseParser, targetUnit);
    Object.assign(extraFields, baseFields);

    const mEF = normalizedText.match(/\b(?:lv)?ef\s*[:=]?\s*(\d{2}(?:\.\d+)?)\s*%?/i);
    if (mEF) extraFields.lvef = Number(mEF[1]);

    const mSPrime = normalizedText.match(/\bs'\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i);
    if (mSPrime) {
      const conv = convertVelocityValue(mSPrime[2] ? `${mSPrime[1]} ${mSPrime[2]}` : mSPrime[1], null, targetUnit, 'vel_tdi', DIASTOLIC_FIELDS.sPrime);
      if (conv !== null) extraFields.sPrime = conv;
    }

    const mAPrime = normalizedText.match(/\ba'\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i);
    if (mAPrime) {
      const conv = convertVelocityValue(mAPrime[2] ? `${mAPrime[1]} ${mAPrime[2]}` : mAPrime[1], null, targetUnit, 'vel_tdi', DIASTOLIC_FIELDS.aPrime);
      if (conv !== null) extraFields.aPrime = conv;
    }

    const mAnnEPrime = normalizedText.match(/\bannular\s+e'\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i);
    if (mAnnEPrime) {
      const conv = convertVelocityValue(mAnnEPrime[2] ? `${mAnnEPrime[1]} ${mAnnEPrime[2]}` : mAnnEPrime[1], null, targetUnit, 'vel_tdi', DIASTOLIC_FIELDS.ePrime);
      if (conv !== null) extraFields.ePrime = conv;
    }

    const mHV = normalizedText.match(/\bhv\s*(?:rev(?:ersal)?\s*\/?\s*fwd|ratio)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    if (mHV) extraFields.hvRevRatio = Number(mHV[1]);

    const mESr = normalizedText.match(/\be\s*\/\s*sr[_\s-]?ivr\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    if (mESr) extraFields.eSrIvr = Number(mESr[1]);

    const mEVp = normalizedText.match(/\be\s*\/\s*vp(?:\s*ratio)?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    if (mEVp) extraFields.eVp = Number(mEVp[1]);

    const mAccel = normalizedText.match(/\b(?:peak\s*e\s*)?accel(?:eration)?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    if (mAccel) extraFields.peakAccel = Number(mAccel[1]);

    // Segmental longitudinal strain (Amyloid) — guard mean apical/basal from matching septal apical/basal
    const mSepAp = normalizedText.match(/\b(?:4ch\s*)?septal\s*apical\s*(?:ls|strain)\s*[:=]?\s*([+-]?\d+(?:\.\d+)?)\s*%?/i);
    if (mSepAp) extraFields.sepApicalLS = Number(mSepAp[1]);
    const mSepBa = normalizedText.match(/\b(?:4ch\s*)?septal\s*basal\s*(?:ls|strain)\s*[:=]?\s*([+-]?\d+(?:\.\d+)?)\s*%?/i);
    if (mSepBa) extraFields.sepBasalLS = Number(mSepBa[1]);
    const mAp = normalizedText.match(/(?<!septal\s+)\b(?:mean\s+)?apical\s*(?:ls|strain)\s*[:=]?\s*([+-]?\d+(?:\.\d+)?)\s*%?/i);
    if (mAp) extraFields.apicalLS = Number(mAp[1]);
    const mMid = normalizedText.match(/\b(?:mean\s+)?mid\s*(?:ls|strain)\s*[:=]?\s*([+-]?\d+(?:\.\d+)?)\s*%?/i);
    if (mMid) extraFields.midLS = Number(mMid[1]);
    const mBas = normalizedText.match(/(?<!septal\s+)\b(?:mean\s+)?basal\s*(?:ls|strain)\s*[:=]?\s*([+-]?\d+(?:\.\d+)?)\s*%?/i);
    if (mBas) extraFields.basalLS = Number(mBas[1]);

    const sanitized = {};
    for (const [k, v] of Object.entries(extraFields)) {
      const meta = DIASTOLIC_FIELDS[k];
      if (!meta) continue;
      if (meta.kind === 'vel_inflow' || meta.kind === 'vel_tdi' || meta.kind === 'vel_lwave') {
        const cmVal = targetUnit === 'm/s' ? v * 100 : v;
        if (posNum(cmVal) && cmVal >= meta.min && cmVal <= meta.max) sanitized[k] = round(v, 4);
      } else {
        const clean = sanitizeDiastolicNumber(meta, v);
        if (clean !== null) sanitized[k] = clean;
      }
    }

    const mapped = remapDiastolicFieldsForContext(sanitized, context);
    const items = markRedundantDiastolicOverrides(
      buildReviewItems('diastolic', mapped, 'On-Device OCR', context),
      mapped,
      context
    );
    return { items, rawText: raw, normalizedText, notes: '' };
  }

  const normalizedText = normalizeStressOcrText(raw);
  const { fields } = parseExerciseQuickPaste(normalizedText);
  const cleaned = {};
  for (const [k, v] of Object.entries(fields)) {
    if (k === 'anginaIndex') {
      const a = normalizeAngina(v);
      if (a !== null) cleaned[k] = a;
    } else if (k === 'protocol') {
      const p = normalizeProtocol(v);
      if (p) cleaned[k] = p;
    } else if (k === 'sex') {
      const s = normalizeSex(v);
      if (s) cleaned[k] = s;
    } else if (k === 'duration') {
      const d = formatDurationFromAny(v) || String(v).trim();
      if (d) cleaned[k] = d;
    } else if (EXERCISE_FIELDS[k]) {
      cleaned[k] = v;
    }
  }
  const items = buildReviewItems('exercise-capacity', cleaned, 'On-Device OCR', context);
  return { items, rawText: raw, normalizedText, notes: '' };
}
