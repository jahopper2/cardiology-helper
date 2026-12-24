/**
 * 2025 ASE Left Ventricular Diastolic Function, Mean LAP & HFpEF Grading Engine
 * Based on: Nagueh SF, Sanborn DY, Oh JK, et al.
 * "Recommendations for the Evaluation of Left Ventricular Diastolic Function
 * by Echocardiography and for Heart Failure With Preserved Ejection Fraction
 * Diagnosis: An Update From the American Society of Echocardiography."
 * J Am Soc Echocardiogr. 2025;38(7):537-569. doi:10.1016/j.echo.2025.03.011
 */

export const AGE_E_PRIME_CUTOFFS = {
  standard: { label: 'Standard (Figure 3 / >65 y)', septal: 6, lateral: 7, average: 6.5, op: '<=', opSym: '≤' },
  '20-39': { label: 'Age 20–39 y (Table 6)', septal: 7, lateral: 10, average: 9, op: '<', opSym: '<' },
  '40-65': { label: 'Age 40–65 y (Table 6)', septal: 6, lateral: 8, average: 7, op: '<', opSym: '<' },
  '>65': { label: 'Age >65 y (Table 6)', septal: 6, lateral: 7, average: 6.5, op: '<', opSym: '<' },
};

// Numeric 5th–95th percentile normal bounds from Table 5 (p. 551)
export const TABLE5_NUMERIC = {
  '20-39': {
    label: '20–39 y',
    eaRatio: [0.88, 2.73],
    septalEPrime: [7.2, 16.4],
    lateralEPrime: [9.9, 22.1],
    avgEPrime: [8.7, 19.1],
    avgEE: [4.0, 9.1],
    lavi: [12.1, 39.4],
    trVel: [1.3, 2.7],
    lars: [29.5, 63.2],
  },
  '40-60': {
    label: '40–60 y',
    eaRatio: [0.69, 2.07],
    septalEPrime: [5.7, 13.5],
    lateralEPrime: [7.5, 17.5],
    avgEPrime: [6.7, 15.4],
    avgEE: [4.6, 11.5],
    lavi: [12.9, 38.3],
    trVel: [1.5, 2.7],
    lars: [26.8, 57.7],
  },
  '60-80': {
    label: '60–80 y',
    eaRatio: [0.50, 1.40],
    septalEPrime: [4.1, 10.6],
    lateralEPrime: [5.2, 13.0],
    avgEPrime: [4.7, 11.7],
    avgEE: [5.2, 14.0],
    lavi: [13.7, 37.1],
    trVel: [1.7, 2.8],
    lars: [24.1, 52.3],
  },
};

function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
function posNum(v) { return isNum(v) && v > 0; }
function nonNegNum(v) { return isNum(v) && v >= 0; }
function round(v, d = 2) {
  if (!isNum(v)) return null;
  const f = 10 ** d;
  return Math.round(v * f) / f;
}
function cmp(val, threshold, op) {
  if (!isNum(val)) return null;
  if (op === '<=') return val <= threshold;
  if (op === '<') return val < threshold;
  if (op === '>=') return val >= threshold;
  if (op === '>') return val > threshold;
  return null;
}

export function normalizeVelocityToCmS(val, unit = 'cm/s') {
  if (!posNum(val)) return null;
  return unit === 'm/s' ? round(val * 100, 4) : val;
}

function fmtVelVal(cmVal, unit = 'cm/s', decCm = 1) {
  if (!posNum(cmVal)) return null;
  return unit === 'm/s' ? String(round(cmVal / 100, 4)) : String(round(cmVal, decCm));
}

function fmtVelCut(cmCut, unit = 'cm/s') {
  if (unit !== 'm/s') return String(cmCut);
  const m = round(cmCut / 100, 4);
  if (cmCut >= 10) return m.toFixed(2);
  return Number.isInteger(cmCut) ? m.toFixed(2) : m.toFixed(3);
}

function parseYN(v) {
  if (v === true || v === 'yes') return true;
  if (v === false || v === 'no') return false;
  return null;
}

function collectInvalidFields(pairs) {
  const errs = [];
  for (const [label, val, allowZero] of pairs) {
    if (val === null || val === undefined || !isNum(val)) continue;
    if (allowZero ? val < 0 : val <= 0) {
      errs.push(`${label} must be ${allowZero ? '≥ 0' : '> 0'} (entered ${val}; ignored).`);
    }
  }
  return errs;
}

export function ageToTable6Mode(age) {
  if (!posNum(age)) return null;
  if (age < 40) return '20-39';
  if (age <= 65) return '40-65';
  return '>65';
}

export function ageToTable5Band(age) {
  if (!posNum(age)) return null;
  if (age < 40) return '20-39';
  if (age <= 60) return '40-60';
  return '60-80';
}

/**
 * Evaluate entered measurements against Table 5 (5th–95th percentile normal reference ranges)
 */
export function evaluateTable5Percentiles(age, derived, input = {}) {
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
    // Map [p5 - 0.35*span, p95 + 0.35*span] into [0, 100]% so p5 sits at ~20% and p95 sits at ~80%
    const minVis = p5 - span * 0.35;
    const maxVis = p95 + span * 0.35;
    const pct = Math.max(2, Math.min(98, round(((d.val - minVis) / (maxVis - minVis)) * 100, 1)));
    let zone = 'normal';
    let zoneLabel = 'Within 5th–95th';
    if (d.val < p5) {
      zone = d.lowBad ? 'abnormal' : 'low';
      zoneLabel = 'Below 5th pct';
    } else if (d.val > p95) {
      zone = d.highBad ? 'abnormal' : 'high';
      zoneLabel = 'Above 95th pct';
    }
    const isTdi = d.key === 'septalEPrime' || d.key === 'lateralEPrime' || d.key === 'avgEPrime';
    const outUnit = isTdi && unit === 'm/s' ? 'm/s' : d.unit;
    const outVal = isTdi && unit === 'm/s' ? round(d.val / 100, 4) : d.val;
    const outP5 = isTdi && unit === 'm/s' ? round(p5 / 100, 3) : p5;
    const outP95 = isTdi && unit === 'm/s' ? round(p95 / 100, 3) : p95;
    items.push({ ...d, unit: outUnit, val: outVal, p5: outP5, p95: outP95, pct, zone, zoneLabel });
  }
  return { bandKey, bandLabel: band.label, items };
}

/**
 * Safety Guardrail 1: Detect likely cm/s <-> m/s mistypes
 */
export function detectUnitMistypes(input = {}) {
  const unit = input.velocityUnit || 'cm/s';
  const mistypes = [];
  for (const [field, label] of [['eVel', 'Mitral E'], ['aVel', 'Mitral A']]) {
    const v = input[field];
    if (!posNum(v)) continue;
    if (unit === 'cm/s' && v < 5) {
      const sv = round(v * 100, 1);
      mistypes.push({
        field, label, currentVal: v, currentUnit: 'cm/s', targetUnit: 'cm/s',
        suggestedVal: sv,
        message: `${label} = ${v} looks like m/s while cm/s is selected — convert to ${sv} cm/s?`,
      });
    } else if (unit === 'm/s' && v > 10) {
      const sv = round(v / 100, 3);
      mistypes.push({
        field, label, currentVal: v, currentUnit: 'm/s', targetUnit: 'm/s',
        suggestedVal: sv,
        message: `${label} = ${v} looks like cm/s while m/s is selected — convert to ${sv} m/s?`,
      });
    }
  }
  if (posNum(input.lWaveVel)) {
    const v = input.lWaveVel;
    if (unit === 'cm/s' && v < 5) {
      const sv = round(v * 100, 1);
      mistypes.push({
        field: 'lWaveVel', label: 'Mitral L-Wave', currentVal: v, currentUnit: 'cm/s', targetUnit: 'cm/s',
        suggestedVal: sv,
        message: `Mitral L-Wave = ${v} looks like m/s while cm/s is selected — convert to ${sv} cm/s?`,
      });
    } else if (unit === 'm/s' && v > 5) {
      const sv = round(v / 100, 3);
      mistypes.push({
        field: 'lWaveVel', label: 'Mitral L-Wave', currentVal: v, currentUnit: 'm/s', targetUnit: 'm/s',
        suggestedVal: sv,
        message: `Mitral L-Wave = ${v} looks like cm/s while m/s is selected — convert to ${sv} m/s?`,
      });
    }
  }
  const tdiFields = [
    ['septalEPrime', "Septal e'"],
    ['lateralEPrime', "Lateral e'"],
    ['medialEPrime', "Medial e'"],
    ['sPrime', "Annular s'"],
    ['ePrime', "Annular e'"],
    ['aPrime', "Annular a'"],
  ];
  for (const [field, label] of tdiFields) {
    if (field === 'septalEPrime' && input.lateralOnlyMode) continue;
    const v = input[field];
    if (!posNum(v)) continue;
    if (unit === 'cm/s' && v < 1) {
      const sv = round(v * 100, 1);
      mistypes.push({
        field, label, currentVal: v, currentUnit: 'cm/s', targetUnit: 'cm/s',
        suggestedVal: sv,
        message: `${label} = ${v} looks like m/s while cm/s is selected — convert to ${sv} cm/s?`,
      });
    } else if (unit === 'm/s' && v >= 1) {
      const sv = round(v / 100, 4);
      mistypes.push({
        field, label, currentVal: v, currentUnit: 'm/s', targetUnit: 'm/s',
        suggestedVal: sv,
        message: `${label} = ${v} looks like cm/s while m/s is selected — convert to ${sv} m/s?`,
      });
    }
  }
  return mistypes;
}

/**
 * Safety Guardrail 2: Detect contradictions between raw measurements and direct overrides
 */
export function detectCrossCheckDiscrepancies(input = {}, derived = {}) {
  const warnings = [];
  const unit = input.velocityUnit || 'cm/s';
  const eCm = normalizeVelocityToCmS(input.eVel, unit);
  const aCm = normalizeVelocityToCmS(input.aVel, unit);
  const sepCm = posNum(derived.septalEPrime) ? derived.septalEPrime : normalizeVelocityToCmS(input.septalEPrime, unit);
  const latCm = posNum(derived.lateralEPrime) ? derived.lateralEPrime : normalizeVelocityToCmS(input.lateralEPrime, unit);

  if (posNum(input.eaRatioOverride) && posNum(eCm) && posNum(aCm)) {
    const calcEA = round(eCm / aCm, 2);
    if (Math.abs(input.eaRatioOverride - calcEA) > 0.15) {
      warnings.push(`Cross-check: Direct E/A override (${input.eaRatioOverride}) differs from E ÷ A (${calcEA}). Override is currently taking precedence.`);
    }
  }
  if (!input.lateralOnlyMode && posNum(input.avgEEOverride) && posNum(eCm) && posNum(derived.avgEPrime)) {
    const calcEE = round(eCm / derived.avgEPrime, 1);
    if (Math.abs(input.avgEEOverride - calcEE) > 1.5) {
      warnings.push(`Cross-check: Direct Avg E/e' override (${input.avgEEOverride}) differs from E ÷ Avg e' (${calcEE}). Override is currently taking precedence.`);
    }
  }
  if (posNum(input.septalEEOverride) && posNum(eCm) && posNum(sepCm)) {
    const calcSep = round(eCm / sepCm, 1);
    if (Math.abs(input.septalEEOverride - calcSep) > 1.5) {
      warnings.push(`Cross-check: Direct Septal E/e' override (${input.septalEEOverride}) differs from E ÷ Septal e' (${calcSep}). Override is currently taking precedence.`);
    }
  }
  if (posNum(input.lateralEEOverride) && posNum(eCm) && posNum(latCm)) {
    const calcLat = round(eCm / latCm, 1);
    if (Math.abs(input.lateralEEOverride - calcLat) > 1.5) {
      warnings.push(`Cross-check: Direct Lateral E/e' override (${input.lateralEEOverride}) differs from E ÷ Lateral e' (${calcLat}).`);
    }
  }
  if (posNum(input.paspOverride) && posNum(input.trVel) && nonNegNum(input.rap)) {
    const calcPasp = round(4 * input.trVel * input.trVel + input.rap, 1);
    if (Math.abs(input.paspOverride - calcPasp) > 5) {
      warnings.push(`Cross-check: Direct PASP override (${input.paspOverride} mm Hg) differs from 4·TR² + RAP (${calcPasp} mm Hg). Override is currently taking precedence.`);
    }
  }
  return warnings;
}

/**
 * Workflow Tool: Smart Clipboard / Shorthand Measurement Parser
 * Supports prefix ("sep e' 5.0", "avg E/e' 15") and postfix ("e' septal 5.0", "E/e' avg 15") formats.
 */
