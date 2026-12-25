/**
 * Cardiology Helper — Module 3: PET Myocardial Blood Flow & MFR Engine
 *
 * Evidence basis:
 * - Murthy et al., J Nucl Med 2018;59:273–293 (SNMMI/ASNC Joint Position Paper; RPP ref 8,500)
 * - Bateman et al., J Nucl Cardiol 2021;28:768–787 (ASNC/SNMMI Practical Guide; RPP ref 9,000)
 * - ASNC PET MBF Practice Points & Case Compendium (Jan 2025) + 4DM Processing/QA
 * - Packard et al., SNMMI/EANM/ASNC/ACNM 18F-Flurpiridaz Guideline (2025) & JNM 2025 Software Comparison
 * - Vohra, Sakul, Agarwal & Patel, Prog Cardiovasc Dis 2025;93:10–20
 * - Gould et al., CENTURY Trial, Eur Heart J 2025;46:3273–3286 (CFC thresholds) & CENTURY Women, JCMG 2026
 * - Joseph et al., REFINE PET Age- & Sex-Adjusted MFR Reference Values, JACC 2026;88:2516–2533
 * - ASNC Clinical Indications Position Statement (2026) & ASNC/SNMMI PET Radiotracers/Protocols (2026)
 * - Duvall et al., ASNC Stress Testing Guideline in SPECT and PET MPI (2026)
 * - Anderton et al., Quantitative Myocardial Perfusion PET/CT & CMR Review, JCMG 2026
 */

import { isNum, posNum, nonNegNum, round, collectInvalidFields } from '../../shared/utils.js';

