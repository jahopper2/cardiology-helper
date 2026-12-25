import assert from 'node:assert/strict';
import {
  computeRpp,
  computeRppAdjustedRest,
  classifyCFC,
  evaluateRefinePetPercentile,
  evaluateVasodilatorHR,
  computeStressorDosing,
  evaluateQcChecklist,
  parseMbfQuickPaste,
  gradeMyocardialBloodFlow,
  gradeSpecialPopulation,
  formatOrdinal,
} from './engine.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

console.log('\n=== PET Myocardial Blood Flow (MBF / MFR) Comprehensive Test Suite ===');

console.log('\n1. Core Math, RPP Normalization, RFR & LVEF Reserve');
test('Auto MFR, override precedence, cross-check discrepancy & RPP adjustment (9,000 vs 8,500)', () => {
  assert.equal(computeRpp(98, 158), 15484);
  assert.equal(computeRppAdjustedRest(1.40, 15484, 9000), 0.81);
  assert.equal(computeRppAdjustedRest(1.40, 15484, 8500), 0.77);

  const auto = gradeMyocardialBloodFlow({ globalRest: 0.8, globalStress: 2.0 });
  assert.equal(auto.regions.global.calcMfr, 2.5);
  assert.equal(auto.regions.global.activeMfr, 2.5);

  const disc = gradeMyocardialBloodFlow({ globalRest: 0.8, globalStress: 2.0, globalMfrOverride: 1.9 });
  assert.equal(disc.regions.global.activeMfr, 1.9);
  assert.ok(disc.cautions.some((c) => c.includes('Cross-check')));

  const r9000 = gradeMyocardialBloodFlow({
    globalRest: 1.40, globalStress: 2.21, restHR: 98, restSBP: 158, rppMode: 'rpp_9000',
  });
  assert.equal(r9000.regions.global.rppAdjRest, 0.81);
  assert.equal(r9000.regions.global.activeMfr, 2.73);

  const r8500 = gradeMyocardialBloodFlow({
    globalRest: 1.40, globalStress: 2.21, restHR: 98, restSBP: 158, rppMode: 'rpp_8500',
  });
  assert.equal(r8500.regions.global.rppAdjRest, 0.77);
  assert.equal(r8500.regions.global.activeMfr, 2.87);
});

test('Relative Flow Reserve (RFR) and LVEF Reserve calculation', () => {
  const r = gradeMyocardialBloodFlow({
    ladRest: 1.14, ladStress: 1.74,
    lcxRest: 1.08, lcxStress: 2.08,
    rcaRest: 1.09, rcaStress: 2.90,
    restLvef: 60, stressLvef: 54,
  });
  assert.equal(r.rfr.value, 0.6);
  assert.equal(r.rfr.lowestTerritory, 'LAD');
  assert.equal(r.rfr.referenceTerritory, 'RCA');
  assert.equal(r.lvefReserve, -6);
  assert.equal(r.lvefDrop, true);
});

console.log('\n2. ASNC 2025 Case Compendium (Cases 1–8)');
test('Case 1: Normal MPI, MFR 3.38, CACS 0 -> Normal Low Risk', () => {
  const r = gradeMyocardialBloodFlow({
    age: 58, sex: 'male', globalRest: 1.16, globalStress: 3.94, globalMfrOverride: 3.38,
    perfusionDefect: 'none', restLvef: 62, stressLvef: 68, cacs: 0,
  });
  assert.equal(r.severity, 'normal');
  assert.ok(r.verdictTitle.includes('Normal'));
  assert.ok(r.asncConclusionSentence.includes('Normal MBFR confirms study normalcy'));
});

test('Case 2: Normal MPI + MFR 1.33 + CACS 1545 + LVEF drop -> Balanced MVD High Risk', () => {
  const r = gradeMyocardialBloodFlow({
    age: 71, sex: 'male', globalRest: 0.84, globalStress: 1.11, globalMfrOverride: 1.33,
    perfusionDefect: 'none', restLvef: 60, stressLvef: 54, cacs: 1545,
  });
  assert.equal(r.severity, 'grade3');
  assert.ok(r.verdictTitle.includes('Balanced Multivessel'));
});

