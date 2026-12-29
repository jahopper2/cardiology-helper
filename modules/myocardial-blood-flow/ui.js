/**
 * Cardiology Helper — Module 3: PET Myocardial Blood Flow & MFR Interactive UI
 * Non-destructive mountSubTab() / updateLiveOutputs() architecture.
 */

import {
  TRACER_SPECS,
  FLURPIRIDAZ_CUTOFFS,
  REFINE_PET_PERCENTILES,
  CFC_ZONES,
  VASODILATOR_HR_CUTOFFS,
  QC_ITEMS,
  computeStressorDosing,
  evaluateQcChecklist,
  evaluateVasodilatorHR,
  parseMbfQuickPaste,
  gradeMyocardialBloodFlow,
  gradeSpecialPopulation,
  formatOrdinal,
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

let mbfScanFeedbackTimer = null;

const DEFAULT_STATE = () => ({
  subTab: 'interpreter', // 'interpreter' | 'special' | 'qc_stress' | 'reference'
  specialSub: 'cav', // 'cav' | 'cmd' | 'confounders' | 'cmr'
  vizMode: 'algorithm', // 'algorithm' | 'cfc'
  reportStyle: 'full', // 'concise' | 'full' | 'teaching'
  guardsOpen: null,
  worstSegOpen: false,
  interp: {
    age: '',
    sex: 'male',
    tracer: 'rb82',
    software: '4dm',
    stressor: 'regadenoson',
    clinicalContext: 'no_known_cad',
    rppMode: 'uncorrected',
    symptomatic: false,
    qcStatus: 'pass',
    globalRest: '',
    globalStress: '',
    globalMfrOverride: '',
    ladRest: '',
    ladStress: '',
    ladMfrOverride: '',
    lcxRest: '',
    lcxStress: '',
    lcxMfrOverride: '',
    rcaRest: '',
    rcaStress: '',
    rcaMfrOverride: '',
    worstSegRest: '',
    worstSegStress: '',
    worstSegMfrOverride: '',
    restHR: '',
    restSBP: '',
    stressHR: '',
    stressSBP: '',
    perfusionDefect: 'none',
    defectTerritory: '',
    sss: '',
    sds: '',
    restLvef: '',
    stressLvef: '',
    tidPresent: false,
    tidRatio: '',
    cacs: '',
    cacVisual: '',
    splenicSwitchOff: 'not_assessed',
    stressEcgIschemia: false,
    guards: {
      esrd: false,
      priorCabg: false,
      largePriorMi: false,
      suspectedCaffeine: false,
      severeMRAR: false,
      nonischemicCm: false,
      esld: false,
      racNotApplied: false,
    },
  },
  special: {
    cav: {
      restMbf: '',
      stressMbf: '',
      mfrOverride: '',
      restHR: '',
      restSBP: '',
      stressSBP: '',
      stressDBP: '',
      stressMapOverride: '',
      lvef: '',
      perfusionAbnormal: false,
      earlyPostOht: false,
      plannedStressor: 'regadenoson',
    },
    cmd: {
      sex: 'female',
      age: '',
      globalRest: '',
      globalStress: '',
      globalMfrOverride: '',
      cacs: '',
      obstructiveCadExcluded: false,
      symptomatic: true,
      cptRestMbf: '',
      cptStressMbf: '',
      cptTracer: 'rb82',
    },
    confounders: {
      scenario: 'large_mi',
      globalMfr: '',
      nonInfarctMfr: '',
      infarctRestMbf: '',
      infarctStressMbf: '',
      meldScore: '',
      cmSubtype: 'dcm',
    },
    cmr: {
      restMbf: '',
      stressMbf: '',
      mprOverride: '',
      endoMpr: '',
      endoEpiRatio: '',
      eGFR: '',
      priorMiPci: false,
      nocadCmdWorkup: false,
    },
  },
  qc: {
    ctacAligned: 'pass',
    roiPlaced: 'pass',
    motionCorrected: 'pass',
    tacValid: 'pass',
    fitValid: 'pass',
  },
  dosing: {
    tracer: 'rb82',
    stressor: 'regadenoson',
    weight: '80',
    weightUnit: 'kg',
    restHR: '',
    stressHR: '',
    flags: {
      activeSeizure6m: false,
      activeWheezing: false,
      oralDipyridamole48h: false,
      caffeine12h: false,
      caffeine24h: false,
      avBlockMobitz2: false,
      heartTransplant: false,
      esld: false,
      ppiUse: false,
      lbbbPaced: false,
      coronaryAnomaly: false,
    },
  },
});

const PRESETS = {
  asnc_case1_normal: {
    subTab: 'interpreter',
    interp: {
      age: '58', sex: 'male', tracer: 'rb82', software: '4dm', stressor: 'dipyridamole',
      clinicalContext: 'no_known_cad', rppMode: 'uncorrected', symptomatic: false, qcStatus: 'pass',
      globalRest: '1.16', globalStress: '3.94', globalMfrOverride: '3.38',
      ladRest: '1.20', ladStress: '4.13', ladMfrOverride: '3.44',
      lcxRest: '1.12', lcxStress: '3.40', lcxMfrOverride: '3.06',
      rcaRest: '1.13', rcaStress: '4.12', rcaMfrOverride: '3.60',
      perfusionDefect: 'none', defectTerritory: '', restLvef: '62', stressLvef: '68',
      cacs: '0', splenicSwitchOff: 'present',
    },
  },
  asnc_case2_mvd: {
    subTab: 'interpreter',
    interp: {
      age: '71', sex: 'male', tracer: 'rb82', software: '4dm', stressor: 'regadenoson',
      clinicalContext: 'no_known_cad', rppMode: 'uncorrected', symptomatic: true, qcStatus: 'pass',
      globalRest: '0.84', globalStress: '1.11', globalMfrOverride: '1.33',
      ladRest: '0.89', ladStress: '1.11', ladMfrOverride: '1.36',
      lcxRest: '0.91', lcxStress: '1.15', lcxMfrOverride: '1.26',
      rcaRest: '0.84', rcaStress: '1.11', rcaMfrOverride: '1.32',
      perfusionDefect: 'none', restLvef: '60', stressLvef: '54',
      cacs: '1545', splenicSwitchOff: 'present',
    },
  },
  asnc_case3_caffeine: {
    subTab: 'interpreter',
    interp: {
      age: '64', sex: 'male', tracer: 'rb82', software: '4dm', stressor: 'regadenoson',
      clinicalContext: 'no_known_cad', rppMode: 'uncorrected', symptomatic: true, qcStatus: 'pass',
      globalRest: '0.91', globalStress: '1.09', globalMfrOverride: '1.12',
      ladRest: '0.80', ladStress: '0.90', ladMfrOverride: '1.10',
      lcxRest: '0.98', lcxStress: '1.08', lcxMfrOverride: '1.11',
      rcaRest: '1.05', rcaStress: '1.21', rcaMfrOverride: '1.15',
      perfusionDefect: 'none', restLvef: '60', stressLvef: '60',
      cacs: '', splenicSwitchOff: 'absent',
    },
  },
  asnc_case4_cmd: {
    subTab: 'interpreter',
    interp: {
      age: '62', sex: 'female', tracer: 'rb82', software: '4dm', stressor: 'regadenoson',
      clinicalContext: 'inoca_cmd', rppMode: 'uncorrected', symptomatic: true, qcStatus: 'pass',
      globalRest: '0.54', globalStress: '0.98', globalMfrOverride: '1.81',
      ladRest: '0.51', ladStress: '0.91', ladMfrOverride: '1.79',
      lcxRest: '0.56', lcxStress: '0.95', lcxMfrOverride: '1.76',
      rcaRest: '0.57', rcaStress: '1.03', rcaMfrOverride: '1.82',
      perfusionDefect: 'none', restLvef: '64', stressLvef: '70',
      cacs: '0', splenicSwitchOff: 'present',
    },
  },
  asnc_case5_1vd: {
    subTab: 'interpreter',
    interp: {
      age: '65', sex: 'male', tracer: 'rb82', software: '4dm', stressor: 'regadenoson',
      clinicalContext: 'no_known_cad', rppMode: 'uncorrected', symptomatic: true, qcStatus: 'pass',
      globalRest: '1.10', globalStress: '2.08', globalMfrOverride: '1.89',
      ladRest: '1.14', ladStress: '1.74', ladMfrOverride: '1.53',
      lcxRest: '1.08', lcxStress: '2.08', lcxMfrOverride: '2.01',
      rcaRest: '1.09', rcaStress: '2.90', rcaMfrOverride: '2.66',
      perfusionDefect: 'single_rev', defectTerritory: 'lad', sds: '6',
      restLvef: '60', stressLvef: '66', cacs: '240',
    },
  },
  asnc_case6_lm_mvd: {
    subTab: 'interpreter',
    interp: {
      age: '72', sex: 'male', tracer: 'rb82', software: '4dm', stressor: 'regadenoson',
      clinicalContext: 'no_known_cad', rppMode: 'uncorrected', symptomatic: true, qcStatus: 'pass',
      globalRest: '0.76', globalStress: '1.18', globalMfrOverride: '1.56',
      ladRest: '0.71', ladStress: '1.12', ladMfrOverride: '1.57',
      lcxRest: '0.87', lcxStress: '1.45', lcxMfrOverride: '1.66',
      rcaRest: '0.75', rcaStress: '1.30', rcaMfrOverride: '1.47',
      perfusionDefect: 'single_rev', defectTerritory: 'rca', sds: '4',
      restLvef: '58', stressLvef: '57', cacs: '916',
    },
  },
  asnc_case7_high_rpp: {
    subTab: 'interpreter',
    interp: {
      age: '66', sex: 'female', tracer: 'rb82', software: '4dm', stressor: 'regadenoson',
      clinicalContext: 'no_known_cad', rppMode: 'uncorrected', symptomatic: false, qcStatus: 'pass',
      globalRest: '1.40', globalStress: '2.21', globalMfrOverride: '1.58',
      ladRest: '1.47', ladStress: '2.33', ladMfrOverride: '1.54',
      lcxRest: '1.35', lcxStress: '2.12', lcxMfrOverride: '1.62',
      rcaRest: '1.40', rcaStress: '2.16', rcaMfrOverride: '1.54',
      restHR: '98', restSBP: '158',
      perfusionDefect: 'none', restLvef: '68', stressLvef: '74', cacs: '350',
    },
  },
  asnc_case8_steal: {
    subTab: 'interpreter',
    vizMode: 'cfc',
    interp: {
      age: '74', sex: 'male', tracer: 'rb82', software: '4dm', stressor: 'regadenoson',
      clinicalContext: 'known_cad', rppMode: 'uncorrected', symptomatic: true, qcStatus: 'pass',
      globalRest: '0.38', globalStress: '0.43', globalMfrOverride: '1.11',
      ladRest: '0.39', ladStress: '0.51', ladMfrOverride: '1.30',
      lcxRest: '0.41', lcxStress: '0.35', lcxMfrOverride: '0.85',
      rcaRest: '0.35', rcaStress: '0.34', rcaMfrOverride: '0.96',
      perfusionDefect: 'single_rev', defectTerritory: 'lcx', sds: '7',
      restLvef: '52', stressLvef: '45', cacs: '1820',
    },
  },
  flurpiridaz_4dm: {
    subTab: 'interpreter',
    worstSegOpen: true,
    interp: {
      age: '63', sex: 'female', tracer: 'f18_flurpiridaz', software: '4dm', stressor: 'regadenoson',
      clinicalContext: 'no_known_cad', rppMode: 'uncorrected', symptomatic: true, qcStatus: 'pass',
      globalRest: '0.82', globalStress: '1.95', globalMfrOverride: '',
      ladRest: '0.80', ladStress: '1.48', ladMfrOverride: '1.85',
      lcxRest: '0.84', lcxStress: '2.32', lcxMfrOverride: '',
      rcaRest: '0.82', rcaStress: '2.25', rcaMfrOverride: '',
      worstSegRest: '0.78', worstSegStress: '1.30', worstSegMfrOverride: '',
      perfusionDefect: 'single_rev', defectTerritory: 'lad', sds: '5',
      restLvef: '61', stressLvef: '66', cacs: '180',
    },
  },
  refine_young_discord: {
    subTab: 'interpreter',
    interp: {
      age: '40', sex: 'male', tracer: 'rb82', software: 'qpet', stressor: 'regadenoson',
      clinicalContext: 'no_known_cad', rppMode: 'uncorrected', symptomatic: true, qcStatus: 'pass',
      globalRest: '0.85', globalStress: '1.83', globalMfrOverride: '',
      perfusionDefect: 'none', restLvef: '62', stressLvef: '68', cacs: '0',
    },
  },
  cav_transplant: {
    subTab: 'special',
    specialSub: 'cav',
    cav: {
      restMbf: '1.22', stressMbf: '2.05', mfrOverride: '',
      restHR: '102', restSBP: '134', stressSBP: '124', stressDBP: '78',
      stressMapOverride: '', lvef: '58', perfusionAbnormal: false,
      earlyPostOht: true, plannedStressor: 'regadenoson',
    },
  },
};

let state = DEFAULT_STATE();
let rootEl = null;

function byId(id) {
  return rootEl ? rootEl.querySelector(`#${id}`) : null;
}

function buildInterpreterInput() {
  const s = state.interp;
  return {
    age: numVal(s.age),
    sex: s.sex,
    tracer: s.tracer,
    software: s.software,
    stressor: s.stressor,
    clinicalContext: s.clinicalContext,
    rppMode: s.rppMode,
    symptomatic: s.symptomatic,
    qcStatus: s.qcStatus,
    reportStyle: state.reportStyle,
    globalRest: numVal(s.globalRest),
    globalStress: numVal(s.globalStress),
    globalMfrOverride: numVal(s.globalMfrOverride),
    ladRest: numVal(s.ladRest),
    ladStress: numVal(s.ladStress),
    ladMfrOverride: numVal(s.ladMfrOverride),
    lcxRest: numVal(s.lcxRest),
    lcxStress: numVal(s.lcxStress),
    lcxMfrOverride: numVal(s.lcxMfrOverride),
    rcaRest: numVal(s.rcaRest),
    rcaStress: numVal(s.rcaStress),
    rcaMfrOverride: numVal(s.rcaMfrOverride),
    worstSegRest: numVal(s.worstSegRest),
    worstSegStress: numVal(s.worstSegStress),
    worstSegMfrOverride: numVal(s.worstSegMfrOverride),
    restHR: numVal(s.restHR),
    restSBP: numVal(s.restSBP),
    stressHR: numVal(s.stressHR),
    stressSBP: numVal(s.stressSBP),
    perfusionDefect: s.perfusionDefect,
    defectTerritory: s.defectTerritory,
    sss: numVal(s.sss),
    sds: numVal(s.sds),
    restLvef: numVal(s.restLvef),
    stressLvef: numVal(s.stressLvef),
    tidPresent: s.tidPresent,
    tidRatio: numVal(s.tidRatio),
    cacs: numVal(s.cacs),
    cacVisual: s.cacVisual,
    splenicSwitchOff: s.splenicSwitchOff,
    stressEcgIschemia: s.stressEcgIschemia,
    guards: s.guards,
  };
}

function computeSpecialResult() {
  const sub = state.specialSub;
  const raw = state.special[sub];
  const parsed = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'boolean') parsed[k] = v;
    else if (['sex', 'plannedStressor', 'cptTracer', 'scenario', 'cmSubtype'].includes(k)) parsed[k] = v;
    else parsed[k] = numVal(v);
  }
  return gradeSpecialPopulation(sub, parsed);
}