export function formatOrdinal(n) {
  const num = Math.round(n);
  const mod100 = num % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${num}th`;
  const mod10 = num % 10;
  if (mod10 === 1) return `${num}st`;
  if (mod10 === 2) return `${num}nd`;
  if (mod10 === 3) return `${num}rd`;
  return `${num}th`;
}

function fmtSigned(n) {
  return `${n >= 0 ? '+' : ''}${n}`;
}

export const TRACER_SPECS = {
  rb82: {
    id: 'rb82',
    label: 'Rb-82 Chloride',
    shortLabel: '⁸²Rb',
    halfLifeMin: 1.25,
    halfLifeLabel: '75.5 s (1.25 min)',
    production: 'Generator (⁸²Sr/⁸²Rb)',
    positronRangeMm: '6.8 mm (mean) / 2.6 mm (RMS)',
    extractionRestStress: '70% / 35% (roll-off)',
    retentionRestStress: '70% / 25%',
    spilloverOrgan: 'Stomach wall',
    typicalDose: '10–30 MBq/kg (0.27–0.81 mCi/kg); 10–20 mCi digital / 25–30 mCi 3D',
    effectiveDose: '0.8–4.8 mSv (1.1 mSv/GBq)',
    delayBetweenScans: '10 min (generator recovery)',
    exerciseCompatible: false,
    racRequired: false,
    breastfeedingHold: 'None (0 h)',
    stressMbfCutoff: 1.7,
    highNpvStressCutoff: 2.0,
    healthyRest: '0.74 (0.69–1.15)',
    healthyStress: '2.86 (2.50–3.82)',
    healthyMfr: '4.07 (3.88–4.47)',
    regulatory: 'FDA Approved',
  },
  n13: {
    id: 'n13',
    label: 'N-13 Ammonia',
    shortLabel: '¹³N-NH₃',
    halfLifeMin: 9.96,
    halfLifeLabel: '9.96 min',
    production: 'On-site cyclotron',
    positronRangeMm: '1.8 mm (mean) / 0.57 mm (RMS)',
    extractionRestStress: '>95% rest & stress',
    retentionRestStress: '90% / 55%',
    spilloverOrgan: 'Liver & lung (CHF/smokers)',
    typicalDose: '10–20 mCi (370–740 MBq) each; rapid 1:2 (10→20 mCi)',
    effectiveDose: '1.5–3.0 mSv (2.0 mSv/GBq)',
    delayBetweenScans: '30–50 min (1:1) or ≥15 min (1:2 + RAC)',
    exerciseCompatible: true,
    racRequired: true,
    breastfeedingHold: '1 hour',
    stressMbfCutoff: 1.85,
    highNpvStressCutoff: 2.0,
    healthyRest: '0.71 (0.61–1.10)',
    healthyStress: '2.58 (1.86–4.33)',
    healthyMfr: '3.54 (3.16–4.80)',
    regulatory: 'FDA Approved',
  },
  o15: {
    id: 'o15',
    label: 'O-15 Water',
    shortLabel: '¹⁵O-H₂O',
    halfLifeMin: 2.04,
    halfLifeLabel: '2.04 min (122 s)',
    production: 'On-site cyclotron',
    positronRangeMm: '3.0 mm (mean) / 1.0 mm (RMS)',
    extractionRestStress: '>98–100% (freely diffusible)',
    retentionRestStress: '0% (parametric washout k₂)',
    spilloverOrgan: 'Liver',
    typicalDose: '10–20 mCi (370–740 MBq) 3D/digital',
    effectiveDose: '0.8–1.6 mSv (1.1 mSv/GBq)',
    delayBetweenScans: '10 min decay',
    exerciseCompatible: false,
    racRequired: false,
    breastfeedingHold: 'None (0 h)',
    stressMbfCutoff: 2.4,
    highNpvStressCutoff: 2.4,
    healthyRest: '0.87 (0.71–0.89)',
    healthyStress: '3.40 (3.09–3.63)',
    healthyMfr: '4.24 (4.05–4.46)',
    regulatory: 'Phase III (non-US clinical)',
  },
  f18_flurpiridaz: {
    id: 'f18_flurpiridaz',
    label: 'F-18 Flurpiridaz',
    shortLabel: '¹⁸F-Flurpiridaz',
    halfLifeMin: 110,
    halfLifeLabel: '110 min',
    production: 'Regional cyclotron (unit dose)',
    positronRangeMm: '0.6 mm (mean) / 1.03 mm (FWTM)',
    extractionRestStress: '94% (>95%, no roll-off)',
    retentionRestStress: '90% / 55% (complex I)',
    spilloverOrgan: 'Early liver',
    typicalDose: 'Rest 2.5–3.0 mCi; Pharm 6.0–6.5 mCi (≥30m); Ex 9.0–9.5 mCi (≥60m)',
    effectiveDose: '6.3 mSv pharm / 7.1 mSv ex (19/15 mSv/GBq)',
    delayBetweenScans: '≥30 min pharm (1:2) / ≥60 min exercise (1:3)',
    exerciseCompatible: true,
    racRequired: true,
    breastfeedingHold: '≥12 h (ASNC) / ≥8 h (FDA); ≥2 m distance 10 h',
    stressMbfCutoff: 1.6,
    highNpvStressCutoff: 2.0,
    healthyRest: '0.73',
    healthyStress: '2.53',
    healthyMfr: '3.70',
    regulatory: 'FDA Approved (2024)',
  },
};

export const FLURPIRIDAZ_CUTOFFS = {
  ectb: {
    label: 'Syntermed ECTb (1-TC)',
    cad70: { stressMbf: 1.6, mfr: 2.2, smbfSens: 80, smbfSpec: 67, mfrSens: 75, mfrSpec: 65 },
    cad50: { stressMbf: 1.7, mfr: 2.5 },
  },
  '4dm': {
    label: 'INVIA 4DM (2-TC)',
    cad70: { stressMbf: 1.7, mfr: 2.1, smbfSens: 79, smbfSpec: 71, mfrSens: 71, mfrSpec: 70 },
    cad50: { stressMbf: 1.9, mfr: 2.3 },
  },
  qpet: {
    label: 'Cedars-Sinai QPET (1-TC)',
    cad70: { stressMbf: 1.6, mfr: 2.2, smbfSens: 80, smbfSpec: 66, mfrSens: 70, mfrSpec: 68 },
    cad50: { stressMbf: 1.6, mfr: 2.5 },
  },
  default: {
    label: 'General ¹⁸F-Flurpiridaz',
    cad70: { stressMbf: 1.6, mfr: 2.2 },
    cad50: { stressMbf: 1.7, mfr: 2.5 },
  },
};

export const REFINE_PET_PERCENTILES = {
  ages: [20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90],
  female: [
    { age: 20, p25: 2.28, p50: 2.90, p75: 3.52, p90: 4.08 },
    { age: 25, p25: 2.26, p50: 2.88, p75: 3.48, p90: 4.06 },
    { age: 30, p25: 2.25, p50: 2.84, p75: 3.45, p90: 4.05 },
    { age: 35, p25: 2.24, p50: 2.81, p75: 3.40, p90: 4.03 },
    { age: 40, p25: 2.22, p50: 2.78, p75: 3.37, p90: 4.02 },
    { age: 45, p25: 2.21, p50: 2.75, p75: 3.33, p90: 4.00 },
    { age: 50, p25: 2.19, p50: 2.71, p75: 3.29, p90: 3.97 },
    { age: 55, p25: 2.17, p50: 2.66, p75: 3.22, p90: 3.91 },
    { age: 60, p25: 2.14, p50: 2.61, p75: 3.13, p90: 3.79 },
    { age: 65, p25: 2.08, p50: 2.52, p75: 3.00, p90: 3.59 },
    { age: 70, p25: 2.02, p50: 2.42, p75: 2.85, p90: 3.37 },
    { age: 75, p25: 1.94, p50: 2.31, p75: 2.72, p90: 3.19 },
    { age: 80, p25: 1.87, p50: 2.21, p75: 2.62, p90: 3.06 },
    { age: 85, p25: 1.78, p50: 2.11, p75: 2.52, p90: 2.95 },
    { age: 90, p25: 1.69, p50: 2.02, p75: 2.43, p90: 2.84 },
  ],
  male: [
    { age: 20, p25: 2.27, p50: 3.07, p75: 3.91, p90: 4.81 },
    { age: 25, p25: 2.26, p50: 3.03, p75: 3.85, p90: 4.73 },
    { age: 30, p25: 2.24, p50: 2.99, p75: 3.79, p90: 4.64 },
    { age: 35, p25: 2.22, p50: 2.94, p75: 3.72, p90: 4.55 },
    { age: 40, p25: 2.20, p50: 2.90, p75: 3.66, p90: 4.46 },
    { age: 45, p25: 2.18, p50: 2.86, p75: 3.60, p90: 4.37 },
    { age: 50, p25: 2.16, p50: 2.81, p75: 3.53, p90: 4.28 },
    { age: 55, p25: 2.13, p50: 2.76, p75: 3.45, p90: 4.17 },
    { age: 60, p25: 2.09, p50: 2.68, p75: 3.34, p90: 4.03 },
    { age: 65, p25: 2.04, p50: 2.59, p75: 3.19, p90: 3.86 },
    { age: 70, p25: 1.97, p50: 2.47, p75: 3.02, p90: 3.66 },
    { age: 75, p25: 1.88, p50: 2.32, p75: 2.84, p90: 3.43 },
    { age: 80, p25: 1.76, p50: 2.17, p75: 2.65, p90: 3.19 },
    { age: 85, p25: 1.64, p50: 2.01, p75: 2.48, p90: 2.94 },
    { age: 90, p25: 1.52, p50: 1.86, p75: 2.29, p90: 2.70 },
  ],
  quartileOutcomes: {
    noKnownCad: {
      q4: { label: '≥75th pct', mace1y: '2.3%', mace5y: '11.4%', hr1y: 'Ref (1.0)', hr5y: 'Ref (1.0)' },
      q3: { label: '50–75th pct', mace1y: '3.2%', mace5y: '15.6%', hr1y: '1.40', hr5y: '1.27' },
      q2: { label: '25–50th pct', mace1y: '4.8%', mace5y: '20.0%', hr1y: '1.94', hr5y: '1.56' },
      q1: { label: '<25th pct', mace1y: '11.1%', mace5y: '32.4%', hr1y: '3.27', hr5y: '1.96' },
    },
    knownCad: {
      q4: { label: '≥75th pct', mace1y: '8.7%', mace5y: '28.1%', hr1y: 'Ref (1.0)', hr5y: 'Ref (1.0)' },
      q3: { label: '50–75th pct', mace1y: '9.6%', mace5y: '28.1%', hr1y: '1.12', hr5y: '0.95' },
      q2: { label: '25–50th pct', mace1y: '14.7%', mace5y: '39.0%', hr1y: '1.51', hr5y: '1.26' },
      q1: { label: '<25th pct', mace1y: '23.5%', mace5y: '51.5%', hr1y: '2.02', hr5y: '1.49' },
    },
  },
};

export const CFC_ZONES = {
  steal: {
    id: 'steal',
    color: '#1e3a8a',
    textColor: '#ffffff',
    shortLabel: 'Steal',
    label: 'Myocardial Steal (Definite Ischemia)',
    criteria: 'MFR ≤ 1.00 AND Stress MBF ≤ 0.83 mL/min/g',
    action: 'High mortality risk — evaluate for invasive angiography & revascularization',
    severity: 'grade3',
  },
  severe: {
    id: 'severe',
    color: '#2563eb',
    textColor: '#ffffff',
    shortLabel: 'Severe CFC',
    label: 'Severely Reduced CFC (Definite Ischemia)',
    criteria: 'MFR ≤ 1.27 AND Stress MBF ≤ 0.83 mL/min/g',
    action: 'CENTURY severe threshold — consider coronary angiography & potential PCI/CABG',
    severity: 'grade3',
  },
  moderate: {
    id: 'moderate',
    color: '#16a34a',
    textColor: '#ffffff',
    shortLabel: 'Moderate CFC',
    label: 'Moderately Reduced CFC (Possible Ischemia)',
    criteria: 'MFR ≤ 1.60 AND Stress MBF ≤ 1.09 mL/min/g',
    action: 'Non-severe CFC — intensive lifestyle + OMT; reserve cath for refractory symptoms',
    severity: 'grade2',
  },
  mild: {
    id: 'mild',
    color: '#eab308',
    textColor: '#0f172a',
    shortLabel: 'Mild CFC',
    label: 'Mildly Reduced CFC (Diffuse Non-Severe CAD)',
    criteria: 'MFR ≤ 2.38 AND Stress MBF ≤ 1.82 mL/min/g',
    action: 'Non-severe CFC — comprehensive medical/lifestyle therapy without routine angiography',
    severity: 'grade1',
  },
  minimal: {
    id: 'minimal',
    color: '#f97316',
    textColor: '#0f172a',
    shortLabel: 'Minimal CFC',
    label: 'Minimally Reduced CFC (Risk Factors Only)',
    criteria: 'MFR < 2.90 AND Stress MBF < 2.17 mL/min/g',
    action: 'Risk factor optimization & preventive care',
    severity: 'grade1',
  },
  normal: {
    id: 'normal',
    color: '#b91c1c',
    textColor: '#ffffff',
    shortLabel: 'Normal CFC',
    label: 'Normal CFC (Healthy Young Volunteer Range)',
    criteria: 'MFR ≥ 2.90 OR Stress MBF ≥ 2.17 mL/min/g',
    action: 'Excellent coronary flow capacity — defer invasive testing',
    severity: 'normal',
  },
};

export const VASODILATOR_HR_CUTOFFS = {
  regadenoson: {
    label: 'Regadenoson',
    normalGt: 40,
    modMin: 15,
    meanDelta: '25 ± 11 bpm',
    severeRiskNote: 'Lowest quartile (<15% HR rise): 5-fold higher mortality vs highest quartile',
  },
  adenosine: {
    label: 'Adenosine',
    normalGt: 30,
    modMin: 10,
    meanDelta: '20 ± 10 bpm',
    severeRiskNote: 'Lowest tertile (<10% HR rise): 2.6-fold higher mortality vs highest tertile',
  },
  dipyridamole: {
    label: 'Dipyridamole',
    normalGt: 20,
    modMin: 7,
    meanDelta: '17 ± 11 bpm',
    severeRiskNote: 'Blunted HR response (<7% rise) predicts increased cardiac death',
  },
};

export const QC_ITEMS = [
  {
    id: 'ctacAligned',
    title: '1. PET–CT Attenuation Alignment',
    detail: 'Verify emission/transmission registration in axial, coronal, and sagittal fused displays (misregistration occurs in up to 1 in 4 scans).',
  },
  {
    id: 'roiPlaced',
    title: '2. LV Contours & Blood-Pool ROI',
    detail: 'Confirm myocardial contours & LA/LV basal blood-pool ROI match between rest and stress without wall contact or stomach/liver/lung spillover.',
  },
  {
    id: 'motionCorrected',
    title: '3. Dynamic Motion Review & Correction',
    detail: 'Inspect dynamic frames across both blood-pool first-pass and myocardial tissue phases; apply frame-by-frame motion correction before finalizing.',
  },
  {
    id: 'tacValid',
    title: '4. Time-Activity Curves (TAC) & Bolus Integrity',
    detail: 'Confirm zero baseline counts in frame 1, sharp single blood-pool peak (no double peak, extravasation, or 3D saturation), and RAC if using ¹³N-NH₃ / ¹⁸F-flurpiridaz.',
  },
  {
    id: 'fitValid',
    title: '5. Model Goodness-of-Fit & Polar Map Congruence',
    detail: 'Verify ACTIVITY and FLOW polar maps align, high R² / low normalized χ² (< 3), random residuals, and symmetric TBV spillover map.',
  },
];

// ============================================================================
// CORE CALCULATIONS
// ============================================================================

export function computeRpp(hr, sbp) {
  if (!posNum(hr) || !posNum(sbp)) return null;
  return Math.round(hr * sbp);
}

export function computeRppAdjustedRest(restMbf, restRpp, refRpp = 9000) {
  if (!posNum(restMbf) || !posNum(restRpp) || !posNum(refRpp)) return null;
  return round((restMbf / restRpp) * refRpp, 2);
}

export function classifyCFC(stressMbf, mfr) {
  if (!posNum(stressMbf) || !posNum(mfr)) return null;
  if (mfr <= 1.0 && stressMbf <= 0.83) return CFC_ZONES.steal;
  if (mfr <= 1.27 && stressMbf <= 0.83) return CFC_ZONES.severe;
  if (mfr <= 1.60 && stressMbf <= 1.09) return CFC_ZONES.moderate;
  if (mfr <= 2.38 && stressMbf <= 1.82) return CFC_ZONES.mild;
  if (mfr < 2.90 && stressMbf < 2.17) return CFC_ZONES.minimal;
  return CFC_ZONES.normal;
}

export function evaluateRefinePetPercentile(age, sex, globalMfr, knownCad = false) {
  if (!posNum(age) || (sex !== 'male' && sex !== 'female') || !posNum(globalMfr)) return null;
  const rows = REFINE_PET_PERCENTILES[sex];
  const extrapolated = age < 20 || age > 90;
  const clampedAge = Math.max(20, Math.min(90, age));

  let lo = rows[0];
  let hi = rows[rows.length - 1];
  for (let i = 0; i < rows.length - 1; i++) {
    if (clampedAge >= rows[i].age && clampedAge <= rows[i + 1].age) {
      lo = rows[i];
      hi = rows[i + 1];
      break;
    }
  }
  const t = hi.age === lo.age ? 0 : (clampedAge - lo.age) / (hi.age - lo.age);
  const lerp = (a, b) => round(a + t * (b - a), 2);
  const p25 = lerp(lo.p25, hi.p25);
  const p50 = lerp(lo.p50, hi.p50);
  const p75 = lerp(lo.p75, hi.p75);
  const p90 = lerp(lo.p90, hi.p90);

  let quartileKey = 'q4';
  let quartileLabel = '≥75th percentile';
  let status = 'normal';
  if (globalMfr >= p75) {
    quartileKey = 'q4';
    quartileLabel = '≥75th percentile';
    status = 'normal';
  } else if (globalMfr >= p50) {
    quartileKey = 'q3';
    quartileLabel = '50–75th percentile';
    status = 'normal';
  } else if (globalMfr >= p25) {
    quartileKey = 'q2';
    quartileLabel = '25–50th percentile';
    status = 'warn';
  } else {
    quartileKey = 'q1';
    quartileLabel = '<25th percentile';
    status = 'abnormal';
  }

  // Piecewise linear percentile estimate from conditional quantile curve
  let approxPct;
  if (globalMfr <= p25) {
    const slope = (p50 - p25) / 25;
    approxPct = slope > 0 ? 25 - (p25 - globalMfr) / slope : 10;
  } else if (globalMfr <= p50) {
    approxPct = 25 + ((globalMfr - p25) / Math.max(0.01, p50 - p25)) * 25;
  } else if (globalMfr <= p75) {
    approxPct = 50 + ((globalMfr - p50) / Math.max(0.01, p75 - p50)) * 25;
  } else if (globalMfr <= p90) {
    approxPct = 75 + ((globalMfr - p75) / Math.max(0.01, p90 - p75)) * 15;
  } else {
    const slope = (p90 - p75) / 15;
    approxPct = slope > 0 ? 90 + (globalMfr - p90) / slope : 95;
  }
  const approxPercentile = Math.max(1, Math.min(99, Math.round(approxPct)));

  const iqr = Math.max(0.2, p75 - p25);
  const visMin = p25 - iqr * 0.6;
  const visMax = p90 + Math.max(0.2, p90 - p75) * 0.4;
  const barPct = Math.max(3, Math.min(97, round(((globalMfr - visMin) / (visMax - visMin)) * 100, 1)));
  const markPct = (v) => Math.max(4, Math.min(96, round(((v - visMin) / (visMax - visMin)) * 100, 1)));

  const outcomes = REFINE_PET_PERCENTILES.quartileOutcomes[knownCad ? 'knownCad' : 'noKnownCad'][quartileKey];
  const preservedButLowPct = globalMfr > 2.0 && (quartileKey === 'q1' || quartileKey === 'q2');

  return {
    age: clampedAge,
    rawAge: age,
    extrapolated,
    sex,
    globalMfr,
    p25,
    p50,
    p75,
    p90,
    quartileKey,
    quartileLabel,
    status,
    approxPercentile,
    barPct,
    marks: { p25: markPct(p25), p50: markPct(p50), p75: markPct(p75), p90: markPct(p90) },
    outcomes,
    cohortLabel: knownCad ? 'Known CAD / Prior MI / EF ≤40% (Validation B)' : 'No Known CAD / EF >40% (Derivation)',
    preservedButLowPct,
  };
}

export function evaluateVasodilatorHR(stressor, restHR, stressHR) {
  const cfg = VASODILATOR_HR_CUTOFFS[stressor];
  if (!cfg || !posNum(restHR) || !posNum(stressHR)) return null;
  const deltaBpm = round(stressHR - restHR, 0);
  const pctChange = round(((stressHR - restHR) / restHR) * 100, 1);
  let status = 'normal';
  let category = 'Normal HR Response';
  if (pctChange > cfg.normalGt) {
    status = 'normal';
    category = `Normal HR Response (> +${cfg.normalGt}%)`;
  } else if (pctChange >= cfg.modMin) {
    status = 'warn';
    category = `Moderately Depressed (+${cfg.modMin}–${cfg.normalGt}%)`;
  } else {
    status = 'abnormal';
    category = `Severely Depressed (< +${cfg.modMin}%)`;
  }
  return {
    stressor,
    stressorLabel: cfg.label,
    restHR,
    stressHR,
    deltaBpm,
    pctChange,
    status,
    category,
    normalGt: cfg.normalGt,
    modMin: cfg.modMin,
    meanDelta: cfg.meanDelta,
    severeRiskNote: cfg.severeRiskNote,
  };
}

export function computeStressorDosing({
  stressor = 'regadenoson',
  weight = null,
  weightUnit = 'kg',
  tracer = 'rb82',
  flags = {},
} = {}) {
  const kg = posNum(weight) ? (weightUnit === 'lb' ? weight * 0.45359237 : weight) : null;
  const kgRounded = posNum(kg) ? round(kg, 1) : null;
  const warnings = [];
  const prepNotes = [];
  const contraindications = [];
  const cautions = [];

  let agentLabel = 'Regadenoson';
  let doseSummary = '0.4 mg (5 mL) fixed IV bolus over ~10 s (20–30 s may reduce hypotension) + 5 mL saline flush';
  let ivAccess = 'Single IV line adequate (≥18G–20G forearm preferred)';
  let tracerTiming = 'Activate Rb-82 infusion 55–80 s after start of bolus (peak arrival 70–95 s)';
  let redoseNote = 'If misadministered / infiltrated: wait 150 minutes (2.5 h) before re-dosing regadenoson.';
  let capped = false;
  let numericDose = '0.4 mg';

  if (stressor === 'adenosine') {
    agentLabel = 'Adenosine';
    ivAccess = 'Two IV lines (or dual-port Y-connector) required — do not interrupt infusion';
    tracerTiming = 'Inject tracer at midpoint: 2–3 min into 6-min infusion (continue 3 more min; 4-min alt: inject at 2 min)';
    redoseNote = 'Short half-life (<10 s); most adverse events resolve within 30 s of stopping infusion.';
    if (posNum(kg)) {
      const mgPerMin = round(0.14 * kg, 2);
      const total6 = round(mgPerMin * 6, 1);
      numericDose = `${mgPerMin} mg/min (${total6} mg total / 6 min)`;
      doseSummary = `140 µg/kg/min actual weight (no upper cap) = ${mgPerMin} mg/min × 6 min (${total6} mg total)`;
    } else {
      numericDose = '140 µg/kg/min (actual weight)';
      doseSummary = '140 µg/kg/min IV continuous pump infusion over 6 min (4-min alt); no upper weight cap';
    }
  } else if (stressor === 'dipyridamole') {
    agentLabel = 'Dipyridamole';
    ivAccess = 'Single IV line adequate (≥18G–20G forearm preferred)';
    tracerTiming = 'Inject tracer 3–5 min after infusion ends (7–9 min after start of 4-min infusion)';
    redoseNote = 'Hyperemia persists >50 min; aminophylline frequently needed for symptomatic reversal.';
    if (posNum(kg)) {
      const rawMg = 0.56 * kg;
      capped = kg >= 107;
      const finalMg = round(Math.min(60, rawMg), 1);
      numericDose = `${finalMg} mg IV over 4 min${capped ? ' (MAX CAP)' : ''}`;
      doseSummary = `0.56 mg/kg IV over 4 min = ${finalMg} mg${capped ? ' (capped at 60 mg max for ≥107 kg / 236 lb)' : ''}`;
    } else {
      numericDose = '0.56 mg/kg (max 60 mg)';
      doseSummary = '0.56 mg/kg IV over 4 min (capped at 60 mg max at ≥107 kg / 236 lb)';
    }
  } else if (stressor === 'dobutamine') {
    agentLabel = 'Dobutamine (± Atropine)';
    ivAccess = 'Two IV lines required';
    tracerTiming = 'Inject tracer once >85% MPHR achieved; continue dobutamine 1–2 min post-injection';
    redoseNote = 'Hold β-blockers 4–5 half-lives unless clinically unsafe. Optional atropine 0.25–0.5 mg IV (max 2 mg).';
    if (posNum(kg)) {
      const lo = round(0.005 * kg, 2);
      const hi = round(0.04 * kg, 2);
      numericDose = `${lo}–${hi} mg/min`;
      doseSummary = `Stepwise 5 → 10 → 20 → 30 → 40 µg/kg/min q2–3 min (${lo} to ${hi} mg/min actual weight; no cap)`;
    } else {
      numericDose = '5–40 µg/kg/min';
      doseSummary = 'Stepwise 5 or 10 → 20 → 30 → 40 µg/kg/min q2–3 min (± atropine 0.25–2 mg) to >85% MPHR';
    }
  } else if (tracer === 'n13' || tracer === 'f18_flurpiridaz' || tracer === 'o15') {
    tracerTiming = 'Inject tracer 55–80 s after start of regadenoson bolus (consistent stopwatch timing; peak arrival 70–95 s)';
  }

  let tracerDoseInfo = TRACER_SPECS[tracer]?.typicalDose || '';
  if (isNum(weight) && weight <= 0) {
    cautions.push('Body weight must be > 0 (ignored; showing standard per-kg dosing).');
  }
  if (tracer === 'rb82' && posNum(kg)) {
    const mciLo = round(0.27 * kg, 1);
    const mciHi = round(0.81 * kg, 1);
    const mbqLo = Math.round(10 * kg);
    const mbqHi = Math.round(30 * kg);
    const expMbq = Math.round((kg * kg) / 10);
    const expMci = round(expMbq / 37, 1);
    if (kg > 140) {
      cautions.push('Body weight > 140 kg: exponential Rb-82 dosing may exceed generator activity or 3D detector count-rate limits — verify dead-time ceiling.');
    }
    tracerDoseInfo = `Weight-based: ${mciLo}–${mciHi} mCi (${mbqLo}–${mbqHi} MBq) per scan · Exponential alt: ~${expMci} mCi (${expMbq} MBq; caution >140 kg). Digital PET typically 10–20 mCi; 3D lutetium 25–30 mCi. Always follow with ≥30 mL saline chase.`;
  } else if (tracer === 'f18_flurpiridaz') {
    tracerDoseInfo = 'Rest: 2.5–3.0 mCi (92.5–111 MBq) · Pharm stress: 6.0–6.5 mCi (222–241 MBq), ≥30 min post-rest · Exercise stress: 9.0–9.5 mCi (333–352 MBq), ≥60 min post-rest (no conventional MBF).';
  }

  // Safety & Contraindication Evaluation (2026 ASNC Stress Testing Guideline Tables 3–4 & Special Considerations)
  const isVasodilator = stressor !== 'dobutamine';

  if (flags.activeSeizure6m) {
    if (stressor === 'regadenoson' || stressor === 'adenosine') {
      contraindications.push(`Active seizure within 6 months (NEW 2026 ASNC contraindication): Avoid ${agentLabel}. Consider Dobutamine or cautious Dipyridamole. Avoid regadenoson/adenosine for 3 months after large hemorrhagic CVA.`);
    } else if (stressor === 'dipyridamole') {
      cautions.push('Active seizure within 6 months: Dipyridamole carries cautionary status (Table 4); weigh Dobutamine alternative and avoid aminophylline reversal.');
    }
  }
  if (flags.activeWheezing && isVasodilator) {
    contraindications.push(`Active bronchospasm / wheezing: All vasodilators contraindicated. Defer test or use Dobutamine. (In stable asthma/COPD without wheezing, Regadenoson is preferred.)`);
  }
  if (flags.oralDipyridamole48h) {
    if (stressor === 'regadenoson' || stressor === 'adenosine') {
      contraindications.push(`Oral dipyridamole within 48 h: Hold ≥48 h before ${agentLabel} (potentiated adverse effects). IV dipyridamole stress IS safe without stopping oral dipyridamole.`);
    } else if (stressor === 'dipyridamole') {
      prepNotes.push('Oral dipyridamole active: IV dipyridamole stress remains safe and efficacious without holding oral therapy.');
    }
  }
  if (flags.caffeine12h && isVasodilator) {
    contraindications.push('Caffeine / methylxanthines within 12 h: Minimum required abstinence NOT met (2026 ASNC). Expect blunted hyperemia / nondiagnostic MFR — reschedule or consider Dobutamine.');
  } else if (flags.caffeine24h && isVasodilator) {
    cautions.push('Caffeine within 12–24 h: Below recommended 24-h abstinence (2026 ASNC Table 4 caution). Caffeine-blunted MFR may mimic CMD or produce false negatives.');
  }
  if (flags.avBlockMobitz2 && isVasodilator) {
    contraindications.push(`2nd-degree Mobitz II / 3rd-degree AV block without pacemaker: ${agentLabel} contraindicated (high-grade AV block risk: adenosine 5.2% vs regadenoson 0.05%).`);
  }
  if (flags.heartTransplant) {
    if (stressor === 'adenosine') {
      contraindications.push('Heart Transplant (OHT): AVOID Adenosine — 44% vs 4% AV block due to denervated nodal hypersensitivity! Prefer Regadenoson, Dobutamine, or Exercise.');
    } else {
      prepNotes.push('Heart Transplant (OHT): ISHLT Class IIa indication for PET MBF CAV surveillance. Keep same tracer & stressor for serial comparisons.');
    }
  }
  if (flags.esld) {
    warnings.push('ESLD / Liver Transplant: Delayed caffeine clearance — 33.3% still have serum caffeine ≥1 mg/L after 7 days (Kitkungvan 2024). Recommend 1-week caffeine hold or Dobutamine stress.');
  }
  if (flags.ppiUse && tracer === 'rb82') {
    prepNotes.push('PPI + Rb-82 PET: Discontinue PPIs 3–5 days before scan (substitute H₂ blocker) to prevent gastric-wall spillover onto inferior wall. Drinking water does NOT remove PPI-induced uptake.');
  }
  if (flags.lbbbPaced) {
    if (stressor === 'dobutamine') {
      cautions.push('LBBB / Ventricular-Paced Rhythm: Avoid Dobutamine & exercise (septal artifacts). Vasodilator PET without exercise is strongly preferred.');
    } else {
      prepNotes.push('LBBB / Ventricular-Paced Rhythm: Vasodilator PET without exercise is the preferred modality (minimizes septal artifacts).');
    }
  }
  if (flags.coronaryAnomaly && isVasodilator) {
    cautions.push('Anomalous Coronary Artery (AAOCA) / Myocardial Bridging: Vasodilators are NOT recommended (dynamic compression requires increased contractility). Prefer Exercise (¹⁸F-Flurpiridaz / ¹³N-NH₃) or Dobutamine.');
  }

  // Reversal Regimen
  let reversal;
  if (stressor === 'dobutamine') {
    reversal = {
      primary: 'Metoprolol 5 mg IV push OR Esmolol 0.5 mg/kg IV over 1 min',
      secondary: 'SL nitroglycerin 0.4 mg if persistent ischemia (caution with dynamic LVOT/mid-cavitary obstruction).',
      timing: 'Stop infusion immediately for severe AE, hypotension, or sustained arrhythmia.',
      seizureAlert: false,
    };
  } else if (flags.activeSeizure6m) {
    reversal = {
      primary: 'IV Caffeine 60 mg diluted in 25 mL D5W over 3–5 min (repeat 30–60 mg if needed)',
      secondary: 'If active seizure: IV Lorazepam 2 mg first-line + IV Caffeine for vasodilator reversal.',
      timing: 'DO NOT give aminophylline or theophylline — they lower the seizure threshold and prolong seizures!',
      seizureAlert: true,
    };
  } else {
    reversal = {
      primary: 'Aminophylline 50–125 mg slow IV over 30 s (max 250 mg total)',
      secondary: 'Alternatives: Theophylline 40–75 mg slow IV over 1 min, OR IV Caffeine 60 mg in 25 mL D5W over 3–5 min (oral caffeine 60–160 mg for mild symptoms).',
      timing: 'Any time for severe/life-threatening AE. For non-life-threatening AE, wait ≥1 min post-tracer injection so hyperemia is preserved. Avoid aminophylline if seizure occurs (use IV Lorazepam 2 mg + IV Caffeine).',
      seizureAlert: false,
    };
  }

  const overallStatus = contraindications.length > 0 ? 'abnormal' : (cautions.length > 0 || warnings.length > 0 ? 'warn' : 'normal');

  return {
    stressor,
    agentLabel,
    weightKg: kgRounded,
    numericDose,
    doseSummary,
    capped,
    ivAccess,
    tracerTiming,
    redoseNote,
    tracerDoseInfo,
    reversal,
    contraindications,
    cautions,
    warnings,
    prepNotes,
    overallStatus,
    stdPrep: [
      'Fast ≥3 hours prior to testing (sips of water permitted; light meal allowed for diabetes).',
      'Abstain from caffeine/methylxanthines ≥24 h recommended (minimum 12 h required), including decaf coffee/tea & supplements.',
      'No nicotine/smoking for 5–10 h (conservative; 4–12 h across guidelines).',
      'For initial CAD diagnosis: consider holding antianginals 4–5 half-lives (continue if evaluating known CAD on therapy).',
    ],
  };
}

export function evaluateQcChecklist(qcState = {}, tracer = 'rb82') {
  const vals = QC_ITEMS.map((item) => ({
    ...item,
    status: qcState[item.id] || 'pass',
  }));
  const fails = vals.filter((v) => v.status === 'fail');
  const cautions = vals.filter((v) => v.status === 'caution');
  const unchecked = vals.filter((v) => v.status === 'unchecked');
  const tracerSpec = TRACER_SPECS[tracer] || TRACER_SPECS.rb82;

  if (fails.length > 0) {
    return {
      status: 'fail',
      label: 'QC Failed — Do Not Report MBF',
      summary: `${fails.length} failed QC check(s): ${fails.map((f) => f.title).join('; ')}. Attempt correction and re-process; if uncorrectable, omit quantitative MBF/MFR from the clinical report.`,
      items: vals,
      tracerHint: tracerSpec.racRequired ? `Reminder: ${tracerSpec.shortLabel} requires Residual Activity Correction (RAC) before stress injection.` : `Reminder: Watch ${tracerSpec.spilloverOrgan.toLowerCase()} spillover on ${tracerSpec.shortLabel} studies.`,
    };
  }
  if (cautions.length > 0 || unchecked.length > 0) {
    return {
      status: 'caution',
      label: 'QC Caution — Interpret Carefully',
      summary: `${cautions.length ? `${cautions.length} caution(s)` : ''}${cautions.length && unchecked.length ? ', ' : ''}${unchecked.length ? `${unchecked.length} unchecked` : ''}. Verify alignment, ROI contours, and TACs carefully before finalizing quantitative MBF.`,
      items: vals,
      tracerHint: tracerSpec.racRequired ? `Reminder: ${tracerSpec.shortLabel} requires Residual Activity Correction (RAC) before stress injection.` : `Reminder: Watch ${tracerSpec.spilloverOrgan.toLowerCase()} spillover on ${tracerSpec.shortLabel} studies.`,
    };
  }
  return {
    status: 'pass',
    label: 'QC Passed — Ready for MBF Interpretation',
    summary: 'All 5 mandatory QC checks passed (PET–CT alignment, ROIs, motion correction, TAC/bolus integrity, and model fit).',
    items: vals,
    tracerHint: tracerSpec.racRequired ? `Reminder: Confirm ${tracerSpec.shortLabel} Residual Activity Correction (RAC) was applied prior to stress injection.` : `Reminder: Watch ${tracerSpec.spilloverOrgan.toLowerCase()} spillover on ${tracerSpec.shortLabel} studies.`,
  };
}

// ============================================================================
// SMART QUICK-PASTE PARSER (Shorthand & Workstation Tables)
// ============================================================================

export function parseMbfQuickPaste(rawText = '') {
  const text = String(rawText || '').trim();
  if (!text) return { fields: {}, matched: [] };
  const cleanText = text.replace(/(\d),(\d{3})(?!\d)/g, '$1$2');
  const fields = {};
  const matched = [];
  const grab = (re) => cleanText.match(re);

  // Demographics
  const ageSexRe = /\b(\d{2,3})\s*(?:y(?:\/o|o|rs?)?\s*)?(male|female|m|f)\b/gi;
  let mAs;
  while ((mAs = ageSexRe.exec(cleanText)) !== null) {
    const a = Number(mAs[1]);
    if (a < 18 || a > 115) continue;
    const prefix = cleanText.slice(Math.max(0, mAs.index - 18), mAs.index);
    if (/\b(?:tid|sss|sds|cac|cacs|ef|lvef|hr|bp|mfr|mbfr|cfr|rest|stress)\s*[:=]?\s*$/i.test(prefix)) continue;
    fields.age = a;
    fields.sex = mAs[2].toLowerCase().startsWith('f') ? 'female' : 'male';
    matched.push(`${a}${fields.sex === 'female' ? 'F' : 'M'}`);
    break;
  }
  if (fields.age === undefined) {
    const mAge = grab(/\bage\s*[:=]?\s*(\d{2,3})\b/i);
    if (mAge) {
      const a = Number(mAge[1]);
      if (a >= 18 && a <= 115) {
        fields.age = a;
        matched.push(`Age ${a}`);
      }
    }
  }
  if (fields.sex === undefined) {
    const mSex = grab(/\b(female|woman|male|man)\b/i);
    if (mSex) {
      fields.sex = /f|woman/i.test(mSex[1]) ? 'female' : 'male';
      matched.push(fields.sex === 'female' ? 'Female' : 'Male');
    }
  }

  // Tracer / Software / Stressor
  if (/\b(?:rb[\s-]?82|82\s*rb|rubidium)\b/i.test(cleanText)) {
    fields.tracer = 'rb82'; matched.push('Rb-82');
  } else if (/\b(?:n[\s-]?13|13\s*n|ammonia|nh3)\b/i.test(cleanText)) {
    fields.tracer = 'n13'; matched.push('N-13 NH₃');
  } else if (/\b(?:o[\s-]?15|15\s*o|h2o|oxygen[\s-]?15)\b|\b(?:o[\s-]?15|15\s*o)[\s-]+water\b/i.test(cleanText)) {
    fields.tracer = 'o15'; matched.push('O-15 H₂O');
  } else if (/\b(?:flurpiridaz|f[\s-]?18[\s-]*flurp|18\s*f[\s-]*flurp)\b/i.test(cleanText)) {
    fields.tracer = 'f18_flurpiridaz'; matched.push('¹⁸F-Flurpiridaz');
  }

  if (/\b4\s*dm\b|corridor/i.test(cleanText)) { fields.software = '4dm'; matched.push('4DM'); }
  else if (/\bqpet\b|cedars/i.test(cleanText)) { fields.software = 'qpet'; matched.push('QPET'); }
  else if (/\bectb?\b|syntermed|emory/i.test(cleanText)) { fields.software = 'ectb'; matched.push('ECTb'); }
  else if (/\bsyngo\b/i.test(cleanText)) { fields.software = 'syngo'; matched.push('Syngo.MBF'); }
  else if (/\bheartsee\b/i.test(cleanText)) { fields.software = 'heartsee'; matched.push('HeartSee'); }

  if (/\b(?:regadenoson|lexiscan)\b/i.test(cleanText)) { fields.stressor = 'regadenoson'; matched.push('Regadenoson'); }
  else if (/\baden(?:osine|oscan)\b/i.test(cleanText)) { fields.stressor = 'adenosine'; matched.push('Adenosine'); }
  else if (/\b(?:dipyridamole|persantine)\b/i.test(cleanText)) { fields.stressor = 'dipyridamole'; matched.push('Dipyridamole'); }
  else if (/\bdobutamine\b/i.test(cleanText)) { fields.stressor = 'dobutamine'; matched.push('Dobutamine'); }

  // Split tabular text on newlines, semicolons, and pipe boundaries before region/header labels
  const rawSegments = cleanText.split(/\r?\n|\s*;\s*|\s*\|\s*(?=(?:global|tot(?:al)?|lv(?:\s+global)?|whole\s*lv|myocardium|myo|lad|lcx|cx|circumflex|rca|worst(?:\s*seg)?|min\s*seg)\b|(?:stress\b[^|]{0,25}\brest\b|rest\b[^|]{0,25}\bstress\b))/i);
  const segments = rawSegments.map((s) => s.replace(/\|/g, ' ').replace(/\s{2,}/g, ' ').trim()).filter(Boolean);

  // Detect column header order from lines containing both distinct "stress" and "rest" without HR/BP/EF or inline numeric flow values
  let stressFirstTable = false;
  let restFirstTable = false;
  let headerScore = 0;
  for (const seg of segments) {
    if (/\b(?:hr|bp|sbp|dbp|ef|lvef)\b/i.test(seg)) continue;
    if (/\b(?:rest|stress)\s*(?:mbf|flow)?\s*[:=]?\s*\d/i.test(seg)) continue;
    const hm = seg.match(/\b(stress|rest)\b[^\r\n]{0,60}\b(rest|stress)\b/i);
    if (!hm || hm[1].toLowerCase() === hm[2].toLowerCase()) continue;
    const hasReserve = /\b(?:mbfr|mfr|cfr|reserve|ratio)\b/i.test(seg);
    const score = hasReserve ? 2 : 1;
    if (score > headerScore) {
      headerScore = score;
      stressFirstTable = hm[1].toLowerCase() === 'stress';
      restFirstTable = hm[1].toLowerCase() === 'rest';
    }
  }

  const regionDefs = [
    { key: 'global', label: 'Global', re: /\b(?:global|tot(?:al)?|lv(?:\s+global)?|whole\s*lv|myocardium|myo)\b/i },
    { key: 'lad', label: 'LAD', re: /\blad\b/i },
    { key: 'lcx', label: 'LCx', re: /\b(?:lcx|cx|circumflex)\b/i },
    { key: 'rca', label: 'RCA', re: /\brca\b/i },
    { key: 'worstSeg', label: 'Worst Seg', re: /\b(?:worst(?:\s*seg(?:ment)?)?|min(?:imum)?\s*seg(?:ment)?|seg(?:ment)?\s*min)\b/i },
  ];
  const anyRegionRe = /\b(?:global|tot(?:al)?|lv(?:\s+global)?|whole\s*lv|myocardium|myo|lad|lcx|cx|circumflex|rca|worst(?:\s*seg(?:ment)?)?|min(?:imum)?\s*seg(?:ment)?|seg(?:ment)?\s*min)\b/gi;

  // 1) Segment/line-by-line table parsing scoped strictly to each region's slice on the line
  const parsedRegions = new Set();
  for (const line of segments) {
    for (const reg of regionDefs) {
      if (parsedRegions.has(reg.key)) continue;
      const mReg = reg.re.exec(line);
      if (!mReg) continue;
      // Slice from this region label up to the start of the next region label on the same line
      let sliceEnd = line.length;
      anyRegionRe.lastIndex = mReg.index + mReg[0].length;
      const mNext = anyRegionRe.exec(line);
      if (mNext) sliceEnd = mNext.index;
      const segSlice = line.slice(mReg.index, sliceEnd);
      const afterLabel = segSlice.slice(mReg[0].length);

      // Check labeled values inside this region's slice first
      const mRest = afterLabel.match(/\brest(?:\s*(?:mbf|flow))?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
      const mStress = afterLabel.match(/\bstress(?:\s*(?:mbf|flow))?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
      const mMfr = afterLabel.match(/\b(?:mbfr|mfr|cfr|reserve)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
      if (mRest || mStress || mMfr) {
        const rVal = mRest ? Number(mRest[1]) : null;
        const sVal = mStress ? Number(mStress[1]) : null;
        const mVal = mMfr ? Number(mMfr[1]) : null;
        if (rVal !== null && rVal > 0 && rVal <= 10) fields[`${reg.key}Rest`] = rVal;
        if (sVal !== null && sVal > 0 && sVal <= 10) fields[`${reg.key}Stress`] = sVal;
        if (mVal !== null && mVal > 0 && mVal <= 10) fields[`${reg.key}MfrOverride`] = mVal;
        if (fields[`${reg.key}Rest`] !== undefined || fields[`${reg.key}Stress`] !== undefined || fields[`${reg.key}MfrOverride`] !== undefined) {
          parsedRegions.add(reg.key);
          matched.push(`${reg.label} ${[fields[`${reg.key}Rest`] !== undefined ? `R ${fields[`${reg.key}Rest`]}` : '', fields[`${reg.key}Stress`] !== undefined ? `S ${fields[`${reg.key}Stress`]}` : '', fields[`${reg.key}MfrOverride`] !== undefined ? `MFR ${fields[`${reg.key}MfrOverride`]}` : ''].filter(Boolean).join('/')}`);
        }
        continue;
      }
      // Check slash shorthand like "LAD 0.71/1.12"
      const mSlash = afterLabel.match(/(?:^|[\s:=])(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+(?:\.\d+)?))?/);
      if (mSlash && !/\b(?:bp|hr)\b/i.test(segSlice)) {
        const n1 = Number(mSlash[1]);
        const n2 = Number(mSlash[2]);
        const n3 = mSlash[3] !== undefined ? Number(mSlash[3]) : null;
        if (n1 > 0 && n1 <= 10 && n2 > 0 && n2 <= 10) {
          if (stressFirstTable) {
            fields[`${reg.key}Stress`] = n1;
            fields[`${reg.key}Rest`] = n2;
          } else {
            fields[`${reg.key}Rest`] = n1;
            fields[`${reg.key}Stress`] = n2;
          }
          if (n3 !== null && n3 > 0 && n3 <= 10) fields[`${reg.key}MfrOverride`] = n3;
          parsedRegions.add(reg.key);
          matched.push(`${reg.label} ${n1}/${n2}${n3 !== null && n3 > 0 && n3 <= 10 ? `/${n3}` : ''}`);
          continue;
        }
      }
      // Check 2-3 tabular numeric columns after label
      const mRow = segSlice.match(new RegExp(`^\\s*(?:${reg.re.source.replace(/^\\b|\\b$/g, '')})\\b[^\\d\\n]{0,12}(\\d+(?:\\.\\d+)?)\\s+(\\d+(?:\\.\\d+)?)(?:\\s+(\\d+(?:\\.\\d+)?))?`, 'i'));
      if (mRow) {
        const a = Number(mRow[1]);
        const b = Number(mRow[2]);
        const c = mRow[3] !== undefined ? Number(mRow[3]) : null;
        if (a > 0 && a <= 10 && b > 0 && b <= 10 && (c === null || (c > 0 && c <= 10))) {
          if (stressFirstTable) {
            fields[`${reg.key}Stress`] = a;
            fields[`${reg.key}Rest`] = b;
          } else if (restFirstTable) {
            fields[`${reg.key}Rest`] = a;
            fields[`${reg.key}Stress`] = b;
          } else if (c !== null && c > 0.2) {
            // Heuristic when column header missing: check which order produces c ≈ stress/rest
            const ratioAB = b > 0 ? Math.abs(a / b - c) : 99;
            const ratioBA = a > 0 ? Math.abs(b / a - c) : 99;
            if (ratioAB + 0.08 < ratioBA) {
              fields[`${reg.key}Stress`] = a;
              fields[`${reg.key}Rest`] = b;
            } else {
              fields[`${reg.key}Rest`] = a;
              fields[`${reg.key}Stress`] = b;
            }
          } else {
            fields[`${reg.key}Rest`] = a;
            fields[`${reg.key}Stress`] = b;
          }
          if (c !== null) fields[`${reg.key}MfrOverride`] = c;
          parsedRegions.add(reg.key);
          matched.push(`${reg.label} ${fields[`${reg.key}Rest`]}/${fields[`${reg.key}Stress`]}${c !== null ? ` (${c})` : ''}`);
        }
      }
    }
  }

  // 2) Single-line inline fallback (e.g. "Global Rest 0.76, Stress 1.18, MFR 1.56" or bare "Rest 0.76 Stress 1.18")
  if (!parsedRegions.has('global')) {
    const mGlobalBlk = grab(/\b(?:global|tot(?:al)?|lv(?:\s+global)?|whole\s*lv|myocardium|myo)\b([^;\n]{0,65})/i);
    const searchGlobal = mGlobalBlk ? mGlobalBlk[1] : cleanText;
    const gr = searchGlobal.match(/\brest(?:\s*(?:mbf|flow))?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    const gs = searchGlobal.match(/\bstress(?:\s*(?:mbf|flow))?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    const gm = searchGlobal.match(/\b(?:mbfr|mfr|cfr)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    const gSlash = mGlobalBlk ? mGlobalBlk[1].match(/\b(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\b/) : null;
    if (gr || gs || gm) {
      const rVal = gr ? Number(gr[1]) : null;
      const sVal = gs ? Number(gs[1]) : null;
      const mVal = gm ? Number(gm[1]) : null;
      if (rVal !== null && rVal > 0 && rVal <= 10) fields.globalRest = rVal;
      if (sVal !== null && sVal > 0 && sVal <= 10) fields.globalStress = sVal;
      if (mVal !== null && mVal > 0 && mVal <= 10) fields.globalMfrOverride = mVal;
      if (fields.globalRest !== undefined || fields.globalStress !== undefined || fields.globalMfrOverride !== undefined) {
        parsedRegions.add('global');
        matched.push(`Global ${[fields.globalRest !== undefined ? `R ${fields.globalRest}` : '', fields.globalStress !== undefined ? `S ${fields.globalStress}` : '', fields.globalMfrOverride !== undefined ? `MFR ${fields.globalMfrOverride}` : ''].filter(Boolean).join('/')}`);
      }
    } else if (gSlash && Number(gSlash[1]) > 0 && Number(gSlash[1]) <= 10 && Number(gSlash[2]) > 0 && Number(gSlash[2]) <= 10) {
      fields.globalRest = Number(gSlash[1]);
      fields.globalStress = Number(gSlash[2]);
      parsedRegions.add('global');
      matched.push(`Global ${fields.globalRest}/${fields.globalStress}`);
    }
  }
  for (const reg of regionDefs.slice(1)) {
    if (parsedRegions.has(reg.key)) continue;
    const mInline = cleanText.match(new RegExp(`(?:${reg.re.source})\\s*[:=]?\\s*(\\d+(?:\\.\\d+)?)\\s*\\/\\s*(\\d+(?:\\.\\d+)?)(?:\\s*\\/\\s*(\\d+(?:\\.\\d+)?))?`, 'i'));
    if (mInline && Number(mInline[1]) > 0 && Number(mInline[1]) <= 10 && Number(mInline[2]) > 0 && Number(mInline[2]) <= 10) {
      fields[`${reg.key}Rest`] = Number(mInline[1]);
      fields[`${reg.key}Stress`] = Number(mInline[2]);
      if (mInline[3] !== undefined && Number(mInline[3]) > 0 && Number(mInline[3]) <= 10) fields[`${reg.key}MfrOverride`] = Number(mInline[3]);
      matched.push(`${reg.label} ${mInline[1]}/${mInline[2]}`);
      continue;
    }
    const mInlinePair = cleanText.match(new RegExp(`(?:${reg.re.source})([^;\\n]{0,45})`, 'i'));
    if (mInlinePair) {
      const sub = mInlinePair[1];
      const lr = sub.match(/\brest(?:\s*(?:mbf|flow))?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
      const ls = sub.match(/\bstress(?:\s*(?:mbf|flow))?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
      const lm = sub.match(/\b(?:mbfr|mfr|cfr)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
      if (lr || ls || lm) {
        if (lr && Number(lr[1]) > 0 && Number(lr[1]) <= 10) fields[`${reg.key}Rest`] = Number(lr[1]);
        if (ls && Number(ls[1]) > 0 && Number(ls[1]) <= 10) fields[`${reg.key}Stress`] = Number(ls[1]);
        if (lm && Number(lm[1]) > 0 && Number(lm[1]) <= 10) fields[`${reg.key}MfrOverride`] = Number(lm[1]);
        if (fields[`${reg.key}Rest`] !== undefined || fields[`${reg.key}Stress`] !== undefined || fields[`${reg.key}MfrOverride`] !== undefined) {
          matched.push(`${reg.label} ${[fields[`${reg.key}Rest`] !== undefined ? `R ${fields[`${reg.key}Rest`]}` : '', fields[`${reg.key}Stress`] !== undefined ? `S ${fields[`${reg.key}Stress`]}` : '', fields[`${reg.key}MfrOverride`] !== undefined ? `MFR ${fields[`${reg.key}MfrOverride`]}` : ''].filter(Boolean).join('/')}`);
          continue;
        }
      }
    }
    const mInlineLbl = cleanText.match(new RegExp(`(?:${reg.re.source})\\s*[:=]?\\s*(?:mbfr|mfr|cfr)\\s*[:=]?\\s*(\\d+(?:\\.\\d+)?)`, 'i'));
    if (mInlineLbl && Number(mInlineLbl[1]) > 0 && Number(mInlineLbl[1]) <= 10) {
      fields[`${reg.key}MfrOverride`] = Number(mInlineLbl[1]);
      matched.push(`${reg.label} MFR ${mInlineLbl[1]}`);
    }
  }

  // Hemodynamics
  const mRestHR = grab(/\brest(?:ing)?\s*hr\s*[:=]?\s*(\d{2,3})\b/i);
  if (mRestHR) { fields.restHR = Number(mRestHR[1]); matched.push(`Rest HR ${fields.restHR}`); }
  const mStressHR = grab(/\b(?:stress|peak)\s*hr\s*[:=]?\s*(\d{2,3})\b/i);
  if (mStressHR) { fields.stressHR = Number(mStressHR[1]); matched.push(`Stress HR ${fields.stressHR}`); }
  const mRestBP = grab(/\brest(?:ing)?\s*bp\s*[:=]?\s*(\d{2,3})\s*\/\s*(\d{2,3})\b/i);
  if (mRestBP) { fields.restSBP = Number(mRestBP[1]); matched.push(`Rest SBP ${fields.restSBP}`); }
  else {
    const mRestSbp = grab(/\brest(?:ing)?\s*sbp\s*[:=]?\s*(\d{2,3})\b/i);
    if (mRestSbp) { fields.restSBP = Number(mRestSbp[1]); matched.push(`Rest SBP ${fields.restSBP}`); }
  }
  const mStressBP = grab(/\b(?:stress|peak)\s*bp\s*[:=]?\s*(\d{2,3})\s*\/\s*(\d{2,3})\b/i);
  if (mStressBP) { fields.stressSBP = Number(mStressBP[1]); matched.push(`Stress SBP ${fields.stressSBP}`); }
  else {
    const mStressSbp = grab(/\b(?:stress|peak)\s*sbp\s*[:=]?\s*(\d{2,3})\b/i);
    if (mStressSbp) { fields.stressSBP = Number(mStressSbp[1]); matched.push(`Stress SBP ${fields.stressSBP}`); }
  }

  // LVEF (supports "LVEF 60->56", "EF 60% → 54%", or separate Rest/Stress EF)
  const mEfArrow = grab(/\b(?:lv)?ef\s*[:=]?\s*(\d{2}(?:\.\d+)?)\s*%?\s*(?:->|→|to|-)\s*(\d{2}(?:\.\d+)?)\s*%?/i);
  if (mEfArrow) {
    fields.restLvef = Number(mEfArrow[1]);
    fields.stressLvef = Number(mEfArrow[2]);
    matched.push(`LVEF ${fields.restLvef}→${fields.stressLvef}%`);
  } else {
    const mRestEf = grab(/\brest(?:ing)?\s*(?:lv)?ef\s*[:=]?\s*(\d{2}(?:\.\d+)?)\s*%?/i);
    if (mRestEf) { fields.restLvef = Number(mRestEf[1]); matched.push(`Rest EF ${fields.restLvef}%`); }
    const mStrEf = grab(/\b(?:stress|peak)\s*(?:lv)?ef\s*[:=]?\s*(\d{2}(?:\.\d+)?)\s*%?/i);
    if (mStrEf) { fields.stressLvef = Number(mStrEf[1]); matched.push(`Stress EF ${fields.stressLvef}%`); }
  }

  // Ancillary: CACS, TID, SSS/SDS, Perfusion, Splenic switch-off
  const mCac = grab(/\b(?:cacs?(?:\s*score)?|agatston|calcium\s*score)\s*[:=]?\s*(\d{1,5}(?:\.\d+)?)/i);
  if (mCac) { fields.cacs = Number(mCac[1]); matched.push(`CACS ${fields.cacs}`); }
  const mTid = grab(/\btid\s*(?:ratio)?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mTid) {
    fields.tidRatio = Number(mTid[1]);
    if (fields.tidRatio >= 1.13) fields.tidPresent = true;
    matched.push(`TID ${fields.tidRatio}`);
  }
  const mSss = grab(/\bsss\s*[:=]?\s*(\d{1,2})\b/i);
  if (mSss) { fields.sss = Number(mSss[1]); matched.push(`SSS ${fields.sss}`); }
  const mSds = grab(/\bsds\s*[:=]?\s*(\d{1,2})\b/i);
  if (mSds) { fields.sds = Number(mSds[1]); matched.push(`SDS ${fields.sds}`); }

  if (/\b(?:normal\s+(?:myocardial\s+)?perfusion|normal\s+mpi|no\s+perfusion\s+defect)\b/i.test(cleanText)) {
    fields.perfusionDefect = 'none'; matched.push('Normal MPI');
  } else if (/\b(?:multivessel|multi-vessel|2-vessel|3-vessel)\s*(?:rev(?:ersible)?\s*)?(?:perfusion\s*)?defect\b/i.test(cleanText)) {
    fields.perfusionDefect = 'multi_rev'; matched.push('Multivessel Defect');
  } else {
    const mSingle = grab(/\b(?:single[\s-]?vessel|1[\s-]?vessel|focal)\s*(?:(lad|lcx|cx|rca)\s+)?(?:rev(?:ersible)?\s*)?(?:(lad|lcx|cx|rca)\s+)?(?:perfusion\s*)?defect(?:\s+(?:in\s+(?:the\s+)?)?(lad|lcx|cx|rca))?\b/i);
    if (mSingle) {
      fields.perfusionDefect = 'single_rev';
      const terr = (mSingle[1] || mSingle[2] || mSingle[3] || '').toLowerCase();
      if (terr) fields.defectTerritory = terr === 'cx' ? 'lcx' : terr;
      matched.push(`1-Vessel Defect${fields.defectTerritory ? ` (${fields.defectTerritory.toUpperCase()})` : ''}`);
    } else {
      const mFixed = grab(/\b(?:fixed\s+(?:(lad|lcx|cx|rca)\s+)?(?:perfusion\s+)?defect(?:\s+(?:in\s+(?:the\s+)?)?(lad|lcx|cx|rca))?|transmural\s+scar)\b/i);
      if (mFixed) {
        fields.perfusionDefect = 'fixed';
        const terr = (mFixed[1] || mFixed[2] || '').toLowerCase();
        if (terr) fields.defectTerritory = terr === 'cx' ? 'lcx' : terr;
        matched.push(`Fixed Defect / Scar${fields.defectTerritory ? ` (${fields.defectTerritory.toUpperCase()})` : ''}`);
      }
    }
  }

  if (/\b(?:no|absent|lack\s+of)\s+splenic\s+switch[\s-]?off\b/i.test(cleanText)) {
    fields.splenicSwitchOff = 'absent'; matched.push('Splenic Switch-Off Absent');
  } else if (/\bsplenic\s+switch[\s-]?off\s*(?:present|positive|\+)\b/i.test(cleanText)) {
    fields.splenicSwitchOff = 'present'; matched.push('Splenic Switch-Off Present');
  }

  return { fields, matched };
}

// ============================================================================
// MAIN INTEGRATED MBF / MFR ENGINE
// ============================================================================

export function gradeMyocardialBloodFlow(input = {}) {
  const tracer = TRACER_SPECS[input.tracer] ? input.tracer : 'rb82';
  const tracerSpec = TRACER_SPECS[tracer];
  const software = input.software || '4dm';
  const stressor = input.stressor || 'regadenoson';
  const clinicalContext = input.clinicalContext || 'no_known_cad';
  const rppMode = input.rppMode || 'uncorrected';
  const qcStatus = input.qcStatus || 'pass';
  const reportStyle = input.reportStyle || 'full';
  const symptomatic = Boolean(input.symptomatic);
  const guards = input.guards || {};
  const perfusionDefect = input.perfusionDefect || 'none';
  const defectTerritory = input.defectTerritory || '';
  const splenicSwitchOff = input.splenicSwitchOff || 'not_assessed';
  const tidPresent = Boolean(input.tidPresent) || (posNum(input.tidRatio) && input.tidRatio >= 1.13);
  const stressEcgIschemia = Boolean(input.stressEcgIschemia);

  const age = posNum(input.age) ? input.age : null;
  const sex = input.sex === 'female' ? 'female' : input.sex === 'male' ? 'male' : null;
  const restHR = posNum(input.restHR) ? input.restHR : null;
  const restSBP = posNum(input.restSBP) ? input.restSBP : null;
  const stressHR = posNum(input.stressHR) ? input.stressHR : null;
  const stressSBP = posNum(input.stressSBP) ? input.stressSBP : null;
  const restLvef = posNum(input.restLvef) ? input.restLvef : null;
  const stressLvef = posNum(input.stressLvef) ? input.stressLvef : null;
  const tidRatio = posNum(input.tidRatio) ? input.tidRatio : null;
  const cacs = nonNegNum(input.cacs) ? input.cacs : null;
  const cacVisual = input.cacVisual || '';
  const sss = nonNegNum(input.sss) ? input.sss : null;
  const sds = nonNegNum(input.sds) ? input.sds : null;

  const cautions = collectInvalidFields([
    ['Age', input.age, false],
    ['Global Rest MBF', input.globalRest, false],
    ['Global Stress MBF', input.globalStress, false],
    ['Global MFR Override', input.globalMfrOverride, false],
    ['LAD Rest MBF', input.ladRest, false],
    ['LAD Stress MBF', input.ladStress, false],
    ['LAD MFR Override', input.ladMfrOverride, false],
    ['LCx Rest MBF', input.lcxRest, false],
    ['LCx Stress MBF', input.lcxStress, false],
    ['LCx MFR Override', input.lcxMfrOverride, false],
    ['RCA Rest MBF', input.rcaRest, false],
    ['RCA Stress MBF', input.rcaStress, false],
    ['RCA MFR Override', input.rcaMfrOverride, false],
    ['Worst Seg Rest MBF', input.worstSegRest, false],
    ['Worst Seg Stress MBF', input.worstSegStress, false],
    ['Worst Seg MFR Override', input.worstSegMfrOverride, false],
    ['Rest HR', input.restHR, false],
    ['Rest SBP', input.restSBP, false],
    ['Stress HR', input.stressHR, false],
    ['Stress SBP', input.stressSBP, false],
    ['Rest LVEF', input.restLvef, false],
    ['Stress LVEF', input.stressLvef, false],
    ['TID Ratio', input.tidRatio, false],
    ['CACS', input.cacs, true],
    ['SSS', input.sss, true],
    ['SDS', input.sds, true],
  ]);

  if ((posNum(restLvef) && restLvef > 95) || (posNum(stressLvef) && stressLvef > 95)) {
    cautions.push('Physiological check: LVEF > 95% entered — verify value.');
  }
  if ((posNum(restHR) && restHR > 240) || (posNum(stressHR) && stressHR > 240)) {
    cautions.push('Physiological check: HR > 240 bpm entered — verify value.');
  }
  if ((posNum(restSBP) && restSBP > 300) || (posNum(stressSBP) && stressSBP > 300)) {
    cautions.push('Physiological check: SBP > 300 mm Hg entered — verify value.');
  }

  const notes = [];
  const trace = ['qc_gate'];

  // Active cutoffs by tracer / software
  let stressCutoff = tracerSpec.stressMbfCutoff;
  let mfrNormalCutoff = 2.0;
  let flurpCutoffs = null;
  if (tracer === 'f18_flurpiridaz') {
    flurpCutoffs = FLURPIRIDAZ_CUTOFFS[software] || FLURPIRIDAZ_CUTOFFS.default;
    stressCutoff = flurpCutoffs.cad70.stressMbf;
    mfrNormalCutoff = flurpCutoffs.cad70.mfr;
  }

  // RPP calculation
  const restRpp = computeRpp(restHR, restSBP);
  const rppRef = rppMode === 'rpp_8500' ? 8500 : 9000;
  const rppRefLabel = rppMode === 'rpp_8500' ? '8,500 (Murthy 2018)' : '9,000 (ASNC 2021)';

  // Compute regional flow metrics
  const buildRegion = (key, label) => {
    const rest = posNum(input[`${key}Rest`]) ? round(input[`${key}Rest`], 2) : null;
    const stress = posNum(input[`${key}Stress`]) ? round(input[`${key}Stress`], 2) : null;
    const ovr = posNum(input[`${key}MfrOverride`]) ? round(input[`${key}MfrOverride`], 2) : null;
    const calcMfr = posNum(rest) && posNum(stress) ? round(stress / rest, 2) : null;
    const rawMfr = posNum(ovr) ? ovr : calcMfr;
    if (posNum(ovr) && posNum(calcMfr) && Math.abs(ovr - calcMfr) > 0.25) {
      cautions.push(`Cross-check: ${label} direct MFR override (${ovr}) differs from Stress ÷ Rest (${calcMfr}). Override takes precedence.`);
    }
    const rppAdjRest = restRpp && rest ? computeRppAdjustedRest(rest, restRpp, rppRef) : null;
    const rppAdjMfr = rppAdjRest && stress ? round(stress / rppAdjRest, 2) : null;
    const activeMfr = rppMode !== 'uncorrected' && posNum(rppAdjMfr) ? rppAdjMfr : rawMfr;
    const cfc = classifyCFC(stress, rawMfr);
    const hasIsolatedSteal = posNum(rawMfr) && rawMfr < 1.0 && posNum(stress) && stress > 0.83;
    if (posNum(rest) && posNum(stress) && rest > 1.6 && stress < 1.2 && rest / stress > 1.5 && perfusionDefect === 'none') {
      cautions.push(`Mistype check (${label}): Rest MBF (${rest}) markedly exceeds Stress MBF (${stress}). Verify columns were not swapped.`);
    }
    return {
      key,
      label,
      rest,
      stress,
      override: ovr,
      calcMfr,
      rawMfr,
      rppAdjRest,
      rppAdjMfr,
      activeMfr,
      cfc,
      hasIsolatedSteal,
      isAbnormalMfr: posNum(activeMfr) ? activeMfr <= mfrNormalCutoff : null,
      isLowStress: posNum(stress) ? stress < stressCutoff : null,
    };
  };

  const regions = {
    global: buildRegion('global', 'Global'),
    lad: buildRegion('lad', 'LAD'),
    lcx: buildRegion('lcx', 'LCx'),
    rca: buildRegion('rca', 'RCA'),
    worstSeg: buildRegion('worstSeg', 'Worst Segment'),
  };

  const g = regions.global;
  const territories = [regions.lad, regions.lcx, regions.rca];
  const measuredTerritories = territories.filter((r) => posNum(r.activeMfr) || posNum(r.stress));
  const abnormalTerritories = territories.filter((r) => (posNum(r.activeMfr) && r.activeMfr < mfrNormalCutoff) || (posNum(r.stress) && r.stress < stressCutoff));
  const severelyAbnTerritories = territories.filter((r) => (posNum(r.activeMfr) && r.activeMfr < 1.5) || (posNum(r.stress) && r.stress < 1.5));

  // Relative Flow Reserve (RFR = min territory stress MBF / max territory stress MBF)
  const terrWithStress = territories.filter((r) => posNum(r.stress));
  let rfr = null;
  if (terrWithStress.length >= 2) {
    const sorted = [...terrWithStress].sort((a, b) => a.stress - b.stress);
    rfr = {
      value: round(sorted[0].stress / sorted[sorted.length - 1].stress, 2),
      lowestTerritory: sorted[0].label,
      lowestStress: sorted[0].stress,
      referenceTerritory: sorted[sorted.length - 1].label,
      referenceStress: sorted[sorted.length - 1].stress,
    };
  }

  // LVEF Reserve
  const lvefReserve = posNum(restLvef) && posNum(stressLvef) ? round(stressLvef - restLvef, 1) : null;
  const lvefDrop = lvefReserve !== null && lvefReserve <= 0;

  // CACS tier
  let cacsCategory = null;
  if (cacs !== null) {
    if (cacs === 0) cacsCategory = 'Absent (0)';
    else if (cacs < 100) cacsCategory = `Mild / Low (${cacs})`;
    else if (cacs < 400) cacsCategory = `Moderate (${cacs})`;
    else if (cacs < 1000) cacsCategory = `High (${cacs})`;
    else cacsCategory = `Very High (${cacs} — secondary-prevention equivalent)`;
  } else if (cacVisual) {
    const map = { none: 'Absent (visual)', mild: 'Mild (visual)', moderate: 'Moderate (visual)', severe: 'Severe (visual)' };
    cacsCategory = map[cacVisual] || null;
  }
  const highCac = (cacs !== null && cacs >= 400) || cacVisual === 'severe';
  const lowOrZeroCac = (cacs !== null && cacs < 100) || cacVisual === 'none' || cacVisual === 'mild';

  // High-risk ancillary marker count
  const highRiskList = [];
  if (highCac) highRiskList.push(cacs !== null ? `High CACS (${cacs})` : 'Severe visual CAC');
  if (lvefDrop) highRiskList.push(`Impaired LVEF Reserve (${lvefReserve >= 0 ? '+' : ''}${lvefReserve}%)`);
  if (tidPresent) highRiskList.push(`TID${tidRatio ? ` (${tidRatio})` : ''}`);
  if (stressEcgIschemia) highRiskList.push('Ischemic Stress ECG');
  const worstCfcSevere = Object.values(regions).some((r) => r.cfc && (r.cfc.id === 'severe' || r.cfc.id === 'steal'));

  // Vasodilator HR response & REFINE PET percentile
  const vasodilatorHr = evaluateVasodilatorHR(stressor, restHR, stressHR);
  const refinePet = evaluateRefinePetPercentile(age, sex, g.activeMfr, clinicalContext === 'known_cad');

  // Physiological & technical guardrails
  if (posNum(g.rest) && g.rest > 1.5 && restRpp && restRpp < 9000) {
    cautions.push(`3D Detector Saturation Alert: Resting MBF (${g.rest} mL/min/g) is markedly elevated despite normal resting RPP (${restRpp.toLocaleString()}). Inspect blood-pool first-pass peak for detector saturation before interpreting MFR.`);
  }
  const scarTerritory = Object.values(regions).some((r) => posNum(r.rest) && posNum(r.stress) && r.rest < 0.45 && r.stress < 1.0 && posNum(r.rawMfr) && r.rawMfr >= 1.7);
  if (scarTerritory || perfusionDefect === 'fixed') {
    cautions.push('Scar / Low Rest MBF Caution: Regions of infarction have low resting AND stress MBF, which can produce falsely preserved/normal MFR. Rely on peak stress MBF in the infarct zone and report MFR only in non-infarct territories.');
  }

  // Tracer-specific guidance
  if (tracer === 'f18_flurpiridaz') {
    if (guards.racNotApplied) {
      cautions.push('¹⁸F-Flurpiridaz RAC Warning: Residual Activity Correction (RAC) is NOT marked applied — residual rest tracer in same-day protocols overestimates stress MBF and MFR.');
    } else {
      notes.push(`¹⁸F-Flurpiridaz (${flurpCutoffs.label}): Optimal CAD ≥70% cutoffs Stress MBF ${flurpCutoffs.cad70.stressMbf} mL/min/g & MFR ${flurpCutoffs.cad70.mfr} (CAD ≥50%: ${flurpCutoffs.cad50.stressMbf} / ${flurpCutoffs.cad50.mfr}). Apply mandatory Residual Activity Correction (RAC).`);
    }
    notes.push('¹⁸F-Flurpiridaz specificity note: High extraction (~94%, no roll-off) reveals mild non-obstructive CAD and high-flow perfusion heterogeneity — favor higher visual specificity and check gated wall motion for apical thinning.');
  }
  if (rppMode !== 'uncorrected' && restRpp && g.rppAdjMfr !== null) {
    notes.push(`RPP correction applied (Ref RPP ${rppRefLabel}; patient resting RPP ${restRpp.toLocaleString()}). Uncorrected Global MFR = ${g.rawMfr ?? '—'}; RPP-adjusted = ${g.activeMfr ?? '—'}. Note: Retrospective data suggest RPP correction can slightly attenuate prognostic discrimination — report both values transparently.`);
  } else if (rppMode !== 'uncorrected' && restRpp && g.rppAdjMfr === null && posNum(g.rawMfr)) {
    cautions.push('RPP adjustment requires both Rest MBF and Stress MBF (override-only MFR cannot be RPP-normalized).');
  }
  if (rppMode !== 'uncorrected' && !restRpp) {
    cautions.push('RPP correction selected, but Resting HR and Resting SBP are missing — using uncorrected MFR.');
  }
  const stealRegions = Object.values(regions).filter((r) => r.cfc?.id === 'steal' || r.hasIsolatedSteal);
  if (stealRegions.length > 0) {
    notes.push(`Myocardial Steal detected in ${stealRegions.map((r) => `${r.label} (MFR ${r.rawMfr}${r.stress ? `, Stress ${r.stress}` : ''})`).join(', ')} — indicates collateral-dependent severe stenosis / CTO (CENTURY CFC Steal zone).`);
  }
  if (refinePet?.preservedButLowPct) {
    notes.push(`REFINE PET 2026 Discordance: Absolute MFR ${g.activeMfr} is conventionally preserved (≥2.0), yet falls in the ${refinePet.quartileLabel} (~${formatOrdinal(refinePet.approxPercentile)} pct) for a ${refinePet.rawAge}y ${sex} (5-yr MACE ${refinePet.outcomes.mace5y}).`);
  }
  if (vasodilatorHr && vasodilatorHr.status !== 'normal') {
    notes.push(`Blunted ${vasodilatorHr.stressorLabel} HR response (${fmtSigned(vasodilatorHr.pctChange)}% / ${fmtSigned(vasodilatorHr.deltaBpm)} bpm): ${vasodilatorHr.severeRiskNote}.`);
  }

  // ASNC Table 4 / Murthy Table 6 reporting caution flags
  if (guards.esrd) cautions.push('ESRD / Dialysis Caution (ASNC Table 4): MFR is frequently reduced due to diffuse microvascular disease; report cautiously to avoid unnecessary contrast/angiography.');
  if (guards.priorCabg) cautions.push('Prior CABG Caution (ASNC Table 4): Native-vessel diffuse CAD frequently keeps MFR abnormal despite patent grafts; preserved MFR still confirms adequate vasodilation.');
  if (guards.largePriorMi) cautions.push('Large Prior MI Caution (ASNC Table 4): Infarct zone depresses both rest and stress MBF — report MBFR only for non-infarct territories and rely on peak stress MBF.');
  if (guards.suspectedCaffeine) cautions.push('Suspected Caffeine / Methylxanthine Ingestion: Can blunt hyperemic MBF and mimic CMD or balanced MVD — verify 24-h abstinence (up to 7 days in ESLD).');
  if (guards.esld) cautions.push('Advanced Liver Disease (ESLD): Delayed caffeine clearance persists ≥7 days in ~33% of patients (Kitkungvan 2024). Verify extended hold or repeat with dobutamine.');
  if (guards.nonischemicCm) cautions.push('Cardiomyopathy Context: Preserved MFR (>2.0) excludes severe ischemic CM/MVD (high NPV), but impaired MFR occurs in DCM/HCM/amyloidosis/Fabry and does not establish ischemic etiology.');

  // ============================================================================
  // INTEGRATED CLINICAL CLASSIFICATION (ASNC 2021/2025 + REFINE + CENTURY)
  // ============================================================================
  const activeGlobalMfr = g.activeMfr;
  const hasWorstSeg = posNum(regions.worstSeg.activeMfr) || posNum(regions.worstSeg.stress);
  let severity = 'neutral';
  let verdictTitle = 'Enter Quantitative PET MBF / MFR Values';
  let branchLabel = 'ASNC MBF Workflow · Awaiting Data';
  let recommendation = 'Enter global (and optionally territorial) Rest and Stress MBF values, perfusion status, CACS, and LVEF reserve to run the integrated ASNC/SNMMI interpretation.';
  let asncConclusionSentence = '';
  let asncDescSentence = '';

  const nonInfarctTerrs = territories.filter((r) => posNum(r.activeMfr) && !(defectTerritory && defectTerritory !== 'multi' && r.key === defectTerritory));
  const nonInfarctAbnormal = nonInfarctTerrs.some((r) => r.activeMfr < mfrNormalCutoff);

  if (qcStatus === 'fail') {
    severity = 'indeterminate';
    verdictTitle = 'MBF Not Reportable — QC Failure';
    branchLabel = 'Step 1 · Mandatory QC Gate Failed';
    recommendation = 'Quality control failed. Attempt to correct PET–CT misregistration, ROI placement, or patient motion and re-process. If uncorrectable, do NOT include quantitative MBF/MFR in the clinical report.';
    asncConclusionSentence = 'MBFR is not reported in this patient due to technical or patient-specific concerns that can affect accuracy and may lead to inappropriate clinical decisions.';
    trace.push('qc_fail');
  } else if (guards.severeMRAR) {
    severity = 'indeterminate';
    verdictTitle = 'MBFR Invalid — Severe MR / Severe AR';
    branchLabel = 'ASNC 2021 Exclusion · Severe Regurgitation';
    recommendation = 'Per ASNC 2021 Practical Guide, quantitative MBFR calculations are invalid in severe mitral or aortic regurgitation. Rely on relative perfusion, ventricular function, and clinical assessment.';
    asncConclusionSentence = 'MBFR is not reported in this patient due to technical or patient-specific concerns that can affect accuracy and may lead to inappropriate clinical decisions.';
    trace.push('invalid_valve');
  } else if (activeGlobalMfr === null && !posNum(g.stress) && measuredTerritories.length === 0 && !hasWorstSeg) {
    // Keep neutral pending state
  } else {
    trace.push('qc_pass');
    const noFlowRise = posNum(activeGlobalMfr) && activeGlobalMfr < 1.2;
    asncDescSentence = noFlowRise
      ? 'There is no rise in MBF between rest and stress.'
      : 'There is a rise in MBF between rest and stress.';

    if (noFlowRise && perfusionDefect === 'none') {
      trace.push('mfr_lt12', 'no_defect');
      const confirmedBalancedMvd = splenicSwitchOff === 'present' || (splenicSwitchOff !== 'absent' && (highRiskList.length >= 2 || (g.cfc?.id === 'steal' && highRiskList.length >= 1)));
      if (!confirmedBalancedMvd) {
        severity = 'indeterminate';
        verdictTitle = 'Consider Non-Diagnostic Study — Suspected Vasodilator Failure';
        branchLabel = 'Global MFR < 1.2 · Normal Perfusion';
        recommendation = `Homogeneously flat MBF (MFR < 1.2) with normal relative perfusion strongly suggests vasodilator antagonism (caffeine/methylxanthine) or non-response. Check splenic switch-off and HR/BP response; repeat after 24–48 h strict caffeine avoidance (≥1 wk in ESLD) or use dobutamine.${highRiskList.length > 0 ? ` Note: High-risk markers (${highRiskList.join(', ')}) are present — repeat promptly after strict caffeine avoidance or with dobutamine rather than assuming benign normal MPI.` : ''}`;
        asncConclusionSentence = 'The absence of a rise in MBF with normal perfusion does not exclude CAD.';
        trace.push('nondiagnostic');
      } else {
        severity = 'grade3';
        verdictTitle = 'Suspected Severe Balanced Multivessel / Left Main CAD';
        branchLabel = 'Global MFR < 1.2 · High-Risk Markers / Switch-Off Confirmed';
        recommendation = `Despite normal relative perfusion, global MFR is critically depressed (<1.2) with ${splenicSwitchOff === 'present' ? 'confirmed splenic switch-off' : ''}${splenicSwitchOff === 'present' && highRiskList.length ? ' and ' : ''}${highRiskList.join(', ')}. Urgent evaluation for balanced left main/3-vessel CAD (invasive coronary angiography) is warranted.`;
        asncConclusionSentence = 'Despite normal myocardial perfusion, MBFR is abnormal, placing the patient in a higher risk category for CAD and cardiac-related events.';
        trace.push('high_risk_mvd');
      }
    } else if (noFlowRise && perfusionDefect !== 'none') {
      severity = 'grade3';
      verdictTitle = 'Highly Abnormal Global MFR — Very High Risk (Extensive CAD)';
      branchLabel = 'Global MFR < 1.2 · Perfusion Defect Present';
      recommendation = 'No augmentation of MBF (<1.2) accompanied by a perfusion defect identifies extensive high-risk obstructive CAD (frequently 3-vessel / left main CAD; Patel 2020: MFR < 1.8 derives survival benefit from early revascularization). Prioritize invasive coronary angiography.';
      asncConclusionSentence = 'While the perfusion study indicates regional ischemia, MBFR is severely and globally reduced (<1.2), raising strong concern for extensive multivessel or left main CAD.';
      trace.push('mfr_lt12', 'with_defect', 'very_high_risk');
    } else if (
      perfusionDefect === 'none' &&
      posNum(g.rest) && g.rest > 1.2 &&
      posNum(g.stress) && g.stress >= stressCutoff &&
      posNum(g.rawMfr) && g.rawMfr <= mfrNormalCutoff &&
      rppMode === 'uncorrected' &&
      !lvefDrop && !tidPresent && severelyAbnTerritories.length === 0
    ) {
      severity = 'grade1';
      verdictTitle = 'Low MFR Driven by Elevated Resting MBF (Preserved Hyperemic Flow)';
      branchLabel = 'ASNC Case 7 Pattern · High Rest MBF / RPP';
      recommendation = `Global MFR (${g.rawMfr}) is reduced mainly due to elevated resting MBF (${g.rest} mL/min/g${restRpp ? `, resting RPP ${restRpp.toLocaleString()}` : ''}), while peak stress MBF is preserved (${g.stress} ≥ ${stressCutoff} mL/min/g). This suggests absence of flow-limiting epicardial CAD; apply RPP adjustment or default to preserved peak stress MBF.`;
      asncConclusionSentence = `The global MBFR is reduced, ${g.rawMfr}; however, this is mostly driven by an elevated resting MBF, as can be observed in states associated with increased myocardial oxygen demand (hypertension, tachycardia, obesity, etc.).`;
      trace.push('mfr_low', 'high_rest_rpp');
    } else if (perfusionDefect === 'single_rev') {
      const globalLow = posNum(activeGlobalMfr) && (activeGlobalMfr < 1.7 || (activeGlobalMfr <= mfrNormalCutoff && abnormalTerritories.length >= 2));
      if (globalLow) {
        severity = 'grade3';
        verdictTitle = 'Multivessel / Left Main CAD Suspected (1-Vessel Defect + Global ↓MFR)';
        branchLabel = 'ASNC Case 6 Pattern · Upgraded Extent';
        recommendation = `Single-vessel reversible defect accompanied by globally reduced MFR (${activeGlobalMfr}${activeGlobalMfr < 1.8 ? ' < 1.8 revascularization-benefit threshold' : ''}) upgrades concern to left main or multivessel CAD. Consider invasive coronary angiography and revascularization assessment.`;
        asncConclusionSentence = 'While the perfusion study indicates single-vessel disease, MBFR is globally reduced, raising concern for more extensive CAD.';
        trace.push('mfr_low', 'with_defect', 'upgrade_mvd');
      } else {
        const defectReg = ['lad', 'lcx', 'rca'].includes(defectTerritory) ? regions[defectTerritory] : null;
        const defectMeasured = Boolean(defectReg && (posNum(defectReg.activeMfr) || posNum(defectReg.stress)));
        const defectFlowReduced = defectMeasured && ((posNum(defectReg.activeMfr) && defectReg.activeMfr <= mfrNormalCutoff) || (posNum(defectReg.stress) && defectReg.stress < stressCutoff));
        const remoteAbn = defectMeasured ? territories.filter((t) => t.key !== defectTerritory && ((posNum(t.activeMfr) && t.activeMfr < 1.7) || (posNum(t.stress) && t.stress < stressCutoff))) : [];
        const worstLow = (posNum(regions.worstSeg.activeMfr) && regions.worstSeg.activeMfr <= mfrNormalCutoff) || (posNum(regions.worstSeg.stress) && regions.worstSeg.stress < stressCutoff);
        const globalPreserved = (!posNum(activeGlobalMfr) || activeGlobalMfr > mfrNormalCutoff) && (!posNum(g.stress) || g.stress >= stressCutoff);

        if (defectMeasured && !defectFlowReduced && remoteAbn.length > 0) {
          const remNames = remoteAbn.map((t) => t.label).join(', ');
          severity = 'grade2';
          verdictTitle = `Discordant 1-Vessel Defect — Remote Territory Flow Reduced (${remNames})`;
          branchLabel = 'Discordant Territory Localization';
          recommendation = `The reported defect territory (${defectReg.label}) shows preserved quantitative flow, whereas remote territory ${remNames} demonstrates reduced flow. Verify PET–CT registration, coronary dominance, and evaluate remote ischemia.`;
          asncConclusionSentence = `Regional quantitative flow reduction in ${remNames} is discordant with the reported ${defectReg.label} perfusion defect; verify attenuation registration and coronary anatomy.`;
          trace.push('focal_defect', 'focal_cad');
        } else if (((defectMeasured && !defectFlowReduced) || (!defectMeasured && abnormalTerritories.length === 0)) && !worstLow && globalPreserved && (posNum(activeGlobalMfr) || posNum(g.stress) || defectMeasured)) {
          severity = 'grade1';
          verdictTitle = '1-Vessel Perfusion Defect with Preserved Flow — Verify Artifact / Non-Obstructive CAD';
          branchLabel = 'Discordant MPI Defect + Preserved MFR';
          recommendation = 'Both global and defect-territory quantitative flows are preserved despite a reported single-vessel perfusion defect. Re-check PET–CT attenuation alignment, apical thinning, diaphragmatic attenuation, or high-flow heterogeneity (especially with ¹⁸F-flurpiridaz).';
          asncConclusionSentence = 'Despite a focal relative perfusion defect, quantitative MBF and MBFR are preserved; correlate with technical QC, wall motion, and anatomy.';
          trace.push('mfr_normal', 'discordant_preserved');
        } else {
          severity = 'grade2';
          verdictTitle = 'Single-Vessel Obstructive CAD (Concordant Focal ↓MFR)';
          branchLabel = 'ASNC Case 5 Pattern · Focal Territory Reduction';
          recommendation = `Reversible defect in a single territory with concordant regional flow reduction and preserved remote/global reserve makes extensive multivessel CAD less likely${posNum(activeGlobalMfr) && activeGlobalMfr >= 1.8 ? ' (note: Patel 2020 showed survival benefit from early revascularization primarily when global MFR < 1.8)' : ''}.`;
          asncConclusionSentence = 'There is a perfusion defect in a single coronary territory along with corresponding regional reduction in MBFR. Normal MBFR within the remainder of the myocardium makes more extensive CAD unlikely.';
          trace.push('focal_defect', 'single_vessel_cad');
        }
      }
    } else if (perfusionDefect === 'multi_rev' || perfusionDefect === 'mixed') {
      if ((posNum(activeGlobalMfr) && activeGlobalMfr <= mfrNormalCutoff) || abnormalTerritories.length >= 2 || (posNum(g.stress) && g.stress < stressCutoff)) {
        severity = 'grade3';
        verdictTitle = 'High-Risk Multivessel Obstructive CAD (Concordant ↓MFR)';
        branchLabel = 'Multivessel / Mixed Perfusion Defect + ↓MFR';
        recommendation = `Multivessel perfusion abnormalities with concordantly reduced MFR/stress MBF confirm extensive ischemic CAD${posNum(activeGlobalMfr) && activeGlobalMfr < 1.8 ? ' (global MFR < 1.8 identifies patients with survival benefit from early revascularization)' : ''}. Refer for coronary angiography and heart-team management.`;
        asncConclusionSentence = 'There are multivessel perfusion defects with concordantly reduced MBFR, consistent with extensive high-risk multivessel CAD.';
        trace.push('mfr_low', 'with_defect', 'very_high_risk');
      } else {
        severity = 'grade1';
        verdictTitle = 'Perfusion Defect with Preserved Global MFR — Verify Artifact / Heterogeneity';
        branchLabel = 'Discordant MPI Defect + Preserved MFR';
        recommendation = 'Global MFR is preserved despite reported multivessel defects. Re-check PET–CT alignment, attenuation correction, and regional MBF (high-flow perfusion heterogeneity can occur with ¹⁸F-flurpiridaz).';
        asncConclusionSentence = 'Despite relative perfusion defects, global MBFR is preserved; correlate carefully with regional stress MBF, wall motion, and technical QC.';
        trace.push('mfr_normal', 'discordant_preserved');
      }
    } else if (perfusionDefect === 'fixed') {
      severity = nonInfarctAbnormal || (posNum(activeGlobalMfr) && activeGlobalMfr < 1.7) ? 'grade2' : 'grade1';
      verdictTitle = nonInfarctAbnormal
        ? 'Fixed Defect / Scar with Reduced Non-Infarct Territory MFR'
        : 'Fixed Defect / Scar — Interpret Infarct Zone via Peak Stress MBF';
      branchLabel = 'ASNC 2021 Case 6 · Fixed Defect / Scar Pathway';
      recommendation = 'In transmural scar, low resting MBF artificially preserves or elevates MBFR despite depressed stress MBF. Report peak stress MBF in the infarct territory and reserve MFR interpretation for non-infarct territories.';
      asncConclusionSentence = 'MBFR in the fixed defect/scar zone may be misleading due to depressed resting MBF; assess peak stress MBF in the infarct territory and MFR in non-infarct territories.';
      trace.push('scar_pathway');
    } else if (posNum(activeGlobalMfr) && activeGlobalMfr < 1.7) {
      trace.push('mfr_12_17', 'no_defect');
      if (highRiskList.length > 0 || worstCfcSevere) {
        severity = 'grade3';
        verdictTitle = 'High Risk — Suspect Balanced Multivessel / Left Main CAD';
        branchLabel = 'ASNC Case 2 Pattern · Normal MPI + MFR 1.2–<1.7';
        recommendation = `Despite normal relative perfusion, global MFR is abnormal (${activeGlobalMfr}) with high-risk markers (${[...highRiskList, worstCfcSevere ? 'Severe/Steal CFC' : ''].filter(Boolean).join(', ')}). Reclassifies MPI to high risk — strongly consider invasive coronary angiography.`;
        asncConclusionSentence = 'Despite normal myocardial perfusion, MBFR is abnormal, placing the patient in a higher risk category for CAD and cardiac-related events in patients with no known CAD.';
        trace.push('high_risk_mvd');
      } else if (lowOrZeroCac) {
        severity = 'grade2';
        verdictTitle = 'Suspected Coronary Microvascular Dysfunction (CMD / INOCA)';
        branchLabel = 'ASNC Case 4 Pattern · Normal MPI + Low/Zero CAC';
        recommendation = `Abnormal global MFR (${activeGlobalMfr}) with normal perfusion and low/absent CAC strongly favors CMD (Gdowski meta-analysis: ~4× mortality / ~5× MACE). Consider CCTA to exclude non-calcified plaque and initiate aggressive preventive/antianginal CMD therapy.`;
        asncConclusionSentence = 'Despite normal myocardial perfusion, MBFR is abnormal, placing the patient in a higher risk category for CAD and cardiac-related events in patients with no known CAD.';
        trace.push('cmd_inoca');
      } else {
        severity = 'grade2';
        verdictTitle = 'Discordant Normal Perfusion + Abnormal Global MFR (MVD vs CMD)';
        branchLabel = 'Global MFR 1.2–<1.7 · Normal Perfusion';
        recommendation = 'Abnormal global MFR (1.2–<1.7) with normal relative perfusion may represent balanced multivessel CAD, CMD, or diffuse atherosclerosis + CMD. Use CACS / CCTA (if low CAC) or invasive angiography with microvascular physiology testing (if high CAC/symptoms).';
        asncConclusionSentence = 'Despite normal myocardial perfusion, MBFR is abnormal, placing the patient in a higher risk category for CAD and cardiac-related events in patients with no known CAD.';
        trace.push('mvd_vs_cmd');
      }
    } else if (posNum(activeGlobalMfr) && activeGlobalMfr <= mfrNormalCutoff) {
      trace.push('mfr_17_20', 'no_defect');
      if (severelyAbnTerritories.length === 1 && measuredTerritories.length >= 2) {
        severity = 'grade2';
        verdictTitle = 'Suspected Focal Single-Vessel CAD Despite Normal Perfusion';
        branchLabel = `Mildly Reduced Global MFR · Focal ↓ ${severelyAbnTerritories[0].label}`;
        recommendation = `Regional flow in ${severelyAbnTerritories[0].label} is severely reduced (<1.5) despite normal relative perfusion — raises suspicion for focal flow-limiting epicardial CAD in that distribution.`;
        asncConclusionSentence = `Global MBFR is mildly reduced (${activeGlobalMfr}) with focal impairment in the ${severelyAbnTerritories[0].label} territory, raising concern for single-vessel flow-limiting CAD.`;
        trace.push('focal_cad');
      } else if (lowOrZeroCac && symptomatic && posNum(g.stress) && g.stress < stressCutoff) {
        severity = 'grade2';
        verdictTitle = 'Mildly Abnormal Global MFR + Low Stress MBF — Suspect CMD / INOCA';
        branchLabel = 'ASNC Case 4 Pattern · Symptomatic + Low CAC';
        recommendation = `Both stress MBF (${g.stress} < ${stressCutoff} mL/min/g) and global MFR (${activeGlobalMfr}) are reduced in a symptomatic patient with low/absent CAC — consistent with coronary microvascular dysfunction (CMD). Consider CCTA to exclude non-calcified epicardial disease and optimize medical therapy.`;
        asncConclusionSentence = 'Despite normal myocardial perfusion, MBFR is abnormal, placing the patient in a higher risk category for CAD and cardiac-related events in patients with no known CAD.';
        trace.push('cmd_inoca');
      } else if (highRiskList.length > 0) {
        severity = 'grade2';
        verdictTitle = 'Mildly Abnormal Global MFR with High-Risk Ancillary Markers';
        branchLabel = `Global MFR 1.7–${mfrNormalCutoff} · High-Risk Context`;
        recommendation = `Mildly reduced global MFR (${activeGlobalMfr}) paired with ${highRiskList.join(', ')} elevates risk beyond the numerical MFR alone. Consider anatomic CAD assessment (CCTA or invasive angiography) and intensive risk modification.`;
        asncConclusionSentence = 'Despite normal myocardial perfusion, MBFR is mildly abnormal with high-risk ancillary markers, placing the patient in a higher risk category.';
        trace.push('high_risk_mvd');
      } else {
        severity = 'grade1';
        verdictTitle = 'Mildly Abnormal Global MFR (Intermediate Risk)';
        branchLabel = `Global MFR 1.7–${mfrNormalCutoff} · Normal Perfusion`;
        recommendation = `Borderline / mildly abnormal global MFR (${activeGlobalMfr}). Interpret in context of age/sex (REFINE PET percentile), symptoms, LVEF reserve, and CACS — in older adults without high-risk features this may represent lower risk, whereas symptomatic patients warrant closer workup.`;
        asncConclusionSentence = `Global MBFR is mildly abnormal (${activeGlobalMfr}); interpret alongside age, sex, symptoms, and coronary calcium burden.`;
        trace.push('mild_interm');
      }
    } else if (posNum(activeGlobalMfr) && activeGlobalMfr > mfrNormalCutoff) {
      trace.push('mfr_gt2');
      const worstLow = posNum(regions.worstSeg.activeMfr) && (regions.worstSeg.activeMfr < 1.5 || (posNum(regions.worstSeg.stress) && regions.worstSeg.stress < 1.5));
      if (severelyAbnTerritories.length >= 1 || worstLow) {
        const focalNames = [...severelyAbnTerritories.map((t) => t.label), worstLow ? 'worst segment' : ''].filter(Boolean).join(', ');
        severity = 'grade1';
        verdictTitle = 'Normal Global MFR with Focal Regional / Side-Branch Flow Reduction';
        branchLabel = 'Bateman 2021 Fig. 5 · Hidden Focal Abnormality';
        recommendation = `Global MFR (${activeGlobalMfr} > ${mfrNormalCutoff}) reliably excludes extensive LM/3VD (NPV >95%), but focal flow reduction in ${focalNames} suggests possible side-branch, distal, or localized epicardial stenosis.`;
        asncConclusionSentence = `Global MBFR is preserved (${activeGlobalMfr}), making extensive left main/multivessel CAD unlikely; however, focal reduction in ${focalNames} warrants correlation with symptoms and anatomy.`;
        trace.push('focal_sidebranch');
      } else if (refinePet && refinePet.quartileKey === 'q1') {
        severity = 'grade1';
        verdictTitle = `Normal Absolute MFR (> ${mfrNormalCutoff}) — Below 25th Age/Sex Percentile`;
        branchLabel = `REFINE PET 2026 Discordance · ${refinePet.quartileLabel}`;
        recommendation = `Absolute MFR (${activeGlobalMfr}) exceeds the fixed threshold (>${mfrNormalCutoff}; NPV >95% for LM/3VD), but ranks in the lowest quartile (<25th percentile) for a ${refinePet.rawAge}y ${sex}. REFINE PET (N = 24,820) demonstrates elevated 5-yr MACE (${refinePet.outcomes.mace5y}) — prioritize aggressive preventive risk-factor optimization.`;
        asncConclusionSentence = `Normal MBFR (${activeGlobalMfr}) makes high-risk obstructive CAD unlikely; however, age/sex-adjusted percentile is low (${refinePet.quartileLabel}), indicating elevated long-term cardiovascular risk.`;
        trace.push('low_risk_normal');
      } else {
        severity = 'normal';
        verdictTitle = 'Normal Quantitative PET MBF & MFR — Low Risk';
        branchLabel = `Global MFR > ${mfrNormalCutoff} · Preserved Flow Reserve`;
        recommendation = `Preserved global MFR (${activeGlobalMfr}) with normal perfusion confirms successful vasodilation, excludes high-risk LM/3VD (NPV >95%), and predicts very low cardiac mortality (<0.5%/yr).${highCac ? ' Note: High CAC still warrants aggressive statin/preventive therapy (deferring routine cath when MFR is preserved).' : ''}`;
        asncConclusionSentence = 'Normal MBFR confirms study normalcy, which indicates lower risk of CAD beyond normal perfusion and predicts a low risk for major coronary-related events.';
        trace.push('low_risk_normal');
      }
    } else if (posNum(g.stress)) {
      // Stress-only MBF entry (no Rest MBF or MFR)
      const ok = g.stress >= stressCutoff;
      severity = ok ? 'normal' : 'grade2';
      verdictTitle = ok
        ? `Preserved Peak Stress MBF (${g.stress} mL/min/g) — Enter Rest MBF for MFR`
        : `Reduced Peak Stress MBF (${g.stress} < ${stressCutoff} mL/min/g)`;
      branchLabel = 'Peak Stress MBF Only';
      recommendation = ok
        ? 'Peak hyperemic MBF meets tracer cutoff. Enter Resting MBF to calculate MFR, REFINE PET percentile, and Gould/CENTURY CFC.'
        : 'Reduced peak stress MBF suggests obstructive CAD, CMD, or vasodilator failure. Enter Resting MBF to compute MFR and classify CFC.';
      asncConclusionSentence = ok
        ? `Peak stress MBF is preserved (${g.stress} mL/min/g); MFR requires resting MBF.`
        : `Peak stress MBF is reduced (${g.stress} mL/min/g); correlate with perfusion, QC, and resting MBF.`;
      trace.push(ok ? 'mfr_gt2' : 'mfr_12_17', ok ? 'low_risk_normal' : 'mvd_vs_cmd');
    } else if (measuredTerritories.length > 0 || hasWorstSeg) {
      const wsAbn = (posNum(regions.worstSeg.activeMfr) && regions.worstSeg.activeMfr <= mfrNormalCutoff) || (posNum(regions.worstSeg.stress) && regions.worstSeg.stress < stressCutoff);
      if (abnormalTerritories.length >= 2 || severelyAbnTerritories.length >= 2) {
        severity = 'grade2';
        verdictTitle = 'Multivessel Regional Flow Reduction (Enter Global MBF)';
        branchLabel = 'Territorial Flows Only';
        recommendation = `Regional flow impairment involves ${abnormalTerritories.map((t) => t.label).join(', ') || 'multiple territories'}. Enter Global Rest & Stress MBF for full ASNC/SNMMI risk tiering, REFINE PET percentile, and CFC grading.`;
        asncConclusionSentence = 'Multiple coronary territories show reduced quantitative flow; enter global MBF/MFR for complete ASNC risk stratification.';
        trace.push('mfr_12_17', 'mvd_vs_cmd');
      } else if (abnormalTerritories.length === 1 || wsAbn) {
        const focalLabel = abnormalTerritories[0]?.label || 'Worst Segment';
        severity = 'grade1';
        verdictTitle = `Focal Regional Flow Reduction (${focalLabel}) — Enter Global MBF`;
        branchLabel = 'Territorial Flows Only';
        recommendation = `Focal flow impairment detected in ${focalLabel}. Enter Global Rest & Stress MBF for full ASNC/SNMMI risk stratification, REFINE PET percentile, and CFC grading.`;
        asncConclusionSentence = `Focal regional flow reduction is noted in ${focalLabel}; enter global MBF/MFR for complete risk stratification.`;
        trace.push('mfr_17_20', 'focal_cad');
      } else {
        severity = 'normal';
        verdictTitle = 'Preserved Regional Flows — Enter Global MBF';
        branchLabel = 'Territorial Flows Only';
        recommendation = 'Entered regional/segmental flows are preserved. Enter Global Rest & Stress MBF for full ASNC/SNMMI risk tiering, REFINE PET percentile, and CFC grading.';
        asncConclusionSentence = 'Entered regional quantitative flows are preserved; enter global MBF/MFR for complete risk stratification.';
        trace.push('mfr_gt2', 'low_risk_normal');
      }
    }
  }

  // Domain Criteria Rows
  const perfScoreStr = `${sss !== null ? ` · SSS ${sss}` : ''}${sds !== null ? ` · SDS ${sds}` : ''}`;
  const criteria = [
    {
      id: 'qc',
      name: '1. Dynamic Quality Control Gate',
      status: qcStatus === 'fail' ? 'abnormal' : qcStatus === 'caution' ? 'warn' : 'normal',
      detail: qcStatus === 'fail' ? 'Failed — do not report MBF' : qcStatus === 'caution' ? 'Caution — verify alignment/TACs' : 'Passed (alignment, ROI, motion, TAC, fit)',
    },
    {
      id: 'global_mfr',
      name: '2. Global MFR / MBFR',
      status: activeGlobalMfr === null ? 'missing' : activeGlobalMfr < 1.7 ? 'abnormal' : activeGlobalMfr <= mfrNormalCutoff ? 'warn' : 'normal',
      detail: activeGlobalMfr !== null
        ? `${activeGlobalMfr}${rppMode !== 'uncorrected' && g.rawMfr !== null && g.rppAdjMfr !== null ? ` (RPP-adj; raw ${g.rawMfr})` : ''} · Cutoff > ${mfrNormalCutoff}${g.cfc ? ` · CFC: ${g.cfc.shortLabel}` : ''}`
        : 'Enter Global Rest & Stress MBF (or MFR)',
    },
    {
      id: 'global_stress',
      name: '3. Peak Hyperemic Stress MBF',
      status: !posNum(g.stress) ? 'missing' : g.stress < stressCutoff ? 'abnormal' : g.stress < tracerSpec.highNpvStressCutoff ? 'warn' : 'normal',
      detail: posNum(g.stress)
        ? `${g.stress} mL/min/g (cutoff ≥ ${stressCutoff} for ${tracerSpec.shortLabel}${flurpCutoffs ? ` / ${software.toUpperCase()}` : ''})`
        : 'Not entered',
    },
    {
      id: 'global_rest',
      name: '4. Resting MBF & RPP',
      status: !posNum(g.rest) ? 'missing' : g.rest > 1.2 || g.rest < 0.4 ? 'warn' : 'normal',
      detail: posNum(g.rest)
        ? `${g.rest} mL/min/g (normal 0.4–1.2)${restRpp ? ` · RPP ${restRpp.toLocaleString()}` : ''}${g.rppAdjRest ? ` · Adj Rest ${g.rppAdjRest}` : ''}`
        : 'Not entered',
    },
    {
      id: 'territories',
      name: '5. Regional Territories & RFR',
      status: measuredTerritories.length === 0 ? 'missing' : abnormalTerritories.length >= 2 ? 'abnormal' : abnormalTerritories.length === 1 ? 'warn' : 'normal',
      detail: measuredTerritories.length
        ? `${territories.filter((t) => posNum(t.activeMfr) || posNum(t.stress)).map((t) => `${t.label} ${t.activeMfr ?? '—'}`).join(' · ')}${rfr ? ` · RFR ${rfr.value} (${rfr.lowestTerritory}/${rfr.referenceTerritory})` : ''}`
        : 'Optional LAD / LCx / RCA entries',
    },
    {
      id: 'perfusion',
      name: '6. Perfusion Concordance',
      status: perfusionDefect === 'none' ? 'normal' : perfusionDefect === 'single_rev' || perfusionDefect === 'fixed' ? 'warn' : 'abnormal',
      detail: {
        none: `Normal relative perfusion${perfScoreStr}`,
        single_rev: `Single-vessel reversible defect${defectTerritory ? ` (${defectTerritory.toUpperCase()})` : ''}${perfScoreStr}`,
        multi_rev: `Multivessel reversible defect${perfScoreStr}`,
        fixed: `Fixed defect / scar${defectTerritory ? ` (${defectTerritory.toUpperCase()})` : ''}${perfScoreStr}`,
        mixed: `Mixed ischemia + scar${perfScoreStr}`,
      }[perfusionDefect],
    },
    {
      id: 'function',
      name: '7. LVEF Reserve & TID',
      status: lvefReserve === null && !tidPresent ? 'missing' : lvefDrop || tidPresent ? 'abnormal' : 'normal',
      detail: lvefReserve !== null || tidPresent
        ? `${lvefReserve !== null ? `LVEF ${restLvef}% → ${stressLvef}% (Δ${lvefReserve >= 0 ? '+' : ''}${lvefReserve}%)` : ''}${lvefReserve !== null && tidPresent ? ' · ' : ''}${tidPresent ? `TID Present${tidRatio ? ` (${tidRatio})` : ''}` : ''}`
        : 'Enter Rest & Stress LVEF (optional)',
    },
    {
      id: 'cac',
      name: '8. Coronary Artery Calcium (CACS)',
      status: cacsCategory === null ? 'missing' : highCac ? 'abnormal' : cacs !== null && cacs >= 100 ? 'warn' : 'normal',
      detail: cacsCategory || 'Not entered (optional CTAC calcium)',
    },
  ];
  if (vasodilatorHr) {
    criteria.push({
      id: 'vaso_hr',
      name: `9. ${vasodilatorHr.stressorLabel} HR Response`,
      status: vasodilatorHr.status,
      detail: `${fmtSigned(vasodilatorHr.deltaBpm)} bpm (${fmtSigned(vasodilatorHr.pctChange)}%) · ${vasodilatorHr.category}`,
    });
  }

  // Report Generation (3 styles)
  const hasAnyData = qcStatus === 'fail' || guards.severeMRAR || activeGlobalMfr !== null || posNum(g.stress) || measuredTerritories.length > 0 || hasWorstSeg;
  let reportText = '';
  if (hasAnyData) {
    if (reportStyle === 'concise') {
      reportText = [
        `PET MBF (${tracerSpec.shortLabel}, ${stressor}): ${verdictTitle}.`,
        activeGlobalMfr !== null && qcStatus !== 'fail' && !guards.severeMRAR
          ? `Global MBF: Rest ${g.rest ?? '—'} / Stress ${g.stress ?? '—'} mL/min/g · MFR ${activeGlobalMfr}${refinePet ? ` (${refinePet.quartileLabel})` : ''}${g.cfc ? ` · CFC ${g.cfc.shortLabel}` : ''}.`
          : null,
        asncConclusionSentence,
      ].filter(Boolean).join(' ');
    } else {
      const regTableLines = measuredTerritories.map((t) =>
        `  - ${t.label}: Rest ${t.rest ?? '—'} | Stress ${t.stress ?? '—'} mL/min/g | MFR ${t.activeMfr ?? '—'}${t.cfc ? ` (${t.cfc.shortLabel})` : ''}`
      );
      if (hasWorstSeg) {
        const ws = regions.worstSeg;
        regTableLines.push(`  - Worst Segment: Rest ${ws.rest ?? '—'} | Stress ${ws.stress ?? '—'} mL/min/g | MFR ${ws.activeMfr ?? '—'}${ws.cfc ? ` (${ws.cfc.shortLabel})` : ''}`);
      }

      const lines = [
        `PET Myocardial Blood Flow Report (${tracerSpec.label} · ${software.toUpperCase()} · ${stressor})`,
        `Overall Assessment: ${verdictTitle}`,
        qcStatus !== 'fail' && !guards.severeMRAR && asncDescSentence ? `Description: ${asncDescSentence}${activeGlobalMfr !== null ? ` Global MBFR was ${activeGlobalMfr}${rppMode !== 'uncorrected' && g.rppAdjMfr !== null && g.rawMfr !== null ? ` (RPP-adjusted to ${rppRef.toLocaleString()}; uncorrected ${g.rawMfr})` : ''}.` : ''}` : null,
        qcStatus !== 'fail' && !guards.severeMRAR && (posNum(g.rest) || posNum(g.stress) || activeGlobalMfr !== null || regTableLines.length > 0)
          ? `Quantitative Flow Summary:\n  - Global: Rest ${g.rest ?? '—'} | Stress ${g.stress ?? '—'} mL/min/g | MFR ${activeGlobalMfr ?? '—'}${g.cfc ? ` (${g.cfc.shortLabel})` : ''}${regTableLines.length ? '\n' + regTableLines.join('\n') : ''}`
          : null,
        rfr && qcStatus !== 'fail' && !guards.severeMRAR ? `Relative Flow Reserve (RFR): ${rfr.value} (${rfr.lowestTerritory} ${rfr.lowestStress} / ${rfr.referenceTerritory} ${rfr.referenceStress} mL/min/g).` : null,
        refinePet && qcStatus !== 'fail' && !guards.severeMRAR ? `Age/Sex Context (REFINE PET 2026): ${refinePet.quartileLabel} (~${formatOrdinal(refinePet.approxPercentile)} pct for ${refinePet.rawAge}y ${sex}; 5-yr MACE ${refinePet.outcomes.mace5y}).` : null,
        qcStatus !== 'fail' && (sss !== null || sds !== null) ? `Perfusion Scores: ${[sss !== null ? `SSS ${sss}` : null, sds !== null ? `SDS ${sds}` : null].filter(Boolean).join(', ')}.` : null,
        lvefReserve !== null || tidPresent ? `Gated Function: ${[lvefReserve !== null ? `LVEF ${restLvef}% → ${stressLvef}% (Reserve ${lvefReserve >= 0 ? '+' : ''}${lvefReserve}%)` : null, tidPresent ? `TID ${tidRatio ?? 'present'}` : null].filter(Boolean).join('; ')}.` : null,
        cacsCategory ? `Coronary Calcium (CTAC): ${cacsCategory}.` : null,
        vasodilatorHr ? `Hemodynamics: ${vasodilatorHr.stressorLabel} HR ${restHR} → ${stressHR} bpm (${fmtSigned(vasodilatorHr.pctChange)}%, ${vasodilatorHr.category}).` : null,
        asncConclusionSentence ? `Conclusion: ${asncConclusionSentence}` : null,
      ].filter(Boolean);

      if (reportStyle === 'teaching') {
        if (cautions.length) lines.push(`Warnings / Caveats: ${cautions.join(' ')}`);
        if (notes.length) lines.push(`Guideline Notes: ${notes.join(' ')}`);
        lines.push(`Recommendation: ${recommendation}`);
        lines.push('References: ASNC 2021 Practical Guide, ASNC 2025 Practice Points, REFINE PET (JACC 2026), CENTURY (EHJ 2025), Packard et al. (2025).');
      }
      reportText = lines.join('\n');
    }
  }

  return {
    tracer,
    tracerLabel: tracerSpec.label,
    software,
    stressor,
    qcStatus,
    rppMode,
    rppRef,
    restRpp,
    stressCutoff,
    mfrNormalCutoff,
    flurpCutoffs,
    regions,
    rfr,
    lvefReserve,
    lvefDrop,
    cacsCategory,
    highCac,
    lowOrZeroCac,
    highRiskList,
    vasodilatorHr,
    refinePet,
    globalCfc: g.cfc,
    severity,
    verdictTitle,
    branchLabel,
    recommendation,
    asncConclusionSentence,
    trace,
    criteria,
    notes,
    cautions,
    reportText,
  };
}

// ============================================================================
// SPECIAL POPULATIONS ENGINE (CAV, CMD/Women/CPT, Confounders, Quantitative CMR)
// ============================================================================

export function gradeSpecialPopulation(popId, input = {}) {
  const notes = [];
  const cautions = [];
  const criteria = [];

  if (popId === 'cav') {
    const restMbf = posNum(input.restMbf) ? round(input.restMbf, 2) : null;
    const stressMbf = posNum(input.stressMbf) ? round(input.stressMbf, 2) : null;
    const restHR = posNum(input.restHR) ? input.restHR : null;
    const restSBP = posNum(input.restSBP) ? input.restSBP : null;
    const stressSBP = posNum(input.stressSBP) ? input.stressSBP : null;
    const stressDBP = posNum(input.stressDBP) ? input.stressDBP : null;
    const lvef = posNum(input.lvef) ? input.lvef : null;
    const plannedStressor = input.plannedStressor || 'regadenoson';
    const earlyPostOht = Boolean(input.earlyPostOht);
    const perfusionAbnormal = Boolean(input.perfusionAbnormal);

    cautions.push(...collectInvalidFields([
      ['Rest MBF', input.restMbf, false],
      ['Stress MBF', input.stressMbf, false],
      ['MFR Override', input.mfrOverride, false],
      ['Rest HR', input.restHR, false],
      ['Rest SBP', input.restSBP, false],
      ['Stress SBP', input.stressSBP, false],
      ['Stress DBP', input.stressDBP, false],
      ['Stress MAP', input.stressMapOverride, false],
      ['LVEF', input.lvef, false],
    ]));
    if (posNum(stressSBP) && posNum(stressDBP) && stressSBP <= stressDBP) {
      cautions.push(`Stress SBP (${stressSBP}) ≤ Stress DBP (${stressDBP}) — verify BP fields were not swapped.`);
    }

    const restRpp = computeRpp(restHR, restSBP);
    const rawMfr = posNum(input.mfrOverride) ? round(input.mfrOverride, 2) : (restMbf && stressMbf ? round(stressMbf / restMbf, 2) : null);
    const rppAdjRest = restMbf && restRpp ? computeRppAdjustedRest(restMbf, restRpp, 9000) : null;
    const rppAdjMfr = rppAdjRest && stressMbf ? round(stressMbf / rppAdjRest, 2) : null;
    const stressMap = posNum(input.stressMapOverride)
      ? round(input.stressMapOverride, 1)
      : (stressSBP && stressDBP ? round((stressSBP + 2 * stressDBP) / 3, 1) : null);
    const cvr = stressMap && stressMbf ? round(stressMap / stressMbf, 1) : null;

    if (plannedStressor === 'adenosine') {
      cautions.push('AVOID ADENOSINE in heart transplant recipients: 44% vs 4% AV block due to denervated nodal hypersensitivity (2026 ASNC Guideline). Prefer Regadenoson, Dobutamine, or Exercise.');
    }
    if (earlyPostOht) {
      notes.push('Early post-transplant caveat: Denervated tachycardia raises resting MBF and blunts uncorrected MFR — prioritize peak stress MBF and RPP-corrected MFR for serial surveillance.');
    }

    const rppMfrAbn = posNum(rppAdjMfr) ? rppAdjMfr < 2.9 : null;
    const stressAbn = posNum(stressMbf) ? stressMbf < 2.3 : null;
    const cvrAbn = posNum(cvr) ? cvr > 50 : null;
    const chihPositiveCount = [rppMfrAbn, stressAbn, cvrAbn].filter((x) => x === true).length;
    const bravoMissing = lvef === null && !perfusionAbnormal && !posNum(stressMbf) && !posNum(rawMfr);

    criteria.push(
      { name: 'RPP-Adjusted MFR (Chih 2018 < 2.9)', status: rppMfrAbn === null ? 'missing' : rppMfrAbn ? 'abnormal' : 'normal', detail: posNum(rppAdjMfr) ? `${rppAdjMfr} (raw ${rawMfr ?? '—'}, rest RPP ${restRpp.toLocaleString()})` : 'Enter Rest/Stress MBF, Rest HR & SBP' },
      { name: 'Peak Stress MBF (Chih 2018 < 2.3)', status: stressAbn === null ? 'missing' : stressAbn ? 'abnormal' : 'normal', detail: posNum(stressMbf) ? `${stressMbf} mL/min/g` : 'Not entered' },
      { name: 'Coronary Vascular Resistance (MAP ÷ Stress MBF)', status: cvrAbn === null ? 'missing' : cvrAbn ? 'abnormal' : 'normal', detail: posNum(cvr) ? `${cvr} mm Hg·min·g/mL (MAP ${stressMap}; >50 elevated)` : 'Enter Stress SBP & DBP (or MAP)' },
      { name: 'Bravo 2018 Composite Markers', status: bravoMissing ? 'missing' : (!perfusionAbnormal && (lvef === null || lvef >= 50) ? 'normal' : 'abnormal'), detail: `Perfusion ${perfusionAbnormal ? 'Abnormal' : 'Normal'}${lvef !== null ? ` · LVEF ${lvef}%` : ''} (88% accuracy w/ peak MBF)` },
    );

    let severity = 'neutral';
    let grade = 'Enter Heart Transplant PET Parameters';
    let recommendation = 'ISHLT 2023 Class IIa: Enter rest/stress MBF, resting HR/BP, and stress BP to evaluate multiparametric CAV criteria (Chih 2018: >93% sens / >96% spec; Bravo 2018: 88% acc).';
    if (posNum(stressMbf) || posNum(rawMfr)) {
      if (chihPositiveCount >= 2 || (stressAbn && perfusionAbnormal)) {
        severity = 'grade3';
        grade = 'High Suspicion for Moderate-to-Severe CAV';
        recommendation = `Meets ${chihPositiveCount}/3 Chih 2018 CAV thresholds${perfusionAbnormal ? ' with abnormal perfusion' : ''}. Consider invasive coronary angiography + IVUS/OCT correlation and immunosuppression optimization.`;
      } else if (chihPositiveCount === 1 || (posNum(rawMfr) && rawMfr < 2.0)) {
        severity = 'grade2';
        grade = 'Borderline / Early CAV Surveillance Finding';
        recommendation = 'Single abnormal threshold detected. Compare serially using the SAME radiotracer, stressor, and software platform (watch resting hyperemia early post-OHT).';
      } else {
        severity = 'normal';
        grade = 'Low Risk for Significant CAV';
        recommendation = 'Preserved stress MBF and RPP-adjusted MFR support absence of significant CAV. Continue routine serial PET surveillance.';
      }
    }

    const reportText = `Post-Heart Transplant CAV PET Assessment (ISHLT Class IIa): ${grade}.\nRest MBF: ${restMbf ?? '—'} | Stress MBF: ${stressMbf ?? '—'} mL/min/g | Raw MFR: ${rawMfr ?? '—'}${rppAdjMfr !== null ? ` | RPP-Adj MFR: ${rppAdjMfr}` : ''}${cvr !== null ? ` | CVR: ${cvr} mm Hg·min·g/mL` : ''}.`;
    return { branchLabel: 'Heart Transplant CAV · Chih 2018 / Bravo 2018', grade, severity, recommendation, primaryCriteria: criteria, notes, cautions, reportText };
  }

  if (popId === 'cmd') {
    const sex = input.sex === 'male' ? 'male' : 'female';
    const age = posNum(input.age) ? input.age : null;
    const globalRest = posNum(input.globalRest) ? round(input.globalRest, 2) : null;
    const globalStress = posNum(input.globalStress) ? round(input.globalStress, 2) : null;
    const mfr = posNum(input.globalMfrOverride) ? round(input.globalMfrOverride, 2) : (globalRest && globalStress ? round(globalStress / globalRest, 2) : null);
    const cacs = nonNegNum(input.cacs) ? input.cacs : null;
    const obstructiveCadExcluded = Boolean(input.obstructiveCadExcluded);
    const symptomatic = Boolean(input.symptomatic);
    const refine = evaluateRefinePetPercentile(age, sex, mfr, false);

    cautions.push(...collectInvalidFields([
      ['Age', input.age, false],
      ['Global Rest MBF', input.globalRest, false],
      ['Global Stress MBF', input.globalStress, false],
      ['MFR Override', input.globalMfrOverride, false],
      ['CACS', input.cacs, true],
      ['CPT Rest MBF', input.cptRestMbf, false],
      ['CPT Stress MBF', input.cptStressMbf, false],
    ]));

    // Cold Pressor Testing (endothelium-dependent vasomotion)
    const cptRest = posNum(input.cptRestMbf) ? round(input.cptRestMbf, 2) : null;
    const cptStress = posNum(input.cptStressMbf) ? round(input.cptStressMbf, 2) : null;
    const cptTracer = input.cptTracer || 'rb82';
    const cptRef = cptTracer === 'rb82' ? 0.40 : cptTracer === 'n13' ? 0.30 : 0.32;
    const cptDelta = cptRest && cptStress ? round(cptStress - cptRest, 2) : null;

    criteria.push(
      { name: 'Global MFR (CMD threshold < 2.0)', status: mfr === null ? 'missing' : mfr < 2.0 ? 'abnormal' : 'normal', detail: mfr !== null ? `${mfr}${refine ? ` · ${refine.quartileLabel} (${age}y ${sex})` : ''}` : 'Not entered' },
      { name: 'Obstructive CAD Status', status: obstructiveCadExcluded ? 'normal' : (cacs !== null && cacs >= 400 ? 'abnormal' : 'warn'), detail: obstructiveCadExcluded ? 'Excluded (CCTA / invasive cath)' : `Not excluded${cacs !== null ? ` · CACS ${cacs}` : ''}` },
    );
    if (cptDelta !== null) {
      const cptOk = cptDelta >= cptRef * 0.75;
      criteria.push({
        name: `Cold Pressor Test (ΔMBF, ${cptTracer.toUpperCase()} norm ~+${cptRef})`,
        status: cptOk ? 'normal' : 'abnormal',
        detail: `${fmtSigned(cptDelta)} mL/min/g (Rest ${cptRest} → CPT ${cptStress})`,
      });
    }

    if (sex === 'female') {
      notes.push('CENTURY Women (JCMG 2026): Women average ~33% higher resting (1.00 vs 0.75) & stress (2.38 vs 1.90 mL/min/g) CBF with ~10% smaller arteries → ~82% higher chronic endothelial shear stress (ESS), favoring diffuse CAD & lower 14-yr events (16% vs 31.6% MACE).');
    }

    let severity = 'neutral';
    let grade = 'Enter Global Flows for CMD / INOCA Assessment';
    let recommendation = 'Quantitative PET is the noninvasive gold standard for CMD (Gdowski meta-analysis: ~4× mortality, ~5× MACE).';
    if (mfr !== null) {
      if (mfr < 2.0 && obstructiveCadExcluded) {
        severity = 'grade2';
        grade = 'Coronary Microvascular Dysfunction (CMD) Confirmed';
        recommendation = 'Global MFR < 2.0 with obstructive epicardial CAD excluded diagnoses CMD. Initiate intensive risk-factor modification, ACEi/ARB, statin, β-blocker/CCB/ranolazine for symptoms, and aerobic exercise.';
      } else if (mfr < 2.0) {
        severity = 'grade2';
        grade = 'Suspected CMD (Confirm Epicardial Exclusion)';
        recommendation = `Global MFR < 2.0${symptomatic ? ' with INOCA/ANOCA symptoms' : ''}. Rule out non-calcified/obstructive epicardial CAD (CCTA if low CAC, invasive angiography + physiology if high CAC) before confirming isolated CMD.`;
      } else if (cptDelta !== null && cptDelta < cptRef * 0.75) {
        severity = 'grade1';
        grade = 'Endothelial-Dependent Microvascular Dysfunction (Abnormal CPT)';
        recommendation = `Hyperemic MFR (${mfr}) is preserved (endothelium-independent), but blunted Cold Pressor Test response (${fmtSigned(cptDelta)} vs ~+${cptRef}) suggests impaired NO-mediated endothelial vasomotion.`;
      } else {
        severity = 'normal';
        grade = 'Normal Coronary Microvascular Function';
        recommendation = `Preserved global MFR (${mfr} ≥ 2.0) makes significant endothelium-independent CMD unlikely.${refine?.preservedButLowPct ? ` Note: Low REFINE PET percentile (${refine.quartileLabel}) warrants preventive optimization.` : ''}`;
      }
    }

    const reportText = `CMD / INOCA Assessment: ${grade}.\nGlobal MFR: ${mfr ?? '—'}${refine ? ` (${refine.quartileLabel} for ${age}y ${sex})` : ''}${cptDelta !== null ? ` · CPT ΔMBF: ${fmtSigned(cptDelta)} mL/min/g` : ''}.`;
    return { branchLabel: 'CMD / INOCA & CENTURY Women', grade, severity, recommendation, primaryCriteria: criteria, notes, cautions, reportText };
  }

  if (popId === 'confounders') {
    const scenario = input.scenario || 'large_mi';
    const globalMfr = posNum(input.globalMfr) ? round(input.globalMfr, 2) : null;
    const nonInfarctMfr = posNum(input.nonInfarctMfr) ? round(input.nonInfarctMfr, 2) : null;
    const infarctRest = posNum(input.infarctRestMbf) ? round(input.infarctRestMbf, 2) : null;
    const infarctStress = posNum(input.infarctStressMbf) ? round(input.infarctStressMbf, 2) : null;
    const meldScore = nonNegNum(input.meldScore) ? input.meldScore : null;
    const cmSubtype = input.cmSubtype || 'dcm';

    cautions.push(...collectInvalidFields([
      ['Global MFR', input.globalMfr, false],
      ['Non-Infarct MFR', input.nonInfarctMfr, false],
      ['Infarct Rest MBF', input.infarctRestMbf, false],
      ['Infarct Stress MBF', input.infarctStressMbf, false],
      ['MELD Score', input.meldScore, true],
    ]));

    let severity = 'indeterminate';
    let grade = 'Reporting Caution Required';
    let recommendation = '';

    if (scenario === 'large_mi') {
      const infarctMfr = infarctRest && infarctStress ? round(infarctStress / infarctRest, 2) : null;
      grade = 'Large Prior MI — Report Non-Infarct MFR Only';
      severity = nonInfarctMfr !== null && nonInfarctMfr < 2.0 ? 'grade2' : 'indeterminate';
      recommendation = 'In large transmural scar, depressed resting MBF artificially normalizes or elevates infarct-zone MFR. Report peak stress MBF in the infarct territory and MFR ONLY in non-infarct territories (omit contaminated global MFR).';
      criteria.push(
        { name: 'Infarct Zone Peak Stress MBF', status: infarctStress === null ? 'missing' : infarctStress < 1.5 ? 'abnormal' : 'normal', detail: infarctStress !== null ? `${infarctStress} mL/min/g (Rest ${infarctRest ?? '—'}${infarctMfr ? `, artifactual MFR ${infarctMfr}` : ''})` : 'Not entered' },
        { name: 'Non-Infarct Territory MFR', status: nonInfarctMfr === null ? 'missing' : nonInfarctMfr < 2.0 ? 'abnormal' : 'normal', detail: nonInfarctMfr !== null ? `${nonInfarctMfr} (use for risk & remote ischemia)` : 'Not entered' },
      );
    } else if (scenario === 'post_cabg') {
      grade = 'Post-CABG — Reduced Specificity for Graft Patency';
      severity = globalMfr !== null && globalMfr >= 2.0 ? 'normal' : 'indeterminate';
      recommendation = globalMfr !== null && globalMfr >= 2.0
        ? `Preserved global MFR (${globalMfr}) confirms adequate vasodilator response and favorable overall prognosis.`
        : 'Post-CABG MFR is chronically depressed due to extensive native-vessel diffuse CAD/CMD despite patent grafts. Report cautiously with focus on regional perfusion defects, stress MBF, and serial changes.';
      criteria.push({ name: 'Global MFR (Post-CABG)', status: globalMfr === null ? 'missing' : globalMfr >= 2.0 ? 'normal' : 'warn', detail: globalMfr !== null ? `${globalMfr}` : 'Not entered' });
    } else if (scenario === 'esrd') {
      grade = 'ESRD / Dialysis — Diffuse Microvascular Confounder';
      severity = globalMfr !== null && globalMfr >= 2.0 ? 'normal' : 'indeterminate';
      recommendation = 'CKD/ESRD carries a high prevalence of diffuse microvascular disease, reducing specificity of abnormal MFR for focal epicardial CAD and increasing angiography risk. Abnormal MFR remains strongly prognostic for cardiac events.';
      criteria.push({ name: 'Global MFR (ESRD)', status: globalMfr === null ? 'missing' : globalMfr >= 2.0 ? 'normal' : 'warn', detail: globalMfr !== null ? `${globalMfr}` : 'Not entered' });
    } else if (scenario === 'esld') {
      grade = 'Advanced Liver Disease (ESLD) — Caffeine Persistence Risk';
      severity = 'grade2';
      recommendation = `Higher MELD${meldScore !== null ? ` (${meldScore})` : ''} independently predicts persistent serum caffeine (Kitkungvan 2024: 63.3% at 2d, 36.7% at 5d, 33.3% at 7d still ≥1 mg/L!). Use 1-week caffeine abstinence OR dobutamine stress.`;
      criteria.push({ name: 'Caffeine Persistence Risk', status: 'abnormal', detail: meldScore !== null ? `MELD ${meldScore} — extended ≥7-day hold or dobutamine` : '33.3% positive at 7 days post-abstinence' });
    } else if (scenario === 'cardiomyopathy') {
      const subLabels = { dcm: 'Idiopathic / Dilated CM', hcm: 'Hypertrophic CM (HCM)', amyloid: 'Cardiac Amyloidosis', fabry: 'Fabry Disease' };
      const subLabel = subLabels[cmSubtype] || subLabels.dcm;
      if (globalMfr === null) {
        severity = 'indeterminate';
        grade = `${subLabel} — Enter Global MFR (Non-Specific Confounder)`;
        recommendation = `In ${subLabel}, preserved MFR (>2.0) excludes severe ischemic CM/MVD (high NPV), whereas impaired MFR predicts MACE/mortality (Murthy 2018) but does NOT establish ischemic CAD etiology due to elevated LVEDP, fibrosis, and microvascular rarefaction.`;
      } else if (globalMfr > 2.0) {
        severity = 'normal';
        grade = `Preserved MFR — Excludes Severe Ischemic CM (${subLabel})`;
        recommendation = 'Global MFR > 2.0 provides high NPV, making severe multivessel ischemic cardiomyopathy unlikely.';
      } else {
        severity = 'grade2';
        grade = `Impaired MFR in ${subLabel} — Non-Specific Etiology`;
        recommendation = `Impaired MFR in ${subLabel} predicts adverse MACE/mortality (Murthy 2018), but does NOT establish ischemic CAD etiology due to elevated LVEDP, fibrosis, and microvascular rarefaction.`;
      }
      criteria.push({ name: 'Global MFR', status: globalMfr === null ? 'missing' : globalMfr > 2.0 ? 'normal' : 'warn', detail: globalMfr !== null ? `${globalMfr} (${subLabel})` : 'Not entered' });
    } else {
      grade = 'Severe Valvular Regurgitation (MR / AR) — MBFR Invalid';
      severity = 'indeterminate';
      recommendation = 'Per ASNC 2021 Practical Guide (p. 780), quantitative MBFR calculations are invalid in severe mitral or aortic regurgitation. Do not report MBFR for management decisions.';
      criteria.push({ name: 'Valve Exclusion', status: 'abnormal', detail: 'Severe MR / AR invalidates MBFR' });
    }

    const reportText = `Special Population MBF Caveat: ${grade}.\n${recommendation}`;
    return { branchLabel: 'ASNC Table 4 / Murthy Table 6 Confounders', grade, severity, recommendation, primaryCriteria: criteria, notes, cautions, reportText };
  }

  // Quantitative Perfusion CMR (2026 JACC Cardiovasc Imaging Review)
  const restMbf = posNum(input.restMbf) ? round(input.restMbf, 2) : null;
  const stressMbf = posNum(input.stressMbf) ? round(input.stressMbf, 2) : null;
  const mpr = posNum(input.mprOverride) ? round(input.mprOverride, 2) : (restMbf && stressMbf ? round(stressMbf / restMbf, 2) : null);
  const endoMpr = posNum(input.endoMpr) ? round(input.endoMpr, 2) : null;
  const endoEpi = posNum(input.endoEpiRatio) ? round(input.endoEpiRatio, 2) : null;
  const egfr = nonNegNum(input.eGFR) ? input.eGFR : null;
  const priorMiPci = Boolean(input.priorMiPci);
  const nocad = Boolean(input.nocadCmdWorkup);

  cautions.push(...collectInvalidFields([
    ['Rest MBF', input.restMbf, false],
    ['Stress MBF', input.stressMbf, false],
    ['MPR Override', input.mprOverride, false],
    ['Endocardial MPR', input.endoMpr, false],
    ['Endo/Epi Ratio', input.endoEpiRatio, false],
    ['eGFR', input.eGFR, true],
  ]));

  cautions.push('Non-Interchangeability Alert (JCMG 2026): Absolute CMR MBF and PET MBF values are NOT interchangeable. Always use the same modality for serial comparison (MPR shows better cross-modality consistency).');
  if (egfr !== null && egfr < 15) {
    cautions.push(`Severe Renal Impairment (eGFR ${egfr}): Macrocyclic GBCA generally avoided below 15–30 mL/min — consider PET/CT (no renal dose adjustment).`);
  } else if (egfr !== null && egfr < 30) {
    cautions.push(`CKD Stage 4 (eGFR ${egfr} < 30): Macrocyclic GBCAs generally restricted — weigh PET/CT alternative.`);
  }

  const smbfCut = priorMiPci ? 1.43 : 1.94;
  criteria.push(
    { name: priorMiPci ? 'Stress MBF (Prior MI/PCI · Hoek 2025 ≤ 1.43)' : 'Stress MBF (FFR ≤ 0.80 · Kotecha 2019/2020 ≤ 1.94)', status: stressMbf === null ? 'missing' : stressMbf <= smbfCut ? 'abnormal' : 'normal', detail: stressMbf !== null ? `${stressMbf} mL/g/min${priorMiPci ? ' (Se 66% / Spe 60%)' : ' (Se 84–85% / Spe 81–95%)'}` : 'Not entered' },
    { name: nocad ? 'MPR (NOCAD/CMD · Rahman 2021 < 2.19)' : 'MPR (CAD · Crawley 2024 < 1.97)', status: mpr === null ? 'missing' : mpr < (nocad ? 2.19 : 1.97) ? 'abnormal' : 'normal', detail: mpr !== null ? `${mpr} (Rest ${restMbf ?? '—'} → Stress ${stressMbf ?? '—'})` : 'Not entered' },
    { name: 'Prognostic MPR (< 1.50 Sammut / < 1.47 Zhou)', status: mpr === null ? 'missing' : mpr < 1.5 ? 'abnormal' : 'normal', detail: mpr !== null ? (mpr < 1.5 ? `${mpr} — elevated death/MACE risk` : `${mpr} ≥ 1.50`) : 'Optional' },
  );
  if (endoMpr !== null) {
    criteria.push({ name: 'Endocardial MPR (Rahman 2021 < 2.41)', status: endoMpr < 2.41 ? 'abnormal' : 'normal', detail: `${endoMpr} (Se 95% / Spe 72% for MVD)` });
  }
  if (endoEpi !== null) {
    criteria.push({ name: 'Endo/Epi Ratio (Mordini < 0.50)', status: endoEpi < 0.50 ? 'abnormal' : 'normal', detail: `${endoEpi} (Se 87% / Spe 93% for ICA >70%)` });
  }

  let severity = 'neutral';
  let grade = 'Enter Quantitative Perfusion CMR Values';
  let recommendation = 'Reference normal values (Brown 2023, 3.0T BTEX, n=151): Rest 0.62 ± 0.13, Stress 2.24 ± 0.53 mL/g/min, MPR 3.74 ± 1.00.';
  if (stressMbf !== null || mpr !== null) {
    const abnCad = (stressMbf !== null && stressMbf <= smbfCut) || (mpr !== null && mpr < (nocad ? 2.19 : 1.97)) || (endoEpi !== null && endoEpi < 0.50) || (endoMpr !== null && endoMpr < 2.41);
    if (mpr !== null && mpr < 1.47) {
      severity = 'grade3';
      grade = 'High-Risk Impaired CMR Quantitative Perfusion';
      recommendation = `MPR ${mpr} (< 1.47 Zhou 2021 HR 3.14 for MACE; < 1.50 Sammut 2018). High risk for flow-limiting CAD or severe CMD.`;
    } else if (abnCad) {
      severity = 'grade2';
      grade = nocad ? 'Abnormal CMR Perfusion — Suggests CMD / MVD' : 'Abnormal CMR Quantitative Perfusion — Suggests Obstructive CAD';
      recommendation = 'Crosses published 2026 JACC Cardiovasc Imaging Review cutoffs. Correlate with cine function, LGE scar imaging, and dark-rim/motion QC.';
    } else {
      severity = 'normal';
      grade = 'Normal Quantitative Perfusion CMR';
      recommendation = 'Preserved stress MBF and MPR on quantitative CMR. Note: no ionizing radiation makes CMR favorable for serial exams when eGFR ≥ 30.';
    }
  }

  const reportText = `Quantitative Perfusion CMR Assessment (JCMG 2026): ${grade}.\nRest MBF: ${restMbf ?? '—'} | Stress MBF: ${stressMbf ?? '—'} mL/g/min | MPR: ${mpr ?? '—'}${endoMpr !== null ? ` | Endo MPR: ${endoMpr}` : ''}${endoEpi !== null ? ` | Endo/Epi: ${endoEpi}` : ''}.`;
  return { branchLabel: 'Quantitative Perfusion CMR · JCMG 2026', grade, severity, recommendation, primaryCriteria: criteria, notes, cautions, reportText };
}
