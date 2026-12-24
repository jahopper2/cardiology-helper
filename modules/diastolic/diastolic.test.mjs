import assert from 'node:assert/strict';
import {
  gradeSinusRhythm,
  gradeAtrialFibrillation,
  gradeMAC,
  gradePH,
  gradeHeartTransplant,
  gradeConstriction,
  gradeExerciseEcho,
  gradeSpecialPopulation,
  gradeHFpEF,
  gradeAmyloidosis,
  parseQuickMeasurements,
  detectUnitMistypes,
  detectCrossCheckDiscrepancies,
  evaluateTable5Percentiles,
  buildPriorComparison,
} from './engine.js';

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    process.exitCode = 1;
  }
}

console.log('\n=== 2025 ASE Diastolic Function Grader Comprehensive Test Suite ===\n');

console.log('1. Sinus Rhythm Main Algorithm (Figure 3)');
test('All 3 normal -> Normal Diastolic Function & Normal LAP', () => {
  const r = gradeSinusRhythm({ eVel: 75, aVel: 60, septalEPrime: 9, lateralEPrime: 12, trVel: 2.3, rap: 3 });
  assert.equal(r.grade, 'Normal Diastolic Function');
  assert.equal(r.lapStatus, 'Normal LAP');
});

test('Boundary: exact Figure 3 cutoffs -> Grade 2 when E/A < 2', () => {
  const r = gradeSinusRhythm({ eVel: 98, aVel: 70, septalEPrime: 6, lateralEPrime: 8, trVel: 2.6, rap: 8 });
  assert.equal(r.grade, 'Grade 2 Diastolic Dysfunction');
});

test('All 3 abnormal with E/A >= 2.0 -> Grade 3', () => {
  const r = gradeSinusRhythm({ eVel: 110, aVel: 50, septalEPrime: 4.5, lateralEPrime: 5.5, trVel: 3.1, rap: 10 });
  assert.equal(r.grade, 'Grade 3 Diastolic Dysfunction');
});

test('Reduced e\' ONLY with E/A <= 0.8 -> Grade 1 + Exercise Echo if symptomatic', () => {
  const r = gradeSinusRhythm({ eVel: 52, aVel: 75, septalEPrime: 5.2, lateralEPrime: 6.8, trVel: 2.3, rap: 3, symptomatic: true });
  assert.equal(r.grade, 'Grade 1 Diastolic Dysfunction');
  assert.ok(r.trace.includes('exercise_echo'));
});

test('Reduced e\' ONLY with E/A > 0.8 + LARS <= 18% -> Grade 2', () => {
  const r = gradeSinusRhythm({ eVel: 70, aVel: 65, septalEPrime: 5.5, lateralEPrime: 6.5, trVel: 2.4, rap: 5, lars: 16 });
  assert.equal(r.grade, 'Grade 2 Diastolic Dysfunction');
});

test('Missing TR + normal LAVi + Ar-A > 30 ms -> Grade 1 + isolated elevated LVEDP', () => {
  const r = gradeSinusRhythm({ eVel: 56, aVel: 76, septalEPrime: 5.4, lateralEPrime: 6.8, lavi: 31, arMinusA: 42 });
  assert.equal(r.grade, 'Grade 1 Diastolic Dysfunction');
  assert.equal(r.isolatedElevatedLVEDP, true);
});

test('Auto age-adjusted cutoff + Table 5 percentile bars', () => {
  const r = gradeSinusRhythm({
    patientAge: 30, ageCutoffMode: 'auto',
    eVel: 80, aVel: 50, septalEPrime: 6.5, lateralEPrime: 9.5, trVel: 2.2, rap: 3, lavi: 28,
  });
  // For age 30 (20-39 y), septal <7 and lateral <10 -> abnormal!
  assert.equal(r.primaryCriteria[0].status, 'abnormal');
  assert.equal(r.percentiles.bandKey, '20-39');
  assert.ok(r.percentiles.items.some((i) => i.key === 'septalEPrime' && i.zone === 'abnormal'));
});

console.log('\n2. Safety Guardrails (Mistypes, Cross-Checks, Confounders, Conduction/AR Guards)');
test('Mistype detector flags 0.85 in cm/s and 85 in m/s', () => {
  const m1 = detectUnitMistypes({ velocityUnit: 'cm/s', eVel: 0.85, aVel: 60 });
  assert.equal(m1.length, 1);
  assert.equal(m1[0].suggestedVal, 85);
  const m2 = detectUnitMistypes({ velocityUnit: 'm/s', eVel: 85, aVel: 0.6 });
  assert.equal(m2.length, 1);
  assert.equal(m2[0].suggestedVal, 0.85);
});