// ============================================================================
// LIVE SVGs: 1) ASNC ALGORITHM PATH, 2) GOULD / CENTURY CFC 2D FLOW MAP
// ============================================================================

function renderAlgorithmSvg(res) {
  const has = (id) => res.trace.includes(id);
  const cls = (id, kind = 'active') => (has(id) ? `flow-node-${kind}` : 'flow-node');

  const row2Col = has('mfr_lt12') ? 1 : (has('mfr_12_17') || has('mfr_low')) ? 2 : (has('mfr_17_20') || has('focal_defect') || has('scar_pathway')) ? 3 : (has('mfr_gt2') || has('mfr_normal')) ? 4 : 0;
  const row3Col = has('nondiagnostic') ? 1 : (has('high_risk_mvd') || has('very_high_risk') || has('upgrade_mvd') || has('cmd_inoca') || has('mvd_vs_cmd') || has('high_rest_rpp')) ? 2 : (has('single_vessel_cad') || has('focal_cad') || has('mild_interm') || has('scar_pathway')) ? 3 : (has('low_risk_normal') || has('focal_sidebranch') || has('discordant_preserved')) ? 4 : 0;
  const row4Col = (has('nondiagnostic') || has('cmd_inoca') || has('high_rest_rpp')) ? 1 : (has('high_risk_mvd') || has('very_high_risk') || has('upgrade_mvd') || has('mvd_vs_cmd')) ? 2 : (has('single_vessel_cad') || has('focal_cad') || has('mild_interm') || has('scar_pathway')) ? 3 : (has('low_risk_normal') || has('focal_sidebranch') || has('discordant_preserved')) ? 4 : 0;

  const r2X = { 1: 78, 2: 228, 3: 388, 4: 553 };
  const r4X = { 1: 90, 2: 254, 3: 413, 4: 562 };
  const row2To3Active = row2Col && row3Col
    ? (row2Col === row3Col
        ? `<path d="M${r2X[row2Col]} 124 L${r2X[row3Col]} 158" class="flow-edge-active" />`
        : `<path d="M${r2X[row2Col]} 124 L${r2X[row2Col]} 141 L${r2X[row3Col]} 141 L${r2X[row3Col]} 158" class="flow-edge-active" />`)
    : '';
  const row3To4Active = row3Col && row4Col
    ? (row3Col === row4Col
        ? `<path d="M${r2X[row3Col]} 202 L${r4X[row4Col]} 232" class="flow-edge-active" />`
        : `<path d="M${r2X[row3Col]} 202 L${r2X[row3Col]} 217 L${r4X[row4Col]} 217 L${r4X[row4Col]} 232" class="flow-edge-active" />`)
    : '';

  return `<svg viewBox="0 0 640 315" class="w-full min-w-[520px] sm:min-w-0 h-auto" role="img" aria-label="ASNC MBF Diagnostic Algorithm Path">
    <rect x="190" y="8" width="260" height="40" rx="7" class="${cls('qc_gate', 'active')}" />
    <text x="320" y="26" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Step 1 · Mandatory QC Gate</text>
    <text x="320" y="41" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Alignment · ROI · Motion · TAC · Valve</text>

    <path d="M450 28 L492 28" class="${has('qc_fail') || has('invalid_valve') ? 'flow-edge-active' : 'flow-edge'}" />
    <rect x="492" y="10" width="138" height="36" rx="6" class="${has('qc_fail') || has('invalid_valve') ? 'flow-node-warn' : 'flow-node'}" />
    <text x="561" y="26" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">${has('invalid_valve') ? 'Severe MR/AR' : 'QC Fail'}</text>
    <text x="561" y="40" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Do Not Report</text>

    <path d="M320 48 L320 72 M78 72 L553 72 M78 72 L78 86 M228 72 L228 86 M388 72 L388 86 M553 72 L553 86" class="flow-edge" />
    ${row2Col ? `<path d="M320 48 L320 72 L${r2X[row2Col]} 72 L${r2X[row2Col]} 86" class="flow-edge-active" />` : ''}

    <rect x="14" y="86" width="128" height="38" rx="6" class="${cls('mfr_lt12', 'elevated')}" />
    <text x="78" y="103" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">MFR &lt; 1.2</text>
    <text x="78" y="118" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Flat / No Rise</text>

    <rect x="154" y="86" width="148" height="38" rx="6" class="${row2Col === 2 ? 'flow-node-elevated' : 'flow-node'}" />
    <text x="228" y="103" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">MFR 1.2–&lt;1.7</text>
    <text x="228" y="118" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Abnormal / Low</text>

    <rect x="314" y="86" width="148" height="38" rx="6" class="${row2Col === 3 ? 'flow-node-warn' : 'flow-node'}" />
    <text x="388" y="103" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">1.7–${res.mfrNormalCutoff} / Focal</text>
    <text x="388" y="118" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Borderline / 1VD</text>

    <rect x="476" y="86" width="154" height="38" rx="6" class="${row2Col === 4 ? 'flow-node-normal' : 'flow-node'}" />
    <text x="553" y="103" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">MFR &gt; ${res.mfrNormalCutoff}</text>
    <text x="553" y="118" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Preserved Reserve</text>

    <path d="M78 124 L78 158 M228 124 L228 158 M388 124 L388 158 M553 124 L553 158" class="flow-edge" />
    ${row2To3Active}

    <rect x="14" y="158" width="128" height="44" rx="6" class="${has('nondiagnostic') ? 'flow-node-warn' : 'flow-node'}" />
    <text x="78" y="177" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Caffeine /</text>
    <text x="78" y="193" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Non-Diagnostic</text>

    <rect x="154" y="158" width="148" height="44" rx="6" class="${has('high_risk_mvd') || has('very_high_risk') || has('upgrade_mvd') ? 'flow-node-elevated' : has('cmd_inoca') || has('mvd_vs_cmd') ? 'flow-node-warn' : has('high_rest_rpp') ? 'flow-node-active' : 'flow-node'}" />
    <text x="228" y="177" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">MPI / CACS /</text>
    <text x="228" y="193" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">LVEF · Rest RPP</text>

    <rect x="314" y="158" width="148" height="44" rx="6" class="${has('single_vessel_cad') || has('focal_cad') || has('scar_pathway') ? 'flow-node-warn' : has('mild_interm') ? 'flow-node-active' : 'flow-node'}" />
    <text x="388" y="177" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Regional Concord.</text>
    <text x="388" y="193" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">1VD · Scar · Age</text>

    <rect x="476" y="158" width="154" height="44" rx="6" class="${has('low_risk_normal') ? 'flow-node-normal' : has('focal_sidebranch') || has('discordant_preserved') ? 'flow-node-active' : 'flow-node'}" />
    <text x="553" y="177" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">NPV &gt;95% LM/3VD</text>
    <text x="553" y="193" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Check Seg / Pct</text>

    <path d="M78 202 L90 232 M228 202 L254 232 M388 202 L413 232 M553 202 L562 232" class="flow-edge" />
    ${row3To4Active}

    <rect x="14" y="232" width="152" height="58" rx="6" class="${has('cmd_inoca') ? 'flow-node-warn' : has('high_rest_rpp') ? 'flow-node-active' : has('nondiagnostic') ? 'flow-node-warn' : 'flow-node'}" />
    <text x="90" y="253" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">${has('high_rest_rpp') ? 'High Rest MBF' : has('nondiagnostic') ? 'Repeat Off' : 'CMD / INOCA'}</text>
    <text x="90" y="269" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">${has('high_rest_rpp') ? 'Use RPP / Stress' : has('nondiagnostic') ? 'Caffeine / Dobut.' : 'Low CAC · CCTA'}</text>

    <rect x="176" y="232" width="156" height="58" rx="6" class="${has('high_risk_mvd') || has('very_high_risk') || has('upgrade_mvd') ? 'flow-node-elevated' : has('mvd_vs_cmd') ? 'flow-node-warn' : 'flow-node'}" />
    <text x="254" y="253" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">LM / MVD Risk</text>
    <text x="254" y="269" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Cath / Revasc</text>

    <rect x="342" y="232" width="142" height="58" rx="6" class="${has('single_vessel_cad') || has('focal_cad') || has('scar_pathway') ? 'flow-node-warn' : has('mild_interm') ? 'flow-node-active' : 'flow-node'}" />
    <text x="413" y="253" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">1VD / Interm.</text>
    <text x="413" y="269" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">Focal Therapy</text>

    <rect x="494" y="232" width="136" height="58" rx="6" class="${has('low_risk_normal') ? 'flow-node-normal' : has('focal_sidebranch') || has('discordant_preserved') ? 'flow-node-active' : 'flow-node'}" />
    <text x="562" y="253" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Low Risk</text>
    <text x="562" y="269" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">&lt;0.5%/yr Death</text>
  </svg>`;
}