test('Case 3: Normal MPI + MFR 1.12 + Absent Splenic Switch-Off -> Non-Diagnostic', () => {
  const r = gradeMyocardialBloodFlow({
    age: 64, sex: 'male', globalRest: 0.91, globalStress: 1.09, globalMfrOverride: 1.12,
    perfusionDefect: 'none', restLvef: 60, stressLvef: 60, splenicSwitchOff: 'absent',
  });
  assert.equal(r.severity, 'indeterminate');
  assert.ok(r.verdictTitle.includes('Non-Diagnostic'));
  assert.ok(r.asncConclusionSentence.includes('does not exclude CAD'));
});

test('Case 4: Normal MPI + MFR 1.81 + Stress 0.98 + CACS 0 + Symptomatic -> CMD/INOCA', () => {
  const r = gradeMyocardialBloodFlow({
    age: 62, sex: 'female', globalRest: 0.54, globalStress: 0.98, globalMfrOverride: 1.81,
    perfusionDefect: 'none', restLvef: 64, stressLvef: 70, cacs: 0, symptomatic: true,
  });
  assert.equal(r.severity, 'grade2');
  assert.ok(r.verdictTitle.includes('CMD'));
});

test('Case 5: Single-vessel LAD defect + concordant LAD MFR 1.53 + remote >=2 -> 1-Vessel CAD', () => {
  const r = gradeMyocardialBloodFlow({
    globalRest: 1.10, globalStress: 2.08, globalMfrOverride: 1.89,
    ladRest: 1.14, ladStress: 1.74, ladMfrOverride: 1.53,
    lcxRest: 1.08, lcxStress: 2.08, lcxMfrOverride: 2.01,
    rcaRest: 1.09, rcaStress: 2.90, rcaMfrOverride: 2.66,
    perfusionDefect: 'single_rev', defectTerritory: 'lad',
  });
  assert.equal(r.severity, 'grade2');
  assert.ok(r.verdictTitle.includes('Single-Vessel Obstructive CAD'));
});

test('Case 6: Single-vessel defect + globally reduced MFR 1.56 -> Upgrade to MVD/LM', () => {
  const r = gradeMyocardialBloodFlow({
    globalRest: 0.76, globalStress: 1.18, globalMfrOverride: 1.56,
    ladRest: 0.71, ladStress: 1.12, ladMfrOverride: 1.57,
    lcxRest: 0.87, lcxStress: 1.45, lcxMfrOverride: 1.66,
    rcaRest: 0.75, rcaStress: 1.30, rcaMfrOverride: 1.47,
    perfusionDefect: 'single_rev', defectTerritory: 'rca', cacs: 916,
  });
  assert.equal(r.severity, 'grade3');
  assert.ok(r.verdictTitle.includes('Multivessel / Left Main'));
});

test('Case 7: High rest MBF (1.40) + preserved stress (2.21) + normal MPI -> High Rest RPP pattern', () => {
  const r = gradeMyocardialBloodFlow({
    globalRest: 1.40, globalStress: 2.21, globalMfrOverride: 1.58,
    restHR: 98, restSBP: 158, perfusionDefect: 'none', restLvef: 68, stressLvef: 74,
  });
  assert.equal(r.severity, 'grade1');
  assert.ok(r.verdictTitle.includes('Elevated Resting MBF'));
});

test('Case 8: Abnormal MPI + MFR 1.11 -> Very High Risk Extensive CAD', () => {
  const r = gradeMyocardialBloodFlow({
    globalRest: 0.38, globalStress: 0.43, globalMfrOverride: 1.11,
    perfusionDefect: 'single_rev', defectTerritory: 'lcx', cacs: 1820,
  });
  assert.equal(r.severity, 'grade3');
  assert.ok(r.verdictTitle.includes('Very High Risk'));
});

