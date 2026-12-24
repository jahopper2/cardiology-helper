/**
 * Cardiology Helper — Module 2: Exercise Capacity & Stress Test Engine
 *
 * Evidence basis:
 * - ACSM Guidelines for Exercise Testing & Prescription (Walking/Running/Cycle VO2 equations)
 * - Bruce, Modified Bruce, Naughton, and Balke-Ware protocol stage tables
 * - Age- & sex-predicted METs: VA/Morris (Men: 18 - 0.15*Age) & St. James/Gulati (Women: 14.7 - 0.13*Age)
 * - Duke Treadmill Score (Mark et al., NEJM 1991)
 * - Max Predicted HR: Fox (220 - Age), Gulati Women (206 - 0.88*Age), Tanaka (208 - 0.7*Age)
 * - Chronotropic Index: <0.80 off BB (Lauer et al.), <0.62 on BB (Khan et al., JACC 2005)
 * - Heart Rate Recovery: <=12 bpm at 1 min active cooldown (Cole, NEJM 1999);
 *   <=18 bpm at 1 min immediate supine/echo (Watanabe, Circulation 2001);
 *   <=22 bpm at 2 min passive recovery (Shetler, JACC 2001)
 * - Duke Activity Status Index (DASI; Hlatky et al., Am J Cardiol 1989)
 */

import { isNum, posNum, nonNegNum, round, collectInvalidFields } from '../../shared/utils.js';

export const BRUCE_STAGES = [
  { stage: '1', minEnd: 3, mph: 1.7, grade: 10, mets: 4.6 },
  { stage: '2', minEnd: 6, mph: 2.5, grade: 12, mets: 7.0 },
  { stage: '3', minEnd: 9, mph: 3.4, grade: 14, mets: 10.1 },
  { stage: '4', minEnd: 12, mph: 4.2, grade: 16, mets: 12.9 },
  { stage: '5', minEnd: 15, mph: 5.0, grade: 18, mets: 15.0 },
  { stage: '6', minEnd: 18, mph: 5.5, grade: 20, mets: 16.9 },
  { stage: '7', minEnd: 21, mph: 6.0, grade: 22, mets: 19.1 },
];

export const MOD_BRUCE_STAGES = [
  { stage: '0', minEnd: 3, mph: 1.7, grade: 0, mets: 2.3 },
  { stage: '0.5', minEnd: 6, mph: 1.7, grade: 5, mets: 3.5 },
  { stage: '1', minEnd: 9, mph: 1.7, grade: 10, mets: 4.6 },
  { stage: '2', minEnd: 12, mph: 2.5, grade: 12, mets: 7.0 },
  { stage: '3', minEnd: 15, mph: 3.4, grade: 14, mets: 10.1 },
  { stage: '4', minEnd: 18, mph: 4.2, grade: 16, mets: 12.9 },
  { stage: '5', minEnd: 21, mph: 5.0, grade: 18, mets: 15.0 },
];

export const NAUGHTON_STAGES = [
  { stage: '1', minEnd: 2, mph: 2.0, grade: 0.0, mets: 2.0 },
  { stage: '2', minEnd: 4, mph: 2.0, grade: 3.5, mets: 3.0 },
  { stage: '3', minEnd: 6, mph: 2.0, grade: 7.0, mets: 4.0 },
  { stage: '4', minEnd: 8, mph: 2.0, grade: 10.5, mets: 5.0 },
  { stage: '5', minEnd: 10, mph: 2.0, grade: 14.0, mets: 6.0 },
  { stage: '6', minEnd: 12, mph: 2.0, grade: 17.5, mets: 7.0 },
  { stage: '7', minEnd: 14, mph: 3.0, grade: 12.5, mets: 8.0 },
  { stage: '8', minEnd: 16, mph: 3.0, grade: 15.0, mets: 9.0 },
  { stage: '9', minEnd: 18, mph: 3.0, grade: 17.5, mets: 10.0 },
  { stage: '10', minEnd: 20, mph: 3.0, grade: 20.0, mets: 11.0 },
];

export const DASI_ITEMS = [
  { id: 'd1', weight: 2.75, label: 'Take care of self (eating, dressing, bathing, using toilet)' },
  { id: 'd2', weight: 1.75, label: 'Walk indoors, such as around the house' },
  { id: 'd3', weight: 2.75, label: 'Walk a block or two on level ground' },
  { id: 'd4', weight: 5.50, label: 'Climb a flight of stairs or walk up a hill' },
  { id: 'd5', weight: 8.00, label: 'Run a short distance' },
  { id: 'd6', weight: 2.70, label: 'Light housework (dusting, washing dishes)' },
  { id: 'd7', weight: 3.50, label: 'Moderate housework (vacuuming, sweeping floors, carrying groceries)' },
  { id: 'd8', weight: 8.00, label: 'Heavy housework (scrubbing floors, lifting/moving heavy furniture)' },
  { id: 'd9', weight: 4.50, label: 'Yardwork (raking leaves, weeding, pushing a power mower)' },
  { id: 'd10', weight: 5.25, label: 'Have sexual relations' },
  { id: 'd11', weight: 6.00, label: 'Moderate recreational activities (golf, bowling, dancing, doubles tennis)' },
  { id: 'd12', weight: 7.50, label: 'Strenuous sports (swimming, singles tennis, football, basketball, skiing)' },
];

/**
 * Parse duration string like "8:30", "8m 30s", "8.5 min", "45s", or numeric minutes "8.5" into decimal minutes.
 */
export function parseDurationMinutes(raw) {
  if (isNum(raw)) return raw > 0 ? raw : null;
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  if (!s) return null;
  const colon = s.match(/^(\d+)\s*:\s*(\d{1,2})$/);
  if (colon) {
    const mins = Number(colon[1]);
    const secs = Number(colon[2]);
    if (secs >= 60) return null;
    const total = mins + secs / 60;
    return total > 0 ? round(total, 2) : null;
  }
  const ms = s.match(/^(\d+)\s*m(?:in(?:s|utes?)?)?\s*(\d{1,2})\s*s(?:ec(?:s|onds?)?)?$/i);
  if (ms) {
    const mins = Number(ms[1]);
    const secs = Number(ms[2]);
    if (secs >= 60) return null;
    const total = mins + secs / 60;
    return total > 0 ? round(total, 2) : null;
  }
  const minOnly = s.match(/^(\d+(?:\.\d+)?)\s*m(?:in(?:s|utes?)?)?$/i);
  if (minOnly) {
    const mins = Number(minOnly[1]);
    return Number.isFinite(mins) && mins > 0 ? round(mins, 2) : null;
  }
  const secOnly = s.match(/^(\d+(?:\.\d+)?)\s*s(?:ec(?:s|onds?)?)?$/i);
  if (secOnly) {
    const secs = Number(secOnly[1]);
    return Number.isFinite(secs) && secs > 0 ? round(secs / 60, 2) : null;
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? round(n, 2) : null;
}

export function formatMinutesToMinSec(mins) {
  if (!posNum(mins)) return '';
  const whole = Math.floor(mins);
  const secs = Math.round((mins - whole) * 60);
  if (secs === 60) return `${whole + 1}:00`;
  return `${whole}:${String(secs).padStart(2, '0')}`;
}

function interpolateStageTable(stages, durationMin) {
  if (!posNum(durationMin)) return { mets: null, stageLabel: null };
  const pts = [{ minEnd: 0, mets: 1.0 }, ...stages];
  for (let i = 1; i < pts.length; i++) {
    if (durationMin <= pts[i].minEnd) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const frac = (durationMin - prev.minEnd) / (cur.minEnd - prev.minEnd);
      return {
        mets: round(prev.mets + frac * (cur.mets - prev.mets), 1),
        stageLabel: `Stage ${stages[i - 1].stage} (${stages[i - 1].mph} mph / ${stages[i - 1].grade}%)`,
      };
    }
  }
  const last = stages[stages.length - 1];
  const prev = stages[stages.length - 2];
  const slope = (last.mets - prev.mets) / (last.minEnd - prev.minEnd);
  return {
    mets: round(last.mets + slope * (durationMin - last.minEnd), 1),
    stageLabel: `> Stage ${last.stage}`,
  };
}