function renderCfcMapSvg(res) {
  const xMin = 0;
  const xMax = 3.5;
  const yMin = 0;
  const yMax = 4.2;
  const px = 54;
  const py = 16;
  const pw = 386;
  const ph = 248;

  const toX = (s) => px + (Math.max(xMin, Math.min(xMax, s)) / xMax) * pw;
  const toY = (m) => py + ph - (Math.max(yMin, Math.min(yMax, m)) / yMax) * ph;

  // Nested L-shaped Gould/CENTURY CFC zones drawn largest -> smallest
  const zoneRect = (stressMax, mfrMax, color) => {
    const rx = px;
    const ry = toY(mfrMax);
    const rw = toX(stressMax) - px;
    const rh = toY(0) - ry;
    return `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${rw.toFixed(1)}" height="${rh.toFixed(1)}" fill="${color}" />`;
  };

  // Dashed Rest Flow iso-lines: MFR = Stress / Rest
  const restLines = [0.5, 1.0, 1.5, 2.0].map((rVal) => {
    const sEnd = Math.min(xMax, rVal * yMax);
    const mEnd = sEnd / rVal;
    return `<line x1="${px}" y1="${toY(0)}" x2="${toX(sEnd).toFixed(1)}" y2="${toY(mEnd).toFixed(1)}" stroke="rgba(255,255,255,0.5)" stroke-dasharray="4 3" stroke-width="1" />`;
  }).join('');

  // Collect plot markers with per-point dynamic pill sizing and 2D collision avoidance
  const rawPts = [
    { key: 'global', label: 'Global', r: 6.5, data: res.regions.global },
    { key: 'lad', label: 'LAD', r: 4.8, data: res.regions.lad },
    { key: 'lcx', label: 'LCx', r: 4.8, data: res.regions.lcx },
    { key: 'rca', label: 'RCA', r: 4.8, data: res.regions.rca },
    { key: 'worstSeg', label: 'Seg', r: 4.5, data: res.regions.worstSeg },
  ].filter((p) => posNum(p.data.stress) && posNum(p.data.rawMfr))
    .map((p) => {
      const overflow = p.data.stress > xMax || p.data.rawMfr > yMax;
      const txt = `${p.label}${overflow ? '↗' : ''}`;
      const boxW = Math.round(Math.max(36, txt.length * 7.4 + 10));
      const cx = toX(p.data.stress);
      const cy = toY(p.data.rawMfr);
      const fitsRight = cx + 12 + boxW <= px + pw - 2;
      const rawBx = fitsRight ? cx + 12 : cx - boxW - 12;
      const bx = Math.max(px + 2, Math.min(px + pw - boxW - 2, rawBx));
      return { ...p, overflow, txt, boxW, cx, cy, bx, placedRight: bx >= cx };
    });

  const sortedForLabels = [...rawPts].sort((a, b) => a.cy - b.cy);
  const minGap = 18;
  const placed = [];
  if (sortedForLabels.length) {
    for (const pt of sortedForLabels) {
      let ly = Math.max(py + 16, Math.min(py + ph - 8, pt.cy + 4));
      let bumped = true;
      let guard = 0;
      while (bumped && guard++ < 12) {
        bumped = false;
        for (const prev of placed) {
          const xOverlap = pt.bx < prev.bx + prev.boxW + 4 && pt.bx + pt.boxW + 4 > prev.bx;
          if (xOverlap && Math.abs(ly - prev.labelY) < minGap) {
            ly = prev.labelY + minGap;
            bumped = true;
          }
        }
      }
      pt.labelY = Math.min(py + ph - 8, ly);
      placed.push(pt);
    }
    // Bottom-up nudge pass if any overlapping labels hit the bottom edge
    for (let i = placed.length - 2; i >= 0; i--) {
      for (let j = placed.length - 1; j > i; j--) {
        const a = placed[i];
        const b = placed[j];
        const xOverlap = a.bx < b.bx + b.boxW + 4 && a.bx + a.boxW + 4 > b.bx;
        if (xOverlap && b.labelY - a.labelY < minGap) {
          a.labelY = Math.max(py + 16, b.labelY - minGap);
        }
      }
    }
  }

  const circlesHtml = rawPts.map((p) =>
    `<circle cx="${p.cx.toFixed(1)}" cy="${p.cy.toFixed(1)}" r="${p.r}" fill="${p.key === 'global' ? '#ffffff' : 'rgba(255,255,255,0.94)'}" stroke="#0f172a" stroke-width="${p.key === 'global' ? 2.4 : 1.7}" />`
  ).join('');

  const labelsHtml = placed.map((p) => {
    const lineEndX = p.placedRight ? p.bx : p.bx + p.boxW;
    return `<g>
      <line x1="${p.cx.toFixed(1)}" y1="${p.cy.toFixed(1)}" x2="${lineEndX.toFixed(1)}" y2="${(p.labelY - 4).toFixed(1)}" stroke="rgba(15,23,42,0.85)" stroke-width="1.2" />
      <rect x="${p.bx.toFixed(1)}" y="${(p.labelY - 12).toFixed(1)}" width="${p.boxW}" height="15" rx="3" fill="rgba(15,23,42,0.88)" />
      <text x="${(p.bx + p.boxW / 2).toFixed(1)}" y="${p.labelY.toFixed(1)}" text-anchor="middle" font-size="12" font-weight="600" fill="#ffffff">${esc(p.txt)}</text>
    </g>`;
  }).join('');

  const markersHtml = `${labelsHtml}${circlesHtml}`;

  const xTicks = [0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5];
  const yTicks = [0, 1.0, 2.0, 3.0, 4.0];

  return `<svg viewBox="0 0 460 326" class="w-full min-w-[340px] sm:min-w-0 h-auto" role="img" aria-label="Gould CENTURY Coronary Flow Capacity 2D Map">
    <defs>
      <clipPath id="mbfCfcClip"><rect x="${px}" y="${py}" width="${pw}" height="${ph}" /></clipPath>
    </defs>
    <g clip-path="url(#mbfCfcClip)">
      <rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${CFC_ZONES.normal.color}" />
      ${zoneRect(2.17, 2.90, CFC_ZONES.minimal.color)}
      ${zoneRect(1.82, 2.38, CFC_ZONES.mild.color)}
      ${zoneRect(1.09, 1.60, CFC_ZONES.moderate.color)}
      ${zoneRect(0.83, 1.27, CFC_ZONES.severe.color)}
      ${zoneRect(0.83, 1.00, CFC_ZONES.steal.color)}
      ${restLines}
      <text x="${toX(2.90).toFixed(1)}" y="${(py + 22).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="rgba(255,255,255,0.9)">Normal</text>
      <text x="${toX(0.41).toFixed(1)}" y="${(toY(0.45)).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">Steal</text>
      <text x="${toX(1.46).toFixed(1)}" y="${(toY(1.98)).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">Mild</text>
      <text x="${toX(2.00).toFixed(1)}" y="${(toY(2.64)).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">Min</text>
      ${markersHtml}
    </g>
    <rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="none" stroke="var(--foreground)" stroke-width="1.2" />
    ${xTicks.map((t) => {
      const tx = toX(t);
      return `<line x1="${tx.toFixed(1)}" y1="${py + ph}" x2="${tx.toFixed(1)}" y2="${py + ph + 4}" stroke="var(--foreground)" />
        <text x="${tx.toFixed(1)}" y="${py + ph + 18}" text-anchor="middle" font-size="12" fill="var(--muted-foreground)">${t.toFixed(1)}</text>`;
    }).join('')}
    ${yTicks.map((t) => {
      const ty = toY(t);
      return `<line x1="${px - 4}" y1="${ty.toFixed(1)}" x2="${px}" y2="${ty.toFixed(1)}" stroke="var(--foreground)" />
        <text x="${px - 8}" y="${(ty + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="var(--muted-foreground)">${t.toFixed(1)}</text>`;
    }).join('')}
    <text x="${px + pw / 2}" y="${py + ph + 36}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)">Stress MBF (mL/min/g)</text>
    <text x="15" y="${py + ph / 2}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--foreground)" transform="rotate(-90 15 ${py + ph / 2})">MFR / CFR (Stress ÷ Rest)</text>
    <g transform="translate(54, 312)" font-size="12">
      <rect x="0" y="-10" width="10" height="10" fill="${CFC_ZONES.steal.color}" /><text x="13" y="-1" fill="var(--muted-foreground)">Steal</text>
      <rect x="52" y="-10" width="10" height="10" fill="${CFC_ZONES.severe.color}" /><text x="65" y="-1" fill="var(--muted-foreground)">Sev</text>
      <rect x="97" y="-10" width="10" height="10" fill="${CFC_ZONES.moderate.color}" /><text x="110" y="-1" fill="var(--muted-foreground)">Mod</text>
      <rect x="147" y="-10" width="10" height="10" fill="${CFC_ZONES.mild.color}" /><text x="160" y="-1" fill="var(--muted-foreground)">Mild</text>
      <rect x="195" y="-10" width="10" height="10" fill="${CFC_ZONES.minimal.color}" /><text x="208" y="-1" fill="var(--muted-foreground)">Min</text>
      <rect x="240" y="-10" width="10" height="10" fill="${CFC_ZONES.normal.color}" /><text x="253" y="-1" fill="var(--muted-foreground)">Norm (Red)</text>
    </g>
  </svg>`;
}

// ============================================================================
// VERDICT PANELS & GAUGES
// ============================================================================

function renderPrognosticGauges(res) {
  if (res.qcStatus === 'fail' || res.trace.includes('invalid_valve')) return '';
  const g = res.regions.global;
  const hasMfr = posNum(g.activeMfr);
  const hasStress = posNum(g.stress);
  if (!hasMfr && !hasStress && !res.refinePet && res.lvefReserve === null) return '';

  const mfrPct = hasMfr ? Math.max(3, Math.min(97, (g.activeMfr / 3.5) * 100)) : null;
  const mfrColor = !hasMfr ? 'var(--muted-foreground)' : g.activeMfr < 1.2 ? 'var(--error)' : g.activeMfr < 1.7 ? 'var(--error)' : g.activeMfr <= res.mfrNormalCutoff ? 'var(--warning)' : 'var(--success)';
  const w1 = (1.2 / 3.5) * 100;
  const w2 = (0.5 / 3.5) * 100;
  const w3 = (Math.max(0.1, res.mfrNormalCutoff - 1.7) / 3.5) * 100;
  const w4 = Math.max(0, 100 - w1 - w2 - w3);
  const rp = res.refinePet;
  const rpColor = !rp ? 'var(--muted-foreground)' : rp.status === 'abnormal' ? 'var(--error)' : rp.status === 'warn' ? 'var(--warning)' : 'var(--success)';

  return `<section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
    <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Prognostic Gauges &amp; REFINE PET Context</h3>
    <div class="grid grid-cols-3 gap-2 text-center">
      <div class="p-2 rounded-lg bg-[var(--background)] border border-[var(--border)]">
        <div class="text-xs text-[var(--muted-foreground)]">Global MFR</div>
        <div class="text-base font-bold font-mono tabular-nums" style="color:${mfrColor}">${hasMfr ? g.activeMfr : '—'}</div>
      </div>
      <div class="p-2 rounded-lg bg-[var(--background)] border border-[var(--border)]">
        <div class="text-xs text-[var(--muted-foreground)]">Stress MBF</div>
        <div class="text-base font-bold font-mono tabular-nums text-[var(--foreground)]">${hasStress ? g.stress : '—'}</div>
      </div>
      <div class="p-2 rounded-lg bg-[var(--background)] border border-[var(--border)]">
        <div class="text-xs text-[var(--muted-foreground)]">${rp ? 'REFINE Pct' : 'LVEF Δ'}</div>
        <div class="text-base font-bold font-mono tabular-nums" style="color:${rp ? rpColor : (res.lvefDrop ? 'var(--error)' : 'var(--foreground)')}">${rp ? `~${formatOrdinal(rp.approxPercentile)}` : (res.lvefReserve !== null ? `${res.lvefReserve >= 0 ? '+' : ''}${res.lvefReserve}%` : '—')}</div>
      </div>
    </div>

    ${hasMfr ? `<div class="space-y-1.5">
      <div class="flex items-center justify-between text-xs">
        <span class="text-[var(--muted-foreground)]">Global MFR Risk Tier (ASNC 2021/2025)</span>
        <span class="font-mono font-semibold" style="color:${mfrColor}">${g.activeMfr}${g.cfc ? ` · ${esc(g.cfc.shortLabel)}` : ''}</span>
      </div>
      <div class="relative h-2.5 rounded-full overflow-hidden flex bg-[var(--secondary)]">
        <div style="width:${w1.toFixed(1)}%; background:color-mix(in srgb, var(--error) 40%, transparent)" title="<1.2 Non-diag / Very High"></div>
        <div style="width:${w2.toFixed(1)}%; background:color-mix(in srgb, var(--error) 28%, transparent)" title="1.2–<1.7 High Risk"></div>
        <div style="width:${w3.toFixed(1)}%; background:color-mix(in srgb, var(--warning) 35%, transparent)" title="1.7–${res.mfrNormalCutoff} Intermediate"></div>
        <div style="width:${w4.toFixed(1)}%; background:color-mix(in srgb, var(--success) 35%, transparent)" title=">${res.mfrNormalCutoff} Low Risk"></div>
        <div class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-[var(--card)]" style="left:${mfrPct}%; background:${mfrColor}"></div>
      </div>
      <div class="flex justify-between text-xs font-mono text-[var(--muted-foreground)]">
        <span>&lt;1.2</span><span>1.2–1.7</span><span>1.7–${res.mfrNormalCutoff}</span><span>&gt;${res.mfrNormalCutoff}</span>
      </div>
    </div>` : ''}

    ${rp ? `<div class="pt-3 border-t border-[var(--border)] space-y-1.5">
      <div class="flex flex-wrap items-center justify-between gap-1 text-xs">
        <span class="font-medium text-[var(--foreground)]">REFINE PET 2026 (${rp.rawAge}y ${rp.sex === 'female' ? 'F' : 'M'}${rp.extrapolated ? ' · clamped' : ''})</span>
        <span class="font-mono font-semibold" style="color:${rpColor}">${esc(rp.quartileLabel)}</span>
      </div>
      <div class="relative h-2.5 rounded-full overflow-hidden flex bg-[var(--secondary)]">
        <div style="width:${rp.marks.p25}%; background:color-mix(in srgb, var(--error) 34%, transparent)"></div>
        <div style="width:${Math.max(2, rp.marks.p50 - rp.marks.p25)}%; background:color-mix(in srgb, var(--warning) 32%, transparent)"></div>
        <div style="width:${Math.max(2, rp.marks.p75 - rp.marks.p50)}%; background:color-mix(in srgb, var(--primary) 28%, transparent)"></div>
        <div style="width:${Math.max(2, 100 - rp.marks.p75)}%; background:color-mix(in srgb, var(--success) 34%, transparent)"></div>
        <div class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-[var(--card)]" style="left:${rp.barPct}%; background:${rpColor}"></div>
      </div>
      <div class="flex flex-wrap justify-between gap-1 text-xs font-mono text-[var(--muted-foreground)]">
        <span>p25: ${rp.p25}</span><span>p50: ${rp.p50}</span><span>p75: ${rp.p75}</span><span>p90: ${rp.p90}</span>
      </div>
      <div class="text-xs text-[var(--muted-foreground)]">
        1-yr MACE <strong class="font-mono text-[var(--foreground)]">${rp.outcomes.mace1y}</strong> (adj HR ${rp.outcomes.hr1y}) · 5-yr MACE <strong class="font-mono text-[var(--foreground)]">${rp.outcomes.mace5y}</strong> (adj HR ${rp.outcomes.hr5y})
      </div>
      ${rp.preservedButLowPct ? `<div class="p-2 rounded-lg border border-[var(--warning)] bg-[var(--background)] text-xs text-[var(--warning)] font-medium">
        ! Preserved MFR (≥2.0) but low age/sex percentile (${esc(rp.quartileLabel)}) — REFINE PET shows higher 5-yr MACE than older peers with identical absolute MFR.
      </div>` : ''}
    </div>` : ''}
  </section>`;
}

function renderInterpreterVerdict(res) {
  const sevClass = `sev-${res.severity || 'neutral'}`;
  const badgeText = {
    normal: 'Low Risk / Normal',
    grade1: 'Mild / Context',
    grade2: 'Abnormal / Mod',
    grade3: 'High / Very High',
    indeterminate: 'Caution / Non-Diag',
    neutral: 'Pending',
  }[res.severity || 'neutral'];
  const g = res.regions.global;
  const style = state.reportStyle;

  return `<div class="space-y-4">
    <section class="rounded-xl border p-4 ${sevClass}">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-xs font-semibold uppercase tracking-wider opacity-80">${esc(res.branchLabel)}</div>
          <h2 class="text-lg font-bold tracking-tight mt-0.5 text-[var(--foreground)]">${esc(res.verdictTitle)}</h2>
          ${(posNum(g.activeMfr) || posNum(g.stress)) ? `<div class="text-xs font-medium mt-1 text-[var(--foreground)] opacity-90 font-mono">
            ${posNum(g.activeMfr) ? `MFR ${g.activeMfr}` : ''}${posNum(g.stress) ? ` · Stress ${g.stress}` : ''}${posNum(g.rest) ? ` · Rest ${g.rest}` : ''}${g.cfc ? ` · ${esc(g.cfc.shortLabel)}` : ''}
          </div>` : ''}
        </div>
        <span class="shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold border border-current whitespace-nowrap">${badgeText}</span>
      </div>
      <p class="mt-3 pt-3 border-t border-current/20 text-xs leading-relaxed text-[var(--foreground)]">${esc(res.recommendation)}</p>
    </section>

    ${renderPrognosticGauges(res)}

    <!-- Live Toggleable Algorithm SVG vs CFC 2D Flow Map -->
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">${state.vizMode === 'cfc' ? 'CENTURY CFC 2D Flow Map' : 'Active ASNC Algorithm Path'}</h3>
        <div class="inline-flex rounded-md border border-[var(--border)] overflow-hidden text-xs">
          <button type="button" data-viz="algorithm" class="mbf-viz-btn px-2.5 py-1 cursor-pointer ${state.vizMode === 'algorithm' ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold' : 'bg-[var(--background)] text-[var(--muted-foreground)]'}">Algorithm</button>
          <button type="button" data-viz="cfc" class="mbf-viz-btn px-2.5 py-1 cursor-pointer ${state.vizMode === 'cfc' ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold' : 'bg-[var(--background)] text-[var(--muted-foreground)]'}">CFC 2D Map</button>
        </div>
      </div>
      <div class="overflow-x-auto pb-1">${state.vizMode === 'cfc' ? renderCfcMapSvg(res) : renderAlgorithmSvg(res)}</div>
    </section>

    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
      <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Domain Evaluation</h3>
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
      <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Clinical Notes &amp; Guardrails</h3>
      ${(res.cautions || []).map((c) => `<div class="text-xs text-[var(--warning)] font-medium leading-relaxed">⚠ ${esc(c)}</div>`).join('')}
      ${(res.notes || []).map((n) => `<div class="text-xs text-[var(--muted-foreground)] leading-relaxed">• ${esc(n)}</div>`).join('')}
    </section>` : ''}

    ${res.reportText ? `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">PET MBF Report Draft</h3>
        <div class="flex items-center gap-2">
          <div class="inline-flex rounded-md border border-[var(--border)] overflow-hidden text-xs">
            ${[['concise', 'Concise'], ['full', 'Full ASNC'], ['teaching', 'Teaching']].map(([k, lbl]) => `
              <button type="button" data-rstyle="${k}" class="mbf-rstyle-btn px-2 py-1 cursor-pointer ${style === k ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold' : 'bg-[var(--background)] text-[var(--muted-foreground)]'}">${lbl}</button>
            `).join('')}
          </div>
          <button id="mbfCopyReportBtn" type="button"
            class="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 cursor-pointer">
            Copy
          </button>
        </div>
      </div>
      <pre id="mbfReportPreview" class="text-xs font-mono whitespace-pre-wrap leading-relaxed p-2.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)] m-0">${esc(res.reportText)}</pre>
    </section>` : ''}
  </div>`;
}