console.log('\n3. Guardrails & 18F-Flurpiridaz Software-Specific Cutoffs');
test('QC failure, severe MR/AR, detector saturation, scar artifact & hidden focal branch', () => {
  const qcFail = gradeMyocardialBloodFlow({ qcStatus: 'fail', globalRest: 0.8, globalStress: 2.4 });
  assert.equal(qcFail.severity, 'indeterminate');
  assert.ok(qcFail.verdictTitle.includes('QC Failure'));
  assert.ok(qcFail.asncConclusionSentence.includes('not reported'));

  const mr = gradeMyocardialBloodFlow({ guards: { severeMRAR: true }, globalRest: 0.8, globalStress: 2.4 });
  assert.equal(mr.severity, 'indeterminate');
  assert.ok(mr.verdictTitle.includes('Severe MR'));

  const sat = gradeMyocardialBloodFlow({ globalRest: 1.65, globalStress: 2.5, restHR: 60, restSBP: 115 });
  assert.ok(sat.cautions.some((c) => c.includes('Saturation')));

  const scar = gradeMyocardialBloodFlow({ globalRest: 0.30, globalStress: 0.65, globalMfrOverride: 2.17 });
  assert.ok(scar.cautions.some((c) => c.includes('Scar')));

  const focal = gradeMyocardialBloodFlow({
    globalRest: 0.9, globalStress: 2.1, lcxRest: 0.9, lcxStress: 1.2, worstSegRest: 0.8, worstSegStress: 1.1,
  });
  assert.equal(focal.severity, 'grade1');
  assert.ok(focal.verdictTitle.includes('Focal Regional'));
});

test('18F-Flurpiridaz software-specific cutoffs (ECTb/4DM/QPET) & RAC warning', () => {
  const ectb = gradeMyocardialBloodFlow({ tracer: 'f18_flurpiridaz', software: 'ectb', globalRest: 0.8, globalStress: 2.0 });
  assert.equal(ectb.stressCutoff, 1.6);
  assert.equal(ectb.mfrNormalCutoff, 2.2);

  const fourDm = gradeMyocardialBloodFlow({ tracer: 'f18_flurpiridaz', software: '4dm', globalRest: 0.8, globalStress: 2.0 });
  assert.equal(fourDm.stressCutoff, 1.7);
  assert.equal(fourDm.mfrNormalCutoff, 2.1);

  const qpet = gradeMyocardialBloodFlow({
    tracer: 'f18_flurpiridaz', software: 'qpet', globalRest: 0.8, globalStress: 2.0, guards: { racNotApplied: true },
  });
  assert.equal(qpet.stressCutoff, 1.6);
  assert.equal(qpet.mfrNormalCutoff, 2.2);
  assert.ok(qpet.cautions.some((c) => c.includes('RAC Warning')));
});

console.log('\n4. REFINE PET 2026 Percentiles & CENTURY 2025 CFC Boundaries');
test('REFINE PET 2026 interpolation matches Central Illustration benchmarks & young discordance', () => {
  const old80 = evaluateRefinePetPercentile(80, 'male', 2.6, false);
  assert.ok(old80.approxPercentile >= 70 && old80.approxPercentile <= 78);

  const young40 = evaluateRefinePetPercentile(40, 'male', 2.6, false);
  assert.equal(young40.quartileKey, 'q2');
  assert.ok(young40.approxPercentile >= 35 && young40.approxPercentile <= 45);

  const disc = evaluateRefinePetPercentile(40, 'male', 2.15, false);
  assert.equal(disc.quartileKey, 'q1');
  assert.equal(disc.preservedButLowPct, true);

  const fullDisc = gradeMyocardialBloodFlow({
    age: 40, sex: 'male', globalRest: 0.85, globalStress: 1.83, perfusionDefect: 'none',
  });
  assert.equal(fullDisc.severity, 'grade1');
  assert.ok(fullDisc.verdictTitle.includes('25th Age/Sex Percentile'));

  assert.equal(formatOrdinal(1), '1st');
  assert.equal(formatOrdinal(2), '2nd');
  assert.equal(formatOrdinal(3), '3rd');
  assert.equal(formatOrdinal(11), '11th');
  assert.equal(formatOrdinal(12), '12th');
  assert.equal(formatOrdinal(13), '13th');
  assert.equal(formatOrdinal(23), '23rd');
  assert.equal(formatOrdinal(40), '40th');
});

