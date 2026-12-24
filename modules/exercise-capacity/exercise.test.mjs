import assert from 'node:assert/strict';
import {
  parseDurationMinutes,
  formatMinutesToMinSec,
  computeACSMTreadmillMETs,
  computeACSMCycleMETs,
  computePredictedMETs,
  computeMPHR,
  parseExerciseQuickPaste,
  gradeExerciseCapacity,
  gradeDASI,
} from './engine.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

console.log('\n=== Exercise Capacity Module Comprehensive Test Suite ===');

console.log('\n1. Duration Parsing & Protocol METs');
test('Parses mm:ss, m s, and decimal minutes accurately', () => {
  assert.equal(parseDurationMinutes('8:30'), 8.5);
  assert.equal(parseDurationMinutes('10:00'), 10);
  assert.equal(parseDurationMinutes('7m 15s'), 7.25);
  assert.equal(parseDurationMinutes('9.5'), 9.5);
  assert.equal(parseDurationMinutes('8:75'), null);
  assert.equal(formatMinutesToMinSec(8.5), '8:30');
});

test('Standard Bruce exact stage anchors match published METs', () => {
  assert.equal(gradeExerciseCapacity({ protocol: 'bruce', duration: '3:00' }).achievedMets, 4.6);
  assert.equal(gradeExerciseCapacity({ protocol: 'bruce', duration: '6:00' }).achievedMets, 7.0);
  assert.equal(gradeExerciseCapacity({ protocol: 'bruce', duration: '9:00' }).achievedMets, 10.1);
  assert.equal(gradeExerciseCapacity({ protocol: 'bruce', duration: '12:00' }).achievedMets, 12.9);
  assert.equal(gradeExerciseCapacity({ protocol: 'bruce', duration: '15:00' }).achievedMets, 15.0);
});

test('Modified Bruce & Naughton stage anchors match published METs', () => {
  assert.equal(gradeExerciseCapacity({ protocol: 'mod_bruce', duration: '3:00' }).achievedMets, 2.3);
  assert.equal(gradeExerciseCapacity({ protocol: 'mod_bruce', duration: '9:00' }).achievedMets, 4.6);
  assert.equal(gradeExerciseCapacity({ protocol: 'naughton', duration: '6:00' }).achievedMets, 4.0);
  assert.equal(gradeExerciseCapacity({ protocol: 'naughton', duration: '12:00' }).achievedMets, 7.0);
});

test('ACSM Custom Treadmill (Walking vs Running) and Cycle Ergometer equations', () => {
  const walk = computeACSMTreadmillMETs(3.4, 14, 'mph', 'auto');
  assert.equal(walk.equation, 'ACSM Walking');
  assert.ok(walk.mets >= 10.0 && walk.mets <= 10.3);

  const run = computeACSMTreadmillMETs(6.0, 2, 'mph', 'auto');
  assert.equal(run.equation, 'ACSM Running');
  assert.ok(run.mets >= 10.5 && run.mets <= 11.5);

  const cyc = computeACSMCycleMETs(175, 80, 'kg');
  assert.equal(cyc.vo2, 30.6);
  assert.equal(cyc.mets, 8.8);
});

console.log('\n2. Age/Sex Predicted METs & Functional Classification');
test('VA/Morris (Men) and Gulati (Women) predicted METs formulas', () => {
  assert.equal(computePredictedMETs(60, 'male').mets, 9.0);
  assert.equal(computePredictedMETs(60, 'female').mets, 6.9);
  assert.equal(computePredictedMETs(120, 'female').mets, 2.0); // safe clamp
});

test('Classifies preserved (>=100%), mildly reduced (<85%), and severely reduced (<50% / <4 METs)', () => {
  const preserved = gradeExerciseCapacity({ age: 52, sex: 'male', protocol: 'bruce', duration: '10:30' });
  assert.equal(preserved.severity, 'normal');
  assert.ok(preserved.pctPredictedMets >= 100);

  const mild = gradeExerciseCapacity({ age: 60, sex: 'male', protocol: 'direct', directMets: 7.0 });
  assert.equal(mild.severity, 'grade1'); // 7.0 / 9.0 = 78%

  const severe = gradeExerciseCapacity({ age: 60, sex: 'male', protocol: 'direct', directMets: 3.5 });
  assert.equal(severe.severity, 'grade3');
});