// ============================================================================
// TAB 1: PET MBF & MFR INTERPRETER
// ============================================================================

function buildInterpreterTabHtml(res) {
  const s = state.interp;
  const activeGuardCount = Object.values(s.guards).filter(Boolean).length;
  const guardsOpen = state.guardsOpen !== null ? state.guardsOpen : (activeGuardCount > 0 || s.qcStatus !== 'pass');
  const tSpec = TRACER_SPECS[s.tracer] || TRACER_SPECS.rb82;

  const flowRow = (key, label, hint) => {
    const r = res.regions[key];
    return `<div class="grid grid-cols-12 gap-2 items-center py-2 border-b border-[var(--border)] last:border-0">
      <div class="col-span-12 sm:col-span-3 flex items-center justify-between sm:block">
        <div class="text-xs font-semibold text-[var(--foreground)]">${label}</div>
        <div id="mbf_row_meta_${key}" data-default-hint="${esc(hint)}" class="text-xs text-[var(--muted-foreground)]">${hint}</div>
      </div>
      <div class="col-span-4 sm:col-span-3">
        ${numInput(`${key}Rest`, 'Rest', s[`${key}Rest`], '', 'mL/min/g', '0.01')}
      </div>
      <div class="col-span-4 sm:col-span-3">
        ${numInput(`${key}Stress`, 'Stress', s[`${key}Stress`], '', 'mL/min/g', '0.01')}
      </div>
      <div class="col-span-4 sm:col-span-3">
        ${numInput(`${key}MfrOverride`, 'MFR (ovr)', s[`${key}MfrOverride`], '', posNum(r.calcMfr) ? `Auto ${r.calcMfr}` : 'Auto', '0.01')}
      </div>
    </div>`;
  };

  return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-7 space-y-4 min-w-0">
      <!-- Card 1: Clinical Context, Tracer, Software, Stressor & Guards -->
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-sm font-semibold">1. Clinical Context, Radiotracer &amp; Protocol</h2>
          <span class="text-xs font-mono text-[var(--muted-foreground)]">${esc(tSpec.regulatory)}</span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          ${numInput('age', 'Age', s.age, 'yr', 'e.g. 64', '1')}
          <div>
            <label for="sex" class="block text-xs font-medium mb-1">Sex (REFINE Pct)</label>
            <select id="sex" data-field="sex" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="male" ${s.sex === 'male' ? 'selected' : ''}>Male</option>
              <option value="female" ${s.sex === 'female' ? 'selected' : ''}>Female</option>
            </select>
          </div>
          <div>
            <label for="tracer" class="block text-xs font-medium mb-1">Radiotracer</label>
            <select id="tracer" data-field="tracer" data-remount="1" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="rb82" ${s.tracer === 'rb82' ? 'selected' : ''}>Rb-82 Chloride</option>
              <option value="n13" ${s.tracer === 'n13' ? 'selected' : ''}>N-13 Ammonia</option>
              <option value="o15" ${s.tracer === 'o15' ? 'selected' : ''}>O-15 Water</option>
              <option value="f18_flurpiridaz" ${s.tracer === 'f18_flurpiridaz' ? 'selected' : ''}>¹⁸F-Flurpiridaz</option>
            </select>
          </div>
          <div>
            <label for="software" class="block text-xs font-medium mb-1">Software / Model</label>
            <select id="software" data-field="software" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="4dm" ${s.software === '4dm' ? 'selected' : ''}>INVIA 4DM</option>
              <option value="qpet" ${s.software === 'qpet' ? 'selected' : ''}>Cedars QPET</option>
              <option value="ectb" ${s.software === 'ectb' ? 'selected' : ''}>Syntermed ECTb</option>
              <option value="syngo" ${s.software === 'syngo' ? 'selected' : ''}>Syngo.MBF</option>
              <option value="heartsee" ${s.software === 'heartsee' ? 'selected' : ''}>HeartSee (CFC)</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--border)]">
          <div>
            <label for="stressor" class="block text-xs font-medium mb-1">Pharmacologic Stressor</label>
            <select id="stressor" data-field="stressor" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="regadenoson" ${s.stressor === 'regadenoson' ? 'selected' : ''}>Regadenoson</option>
              <option value="adenosine" ${s.stressor === 'adenosine' ? 'selected' : ''}>Adenosine</option>
              <option value="dipyridamole" ${s.stressor === 'dipyridamole' ? 'selected' : ''}>Dipyridamole</option>
              <option value="dobutamine" ${s.stressor === 'dobutamine' ? 'selected' : ''}>Dobutamine</option>
            </select>
          </div>
          <div>
            <label for="clinicalContext" class="block text-xs font-medium mb-1">Clinical Cohort</label>
            <select id="clinicalContext" data-field="clinicalContext" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="no_known_cad" ${s.clinicalContext === 'no_known_cad' ? 'selected' : ''}>No Known CAD</option>
              <option value="known_cad" ${s.clinicalContext === 'known_cad' ? 'selected' : ''}>Known CAD / Prior MI</option>
              <option value="inoca_cmd" ${s.clinicalContext === 'inoca_cmd' ? 'selected' : ''}>INOCA / Suspected CMD</option>
              <option value="cav" ${s.clinicalContext === 'cav' ? 'selected' : ''}>Transplant CAV</option>
            </select>
          </div>
          <div>
            <label for="rppMode" class="block text-xs font-medium mb-1">RPP Adjustment</label>
            <select id="rppMode" data-field="rppMode" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="uncorrected" ${s.rppMode === 'uncorrected' ? 'selected' : ''}>Uncorrected (Default)</option>
              <option value="rpp_9000" ${s.rppMode === 'rpp_9000' ? 'selected' : ''}>Normalize to 9,000 (ASNC 2021)</option>
              <option value="rpp_8500" ${s.rppMode === 'rpp_8500' ? 'selected' : ''}>Normalize to 8,500 (Murthy 2018)</option>
            </select>
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div class="flex flex-wrap items-center gap-4">
            <label class="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" id="symptomatic" data-field="symptomatic" ${s.symptomatic ? 'checked' : ''} class="accent-[var(--primary)]" />
              <span>Angina / Dyspnea Symptoms</span>
            </label>
            <label class="inline-flex items-center gap-1.5">
              <span class="text-[var(--muted-foreground)]">QC Gate:</span>
              <select id="qcStatus" data-field="qcStatus" class="field-input rounded-md px-2 py-0.5 text-xs">
                <option value="pass" ${s.qcStatus === 'pass' ? 'selected' : ''}>Passed</option>
                <option value="caution" ${s.qcStatus === 'caution' ? 'selected' : ''}>Caution</option>
                <option value="fail" ${s.qcStatus === 'fail' ? 'selected' : ''}>Failed (Block)</option>
              </select>
            </label>
          </div>
          <button type="button" id="mbfToggleGuardsBtn" class="text-xs font-medium text-[var(--link)] hover:underline cursor-pointer">
            Confounders &amp; Cautions ${activeGuardCount > 0 ? `(${activeGuardCount}) ` : ''}${guardsOpen ? '▴' : '▾'}
          </button>
        </div>
        <div id="mbfGuardsDrawer" class="pt-2.5 border-t border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs ${guardsOpen ? '' : 'hidden'}">
          ${[
            ['esrd', 'ESRD / Dialysis (ASNC Table 4)'],
            ['priorCabg', 'Prior CABG (diffuse native CAD)'],
            ['largePriorMi', 'Large Prior MI / Transmural Scar'],
            ['suspectedCaffeine', 'Suspected Caffeine / Methylxanthine'],
            ['severeMRAR', 'Severe MR or Severe AR (Invalidates MBFR)'],
            ['nonischemicCm', 'Cardiomyopathy (DCM / HCM / Amyloid)'],
            ['esld', 'ESLD / Liver Transplant (7-day caffeine)'],
            ['racNotApplied', '¹⁸F-Flurpiridaz RAC NOT Applied'],
          ].map(([k, lbl]) => `
            <label class="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" data-guard="${k}" ${s.guards[k] ? 'checked' : ''} class="accent-[var(--primary)]" />
              <span>${lbl}</span>
            </label>`).join('')}
        </div>
      </section>

      <!-- Card 2: Quantitative Flows -->
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-1">
          <h2 class="text-sm font-semibold">2. Quantitative MBF &amp; MFR (mL/min/g)</h2>
          <div id="mbf_chip_flows" class="flex flex-wrap gap-1.5 text-xs font-mono"></div>
        </div>
        ${flowRow('global', 'Global LV', 'Primary prognostic')}
        ${flowRow('lad', 'LAD Territory', 'Optional')}
        ${flowRow('lcx', 'LCx Territory', 'Optional')}
        ${flowRow('rca', 'RCA Territory', 'Optional')}
        <div class="pt-1 flex justify-end">
          <button type="button" id="mbfToggleWorstSegBtn" class="text-xs font-medium text-[var(--link)] hover:underline cursor-pointer">
            ${state.worstSegOpen ? 'Hide Worst Segment ▴' : '+ Add Worst 17-Segment / Side-Branch Flow ▾'}
          </button>
        </div>
        <div id="mbfWorstSegRow" class="${state.worstSegOpen ? '' : 'hidden'}">
          ${flowRow('worstSeg', 'Worst Segment', '¹⁸F / distal branch')}
        </div>
      </section>

      <!-- Card 3: Hemodynamics, Perfusion, Function & CACS -->
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-sm font-semibold">3. Hemodynamics, Perfusion, Function &amp; CACS</h2>
          <div id="mbf_chip_anc" class="flex flex-wrap gap-1.5 text-xs font-mono"></div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          ${numInput('restHR', 'Rest HR', s.restHR, 'bpm', '68', '1')}
          ${numInput('restSBP', 'Rest SBP', s.restSBP, 'mm Hg', '128', '1')}
          ${numInput('stressHR', 'Stress HR', s.stressHR, 'bpm', '98', '1')}
          ${numInput('stressSBP', 'Stress SBP', s.stressSBP, 'mm Hg', '118', '1')}
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-12 gap-3 pt-2 border-t border-[var(--border)]">
          <div class="col-span-2 sm:col-span-5">
            <label for="perfusionDefect" class="block text-xs font-medium mb-1">Relative Perfusion (MPI)</label>
            <select id="perfusionDefect" data-field="perfusionDefect" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="none" ${s.perfusionDefect === 'none' ? 'selected' : ''}>Normal (No Defect)</option>
              <option value="single_rev" ${s.perfusionDefect === 'single_rev' ? 'selected' : ''}>1-Vessel Reversible Defect</option>
              <option value="multi_rev" ${s.perfusionDefect === 'multi_rev' ? 'selected' : ''}>Multivessel Reversible</option>
              <option value="fixed" ${s.perfusionDefect === 'fixed' ? 'selected' : ''}>Fixed Defect / Scar</option>
              <option value="mixed" ${s.perfusionDefect === 'mixed' ? 'selected' : ''}>Mixed Ischemia + Scar</option>
            </select>
          </div>
          <div class="col-span-2 sm:col-span-3">
            <label for="defectTerritory" class="block text-xs font-medium mb-1">Defect Territory</label>
            <select id="defectTerritory" data-field="defectTerritory" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="" ${s.defectTerritory === '' ? 'selected' : ''}>None / Unspecified</option>
              <option value="lad" ${s.defectTerritory === 'lad' ? 'selected' : ''}>LAD</option>
              <option value="lcx" ${s.defectTerritory === 'lcx' ? 'selected' : ''}>LCx</option>
              <option value="rca" ${s.defectTerritory === 'rca' ? 'selected' : ''}>RCA</option>
              <option value="multi" ${s.defectTerritory === 'multi' ? 'selected' : ''}>Multivessel</option>
            </select>
          </div>
          <div class="col-span-1 sm:col-span-2">${numInput('sss', 'SSS (opt)', s.sss, '', '0–68', '1')}</div>
          <div class="col-span-1 sm:col-span-2">${numInput('sds', 'SDS (opt)', s.sds, '', '0–68', '1')}</div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[var(--border)]">
          ${numInput('restLvef', 'Rest LVEF', s.restLvef, '%', '60', '1')}
          ${numInput('stressLvef', 'Stress LVEF', s.stressLvef, '%', '66', '1')}
          ${numInput('cacs', 'CACS (Agatston)', s.cacs, '', 'e.g. 0', '1')}
          <div>
            <label for="cacVisual" class="block text-xs font-medium mb-1 truncate">Visual CAC</label>
            <select id="cacVisual" data-field="cacVisual" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="" ${s.cacVisual === '' ? 'selected' : ''}>Use numeric CACS</option>
              <option value="none" ${s.cacVisual === 'none' ? 'selected' : ''}>None</option>
              <option value="mild" ${s.cacVisual === 'mild' ? 'selected' : ''}>Mild</option>
              <option value="moderate" ${s.cacVisual === 'moderate' ? 'selected' : ''}>Moderate</option>
              <option value="severe" ${s.cacVisual === 'severe' ? 'selected' : ''}>Severe</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--border)] items-end">
          <div>
            <label for="splenicSwitchOff" class="block text-xs font-medium mb-1">Splenic Switch-Off</label>
            <select id="splenicSwitchOff" data-field="splenicSwitchOff" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="not_assessed" ${s.splenicSwitchOff === 'not_assessed' ? 'selected' : ''}>Not Assessed</option>
              <option value="present" ${s.splenicSwitchOff === 'present' ? 'selected' : ''}>Present (Vasodilated)</option>
              <option value="absent" ${s.splenicSwitchOff === 'absent' ? 'selected' : ''}>Absent (Suspect Antagonism)</option>
            </select>
          </div>
          ${numInput('tidRatio', 'TID Ratio (opt)', s.tidRatio, '', '≥1.13 abn', '0.01')}
          <div class="flex flex-wrap gap-3 pb-1.5 text-xs">
            <label class="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" id="tidPresent" data-field="tidPresent" ${s.tidPresent ? 'checked' : ''} class="accent-[var(--primary)]" />
              <span>TID</span>
            </label>
            <label class="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" id="stressEcgIschemia" data-field="stressEcgIschemia" ${s.stressEcgIschemia ? 'checked' : ''} class="accent-[var(--primary)]" />
              <span>ST Ischemia</span>
            </label>
          </div>
        </div>
      </section>
    </div>

    <div id="mbfVerdictRoot" class="lg:col-span-5 min-w-0"></div>
  </div>`;
}

// ============================================================================
// TAB 2: SPECIAL POPULATIONS (CAV, CMD/Women/CPT, Confounders, CMR)
// ============================================================================

function buildSpecialTabHtml() {
  const sub = state.specialSub;
  const d = state.special[sub];
  const pillNav = `<div class="flex flex-wrap gap-1.5">
    ${[
      ['cav', 'Heart Transplant CAV'],
      ['cmd', 'CMD / INOCA & Women'],
      ['confounders', 'Scar / CABG / CKD / CM'],
      ['cmr', 'Quantitative CMR'],
    ].map(([k, lbl]) => `
      <button type="button" data-specialsub="${k}" class="mbf-sp-btn px-3 py-1 rounded-full text-xs font-medium border cursor-pointer ${sub === k ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--card)] text-[var(--foreground)] border-[var(--border)] hover:bg-[var(--secondary)]'}">${lbl}</button>
    `).join('')}
  </div>`;

  let formHtml = '';
  if (sub === 'cav') {
    formHtml = `<section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
      <h2 class="text-sm font-semibold">Post-Heart Transplant CAV Surveillance (ISHLT 2023 Class IIa)</h2>
      <p class="text-xs text-[var(--muted-foreground)]">Chih 2018 (&gt;93% sens / &gt;96% spec): RPP-adj MFR &lt; 2.9, Stress MBF &lt; 2.3 mL/min/g, and elevated CVR (Stress MAP ÷ Stress MBF).</p>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        ${numInput('sp_restMbf', 'Rest MBF', d.restMbf, 'mL/min/g', '1.15', '0.01')}
        ${numInput('sp_stressMbf', 'Stress MBF', d.stressMbf, 'mL/min/g', '2.10', '0.01')}
        ${numInput('sp_mfrOverride', 'MFR Override', d.mfrOverride, '', 'opt', '0.01')}
        ${numInput('sp_restHR', 'Rest HR', d.restHR, 'bpm', '96', '1')}
        ${numInput('sp_restSBP', 'Rest SBP', d.restSBP, 'mm Hg', '132', '1')}
        ${numInput('sp_lvef', 'LVEF (Bravo)', d.lvef, '%', '58', '1')}
        ${numInput('sp_stressSBP', 'Stress SBP', d.stressSBP, 'mm Hg', '124', '1')}
        ${numInput('sp_stressDBP', 'Stress DBP', d.stressDBP, 'mm Hg', '78', '1')}
        ${numInput('sp_stressMapOverride', 'Stress MAP (ovr)', d.stressMapOverride, 'mm Hg', 'auto', '1')}
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)] items-end text-xs">
        <div>
          <label for="sp_plannedStressor" class="block font-medium mb-1">Planned Stress Agent</label>
          <select id="sp_plannedStressor" data-sp="plannedStressor" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
            <option value="regadenoson" ${d.plannedStressor === 'regadenoson' ? 'selected' : ''}>Regadenoson (Preferred)</option>
            <option value="dobutamine" ${d.plannedStressor === 'dobutamine' ? 'selected' : ''}>Dobutamine (Safe Alt)</option>
            <option value="exercise" ${d.plannedStressor === 'exercise' ? 'selected' : ''}>Exercise (¹⁸F/¹³N)</option>
            <option value="adenosine" ${d.plannedStressor === 'adenosine' ? 'selected' : ''}>Adenosine (AV Block Risk!)</option>
          </select>
        </div>
        <div class="flex flex-wrap gap-3 pb-1.5">
          <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" data-sp="earlyPostOht" ${d.earlyPostOht ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Early Post-OHT</span></label>
          <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" data-sp="perfusionAbnormal" ${d.perfusionAbnormal ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Abnormal Perfusion</span></label>
        </div>
      </div>
    </section>`;
  } else if (sub === 'cmd') {
    formHtml = `<section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
      <h2 class="text-sm font-semibold">INOCA / ANOCA, CMD &amp; CENTURY Women</h2>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        ${numInput('sp_age', 'Age', d.age, 'yr', '62', '1')}
        <div>
          <label for="sp_sex" class="block text-xs font-medium mb-1">Sex</label>
          <select id="sp_sex" data-sp="sex" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
            <option value="female" ${d.sex === 'female' ? 'selected' : ''}>Female</option>
            <option value="male" ${d.sex === 'male' ? 'selected' : ''}>Male</option>
          </select>
        </div>
        ${numInput('sp_cacs', 'CACS', d.cacs, '', '0', '1')}
        ${numInput('sp_globalRest', 'Global Rest MBF', d.globalRest, 'mL/min/g', '0.62', '0.01')}
        ${numInput('sp_globalStress', 'Global Stress MBF', d.globalStress, 'mL/min/g', '1.15', '0.01')}
        ${numInput('sp_globalMfrOverride', 'MFR Override', d.globalMfrOverride, '', 'opt', '0.01')}
      </div>
      <div class="flex flex-wrap gap-4 pt-1 text-xs">
        <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" data-sp="obstructiveCadExcluded" ${d.obstructiveCadExcluded ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Obstructive CAD Excluded (CCTA / Cath)</span></label>
        <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" data-sp="symptomatic" ${d.symptomatic ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Symptomatic (Angina / Dyspnea)</span></label>
      </div>
      <div class="pt-3 border-t border-[var(--border)] space-y-2">
        <div class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Optional Cold Pressor Test (Endothelium-Dependent MBF)</div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          ${numInput('sp_cptRestMbf', 'Baseline Rest MBF', d.cptRestMbf, 'mL/min/g', '0.70', '0.01')}
          ${numInput('sp_cptStressMbf', 'CPT MBF (4°C ice)', d.cptStressMbf, 'mL/min/g', '1.05', '0.01')}
          <div>
            <label for="sp_cptTracer" class="block text-xs font-medium mb-1">CPT Tracer Norm</label>
            <select id="sp_cptTracer" data-sp="cptTracer" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
              <option value="rb82" ${d.cptTracer === 'rb82' ? 'selected' : ''}>Rb-82 (+0.40 mL/min/g)</option>
              <option value="n13" ${d.cptTracer === 'n13' ? 'selected' : ''}>N-13 NH₃ (+0.28–0.32)</option>
              <option value="o15" ${d.cptTracer === 'o15' ? 'selected' : ''}>O-15 H₂O (+0.29–0.35)</option>
            </select>
          </div>
        </div>
      </div>
    </section>`;
  } else if (sub === 'confounders') {
    formHtml = `<section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
      <h2 class="text-sm font-semibold">Confounders &amp; Situations Requiring Caution (ASNC Table 4 / Murthy Table 6)</h2>
      <div>
        <label for="sp_scenario" class="block text-xs font-medium mb-1">Clinical Scenario</label>
        <select id="sp_scenario" data-sp="scenario" data-remount="1" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
          <option value="large_mi" ${d.scenario === 'large_mi' ? 'selected' : ''}>Large Prior MI / Transmural Scar</option>
          <option value="post_cabg" ${d.scenario === 'post_cabg' ? 'selected' : ''}>Prior CABG</option>
          <option value="esrd" ${d.scenario === 'esrd' ? 'selected' : ''}>ESRD / Dialysis / Advanced CKD</option>
          <option value="esld" ${d.scenario === 'esld' ? 'selected' : ''}>Advanced Liver Disease (ESLD / Liver Tx)</option>
          <option value="cardiomyopathy" ${d.scenario === 'cardiomyopathy' ? 'selected' : ''}>Cardiomyopathy (DCM / HCM / Amyloid / Fabry)</option>
          <option value="severe_valvular" ${d.scenario === 'severe_valvular' ? 'selected' : ''}>Severe Mitral or Aortic Regurgitation</option>
        </select>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        ${d.scenario === 'large_mi' ? `
          ${numInput('sp_infarctRestMbf', 'Infarct Rest MBF', d.infarctRestMbf, 'mL/min/g', '0.24', '0.01')}
          ${numInput('sp_infarctStressMbf', 'Infarct Stress MBF', d.infarctStressMbf, 'mL/min/g', '0.52', '0.01')}
          ${numInput('sp_nonInfarctMfr', 'Non-Infarct MFR', d.nonInfarctMfr, '', '2.2', '0.01')}
        ` : d.scenario === 'esld' ? `
          ${numInput('sp_meldScore', 'MELD Score (opt)', d.meldScore, '', 'e.g. 17', '1')}
        ` : d.scenario === 'cardiomyopathy' ? `
          ${numInput('sp_globalMfr', 'Global MFR', d.globalMfr, '', 'e.g. 1.7', '0.01')}
          <div>
            <label for="sp_cmSubtype" class="block text-xs font-medium mb-1">CM Subtype</label>
            <select id="sp_cmSubtype" data-sp="cmSubtype" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
              <option value="dcm" ${d.cmSubtype === 'dcm' ? 'selected' : ''}>Idiopathic / DCM</option>
              <option value="hcm" ${d.cmSubtype === 'hcm' ? 'selected' : ''}>HCM</option>
              <option value="amyloid" ${d.cmSubtype === 'amyloid' ? 'selected' : ''}>Cardiac Amyloidosis</option>
              <option value="fabry" ${d.cmSubtype === 'fabry' ? 'selected' : ''}>Fabry Disease</option>
            </select>
          </div>
        ` : `
          ${numInput('sp_globalMfr', 'Global MFR (opt)', d.globalMfr, '', 'e.g. 1.8', '0.01')}
        `}
      </div>
    </section>`;
  } else {
    formHtml = `<section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
      <h2 class="text-sm font-semibold">Quantitative Perfusion CMR (JACC Cardiovasc Imaging 2026)</h2>
      <p class="text-xs text-[var(--muted-foreground)]">Normal 3.0T BTEX (Brown 2023): Rest 0.62 ± 0.13 · Stress 2.24 ± 0.53 mL/g/min · MPR 3.74 ± 1.00. Absolute CMR &amp; PET MBF are NOT interchangeable.</p>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        ${numInput('sp_restMbf', 'Rest MBF', d.restMbf, 'mL/g/min', '0.62', '0.01')}
        ${numInput('sp_stressMbf', 'Stress MBF', d.stressMbf, 'mL/g/min', '1.85', '0.01')}
        ${numInput('sp_mprOverride', 'MPR Override', d.mprOverride, '', 'opt', '0.01')}
        ${numInput('sp_endoMpr', 'Endocardial MPR', d.endoMpr, '', '<2.41 CMD', '0.01')}
        ${numInput('sp_endoEpiRatio', 'Endo/Epi Ratio', d.endoEpiRatio, '', '<0.50 CAD', '0.01')}
        ${numInput('sp_eGFR', 'eGFR', d.eGFR, 'mL/min', 'e.g. 60', '1')}
      </div>
      <div class="flex flex-wrap gap-4 pt-1 text-xs">
        <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" data-sp="priorMiPci" ${d.priorMiPci ? 'checked' : ''} class="accent-[var(--primary)]" /><span>Prior MI / PCI (Hoek 2025 ≤ 1.43)</span></label>
        <label class="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" data-sp="nocadCmdWorkup" ${d.nocadCmdWorkup ? 'checked' : ''} class="accent-[var(--primary)]" /><span>NOCAD / CMD Workup (Rahman &lt; 2.19)</span></label>
      </div>
    </section>`;
  }

  return `<div class="space-y-4">
    ${pillNav}
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <div class="lg:col-span-7 min-w-0">${formHtml}</div>
      <div id="mbfVerdictRoot" class="lg:col-span-5 min-w-0"></div>
    </div>
  </div>`;
}

function renderSpecialVerdict(res) {
  const sevClass = `sev-${res.severity || 'neutral'}`;
  return `<div class="space-y-4">
    <section class="rounded-xl border p-4 ${sevClass}">
      <div class="text-xs font-semibold uppercase tracking-wider opacity-80">${esc(res.branchLabel)}</div>
      <h2 class="text-lg font-bold tracking-tight mt-0.5 text-[var(--foreground)]">${esc(res.grade)}</h2>
      <p class="mt-3 pt-3 border-t border-current/20 text-xs leading-relaxed text-[var(--foreground)]">${esc(res.recommendation)}</p>
    </section>
    ${res.primaryCriteria?.length ? `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2">
      <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Criteria Evaluation</h3>
      ${res.primaryCriteria.map((c) => `
        <div class="flex items-start justify-between gap-3 text-xs py-1.5 border-b border-[var(--border)] last:border-0">
          <div class="min-w-0">
            <div class="font-medium text-[var(--foreground)]">${esc(c.name)}</div>
            <div class="text-[var(--muted-foreground)] font-mono tabular-nums break-words">${esc(c.detail)}</div>
          </div>
          ${statusPill(c.status, c.status === 'abnormal' ? 'Abnormal' : c.status === 'warn' ? 'Borderline' : c.status === 'normal' ? 'Normal' : 'Pending')}
        </div>`).join('')}
    </section>` : ''}
    ${(res.cautions?.length || res.notes?.length) ? `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2">
      <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Safety Alerts &amp; Evidence Notes</h3>
      ${res.cautions.map((c) => `<div class="text-xs text-[var(--error)] font-medium leading-relaxed">⚠ ${esc(c)}</div>`).join('')}
      ${res.notes.map((n) => `<div class="text-xs text-[var(--muted-foreground)] leading-relaxed">• ${esc(n)}</div>`).join('')}
    </section>` : ''}
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Summary Note</h3>
        <button id="mbfCopyReportBtn" type="button" class="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 cursor-pointer">Copy</button>
      </div>
      <pre id="mbfReportPreview" class="text-xs font-mono whitespace-pre-wrap leading-relaxed p-2.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)] m-0">${esc(res.reportText)}</pre>
    </section>
  </div>`;
}

// ============================================================================
// TAB 3: QC GATE, STRESS PROTOCOL & WEIGHT-BASED DOSING
// ============================================================================

function buildQcStressTabHtml() {
  const d = state.dosing;
  return `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-7 space-y-4 min-w-0">
      <!-- 5-item QC Checklist -->
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-sm font-semibold">1. 5-Step Dynamic MBF Quality Control Gate</h2>
            <p class="text-xs text-[var(--muted-foreground)]">4DM / QPET / ASNC 2021–2026 Fig. 10 — any uncorrectable failure blocks MBF reporting.</p>
          </div>
          <button id="mbfSyncQcBtn" type="button" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 cursor-pointer shrink-0">
            Sync QC → Interpreter
          </button>
        </div>
        <div class="space-y-2">
          ${QC_ITEMS.map((it) => `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)]">
              <div class="min-w-0 text-xs">
                <div class="font-semibold text-[var(--foreground)]">${esc(it.title)}</div>
                <div class="text-[var(--muted-foreground)] leading-relaxed">${esc(it.detail)}</div>
              </div>
              <select data-qc="${it.id}" class="field-input rounded-md px-2 py-1 text-xs shrink-0 sm:w-28">
                <option value="pass" ${state.qc[it.id] === 'pass' ? 'selected' : ''}>✓ Pass</option>
                <option value="caution" ${state.qc[it.id] === 'caution' ? 'selected' : ''}>! Caution</option>
                <option value="fail" ${state.qc[it.id] === 'fail' ? 'selected' : ''}>▲ Fail</option>
                <option value="unchecked" ${state.qc[it.id] === 'unchecked' ? 'selected' : ''}>— Unchecked</option>
              </select>
            </div>`).join('')}
        </div>
      </section>

      <!-- Dosing & Safety Flags -->
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <h2 class="text-sm font-semibold">2. Weight-Based Dosing, Vasodilator HR &amp; Safety Checklist</h2>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label for="d_tracer" class="block text-xs font-medium mb-1">PET Tracer</label>
            <select id="d_tracer" data-dose="tracer" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="rb82" ${d.tracer === 'rb82' ? 'selected' : ''}>Rb-82</option>
              <option value="n13" ${d.tracer === 'n13' ? 'selected' : ''}>N-13 NH₃</option>
              <option value="o15" ${d.tracer === 'o15' ? 'selected' : ''}>O-15 H₂O</option>
              <option value="f18_flurpiridaz" ${d.tracer === 'f18_flurpiridaz' ? 'selected' : ''}>¹⁸F-Flurpiridaz</option>
            </select>
          </div>
          <div>
            <label for="d_stressor" class="block text-xs font-medium mb-1">Stress Agent</label>
            <select id="d_stressor" data-dose="stressor" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="regadenoson" ${d.stressor === 'regadenoson' ? 'selected' : ''}>Regadenoson</option>
              <option value="adenosine" ${d.stressor === 'adenosine' ? 'selected' : ''}>Adenosine</option>
              <option value="dipyridamole" ${d.stressor === 'dipyridamole' ? 'selected' : ''}>Dipyridamole</option>
              <option value="dobutamine" ${d.stressor === 'dobutamine' ? 'selected' : ''}>Dobutamine</option>
            </select>
          </div>
          ${numInput('d_weight', 'Weight', d.weight, d.weightUnit, '80', '0.1')}
          <div>
            <label for="d_weightUnit" class="block text-xs font-medium mb-1">Unit</label>
            <select id="d_weightUnit" data-dose="weightUnit" data-remount="1" class="field-input w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="kg" ${d.weightUnit === 'kg' ? 'selected' : ''}>kg</option>
              <option value="lb" ${d.weightUnit === 'lb' ? 'selected' : ''}>lb</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
          ${numInput('d_restHR', 'Rest HR (Table 13)', d.restHR, 'bpm', '68', '1')}
          ${numInput('d_stressHR', 'Peak Stress HR', d.stressHR, 'bpm', '96', '1')}
        </div>
        <div class="pt-2 border-t border-[var(--border)] space-y-2">
          <div class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">2026 ASNC Safety &amp; Preparation Flags</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            ${[
              ['activeSeizure6m', 'Active seizure ≤6 mo (NEW 2026)'],
              ['activeWheezing', 'Active wheezing / bronchospasm'],
              ['oralDipyridamole48h', 'Oral dipyridamole within 48 h'],
              ['caffeine12h', 'Caffeine / methylxanthine < 12 h'],
              ['caffeine24h', 'Caffeine within 12–24 h'],
              ['avBlockMobitz2', 'Mobitz II / CHB (no pacemaker)'],
              ['heartTransplant', 'Heart Transplant (OHT)'],
              ['esld', 'ESLD / Liver Transplant'],
              ['ppiUse', 'Active PPI use (Rb-82 artifact)'],
              ['lbbbPaced', 'LBBB / Ventricular-paced'],
              ['coronaryAnomaly', 'AAOCA / Myocardial bridging'],
            ].map(([k, lbl]) => `
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" data-dflag="${k}" ${d.flags[k] ? 'checked' : ''} class="accent-[var(--primary)]" />
                <span>${lbl}</span>
              </label>`).join('')}
          </div>
        </div>
      </section>
    </div>

    <div id="mbfVerdictRoot" class="lg:col-span-5 min-w-0"></div>
  </div>`;
}

function renderQcStressVerdict() {
  const qcRes = evaluateQcChecklist(state.qc, state.dosing.tracer);
  const doseRes = computeStressorDosing({
    stressor: state.dosing.stressor,
    weight: numVal(state.dosing.weight),
    weightUnit: state.dosing.weightUnit,
    tracer: state.dosing.tracer,
    flags: state.dosing.flags,
  });
  const dRestHR = numVal(state.dosing.restHR);
  const dStressHR = numVal(state.dosing.stressHR);
  const hrRes = evaluateVasodilatorHR(state.dosing.stressor, dRestHR, dStressHR);

  const qcClass = qcRes.status === 'fail' ? 'sev-grade3' : qcRes.status === 'caution' ? 'sev-grade2' : 'sev-normal';
  const hrPct = hrRes ? Math.max(3, Math.min(97, (hrRes.pctChange / (hrRes.normalGt * 1.5)) * 100)) : null;
  const hrColor = !hrRes ? '' : hrRes.status === 'abnormal' ? 'var(--error)' : hrRes.status === 'warn' ? 'var(--warning)' : 'var(--success)';

  return `<div class="space-y-4">
    <section class="rounded-xl border p-4 ${qcClass}">
      <div class="text-xs font-semibold uppercase tracking-wider opacity-80">Dynamic QC Gate Status</div>
      <h2 class="text-base font-bold mt-0.5 text-[var(--foreground)]">${esc(qcRes.label)}</h2>
      <p class="mt-2 text-xs leading-relaxed text-[var(--foreground)]">${esc(qcRes.summary)}</p>
      <div class="mt-2 text-xs text-[var(--muted-foreground)]">${esc(qcRes.tracerHint)}</div>
    </section>

    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5 text-xs">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">${esc(doseRes.agentLabel)} Dosing &amp; Timing</h3>
        ${statusPill(doseRes.overallStatus, doseRes.overallStatus === 'abnormal' ? 'Contraindicated' : doseRes.overallStatus === 'warn' ? 'Caution' : 'Cleared')}
      </div>
      <div class="p-2.5 rounded-lg bg-[var(--background)] border border-[var(--border)] font-mono font-semibold text-[var(--foreground)]">${esc(doseRes.numericDose)}${doseRes.weightKg ? ` (${doseRes.weightKg} kg)` : ''}</div>
      <div class="space-y-1.5 text-[var(--muted-foreground)] leading-relaxed">
        <div><strong class="text-[var(--foreground)]">Infusion:</strong> ${esc(doseRes.doseSummary)}</div>
        <div><strong class="text-[var(--foreground)]">IV Access:</strong> ${esc(doseRes.ivAccess)}</div>
        <div><strong class="text-[var(--foreground)]">Tracer Timing:</strong> ${esc(doseRes.tracerTiming)}</div>
        <div><strong class="text-[var(--foreground)]">Tracer Dose:</strong> ${esc(doseRes.tracerDoseInfo)}</div>
        <div><strong class="text-[var(--foreground)]">Re-dosing / Note:</strong> ${esc(doseRes.redoseNote)}</div>
      </div>
    </section>

    ${hrRes ? `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2 text-xs">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Vasodilator %HR Response (Table 13)</h3>
        <span class="font-mono font-semibold" style="color:${hrColor}">${hrRes.pctChange >= 0 ? '+' : ''}${hrRes.pctChange}% (${hrRes.deltaBpm >= 0 ? '+' : ''}${hrRes.deltaBpm} bpm)</span>
      </div>
      <div class="relative h-2.5 rounded-full overflow-hidden flex bg-[var(--secondary)]">
        <div style="width:${(hrRes.modMin / (hrRes.normalGt * 1.5)) * 100}%; background:color-mix(in srgb, var(--error) 35%, transparent)"></div>
        <div style="width:${((hrRes.normalGt - hrRes.modMin) / (hrRes.normalGt * 1.5)) * 100}%; background:color-mix(in srgb, var(--warning) 35%, transparent)"></div>
        <div style="flex:1; background:color-mix(in srgb, var(--success) 35%, transparent)"></div>
        <div class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-[var(--card)]" style="left:${hrPct}%; background:${hrColor}"></div>
      </div>
      <div class="text-[var(--muted-foreground)]">${esc(hrRes.category)} · ${esc(hrRes.severeRiskNote)}</div>
    </section>` : (state.dosing.stressor === 'dobutamine' && posNum(dRestHR) && posNum(dStressHR) ? `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 text-xs text-[var(--muted-foreground)]">
      <strong class="text-[var(--foreground)]">Dobutamine HR:</strong> ${dRestHR} → ${dStressHR} bpm — Table 13 %HR cutoffs apply to vasodilators; for dobutamine target &gt;85% MPHR.
    </section>` : '')}

    ${(doseRes.contraindications.length || doseRes.cautions.length || doseRes.warnings.length || doseRes.prepNotes.length) ? `
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2 text-xs">
      <h3 class="font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Safety Flags &amp; Preparation Alerts</h3>
      ${doseRes.contraindications.map((c) => `<div class="text-[var(--error)] font-medium leading-relaxed">⛔ ${esc(c)}</div>`).join('')}
      ${doseRes.cautions.map((c) => `<div class="text-[var(--warning)] font-medium leading-relaxed">⚠ ${esc(c)}</div>`).join('')}
      ${doseRes.warnings.map((w) => `<div class="text-[var(--warning)] leading-relaxed">! ${esc(w)}</div>`).join('')}
      ${doseRes.prepNotes.map((n) => `<div class="text-[var(--muted-foreground)] leading-relaxed">• ${esc(n)}</div>`).join('')}
    </section>` : ''}

    <section class="rounded-xl border p-4 space-y-2 text-xs ${doseRes.reversal.seizureAlert ? 'sev-grade3' : 'border-[var(--border)] bg-[var(--card)]'}">
      <h3 class="font-semibold uppercase tracking-wider ${doseRes.reversal.seizureAlert ? 'text-[var(--error)]' : 'text-[var(--muted-foreground)]'}">${doseRes.reversal.seizureAlert ? 'CRITICAL: Seizure-Safe Reversal Regimen' : 'Emergency Reversal Regimen'}</h3>
      <div class="font-mono font-semibold text-[var(--foreground)]">${esc(doseRes.reversal.primary)}</div>
      <div class="text-[var(--muted-foreground)] leading-relaxed">${esc(doseRes.reversal.secondary)}</div>
      <div class="leading-relaxed ${doseRes.reversal.seizureAlert ? 'text-[var(--error)] font-semibold' : 'text-[var(--muted-foreground)]'}">${esc(doseRes.reversal.timing)}</div>
    </section>
  </div>`;
}

// ============================================================================
// TAB 4: REFERENCE TABLES
// ============================================================================

function buildReferenceTabHtml() {
  const tracers = Object.values(TRACER_SPECS);
  const flurpRows = ['ectb', '4dm', 'qpet'].map((k) => {
    const f = FLURPIRIDAZ_CUTOFFS[k];
    return `<tr class="border-b border-[var(--border)] last:border-0">
      <td class="py-1.5 pr-2 font-medium">${esc(f.label)}</td>
      <td class="py-1.5 px-2 font-mono">${f.cad70.stressMbf} mL/min/g</td>
      <td class="py-1.5 px-2 font-mono">${f.cad70.smbfSens}% / ${f.cad70.smbfSpec}%</td>
      <td class="py-1.5 px-2 font-mono">${f.cad70.mfr}</td>
      <td class="py-1.5 px-2 font-mono">${f.cad70.mfrSens}% / ${f.cad70.mfrSpec}%</td>
      <td class="py-1.5 pl-2 font-mono">${f.cad50.stressMbf} / ${f.cad50.mfr}</td>
    </tr>`;
  }).join('');

  return `<div class="space-y-4">
    <!-- 1. ASNC Classification & Integrated Pattern -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
        <h2 class="text-sm font-semibold">ASNC 2021/2025 Global MFR Classification</h2>
        <div class="overflow-x-auto"><table class="w-full text-xs text-left border-collapse">
          <thead><tr class="border-b border-[var(--border)] text-[var(--muted-foreground)]">
            <th class="py-1.5 pr-2 font-semibold">Global MFR</th><th class="py-1.5 px-2 font-semibold">Interpretation</th><th class="py-1.5 pl-2 font-semibold">Relative Risk</th>
          </tr></thead>
          <tbody>
            <tr class="border-b border-[var(--border)]"><td class="py-1.5 pr-2 font-mono font-semibold">&gt; 2.0</td><td class="py-1.5 px-2">Normal (NPV &gt;95% LM/3VD)</td><td class="py-1.5 pl-2">Low (&lt;0.5%/yr death)</td></tr>
            <tr class="border-b border-[var(--border)]"><td class="py-1.5 pr-2 font-mono font-semibold">1.7–2.0</td><td class="py-1.5 px-2">Mildly abnormal</td><td class="py-1.5 pl-2">Intermediate</td></tr>
            <tr class="border-b border-[var(--border)]"><td class="py-1.5 pr-2 font-mono font-semibold">1.2–&lt;1.7</td><td class="py-1.5 px-2">Abnormal (MVD / CMD)</td><td class="py-1.5 pl-2">High (Patel &lt;1.8 revasc)</td></tr>
            <tr class="border-b border-[var(--border)]"><td class="py-1.5 pr-2 font-mono font-semibold">&lt; 1.2 + Defect</td><td class="py-1.5 px-2">Highly abnormal</td><td class="py-1.5 pl-2">Very High</td></tr>
            <tr><td class="py-1.5 pr-2 font-mono font-semibold">&lt; 1.2, Normal MPI</td><td class="py-1.5 px-2">Consider non-diagnostic</td><td class="py-1.5 pl-2">Indeterminate (check caffeine)</td></tr>
          </tbody>
        </table></div>
      </section>

      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
        <h2 class="text-sm font-semibold">2026 ASNC Stress Table 13 · Vasodilator %HR Response</h2>
        <div class="overflow-x-auto"><table class="w-full text-xs text-left border-collapse">
          <thead><tr class="border-b border-[var(--border)] text-[var(--muted-foreground)]">
            <th class="py-1.5 pr-2 font-semibold">Agent</th><th class="py-1.5 px-2 font-semibold">Normal</th><th class="py-1.5 px-2 font-semibold">Moderate</th><th class="py-1.5 pl-2 font-semibold">Severe</th>
          </tr></thead>
          <tbody class="font-mono tabular-nums">
            ${Object.values(VASODILATOR_HR_CUTOFFS).map((v) => `
              <tr class="border-b border-[var(--border)] last:border-0">
                <td class="py-1.5 pr-2 font-sans font-medium">${esc(v.label)}</td>
                <td class="py-1.5 px-2">&gt; +${v.normalGt}%</td>
                <td class="py-1.5 px-2">+${v.modMin}–${v.normalGt}%</td>
                <td class="py-1.5 pl-2">&lt; +${v.modMin}%</td>
              </tr>`).join('')}
          </tbody>
        </table></div>
        <p class="text-xs text-[var(--muted-foreground)]">Blunted HR rise predicts 2.6× (adenosine) to 5× (regadenoson) higher mortality.</p>
      </section>
    </div>

    <!-- 2. REFINE PET 2026 Age- & Sex-Adjusted MFR Percentiles -->
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-sm font-semibold">REFINE PET (JACC 2026, N = 24,820) — Age- &amp; Sex-Adjusted Global MFR Percentiles</h2>
        <span class="text-xs text-[var(--muted-foreground)]">Digitized from Fig. 1 (±0.02 MFR)</span>
      </div>
      <div class="overflow-x-auto"><table class="w-full text-xs text-left border-collapse">
        <thead><tr class="border-b border-[var(--border)] text-[var(--muted-foreground)] whitespace-nowrap">
          <th class="py-1.5 pr-2 font-semibold">Age</th>
          <th class="py-1.5 px-2 font-semibold">F 25th</th><th class="py-1.5 px-2 font-semibold">F 50th</th><th class="py-1.5 px-2 font-semibold">F 75th</th><th class="py-1.5 px-2 font-semibold">F 90th</th>
          <th class="py-1.5 px-2 font-semibold">M 25th</th><th class="py-1.5 px-2 font-semibold">M 50th</th><th class="py-1.5 px-2 font-semibold">M 75th</th><th class="py-1.5 pl-2 font-semibold">M 90th</th>
        </tr></thead>
        <tbody class="font-mono tabular-nums whitespace-nowrap">
          ${REFINE_PET_PERCENTILES.ages.map((age, i) => {
            const f = REFINE_PET_PERCENTILES.female[i];
            const m = REFINE_PET_PERCENTILES.male[i];
            return `<tr class="border-b border-[var(--border)] last:border-0">
              <td class="py-1 pr-2 font-semibold">${age}</td>
              <td class="py-1 px-2">${f.p25.toFixed(2)}</td><td class="py-1 px-2">${f.p50.toFixed(2)}</td><td class="py-1 px-2">${f.p75.toFixed(2)}</td><td class="py-1 px-2">${f.p90.toFixed(2)}</td>
              <td class="py-1 px-2">${m.p25.toFixed(2)}</td><td class="py-1 px-2">${m.p50.toFixed(2)}</td><td class="py-1 px-2">${m.p75.toFixed(2)}</td><td class="py-1 pl-2">${m.p90.toFixed(2)}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table></div>
      <div class="text-xs text-[var(--muted-foreground)]">Unified across Rb-82 &amp; N-13 NH₃ (&lt;5% deviation). Derivation 5-yr MACE: ≥75th <strong>11.4%</strong> · 50–75th <strong>15.6%</strong> · 25–50th <strong>20.0%</strong> · &lt;25th <strong>32.4%</strong>.</div>
    </section>

    <!-- 3. Radiotracer Comparison -->
    <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
      <h2 class="text-sm font-semibold">2026 ASNC/SNMMI PET Radiotracer Reference Comparison</h2>
      <div class="overflow-x-auto"><table class="w-full text-xs text-left border-collapse">
        <thead><tr class="border-b border-[var(--border)] text-[var(--muted-foreground)] whitespace-nowrap">
          <th class="py-1.5 pr-2 font-semibold">Tracer</th>
          <th class="py-1.5 px-2 font-semibold">t½</th>
          <th class="py-1.5 px-2 font-semibold">Extraction (R/S)</th>
          <th class="py-1.5 px-2 font-semibold">Spillover</th>
          <th class="py-1.5 px-2 font-semibold">ED (mSv)</th>
          <th class="py-1.5 px-2 font-semibold">Healthy Rest / Stress / MFR</th>
          <th class="py-1.5 pl-2 font-semibold">Lactation Hold</th>
        </tr></thead>
        <tbody>
          ${tracers.map((t) => `<tr class="border-b border-[var(--border)] last:border-0">
            <td class="py-1.5 pr-2 font-semibold whitespace-nowrap">${esc(t.shortLabel)}</td>
            <td class="py-1.5 px-2 font-mono whitespace-nowrap">${esc(t.halfLifeLabel)}</td>
            <td class="py-1.5 px-2">${esc(t.extractionRestStress)}</td>
            <td class="py-1.5 px-2">${esc(t.spilloverOrgan)}</td>
            <td class="py-1.5 px-2 font-mono">${esc(t.effectiveDose)}</td>
            <td class="py-1.5 px-2 font-mono whitespace-nowrap">${esc(t.healthyRest)} / ${esc(t.healthyStress)} / ${esc(t.healthyMfr)}</td>
            <td class="py-1.5 pl-2">${esc(t.breastfeedingHold)}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>
    </section>

    <!-- 4. Flurpiridaz Software Cutoffs & CENTURY CFC + CMR -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
        <h2 class="text-sm font-semibold">¹⁸F-Flurpiridaz Software Cutoffs (Packard JNM 2025)</h2>
        <div class="overflow-x-auto"><table class="w-full text-xs text-left border-collapse">
          <thead><tr class="border-b border-[var(--border)] text-[var(--muted-foreground)] whitespace-nowrap">
            <th class="py-1.5 pr-2 font-semibold">Software</th><th class="py-1.5 px-2 font-semibold">SMBF ≥70%</th><th class="py-1.5 px-2 font-semibold">Se/Sp</th><th class="py-1.5 px-2 font-semibold">MFR ≥70%</th><th class="py-1.5 px-2 font-semibold">Se/Sp</th><th class="py-1.5 pl-2 font-semibold">CAD ≥50%</th>
          </tr></thead>
          <tbody>${flurpRows}</tbody>
        </table></div>
      </section>

      <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5 text-xs">
        <h2 class="text-sm font-semibold">CENTURY (2025) CFC Zones &amp; JCMG (2026) CMR Cutoffs</h2>
        <div class="space-y-1.5">
          ${Object.values(CFC_ZONES).map((z) => `
            <div class="flex items-center gap-2">
              <span class="w-3 h-3 rounded-sm shrink-0" style="background:${z.color}"></span>
              <strong class="text-[var(--foreground)]">${esc(z.shortLabel)}:</strong>
              <span class="font-mono text-[var(--muted-foreground)]">${esc(z.criteria)}</span>
            </div>`).join('')}
        </div>
        <div class="pt-2 border-t border-[var(--border)] text-[var(--muted-foreground)] leading-relaxed">
          <strong class="text-[var(--foreground)]">CENTURY 11-yr Outcomes (Comp vs Std):</strong> Death 4.7% vs 8.2% (P=0.023) · Death/MI 7.0% vs 11.1% · MACE 20.5% vs 29.9% (P=0.0006; correction ehaf446).<br/>
          <strong class="text-[var(--foreground)]">CMR Cutoffs (JCMG 2026):</strong> CAD Stress MBF ≤ 1.94 mL/g/min (prior MI/PCI ≤ 1.43) · MPR &lt; 1.97 (CAD) / &lt; 2.19 (CMD) · Endo MPR &lt; 2.41 · Endo/Epi &lt; 0.50.
        </div>
      </section>
    </div>
  </div>`;
}

// ============================================================================
// NON-DESTRUCTIVE LIVE UPDATE & TAB MOUNTING
// ============================================================================

function updateSubTabButtons() {
  if (!rootEl) return;
  rootEl.querySelectorAll('.mbf-tab-btn').forEach((btn) => {
    const active = btn.dataset.subtab === state.subTab;
    btn.className = `mbf-tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${active ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--card)] text-[var(--foreground)] border-[var(--border)] hover:bg-[var(--secondary)]'}`;
  });
}