test('Gould / CENTURY CFC exact 2D nested zone boundaries (L-shaped zones)', () => {
  assert.equal(classifyCFC(0.4, 0.7).id, 'steal');
  assert.equal(classifyCFC(0.83, 1.0).id, 'steal');
  assert.equal(classifyCFC(0.83, 1.27).id, 'severe');
  assert.equal(classifyCFC(0.95, 0.8).id, 'moderate'); // >0.83 stress precludes severe/steal!
  assert.equal(classifyCFC(1.5, 1.0).id, 'mild');
  assert.equal(classifyCFC(1.95, 1.2).id, 'minimal');
  assert.equal(classifyCFC(2.5, 1.5).id, 'normal');
  assert.equal(classifyCFC(1.5, 3.0).id, 'normal');
});

console.log('\n5. Special Populations (CAV, CMD/CPT, Confounders, Quantitative CMR)');
test('Heart Transplant CAV (Chih 2018 + Adenosine AV-block red flag)', () => {
  const r = gradeSpecialPopulation('cav', {
    restMbf: 1.22, stressMbf: 2.05, restHR: 102, restSBP: 134, stressSBP: 124, stressDBP: 78,
    earlyPostOht: true, plannedStressor: 'adenosine',
  });
  assert.equal(r.severity, 'grade3');
  assert.ok(r.cautions.some((c) => c.includes('AVOID ADENOSINE')));
  assert.ok(r.notes.some((n) => n.includes('Early post-transplant')));
});

test('CMD + Cold Pressor Test & ESLD / Large MI / Quantitative CMR', () => {
  const cmd = gradeSpecialPopulation('cmd', {
    sex: 'female', age: 58, globalRest: 0.7, globalStress: 2.1, cptRestMbf: 0.7, cptStressMbf: 0.82, cptTracer: 'rb82',
  });
  assert.equal(cmd.severity, 'grade1'); // Preserved hyperemic MFR, blunted CPT
  assert.ok(cmd.notes.some((n) => n.includes('CENTURY Women')));

  const esld = gradeSpecialPopulation('confounders', { scenario: 'esld', meldScore: 18 });
  assert.ok(esld.recommendation.includes('33.3%'));

  const mi = gradeSpecialPopulation('confounders', {
    scenario: 'large_mi', infarctRestMbf: 0.24, infarctStressMbf: 0.52, nonInfarctMfr: 2.2,
  });
  assert.ok(mi.grade.includes('Non-Infarct MFR Only'));

  const cmr = gradeSpecialPopulation('cmr', { restMbf: 0.8, stressMbf: 1.5, eGFR: 22 });
  assert.equal(cmr.severity, 'grade2');
  assert.ok(cmr.cautions.some((c) => c.includes('eGFR 22')));
  assert.ok(cmr.cautions.some((c) => c.includes('NOT interchangeable')));

  const cmrCmd = gradeSpecialPopulation('cmr', { restMbf: 0.9, stressMbf: 1.85, nocadCmdWorkup: true });
  assert.equal(cmrCmd.severity, 'grade2'); // MPR 2.06 < 2.19
});

console.log('\n6. QC Checklist, Vasodilator HR Response & Weight-Based Dosing');
test('2026 ASNC Table 13 vasodilator %HR response cutoffs', () => {
  assert.equal(evaluateVasodilatorHR('regadenoson', 60, 90).status, 'normal'); // +50% > 40%
  assert.equal(evaluateVasodilatorHR('regadenoson', 60, 75).status, 'warn'); // +25%
  assert.equal(evaluateVasodilatorHR('regadenoson', 60, 66).status, 'abnormal'); // +10% < 15%
  assert.equal(evaluateVasodilatorHR('adenosine', 60, 80).status, 'normal'); // +33.3% > 30%
  assert.equal(evaluateVasodilatorHR('adenosine', 60, 64).status, 'abnormal'); // +6.7% < 10%
  assert.equal(evaluateVasodilatorHR('dipyridamole', 60, 75).status, 'normal'); // +25% > 20%
  assert.equal(evaluateVasodilatorHR('dipyridamole', 60, 63).status, 'abnormal'); // +5% < 7%
});