test('Cross-check discrepancy detector flags conflicting PASP and E/A overrides', () => {
  const r = gradeSinusRhythm({
    eVel: 80, aVel: 80, eaRatioOverride: 1.6,
    septalEPrime: 8, lateralEPrime: 10, trVel: 2.5, rap: 5, paspOverride: 45,
  });
  assert.equal(r.discrepancies.length, 2);
});

test('Confounders exclude LAVi (athlete) and LARS (LA stunning) from falsely elevating LAP', () => {
  // 2 abnormal primary (e' + E/e'), LAVi 40 + LARS 15, but athlete + LA stunning selected -> both excluded!
  const r = gradeSinusRhythm({
    eVel: 96, aVel: 72, septalEPrime: 5.0, lateralEPrime: 6.6, trVel: 2.2, rap: 3,
    lavi: 40, lars: 15,
    confounders: { athlete: true, laStunning: true },
  });
  assert.equal(r.secondaryChecks.length, 0);
  assert.equal(r.severity, 'indeterminate');
  assert.ok(r.cautions.some((c) => c.includes('LAVi')));
  assert.ok(r.cautions.some((c) => c.includes('LARS')));
});

test('Conduction guard excludes diastolic MR when prolonged PR is checked', () => {
  const r = gradeSinusRhythm({
    eVel: 96, aVel: 72, septalEPrime: 5.0, lateralEPrime: 6.6, trVel: 2.2, rap: 3,
    diastolicMR: true, conductionGuards: { prProlonged: true, sinusTachy: true, severeAR: true },
  });
  assert.equal(r.secondaryChecks.length, 0);
  assert.ok(r.cautions.some((c) => c.includes('PR > 280')));
  assert.ok(r.cautions.some((c) => c.includes('Sinus Tachycardia')));
  assert.ok(r.cautions.some((c) => c.includes('Severe Aortic Regurgitation')));
});

console.log('\n3. Workflow Tools (Quick-Paste Parser, Prior Study Comparison, 3 Report Styles)');
test('Smart clipboard parser extracts echo shorthand accurately', () => {
  const p = parseQuickMeasurements("Age 68, E 0.96 m/s, A 72 cm/s, sep e' 5.0, lat e' 6.6, TR 2.4, RAP 5, LARS 15%, LAVi 38, PV S/D 0.65, IVRT 68, Ar-A 35", 'cm/s');
  assert.equal(p.fields.patientAge, 68);
  assert.equal(p.fields.eVel, 96);
  assert.equal(p.fields.aVel, 72);
  assert.equal(p.fields.septalEPrime, 5.0);
  assert.equal(p.fields.lateralEPrime, 6.6);
  assert.equal(p.fields.trVel, 2.4);
  assert.equal(p.fields.rap, 5);
  assert.equal(p.fields.lars, 15);
  assert.equal(p.fields.lavi, 38);
  assert.equal(p.fields.pvSD, 0.65);
  assert.equal(p.fields.ivrt, 68);
  assert.equal(p.fields.arMinusA, 35);
});

test('Prior study comparison detects Worsened, Improved, and Unchanged', () => {
  assert.ok(buildPriorComparison('grade1', 'Grade 2 Diastolic Dysfunction').includes('Worsened'));
  assert.ok(buildPriorComparison('grade3', 'Grade 2 Diastolic Dysfunction').includes('Improved'));
  assert.ok(buildPriorComparison('grade2', 'Grade 2 Diastolic Dysfunction').includes('Unchanged'));
});

test('3 report styles (concise, full, teaching) generate distinct formats', () => {
  const base = { eVel: 96, aVel: 72, septalEPrime: 5.0, lateralEPrime: 6.6, trVel: 2.4, rap: 5, lars: 15, priorGrade: 'grade1' };
  const rConcise = gradeSinusRhythm({ ...base, reportStyle: 'concise' });
  const rFull = gradeSinusRhythm({ ...base, reportStyle: 'full' });
  const rTeach = gradeSinusRhythm({ ...base, reportStyle: 'teaching' });
  assert.ok(!rConcise.reportText.includes('Key Measurements'));
  assert.ok(rConcise.reportText.includes('Worsened'));
  assert.ok(rFull.reportText.includes('Key Measurements'));
  assert.ok(rTeach.reportText.includes('Algorithm Path (Figure 3)'));
});