function copyCurrentReport() {
  const txt = byId('mbfReportPreview')?.textContent || '';
  return copyTextWithFeedback(txt, byId('mbfCopyReportBtn'));
}

function updateLiveOutputs() {
  const vRoot = byId('mbfVerdictRoot');
  if (state.subTab === 'interpreter') {
    const res = gradeMyocardialBloodFlow(buildInterpreterInput());
    if (vRoot) {
      vRoot.innerHTML = renderInterpreterVerdict(res);
      byId('mbfCopyReportBtn')?.addEventListener('click', copyCurrentReport);
      vRoot.querySelectorAll('.mbf-rstyle-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.reportStyle = btn.dataset.rstyle;
          updateLiveOutputs();
        });
      });
      vRoot.querySelectorAll('.mbf-viz-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.vizMode = btn.dataset.viz;
          updateLiveOutputs();
        });
      });
    }
    // Live row badges & placeholders without losing focus
    for (const key of ['global', 'lad', 'lcx', 'rca', 'worstSeg']) {
      const r = res.regions[key];
      const ovrEl = byId(`${key}MfrOverride`);
      if (ovrEl) {
        ovrEl.placeholder = posNum(r.calcMfr) ? `Auto ${r.calcMfr}` : 'Auto';
      }
      const metaEl = byId(`mbf_row_meta_${key}`);
      if (metaEl && r.cfc) {
        metaEl.innerHTML = `<span class="inline-flex items-center gap-1 font-mono"><span class="w-2.5 h-2.5 rounded-full inline-block" style="background:${r.cfc.color}"></span>MFR ${r.activeMfr ?? '—'}</span>`;
      } else if (metaEl && posNum(r.activeMfr)) {
        metaEl.innerHTML = `<span class="font-mono">MFR ${r.activeMfr}</span>`;
      } else if (metaEl) {
        metaEl.textContent = metaEl.dataset.defaultHint || '';
      }
    }
    const chipFlows = byId('mbf_chip_flows');
    if (chipFlows) {
      const chips = [];
      if (posNum(res.regions.global.activeMfr)) chips.push(`MFR ${res.regions.global.activeMfr}`);
      if (res.rppMode !== 'uncorrected' && posNum(res.regions.global.rppAdjMfr) && posNum(res.regions.global.rawMfr)) chips.push(`Raw ${res.regions.global.rawMfr}`);
      if (res.rfr) chips.push(`RFR ${res.rfr.value}`);
      chipFlows.innerHTML = chips.map((c) => `<span class="px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">${esc(c)}</span>`).join('');
    }
    const chipAnc = byId('mbf_chip_anc');
    if (chipAnc) {
      const chips = [];
      if (res.restRpp) chips.push(`RPP ${res.restRpp.toLocaleString()}`);
      if (res.lvefReserve !== null) chips.push(`EF Δ${res.lvefReserve >= 0 ? '+' : ''}${res.lvefReserve}%`);
      if (res.vasodilatorHr) chips.push(`HR ${res.vasodilatorHr.pctChange >= 0 ? '+' : ''}${res.vasodilatorHr.pctChange}%`);
      chipAnc.innerHTML = chips.map((c) => `<span class="px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">${esc(c)}</span>`).join('');
    }
  } else if (state.subTab === 'special') {
    const res = computeSpecialResult();
    if (vRoot) {
      vRoot.innerHTML = renderSpecialVerdict(res);
      byId('mbfCopyReportBtn')?.addEventListener('click', copyCurrentReport);
    }
  } else if (state.subTab === 'qc_stress') {
    if (vRoot) {
      vRoot.innerHTML = renderQcStressVerdict();
    }
  }
}