test('Dipyridamole 60 mg cap, Adenosine uncapped dosing, Seizure-safe reversal & QC Gate', () => {
  const dip = computeStressorDosing({ stressor: 'dipyridamole', weight: 120, weightUnit: 'kg' });
  assert.equal(dip.capped, true);
  assert.ok(dip.numericDose.includes('60 mg'));

  const ad = computeStressorDosing({ stressor: 'adenosine', weight: 120, weightUnit: 'kg' });
  assert.ok(ad.numericDose.includes('16.8 mg/min'));

  const sz = computeStressorDosing({ stressor: 'regadenoson', weight: 80, flags: { activeSeizure6m: true } });
  assert.equal(sz.reversal.seizureAlert, true);
  assert.ok(sz.reversal.primary.includes('IV Caffeine 60 mg'));
  assert.ok(sz.reversal.timing.includes('DO NOT give aminophylline'));
  assert.ok(sz.contraindications.length > 0);

  const qcFail = evaluateQcChecklist({ ctacAligned: 'fail', roiPlaced: 'pass', motionCorrected: 'pass', tacValid: 'pass', fitValid: 'pass' }, 'f18_flurpiridaz');
  assert.equal(qcFail.status, 'fail');
  assert.ok(qcFail.tracerHint.includes('RAC'));
});

console.log('\n7. Quick-Paste Parser & 3-Style Report Generator');
test('Parses shorthand AND tabular Stress/Rest/MBFR & Rest/Stress/MFR formats', () => {
  const t1 = parseMbfQuickPaste('72M, Rb-82, 4DM, CACS 916, LVEF 58->57, single-vessel defect\nStress Rest MBFR\nLAD 1.12 0.71 1.57\nLCx 1.45 0.87 1.66\nRCA 1.30 0.75 1.47\nGlobal 1.18 0.76 1.56');
  assert.equal(t1.fields.age, 72);
  assert.equal(t1.fields.sex, 'male');
  assert.equal(t1.fields.tracer, 'rb82');
  assert.equal(t1.fields.software, '4dm');
  assert.equal(t1.fields.ladStress, 1.12);
  assert.equal(t1.fields.ladRest, 0.71);
  assert.equal(t1.fields.globalMfrOverride, 1.56);
  assert.equal(t1.fields.cacs, 916);
  assert.equal(t1.fields.restLvef, 58);
  assert.equal(t1.fields.stressLvef, 57);

  const t2 = parseMbfQuickPaste('Rest Stress MFR\nGlobal 0.80 2.00 2.50\nLAD 0.75 1.80 2.40');
  assert.equal(t2.fields.globalRest, 0.8);
  assert.equal(t2.fields.globalStress, 2.0);
  assert.equal(t2.fields.ladRest, 0.75);
  assert.equal(t2.fields.ladStress, 1.8);
});

test('Generates 3 distinct report styles (concise, full, teaching)', () => {
  const base = { age: 65, sex: 'male', globalRest: 0.8, globalStress: 2.2, cacs: 0, perfusionDefect: 'none' };
  const c = gradeMyocardialBloodFlow({ ...base, reportStyle: 'concise' }).reportText;
  const f = gradeMyocardialBloodFlow({ ...base, reportStyle: 'full' }).reportText;
  const t = gradeMyocardialBloodFlow({ ...base, reportStyle: 'teaching' }).reportText;
  assert.ok(c.length < f.length && f.length < t.length);
  assert.ok(t.includes('References:'));
});