/**
 * Invert Bruce stage table: convert achieved METs to Bruce-equivalent exercise minutes
 * (used when estimating Duke Treadmill Score from non-Bruce protocols).
 */
export function metsToBruceEquivalentMin(mets) {
  if (!posNum(mets)) return null;
  const pts = [{ minEnd: 0, mets: 1.0 }, ...BRUCE_STAGES];
  if (mets <= 1.0) return 0;
  for (let i = 1; i < pts.length; i++) {
    if (mets <= pts[i].mets) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const frac = (mets - prev.mets) / (cur.mets - prev.mets);
      return round(prev.minEnd + frac * (cur.minEnd - prev.minEnd), 1);
    }
  }
  const last = BRUCE_STAGES[BRUCE_STAGES.length - 1];
  const prev = BRUCE_STAGES[BRUCE_STAGES.length - 2];
  const slope = (last.minEnd - prev.minEnd) / (last.mets - prev.mets);
  return round(last.minEnd + slope * (mets - last.mets), 1);
}

/**
 * ACSM Treadmill VO2 -> METs
 * Walking (< 5.0 mph): VO2 = 3.5 + 0.1*S + 1.8*S*G
 * Running (>= 5.0 mph): VO2 = 3.5 + 0.2*S + 0.9*S*G
 * where S is speed in m/min (mph * 26.8224) and G is fractional grade (gradePct / 100).
 */
export function computeACSMTreadmillMETs(speedVal, gradePct, speedUnit = 'mph', gait = 'auto') {
  if (!posNum(speedVal) || !nonNegNum(gradePct)) return null;
  const mph = speedUnit === 'km/h' ? speedVal / 1.60934 : speedVal;
  const mPerMin = mph * 26.8224;
  const g = gradePct / 100;
  const isRunning = gait === 'running' || (gait === 'auto' && mph >= 5.0);
  const vo2 = isRunning
    ? 3.5 + 0.2 * mPerMin + 0.9 * mPerMin * g
    : 3.5 + 0.1 * mPerMin + 1.8 * mPerMin * g;
  return {
    mets: round(vo2 / 3.5, 1),
    vo2: round(vo2, 1),
    equation: isRunning ? 'ACSM Running' : 'ACSM Walking',
  };
}

/**
 * ACSM Leg Cycle Ergometry: VO2 = 7.0 + (10.8 * Watts) / weightKg -> METs = VO2 / 3.5
 */
export function computeACSMCycleMETs(watts, weightVal, weightUnit = 'kg') {
  if (!posNum(watts) || !posNum(weightVal)) return null;
  const kg = weightUnit === 'lb' ? weightVal * 0.45359237 : weightVal;
  if (!posNum(kg)) return null;
  const vo2 = 7.0 + (10.8 * watts) / kg;
  return {
    mets: round(vo2 / 3.5, 1),
    vo2: round(vo2, 1),
    wattsPerKg: round(watts / kg, 2),
  };
}

export function computePredictedMETs(age, sex) {
  if (!posNum(age) || (sex !== 'male' && sex !== 'female')) return null;
  const raw = sex === 'female' ? 14.7 - 0.13 * age : 18.0 - 0.15 * age;
  return {
    mets: round(Math.max(2.0, raw), 1),
    formula: sex === 'female' ? 'Gulati (Women: 14.7 − 0.13 × Age)' : 'VA / Morris (Men: 18 − 0.15 × Age)',
    clamped: raw < 2.0,
  };
}

export function computeMPHR(age, sex, formulaMode = 'auto_sex') {
  if (!posNum(age)) return null;
  if (formulaMode === 'tanaka') {
    return { mphr: round(208 - 0.7 * age, 0), label: 'Tanaka (208 − 0.7 × Age)' };
  }
  if (formulaMode === 'fox' || sex !== 'female') {
    return { mphr: round(220 - age, 0), label: 'Fox (220 − Age)' };
  }
  return { mphr: round(206 - 0.88 * age, 0), label: 'Gulati Women (206 − 0.88 × Age)' };
}

/**
 * Smart Quick-Paste parser for Exercise Stress Test shorthand.
 * Examples:
 * - "62M, Bruce 8:30, Rest HR 68, Peak HR 148, HR 1min 132, Rest BP 128/78, Peak BP 178/82, ST 1.5mm, angina 1"
 * - "58F, Mod Bruce 10.5 min, METs 7.5, on BB, Rest HR 60, Peak HR 112, HRR1 14"
 */