function normalizeParsedVel(rawVal, explicitUnit, targetUnit, kind = 'inflow') {
  let val = Number(rawVal);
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

export function parseQuickMeasurements(rawText = '', targetVelocityUnit = 'cm/s') {
  const text = String(rawText || '').trim();
  if (!text) return { fields: {}, matched: [] };

  const fields = {};
  const matched = [];
  const grab = (regex) => text.match(regex);

  const mAge = grab(/\bage\s*[:=]?\s*(\d{2,3})\b/i);
  if (mAge) { fields.patientAge = Number(mAge[1]); matched.push(`Age ${fields.patientAge} y`); }

  const mEA = grab(/\be\s*\/\s*a(?:\s*ratio)?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mEA) { fields.eaRatioOverride = Number(mEA[1]); matched.push(`E/A ${fields.eaRatioOverride}`); }

  // Septal / Medial e' (both "sep e' 5.5" and "e' septal 5.5")
  const mSepE = grab(/\b(?:sep(?:tal)?|med(?:ial)?)\s*e['’′]?(?!\s*\/)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i)
    || grab(/\be['’′]\s*(?:sep(?:tal)?|med(?:ial)?)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i);
  if (mSepE) {
    fields.septalEPrime = normalizeParsedVel(mSepE[1], mSepE[2], targetVelocityUnit, 'tdi');
    matched.push(`Sep e' ${fields.septalEPrime} ${targetVelocityUnit}`);
  }

  // Lateral e' (both "lat e' 7.5" and "e' lateral 7.5")
  const mLatE = grab(/\blat(?:eral)?\s*e['’′]?(?!\s*\/)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i)
    || grab(/\be['’′]\s*lat(?:eral)?\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i);
  if (mLatE) {
    fields.lateralEPrime = normalizeParsedVel(mLatE[1], mLatE[2], targetVelocityUnit, 'tdi');
    matched.push(`Lat e' ${fields.lateralEPrime} ${targetVelocityUnit}`);
  }

  // Direct E/e' (prefix OR postfix modifiers, plus bare E/e')
  const mSepEE = grab(/\b(?:sep(?:tal)?|med(?:ial)?)\s*e\s*\/\s*e['’′]?\s*[:=]?\s*(\d+(?:\.\d+)?)/i)
    || grab(/\be\s*\/\s*e['’′]?\s*(?:sep(?:tal)?|med(?:ial)?)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mSepEE) { fields.septalEEOverride = Number(mSepEE[1]); matched.push(`Sep E/e' ${fields.septalEEOverride}`); }

  const mLatEE = grab(/\blat(?:eral)?\s*e\s*\/\s*e['’′]?\s*[:=]?\s*(\d+(?:\.\d+)?)/i)
    || grab(/\be\s*\/\s*e['’′]?\s*lat(?:eral)?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mLatEE) { fields.lateralEEOverride = Number(mLatEE[1]); matched.push(`Lat E/e' ${fields.lateralEEOverride}`); }

  const mExplicitAvgEE = grab(/\b(?:avg|average|mean)\s*e\s*\/\s*e['’′]?\s*[:=]?\s*(\d+(?:\.\d+)?)/i)
    || grab(/\be\s*\/\s*e['’′]?\s*(?:avg|average|mean)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  if (mExplicitAvgEE) {
    fields.avgEEOverride = Number(mExplicitAvgEE[1]);
    matched.push(`Avg E/e' ${fields.avgEEOverride}`);
  } else if (!mSepEE && !mLatEE) {
    const mBareEE = grab(/(?:^|[\s,;])e\s*\/\s*e['’′]?\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
    if (mBareEE) {
      fields.avgEEOverride = Number(mBareEE[1]);
      matched.push(`Avg E/e' ${fields.avgEEOverride}`);
    }
  }

  // Mitral E velocity
  const mE = grab(/(?:^|[\s,;])(?:mitral\s+)?e(?:\s*wave|\s*vel(?:ocity)?)?(?!\s*[\/'’′])\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i);
  if (mE) {
    fields.eVel = normalizeParsedVel(mE[1], mE[2], targetVelocityUnit, 'inflow');
    matched.push(`E ${fields.eVel} ${targetVelocityUnit}`);
  }

  // Mitral A velocity
  const mA = grab(/(?:^|[\s,;])(?:mitral\s+)?a(?:\s*wave|\s*vel(?:ocity)?)?(?!\s*(?:r\b|r-|ge\b|vg\b|f\b))\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|cm\/s)?/i);
  if (mA) {
    fields.aVel = normalizeParsedVel(mA[1], mA[2], targetVelocityUnit, 'inflow');
    matched.push(`A ${fields.aVel} ${targetVelocityUnit}`);
  }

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
  if (mLWave) {
    fields.lWaveVel = normalizeParsedVel(mLWave[1], mLWave[2], targetVelocityUnit, 'lwave');
    matched.push(`L-wave ${fields.lWaveVel} ${targetVelocityUnit}`);
  }
  const mPR = grab(/\bpr(?:\s*(?:ed|end[\s-]?diastolic|vel(?:ocity)?))?\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(m\/s|ms)?/i);
  if (mPR && mPR[2]?.toLowerCase() !== 'ms' && Number(mPR[1]) < 10) {
    fields.prEndDiastolicVel = Number(mPR[1]);
    matched.push(`PR vel ${fields.prEndDiastolicVel}`);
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
    const calc = fields.eVel / fields.aVel;
    if (Math.abs(calc - fields.eaRatioOverride) < 0.08) delete fields.eaRatioOverride;
  }

  return { fields, matched };
}

/**
 * Section 12 Prior Study Grade Comparison
 */
export function buildPriorComparison(priorGrade, currentGrade) {
  if (!priorGrade || priorGrade === 'none') return null;
  const rankMap = {
    normal: 0, grade1: 1, grade2: 2, grade3: 3,
  };
  const labelMap = {
    normal: 'Normal diastolic function',
    grade1: 'Grade 1 diastolic dysfunction',
    grade2: 'Grade 2 diastolic dysfunction',
    grade3: 'Grade 3 diastolic dysfunction',
    indeterminate: 'Indeterminate diastolic function',
  };

  let curKey = null;
  if (currentGrade.startsWith('Normal Diastolic Function')) curKey = 'normal';
  else if (currentGrade.startsWith('Grade 1')) curKey = 'grade1';
  else if (currentGrade.startsWith('Grade 2')) curKey = 'grade2';
  else if (currentGrade.startsWith('Grade 3')) curKey = 'grade3';
  else if (currentGrade.includes('Indeterminate') || currentGrade.includes('Evaluate')) curKey = 'indeterminate';

  if (!curKey) return null;
  if (priorGrade === 'indeterminate' || curKey === 'indeterminate') {
    return `Comparison with prior study: Previously ${labelMap[priorGrade]}; current assessment is ${labelMap[curKey]}.`;
  }
  const diff = rankMap[curKey] - rankMap[priorGrade];
  if (diff === 0) return `Comparison with prior study: Unchanged (previously ${labelMap[priorGrade]}).`;
  if (diff > 0) return `Comparison with prior study: Worsened compared with prior study (previously ${labelMap[priorGrade]}).`;
  return `Comparison with prior study: Improved compared with prior study (previously ${labelMap[priorGrade]}).`;
}

/**
 * Compute derived hemodynamic values from raw inputs
 */
export function computeDerived(input) {
  const unit = input.velocityUnit || 'cm/s';
  const eCm = posNum(input.eVel) ? normalizeVelocityToCmS(input.eVel, unit) : null;
  const aCm = posNum(input.aVel) ? normalizeVelocityToCmS(input.aVel, unit) : null;

  const eaRatio = posNum(input.eaRatioOverride)
    ? input.eaRatioOverride
    : (posNum(eCm) && posNum(aCm) ? eCm / aCm : null);

  const septalE = normalizeVelocityToCmS(input.septalEPrime, unit);
  const lateralE = normalizeVelocityToCmS(input.lateralEPrime, unit);
  const avgEPrime = posNum(septalE) && posNum(lateralE) ? (septalE + lateralE) / 2 : null;

  const septalEE = posNum(input.septalEEOverride)
    ? input.septalEEOverride
    : (posNum(eCm) && posNum(septalE) ? eCm / septalE : null);

  const lateralEE = posNum(input.lateralEEOverride)
    ? input.lateralEEOverride
    : (posNum(eCm) && posNum(lateralE) ? eCm / lateralE : null);

  const avgEE = posNum(input.avgEEOverride)
    ? input.avgEEOverride
    : (posNum(eCm) && posNum(avgEPrime) ? eCm / avgEPrime : null);

  const pasp = posNum(input.paspOverride)
    ? input.paspOverride
    : (posNum(input.trVel) && nonNegNum(input.rap) ? 4 * input.trVel * input.trVel + input.rap : null);

  const laStiffness = posNum(input.lars) && posNum(avgEE) ? input.lars / avgEE : null;

  const calcEA = posNum(eCm) && posNum(aCm) ? eCm / aCm : null;
  const calcSepEE = posNum(eCm) && posNum(septalE) ? eCm / septalE : null;
  const calcLatEE = posNum(eCm) && posNum(lateralE) ? eCm / lateralE : null;
  const calcAvgEE = posNum(eCm) && posNum(avgEPrime) ? eCm / avgEPrime : null;
  const calcPasp = posNum(input.trVel) && nonNegNum(input.rap) ? 4 * input.trVel * input.trVel + input.rap : null;

  return {
    eCm: round(eCm, 1),
    aCm: round(aCm, 1),
    eaRatio: round(eaRatio, 2),
    septalEPrime: round(septalE, 2),
    lateralEPrime: round(lateralE, 2),
    avgEPrime: round(avgEPrime, 2),
    septalEE: round(septalEE, 1),
    lateralEE: round(lateralEE, 1),
    avgEE: round(avgEE, 1),
    pasp: round(pasp, 1),
    laStiffness: round(laStiffness, 2),
    calcEA: round(calcEA, 2),
    calcSepEE: round(calcSepEE, 1),
    calcLatEE: round(calcLatEE, 1),
    calcAvgEE: round(calcAvgEE, 1),
    calcPasp: round(calcPasp, 1),
  };
}

/**
 * 1. MAIN SINUS RHYTHM ALGORITHM (Figure 3 + Figure 2, ASE 2025)
 */
export function gradeSinusRhythm(input = {}) {
  const unit = input.velocityUnit || 'cm/s';
  const derived = computeDerived(input);
  const autoAgeMode = posNum(input.patientAge) && input.ageCutoffMode === 'auto'
    ? ageToTable6Mode(input.patientAge)
    : null;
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
    ['Age', input.patientAge, false],
    ['Mitral E', input.eVel, false],
    ['Mitral A', input.aVel, false],
    ['Direct E/A', input.eaRatioOverride, false],
    ["Septal e'", input.septalEPrime, false],
    ["Lateral e'", input.lateralEPrime, false],
    ["Direct Avg E/e'", input.avgEEOverride, false],
    ["Direct Lateral E/e'", input.lateralEEOverride, false],
    ['Peak TR velocity', input.trVel, false],
    ['RAP', input.rap, true],
    ['PASP', input.paspOverride, false],
    ['PV S/D', input.pvSD, false],
    ['PV SFF', input.pvSFF, true],
    ['LARS', input.lars, false],
    ['LAVi', input.lavi, false],
    ['IVRT', input.ivrt, false],
    ['PR Vel', input.prEndDiastolicVel, false],
    ['PADP', input.padp, false],
    ['L-Wave', input.lWaveVel, false],
    ['LVMI', input.lvmi, false],
  ]);
  const trace = [];

  if (posNum(input.patientAge) && input.patientAge < 20) {
    cautions.push(`Pediatric age (${input.patientAge} y): 2025 ASE reference ranges (Tables 5–6) and algorithms are validated for adults (≥ 20 years); interpret pediatric studies using pediatric z-scores.`);
  }

  // Safety guardrails: mistypes & cross-checks
  const mistypes = detectUnitMistypes(input);
  const discrepancies = detectCrossCheckDiscrepancies(input, derived);
  cautions.push(...discrepancies);

  // Conduction & Aortic Valve Guards (Sections 15D & 15Ae)
  if (guards.prProlonged) {
    cautions.push('Conduction Guard (1st-degree AV block / PR > 280–320 ms): E and A fusion reduces E/A ratio and can mimic impaired relaxation; at PR > 320 ms uniphasic A wave and diastolic MR occur—rely on peak TR velocity (>2.8 m/s) and LA volume/strain (Section 15D).');
  }
  if (guards.sinusTachy) {
    cautions.push('Sinus Tachycardia Guard (HR > 100 bpm): E/A fusion may obscure transmitral pattern. Look for separation after a premature beat compensatory pause; IVRT ≤ 70 ms (79% specific), PV SFF ≤ 40% (88% specific), and Avg E/e\' > 14 support elevated LVFP (Table 7).');
  }
  if (guards.severeAR) {
    cautions.push('Severe Aortic Regurgitation Guard (Section 15Ae): Position PW sample carefully to avoid AR jet contamination. In acute severe AR, premature MV closure and diastolic MR signify elevated LVFP; in chronic severe AR, LAE, Avg E/e\' > 14, LARS < 18%, and TR > 2.8 m/s support elevated LVFP.');
  }

  // Confounder exclusions for LAVi, LARS, LVMI
  const laviConfounders = [];
  if (confounders.athlete) laviConfounders.push('athletic remodeling');
  if (confounders.anemiaHighOutput) laviConfounders.push('anemia / high-output state');
  if (confounders.significantMR) laviConfounders.push('significant MR');
  const laviExcluded = laviConfounders.length > 0;

  const larsConfounders = [];
  if (confounders.significantMR) larsConfounders.push('significant MR');
  if (confounders.laStunning) larsConfounders.push('suspected LA stunning');
  const larsExcluded = larsConfounders.length > 0;

  if (laviExcluded && posNum(input.lavi)) {
    cautions.push(`LAVi (${input.lavi} mL/m²) excluded from LAP/remodeling criteria due to ${laviConfounders.join(', ')} (Figure 2 / Section 6).`);
  }
  if (larsExcluded && posNum(input.lars)) {
    cautions.push(`LARS (${input.lars}%) excluded from LAP criteria due to ${larsConfounders.join(', ')} (Table 4 #7).`);
  }

  // --- Primary Criterion 1: Reduced e' velocity ---
  let c1Status = 'missing';
  let c1Detail = 'Not entered';
  if (lateralOnlyMode) {
    if (posNum(derived.lateralEPrime)) {
      const abn = cmp(derived.lateralEPrime, cutoffs.lateral, cutoffs.op);
      c1Status = abn ? 'abnormal' : 'normal';
      c1Detail = `Lateral e' ${fmtVelVal(derived.lateralEPrime, unit, 2)} ${unit} (cutoff ${cutoffs.opSym} ${fmtVelCut(cutoffs.lateral, unit)} ${unit}, lateral-only)`;
    }
    cautions.push("Lateral-only TDI mode active (LBBB / RV pacing / CRT / septal infarct): septal e' and average E/e' excluded (Section 15D).");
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

  // Amyloidosis low-velocity nudge
  const lowVelocityRedFlag =
    (posNum(derived.septalEPrime) && derived.septalEPrime <= 5) &&
    (!posNum(derived.lateralEPrime) || derived.lateralEPrime <= 5);
  if (lowVelocityRedFlag) {
    notes.push(`Markedly reduced mitral annular e' (≤ ${fmtVelCut(5, unit)} ${unit}): consider screening for cardiac amyloidosis / restrictive cardiomyopathy (see HFpEF & Amyloidosis tab for '5-5-5' sign & apical sparing).`);
  }

  // --- Primary Criterion 2: Increased E/e' ratio ---
  let c2Status = 'missing';
  let c2Detail = 'Not entered';
  if (lateralOnlyMode) {
    if (posNum(derived.lateralEE)) {
      c2Status = derived.lateralEE >= 13 ? 'abnormal' : 'normal';
      c2Detail = `Lateral E/e' ${derived.lateralEE} (cutoff ≥ 13)`;
    }
  } else if (posNum(derived.avgEE)) {
    const abn = derived.avgEE >= 14;
    c2Status = abn ? 'abnormal' : 'normal';
    c2Detail = `Avg E/e' ${derived.avgEE} (cutoff ≥ 14)`;
    if (!abn && ((posNum(derived.septalEE) && derived.septalEE >= 15) || (posNum(derived.lateralEE) && derived.lateralEE >= 13))) {
      notes.push(`Single-site discordance: Avg E/e' is ${derived.avgEE} (<14), while ${derived.septalEE >= 15 ? `septal E/e' is ${derived.septalEE} (≥15)` : `lateral E/e' is ${derived.lateralEE} (≥13)`}. Per Section 12, average E/e' is preferred when both sites are satisfactory.`);
    }
  } else if (posNum(derived.septalEE) && posNum(derived.lateralEE)) {
    c2Status = (derived.septalEE >= 15 || derived.lateralEE >= 13) ? 'abnormal' : 'normal';
    c2Detail = `Sep E/e' ${derived.septalEE} (≥15) · Lat E/e' ${derived.lateralEE} (≥13)`;
  } else if (posNum(derived.septalEE)) {
    c2Status = derived.septalEE >= 15 ? 'abnormal' : 'normal';
    c2Detail = `Sep E/e' ${derived.septalEE} (cutoff ≥ 15, single-site)`;
  } else if (posNum(derived.lateralEE)) {
    c2Status = derived.lateralEE >= 13 ? 'abnormal' : 'normal';
    c2Detail = `Lat E/e' ${derived.lateralEE} (cutoff ≥ 13, single-site)`;
  }

  // --- Primary Criterion 3: TR velocity ≥ 2.8 m/s or PASP ≥ 35 mm Hg ---
  let c3Status = 'missing';
  let c3Detail = 'Not entered / no TR jet';
  if (posNum(derived.pasp)) {
    c3Status = derived.pasp >= 35 ? 'abnormal' : 'normal';
    c3Detail = `PASP ${derived.pasp} mm Hg (cutoff ≥ 35 mm Hg)`;
  } else if (posNum(input.trVel)) {
    c3Status = input.trVel >= 2.8 ? 'abnormal' : 'normal';
    c3Detail = `TR vel ${input.trVel} m/s (RAP unestimated; cutoff ≥ 2.8 m/s)`;
  }

  const primaryCriteria = [
    { id: 'c1', name: "1. Reduced e' velocity", status: c1Status, detail: c1Detail },
    { id: 'c2', name: "2. Increased E/e' ratio", status: c2Status, detail: c2Detail },
    { id: 'c3', name: '3. Increased TR / PASP', status: c3Status, detail: c3Detail },
  ];

  const measuredCount = primaryCriteria.filter((c) => c.status !== 'missing').length;
  const abnormalCount = primaryCriteria.filter((c) => c.status === 'abnormal').length;

  // --- Second-Tier Additional & Supplemental Variables ---
  const secondaryChecks = [];
  if (posNum(input.pvSD)) {
    const abn = input.pvSD <= 0.67;
    secondaryChecks.push({ id: 'pvSD', tier: 'additional', name: 'PV S/D ratio', value: `${input.pvSD}`, cutoff: '≤ 0.67', abnormal: abn });
    if (abn && !lvefDepressed && c1Status === 'normal') cautions.push('PV S/D ≤ 0.67 can occur in healthy young subjects with normal LVEF.');
    if (!abn && !lvefDepressed) notes.push('In preserved LVEF, PV S/D > 0.67 does not exclude elevated LAP; confirm with LARS, LAVi, IVRT, or supplemental markers.');
  }
  if (nonNegNum(input.pvSFF)) {
    secondaryChecks.push({ id: 'pvSFF', tier: 'additional', name: 'PV Systolic Filling Fraction', value: `${input.pvSFF}%`, cutoff: '≤ 40%', abnormal: input.pvSFF <= 40 });
  }
  if (posNum(input.lars) && !larsExcluded) {
    secondaryChecks.push({ id: 'lars', tier: 'additional', name: 'LARS', value: `${input.lars}%`, cutoff: '≤ 18%', abnormal: input.lars <= 18 });
    if (input.lars > 18 && input.lars <= 24) notes.push(`LARS ${input.lars}% is in the low-normal 19–24% zone (higher sensitivity, lower specificity for elevated LAP).`);
    if (isNum(input.lvGLS) && Math.abs(input.lvGLS) > 18 && !lvefDepressed) {
      cautions.push('Table 4 caveat: LARS should not be relied upon solely to exclude elevated LVFP in normal EF with preserved LV GLS (>18%).');
    }
  }
  if (posNum(input.lavi) && !laviExcluded) {
    secondaryChecks.push({ id: 'lavi', tier: 'additional', name: 'LAVi', value: `${input.lavi} mL/m²`, cutoff: '> 34 mL/m²', abnormal: input.lavi > 34 });
  }
  if (posNum(input.ivrt)) {
    secondaryChecks.push({ id: 'ivrt', tier: 'alternative', name: 'IVRT', value: `${input.ivrt} ms`, cutoff: '≤ 70 ms', abnormal: input.ivrt <= 70 });
    if (input.ivrt > 110) notes.push(`Markedly prolonged IVRT (${input.ivrt} ms > 110 ms) supports normal mean LAP.`);
  }

  const supplementalChecks = [];
  if (posNum(input.prEndDiastolicVel)) supplementalChecks.push({ id: 'prVel', tier: 'supplemental', name: 'PR End-Diastolic Vel', value: `${input.prEndDiastolicVel} m/s`, cutoff: '≥ 2.0 m/s', abnormal: input.prEndDiastolicVel >= 2.0 });
  if (posNum(input.padp)) supplementalChecks.push({ id: 'padp', tier: 'supplemental', name: 'PA Diastolic Pressure', value: `${input.padp} mm Hg`, cutoff: '≥ 16 mm Hg', abnormal: input.padp >= 16 });
  const lWaveCm = normalizeVelocityToCmS(input.lWaveVel, unit);
  if (posNum(lWaveCm)) {
    supplementalChecks.push({
      id: 'lWave', tier: 'supplemental', name: 'Mitral L-Wave',
      value: `${fmtVelVal(lWaveCm, unit, 1)} ${unit}`,
      cutoff: `≥ ${fmtVelCut(50, unit)} ${unit}`,
      abnormal: lWaveCm >= 50,
    });
  }
  if (isNum(input.arMinusA)) supplementalChecks.push({ id: 'arMinusA', tier: 'supplemental', name: 'PV Ar − A Duration', value: `${input.arMinusA} ms`, cutoff: '> 30 ms', abnormal: input.arMinusA > 30 });
  if (input.valsalvaDrop50 === true) supplementalChecks.push({ id: 'valsalva', tier: 'supplemental', name: 'Valsalva ΔE/A ≥50%', value: 'Positive', cutoff: '≥ 50% drop', abnormal: true });
  else if (input.valsalvaDrop50 === false) supplementalChecks.push({ id: 'valsalva', tier: 'supplemental', name: 'Valsalva ΔE/A ≥50%', value: 'Negative', cutoff: '≥ 50% drop', abnormal: false });
  if (input.diastolicMR === true && !guards.prProlonged) {
    supplementalChecks.push({ id: 'diastolicMR', tier: 'supplemental', name: 'Diastolic MR', value: 'Present', cutoff: 'Present (no AV block)', abnormal: true });
  } else if (input.diastolicMR === true && guards.prProlonged) {
    cautions.push('Diastolic MR excluded as LVFP marker because prolonged PR / AV block is selected (Section 11c).');
  }

  const allSecondTier = [...secondaryChecks, ...supplementalChecks];
  const secondTierMeasured = allSecondTier.length;
  const additionalMeasured = secondaryChecks.length;
  const additionalPositive = secondaryChecks.filter((x) => x.abnormal);
  const meanLapSupplementalPos = supplementalChecks.filter((x) => x.abnormal && x.id !== 'arMinusA');
  const secondTierPositive = additionalMeasured > 0
    ? [...additionalPositive, ...meanLapSupplementalPos]
    : supplementalChecks.filter((x) => x.abnormal);

  // --- Figure 2 Cross-Check ---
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

  let grade = 'Enter Primary Parameters';
  let lapStatus = 'Awaiting Inputs';
  let severity = 'neutral';
  let branchLabel = 'Figure 3 — Step 1';
  let recommendation = "Enter mitral annular e' velocity, E/e' ratio (or E velocity + e'), and peak TR velocity / PASP to run the 2025 ASE Figure 3 algorithm.";
  let needSecondary = false;
  let needEA = false;

  const assignElevatedGrade = () => {
    lapStatus = 'Elevated LAP';
    trace.push('elevated_lap');
    if (posNum(derived.eaRatio)) {
      if (derived.eaRatio >= 2) {
        grade = 'Grade 3 Diastolic Dysfunction';
        lapStatus = 'Markedly Elevated LAP';
        severity = 'grade3';
        trace.push('ea_ge_2', 'grade3');
        recommendation = 'Markedly elevated resting LAP (restrictive filling pattern). Clinical correlation and heart failure management indicated; diastolic exercise stress testing is not needed.';
      } else {
        grade = 'Grade 2 Diastolic Dysfunction';
        lapStatus = 'Mildly/Moderately Elevated LAP';
        severity = 'grade2';
        trace.push('ea_lt_2', 'grade2');
        recommendation = 'Elevated resting LAP (pseudonormal filling). Diastolic exercise stress testing is not indicated since elevated filling pressures are already established at rest.';
      }
    } else {
      grade = 'Elevated LAP — Grade 2 or 3 (Enter E/A)';
      severity = 'grade2';
      needEA = true;
      recommendation = 'Mean LAP is elevated. Enter mitral E and A velocities (or E/A ratio) to distinguish Grade 2 (E/A < 2) from Grade 3 (E/A ≥ 2).';
    }
  };

  const evaluatePurpleBox = (contextReason) => {
    needSecondary = true;
    trace.push('purple_box');
    if (secondTierPositive.length >= 1) {
      trace.push('purple_pos');
      notes.push(`Second-tier criterion met (${secondTierPositive.map((x) => `${x.name} ${x.value}`).join(', ')}).`);
      assignElevatedGrade();
    } else if (secondTierMeasured > 0) {
      trace.push('purple_none', 'normal_lap');
      lapStatus = 'Normal LAP';
      if (c1Status === 'abnormal') {
        grade = 'Grade 1 Diastolic Dysfunction';
        severity = 'grade1';
        trace.push('grade1');
        recommendation = symptomatic
          ? 'Normal resting LAP with impaired LV relaxation. Because patient is symptomatic, refer for Diastolic Exercise Echocardiography (Figure 3 / Section 13) to evaluate for exertional elevation in filling pressures (HFpEF).'
          : 'Normal resting LAP with impaired LV relaxation (Grade 1). If patient develops exertional dyspnea, consider Diastolic Exercise Echocardiography.';
        if (symptomatic) trace.push('exercise_echo');
      } else {
        grade = fig2DDPresent ? 'Diastolic Dysfunction (Normal Resting LAP)' : 'Normal Diastolic Function';
        severity = fig2DDPresent ? 'grade1' : 'normal';
        trace.push(fig2DDPresent ? 'grade1' : 'normal_df');
        recommendation = symptomatic
          ? "Normal resting LAP with preserved e' and negative additional variables. In symptomatic patients with abnormal LA/LV structure or function, consider Diastolic Exercise Echocardiography or evaluate non-cardiac causes of isolated TR/PASP or E/e' elevation."
          : 'Resting LAP is likely normal (all evaluated second-tier markers negative). Investigate non-cardiac causes if PASP/TR velocity was elevated in isolation.';
        if (symptomatic && fig2DDPresent) trace.push('exercise_echo');
      }
    } else {
      lapStatus = 'Indeterminate — Additional Variables Needed';
      grade = 'Indeterminate (Evaluate Step 2 Variables)';
      severity = 'indeterminate';
      recommendation = `${contextReason} Enter at least one reliable additional parameter: PV S/D (≤0.67), LARS (≤18%), LAVi (>34 mL/m²), IVRT (≤70 ms), or Supplemental parameters.`;
    }
  };

  if (measuredCount >= 2) {
    if (abnormalCount === 3) {
      branchLabel = 'All 3 Primary Abnormal';
      trace.push('branch_3of3');
      assignElevatedGrade();
    } else if (measuredCount === 3 && abnormalCount === 0) {
      branchLabel = 'All 3 Primary Normal';
      trace.push('branch_all_normal', 'normal_lap', 'normal_df');
      lapStatus = 'Normal LAP';
      grade = 'Normal Diastolic Function';
      severity = 'normal';
      recommendation = "Normal LV diastolic function and normal resting LAP. Per ASE 2025 Section 13, diastolic stress testing is generally not required when diastolic function is completely normal with preserved e' velocity.";
      if (fig2DDPresent) {
        notes.push(`Figure 2 note: Although primary Figure 3 criteria are normal, ≥2 Step 2 remodeling/filling markers are present (${fig2Step2.join(', ')}), which meets Figure 2 criteria for diastolic dysfunction. Correlate clinically.`);
      }
    } else if (c1Status === 'abnormal' && c2Status === 'normal' && c3Status === 'normal') {
      branchLabel = "Reduced e' Only";
      trace.push('branch_e_only');
      if (posNum(derived.eaRatio)) {
        if (derived.eaRatio <= 0.8) {
          trace.push('ea_le_08', 'normal_lap', 'grade1');
          lapStatus = 'Normal LAP';
          grade = 'Grade 1 Diastolic Dysfunction';
          severity = 'grade1';
          recommendation = symptomatic
            ? 'Grade 1 diastolic dysfunction (impaired relaxation, normal resting LAP). Because the patient is symptomatic, Diastolic Exercise Echocardiography is recommended (Figure 3 / Section 13).'
            : 'Grade 1 diastolic dysfunction (impaired relaxation, normal resting LAP). If the patient has unexplained exertional dyspnea, refer for Diastolic Exercise Echocardiography.';
          if (symptomatic) trace.push('exercise_echo');
        } else {
          trace.push('ea_gt_08');
          evaluatePurpleBox("Reduced e' with E/A > 0.8 requires additional variables to rule out elevated LAP.");
        }
      } else {
        needEA = true;
        grade = "Reduced e' Only — Enter E/A Ratio";
        lapStatus = 'Awaiting E/A Ratio';
        severity = 'indeterminate';
        recommendation = "Only e' velocity is reduced. Enter mitral E/A ratio: E/A ≤ 0.8 diagnoses Grade 1 (Normal LAP), while E/A > 0.8 requires second-tier parameters.";
      }
    } else if (measuredCount === 3) {
      branchLabel = abnormalCount === 2 ? 'Any 2 Primary Abnormal' : (c2Status === 'abnormal' ? "Increased E/e' Only" : 'Increased TR/PASP Only');
      trace.push('branch_mixed');
      evaluatePurpleBox(`${branchLabel} requires second-tier evaluation per Figure 3.`);
    } else {
      const missingName = primaryCriteria.find((c) => c.status === 'missing')?.name || '1 primary variable';
      cautions.push(`${missingName} unavailable. Obtain TR jet from multiple windows and consider agitated saline or UEA when TR envelope is incomplete.`);
      if (abnormalCount === 2) {
        branchLabel = `2 of 2 Measured Abnormal (${missingName} missing)`;
        trace.push('branch_mixed');
        evaluatePurpleBox(`2 primary criteria abnormal (${missingName} missing).`);
      } else if (abnormalCount === 1) {
        if (c1Status === 'abnormal' && c2Status === 'normal') {
          branchLabel = `Reduced e' (${missingName} missing)`;
          trace.push('branch_e_only');
          if (posNum(derived.eaRatio) && derived.eaRatio <= 0.8) {
            if (secondTierPositive.length >= 1) {
              trace.push('purple_box', 'purple_pos');
              notes.push(`With ${missingName} unavailable, positive second-tier variable (${secondTierPositive.map((x) => x.name).join(', ')}) supports elevated LAP.`);
              assignElevatedGrade();
            } else {
              trace.push('ea_le_08', 'normal_lap', 'grade1');
              lapStatus = 'Normal LAP (Provisional)';
              grade = 'Grade 1 Diastolic Dysfunction';
              severity = 'grade1';
              recommendation = symptomatic
                ? `Provisional Grade 1 (${missingName} unmeasured). Confirm with Step 2 markers if available, and consider Diastolic Exercise Echocardiography for symptoms.`
                : `Provisional Grade 1 (${missingName} unmeasured; E/A ≤ 0.8 and normal E/e'). Confirm with LAVi, LARS, PV S/D, or IVRT if available.`;
              if (symptomatic) trace.push('exercise_echo');
            }
          } else if (posNum(derived.eaRatio) && derived.eaRatio > 0.8) {
            trace.push('ea_gt_08');
            evaluatePurpleBox(`Reduced e' with E/A > 0.8 (${missingName} missing) requires additional variables.`);
          } else {
            needEA = true;
            grade = 'Enter E/A Ratio (or Additional Variables)';
            lapStatus = 'Awaiting E/A Ratio';
            severity = 'indeterminate';
            recommendation = `Reduced e' with normal E/e' (${missingName} missing). Enter E/A ratio and/or additional variables.`;
          }
        } else {
          branchLabel = `1 of 2 Measured Abnormal (${missingName} missing)`;
          trace.push('branch_mixed');
          evaluatePurpleBox(`1 abnormal primary criterion with ${missingName} missing requires additional variables.`);
        }
      } else {
        branchLabel = `0 of 2 Measured Abnormal (${missingName} missing)`;
        if (secondTierPositive.length >= 1) {
          trace.push('branch_mixed', 'purple_box', 'purple_pos');
          notes.push(`Positive Step 2 marker (${secondTierPositive.map((x) => x.name).join(', ')}) with ${missingName} unmeasured supports elevated LAP.`);
          assignElevatedGrade();
        } else {
          trace.push('branch_all_normal', 'normal_lap', 'normal_df');
          lapStatus = 'Normal LAP (Provisional)';
          grade = 'Normal Diastolic Function';
          severity = 'normal';
          recommendation = `Measured primary criteria normal${secondTierMeasured > 0 ? ' and Step 2 markers normal' : ''}. Because ${missingName} was unavailable, confirm TR velocity with saline/UEA if elevated LAP or PH is suspected.`;
        }
      }
    }
  }

  if (isolatedElevatedLVEDP && lapStatus.startsWith('Normal')) {
    notes.push(`Isolated elevated LVEDP detected (Ar − A = ${input.arMinusA} ms > 30 ms). Per Section 12, report isolated elevated LVEDP as it predisposes to elevated mean LAP with exercise, tachycardia, or increased afterload.`);
  }
  if (posNum(derived.laStiffness) && !larsExcluded) {
    notes.push(`Noninvasive LA Stiffness Index (LARS ÷ Avg E/e') = ${derived.laStiffness} (lower values indicate higher LA stiffness; associated with HFpEF diagnosis and HF hospitalization).`);
  }

  const priorComparison = buildPriorComparison(input.priorGrade, grade);
  const percentiles = evaluateTable5Percentiles(input.patientAge, derived, input);
  const hasAnyData = measuredCount > 0 || posNum(derived.eCm) || posNum(derived.aCm) || secondTierMeasured > 0;
  const reportText = hasAnyData
    ? buildSinusReport({
        grade, lapStatus, derived, input, primaryCriteria, allSecondTier,
        isolatedElevatedLVEDP, symptomatic, ageGroup, cutoffs, priorComparison,
        branchLabel, recommendation, cautions, reportStyle, lateralOnlyMode,
      })
    : '';

  return {
    pathway: 'sinus',
    grade,
    lapStatus,
    severity,
    branchLabel,
    primaryCriteria,
    secondaryChecks: allSecondTier,
    derived,
    fig2: { present: fig2DDPresent, markers: fig2Step2 },
    isolatedElevatedLVEDP,
    lowVelocityRedFlag,
    priorComparison,
    percentiles,
    mistypes,
    discrepancies,
    laviExcluded,
    larsExcluded,
    ageGroup,
    needSecondary,
    needEA,
    trace,
    notes,
    cautions,
    recommendation,
    reportText,
  };
}

function buildSinusReport({
  grade, lapStatus, derived, input, primaryCriteria, allSecondTier,
  isolatedElevatedLVEDP, symptomatic, ageGroup, cutoffs, priorComparison,
  branchLabel, recommendation, cautions, reportStyle, lateralOnlyMode,
}) {
  if (reportStyle === 'concise') {
    return [
      `${grade}; estimated resting mean LAP is ${lapStatus.toLowerCase()}.`,
      isolatedElevatedLVEDP && lapStatus.startsWith('Normal') ? 'Isolated elevation in LVEDP (PV Ar − A > 30 ms).' : null,
      priorComparison,
      symptomatic && (grade.startsWith('Grade 1') || grade.startsWith('Indeterminate')) ? 'Consider diastolic exercise stress echocardiography for exertional symptoms.' : null,
    ].filter(Boolean).join(' ');
  }

  const unit = input.velocityUnit || 'cm/s';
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
  if (posNum(derived.pasp)) meas.push(`Estimated PASP = ${derived.pasp} mm Hg`);

  const baseLines = [
    `LV Diastolic Function (ASE 2025): ${grade}.`,
    `Estimated Mean LA Pressure (LAP) at Rest: ${lapStatus}.`,
    priorComparison,
    isolatedElevatedLVEDP && lapStatus.startsWith('Normal') ? 'Note: Isolated elevation in LVEDP (PV Ar − mitral A duration > 30 ms), predisposing to elevated LAP with exercise, faster heart rate, or increased afterload.' : null,
    meas.length ? `Key Measurements: ${meas.join('; ')}.` : null,
    allSecondTier.length ? `Additional/Supplemental Parameters: ${allSecondTier.map((s) => `${s.name} = ${s.value}`).join('; ')}.` : null,
    ageGroup !== 'standard' ? `Cutoff Basis: ${cutoffs.label}.` : null,
    symptomatic && (grade.startsWith('Grade 1') || grade.startsWith('Indeterminate')) ? 'Clinical Recommendation: Given exertional symptoms with normal/indeterminate resting LAP, consider diastolic exercise stress echocardiography to evaluate for exertional HFpEF.' : null,
  ].filter(Boolean);

  if (reportStyle === 'teaching') {
    baseLines.push(`Algorithm Path (Figure 3): ${branchLabel}.`);
    baseLines.push(`Primary Criteria Breakdown: ${primaryCriteria.map((c) => `${c.name} [${c.status.toUpperCase()}: ${c.detail}]`).join(' | ')}.`);
    if (cautions.length) baseLines.push(`Caveats/Exclusions: ${cautions.join(' ')}`);
    baseLines.push(`Guideline Guidance: ${recommendation}`);
  }

  return baseLines.join('\n');
}

/**
 * 2. ATRIAL FIBRILLATION ALGORITHM (Figure 8, p. 563)
 */
export function gradeAtrialFibrillation(input = {}) {
  const unit = input.velocityUnit || 'cm/s';
  const eCm = normalizeVelocityToCmS(input.eVel, unit);
  const sepECm = normalizeVelocityToCmS(input.septalEPrime, unit);
  const calcSepEE = posNum(eCm) && posNum(sepECm) ? round(eCm / sepECm, 1) : null;
  const septalEE = posNum(input.septalEEOverride) ? input.septalEEOverride : calcSepEE;
  const calcPasp = posNum(input.trVel) && nonNegNum(input.rap) ? round(4 * input.trVel * input.trVel + input.rap, 1) : null;
  const pasp = posNum(input.paspOverride) ? input.paspOverride : calcPasp;

  const mistypes = detectUnitMistypes(input);
  const cautions = [
    ...collectInvalidFields([
      ['Mitral E', input.eVel, false],
      ["Septal e'", input.septalEPrime, false],
      ["Direct Septal E/e'", input.septalEEOverride, false],
      ['Peak TR velocity', input.trVel, false],
      ['RAP', input.rap, true],
      ['PASP', input.paspOverride, false],
      ['DT', input.dt, false],
      ['LARS', input.lars, false],
      ['PV S/D', input.pvSD, false],
      ['BMI', input.bmi, false],
    ]),
    ...detectCrossCheckDiscrepancies(input, { septalEPrime: sepECm }),
  ];
  const primary = [
    { id: 'af_e', name: `Mitral E velocity ≥ ${fmtVelCut(100, unit)} ${unit}`, status: posNum(eCm) ? (eCm >= 100 ? 'abnormal' : 'normal') : 'missing', detail: posNum(eCm) ? `${fmtVelVal(eCm, unit, 1)} ${unit} (cutoff ≥ ${fmtVelCut(100, unit)} ${unit})` : 'Not entered' },
    { id: 'af_ee', name: "Septal E/e' ratio > 11", status: posNum(septalEE) ? (septalEE > 11 ? 'abnormal' : 'normal') : 'missing', detail: posNum(septalEE) ? `${septalEE} (cutoff > 11)` : 'Not entered' },
    { id: 'af_tr', name: 'TR velocity > 2.8 m/s or PASP > 35 mm Hg', status: posNum(pasp) ? (pasp > 35 ? 'abnormal' : 'normal') : (posNum(input.trVel) ? (input.trVel > 2.8 ? 'abnormal' : 'normal') : 'missing'), detail: posNum(pasp) ? `PASP ${pasp} mm Hg (cutoff > 35 mm Hg)` : (posNum(input.trVel) ? `TR ${input.trVel} m/s (cutoff > 2.8 m/s)` : 'Not entered') },
    { id: 'af_dt', name: 'Mitral E Deceleration Time ≤ 160 ms', status: posNum(input.dt) ? (input.dt <= 160 ? 'abnormal' : 'normal') : 'missing', detail: posNum(input.dt) ? `${input.dt} ms (cutoff ≤ 160 ms)` : 'Not entered' },
  ];

  const measured = primary.filter((c) => c.status !== 'missing').length;
  const posCount = primary.filter((c) => c.status === 'abnormal').length;

  const secondary = [
    { id: 'af_lars', name: 'LARS < 18%', status: posNum(input.lars) ? (input.lars < 18 ? 'abnormal' : 'normal') : 'missing', detail: posNum(input.lars) ? `${input.lars}% (cutoff < 18%)` : 'Not entered' },
    { id: 'af_pvsd', name: 'Pulmonary Vein S/D < 1.0', status: posNum(input.pvSD) ? (input.pvSD < 1.0 ? 'abnormal' : 'normal') : 'missing', detail: posNum(input.pvSD) ? `${input.pvSD} (cutoff < 1.0)` : 'Not entered' },
    { id: 'af_bmi', name: 'BMI > 30 kg/m²', status: posNum(input.bmi) ? (input.bmi > 30 ? 'abnormal' : 'normal') : 'missing', detail: posNum(input.bmi) ? `${input.bmi} kg/m² (cutoff > 30 kg/m²)` : 'Not entered' },
  ];
  const secMeasured = secondary.filter((s) => s.status !== 'missing').length;
  const secPos = secondary.filter((s) => s.status === 'abnormal').length;

  const supportive = [];
  if (posNum(input.ivrt) && input.ivrt <= 65) supportive.push(`IVRT ${input.ivrt} ms (≤ 65 ms)`);
  if (posNum(input.pvDDT) && input.pvDDT <= 220) supportive.push(`PV D-wave DT ${input.pvDDT} ms (≤ 220 ms)`);
  if (posNum(input.eVp) && input.eVp >= 1.4) supportive.push(`E/Vp ${input.eVp} (≥ 1.4)`);
  if (posNum(input.peakAccel) && input.peakAccel >= 1900) supportive.push(`Peak E acceleration ${input.peakAccel} cm/s² (≥ 1,900)`);

  let lapStatus = 'Insufficient Data';
  let severity = 'neutral';
  let branchLabel = '';
  let recommendation = '';
  let needSecondary = false;
  const trace = [];
  const notes = ["Use average values from several cardiac cycles reflective of average heart rate (or dual-Doppler simultaneous E & e'). Less beat-to-beat mitral inflow variability at 50 mm/s sweep speed also supports elevated LAP."];

  if (measured === 0) {
    recommendation = "Enter the 4 primary AF criteria from Figure 8: Mitral E velocity, Septal E/e', Peak TR velocity / PASP, and Mitral E Deceleration Time.";
  } else if (posCount >= 3) {
    lapStatus = 'Elevated LAP'; severity = 'grade2'; branchLabel = `${posCount} of 4 Primary Criteria Positive (≥3)`; trace.push('af_3plus', 'af_elevated');
    recommendation = 'Elevated mean LAP in atrial fibrillation (≥3 of 4 primary criteria met).';
  } else if (posCount <= 1 && (measured === 4 || (4 - measured + posCount) <= 1)) {
    lapStatus = 'Normal LAP'; severity = 'normal'; branchLabel = `${posCount} of 4 Primary Criteria Positive (0–1)`; trace.push('af_0or1', 'af_normal');
    recommendation = 'Normal mean LAP in atrial fibrillation (0 or 1 of 4 primary criteria met).';
  } else if (posCount === 2) {
    needSecondary = true; branchLabel = '2 of 4 Primary Criteria Positive → Secondary Tier'; trace.push('af_2of4', 'af_secondary');
    if (secPos >= 2) {
      lapStatus = 'Elevated LAP'; severity = 'grade2'; trace.push('af_sec_2or3', 'af_elevated');
      recommendation = `Elevated mean LAP (${secPos}/3 secondary criteria met: LARS < 18%, PV S/D < 1, BMI > 30).`;
    } else if (secMeasured === 3 && secPos === 0) {
      lapStatus = 'Normal LAP'; severity = 'normal'; trace.push('af_sec_0', 'af_normal');
      recommendation = 'Normal mean LAP (none of the 3 secondary criteria met).';
    } else if (secMeasured > 0 && secPos === 0 && secMeasured < 3) {
      lapStatus = 'Normal LAP (Provisional — Complete Secondary Criteria)'; severity = 'normal'; trace.push('af_sec_0', 'af_normal');
      recommendation = `0 of ${secMeasured} entered secondary criteria positive. Enter remaining secondary variables (LARS, PV S/D, BMI) to confirm Normal LAP.`;
    } else {
      lapStatus = 'Indeterminate LAP'; severity = 'indeterminate'; trace.push('af_sec_1', 'af_indeterminate');
      recommendation = secMeasured === 0
        ? '2 of 4 primary criteria positive. Enter secondary variables: LARS (<18%), PV S/D (<1.0), and BMI (>30 kg/m²).'
        : 'Indeterminate LAP per Figure 8 (only 1 of 3 secondary criteria positive, or secondary parameters unavailable/unreliable).';
    }
  } else {
    lapStatus = 'Incomplete — Enter Remaining Primary Criteria'; severity = 'indeterminate'; branchLabel = `${posCount} positive of ${measured} measured`;
    recommendation = `Only ${measured} of 4 primary criteria entered. Complete remaining primary variables to finalize Figure 8 classification.`;
  }

  if (supportive.length > 0) notes.push(`Additional Table 7 markers supporting elevated LVFP in AF: ${supportive.join('; ')}.`);

  const reportText = measured > 0
    ? [
        `LV Filling Pressure Estimation in Atrial Fibrillation (ASE 2025 Figure 8): ${lapStatus}.`,
        `Primary Criteria (${posCount}/${measured} abnormal): ${primary.filter((p) => p.status !== 'missing').map((p) => `${p.name}: ${p.detail}`).join('; ')}.`,
        needSecondary && secMeasured > 0 ? `Secondary Criteria (${secPos}/${secMeasured} abnormal): ${secondary.filter((s) => s.status !== 'missing').map((s) => `${s.name}: ${s.detail}`).join('; ')}.` : null,
        supportive.length > 0 ? `Supportive Table 7 Findings: ${supportive.join('; ')}.` : null,
      ].filter(Boolean).join('\n')
    : '';

  return {
    pathway: 'af', grade: lapStatus, lapStatus, severity, branchLabel,
    primaryCriteria: primary, secondaryChecks: secondary, needSecondary,
    mistypes, trace, notes, cautions, recommendation, reportText,
    sepEE: septalEE, calcSepEE, pasp, calcPasp,
  };
}

/**
 * 3. MODERATE / SEVERE MAC ALGORITHM (Figure 4, p. 558)
 */
export function gradeMAC(input = {}) {
  const derived = computeDerived(input);
  const ea = derived.eaRatio;
  const ivrt = posNum(input.ivrt) ? input.ivrt : null;
  const mistypes = detectUnitMistypes(input);
  const cautions = [
    ...collectInvalidFields([
      ['Mitral E', input.eVel, false],
      ['Mitral A', input.aVel, false],
      ['Direct E/A', input.eaRatioOverride, false],
      ['IVRT', input.ivrt, false],
    ]),
    ...detectCrossCheckDiscrepancies(input, derived),
  ];
  let lapStatus = 'Insufficient Data';
  let severity = 'neutral';
  let branchLabel = '';
  let recommendation = '';
  const trace = [];
  const notes = ["In moderate/severe MAC, annular calcification restricts lateral e' excursion and narrows mitral orifice area, artificially elevating E and E/e'. Standard Figure 3 should NOT be used; apply Figure 4 (E/A → IVRT)."];

  if (!posNum(ea)) {
    recommendation = 'Enter mitral E and A velocities (or E/A ratio) to run the Figure 4 MAC algorithm.';
  } else if (ea < 0.8) {
    lapStatus = 'Normal LA Pressure'; severity = 'normal'; branchLabel = 'Mitral E/A < 0.8'; trace.push('mac_lt08', 'mac_norm');
    recommendation = 'Normal LA pressure in moderate/severe MAC (Mitral E/A < 0.8).';
  } else if (ea > 1.8) {
    lapStatus = 'Elevated LA Pressure'; severity = 'grade2'; branchLabel = 'Mitral E/A > 1.8'; trace.push('mac_gt18', 'mac_elev');
    recommendation = 'Elevated LA pressure in moderate/severe MAC (Mitral E/A > 1.8).';
  } else {
    branchLabel = 'Mitral E/A 0.8 – 1.8 → Measure IVRT'; trace.push('mac_mid');
    if (!posNum(ivrt)) {
      lapStatus = 'Measure IVRT'; severity = 'indeterminate';
      recommendation = 'Mitral E/A is between 0.8 and 1.8. Measure IVRT: ≥ 80 ms indicates Normal LA pressure; < 80 ms indicates Elevated LA pressure.';
    } else if (ivrt >= 80) {
      lapStatus = 'Normal LA Pressure'; severity = 'normal'; trace.push('mac_ivrt_hi', 'mac_norm');
      recommendation = `Normal LA pressure (Mitral E/A ${ea} in 0.8–1.8 range and IVRT ${ivrt} ms ≥ 80 ms).`;
    } else {
      lapStatus = 'Elevated LA Pressure'; severity = 'grade2'; trace.push('mac_ivrt_lo', 'mac_elev');
      recommendation = `Elevated LA pressure (Mitral E/A ${ea} in 0.8–1.8 range and IVRT ${ivrt} ms < 80 ms).`;
    }
  }

  const reportText = posNum(ea)
    ? `LAP Estimation in Moderate/Severe MAC (ASE 2025 Figure 4): ${lapStatus}.\nMitral E/A ratio = ${ea}${posNum(ivrt) ? `; IVRT = ${ivrt} ms` : ''}.`
    : '';

  return { pathway: 'mac', grade: lapStatus, lapStatus, severity, branchLabel, derived, mistypes, trace, notes, cautions, recommendation, reportText };
}

/**
 * 4. PULMONARY HYPERTENSION ALGORITHM (Figure 6, p. 560)
 */
export function gradePH(input = {}) {
  const unit = input.velocityUnit || 'cm/s';
  const derived = computeDerived(input);
  const ea = derived.eaRatio;
  const eCm = derived.eCm;
  const lars = posNum(input.lars) ? input.lars : null;
  const latEE = derived.lateralEE;
  const lavi = posNum(input.lavi) ? input.lavi : null;

  const mistypes = detectUnitMistypes(input);
  const cautions = [
    ...collectInvalidFields([
      ['Mitral E', input.eVel, false],
      ['Mitral A', input.aVel, false],
      ['Direct E/A', input.eaRatioOverride, false],
      ["Lateral e'", input.lateralEPrime, false],
      ["Direct Lateral E/e'", input.lateralEEOverride, false],
      ['LARS', input.lars, false],
      ['LAVi', input.lavi, false],
    ]),
    ...detectCrossCheckDiscrepancies(input, derived),
  ];

  const eReduced = input.eReducedOverride === true || input.eReducedOverride === 'yes'
    ? true
    : (input.eReducedOverride === false || input.eReducedOverride === 'no')
      ? false
      : (posNum(derived.lateralEPrime) ? derived.lateralEPrime <= 7 : (posNum(derived.septalEPrime) ? derived.septalEPrime <= 6 : null));

  const e50Label = `${fmtVelCut(50, unit)} ${unit}`;
  let lapStatus = 'Insufficient Data';
  let phPhenotype = '';
  let severity = 'neutral';
  let branchLabel = '';
  let recommendation = '';
  const trace = [];
  const notes = ["In moderate/severe PH, RV pressure overload causes septal flattening; therefore use Lateral E/e' (not septal or average E/e')."];
  if (posNum(lavi) && lavi > 34) notes.push(`LAVi is ${lavi} mL/m² (>34 mL/m²), which further favors postcapillary (Group II) PH.`);

  if (!posNum(ea)) {
    recommendation = 'Enter Mitral E velocity and A velocity (or E/A ratio) to begin Figure 6 PH algorithm.';
  } else if (ea <= 0.8 && posNum(eCm) && eCm <= 50) {
    lapStatus = 'Normal LAP'; phPhenotype = 'Favors Precapillary PH (Groups I, III–V)'; severity = 'normal'; branchLabel = `E/A ≤ 0.8 and E ≤ ${e50Label}`; trace.push('ph_left', 'ph_norm');
    recommendation = 'Normal LAP, favoring precapillary (non-cardiac) pulmonary hypertension.';
  } else if (ea >= 2 && eReduced === true) {
    lapStatus = 'Elevated LAP'; phPhenotype = 'Favors Postcapillary PH (Group II)'; severity = 'grade2'; branchLabel = "E/A ≥ 2 and Reduced e'"; trace.push('ph_right', 'ph_elev');
    recommendation = 'Elevated LAP, favoring postcapillary (Group II / left heart disease) pulmonary hypertension.';
  } else if (ea >= 2 && eReduced === null) {
    lapStatus = "Specify e' Status (Reduced vs Preserved)"; severity = 'indeterminate'; branchLabel = "E/A ≥ 2 — Confirm Reduced e'"; trace.push('ph_right');
    recommendation = "Mitral E/A ≥ 2. Enter lateral/septal e' velocity (or mark e' status) to confirm reduced e' for Elevated LAP / Group II PH.";
  } else if (ea <= 0.8 && !posNum(eCm)) {
    lapStatus = 'Enter Mitral E Velocity'; severity = 'indeterminate'; branchLabel = `E/A ≤ 0.8 — Check E ≤ ${e50Label}`;
    recommendation = `Mitral E/A ≤ 0.8. Enter Mitral E velocity to distinguish E ≤ ${e50Label} (Normal LAP) from E > ${e50Label} (check LARS / Lateral E/e').`;
  } else {
    branchLabel = ea >= 2 ? "E/A ≥ 2 with Preserved e' → Check LARS / Lateral E/e'" : (ea <= 0.8 ? `E/A ≤ 0.8 & E > ${e50Label} → LARS / Lateral E/e'` : "E/A > 0.8 to < 2 → LARS / Lateral E/e'");
    trace.push('ph_mid');
    if (posNum(lars)) {
      trace.push('ph_lars');
      if (lars > 18) {
        lapStatus = 'Normal LAP'; phPhenotype = 'Favors Precapillary PH'; severity = 'normal'; trace.push('ph_lars_hi', 'ph_norm');
        recommendation = `Normal LAP in PH (LARS ${lars}% > 18%).`;
      } else {
        lapStatus = 'Elevated LAP'; phPhenotype = 'Favors Postcapillary PH (Group II)'; severity = 'grade2'; trace.push('ph_lars_lo', 'ph_elev');
        recommendation = `Elevated LAP in PH (LARS ${lars}% ≤ 18%${lars <= 16 ? '; also ≤ 16% high-specificity threshold in text' : ''}), favoring Group II PH.`;
      }
    } else if (posNum(latEE)) {
      trace.push('ph_ee');
      if (latEE < 8) {
        lapStatus = 'Normal LAP'; phPhenotype = 'Favors Precapillary PH'; severity = 'normal'; trace.push('ph_ee_lo', 'ph_norm');
        recommendation = `Normal LAP in PH (LARS unavailable; Lateral E/e' ${latEE} < 8).`;
      } else if (latEE > 13) {
        lapStatus = 'Elevated LAP'; phPhenotype = 'Favors Postcapillary PH (Group II)'; severity = 'grade2'; trace.push('ph_ee_hi', 'ph_elev');
        recommendation = `Elevated LAP in PH (LARS unavailable; Lateral E/e' ${latEE} > 13), favoring Group II PH.`;
      } else {
        lapStatus = 'Indeterminate LAP'; phPhenotype = 'Indeterminate Pre- vs Postcapillary PH'; severity = 'indeterminate'; trace.push('ph_ee_mid', 'ph_indet');
        recommendation = `LAP is indeterminate when LARS is unavailable and Lateral E/e' is 8–13 (${latEE}). Consider measuring LARS, assessing LAVi (>34 mL/m² favors Group II), or right heart catheterization.`;
      }
    } else {
      lapStatus = "Enter LARS or Lateral E/e'"; severity = 'indeterminate';
      recommendation = "In this E/A range, measure LA Reservoir Strain (LARS: >18% Normal, ≤18% Elevated). If LARS is unavailable, use Lateral E/e' (<8 Normal, >13 Elevated, 8–13 Indeterminate).";
    }
  }

  const meas = [posNum(eCm) ? `E = ${fmtVelVal(eCm, unit, 1)} ${unit}` : null, posNum(ea) ? `E/A = ${ea}` : null, posNum(lars) ? `LARS = ${lars}%` : null, posNum(latEE) ? `Lateral E/e' = ${latEE}` : null, posNum(lavi) ? `LAVi = ${lavi} mL/m²` : null].filter(Boolean);
  const reportText = meas.length > 0 ? `LAP Estimation in Pulmonary Hypertension (ASE 2025 Figure 6): ${lapStatus}${phPhenotype ? ` — ${phPhenotype}` : ''}.\nMeasurements: ${meas.join('; ')}.` : '';

  return { pathway: 'ph', grade: phPhenotype ? `${lapStatus} (${phPhenotype})` : lapStatus, lapStatus, phPhenotype, severity, branchLabel, derived, mistypes, trace, notes, cautions, recommendation, reportText };
}

/**
 * 5. HEART TRANSPLANT RECIPIENTS IN SINUS RHYTHM (Figure 5, p. 559)
 */
export function gradeHeartTransplant(input = {}) {
  const derived = computeDerived(input);
  const avgEE = derived.avgEE;
  const eSrIvr = posNum(input.eSrIvr) ? input.eSrIvr : null;
  const trVel = posNum(input.trVel) ? input.trVel : null;
  const mistypes = detectUnitMistypes(input);
  const cautions = [
    ...collectInvalidFields([
      ['Mitral E', input.eVel, false],
      ["Septal e'", input.septalEPrime, false],
      ["Lateral e'", input.lateralEPrime, false],
      ["Direct Avg E/e'", input.avgEEOverride, false],
      ['E/SR_IVR', input.eSrIvr, false],
      ['Peak TR velocity', input.trVel, false],
    ]),
    ...detectCrossCheckDiscrepancies(input, derived),
  ];

  let lapStatus = 'Insufficient Data';
  let severity = 'neutral';
  let branchLabel = '';
  let recommendation = '';
  const trace = [];
  const notes = [
    'Predominant early diastolic filling (E/A ≥ 2) is common in normal healthy donor hearts and does not by itself signify elevated LAP.',
    'No single diastolic parameter is reliable enough to predict acute graft rejection.',
  ];

  if (!posNum(avgEE)) {
    recommendation = "Enter Average E/e' (or E velocity + septal & lateral e') to start Figure 5 Heart Transplant algorithm.";
  } else if (avgEE < 7) {
    lapStatus = 'Normal LAP (< 15 mm Hg)'; severity = 'normal'; branchLabel = "Average E/e' < 7"; trace.push('htx_lt7', 'htx_norm');
    recommendation = "Normal LV filling pressure (< 15 mm Hg) based on Average E/e' < 7.";
  } else if (avgEE > 14) {
    lapStatus = 'Elevated LAP (≥ 15 mm Hg)'; severity = 'grade2'; branchLabel = "Average E/e' > 14"; trace.push('htx_gt14', 'htx_elev');
    recommendation = "Elevated LV filling pressure (≥ 15 mm Hg) based on Average E/e' > 14.";
  } else {
    branchLabel = "Average E/e' 7–14 → E/SR_IVR or TR Velocity"; trace.push('htx_mid');
    if (posNum(eSrIvr)) {
      trace.push('htx_sr');
      if (eSrIvr <= 200) {
        lapStatus = 'Normal LAP (< 15 mm Hg)'; severity = 'normal'; trace.push('htx_sr_lo', 'htx_norm');
        recommendation = `Normal LV filling pressure (< 15 mm Hg) based on E/SR_IVR ${eSrIvr} cm ≤ 200 cm.`;
      } else {
        lapStatus = 'Elevated LAP (≥ 15 mm Hg)'; severity = 'grade2'; trace.push('htx_sr_hi', 'htx_elev');
        recommendation = `Elevated LV filling pressure (≥ 15 mm Hg) based on E/SR_IVR ${eSrIvr} cm > 200 cm.`;
      }
    } else if (posNum(trVel)) {
      trace.push('htx_tr');
      if (trVel <= 2.8) {
        lapStatus = 'Normal LAP (< 15 mm Hg)'; severity = 'normal'; trace.push('htx_tr_lo', 'htx_norm');
        recommendation = `Normal LV filling pressure (< 15 mm Hg) based on Peak TR velocity ${trVel} m/s ≤ 2.8 m/s (SR_IVR unavailable).`;
      } else {
        lapStatus = 'Elevated LAP (≥ 15 mm Hg)'; severity = 'grade2'; trace.push('htx_tr_hi', 'htx_elev');
        recommendation = `Elevated LV filling pressure (≥ 15 mm Hg) based on Peak TR velocity ${trVel} m/s > 2.8 m/s (SR_IVR unavailable).`;
      }
    } else {
      lapStatus = 'Indeterminate LAP'; severity = 'indeterminate'; trace.push('htx_indet');
      recommendation = "Average E/e' is 7–14. Measure E/SR_IVR from all 3 apical views (≤200 cm Normal; >200 cm Elevated), or if unfeasible use CW Doppler Peak TR velocity (≤2.8 m/s Normal; >2.8 m/s Elevated).";
    }
  }

  const meas = [posNum(avgEE) ? `Average E/e' = ${avgEE}` : null, posNum(eSrIvr) ? `E/SR_IVR = ${eSrIvr} cm` : null, posNum(trVel) ? `Peak TR velocity = ${trVel} m/s` : null].filter(Boolean);
  const reportText = meas.length > 0 ? `LAP Estimation in Heart Transplant Recipient in Sinus Rhythm (ASE 2025 Figure 5): ${lapStatus}.\nMeasurements: ${meas.join('; ')}.` : '';

  return { pathway: 'htx', grade: lapStatus, lapStatus, severity, branchLabel, derived, mistypes, trace, notes, cautions, recommendation, reportText };
}

/**
 * 6. PERICARDIAL CONSTRICTION VS RESTRICTIVE CARDIOMYOPATHY (Figure 7, p. 562)
 */
export function gradeConstriction(input = {}) {
  const unit = input.velocityUnit || 'cm/s';
  const eaGt08 = parseYN(input.eaGt08);
  const dilatedIVC = parseYN(input.dilatedIVC);
  const septalShift = parseYN(input.septalShift);
  const medialE = normalizeVelocityToCmS(input.medialEPrime, unit);
  const lateralE = normalizeVelocityToCmS(input.lateralEPrime, unit);
  const hvRatio = nonNegNum(input.hvRevRatio) ? input.hvRevRatio : null;
  const svcAug = parseYN(input.svcAugmentation ?? input.svcAug);
  const annulusReversus = posNum(medialE) && posNum(lateralE) ? medialE > lateralE : parseYN(input.annulusReversus);

  const mistypes = detectUnitMistypes(input);
  const cautions = collectInvalidFields([
    ["Medial e'", input.medialEPrime, false],
    ["Lateral e'", input.lateralEPrime, false],
    ['HV Rev/Fwd Ratio', input.hvRevRatio, true],
  ]);

  const cut8 = fmtVelCut(8, unit);
  const cut6 = fmtVelCut(6, unit);
  const cut5 = fmtVelCut(5, unit);
  const medDisp = posNum(medialE) ? `${fmtVelVal(medialE, unit, 1)} ${unit}` : null;
  const latDisp = posNum(lateralE) ? `${fmtVelVal(lateralE, unit, 1)} ${unit}` : null;

  let diagnosis = 'Enter Prerequisite Findings';
  let severity = 'neutral';
  let branchLabel = '';
  let recommendation = '';
  const stats = [];
  const notes = [];
  const trace = [];

  if (eaGt08 === false || dilatedIVC === false) {
    diagnosis = 'Constriction / Restriction Unlikely'; severity = 'normal'; branchLabel = 'Prerequisite Not Met (E/A ≤ 0.8 or Non-dilated IVC)'; trace.push('cp_unlikely');
    recommendation = 'Without both Mitral E/A > 0.8 and a dilated IVC, clinically significant constrictive pericarditis or advanced restrictive cardiomyopathy is unlikely.';
  } else if (eaGt08 !== true || dilatedIVC !== true) {
    recommendation = "Confirm prerequisite findings (Mitral E/A > 0.8 AND Dilated IVC), then enter Respirophasic Septal Motion, Medial/Lateral e', and Hepatic Vein Doppler.";
  } else if (septalShift === false) {
    trace.push('cp_prereq', 'cp_s1_no');
    if (posNum(medialE) && medialE < 6) {
      diagnosis = 'Restrictive Cardiomyopathy Favored (Constriction Unlikely)'; severity = 'grade3'; branchLabel = `Step 1 Negative & Medial e' < ${cut6} ${unit}`; trace.push('cp_rcm');
      recommendation = `No respirophasic septal motion with reduced medial e' (${medDisp} < ${cut6} ${unit}) favors Restrictive Cardiomyopathy per Figure 7. Pursue CMR, CT, or catheterization only if constriction remains clinically suspected.`;
    } else {
      diagnosis = 'Constriction Less Likely — Further Imaging / Cath If Suspected'; severity = 'indeterminate'; branchLabel = 'Step 1 Negative (No Respirophasic Septal Shift)'; trace.push('cp_cath');
      recommendation = 'Absence of respirophasic ventricular septal motion reduces likelihood of constriction (Step 1 Sensitivity 94%, NPV 77%). If clinical suspicion persists, proceed to CMR, cardiac CT, or simultaneous biventricular catheterization.';
    }
  } else if (septalShift === true) {
    trace.push('cp_prereq', 'cp_s1_yes');
    stats.push('Step 1 (Septal shift): Sens 94%, Spec 73%, PPV 93%, NPV 77%');
    if (!posNum(medialE)) {
      diagnosis = "Step 1 Positive — Enter Medial (Septal) e'"; severity = 'indeterminate'; branchLabel = 'Respirophasic Septal Motion Present';
      recommendation = `Enter Mitral Medial (Septal) e' velocity to distinguish Constrictive Pericarditis (>${cut8} ${unit}), Mixed (${cut6}–${cut8} ${unit}), and Restrictive Cardiomyopathy (<${cut6} ${unit}).`;
    } else if (medialE > 8) {
      trace.push('cp_s2_hi', 'cp_cp');
      stats.push(`Step 2 (Medial e' > ${cut8} ${unit}): Sens 81%, Spec 91%, PPV 97%`);
      stats.push('Steps 1 + 2 combined: Sens 80%, Spec 96%, PPV 99%');
      branchLabel = `Step 1 (+) & Medial e' > ${cut8} ${unit}`;
      if (nonNegNum(hvRatio) && hvRatio >= 0.8) {
        diagnosis = 'Definite Constrictive Pericarditis'; severity = 'grade3'; trace.push('cp_s4_yes', 'cp_definite');
        stats.push('Step 1 with both Steps 2 & 4: Sens 67%, Spec 99%, PPV 100%');
        recommendation = `Definite constrictive pericarditis (Steps 1, 2, and 4 all positive: PPV 100%, Specificity 99%). Hepatic vein expiratory diastolic reversal/forward ratio = ${hvRatio} (≥ 0.8).`;
      } else if (nonNegNum(hvRatio) && hvRatio < 0.8 && svcAug === true) {
        diagnosis = 'Exaggerated Intrathoracic Pressure Changes (Lung Disease / Obesity)'; severity = 'grade1'; trace.push('cp_lung');
        recommendation = 'Inspiratory SVC systolic forward flow augmentation without hepatic vein expiratory reversal ≥ 0.8 favors COPD / lung disease or obesity mimicking constriction.';
      } else if (annulusReversus === true) {
        diagnosis = 'Most Likely Constrictive Pericarditis'; severity = 'grade2'; trace.push('cp_s3_yes');
        stats.push('Step 3 (Annulus reversus): Sens 71%, Spec 79%, PPV 93%');
        recommendation = nonNegNum(hvRatio)
          ? `Constrictive pericarditis highly likely (Steps 1–3 positive), though hepatic vein expiratory reversal ratio is < 0.8 (${hvRatio}). Evaluate SVC inspiratory flow augmentation to exclude lung disease/obesity.`
          : `Constrictive pericarditis highly likely (Respirophasic septal shift + Medial e' > ${cut8} ${unit} + Annulus reversus). Assess hepatic vein expiratory reversal ratio (≥ 0.8 confirms Definite Constriction).`;
      } else {
        diagnosis = 'Constrictive Pericarditis Likely'; severity = 'grade2';
        recommendation = nonNegNum(hvRatio)
          ? `Steps 1 & 2 positive (PPV 99%, Spec 96%), with hepatic vein expiratory reversal ratio < 0.8 (${hvRatio}). Assess Annulus Reversus and SVC inspiratory flow augmentation.`
          : `Steps 1 & 2 positive (PPV 99%, Specificity 96%). Evaluate Step 3 (Annulus reversus: medial > lateral e') and Step 4 (Hepatic vein expiratory diastolic reversal/forward ratio ≥ 0.8) to confirm Definite Constriction.`;
      }
    } else if (medialE >= 6 && medialE <= 8) {
      trace.push('cp_s2_mid');
      branchLabel = `Step 1 (+) & Medial e' ${cut6}–${cut8} ${unit} (Mixed Zone)`;
      if (nonNegNum(hvRatio) && hvRatio >= 0.8) {
        diagnosis = 'Definite Constriction (Mixed Physiology Possible)'; severity = 'grade3'; trace.push('cp_s4_yes', 'cp_definite');
        recommendation = `Mixed medial e' (${cut6}–${cut8} ${unit}) with hepatic vein expiratory reversal ratio ${hvRatio} ≥ 0.8 confirms constrictive physiology.`;
      } else if (nonNegNum(hvRatio) && hvRatio < 0.8 && svcAug === true) {
        diagnosis = 'Exaggerated Intrathoracic Pressure Changes (Lung Disease / Obesity)'; severity = 'grade1'; trace.push('cp_lung');
        recommendation = 'Inspiratory SVC systolic forward flow augmentation without hepatic vein expiratory reversal ≥ 0.8 favors COPD / lung disease or obesity mimicking constriction.';
      } else if (annulusReversus === true) {
        diagnosis = 'Most Likely Constrictive Pericarditis (or Mixed)'; severity = 'grade2'; trace.push('cp_s3_yes');
        recommendation = `Medial e' is in the mixed ${cut6}–${cut8} ${unit} range, but Annulus Reversus (medial > lateral e') favors constriction. Evaluate hepatic vein Doppler (≥ 0.8 for Definite Constriction).`;
      } else {
        diagnosis = 'Mixed Constriction and Restriction'; severity = 'indeterminate';
        recommendation = `Medial e' ${cut6}–${cut8} ${unit} indicates possible mixed constriction and myocardial restriction (e.g., radiation heart disease). Check Annulus Reversus, Hepatic Vein Doppler (≥0.8), strain reversus, and CMR/cath.`;
      }
    } else {
      trace.push('cp_s2_lo', 'cp_rcm');
      branchLabel = `Medial e' < ${cut6} ${unit}`;
      diagnosis = 'Restrictive Cardiomyopathy'; severity = 'grade3';
      recommendation = `Medial e' ${medDisp} (< ${cut6} ${unit}) favors Restrictive Cardiomyopathy over pure pericardial constriction. Evaluate cardiac amyloidosis red flags ("5-5-5" TDI sign, apical sparing GLS ratio > 1, LV wall thickening).`;
      if (medialE <= 5 && posNum(lateralE) && lateralE <= 5) {
        notes.push(`Markedly reduced medial & lateral e' (≤${cut5} ${unit}): screen for cardiac amyloidosis ("5-5-5" sign & apical sparing pattern).`);
      }
    }
  } else {
    recommendation = 'Specify whether Respirophasic Ventricular Septal Motion (Step 1) is present.';
  }

  const findingsList = [
    eaGt08 != null ? `E/A > 0.8: ${eaGt08 ? 'Yes' : 'No'}` : null,
    dilatedIVC != null ? `Dilated IVC: ${dilatedIVC ? 'Yes' : 'No'}` : null,
    septalShift != null ? `Respirophasic septal shift: ${septalShift ? 'Yes' : 'No'}` : null,
    medDisp ? `Medial e' = ${medDisp}` : null,
    latDisp ? `Lateral e' = ${latDisp}` : null,
    annulusReversus != null ? `Annulus reversus: ${annulusReversus ? 'Yes' : 'No'}` : null,
    nonNegNum(hvRatio) ? `HV expiratory diastolic rev/fwd ratio = ${hvRatio}` : null,
  ].filter(Boolean);

  const reportText = findingsList.length > 0 ? `Constriction vs. Restriction Evaluation (ASE 2025 Figure 7): ${diagnosis}.\nFindings: ${findingsList.join('; ')}.` : '';

  return { pathway: 'constriction', grade: diagnosis, lapStatus: diagnosis, severity, branchLabel, stats, mistypes, trace, notes, cautions, recommendation, reportText, annRev: annulusReversus };
}

/**
 * 7. DIASTOLIC EXERCISE STRESS ECHOCARDIOGRAPHY (Section 13, p. 556)
 */
export function gradeExerciseEcho(input = {}) {
  const avgEE = posNum(input.exAvgEE) ? input.exAvgEE : null;
  const sepEE = posNum(input.exSeptalEE) ? input.exSeptalEE : null;
  const trVel = posNum(input.exTRVel) ? input.exTRVel : null;
  const pasp = posNum(input.exPASP) ? input.exPASP : null;
  const cautions = collectInvalidFields([
    ["Exercise Avg E/e'", input.exAvgEE, false],
    ["Exercise Septal E/e'", input.exSeptalEE, false],
    ['Exercise TR Velocity', input.exTRVel, false],
    ['Exercise PASP', input.exPASP, false],
  ]);

  const hasEE = posNum(avgEE) || posNum(sepEE);
  const hasTR = posNum(trVel) || posNum(pasp);
  const eeHigh = (posNum(avgEE) && avgEE >= 14) || (posNum(sepEE) && sepEE >= 15);
  const eeNormal = hasEE && (!posNum(avgEE) || avgEE < 10) && (!posNum(sepEE) || sepEE < 10);
  const trHigh = (posNum(trVel) && trVel >= 3.2) || (posNum(pasp) && pasp > 50);
  const trBorderline = posNum(trVel) && trVel > 2.8 && trVel < 3.2;
  const trNormal = (posNum(trVel) && trVel < 2.8) || (!posNum(trVel) && posNum(pasp) && pasp < 35);

  let result = 'Enter Exercise Doppler Values';
  let severity = 'neutral';
  let branchLabel = '';
  let recommendation = '';
  const notes = [
    'Perform with supine bicycle or treadmill exercise (dobutamine is strongly discouraged for diastolic stress testing).',
    "Acquire TR velocity immediately after 2D wall motion, then mitral inflow & annular e' once E and A separate (1–2 min post-exercise).",
  ];

  if (!hasEE && !hasTR) {
    recommendation = "Enter Exercise Average E/e' (or Septal E/e') and Exercise Peak TR velocity (or PASP).";
  } else if (!hasTR) {
    result = 'Enter Exercise Peak TR Velocity (or PASP)'; severity = 'indeterminate'; branchLabel = 'Awaiting Companion Exercise TR / PASP';
    recommendation = "Exercise E/e' entered without peak TR velocity or PASP. Both E/e' and peak TR velocity are required to interpret diastolic stress echocardiography.";
  } else if (!hasEE) {
    result = "Enter Exercise E/e' Ratio"; severity = 'indeterminate'; branchLabel = "Awaiting Companion Exercise E/e'";
    recommendation = "Exercise TR/PASP entered without E/e'. An isolated TR velocity increase does not establish elevated LV filling pressure without E/e'.";
  } else if (eeHigh && trHigh) {
    result = 'Definitely Abnormal — Elevated Exercise LV Filling Pressure'; severity = 'grade3'; branchLabel = "Exercise E/e' ≥14 (or Septal ≥15) AND Peak TR ≥3.2 m/s";
    recommendation = 'Positive diastolic exercise stress echocardiogram confirming elevated LV filling pressure with exertion (supports HFpEF diagnosis; PASP > 50 mm Hg or TR ≥ 3.2 m/s also carries prognostic significance).';
  } else if (eeHigh && trBorderline) {
    result = 'Likely HFpEF — Probable Exercise Elevation in LVFP'; severity = 'grade2'; branchLabel = "Exercise E/e' ≥14 AND Peak TR >2.8 to <3.2 m/s";
    recommendation = 'HFpEF diagnosis is considered likely per ASE 2025 Section 13C. Correlate with symptoms, natriuretic peptides, lung B-lines, or exercise RHC if diagnostic certainty is needed.';
  } else if (eeNormal && trNormal) {
    result = 'Normal Exercise LV Filling Pressure'; severity = 'normal';
    branchLabel = posNum(trVel) ? "Exercise E/e' <10 AND Peak TR <2.8 m/s" : "Exercise E/e' <10 AND Exercise PASP <35 mm Hg";
    recommendation = 'Normal diastolic stress echocardiogram.' + (!posNum(trVel) ? ' Confirm peak TR velocity < 2.8 m/s if an adequate TR Doppler jet is available.' : '') + ' If clinical suspicion for HFpEF remains high despite negative stress echo, invasive exercise hemodynamic catheterization may still be considered.';
  } else if (!eeHigh && trHigh) {
    result = 'Does Not Support HFpEF (Isolated Exercise TR/PASP Elevation)'; severity = 'indeterminate'; branchLabel = "Exercise E/e' <14 with Peak TR ≥3.2 m/s";
    recommendation = "Per ASE 2025 Section 13C, HFpEF diagnosis is NOT supported by E/e' < 14 even with peak TR ≥ 3.2 m/s. Normal individuals can increase TR velocity from higher pulmonary blood flow; consider pulmonary vascular disease or invasive exercise RHC if symptomatic.";
  } else {
    result = 'Indeterminate Diastolic Exercise Test'; severity = 'indeterminate'; branchLabel = 'Borderline / Discordant Exercise Parameters';
    recommendation = "Results fall between normal (E/e' < 10 & TR < 2.8 m/s) and definitively abnormal (E/e' ≥ 14 & TR ≥ 3.2 m/s). Consider lung B-lines, clinical pretest probability, or invasive exercise right heart catheterization.";
  }

  const exVals = [posNum(avgEE) ? `Exercise Average E/e' = ${avgEE}` : null, posNum(sepEE) ? `Exercise Septal E/e' = ${sepEE}` : null, posNum(trVel) ? `Exercise Peak TR velocity = ${trVel} m/s` : null, posNum(pasp) ? `Exercise PASP = ${pasp} mm Hg` : null].filter(Boolean);
  const reportText = exVals.length > 0 ? `Diastolic Exercise Stress Echocardiography (ASE 2025 Section 13): ${result}.\nExercise Measurements: ${exVals.join('; ')}.` : '';

  return { pathway: 'exercise', grade: result, lapStatus: result, severity, branchLabel, notes, cautions, recommendation, reportText };
}

/**
 * 8. SPECIAL POPULATIONS QUICK EVALUATOR (Table 7 & Section 15A/D/E/G)
 */
export function gradeSpecialPopulation(subType, input = {}) {
  const indicators = [];
  let summary = '';
  let severity = 'neutral';
  let lapEstimate = null;
  const notes = [];
  const ivrtTeVal = posNum(input.ivrtTeRatio) ? input.ivrtTeRatio : (posNum(input.ivrtTe) ? input.ivrtTe : null);
  const iasPosVal = input.iasPosition || input.iasPos || null;
  const cautions = collectInvalidFields([
    ['IVRT', input.ivrt, false],
    ['Mitral A', input.aVelMs, false],
    ["IVRT/T(E-e')", input.ivrtTeRatio ?? input.ivrtTe, false],
    ["Avg E/e'", input.avgEE, false],
    ["Septal E/e'", input.sepEE, false],
    ['IAS Velocity', input.iasVel, false],
    ['RAP', input.rap, true],
    ['E/A', input.ea, false],
    ['PASP', input.pasp, false],
    ['LAVi', input.lavi, false],
    ['TR Velocity', input.trVel, false],
    ['Mitral DT', input.dt, false],
    ['PV SFF', input.pvSFF, true],
  ]);

  if (subType === 'ms') {
    if (posNum(input.ivrt)) indicators.push({ name: 'IVRT < 60 ms (specific)', val: `${input.ivrt} ms`, abn: input.ivrt < 60 });
    if (posNum(input.aVelMs)) indicators.push({ name: 'Mitral A velocity > 1.5 m/s', val: `${input.aVelMs} m/s`, abn: input.aVelMs > 1.5 });
    if (posNum(ivrtTeVal)) indicators.push({ name: "IVRT / T(E-e') < 4.2", val: `${ivrtTeVal}`, abn: ivrtTeVal < 4.2 });
    notes.push("E/e' ratio is NOT useful in mitral stenosis. LV diastolic pressures are typically normal/low unless coexisting myocardial disease is present; indicators estimate mean LAP.");
  } else if (subType === 'mr') {
    if (posNum(input.ivrt)) indicators.push({ name: 'IVRT < 60 ms (specific)', val: `${input.ivrt} ms`, abn: input.ivrt < 60 });
    if (isNum(input.arMinusA)) indicators.push({ name: 'PV Ar − Mitral A ≥ 30 ms', val: `${input.arMinusA} ms`, abn: input.arMinusA >= 30 });
    if (posNum(ivrtTeVal)) indicators.push({ name: "IVRT / T(E-e') < 5.6 (< 3 predicts PCWP > 15)", val: `${ivrtTeVal}`, abn: ivrtTeVal < 5.6 });
    if (posNum(input.avgEE)) {
      if (input.depressedEF) indicators.push({ name: "Average E/e' > 14 (depressed EF only)", val: `${input.avgEE}`, abn: input.avgEE > 14 });
      else cautions.push(`Average E/e' (${input.avgEE}) excluded in MR with preserved LVEF (unreliable per Section 15Ab); select "Depressed LVEF (<50%)" if EF is reduced.`);
    }
    notes.push("In primary MR with preserved EF, E/e' and LARS are unreliable. Ar − A duration and IVRT/T(E-e') remain useful regardless of EF.");
  } else if (subType === 'teer') {
    if (posNum(input.iasVel) && nonNegNum(input.rap)) {
      lapEstimate = round(4 * input.iasVel * input.iasVel + input.rap, 1);
      indicators.push({ name: 'Estimated LAP = 4V² + RAP', val: `${lapEstimate} mm Hg`, abn: lapEstimate >= 15 });
    }
    if (posNum(input.iasVel)) indicators.push({ name: 'IAS Left-to-Right Shunt Velocity > 1.7 m/s', val: `${input.iasVel} m/s`, abn: input.iasVel > 1.7 });
    notes.push('Applies to residual interatrial septal shunts after M-TEER, AF ablation, LAAO, transseptal access, or congenital ASD. Less reliable in biventricular heart failure.');
  } else if (subType === 'lvad') {
    if (posNum(input.ea)) indicators.push({ name: 'Mitral E/A > 2.0', val: `${input.ea}`, abn: input.ea > 2 });
    if (nonNegNum(input.rap)) indicators.push({ name: 'RAP > 10 mm Hg', val: `${input.rap} mm Hg`, abn: input.rap > 10 });
    if (posNum(input.pasp)) indicators.push({ name: 'PASP > 40 mm Hg', val: `${input.pasp} mm Hg`, abn: input.pasp > 40 });
    if (posNum(input.avgEE)) indicators.push({ name: "Average E/e' > 14", val: `${input.avgEE}`, abn: input.avgEE > 14 });
    if (posNum(input.sepEE)) indicators.push({ name: "Septal E/e' ≥ 15", val: `${input.sepEE}`, abn: input.sepEE >= 15 });
    if (posNum(input.lavi)) indicators.push({ name: 'LAVi > 33 mL/m²', val: `${input.lavi} mL/m²`, abn: input.lavi > 33 });
    if (nonNegNum(input.rap) && iasPosVal) {
      const delta = iasPosVal === 'right' ? 5 : iasPosVal === 'left' ? -5 : 0;
      lapEstimate = round(input.rap + delta, 1);
      indicators.push({ name: `IAS Position (${iasPosVal}) → Est. LAP`, val: `${lapEstimate} mm Hg`, abn: lapEstimate >= 15 });
    }
    notes.push('Table 7†: LAP ≈ RAP if interatrial septum neutral; +5 mm Hg if bulging right; −5 mm Hg if bulging left.');
  } else if (subType === 'hcm') {
    if (posNum(input.avgEE)) indicators.push({ name: "Average E/e' > 14", val: `${input.avgEE}`, abn: input.avgEE > 14 });
    if (isNum(input.arMinusA)) indicators.push({ name: 'PV Ar − Mitral A ≥ 30 ms', val: `${input.arMinusA} ms`, abn: input.arMinusA >= 30 });
    if (posNum(input.trVel)) indicators.push({ name: 'Peak TR velocity > 2.8 m/s', val: `${input.trVel} m/s`, abn: input.trVel > 2.8 });
    if (posNum(input.lavi)) indicators.push({ name: 'LAVi > 34 mL/m²', val: `${input.lavi} mL/m²`, abn: input.lavi > 34 });
    notes.push('In HCM, diastolic dysfunction is ubiquitous; use a comprehensive multiparametric approach.');
  } else if (subType === 'rcm') {
    if (posNum(input.avgEE)) indicators.push({ name: "Average E/e' > 14", val: `${input.avgEE}`, abn: input.avgEE > 14 });
    if (posNum(input.dt)) indicators.push({ name: 'Mitral DT < 140 ms (specific)', val: `${input.dt} ms`, abn: input.dt < 140 });
    if (posNum(input.ea)) indicators.push({ name: 'Mitral E/A > 2.5 (specific)', val: `${input.ea}`, abn: input.ea > 2.5 });
    if (posNum(input.ivrt)) indicators.push({ name: 'IVRT < 50 ms (specific)', val: `${input.ivrt} ms`, abn: input.ivrt < 50 });
    notes.push("Early RCM may show Grade 1–2 dysfunction; advanced Grade 3 shows E/A > 2.5, DT < 140–150 ms, IVRT < 50 ms, and markedly reduced e' (3–4 cm/s).");
  } else if (subType === 'tachy') {
    if (posNum(input.ivrt)) indicators.push({ name: 'IVRT ≤ 70 ms (79% specific)', val: `${input.ivrt} ms`, abn: input.ivrt <= 70 });
    if (nonNegNum(input.pvSFF)) indicators.push({ name: 'PV Systolic Filling Fraction ≤ 40% (88% specific)', val: `${input.pvSFF}%`, abn: input.pvSFF <= 40 });
    if (posNum(input.avgEE)) indicators.push({ name: "Average E/e' > 14 (high specificity, low sensitivity)", val: `${input.avgEE}`, abn: input.avgEE > 14 });
    notes.push('When E and A fuse during sinus tachycardia, look for a compensatory pause after premature beats to separate E and A velocities.');
  }

  const pos = indicators.filter((i) => i.abn).length;
  const total = indicators.length;
  if (total === 0) { summary = 'Enter Available Table 7 Parameters'; severity = 'neutral'; }
  else if (pos === 0) { summary = `0 of ${total} Elevated-LAP Indicators Positive (Supports Normal LAP)`; severity = 'normal'; }
  else if (pos === total || pos >= 2) { summary = `${pos} of ${total} Indicators Positive — Supports Elevated LV Filling Pressure / LAP`; severity = 'grade2'; }
  else { summary = `${pos} of ${total} Indicator Positive — Equivocal / Correlate Clinically`; severity = 'indeterminate'; }

  const reportText = total > 0 ? `Special Population Assessment (ASE 2025 Table 7 — ${subType.toUpperCase()}): ${summary}.\n${indicators.map((i) => `${i.name}: ${i.val} (${i.abn ? 'Abnormal' : 'Normal'})`).join('; ')}.` : '';

  return { pathway: `special_${subType}`, grade: summary, lapStatus: lapEstimate != null ? `Estimated LAP ${lapEstimate} mm Hg` : summary, severity, indicators, lapEstimate, notes, cautions, reportText };
}

/**
 * 9. HFpEF DIAGNOSTIC PATHWAY (Figure 9, Table 8, Table 9 & H2FPEF Score — Section 16, pp. 564–566)
 */
export function gradeHFpEF(input = {}) {
  const symptoms = Boolean(input.hfSymptoms);
  const lvef = posNum(input.lvef) ? input.lvef : null;
  const mimics = input.mimics || {};
  const activeMimics = Object.entries(mimics).filter(([, v]) => v).map(([k]) => k);
  const npElevated = input.npStatus === 'elevated';
  const restLap = input.restLapStatus || 'unknown'; // 'elevated' | 'normal' | 'indeterminate' | 'unknown'
  const stressOrRhc = input.stressOrRhc || 'not_done'; // 'not_done' | 'positive' | 'negative' | 'inconclusive'

  // H2FPEF Score (0–9, Section 16D, p. 565)
  let h2fpef = 0;
  const h2Parts = [];
  if (posNum(input.bmi) && input.bmi > 30) { h2fpef += 2; h2Parts.push('Heavy BMI > 30 (+2)'); }
  if (input.htnMeds2Plus) { h2fpef += 1; h2Parts.push('≥ 2 HTN meds (+1)'); }
  if (input.afHistory) { h2fpef += 3; h2Parts.push('Atrial Fibrillation (+3)'); }
  if (posNum(input.pasp) && input.pasp > 35) { h2fpef += 1; h2Parts.push('PASP > 35 mm Hg (+1)'); }
  if (posNum(input.age) && input.age > 60) { h2fpef += 1; h2Parts.push('Age > 60 y (+1)'); }
  if (posNum(input.septalEE) && input.septalEE > 9) { h2fpef += 1; h2Parts.push("Septal E/e' > 9 (+1)"); }

  let h2Prob = 'Low Probability (0–1)';
  if (h2fpef >= 6) h2Prob = 'High Probability (6–9; >80%)';
  else if (h2fpef >= 2) h2Prob = 'Intermediate Probability (2–5; ~40–80%)';

  const notes = [];
  if (posNum(input.bmi) && input.bmi > 30 && input.npStatus === 'normal') {
    notes.push('Obesity caveat (Section 16C): Up to 30% of HFpEF patients—especially obese patients—have normal natriuretic peptide levels despite elevated LV filling pressures. Normal NPs do not rule out HFpEF.');
  }
  notes.push('Invasive gold standard (Section 16F): End-expiratory PCWP > 15 mm Hg at rest or ≥ 25 mm Hg with exercise confirms HFpEF.');

  let grade = 'Complete HFpEF Assessment Inputs';
  let severity = 'neutral';
  let branchLabel = 'Figure 9 — HFpEF Diagnostic Pathway';
  let recommendation = 'Confirm HF symptoms/signs, LVEF ≥ 50%, exclude Table 9 mimics, and evaluate resting LAP (Figure 3) followed by exercise echo or RHC if resting LAP is normal.';
  const trace = [];

  if (posNum(lvef) && lvef < 50) {
    grade = 'Not HFpEF (LVEF < 50%)'; severity = 'indeterminate'; branchLabel = `LVEF ${lvef}% (< 50%)`;
    recommendation = `LVEF is ${lvef}% (< 50%). Evaluate as HFrEF (≤40%) or HFmrEF (41–49%) rather than HFpEF; resting diastolic grading (Figure 3) still applies.`;
  } else if (activeMimics.length > 0) {
    grade = 'Alternative Cardiac / Non-Cardiac Diagnosis Present'; severity = 'grade2'; branchLabel = 'Figure 9 — Mimic Exclusion Triggered'; trace.push('hf_mimic');
    recommendation = `Mimic/alternative cause flagged (${activeMimics.join(', ')}). Per Figure 9 & Table 9, address or exclude significant valve disease, CAD, cardiac amyloidosis (5–14% prevalence in suspected HFpEF), HCM, constriction, non-cardiac PH, or pulmonary/anemic causes before diagnosing primary HFpEF.`;
  } else if (!symptoms) {
    grade = 'No Clinical HF Symptoms / Dyspnea Reported'; severity = 'normal'; branchLabel = 'Clinical Syndrome Not Met';
    recommendation = 'Clinical diagnosis of HFpEF requires signs/symptoms of HF (e.g., exertional dyspnea, fatigue, volume overload) plus LVEF ≥ 50% and evidence of elevated LV filling pressure or diastolic dysfunction.';
  } else if (restLap === 'elevated') {
    grade = 'HFpEF Confirmed'; severity = 'grade3'; branchLabel = 'Symptomatic + EF ≥ 50% + Elevated Resting LAP'; trace.push('hf_rest_elev', 'hf_confirmed');
    recommendation = 'HFpEF confirmed per ASE 2025 Figure 9 (symptoms + LVEF ≥ 50% + mimics excluded + elevated resting LAP from Figure 3).';
  } else if (stressOrRhc === 'positive') {
    if (restLap === 'normal' || restLap === 'indeterminate') trace.push('hf_rest_norm');
    grade = 'HFpEF Confirmed (Exertional / Invasive)'; severity = 'grade3';
    branchLabel = restLap === 'unknown' ? 'Positive Exercise Echo / RHC' : 'Normal/Indeterminate Rest LAP + Positive Exercise Echo / RHC';
    trace.push('hf_stress', 'hf_confirmed');
    recommendation = 'HFpEF confirmed via positive diastolic exercise echocardiography or invasive hemodynamic testing (exercise PCWP ≥ 25 mm Hg or resting PCWP > 15 mm Hg).';
  } else if (restLap === 'normal' || restLap === 'indeterminate') {
    trace.push('hf_rest_norm');
    if (stressOrRhc === 'negative') {
      grade = 'Non-Cardiac Dyspnea Favored'; severity = 'normal'; branchLabel = 'Normal Rest LAP + Negative Exercise Echo / RHC'; trace.push('hf_stress', 'hf_noncardiac');
      recommendation = 'Negative exercise stress echo / RHC with normal resting LAP favors non-cardiac dyspnea (evaluate pulmonary disease, anemia, deconditioning, or venous insufficiency). If stress echo was negative but clinical suspicion remains high, consider invasive exercise RHC.';
    } else {
      grade = 'Refer for Diastolic Exercise Echo or RHC'; severity = 'grade1'; branchLabel = 'Dyspnea with Normal/Indeterminate Rest LAP'; trace.push('hf_stress');
      recommendation = `Up to 50% of HFpEF patients have normal resting LAP. Proceed to Diastolic Exercise Stress Echocardiography (Section 13) or Right Heart Catheterization with exercise (H₂FPEF score = ${h2fpef}/9: ${h2Prob}).`;
    }
  }

  // Table 8 Consensus Checks
  const accMet = symptoms && (!posNum(lvef) || lvef >= 50) && (restLap === 'elevated' || stressOrRhc === 'positive' || input.ddPresent);
  const escMet = symptoms && (!posNum(lvef) || lvef >= 50) && npElevated && (restLap === 'elevated' || stressOrRhc === 'positive' || input.ddPresent || input.structuralAbn);

  const reportText = (symptoms || posNum(lvef) || h2fpef > 0 || restLap !== 'unknown' || stressOrRhc !== 'not_done')
    ? [
        `HFpEF Diagnostic Evaluation (ASE 2025 Figure 9): ${grade}.`,
        `H₂FPEF Score: ${h2fpef}/9 — ${h2Prob}${h2Parts.length ? ` (${h2Parts.join('; ')})` : ''}.`,
        `Consensus Criteria (Table 8): ACC/AHA/HFSA ${accMet ? 'Met' : 'Not yet met'} · ESC ${escMet ? 'Met' : 'Not yet met'}.`,
        activeMimics.length ? `Flagged Table 9 Mimics: ${activeMimics.join(', ')}.` : null,
      ].filter(Boolean).join('\n')
    : '';

  return {
    pathway: 'hfpef', grade, lapStatus: `H₂FPEF ${h2fpef}/9 (${h2Prob})`, severity, branchLabel,
    h2fpef, h2Prob, h2Parts, accMet, escMet, trace, notes, cautions: [], recommendation, reportText,
  };
}

/**
 * 10. CARDIAC AMYLOIDOSIS RED FLAG & APICAL SPARING CALCULATOR (Section 15E, p. 561)
 */
export function gradeAmyloidosis(input = {}) {
  const unit = input.velocityUnit || 'cm/s';
  const apical = isNum(input.apicalLS) ? Math.abs(input.apicalLS) : null;
  const mid = isNum(input.midLS) ? Math.abs(input.midLS) : null;
  const basal = isNum(input.basalLS) ? Math.abs(input.basalLS) : null;
  const sepApical = isNum(input.sepApicalLS) ? Math.abs(input.sepApicalLS) : null;
  const sepBasal = isNum(input.sepBasalLS) ? Math.abs(input.sepBasalLS) : null;
  const lvef = posNum(input.lvef) ? input.lvef : null;
  const gls = isNum(input.lvGLS) ? Math.abs(input.lvGLS) : null;
  const sPrime = normalizeVelocityToCmS(input.sPrime, unit);
  const ePrime = normalizeVelocityToCmS(input.ePrime, unit);
  const aPrime = normalizeVelocityToCmS(input.aPrime, unit);

  const mistypes = detectUnitMistypes(input);
  const cautions = collectInvalidFields([
    ['LVEF', input.lvef, false],
    ["Annular s'", input.sPrime, false],
    ["Annular e'", input.ePrime, false],
    ["Annular a'", input.aPrime, false],
  ]);

  const indicators = [];
  let relaps = null;
  if (posNum(apical) && posNum(mid) && posNum(basal)) {
    relaps = round(apical / (mid + basal), 2);
    indicators.push({ name: 'Relative Apical Sparing [Apical ÷ (Mid + Basal) > 1.0]', val: `${relaps}`, abn: relaps > 1.0 });
  }
  let sepRatio = null;
  if (posNum(sepApical) && posNum(sepBasal)) {
    sepRatio = round(sepApical / sepBasal, 2);
    indicators.push({ name: '4Ch Septal Apical-to-Basal Ratio (> 2.1)', val: `${sepRatio}`, abn: sepRatio > 2.1 });
  }
  let efGls = null;
  if (posNum(lvef) && posNum(gls)) {
    efGls = round(lvef / gls, 2);
    indicators.push({ name: 'LVEF ÷ |LV GLS| Ratio (> 4.1)', val: `${efGls}`, abn: efGls > 4.1 });
  }
  if (posNum(sPrime) && posNum(ePrime) && posNum(aPrime)) {
    const sign555 = sPrime < 5 && ePrime < 5 && aPrime < 5;
    const cut5 = fmtVelCut(5, unit);
    indicators.push({
      name: `"5-5-5" Mitral Annular TDI Sign (s', e', a' all < ${cut5} ${unit})`,
      val: `${fmtVelVal(sPrime, unit, 2)} / ${fmtVelVal(ePrime, unit, 2)} / ${fmtVelVal(aPrime, unit, 2)} ${unit}`,
      abn: sign555,
    });
  }

  const posCount = indicators.filter((i) => i.abn).length;
  let grade = 'Enter Strain or TDI Values to Screen';
  let severity = 'neutral';
  let recommendation = 'Enter segmental longitudinal strain, EF/GLS, or mitral annular s\'/e\'/a\' velocities to calculate Section 15E cardiac amyloidosis markers.';
  if (indicators.length > 0) {
    if (posCount >= 2) {
      grade = `High Suspicion for Cardiac Amyloidosis (${posCount}/${indicators.length} Red Flags Positive)`;
      severity = 'grade3';
      recommendation = 'Multiple quantitative cardiac amyloidosis red flags positive. Pursue monoclonal protein screening (AL amyloidosis: serum/urine immunofixation + free light chains) and Tc-99m PYP/DPD scintigraphy or CMR (TTR amyloidosis).';
    } else if (posCount === 1) {
      grade = `Amyloidosis Red Flag Present (${posCount}/${indicators.length} Positive)`;
      severity = 'grade2';
      recommendation = 'At least one quantitative cardiac amyloidosis marker is positive. Correlate with LV/RV wall thickening, biatrial enlargement, low-voltage ECG, or paradoxical low-flow low-gradient AS; consider CMR / PYP scan.';
    } else {
      grade = `0/${indicators.length} Quantitative Amyloidosis Ratios Positive`;
      severity = 'normal';
      recommendation = 'Entered quantitative ratios are below amyloidosis thresholds. Still correlate with clinical red flags (carpal tunnel, spinal stenosis, increased wall thickness) if suspicion persists.';
    }
  }

  const reportText = indicators.length > 0
    ? `Cardiac Amyloidosis Screening (ASE 2025 Section 15E): ${grade}.\n${indicators.map((i) => `${i.name}: ${i.val} (${i.abn ? 'Positive' : 'Negative'})`).join('; ')}.`
    : '';

  return {
    pathway: 'amyloid', grade, lapStatus: grade, severity, relaps, sepRatio, efGls,
    indicators, mistypes, cautions,
    primaryCriteria: indicators.map((i) => ({ name: i.name, status: i.abn ? 'abnormal' : 'normal', detail: i.val })),
    recommendation, reportText,
  };
}