console.log('\n8. Regression Tests (Adversarial Audit Fixes)');
test('Invalid/negative/zero inputs and physiological sanity cautions across engine, special pops & dosing', () => {
  const bad = gradeMyocardialBloodFlow({
    globalRest: -0.5, globalStress: 0, cacs: -10, sss: -1, sds: -2, restLvef: 120, restHR: 260, stressSBP: 340,
  });
  assert.ok(bad.cautions.some((c) => c.includes('Global Rest MBF')));
  assert.ok(bad.cautions.some((c) => c.includes('Global Stress MBF')));
  assert.ok(bad.cautions.some((c) => c.includes('CACS')));
  assert.ok(bad.cautions.some((c) => c.includes('SSS')));
  assert.ok(bad.cautions.some((c) => c.includes('SDS')));
  assert.ok(bad.cautions.some((c) => c.includes('LVEF') && c.includes('95')));
  assert.ok(bad.cautions.some((c) => c.includes('HR') && c.includes('240')));
  assert.ok(bad.cautions.some((c) => c.includes('SBP') && c.includes('300')));

  const cavBad = gradeSpecialPopulation('cav', {
    restMbf: -1, stressSBP: 75, stressDBP: 110, lvef: null,
  });
  assert.ok(cavBad.cautions.some((c) => c.includes('Rest MBF')));
  assert.ok(cavBad.cautions.some((c) => c.includes('swapped')));
  assert.equal(cavBad.primaryCriteria[3].status, 'missing');

  const cmdBad = gradeSpecialPopulation('cmd', { cacs: -5, globalRest: 0 });
  assert.ok(cmdBad.cautions.some((c) => c.includes('CACS')));
  assert.ok(cmdBad.cautions.some((c) => c.includes('Global Rest MBF')));

  const confBad = gradeSpecialPopulation('confounders', { scenario: 'esld', meldScore: -2 });
  assert.ok(confBad.cautions.some((c) => c.includes('MELD')));

  const cmrBad = gradeSpecialPopulation('cmr', { eGFR: -1, endoMpr: 0 });
  assert.ok(cmrBad.cautions.some((c) => c.includes('eGFR')));
  assert.ok(cmrBad.cautions.some((c) => c.includes('Endocardial MPR')));

  const negW = computeStressorDosing({ stressor: 'adenosine', weight: -5, weightUnit: 'kg' });
  assert.ok(negW.cautions.some((c) => c.includes('Body weight must be > 0')));
  const bigRb = computeStressorDosing({ stressor: 'regadenoson', tracer: 'rb82', weight: 150, weightUnit: 'kg' });
  assert.ok(bigRb.cautions.some((c) => c.includes('> 140 kg')));
});

test('Special populations: valid CSS severity classes (never warn) and blank CM/CAV handling', () => {
  const validSev = new Set(['normal', 'grade1', 'grade2', 'grade3', 'indeterminate', 'neutral']);
  const esld = gradeSpecialPopulation('confounders', { scenario: 'esld', meldScore: 18 });
  assert.ok(validSev.has(esld.severity), `unexpected severity ${esld.severity}`);
  assert.equal(esld.severity, 'grade2');

  const cmBlank = gradeSpecialPopulation('confounders', { scenario: 'cardiomyopathy', cmSubtype: 'hcm' });
  assert.equal(cmBlank.severity, 'indeterminate');
  assert.ok(cmBlank.grade.includes('Enter Global MFR'));
  assert.ok(validSev.has(cmBlank.severity));

  const cmLow = gradeSpecialPopulation('confounders', { scenario: 'cardiomyopathy', cmSubtype: 'amyloid', globalMfr: 1.6 });
  assert.equal(cmLow.severity, 'grade2');
  assert.ok(validSev.has(cmLow.severity));

  const cmHigh = gradeSpecialPopulation('confounders', { scenario: 'cardiomyopathy', cmSubtype: 'dcm', globalMfr: 2.3 });
  assert.equal(cmHigh.severity, 'normal');
});

test('Signed negative deltas (no +- double sign) for HR drop and paradoxical CPT', () => {
  const r = gradeMyocardialBloodFlow({
    globalRest: 0.8, globalStress: 2.1, restHR: 80, stressHR: 72, stressor: 'regadenoson',
  });
  const vasoCrit = r.criteria.find((c) => c.id === 'vaso_hr');
  assert.ok(vasoCrit.detail.includes('-8 bpm') && vasoCrit.detail.includes('-10%'));
  assert.ok(!vasoCrit.detail.includes('+-'));
  assert.ok(!r.notes.join(' ').includes('+-'));
  assert.ok(!r.reportText.includes('+-'));

  const cpt = gradeSpecialPopulation('cmd', {
    sex: 'female', globalRest: 0.7, globalStress: 2.1, cptRestMbf: 0.7, cptStressMbf: 0.55, cptTracer: 'rb82',
  });
  assert.ok(cpt.recommendation.includes('-0.15'));
  assert.ok(!cpt.recommendation.includes('+-'));
});