export function parseExerciseQuickPaste(rawText = '') {
  const text = String(rawText || '').trim();
  if (!text) return { fields: {}, matched: [] };
  const fields = {};
  const matched = [];
  const grab = (re) => text.match(re);

  // Age + Sex shorthand e.g. "62M", "58 F", "Naughton 12m, 58F", skipping durations/distances like "10m 30s" or "Walked 300 m"
  const ageSexRe = /\b(\d{1,3})\s*(?:y(?:\/o|o|rs?)?\s*)?(male|female|m|f)\b/gi;
  let ageSexFound = false;
  let mAgeSex;
  while ((mAgeSex = ageSexRe.exec(text)) !== null) {
    const ageVal = Number(mAgeSex[1]);
    const unitPart = mAgeSex[2].toLowerCase();
    if (ageVal < 15 || ageVal > 115) continue;
    const tail = text.slice(mAgeSex.index + mAgeSex[0].length);
    const prefix = text.slice(Math.max(0, mAgeSex.index - 24), mAgeSex.index);
    if (unitPart === 'm' || unitPart === 'f') {
      if (unitPart === 'm' && /^\s*\d+\s*s\b/i.test(tail)) continue;
      if (/\b(?:bruce|naughton|balke|time|dur(?:ation)?|stage|walk|walked|ran|run|jogged|dist(?:ance)?|meters?)\s*[:=]?\s*$/i.test(prefix)) continue;
    }
    fields.age = ageVal;
    fields.sex = unitPart.startsWith('f') ? 'female' : 'male';
    matched.push(`${fields.age}${fields.sex === 'female' ? 'F' : 'M'}`);
    ageSexFound = true;
    break;
  }
  if (!ageSexFound) {
    const mAge = grab(/\bage\s*[:=]?\s*(\d{1,3})\b/i);
    if (mAge) {
      const ageVal = Number(mAge[1]);
      if (ageVal > 0 && ageVal <= 120) {
        fields.age = ageVal;
        matched.push(`Age ${fields.age}`);
      }
    }
    const mSex = grab(/\b(female|woman|male|man)\b/i);
    if (mSex) {
      fields.sex = /f|woman/i.test(mSex[1]) ? 'female' : 'male';
      matched.push(fields.sex === 'female' ? 'Female' : 'Male');
    }
  }

  // Protocol + Duration (supports mm:ss, "8m 30s", "10.5 min", "12m", decimal)
  const durToken = '(\\d+:\\d{2}|\\d+\\s*m(?:in(?:s|utes?)?)?\\s*\\d{1,2}\\s*s(?:ec(?:s|onds?)?)?|\\d+(?:\\.\\d+)?(?:\\s*min(?:utes?)?\\b|m\\b)?)';
  const mModBruce = grab(new RegExp(`\\bmod(?:ified)?\\s*bruce(?:\\s*[:=]?\\s*${durToken})?`, 'i'));
  const mBruce = !mModBruce ? grab(new RegExp(`\\bbruce(?:\\s*[:=]?\\s*${durToken})?`, 'i')) : null;
  const mNaughton = grab(new RegExp(`\\bnaughton(?:\\s*[:=]?\\s*${durToken})?`, 'i'));
  const mBalke = grab(new RegExp(`\\bbalke(?:-?ware)?(?:\\s*[:=]?\\s*${durToken})?`, 'i'));

  if (mModBruce) {
    fields.protocol = 'mod_bruce';
    matched.push('Mod Bruce');
    if (mModBruce[1]) { fields.duration = mModBruce[1].trim(); matched.push(`Time ${fields.duration}`); }
  } else if (mBruce) {
    fields.protocol = 'bruce';
    matched.push('Bruce');
    if (mBruce[1]) { fields.duration = mBruce[1].trim(); matched.push(`Time ${fields.duration}`); }
  } else if (mNaughton) {
    fields.protocol = 'naughton';
    matched.push('Naughton');
    if (mNaughton[1]) { fields.duration = mNaughton[1].trim(); matched.push(`Time ${fields.duration}`); }
  } else if (mBalke) {
    fields.protocol = fields.sex === 'female' ? 'balke_f' : 'balke_m';
    matched.push('Balke');
    if (mBalke[1]) { fields.duration = mBalke[1].trim(); matched.push(`Time ${fields.duration}`); }
  }

  if (!fields.duration) {
    const mDur = grab(new RegExp(`\\b(?:time|dur(?:ation)?|ex(?:ercise)?\\s*time)\\s*[:=]?\\s*${durToken}`, 'i'));
    if (mDur) { fields.duration = mDur[1].trim(); matched.push(`Time ${fields.duration}`); }
  }

  // Cycle Watts + Weight (guard against "148 w/o angina" or "148 w chest pain")
  let parsedWatts = null;
  const mExplicitWatts = grab(/\b(\d+(?:\.\d+)?)\s*watts?\b/i);
  if (mExplicitWatts) {
    parsedWatts = Number(mExplicitWatts[1]);
  } else {
    const wRe = /\b(\d+(?:\.\d+)?)\s*(w)\b(?!\s*(?:\/|angina|chest|st\b|dyspnea|fatigue))/gi;
    let mw;
    while ((mw = wRe.exec(text)) !== null) {
      if (!fields.protocol || mw[2] === 'W') {
        parsedWatts = Number(mw[1]);
        break;
      }
    }
  }
  if (parsedWatts !== null) {
    fields.protocol = 'cycle';
    fields.watts = parsedWatts;
    matched.push(`${fields.watts} W`);
  }

  const mWt = grab(/\b(?:wt|weight)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(kg|lbs?|lb)?\b/i) || grab(/\b(\d+(?:\.\d+)?)\s*(kg|lbs?)\b/i);
  if (mWt) {
    fields.weight = Number(mWt[1]);
    fields.weightUnit = mWt[2] && /lb/i.test(mWt[2]) ? 'lb' : 'kg';
    matched.push(`${fields.weight} ${fields.weightUnit}`);
  }

  // Custom Treadmill speed + grade (only when no named/cycle protocol matched)
  if (!fields.protocol) {
    const mSpeed = grab(/\b(\d+(?:\.\d+)?)\s*(mph|km\/h|kph)\b/i);
    if (mSpeed) {
      fields.protocol = 'custom_treadmill';
      fields.speed = Number(mSpeed[1]);
      fields.speedUnit = /km|kph/i.test(mSpeed[2]) ? 'km/h' : 'mph';
      matched.push(`${fields.speed} ${fields.speedUnit}`);
      const mGradeKeyword = grab(/(?:grade|incline|slope)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*%|\b(\d+(?:\.\d+)?)\s*%\s*(?:grade|incline|slope)\b/i);
      const afterSpeed = text.slice(mSpeed.index + mSpeed[0].length, mSpeed.index + mSpeed[0].length + 24);
      const mGradeAdj = !mGradeKeyword ? afterSpeed.match(/^\s*(?:@|at|,|\/)?\s*(\d+(?:\.\d+)?)\s*%(?!\s*(?:mphr|pred|hrr))/i) : null;
      const gVal = mGradeKeyword ? (mGradeKeyword[1] ?? mGradeKeyword[2]) : (mGradeAdj ? mGradeAdj[1] : null);
      if (gVal !== null && gVal !== undefined) {
        fields.gradePct = Number(gVal);
        matched.push(`${fields.gradePct}% grade`);
      }
    }
  }

  // Direct METs
  const mMets = grab(/\b(\d+(?:\.\d+)?)\s*mets?\b/i) || grab(/\bmets?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mMets) {
    fields.directMets = Number(mMets[1]);
    if (!fields.protocol) fields.protocol = 'direct';
    matched.push(`${fields.directMets} METs`);
  }

  // Heart Rates (Peak HR first so HRR-1/HRR-2 drops can back-calculate recovery HR)
  const mRestHR = grab(/\brest(?:ing)?\s*hr\s*[:=]?\s*(\d{2,3})\b/i);
  if (mRestHR) { fields.restHR = Number(mRestHR[1]); matched.push(`Rest HR ${fields.restHR}`); }
  const mPeakHR = grab(/\b(?:peak|max)\s*hr\s*[:=]?\s*(\d{2,3})\b/i);
  if (mPeakHR) { fields.peakHR = Number(mPeakHR[1]); matched.push(`Peak HR ${fields.peakHR}`); }

  const mRec1 = grab(/\b(?:hr\s*1\s*min|1\s*min\s*(?:rec(?:overy)?\s*)?hr|rec(?:overy)?\s*1\s*(?:min)?\s*hr)\s*[:=]?\s*(\d{2,3})\b/i);
  if (mRec1) {
    fields.hrRec1 = Number(mRec1[1]);
    matched.push(`1m Rec HR ${fields.hrRec1}`);
  } else {
    const mHrr1 = grab(/\bhrr[- ]?1\s*[:=]?\s*(\d{1,3})\b/i);
    if (mHrr1 && fields.peakHR) {
      const drop = Number(mHrr1[1]);
      if (fields.peakHR > drop) {
        fields.hrRec1 = fields.peakHR - drop;
        matched.push(`HRR-1 ${drop} (1m HR ${fields.hrRec1})`);
      }
    }
  }

  const mRec2 = grab(/\b(?:hr\s*2\s*min|2\s*min\s*(?:rec(?:overy)?\s*)?hr|rec(?:overy)?\s*2\s*(?:min)?\s*hr)\s*[:=]?\s*(\d{2,3})\b/i);
  if (mRec2) {
    fields.hrRec2 = Number(mRec2[1]);
    matched.push(`2m Rec HR ${fields.hrRec2}`);
  } else {
    const mHrr2 = grab(/\bhrr[- ]?2\s*[:=]?\s*(\d{1,3})\b/i);
    if (mHrr2 && fields.peakHR) {
      const drop = Number(mHrr2[1]);
      if (fields.peakHR > drop) {
        fields.hrRec2 = fields.peakHR - drop;
        matched.push(`HRR-2 ${drop} (2m HR ${fields.hrRec2})`);
      }
    }
  }

  // Blood Pressures
  const mRestBP = grab(/\brest(?:ing)?\s*bp\s*[:=]?\s*(\d{2,3})\s*\/\s*(\d{2,3})\b/i);
  if (mRestBP) {
    fields.restSBP = Number(mRestBP[1]);
    fields.restDBP = Number(mRestBP[2]);
    matched.push(`Rest BP ${fields.restSBP}/${fields.restDBP}`);
  }
  const mPeakBP = grab(/\b(?:peak|max)\s*bp\s*[:=]?\s*(\d{2,3})\s*\/\s*(\d{2,3})\b/i);
  if (mPeakBP) {
    fields.peakSBP = Number(mPeakBP[1]);
    fields.peakDBP = Number(mPeakBP[2]);
    matched.push(`Peak BP ${fields.peakSBP}/${fields.peakDBP}`);
  }

  // ST deviation (supports "no ST depression", "w/o ST", "ST -1.5mm", "1.5 mm ST depression")
  if (/\b(?:no|without|w\/o|denies)\s+st\b(?:\s*(?:dep(?:ression)?|dev(?:iation)?|seg(?:ment)?|changes?)\b)?/i.test(text)) {
    fields.stDeviationMm = 0;
    matched.push('ST 0 mm');
  } else {
    const mST = grab(/\bst(?:\s*(?:dep(?:ression)?|dev(?:iation)?|seg(?:ment)?))?\s*[:=]?\s*[+-]?(\d+(?:\.\d+)?)\s*(?:mm)?\b/i)
      || grab(/\b[+-]?(\d+(?:\.\d+)?)\s*mm\s*st(?:\s*(?:dep(?:ression)?|dev(?:iation)?))?\b/i);
    if (mST) {
      fields.stDeviationMm = Number(mST[1]);
      matched.push(`ST ${fields.stDeviationMm} mm`);
    }
  }

  // Angina
  const mAng = grab(/\bangina(?:\s*index)?\s*[:=]?\s*([012])\b/i);
  if (mAng) {
    fields.anginaIndex = Number(mAng[1]);
    matched.push(`Angina ${fields.anginaIndex}`);
  } else if (/\blimiting\s+angina\b/i.test(text)) {
    fields.anginaIndex = 2; matched.push('Limiting Angina');
  } else if (/\bnon-?limiting\s+angina\b/i.test(text)) {
    fields.anginaIndex = 1; matched.push('Non-limiting Angina');
  } else if (/\b(?:no|without|w\/o|denies)\s+angina\b/i.test(text)) {
    fields.anginaIndex = 0; matched.push('No Angina');
  }

  // Beta-blocker detection (check explicit negation before positive tokens)
  if (/\b(?:off|no|not\s+on|without|w\/o)\s+(?:bb|beta[- ]?blockers?)\b/i.test(text)) {
    fields.onBetaBlocker = false;
    matched.push('Off Beta-Blocker');
  } else if (/\b(?:on\s+bb|beta[- ]?blockers?|metoprolol|carvedilol|bisoprolol|atenolol|propranolol|nebivolol)\b/i.test(text)) {
    fields.onBetaBlocker = true;
    matched.push('On Beta-Blocker');
  }

  return { fields, matched };
}