console.log('\n3. Duke Treadmill Score, Chronotropic Index, HRR & BP Guardrails');
test('Duke Treadmill Score exact risk boundaries (+5 low, -10..+4 interm, <= -11 high)', () => {
  const low = gradeExerciseCapacity({ protocol: 'bruce', duration: '10:00', stDeviationMm: 1.0, anginaIndex: 0 });
  assert.equal(low.dts, 5.0);
  assert.equal(low.dtsStatus, 'normal');

  const interm = gradeExerciseCapacity({ protocol: 'bruce', duration: '8:00', stDeviationMm: 2.0, anginaIndex: 1 });
  assert.equal(interm.dts, -6.0);
  assert.equal(interm.dtsStatus, 'warn');

  const high = gradeExerciseCapacity({ protocol: 'bruce', duration: '4:00', stDeviationMm: 2.0, anginaIndex: 2 });
  assert.equal(high.dts, -14.0);
  assert.equal(high.dtsStatus, 'abnormal');
  assert.equal(high.severity, 'grade3');
});

test('MPHR formulas (Fox, Gulati Women, Tanaka) & Chronotropic Index with BB cutoff', () => {
  assert.equal(computeMPHR(50, 'male', 'auto_sex').mphr, 170);
  assert.equal(computeMPHR(50, 'female', 'auto_sex').mphr, 162);
  assert.equal(computeMPHR(50, 'male', 'tanaka').mphr, 173);

  // Off BB: CI = (130 - 70) / (160 - 70) = 60/90 = 0.67 -> abnormal (<0.80)
  const offBB = gradeExerciseCapacity({ age: 60, sex: 'male', restHR: 70, peakHR: 130, onBetaBlocker: false });
  assert.equal(offBB.chronotropicIndex, 0.67);
  assert.equal(offBB.ciStatus, 'abnormal');

  // Same values ON BB: 0.67 >= 0.62 -> normal!
  const onBB = gradeExerciseCapacity({ age: 60, sex: 'male', restHR: 70, peakHR: 130, onBetaBlocker: true });
  assert.equal(onBB.ciStatus, 'normal');
});

test('Protocol-specific HRR-1 cutoffs (<=12 upright vs <=18 immediate supine) & HRR-2 (<=22)', () => {
  // Drop of 15 bpm: Normal on active upright cooldown, Abnormal on immediate supine stress echo!
  const upright = gradeExerciseCapacity({ peakHR: 150, hrRec1: 135, recoveryMode: 'upright_cooldown' });
  assert.equal(upright.hrr1, 15);
  assert.equal(upright.hrr1Status, 'normal');

  const supine = gradeExerciseCapacity({ peakHR: 150, hrRec1: 135, recoveryMode: 'supine_immediate' });
  assert.equal(supine.hrr1, 15);
  assert.equal(supine.hrr1Status, 'abnormal');

  const r2 = gradeExerciseCapacity({ peakHR: 150, hrRec2: 128 });
  assert.equal(r2.hrr2, 22);
  assert.equal(r2.hrr2Status, 'abnormal');
});

test('Blood pressure red flags (exertional hypotension, sex-specific hypertensive response) & sanity checks', () => {
  const hypo = gradeExerciseCapacity({ age: 65, sex: 'male', protocol: 'bruce', duration: '7:00', restSBP: 130, peakSBP: 118 });
  assert.equal(hypo.exertionalHypotension, true);
  assert.equal(hypo.bpStatus, 'abnormal');
  assert.equal(hypo.severity, 'grade3');

  const htnF = gradeExerciseCapacity({ age: 55, sex: 'female', restSBP: 125, peakSBP: 195 });
  assert.equal(htnF.hypertensiveResponse, true);
  assert.equal(htnF.bpStatus, 'warn');

  const badHR = gradeExerciseCapacity({ restHR: 90, peakHR: 80, hrRec1: 100 });
  assert.ok(badHR.cautions.some((c) => c.includes('Peak HR')));
  assert.ok(badHR.cautions.some((c) => c.includes('1-min Recovery HR')));

  const cross = gradeExerciseCapacity({ protocol: 'bruce', duration: '9:00', directMets: 6.0 });
  assert.ok(cross.cautions.some((c) => c.includes('Cross-check')));
});