test('ASNC Case 3 splenicSwitchOff absent stays non-diagnostic even with CACS/flat LVEF; present upgrades', () => {
  const absent = gradeMyocardialBloodFlow({
    globalRest: 0.91, globalStress: 1.09, globalMfrOverride: 1.12,
    perfusionDefect: 'none', restLvef: 60, stressLvef: 60, cacs: 600, splenicSwitchOff: 'absent',
  });
  assert.equal(absent.severity, 'indeterminate');
  assert.ok(absent.verdictTitle.includes('Non-Diagnostic'));
  assert.ok(absent.recommendation.includes('High-risk markers'));

  const present = gradeMyocardialBloodFlow({
    globalRest: 0.91, globalStress: 1.09, globalMfrOverride: 1.12,
    perfusionDefect: 'none', restLvef: 60, stressLvef: 60, cacs: 600, splenicSwitchOff: 'present',
  });
  assert.equal(present.severity, 'grade3');
  assert.ok(present.verdictTitle.includes('Balanced Multivessel'));
});

test('single_rev defect concordance: concordant, preserved-artifact, and discordant-remote', () => {
  const concordant = gradeMyocardialBloodFlow({
    globalRest: 1.10, globalStress: 2.08, globalMfrOverride: 1.89,
    ladRest: 1.14, ladStress: 1.74, ladMfrOverride: 1.53,
    lcxRest: 1.08, lcxStress: 2.08, lcxMfrOverride: 2.01,
    rcaRest: 1.09, rcaStress: 2.90, rcaMfrOverride: 2.66,
    perfusionDefect: 'single_rev', defectTerritory: 'lad',
  });
  assert.equal(concordant.severity, 'grade2');
  assert.ok(concordant.verdictTitle.includes('Single-Vessel Obstructive CAD'));

  const artifact = gradeMyocardialBloodFlow({
    globalRest: 0.85, globalStress: 2.30,
    ladRest: 0.85, ladStress: 2.35,
    lcxRest: 0.85, lcxStress: 2.25,
    rcaRest: 0.85, rcaStress: 2.30,
    perfusionDefect: 'single_rev', defectTerritory: 'lad',
  });
  assert.equal(artifact.severity, 'grade1');
  assert.ok(artifact.verdictTitle.includes('Preserved Flow'));
  assert.ok(artifact.trace.includes('discordant_preserved'));

  const remote = gradeMyocardialBloodFlow({
    globalRest: 0.85, globalStress: 1.90,
    ladRest: 0.85, ladStress: 2.20,
    lcxRest: 0.85, lcxStress: 2.10,
    rcaRest: 0.85, rcaStress: 1.15,
    perfusionDefect: 'single_rev', defectTerritory: 'lad',
  });
  assert.equal(remote.severity, 'grade2');
  assert.ok(remote.verdictTitle.includes('Remote Territory Flow Reduced'));
  assert.ok(remote.verdictTitle.includes('RCA'));
});