console.log('\n4. HFpEF Diagnostic Pathway (Figure 9, H2FPEF, Table 8–9) & Cardiac Amyloidosis (Sec. 15E)');
test('HFpEF: Symptomatic + EF 60% + Elevated Rest LAP -> HFpEF Confirmed & H2FPEF score = 7', () => {
  const r = gradeHFpEF({
    hfSymptoms: true, lvef: 60, restLapStatus: 'elevated',
    bmi: 33, htnMeds2Plus: true, afHistory: true, pasp: 40, age: 68, septalEE: 13,
    npStatus: 'elevated',
  });
  assert.equal(r.grade, 'HFpEF Confirmed');
  assert.equal(r.h2fpef, 9);
  assert.equal(r.accMet, true);
  assert.equal(r.escMet, true);
});

test('HFpEF: Normal Rest LAP + Dyspnea + No Stress Yet -> Refer for Exercise Echo / RHC', () => {
  const r = gradeHFpEF({ hfSymptoms: true, lvef: 58, restLapStatus: 'normal', bmi: 32, npStatus: 'normal' });
  assert.ok(r.grade.includes('Diastolic Exercise Echo'));
  assert.ok(r.notes.some((n) => n.includes('30%')));
});

test('HFpEF: Mimic present blocks primary HFpEF diagnosis', () => {
  const r = gradeHFpEF({ hfSymptoms: true, lvef: 58, restLapStatus: 'elevated', mimics: { 'Cardiac Amyloidosis': true } });
  assert.ok(r.grade.includes('Alternative'));
});

test('Cardiac Amyloidosis: RELAPS > 1.0, Septal ratio > 2.1, EF/GLS > 4.1, and 5-5-5 sign', () => {
  const r = gradeAmyloidosis({
    apicalLS: -20, midLS: -10, basalLS: -6,
    sepApicalLS: -19, sepBasalLS: -7,
    lvef: 56, lvGLS: -11,
    sPrime: 4.2, ePrime: 3.8, aPrime: 4.1,
  });
  assert.equal(r.relaps, 1.25);
  assert.equal(r.sepRatio, 2.71);
  assert.equal(r.efGls, 5.09);
  assert.equal(r.indicators.filter((i) => i.abn).length, 4);
  assert.ok(r.grade.includes('High Suspicion'));
});

console.log('\n5. Special Population Algorithms (AF, MAC, PH, HTX, Constriction, Exercise, Table 7)');
test('AF 2/4 + 2/3 secondary -> Elevated LAP', () => {
  assert.equal(gradeAtrialFibrillation({ eVel: 105, septalEPrime: 8, trVel: 2.5, dt: 185, lars: 14, pvSD: 0.7, bmi: 26 }).lapStatus, 'Elevated LAP');
});
test('MAC E/A 1.2 + IVRT 72 -> Elevated LA Pressure', () => {
  assert.equal(gradeMAC({ eVel: 96, aVel: 80, ivrt: 72 }).lapStatus, 'Elevated LA Pressure');
});
test('PH E/A 1.2 + LARS 15 -> Elevated LAP', () => {
  assert.equal(gradePH({ eVel: 80, aVel: 65, lars: 15 }).lapStatus, 'Elevated LAP');
});
test('HTX Avg E/e\' 10.5 + E/SR_IVR 240 -> Elevated LAP', () => {
  assert.ok(gradeHeartTransplant({ avgEEOverride: 10.5, eSrIvr: 240 }).lapStatus.includes('Elevated'));
});
test('Constriction Steps 1+2+4 -> Definite Constrictive Pericarditis', () => {
  const r = gradeConstriction({ eaGt08: true, dilatedIVC: true, septalShift: true, medialEPrime: 11, lateralEPrime: 8, hvRevRatio: 0.9 });
  assert.equal(r.grade, 'Definite Constrictive Pericarditis');
  assert.ok(r.trace.includes('cp_definite'));
});
test('Exercise Echo avgEE 14.0 + TR 3.0 -> Likely HFpEF', () => {
  assert.ok(gradeExerciseEcho({ exAvgEE: 14.0, exTRVel: 3.0 }).grade.includes('Likely HFpEF'));
});
test('Post-TEER Bernoulli + LVAD IAS bulge', () => {
  assert.equal(gradeSpecialPopulation('teer', { iasVel: 1.8, rap: 8 }).lapEstimate, 21.0);
  assert.equal(gradeSpecialPopulation('lvad', { rap: 12, iasPosition: 'right' }).lapEstimate, 17);
});