function syncGuardsButton() {
  const btn = byId('mbfToggleGuardsBtn');
  const dr = byId('mbfGuardsDrawer');
  if (!btn || !dr) return;
  const cnt = Object.values(state.interp.guards).filter(Boolean).length;
  const isOpen = !dr.classList.contains('hidden');
  btn.textContent = `Confounders & Cautions ${cnt > 0 ? `(${cnt}) ` : ''}${isOpen ? '▴' : '▾'}`;
}

function mountSubTab() {
  updateSubTabButtons();
  const host = byId('mbfAppRoot');
  if (!host) return;

  if (state.subTab === 'interpreter') {
    const res = gradeMyocardialBloodFlow(buildInterpreterInput());
    host.innerHTML = buildInterpreterTabHtml(res);

    // Bind Interpreter Controls strictly when on Tab 1
    host.querySelectorAll('[data-field]').forEach((el) => {
      const handler = (ev) => {
        const f = ev.target.dataset.field;
        state.interp[f] = ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value;
        if (ev.target.dataset.remount === '1') mountSubTab();
        else updateLiveOutputs();
      };
      el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input', handler);
    });

    host.querySelectorAll('[data-guard]').forEach((el) => {
      el.addEventListener('change', (ev) => {
        state.interp.guards[ev.target.dataset.guard] = ev.target.checked;
        syncGuardsButton();
        updateLiveOutputs();
      });
    });

    byId('mbfToggleGuardsBtn')?.addEventListener('click', () => {
      const dr = byId('mbfGuardsDrawer');
      if (!dr) return;
      const isHidden = dr.classList.contains('hidden');
      state.guardsOpen = isHidden;
      dr.classList.toggle('hidden', !isHidden);
      syncGuardsButton();
    });

    byId('mbfToggleWorstSegBtn')?.addEventListener('click', () => {
      state.worstSegOpen = !state.worstSegOpen;
      const row = byId('mbfWorstSegRow');
      const btn = byId('mbfToggleWorstSegBtn');
      if (row) row.classList.toggle('hidden', !state.worstSegOpen);
      if (btn) btn.textContent = state.worstSegOpen ? 'Hide Worst Segment ▴' : '+ Add Worst 17-Segment / Side-Branch Flow ▾';
    });
  } else if (state.subTab === 'special') {
    host.innerHTML = buildSpecialTabHtml();

    // Bind Special Population Controls strictly when on Tab 2
    host.querySelectorAll('.mbf-sp-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.specialSub = btn.dataset.specialsub;
        mountSubTab();
      });
    });
    host.querySelectorAll('[data-sp]').forEach((el) => {
      const handler = (ev) => {
        const f = ev.target.dataset.sp;
        state.special[state.specialSub][f] = ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value;
        if (ev.target.dataset.remount === '1') mountSubTab();
        else updateLiveOutputs();
      };
      el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input', handler);
    });
    host.querySelectorAll('[id^="sp_"][data-field]').forEach((el) => {
      const key = el.id.replace(/^sp_/, '');
      el.addEventListener('input', (ev) => {
        state.special[state.specialSub][key] = ev.target.value;
        updateLiveOutputs();
      });
    });
  } else if (state.subTab === 'qc_stress') {
    host.innerHTML = buildQcStressTabHtml();

    // Bind QC & Dosing Controls strictly when on Tab 3
    host.querySelectorAll('[data-qc]').forEach((el) => {
      el.addEventListener('change', (ev) => {
        state.qc[ev.target.dataset.qc] = ev.target.value;
        updateLiveOutputs();
      });
    });
    byId('mbfSyncQcBtn')?.addEventListener('click', () => {
      const qcRes = evaluateQcChecklist(state.qc, state.dosing.tracer);
      state.interp.qcStatus = qcRes.status;
      state.subTab = 'interpreter';
      mountSubTab();
    });
    host.querySelectorAll('[data-dose]').forEach((el) => {
      const handler = (ev) => {
        const f = ev.target.dataset.dose;
        const val = ev.target.value;
        if (f === 'weightUnit' && val !== state.dosing.weightUnit && state.dosing.weight !== '') {
          const w = Number(state.dosing.weight);
          if (Number.isFinite(w) && w > 0) {
            state.dosing.weight = String(Math.round(w * (val === 'lb' ? 1 / 0.45359237 : 0.45359237) * 10) / 10);
          }
        }
        state.dosing[f] = val;
        if (ev.target.dataset.remount === '1') mountSubTab();
        else updateLiveOutputs();
      };
      el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', handler);
    });
    host.querySelectorAll('[data-dflag]').forEach((el) => {
      el.addEventListener('change', (ev) => {
        state.dosing.flags[ev.target.dataset.dflag] = ev.target.checked;
        updateLiveOutputs();
      });
    });
    host.querySelectorAll('[id^="d_"][data-field]').forEach((el) => {
      const key = el.id.replace(/^d_/, '');
      el.addEventListener('input', (ev) => {
        state.dosing[key] = ev.target.value;
        updateLiveOutputs();
      });
    });
  } else {
    host.innerHTML = buildReferenceTabHtml();
  }

  updateLiveOutputs();
}