test('Territorial-only, worst-segment-only, stress-only SVG trace, SSS, RPP, severeMRAR & steal note', () => {
  const terrOnly = gradeMyocardialBloodFlow({
    ladRest: 0.8, ladStress: 1.1, lcxRest: 0.8, lcxStress: 1.2,
  });
  assert.equal(terrOnly.severity, 'grade2');
  assert.ok(terrOnly.verdictTitle.includes('Multivessel Regional Flow Reduction'));

  const wsOnly = gradeMyocardialBloodFlow({ worstSegRest: 0.8, worstSegStress: 1.1 });
  assert.equal(wsOnly.severity, 'grade1');
  assert.ok(wsOnly.verdictTitle.includes('Worst Segment'));

  const stressOnlyOk = gradeMyocardialBloodFlow({ globalStress: 2.4 });
  assert.ok(stressOnlyOk.trace.includes('mfr_gt2') && stressOnlyOk.trace.includes('low_risk_normal'));
  const stressOnlyLow = gradeMyocardialBloodFlow({ globalStress: 1.2 });
  assert.ok(stressOnlyLow.trace.includes('mfr_12_17') && stressOnlyLow.trace.includes('mvd_vs_cmd'));

  const rppN13 = gradeMyocardialBloodFlow({
    tracer: 'n13', globalRest: 1.40, globalStress: 2.21, restHR: 98, restSBP: 158, rppMode: 'rpp_9000', sss: 8, sds: 4,
  });
  assert.ok(rppN13.notes.some((n) => n.includes('RPP correction applied')));
  assert.ok(rppN13.criteria.find((c) => c.id === 'perfusion').detail.includes('SSS 8'));
  assert.ok(rppN13.reportText.includes('SSS 8'));

  const rppOvrOnly = gradeMyocardialBloodFlow({
    globalMfrOverride: 1.6, restHR: 98, restSBP: 158, rppMode: 'rpp_9000',
  });
  assert.ok(rppOvrOnly.cautions.some((c) => c.includes('override-only MFR')));
  assert.ok(!rppOvrOnly.reportText.includes('RPP-adjusted to'));

  const mrBlocked = gradeMyocardialBloodFlow({
    guards: { severeMRAR: true }, age: 65, sex: 'male',
    globalRest: 0.8, globalStress: 2.0, ladStress: 1.6, rcaStress: 2.4,
  });
  assert.ok(!mrBlocked.reportText.includes('Relative Flow Reserve'));
  assert.ok(!mrBlocked.reportText.includes('REFINE PET'));

  assert.equal(evaluateRefinePetPercentile(40, 'male', 2.00, false).preservedButLowPct, false);
  assert.equal(evaluateRefinePetPercentile(40, 'male', 2.15, false).preservedButLowPct, true);

  const steal = gradeMyocardialBloodFlow({
    globalRest: 0.38, globalStress: 0.43, globalMfrOverride: 1.11,
    lcxRest: 0.41, lcxStress: 0.35, lcxMfrOverride: 0.85,
  });
  assert.ok(steal.notes.some((n) => n.includes('Myocardial Steal') && n.includes('LCx')));
});

test('parseMbfQuickPaste adversarial inputs: pipe single-line, aliases, commas, defect territory & false-positive guards', () => {
  const pipe = parseMbfQuickPaste('72M, Rb-82, 4DM, Stress Rest MBFR | LAD 1.12 0.71 1.57 | LCx 1.45 0.87 1.66 | RCA 1.30 0.75 1.47 | Global 1.18 0.76 1.56, CACS 916');
  assert.equal(pipe.fields.age, 72);
  assert.equal(pipe.fields.ladStress, 1.12);
  assert.equal(pipe.fields.ladRest, 0.71);
  assert.equal(pipe.fields.lcxStress, 1.45);
  assert.equal(pipe.fields.rcaRest, 0.75);
  assert.equal(pipe.fields.globalStress, 1.18);
  assert.equal(pipe.fields.globalRest, 0.76);
  assert.equal(pipe.fields.cacs, 916);

  const labeled = parseMbfQuickPaste('Myocardium Rest MBF 0.80, Stress MBF 2.00, MFR 2.50, CACS 1,545, Rest SBP 158, Stress SBP 140, SSS 8, single-vessel LAD defect, 17-segment polar map, drink water');
  assert.equal(labeled.fields.globalRest, 0.8);
  assert.equal(labeled.fields.globalStress, 2.0);
  assert.equal(labeled.fields.globalMfrOverride, 2.5);
  assert.equal(labeled.fields.cacs, 1545);
  assert.equal(labeled.fields.restSBP, 158);
  assert.equal(labeled.fields.stressSBP, 140);
  assert.equal(labeled.fields.sss, 8);
  assert.equal(labeled.fields.perfusionDefect, 'single_rev');
  assert.equal(labeled.fields.defectTerritory, 'lad');
  assert.equal(labeled.fields.worstSegRest, undefined);
  assert.equal(labeled.fields.tracer, undefined); // plain "water" must NOT trigger o15

  const inlineReg = parseMbfQuickPaste('Global 0.90/2.10, LAD Rest 0.75, Stress 1.80, O-15 water');
  assert.equal(inlineReg.fields.globalRest, 0.9);
  assert.equal(inlineReg.fields.ladRest, 0.75);
  assert.equal(inlineReg.fields.ladStress, 1.8);
  assert.equal(inlineReg.fields.tracer, 'o15');
});

console.log(`\nPassed ${passed} tests.\n`);