/**
 * Main Exercise Capacity & Stress Test Grading Engine
 */
export function gradeExerciseCapacity(input = {}) {
  const protocol = input.protocol || 'bruce';
  const isDurationProto = ['bruce', 'mod_bruce', 'naughton', 'balke_m', 'balke_f'].includes(protocol);
  const age = posNum(input.age) ? input.age : null;
  const sex = input.sex === 'female' ? 'female' : input.sex === 'male' ? 'male' : null;
  const durationMin = isDurationProto ? parseDurationMinutes(input.duration) : null;
  const directMets = posNum(input.directMets) ? input.directMets : null;
  const onBetaBlocker = Boolean(input.onBetaBlocker);
  const mphrMode = input.mphrMode || 'auto_sex';
  const recoveryMode = input.recoveryMode || 'upright_cooldown';
  const reportStyle = input.reportStyle || 'full';

  const restHR = posNum(input.restHR) ? input.restHR : null;
  const peakHR = posNum(input.peakHR) ? input.peakHR : null;
  const hrRec1 = posNum(input.hrRec1) ? input.hrRec1 : null;
  const hrRec2 = posNum(input.hrRec2) ? input.hrRec2 : null;
  const restSBP = posNum(input.restSBP) ? input.restSBP : null;
  const restDBP = posNum(input.restDBP) ? input.restDBP : null;
  const peakSBP = posNum(input.peakSBP) ? input.peakSBP : null;
  const peakDBP = posNum(input.peakDBP) ? input.peakDBP : null;
  const stDev = nonNegNum(input.stDeviationMm) ? input.stDeviationMm : null;
  const anginaIdx = (input.anginaIndex === 0 || input.anginaIndex === 1 || input.anginaIndex === 2)
    ? input.anginaIndex
    : null;

  const fieldChecks = [
    ['Age', input.age, false],
    ['Direct METs', input.directMets, false],
    ['Rest HR', input.restHR, false],
    ['Peak HR', input.peakHR, false],
    ['1-min Recovery HR', input.hrRec1, false],
    ['2-min Recovery HR', input.hrRec2, false],
    ['Rest SBP', input.restSBP, false],
    ['Rest DBP', input.restDBP, false],
    ['Peak SBP', input.peakSBP, false],
    ['Peak DBP', input.peakDBP, false],
    ['Max ST Deviation', input.stDeviationMm, true],
  ];
  if (protocol === 'custom_treadmill') {
    fieldChecks.push(['Speed', input.speed, false], ['Grade', input.gradePct, true]);
  }
  if (protocol === 'cycle') {
    fieldChecks.push(['Watts', input.watts, false], ['Weight', input.weight, false]);
  }

  const cautions = collectInvalidFields(fieldChecks);

  if (isDurationProto && input.duration !== undefined && input.duration !== null && String(input.duration).trim() !== '' && durationMin === null) {
    cautions.push(`Invalid exercise duration ("${input.duration}"): use mm:ss (seconds < 60) or positive minutes.`);
  }

  const notes = [];

  if (posNum(age) && age < 20) {
    cautions.push(`Pediatric age (${age} y): Adult predicted METs equations (VA/Morris & Gulati) and Duke Treadmill Score apply to adults (≥ 20 years).`);
  }
  if (posNum(age) && age > 90) {
    cautions.push(`Advanced age (${age} y): Linear predicted METs equations are extrapolated above age 85–90; interpret alongside absolute METs and frailty.`);
  }
  if (posNum(age) && age > 110) {
    cautions.push(`Unusually high age (${age} y): verify value.`);
  }

  // 1. Protocol METs Calculation
  let calcMets = null;
  let stageLabel = null;
  let protocolLabel = 'Standard Bruce';
  let metsSource = '';

  if (protocol === 'bruce') {
    protocolLabel = 'Standard Bruce';
    const r = interpolateStageTable(BRUCE_STAGES, durationMin);
    calcMets = r.mets;
    stageLabel = r.stageLabel;
    metsSource = 'Bruce stage interpolation';
  } else if (protocol === 'mod_bruce') {
    protocolLabel = 'Modified Bruce';
    const r = interpolateStageTable(MOD_BRUCE_STAGES, durationMin);
    calcMets = r.mets;
    stageLabel = r.stageLabel;
    metsSource = 'Modified Bruce stage interpolation';
  } else if (protocol === 'naughton') {
    protocolLabel = 'Naughton';
    const r = interpolateStageTable(NAUGHTON_STAGES, durationMin);
    calcMets = r.mets;
    stageLabel = r.stageLabel;
    metsSource = 'Naughton (+1 MET / 2 min)';
  } else if (protocol === 'balke_m' || protocol === 'balke_f') {
    const isFemale = protocol === 'balke_f';
    protocolLabel = isFemale ? 'Balke-Ware (Women)' : 'Balke-Ware (Men)';
    if (posNum(durationMin)) {
      const mph = isFemale ? 3.0 : 3.3;
      if (isFemale) {
        const stageNum = Math.ceil(durationMin / 3);
        const gradePct = Math.min(25, Math.max(0, stageNum - 1) * 2.5);
        const r = computeACSMTreadmillMETs(mph, gradePct, 'mph', 'walking');
        calcMets = r?.mets ?? null;
        stageLabel = `Stage ${stageNum} (${mph} mph / ${round(gradePct, 1)}% grade)`;
      } else {
        const gradePct = durationMin <= 1 ? 0 : Math.min(25, durationMin);
        const r = computeACSMTreadmillMETs(mph, gradePct, 'mph', 'walking');
        calcMets = r?.mets ?? null;
        stageLabel = `${mph} mph / ${round(gradePct, 1)}% grade`;
      }
      metsSource = 'ACSM Walking (Balke-Ware)';
    }
  } else if (protocol === 'custom_treadmill') {
    protocolLabel = 'Custom Treadmill / Ramp';
    const r = computeACSMTreadmillMETs(input.speed, input.gradePct, input.speedUnit || 'mph', input.gait || 'auto');
    if (r) {
      calcMets = r.mets;
      stageLabel = `${input.speed} ${input.speedUnit || 'mph'} @ ${input.gradePct}%`;
      metsSource = r.equation;
    }
  } else if (protocol === 'cycle') {
    protocolLabel = 'Cycle Ergometer';
    const r = computeACSMCycleMETs(input.watts, input.weight, input.weightUnit || 'kg');
    if (r) {
      calcMets = r.mets;
      stageLabel = `${input.watts} W (${r.wattsPerKg} W/kg)`;
      metsSource = 'ACSM Cycle Ergometry';
    }
  } else if (protocol === 'direct') {
    protocolLabel = 'Direct METs Entry';
    metsSource = 'Direct entry';
  }

  const achievedMets = posNum(directMets) ? round(directMets, 1) : calcMets;
  const estVO2 = posNum(achievedMets) ? round(achievedMets * 3.5, 1) : null;

  if (posNum(directMets) && protocol !== 'direct') {
    metsSource = posNum(calcMets)
      ? `Direct METs override (vs. ${calcMets} METs via ${metsSource})`
      : 'Direct METs override';
  }

  if (posNum(directMets) && posNum(calcMets) && Math.abs(directMets - calcMets) > 1.5) {
    cautions.push(`Cross-check: Direct METs (${directMets}) differs from ${protocolLabel} calculated METs (${calcMets}). Direct METs override takes precedence.`);
  }

  // 2. Age & Sex Predicted METs
  const predObj = computePredictedMETs(age, sex);
  const predictedMets = predObj ? predObj.mets : null;
  const pctPredictedMets = posNum(achievedMets) && posNum(predictedMets)
    ? round((achievedMets / predictedMets) * 100, 0)
    : null;

  // Functional Capacity Classification
  let functionalClass = 'Enter Workload / METs';
  let capacitySeverity = 'neutral';
  let recommendation = 'Enter exercise protocol duration (or peak speed/grade, Watts, or direct METs) plus age and sex to evaluate functional capacity, chronotropic response, and Duke Treadmill Score.';

  if (posNum(achievedMets)) {
    if (posNum(pctPredictedMets)) {
      if (achievedMets < 4.0 || pctPredictedMets < 50) {
        functionalClass = 'Severely Reduced Exercise Capacity';
        capacitySeverity = 'grade3';
        recommendation = `Achieved ${achievedMets} METs (${pctPredictedMets}% of age/sex-predicted ${predictedMets} METs). Markedly reduced aerobic capacity (< 5 METs / < 50% predicted) carries elevated cardiovascular and perioperative risk; evaluate cardiac, pulmonary, and deconditioning etiologies.`;
      } else if (achievedMets < 5.0 || pctPredictedMets < 70) {
        functionalClass = 'Moderately Reduced Exercise Capacity';
        capacitySeverity = 'grade2';
        recommendation = `Achieved ${achievedMets} METs (${pctPredictedMets}% of predicted ${predictedMets} METs). Functional capacity is below the 85% prognostic threshold; correlate with symptoms, ischemia, and cardiopulmonary limitations.`;
      } else if (pctPredictedMets < 85) {
        functionalClass = 'Mildly Reduced Exercise Capacity';
        capacitySeverity = 'grade1';
        recommendation = `Achieved ${achievedMets} METs (${pctPredictedMets}% of predicted ${predictedMets} METs). Below the 85% age/sex-predicted benchmark (associated with ~2× mortality risk in Gulati/VA cohorts); consider structured aerobic conditioning and risk factor optimization.`;
      } else if (pctPredictedMets < 100) {
        functionalClass = 'Normal Exercise Capacity';
        capacitySeverity = 'normal';
        recommendation = `Achieved ${achievedMets} METs (${pctPredictedMets}% of predicted ${predictedMets} METs), meeting the ≥ 85% age/sex-predicted threshold.`;
      } else {
        functionalClass = 'Preserved / Above-Average Exercise Capacity';
        capacitySeverity = 'normal';
        recommendation = `Achieved ${achievedMets} METs (${pctPredictedMets}% of predicted ${predictedMets} METs). Reaching ≥ 100% predicted${achievedMets >= 10 ? ' and ≥ 10 METs' : ''} is associated with an excellent cardiovascular prognosis.`;
      }
    } else {
      // Absolute METs fallback when age/sex not provided
      if (achievedMets >= 10) {
        functionalClass = 'Good-to-Excellent Absolute Capacity (≥ 10 METs)';
        capacitySeverity = 'normal';
        recommendation = `Achieved ${achievedMets} METs. Achieving ≥ 10 METs is associated with very low cardiovascular event rates. Enter Age & Sex to compute % age/sex-predicted METs.`;
      } else if (achievedMets >= 7) {
        functionalClass = 'Fair-to-Good Absolute Capacity (7–9.9 METs)';
        capacitySeverity = 'normal';
        recommendation = `Achieved ${achievedMets} METs. Enter Age & Sex to determine % predicted capacity relative to age/sex norms.`;
      } else if (achievedMets >= 5) {
        functionalClass = 'Reduced Absolute Capacity (5–6.9 METs)';
        capacitySeverity = 'grade1';
        recommendation = `Achieved ${achievedMets} METs. Enter Age & Sex to contextualize against age-predicted capacity.`;
      } else {
        functionalClass = 'Severely Reduced Capacity (< 5 METs)';
        capacitySeverity = achievedMets < 4 ? 'grade3' : 'grade2';
        recommendation = `Achieved ${achievedMets} METs (< 5 METs high-risk threshold${achievedMets < 4 ? '; < 4 METs poor perioperative functional capacity' : ''}). Evaluate cardiac and non-cardiac contributors.`;
      }
    }
    if (achievedMets < 4) {
      notes.push('Perioperative note (ACC/AHA): Functional capacity < 4 METs is associated with elevated perioperative cardiovascular risk.');
    } else {
      notes.push('Perioperative note (ACC/AHA): Achieving ≥ 4 METs generally indicates adequate functional capacity for non-cardiac surgery without routine stress testing.');
    }
  }

  let severity = capacitySeverity;

  // 3. Duke Treadmill Score (DTS)
  let dts = null;
  let dtsRisk = null;
  let dtsStatus = 'missing';
  let dtsDetail = 'Enter duration/METs, ST deviation & angina index';
  let dtsBruceMin = null;
  let dtsEstimatedFromMets = false;

  if (protocol === 'bruce' && posNum(durationMin)) {
    dtsBruceMin = durationMin;
  } else if (posNum(achievedMets)) {
    dtsBruceMin = metsToBruceEquivalentMin(achievedMets);
    dtsEstimatedFromMets = true;
  }

  if (nonNegNum(dtsBruceMin) && nonNegNum(stDev) && anginaIdx !== null) {
    dts = round(dtsBruceMin - 5 * stDev - 4 * anginaIdx, 1);
    if (dts >= 5) {
      dtsRisk = 'Low Risk (≥ +5; ~0.25%/yr mortality)';
      dtsStatus = 'normal';
    } else if (dts >= -10) {
      dtsRisk = 'Intermediate Risk (−10 to +4; ~1.25%/yr)';
      dtsStatus = 'warn';
    } else {
      dtsRisk = 'High Risk (≤ −11; ≥ 5%/yr mortality)';
      dtsStatus = 'abnormal';
    }
    dtsDetail = `DTS ${dts >= 0 ? '+' : ''}${dts} · ${dtsRisk}${dtsEstimatedFromMets ? ` (Bruce-equiv ${dtsBruceMin} min)` : ''}`;
    if (dtsEstimatedFromMets) {
      notes.push(`Duke Treadmill Score used Bruce-equivalent time (${dtsBruceMin} min from ${achievedMets} METs); DTS was originally validated on the Standard Bruce protocol.`);
    }
  }

  // 4. Heart Rate, Chronotropic Competence & HRR
  const mphrObj = computeMPHR(age, sex, mphrMode);
  const mphr = mphrObj ? mphrObj.mphr : null;
  const pctMPHR = posNum(peakHR) && posNum(mphr) ? round((peakHR / mphr) * 100, 0) : null;

  if (posNum(peakHR) && posNum(restHR) && peakHR < restHR) {
    cautions.push(`Sanity check: Peak HR (${peakHR} bpm) is lower than Resting HR (${restHR} bpm). Verify values.`);
  }
  if (posNum(peakHR) && posNum(hrRec1) && hrRec1 > peakHR) {
    cautions.push(`Sanity check: 1-min Recovery HR (${hrRec1} bpm) exceeds Peak HR (${peakHR} bpm). Verify values.`);
  }
  if (posNum(peakHR) && posNum(hrRec2) && hrRec2 > peakHR) {
    cautions.push(`Sanity check: 2-min Recovery HR (${hrRec2} bpm) exceeds Peak HR (${peakHR} bpm). Verify values.`);
  }

  let chronotropicIndex = null;
  let ciStatus = 'missing';
  let ciDetail = 'Enter Age, Rest HR & Peak HR';
  const ciCutoff = onBetaBlocker ? 0.62 : 0.80;

  if (posNum(peakHR) && posNum(restHR) && posNum(mphr)) {
    if (peakHR < restHR) {
      ciDetail = 'Cannot compute (Peak HR < Rest HR)';
    } else if (mphr <= restHR) {
      ciDetail = 'Cannot compute (Rest HR ≥ MPHR)';
    } else {
      chronotropicIndex = round((peakHR - restHR) / (mphr - restHR), 2);
      const incompetent = chronotropicIndex < ciCutoff;
      ciStatus = incompetent ? 'abnormal' : 'normal';
      ciDetail = `CI ${chronotropicIndex} (${Math.round(chronotropicIndex * 100)}% HRR used; cutoff < ${ciCutoff}${onBetaBlocker ? ' on BB' : ''})`;
      if (incompetent) {
        notes.push(`Chronotropic incompetence detected (CI = ${chronotropicIndex} < ${ciCutoff}${onBetaBlocker ? ', beta-blocker-adjusted Khan cutoff' : ''}): independently predicts mortality and may limit exercise capacity.`);
      }
    }
  }

  let mphrStatus = 'missing';
  let mphrDetail = 'Enter Age & Peak HR';
  if (posNum(pctMPHR)) {
    const submax = pctMPHR < 85;
    mphrStatus = submax ? 'warn' : 'normal';
    mphrDetail = `${peakHR} / ${mphr} bpm (${pctMPHR}% MPHR; ${mphrObj.label})`;
    if (submax && !onBetaBlocker) {
      notes.push(`Submaximal HR response (${pctMPHR}% < 85% MPHR): reduces sensitivity of exercise ECG for detecting obstructive CAD.`);
    } else if (submax && onBetaBlocker) {
      notes.push(`Peak HR ${pctMPHR}% MPHR while on beta-blocker therapy; evaluate Chronotropic Index (BB cutoff < 0.62) and workload achieved.`);
    }
  }

  // Heart Rate Recovery
  const hrr1Cutoff = recoveryMode === 'supine_immediate' ? 18 : 12;
  let hrr1 = null;
  let hrr1Status = 'missing';
  let hrr1Detail = 'Enter Peak HR & 1-min Recovery HR';
  if (posNum(peakHR) && posNum(hrRec1)) {
    if (hrRec1 > peakHR) {
      hrr1Detail = 'Verify values (1-min Rec HR > Peak HR)';
    } else {
      hrr1 = round(peakHR - hrRec1, 0);
      const abn = hrr1 <= hrr1Cutoff;
      hrr1Status = abn ? 'abnormal' : 'normal';
      hrr1Detail = `−${hrr1} bpm at 1 min (cutoff ≤ ${hrr1Cutoff} bpm, ${recoveryMode === 'supine_immediate' ? 'immediate supine' : 'active cooldown'})`;
      if (abn) {
        notes.push(`Abnormal 1-min Heart Rate Recovery (HRR-1 = ${hrr1} bpm ≤ ${hrr1Cutoff} bpm): reflects impaired parasympathetic reactivation and independently predicts adverse cardiovascular outcomes.`);
      }
    }
  }

  let hrr2 = null;
  let hrr2Status = 'missing';
  let hrr2Detail = 'Optional';
  if (posNum(peakHR) && posNum(hrRec2)) {
    if (hrRec2 > peakHR) {
      hrr2Detail = 'Verify values (2-min Rec HR > Peak HR)';
    } else {
      hrr2 = round(peakHR - hrRec2, 0);
      const abn = hrr2 <= 22;
      hrr2Status = abn ? 'abnormal' : 'normal';
      hrr2Detail = `−${hrr2} bpm at 2 min (cutoff ≤ 22 bpm passive)`;
    }
  }

  // 5. Blood Pressure Response & Rate-Pressure Product
  if (posNum(restSBP) && posNum(restDBP) && restSBP <= restDBP) {
    cautions.push(`Sanity check: Resting SBP (${restSBP}) ≤ DBP (${restDBP}). Verify values.`);
  }
  if (posNum(peakSBP) && posNum(peakDBP) && peakSBP <= peakDBP) {
    cautions.push(`Sanity check: Peak SBP (${peakSBP}) ≤ DBP (${peakDBP}). Verify values.`);
  }

  const rpp = posNum(peakHR) && posNum(peakSBP) ? Math.round(peakHR * peakSBP) : null;
  const sbpDelta = posNum(peakSBP) && posNum(restSBP) ? round(peakSBP - restSBP, 0) : null;
  const dbpDelta = posNum(peakDBP) && posNum(restDBP) ? round(peakDBP - restDBP, 0) : null;
  const htnSbpCutoff = sex === 'female' ? 190 : 210;
  const fmtDelta = (d) => (d > 0 ? `+${d}` : d < 0 ? `−${Math.abs(d)}` : '0');

  let bpStatus = 'missing';
  let bpDetail = 'Enter Rest & Peak BP';
  let exertionalHypotension = false;
  let hypertensiveResponse = false;

  if (posNum(peakSBP)) {
    if ((isNum(sbpDelta) && sbpDelta <= -10) || (peakSBP < 120 && isNum(sbpDelta) && sbpDelta < 0)) {
      exertionalHypotension = true;
      bpStatus = 'abnormal';
      bpDetail = `Exertional Hypotension (Peak SBP ${peakSBP}, Δ${fmtDelta(sbpDelta)} mm Hg)`;
      cautions.push(`HIGH-RISK RED FLAG: Exertional hypotension (SBP change ${fmtDelta(sbpDelta)} mm Hg). Strongly associated with severe multivessel/left main CAD, LV systolic dysfunction, or LVOT obstruction.`);
    } else if (peakSBP >= htnSbpCutoff || (posNum(peakDBP) && peakDBP >= 110) || (isNum(dbpDelta) && dbpDelta > 15)) {
      hypertensiveResponse = true;
      bpStatus = 'warn';
      const htnReasons = [];
      if (peakSBP >= htnSbpCutoff) htnReasons.push(`SBP ≥ ${htnSbpCutoff}`);
      if (posNum(peakDBP) && peakDBP >= 110) htnReasons.push(`DBP ≥ 110`);
      if (isNum(dbpDelta) && dbpDelta > 15) htnReasons.push(`ΔDBP +${dbpDelta} > 15`);
      bpDetail = `Hypertensive BP Response (Peak ${peakSBP}${posNum(peakDBP) ? `/${peakDBP}` : ''} mm Hg; ${htnReasons.join(', ')})`;
      notes.push(`Exaggerated hypertensive exercise BP response (Peak ${peakSBP}${posNum(peakDBP) ? `/${peakDBP}` : ''} mm Hg; ${htnReasons.join(', ')}): predicts incident resting hypertension and LV hypertrophy.`);
    } else if (isNum(sbpDelta) && sbpDelta < 10) {
      bpStatus = 'warn';
      bpDetail = sbpDelta < 0
        ? `Falling / Blunted SBP Response (Peak ${peakSBP}, Δ${fmtDelta(sbpDelta)} mm Hg)`
        : `Blunted SBP Rise (Peak ${peakSBP}, Δ${fmtDelta(sbpDelta)} mm Hg)`;
    } else {
      bpStatus = 'normal';
      bpDetail = `Normal BP Response (Peak ${peakSBP}${posNum(peakDBP) ? `/${peakDBP}` : ''} mm Hg${isNum(sbpDelta) ? `, Δ${fmtDelta(sbpDelta)}` : ''})`;
    }
  }

  // Escalate overall banner severity & headline if high-risk hemodynamic/DTS findings present
  const highRiskReasons = [];
  if (exertionalHypotension) highRiskReasons.push('Exertional Hypotension');
  if (dtsStatus === 'abnormal') highRiskReasons.push(`High-Risk DTS (${dts})`);
  const highRiskEscalated = highRiskReasons.length > 0;
  let verdictTitle = functionalClass;

  if (highRiskEscalated) {
    severity = 'grade3';
    verdictTitle = posNum(achievedMets)
      ? `High-Risk Stress Findings — ${functionalClass}`
      : `High-Risk Stress Findings (${highRiskReasons.join(' + ')})`;
    const capSummary = posNum(achievedMets)
      ? ` Workload achieved: ${achievedMets} METs${posNum(pctPredictedMets) ? ` (${pctPredictedMets}% of predicted ${predictedMets} METs)` : ''}.`
      : '';
    recommendation = `HIGH-RISK STRESS TEST (${highRiskReasons.join(' + ')}): Strongly associated with severe multivessel/left main CAD, LV dysfunction, or LVOT obstruction — prioritize urgent cardiology evaluation and ischemia/angiographic assessment rather than routine exercise clearance.${capSummary}`;
  }

  const capacityStatus = !posNum(achievedMets)
    ? 'missing'
    : (capacitySeverity === 'normal' ? 'normal' : (capacitySeverity === 'grade1' ? 'warn' : 'abnormal'));

  const criteria = [
    {
      id: 'mets',
      name: '1. Functional Capacity (METs)',
      status: capacityStatus,
      detail: posNum(achievedMets)
        ? `${achievedMets} METs (VO₂ ${estVO2} mL/kg/min)${posNum(pctPredictedMets) ? ` · ${pctPredictedMets}% of pred ${predictedMets}` : ''}`
        : 'Not entered',
    },
    { id: 'mphr', name: '2. Peak HR (% MPHR)', status: mphrStatus, detail: mphrDetail },
    { id: 'ci', name: '3. Chronotropic Index', status: ciStatus, detail: ciDetail },
    { id: 'hrr1', name: '4. Heart Rate Recovery (1-min)', status: hrr1Status, detail: hrr1Detail },
    { id: 'bp', name: '5. Blood Pressure Response', status: bpStatus, detail: bpDetail },
    { id: 'dts', name: '6. Duke Treadmill Score', status: dtsStatus, detail: dtsDetail },
  ];
  if (hrr2Status !== 'missing' || hrr2Detail !== 'Optional') {
    criteria.splice(4, 0, { id: 'hrr2', name: '4b. Heart Rate Recovery (2-min)', status: hrr2Status, detail: hrr2Detail });
  }

  // Report Generation (3 styles)
  const hasAnyData = posNum(achievedMets) || posNum(peakHR) || posNum(peakSBP) || dts !== null;
  const reportHeadline = highRiskEscalated
    ? verdictTitle
    : (posNum(achievedMets) ? functionalClass : 'Hemodynamic & HR Assessment (Workload not entered)');
  let reportText = '';
  if (hasAnyData) {
    const durStr = posNum(durationMin) ? `${formatMinutesToMinSec(durationMin)} (${durationMin} min)` : null;
    if (reportStyle === 'concise') {
      reportText = [
        `Exercise Capacity (${protocolLabel}${durStr ? `, ${durStr}` : ''}): ${reportHeadline}.`,
        posNum(achievedMets) ? `Workload: ${achievedMets} METs${posNum(pctPredictedMets) ? ` (${pctPredictedMets}% predicted)` : ''}.` : null,
        posNum(pctMPHR) ? `Peak HR ${peakHR} bpm (${pctMPHR}% MPHR${chronotropicIndex !== null ? `, CI ${chronotropicIndex}` : ''}).` : null,
        hrr1 !== null ? `HRR-1: ${hrr1} bpm (${hrr1Status === 'abnormal' ? 'abnormal' : 'normal'}).` : null,
        bpStatus !== 'missing' ? `${bpDetail}.` : null,
        dts !== null ? `Duke Treadmill Score: ${dts >= 0 ? '+' : ''}${dts} (${dtsRisk.split(' (')[0]}).` : null,
      ].filter(Boolean).join(' ');
    } else {
      const lines = [
        `Exercise Capacity & Stress Test Summary: ${reportHeadline}.`,
        `Protocol: ${protocolLabel}${durStr ? ` · Duration ${durStr}` : ''}${stageLabel ? ` · ${stageLabel}` : ''}.`,
        posNum(achievedMets) ? `Workload Achieved: ${achievedMets} METs (Est. Peak VO₂ = ${estVO2} mL/kg/min)${posNum(predictedMets) ? `; Predicted = ${predictedMets} METs (${pctPredictedMets}% predicted via ${predObj.formula})` : ''}.` : null,
        posNum(peakHR) ? `Heart Rate Response: Rest ${restHR ?? '—'} → Peak ${peakHR} bpm${posNum(pctMPHR) ? ` (${pctMPHR}% MPHR)` : ''}${chronotropicIndex !== null ? `; Chronotropic Index = ${chronotropicIndex} (${ciStatus === 'abnormal' ? 'Chronotropic Incompetence' : 'Competent'})` : ''}${onBetaBlocker ? ' [On Beta-Blocker]' : ''}.` : null,
        hrr1 !== null || hrr2 !== null ? `Heart Rate Recovery: ${[hrr1 !== null ? `1-min = ${hrr1} bpm (${hrr1Status === 'abnormal' ? 'Abnormal' : 'Normal'})` : null, hrr2 !== null ? `2-min = ${hrr2} bpm (${hrr2Status === 'abnormal' ? 'Abnormal' : 'Normal'})` : null].filter(Boolean).join('; ')}.` : null,
        bpStatus !== 'missing' ? `Hemodynamics: ${bpDetail}${rpp ? `; Peak RPP = ${rpp.toLocaleString()}` : ''}.` : null,
        dts !== null ? `Duke Treadmill Score: ${dts >= 0 ? '+' : ''}${dts} — ${dtsRisk}.` : null,
      ].filter(Boolean);

      if (reportStyle === 'teaching') {
        if (posNum(achievedMets)) lines.push(`METs Calculation Basis: ${metsSource}.`);
        if (cautions.length) lines.push(`Warnings / Red Flags: ${cautions.join(' ')}`);
        lines.push(`Clinical Interpretation: ${recommendation}`);
      }
      reportText = lines.join('\n');
    }
  }

  return {
    protocol,
    protocolLabel,
    stageLabel,
    durationMin,
    calcMets,
    achievedMets,
    estVO2,
    predictedMets,
    predFormula: predObj?.formula || null,
    pctPredictedMets,
    functionalClass,
    verdictTitle,
    capacitySeverity,
    severity,
    highRiskEscalated,
    highRiskReasons,
    branchLabel: `${protocolLabel}${stageLabel ? ` · ${stageLabel}` : ''}`,
    dts,
    dtsRisk,
    dtsStatus,
    dtsBruceMin,
    dtsEstimatedFromMets,
    mphr,
    pctMPHR,
    chronotropicIndex,
    ciCutoff,
    ciStatus,
    hrr1,
    hrr1Cutoff,
    hrr1Status,
    hrr2,
    hrr2Status,
    rpp,
    sbpDelta,
    bpStatus,
    bpDetail,
    exertionalHypotension,
    hypertensiveResponse,
    criteria,
    notes,
    cautions,
    recommendation,
    reportText,
  };
}