function resetModule() {
  const curSub = state.subTab;
  const curSp = state.specialSub;
  const curStyle = state.reportStyle;
  state = DEFAULT_STATE();
  state.subTab = curSub;
  state.specialSub = curSp;
  state.reportStyle = curStyle;
  const ps = byId('mbfPresetSelect');
  if (ps) ps.value = '';
  const fb = byId('mbfPasteFeedback');
  if (fb) fb.innerHTML = '';
  mountSubTab();
}

function buildModuleShellHtml() {
  return `<div class="space-y-4">
    <header class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 pb-3 border-b border-[var(--border)]">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h1 class="text-lg sm:text-xl font-semibold tracking-tight text-[var(--foreground)]">
            PET Myocardial Blood Flow &amp; MFR Interpreter
          </h1>
          <span class="text-xs font-medium px-2 py-0.5 rounded-md bg-[var(--secondary)] text-[var(--secondary-foreground)] border border-[var(--border)]">
            ASNC 2025/26
          </span>
        </div>
        <p class="text-xs text-[var(--muted-foreground)] mt-1">
          ASNC/SNMMI · ¹⁸F-Flurpiridaz (ECTb/4DM/QPET) · REFINE PET 2026 Age/Sex Percentiles · CENTURY CFC · CAV / CMD / CMR · QC &amp; Dosing
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <button id="mbfScanPhotoBtn" type="button" title="Take photo, upload image, or paste screenshot (Ctrl/⌘+V)"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] text-[var(--foreground)] cursor-pointer">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          Scan Photo
        </button>
        <button id="mbfTogglePasteBtn" type="button"
          class="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] text-[var(--foreground)] cursor-pointer">
          Quick Paste
        </button>
        <select id="mbfPresetSelect" aria-label="Load Clinical Vignette"
          class="field-input rounded-lg px-2.5 py-1.5 text-xs font-medium w-full sm:w-auto sm:min-w-[260px]">
          <option value="">Load Clinical Vignette…</option>
          <option value="asnc_case1_normal">ASNC Case 1 — Normal Low Risk (MFR 3.38)</option>
          <option value="asnc_case2_mvd">ASNC Case 2 — Normal MPI + MFR 1.33 + CACS 1545</option>
          <option value="asnc_case3_caffeine">ASNC Case 3 — MFR 1.12 / Vasodilator Failure</option>
          <option value="asnc_case4_cmd">ASNC Case 4 — CMD / INOCA (CACS 0, MFR 1.81)</option>
          <option value="asnc_case5_1vd">ASNC Case 5 — Single-Vessel LAD CAD</option>
          <option value="asnc_case6_lm_mvd">ASNC Case 6 — 1V Defect + Global ↓MFR (LM/MVD)</option>
          <option value="asnc_case7_high_rpp">ASNC Case 7 — High Rest MBF / High RPP</option>
          <option value="asnc_case8_steal">ASNC Case 8 — Severe Steal / CFC Blue</option>
          <option value="flurpiridaz_4dm">¹⁸F-Flurpiridaz (4DM) — 1V LAD + Worst Seg</option>
          <option value="refine_young_discord">REFINE PET — 40M MFR 2.15 (&lt;25th Pct)</option>
          <option value="cav_transplant">Heart Transplant CAV (Early Post-OHT)</option>
        </select>
        <button id="mbfClearBtn" type="button" title="Reset module (Alt+R)"
          class="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] text-[var(--foreground)] cursor-pointer">
          Reset
        </button>
      </div>
    </header>
    <div id="mbfScanFeedback" class="hidden"></div>

    <section id="mbfQuickPasteBar" class="hidden rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <label for="mbfQuickPasteInput" class="text-xs font-semibold text-[var(--foreground)]">
          Smart PET MBF Quick-Paste <span class="font-normal text-[var(--muted-foreground)]">(paste 4DM/QPET table or shorthand)</span>
        </label>
        <button id="mbfPasteExampleBtn" type="button" class="text-xs text-[var(--link)] hover:underline cursor-pointer">Insert sample</button>
      </div>
      <div class="flex flex-col sm:flex-row gap-2">
        <textarea id="mbfQuickPasteInput" rows="2"
          placeholder="e.g. 72M, Rb-82, 4DM, Stress Rest MBFR | LAD 1.12 0.71 1.57 | LCx 1.45 0.87 1.66 | RCA 1.30 0.75 1.47 | Global 1.18 0.76 1.56, CACS 916"
          class="field-input flex-1 rounded-lg px-3 py-1.5 text-xs font-mono"></textarea>
        <button id="mbfParsePasteBtn" type="button"
          class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 cursor-pointer shrink-0 self-end sm:self-stretch">
          Parse &amp; Fill
        </button>
      </div>
      <div id="mbfPasteFeedback" class="flex flex-wrap gap-1.5 text-xs empty:hidden"></div>
    </section>

    <nav aria-label="Myocardial Blood Flow Views" class="tab-scroll flex items-center gap-1.5 overflow-x-auto md:overflow-visible md:flex-wrap pb-1 md:pb-0 whitespace-nowrap">
      <button type="button" data-subtab="interpreter" class="mbf-tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer">PET MBF &amp; MFR</button>
      <button type="button" data-subtab="special" class="mbf-tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer">Special Populations</button>
      <button type="button" data-subtab="qc_stress" class="mbf-tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer">QC, Stress &amp; Dosing</button>
      <button type="button" data-subtab="reference" class="mbf-tab-btn px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer">Reference Tables</button>
    </nav>

    <div id="mbfAppRoot" class="min-w-0"></div>

    <footer class="pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted-foreground)]">
      <span>Evidence basis: ASNC 2021/2025/2026, Murthy 2018, Packard ¹⁸F-Flurpiridaz 2025, REFINE PET (JACC 2026), CENTURY (EHJ 2025 / JCMG 2026), JCMG CMR 2026.</span>
      <span class="font-mono">Shortcuts: Ctrl/⌘+Shift+C Copy Report · Alt+R Reset</span>
    </footer>
  </div>`;
}