console.log('\n4. Quick-Paste Parser & DASI Calculator');
test('Quick-Paste extracts stress test shorthand accurately', () => {
  const { fields } = parseExerciseQuickPaste('62M, Bruce 8:30, on BB, Rest HR 68, Peak HR 148, HR 1min 132, Rest BP 128/78, Peak BP 178/82, ST 1.5mm, angina 1');
  assert.equal(fields.age, 62);
  assert.equal(fields.sex, 'male');
  assert.equal(fields.protocol, 'bruce');
  assert.equal(fields.duration, '8:30');
  assert.equal(fields.onBetaBlocker, true);
  assert.equal(fields.restHR, 68);
  assert.equal(fields.peakHR, 148);
  assert.equal(fields.hrRec1, 132);
  assert.equal(fields.restSBP, 128);
  assert.equal(fields.restDBP, 78);
  assert.equal(fields.peakSBP, 178);
  assert.equal(fields.peakDBP, 82);
  assert.equal(fields.stDeviationMm, 1.5);
  assert.equal(fields.anginaIndex, 1);
});

test('DASI computes exact score, VO2, METs, and ACC/AHA >= 4 METs threshold', () => {
  const empty = gradeDASI({});
  assert.equal(empty.score, 0);
  assert.equal(empty.vo2, 9.6);
  assert.equal(empty.mets, 2.7);
  assert.equal(empty.meetsPeriOp4Mets, false);

  const all = gradeDASI({ d1: true, d2: true, d3: true, d4: true, d5: true, d6: true, d7: true, d8: true, d9: true, d10: true, d11: true, d12: true });
  assert.equal(all.score, 58.2);
  assert.equal(all.vo2, 34.6);
  assert.equal(all.mets, 9.9);
  assert.equal(all.meetsPeriOp4Mets, true);
  assert.equal(all.meetsMetsStudy34, true);
});

console.log('\n5. Regression Tests (Adversarial Audit Fixes)');
test('High-risk escalation preserves functional capacity pill accuracy and escalates headline', () => {
  const r = gradeExerciseCapacity({
    age: 58, sex: 'male', protocol: 'bruce', duration: '12:00',
    restSBP: 140, peakSBP: 118, stDeviationMm: 0, anginaIndex: 0,
  });
  assert.equal(r.capacitySeverity, 'normal');
  assert.equal(r.severity, 'grade3');
  assert.equal(r.highRiskEscalated, true);
  assert.ok(r.verdictTitle.includes('High-Risk Stress Findings'));
  assert.equal(r.criteria.find((c) => c.id === 'mets').status, 'normal');
  assert.equal(r.criteria.find((c) => c.id === 'bp').status, 'abnormal');
});

test('Balke-Ware female stages, protocol-scoped stale fields & BP negative delta formatting', () => {
  const bf3 = gradeExerciseCapacity({ protocol: 'balke_f', duration: '3:00' });
  const bf31 = gradeExerciseCapacity({ protocol: 'balke_f', duration: 3.1 });
  assert.equal(bf3.stageLabel, 'Stage 1 (3 mph / 0% grade)');
  assert.equal(bf31.stageLabel, 'Stage 2 (3 mph / 2.5% grade)');

  const cyc = gradeExerciseCapacity({ protocol: 'cycle', watts: 150, weight: 75, duration: '9:00', speed: -2 });
  assert.equal(cyc.durationMin, null);
  assert.ok(!cyc.cautions.some((c) => c.includes('Speed')));

  const bp = gradeExerciseCapacity({ restSBP: 140, peakSBP: 135 });
  assert.ok(!bp.bpDetail.includes('+-'));
  assert.ok(bp.bpDetail.includes('Δ−5'));
});

test('Quick-Paste parser guards w/o angina, off BB, Naughton age ordering, HRR-1 & DASI > 34', () => {
  const p1 = parseExerciseQuickPaste('62M, Bruce 8m 30s, off BB, Peak HR 148 w/o angina, HRR1 14, ST -1.5mm');
  assert.equal(p1.fields.protocol, 'bruce');
  assert.equal(p1.fields.onBetaBlocker, false);
  assert.equal(p1.fields.hrRec1, 134);
  assert.equal(p1.fields.stDeviationMm, 1.5);
  assert.equal(p1.fields.anginaIndex, 0);

  const p2 = parseExerciseQuickPaste('Naughton 12m, 58F');
  assert.equal(p2.fields.age, 58);
  assert.equal(p2.fields.sex, 'female');
  assert.equal(p2.fields.protocol, 'naughton');

  const at34 = gradeDASI({ d5: true, d8: true, d12: true, d11: true, d9: true });
  assert.equal(at34.score, 34);
  assert.equal(at34.meetsMetsStudy34, false);
});

console.log(`\nPassed ${passed} tests.\n`);