/**
 * Duke Activity Status Index (DASI) Calculator
 * Score range: 0 – 58.20
 * VO2peak = 0.43 * DASI + 9.6 (mL/kg/min); METs = VO2peak / 3.5
 */
export function gradeDASI(checkedMap = {}) {
  let score = 0;
  let checkedCount = 0;
  for (const item of DASI_ITEMS) {
    if (checkedMap[item.id]) {
      score += item.weight;
      checkedCount++;
    }
  }
  score = round(score, 2);
  const vo2 = round(0.43 * score + 9.6, 1);
  const mets = round(vo2 / 3.5, 1);

  let category = 'Poor Functional Capacity (< 4 METs)';
  let severity = 'grade2';
  let recommendation = 'Estimated functional capacity < 4 METs (ACC/AHA perioperative threshold). Consider whether further cardiac evaluation will change perioperative management.';

  if (mets >= 7) {
    category = 'Good-to-Excellent Functional Capacity (≥ 7 METs)';
    severity = 'normal';
    recommendation = 'Estimated functional capacity ≥ 7 METs (DASI > 34 correlates with low perioperative MACE in the METS multicenter study).';
  } else if (mets >= 4) {
    category = 'Adequate Functional Capacity (≥ 4 METs)';
    severity = 'normal';
    recommendation = 'Meets ACC/AHA ≥ 4 METs perioperative threshold (routine preoperative stress testing generally not indicated in asymptomatic patients). Note: In the METS study (Wijeysundera et al., Lancet 2018), DASI ≤ 34 identified higher risk of 30-day death/MI.';
  }

  const reportText = `Duke Activity Status Index (DASI): Score = ${score} / 58.2 (${checkedCount}/12 activities).\nEstimated Peak VO₂ = ${vo2} mL/kg/min · Estimated Functional Capacity = ${mets} METs (${category}).`;

  return {
    score,
    maxScore: 58.2,
    checkedCount,
    vo2,
    mets,
    category,
    severity,
    meetsPeriOp4Mets: mets >= 4,
    meetsMetsStudy34: score > 34,
    recommendation,
    reportText,
  };
}