function openMbfScanner(initialFile) {
  openPhotoScanner({
    moduleId: 'myocardial-blood-flow',
    title: 'Scan PET MBF Table',
    initialFile,
    context: () => ({
      tracer: state.interp.tracer,
      software: state.interp.software,
    }),
    onApply(fields) {
      state.subTab = 'interpreter';
      const ps = byId('mbfPresetSelect');
      if (ps) ps.value = '';
      let applied = 0;
      for (const [k, v] of Object.entries(fields)) {
        if (k in state.interp) {
          state.interp[k] = typeof state.interp[k] === 'boolean' ? Boolean(v) : String(v);
          applied++;
        }
      }
      for (const reg of ['global', 'lad', 'lcx', 'rca', 'worstSeg']) {
        if (fields[`${reg}Rest`] !== undefined && fields[`${reg}Stress`] !== undefined && fields[`${reg}MfrOverride`] === undefined) {
          state.interp[`${reg}MfrOverride`] = '';
        }
      }
      if (fields.worstSegRest !== undefined || fields.worstSegStress !== undefined || fields.worstSegMfrOverride !== undefined) {
        state.worstSegOpen = true;
      }
      const sf = byId('mbfScanFeedback');
      if (sf && applied > 0) {
        if (mbfScanFeedbackTimer) clearTimeout(mbfScanFeedbackTimer);
        sf.className = 'pill-norm inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium';
        sf.textContent = `✓ Populated ${applied} ${applied === 1 ? 'value' : 'values'} from photo scan`;
        mbfScanFeedbackTimer = setTimeout(() => { if (sf) sf.className = 'hidden'; }, 4500);
      }
      mountSubTab();
    },
  });
}

function bindChrome() {
  byId('mbfScanPhotoBtn')?.addEventListener('click', () => openMbfScanner());

  byId('mbfTogglePasteBtn')?.addEventListener('click', () => {
    const bar = byId('mbfQuickPasteBar');
    if (!bar) return;
    bar.classList.toggle('hidden');
    if (!bar.classList.contains('hidden')) byId('mbfQuickPasteInput')?.focus();
  });

  byId('mbfPasteExampleBtn')?.addEventListener('click', () => {
    const inp = byId('mbfQuickPasteInput');
    if (inp) {
      inp.value = '72M, Rb-82, 4DM, CACS 916, LVEF 58->57, single-vessel defect\nStress Rest MBFR\nLAD 1.12 0.71 1.57\nLCx 1.45 0.87 1.66\nRCA 1.30 0.75 1.47\nGlobal 1.18 0.76 1.56';
    }
  });

  function runQuickPaste() {
    const raw = byId('mbfQuickPasteInput')?.value || '';
    const { fields, matched } = parseMbfQuickPaste(raw);
    const fb = byId('mbfPasteFeedback');
    if (matched.length === 0) {
      if (fb) fb.innerHTML = '<span class="pill-warn px-2 py-0.5 rounded">No recognized MBF values found — try "Global Rest 0.76, Stress 1.18, MFR 1.56, CACS 916"</span>';
      return;
    }
    state.subTab = 'interpreter';
    const ps = byId('mbfPresetSelect');
    if (ps) ps.value = '';
    for (const [k, v] of Object.entries(fields)) {
      if (k in state.interp) {
        state.interp[k] = typeof state.interp[k] === 'boolean' ? Boolean(v) : String(v);
      }
    }
    for (const reg of ['global', 'lad', 'lcx', 'rca', 'worstSeg']) {
      if (fields[`${reg}Rest`] !== undefined && fields[`${reg}Stress`] !== undefined && fields[`${reg}MfrOverride`] === undefined) {
        state.interp[`${reg}MfrOverride`] = '';
      }
    }
    if (fields.worstSegRest !== undefined || fields.worstSegStress !== undefined || fields.worstSegMfrOverride !== undefined) {
      state.worstSegOpen = true;
    }
    if (fb) fb.innerHTML = matched.map((m) => `<span class="pill-norm px-2 py-0.5 rounded font-mono">✓ ${esc(m)}</span>`).join('');
    mountSubTab();
  }

  byId('mbfParsePasteBtn')?.addEventListener('click', runQuickPaste);
  byId('mbfQuickPasteInput')?.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') {
      ev.preventDefault();
      runQuickPaste();
    }
  });

  rootEl.querySelectorAll('.mbf-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.subTab = btn.dataset.subtab;
      const ps = byId('mbfPresetSelect');
      if (ps) ps.value = '';
      mountSubTab();
    });
  });

  byId('mbfClearBtn')?.addEventListener('click', resetModule);

  byId('mbfPresetSelect')?.addEventListener('change', (ev) => {
    const key = ev.target.value;
    if (!key || !PRESETS[key]) return;
    const p = PRESETS[key];
    const curStyle = state.reportStyle;
    state = DEFAULT_STATE();
    state.reportStyle = curStyle;
    state.subTab = p.subTab;
    if (p.vizMode) state.vizMode = p.vizMode;
    if (p.worstSegOpen) state.worstSegOpen = true;
    if (p.specialSub) state.specialSub = p.specialSub;
    if (p.interp) Object.assign(state.interp, p.interp);
    if (p.cav) Object.assign(state.special.cav, p.cav);
    mountSubTab();
  });
}

export const myocardialBloodFlowModule = {
  id: 'myocardial-blood-flow',
  title: 'PET Myocardial Blood Flow & MFR',
  shortTitle: 'Myocardial Blood Flow',
  category: 'Nuclear Cardiology · PET',
  badge: 'ASNC 2025/26',
  guidelineRef: 'ASNC/SNMMI · REFINE PET · CENTURY',
  subtitle: 'Global & regional MBF/MFR grading, RPP adjustment, REFINE PET age/sex percentiles, CENTURY Coronary Flow Capacity (CFC), ¹⁸F-Flurpiridaz, CAV/CMD/CMR, and QC/dosing.',
  highlights: ['ASNC 2025 & ¹⁸F-Flurpiridaz', 'REFINE PET Age/Sex Pct', 'Live CFC 2D & Algorithm SVGs', 'CAV, CMD & QC/Dosing'],
  tags: ['mbf', 'mfr', 'mbfr', 'cfr', 'pet', 'nuclear', 'rubidium', 'rb82', 'ammonia', 'n13', 'flurpiridaz', 'cfc', 'century', 'refine', 'cmd', 'inoca', 'anoca', 'cav', 'transplant', 'regadenoson', 'cmr'],
  iconSvg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v5l3 3M12 8l-4 4 2 4M15 11l3 5"/></svg>',
  mount(container) {
    rootEl = container;
    container.innerHTML = buildModuleShellHtml();
    bindChrome();
    mountSubTab();
    return {
      unmount() {
        if (mbfScanFeedbackTimer) clearTimeout(mbfScanFeedbackTimer);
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
        openMbfScanner(initialFile);
      },
    };
  },
};