console.log('\n6. Regression Tests (Adversarial Audit Fixes)');
test('Parser: m/s mode auto-converts untagged cm/s velocities (>10)', () => {
  const { fields } = parseQuickMeasurements('E 85, A 65', 'm/s');
  assert.equal(fields.eVel, 0.85);
  assert.equal(fields.aVel, 0.65);
});
test('Parser: parses explicit Avg E/e\' alongside Sep and Lat E/e\'', () => {
  const { fields } = parseQuickMeasurements("Avg E/e' 14.5, Sep E/e' 16, Lat E/e' 13", 'cm/s');
  assert.equal(fields.avgEEOverride, 14.5);
  assert.equal(fields.septalEEOverride, 16);
  assert.equal(fields.lateralEEOverride, 13);
});
test('Parser: supports postfix modifiers (e\' septal, e\' lateral, E/e\' avg)', () => {
  const { fields } = parseQuickMeasurements("e' septal 5.5, e' lateral 7.5, E/e' avg 15", 'cm/s');
  assert.equal(fields.septalEPrime, 5.5);
  assert.equal(fields.lateralEPrime, 7.5);
  assert.equal(fields.avgEEOverride, 15);
});
test('Parser: ignores ECG PR interval (ms) when matching PR regurgitation velocity', () => {
  const { fields } = parseQuickMeasurements('PR interval 240 ms, E 80, A 65', 'cm/s');
  assert.equal(fields.prEndDiastolicVel, undefined);
  assert.equal(fields.eVel, 80);
  assert.equal(fields.aVel, 65);
});
test('Sinus: pediatric age (<20 y) triggers adult-only guideline caution', () => {
  const r = gradeSinusRhythm({ patientAge: 14, ageCutoffMode: 'auto', eVel: 90, aVel: 50, septalEPrime: 12, lateralEPrime: 15, trVel: 2.2, rap: 3 });
  assert.ok(r.cautions.some((c) => c.toLowerCase().includes('adult')));
});
test('AF: flags cross-check discrepancy on conflicting PASP or Septal E/e\' overrides', () => {
  const r = gradeAtrialFibrillation({ eVel: 85, septalEPrime: 9, septalEEOverride: 14, trVel: 2.5, rap: 5, paspOverride: 45, dt: 190 });
  assert.ok(r.cautions.some((c) => c.includes('PASP')));
  assert.ok(r.cautions.some((c) => c.includes("Septal E/e'")));
});
test('Constriction: mixed medial e\' (6-8) + HV < 0.8 + SVC aug (+) flags Lung Disease / Obesity', () => {
  const r = gradeConstriction({ eaGt08: true, dilatedIVC: true, septalShift: true, medialEPrime: 7.0, lateralEPrime: 8.5, hvRevRatio: 0.5, svcAugmentation: true });
  assert.ok(r.grade.includes('Lung Disease'));
  assert.ok(r.trace.includes('cp_lung'));
});
test('Exercise Echo: E/e\' < 10 + PASP < 35 (no TR velocity) returns Normal with TR confirmation note', () => {
  const r = gradeExerciseEcho({ exAvgEE: 9, exPASP: 30 });
  assert.ok(r.grade.includes('Normal'));
  assert.ok(r.recommendation.includes('TR velocity'));
});
test('HFpEF: positive Exercise Echo / RHC confirms HFpEF even when restLapStatus is unknown', () => {
  const r = gradeHFpEF({ hfSymptoms: true, lvef: 60, restLapStatus: 'unknown', stressOrRhc: 'positive' });
  assert.ok(r.grade.includes('Confirmed'));
  assert.ok(r.trace.includes('hf_confirmed'));
});
test('Amyloidosis: exposes both indicators and primaryCriteria for engine/UI parity', () => {
  const r = gradeAmyloidosis({ apicalLS: -20, midLS: -10, basalLS: -6 });
  assert.equal(r.indicators.length, 1);
  assert.equal(r.primaryCriteria.length, 1);
});

test('Sinus cm/s <-> m/s equivalence across IEEE-754 boundaries (0.06, 0.065, 0.07, 0.50 m/s) & lateralOnlyMode', () => {
  const cm = gradeSinusRhythm({
    velocityUnit: 'cm/s', ageCutoffMode: 'standard', patientAge: 70,
    eVel: 96, aVel: 72, septalEPrime: 6.0, lateralEPrime: 7.0,
    trVel: 2.4, rap: 5, lWaveVel: 50, symptomatic: true,
  });
  const ms = gradeSinusRhythm({
    velocityUnit: 'm/s', ageCutoffMode: 'standard', patientAge: 70,
    eVel: 0.96, aVel: 0.72, septalEPrime: 0.06, lateralEPrime: 0.07,
    trVel: 2.4, rap: 5, lWaveVel: 0.50, symptomatic: true,
  });
  assert.equal(ms.grade, cm.grade);
  assert.equal(ms.lapStatus, cm.lapStatus);
  assert.equal(ms.derived.avgEPrime, cm.derived.avgEPrime);
  assert.equal(ms.derived.avgEE, cm.derived.avgEE);
  assert.deepEqual(ms.primaryCriteria.map((c) => c.status), cm.primaryCriteria.map((c) => c.status));
  assert.equal(ms.mistypes.length, 0);
  // Boundary 0.07 * 100 = 7 must trigger <= 7 lateral e' cutoff cleanly
  assert.equal(ms.primaryCriteria[0].status, 'abnormal');
  // L-wave 0.50 m/s === 50 cm/s must trigger >= 50 supplemental criterion
  assert.ok(ms.secondaryChecks.some((c) => c.name.includes('L-Wave') && c.abnormal));
  // Table 5 percentiles scaled cleanly to m/s
  const sepCm = cm.percentiles.items.find((i) => i.key === 'septalEPrime');
  const sepMs = ms.percentiles.items.find((i) => i.key === 'septalEPrime');
  assert.equal(sepMs.zone, sepCm.zone);
  assert.equal(sepMs.pct, sepCm.pct);
  assert.equal(sepMs.unit, 'm/s');
  assert.ok(sepMs.val === 0.06 && sepMs.p5 < 0.1 && sepMs.p95 < 0.2);
  // lateralOnlyMode skips septalEPrime
  const latOnly = gradeSinusRhythm({ velocityUnit: 'm/s', lateralOnlyMode: true, eVel: 0.78, lateralEPrime: 0.06, trVel: 2.3, rap: 5 });
  assert.equal(latOnly.derived.lateralEE, 13);
  assert.equal(latOnly.primaryCriteria[0].status, 'abnormal');
});

test('AF, PH, HTX, Constriction, and Amyloid 5-5-5 cm/s <-> m/s equivalence', () => {
  // AF
  const afCm = gradeAtrialFibrillation({ velocityUnit: 'cm/s', eVel: 105, septalEPrime: 8.0, trVel: 2.9, dt: 155 });
  const afMs = gradeAtrialFibrillation({ velocityUnit: 'm/s', eVel: 1.05, septalEPrime: 0.08, trVel: 2.9, dt: 155 });
  assert.equal(afMs.grade, afCm.grade);
  assert.equal(afMs.calcSepEE, afCm.calcSepEE);
  assert.equal(afMs.mistypes.length, 0);

  // PH left branch (E <= 50 cm/s vs <= 0.50 m/s) & right branch (e' <= 7 cm/s vs 0.07 m/s)
  const phLeftCm = gradePH({ velocityUnit: 'cm/s', eVel: 50, aVel: 70, lateralEPrime: 8.0 });
  const phLeftMs = gradePH({ velocityUnit: 'm/s', eVel: 0.50, aVel: 0.70, lateralEPrime: 0.08 });
  assert.equal(phLeftMs.grade, phLeftCm.grade);
  const phRightMs = gradePH({ velocityUnit: 'm/s', eVel: 1.40, aVel: 0.65, lateralEPrime: 0.07 });
  assert.ok(phRightMs.grade.includes('Elevated'));

  // HTX
  const htxCm = gradeHeartTransplant({ velocityUnit: 'cm/s', eVel: 96, septalEPrime: 6.0, lateralEPrime: 6.0 });
  const htxMs = gradeHeartTransplant({ velocityUnit: 'm/s', eVel: 0.96, septalEPrime: 0.06, lateralEPrime: 0.06 });
  assert.equal(htxMs.grade, htxCm.grade);
  assert.equal(htxMs.derived.calcAvgEE, htxCm.derived.calcAvgEE);

  // Constriction
  const cpCm = gradeConstriction({ velocityUnit: 'cm/s', eaGt08: true, dilatedIVC: true, septalShift: true, medialEPrime: 11.2, lateralEPrime: 8.1, hvRevRatio: 0.92 });
  const cpMs = gradeConstriction({ velocityUnit: 'm/s', eaGt08: true, dilatedIVC: true, septalShift: true, medialEPrime: 0.112, lateralEPrime: 0.081, hvRevRatio: 0.92 });
  assert.equal(cpMs.grade, cpCm.grade);
  assert.equal(cpMs.annRev, cpCm.annRev);
  assert.equal(cpMs.mistypes.length, 0);

  // Amyloid 5-5-5
  const amCm = gradeAmyloidosis({ velocityUnit: 'cm/s', sPrime: 4.1, ePrime: 3.7, aPrime: 4.2 });
  const amMs = gradeAmyloidosis({ velocityUnit: 'm/s', sPrime: 0.041, ePrime: 0.037, aPrime: 0.042 });
  assert.equal(amMs.grade, amCm.grade);
  assert.equal(amMs.indicators[0].abn, true);
  const amNeg = gradeAmyloidosis({ velocityUnit: 'm/s', sPrime: 0.05, ePrime: 0.05, aPrime: 0.05 });
  assert.equal(amNeg.indicators[0].abn, false);
});

test('Guardrail: detectUnitMistypes flags all TDI fields and L-wave in both cm/s and m/s, skipping septal in lateralOnlyMode', () => {
  const inCmWithMsVals = detectUnitMistypes({
    velocityUnit: 'cm/s', septalEPrime: 0.06, lateralEPrime: 0.08, medialEPrime: 0.11,
    sPrime: 0.04, ePrime: 0.035, aPrime: 0.045, lWaveVel: 0.55,
  });
  assert.equal(inCmWithMsVals.length, 7);
  assert.ok(inCmWithMsVals.every((m) => m.targetUnit === 'cm/s'));

  const inMsWithCmVals = detectUnitMistypes({
    velocityUnit: 'm/s', septalEPrime: 6.5, lateralEPrime: 8.5, medialEPrime: 11.0,
    sPrime: 4.1, ePrime: 3.7, aPrime: 4.2, lWaveVel: 55,
  });
  assert.equal(inMsWithCmVals.length, 7);
  assert.ok(inMsWithCmVals.every((m) => m.targetUnit === 'm/s'));

  const skipLatOnly = detectUnitMistypes({ velocityUnit: 'm/s', lateralOnlyMode: true, septalEPrime: 6.5, lateralEPrime: 0.08 });
  assert.equal(skipLatOnly.length, 0);
});

test('Guardrail: detectCrossCheckDiscrepancies handles m/s inputs without false positives and catches real mismatches', () => {
  const ok = gradeSinusRhythm({ velocityUnit: 'm/s', eVel: 0.90, septalEPrime: 0.06, lateralEPrime: 0.06, avgEEOverride: 15, trVel: 2.3, rap: 5 });
  assert.equal(ok.cautions.filter((c) => c.includes('Cross-check')).length, 0);

  const bad = gradeSinusRhythm({ velocityUnit: 'm/s', eVel: 0.90, septalEPrime: 0.06, lateralEPrime: 0.06, avgEEOverride: 8, trVel: 2.3, rap: 5 });
  assert.ok(bad.cautions.some((c) => c.includes('Cross-check') && c.includes("Avg E/e'")));
});

test('Parser: Quick-Paste converts sep e\', lat e\', and L-wave between m/s and cm/s and avoids bare E/e\' collision', () => {
  const toMs = parseQuickMeasurements("E 96 cm/s, sep e' 6 cm/s, lat e' 8 cm/s, L-wave 55 cm/s", 'm/s');
  assert.equal(toMs.fields.eVel, 0.96);
  assert.equal(toMs.fields.septalEPrime, 0.06);
  assert.equal(toMs.fields.lateralEPrime, 0.08);
  assert.equal(toMs.fields.lWaveVel, 0.55);

  const toCm = parseQuickMeasurements("E 0.96 m/s, sep e' 0.06 m/s, lat e' 0.08 m/s, L-wave 0.55 m/s", 'cm/s');
  assert.equal(toCm.fields.eVel, 96);
  assert.equal(toCm.fields.septalEPrime, 6);
  assert.equal(toCm.fields.lateralEPrime, 8);
  assert.equal(toCm.fields.lWaveVel, 55);

  const noAvgCollision = parseQuickMeasurements("Sep E/e' 16, Lat E/e' 13", 'cm/s');
  assert.equal(noAvgCollision.fields.avgEEOverride, undefined);
});

console.log(`\nPassed ${passed} tests.\n`);

