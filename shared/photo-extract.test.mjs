import assert from 'node:assert/strict';
import {
  buildVisionPrompt,
  parseVisionResponse,
  normalizeEchoOcrText,
  normalizeStressOcrText,
  normalizeMbfOcrText,
  parseOcrText,
} from './photo-extract.js';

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

console.log('\n=== Photo Extraction & OCR Mapping Test Suite ===\n');

test('Vision prompt includes active pathway, target unit, and strict JSON schema', () => {
  const dp = buildVisionPrompt('diastolic', { activeTab: 'sinus', velocityUnit: 'm/s' });
  assert.ok(dp.includes('"sinus"') && dp.includes('"m/s"') && dp.includes('velocityUnit'));
  const ep = buildVisionPrompt('exercise-capacity', {});
  assert.ok(ep.includes('mod_bruce') && ep.includes('anginaIndex') && ep.includes('stDeviationMm'));
});

test('Vision JSON: parses fenced JSON and converts cm/s <-> m/s for Diastolic Sinus', () => {
  const raw = '```json\n{"velocityUnit":"cm/s","values":{"patientAge":68,"eVel":96,"aVel":72,"septalEPrime":6.0,"lateralEPrime":7.0,"trVel":2.4,"rap":5,"lars":15,"lavi":38,"lWaveVel":50},"notes":"Clear image"}\n```';
  const rMs = parseVisionResponse('diastolic', raw, { activeTab: 'sinus', velocityUnit: 'm/s' });
  assert.equal(rMs.error, null);
  assert.equal(rMs.notes, 'Clear image');
  const map = Object.fromEntries(rMs.items.map((i) => [i.key, i.value]));
  assert.equal(map.eVel, '0.96');
  assert.equal(map.aVel, '0.72');
  assert.equal(map.septalEPrime, '0.06');
  assert.equal(map.lateralEPrime, '0.07');
  assert.equal(map.lWaveVel, '0.5');
  assert.equal(map.trVel, '2.4');
  assert.equal(map.lars, '15');

  const rawMs = '{"velocityUnit":"m/s","values":{"eVel":0.85,"septalEPrime":0.065,"lateralEPrime":0.08}}';
  const rCm = parseVisionResponse('diastolic', rawMs, { activeTab: 'sinus', velocityUnit: 'cm/s' });
  const cmMap = Object.fromEntries(rCm.items.map((i) => [i.key, i.value]));
  assert.equal(cmMap.eVel, '85');
  assert.equal(cmMap.septalEPrime, '6.5');
  assert.equal(cmMap.lateralEPrime, '8');
});

test('Vision JSON: remaps aliases for Constriction, Exercise Echo, HFpEF, and Amyloid', () => {
  const cp = parseVisionResponse('diastolic', '{"velocityUnit":"cm/s","values":{"septalEPrime":11.2,"lateralEPrime":8.1,"hvRevRatio":0.92}}', { activeTab: 'constriction', velocityUnit: 'm/s' });
  const cpMap = Object.fromEntries(cp.items.map((i) => [i.key, i.value]));
  assert.equal(cpMap.medialEPrime, '0.112');
  assert.equal(cpMap.lateralEPrime, '0.081');
  assert.equal(cpMap.hvRevRatio, '0.92');
  assert.equal(cpMap.septalEPrime, undefined);

  const ex = parseVisionResponse('diastolic', '{"values":{"avgEEOverride":16,"trVel":3.3,"paspOverride":52}}', { activeTab: 'exercise', velocityUnit: 'cm/s' });
  const exMap = Object.fromEntries(ex.items.map((i) => [i.key, i.value]));
  assert.equal(exMap.exAvgEE, '16');
  assert.equal(exMap.exTRVel, '3.3');
  assert.equal(exMap.exPASP, '52');

  const hf = parseVisionResponse('diastolic', '{"values":{"patientAge":69,"paspOverride":40,"septalEEOverride":14,"lvef":60,"bmi":33}}', { activeTab: 'hfpef', hfSub: 'hfpef' });
  const hfMap = Object.fromEntries(hf.items.map((i) => [i.key, i.value]));
  assert.equal(hfMap.age, '69');
  assert.equal(hfMap.pasp, '40');
  assert.equal(hfMap.septalEE, '14');
  assert.equal(hfMap.lvef, '60');

  const am = parseVisionResponse('diastolic', '{"velocityUnit":"cm/s","values":{"apicalLS":-20,"midLS":-10,"basalLS":-6,"sPrime":4.1,"septalEPrime":3.7,"aPrime":4.2}}', { activeTab: 'hfpef', hfSub: 'amyloid', velocityUnit: 'm/s' });
  const amMap = Object.fromEntries(am.items.map((i) => [i.key, i.value]));
  assert.equal(amMap.apicalLS, '-20');
  assert.equal(amMap.sPrime, '0.041');
  assert.equal(amMap.ePrime, '0.037');
  assert.equal(amMap.aPrime, '0.042');
});

test('Vision JSON: rejects malformed JSON gracefully and filters out-of-range values', () => {
  const bad = parseVisionResponse('diastolic', 'not json at all', { activeTab: 'sinus' });
  assert.equal(bad.items.length, 0);
  assert.ok(bad.error);

  const range = parseVisionResponse('diastolic', '{"velocityUnit":"cm/s","values":{"patientAge":999,"eVel":82,"lvef":120}}', { activeTab: 'sinus', velocityUnit: 'cm/s' });
  const rMap = Object.fromEntries(range.items.map((i) => [i.key, i.value]));
  assert.equal(rMap.eVel, '82');
  assert.equal(rMap.patientAge, undefined);
  assert.equal(rMap.lvef, undefined);
});

test('Vision JSON: parses Exercise Capacity stress summaries and back-calculates HRR', () => {
  const raw = '{"values":{"age":62,"sex":"Male","protocol":"Modified Bruce","duration":8.5,"restHR":68,"peakHR":148,"hrr1":16,"restSBP":128,"restDBP":78,"peakSBP":178,"peakDBP":82,"stDeviationMm":-1.5,"anginaIndex":"non-limiting","onBetaBlocker":true}}';
  const r = parseVisionResponse('exercise-capacity', raw);
  assert.equal(r.error, null);
  const map = Object.fromEntries(r.items.map((i) => [i.key, i.value]));
  assert.equal(map.age, '62');
  assert.equal(map.sex, 'male');
  assert.equal(map.protocol, 'mod_bruce');
  assert.equal(map.duration, '8:30');
  assert.equal(map.hrRec1, '132');
  assert.equal(map.stDeviationMm, '1.5');
  assert.equal(map.anginaIndex, '1');
  assert.equal(map.onBetaBlocker, true);
});

test('OCR: normalizes noisy multi-line GE/Philips echo screen output', () => {
  const noisy = `
    MV E Vel
    O.96 m/5
    MV A Peak
    0.72 m/s
    E’ Med
    0.05 m/s
    TDI Lat e’
    0.066 m/s
    MV DecT 165 ms
    TR Vmax
    2.4 m/s
    LA Vol Ind 38 mL/m2
    LASr 15%
  `;
  const norm = normalizeEchoOcrText(noisy);
  assert.ok(norm.includes('0.96 m/s'));
  const rCm = parseOcrText('diastolic', noisy, { activeTab: 'sinus', velocityUnit: 'cm/s' });
  const map = Object.fromEntries(rCm.items.map((i) => [i.key, i.value]));
  assert.equal(map.eVel, '96');
  assert.equal(map.aVel, '72');
  assert.equal(map.septalEPrime, '5');
  assert.equal(map.lateralEPrime, '6.6');
  assert.equal(map.trVel, '2.4');
  assert.equal(map.lavi, '38');
  assert.equal(map.lars, '15');

  const rMs = parseOcrText('diastolic', noisy, { activeTab: 'sinus', velocityUnit: 'm/s' });
  const msMap = Object.fromEntries(rMs.items.map((i) => [i.key, i.value]));
  assert.equal(msMap.eVel, '0.96');
  assert.equal(msMap.septalEPrime, '0.05');
  assert.equal(msMap.lateralEPrime, '0.066');
});

test('OCR: handles Amyloid 5-5-5 TDI lines and E/E\' vendor labels without collisions', () => {
  const txt = "E/E' Avg 16.5\nE/E' Med 18.2\nE/E' Lat 14.8";
  const r = parseOcrText('diastolic', txt, { activeTab: 'sinus', velocityUnit: 'cm/s' });
  const map = Object.fromEntries(r.items.map((i) => [i.key, i.value]));
  assert.equal(map.avgEEOverride, '16.5');

  const amTxt = "Annular s' 4.1 cm/s\nAnnular e' 3.7 cm/s\nAnnular a' 4.2 cm/s\nLVEF 56%";
  const am = parseOcrText('diastolic', amTxt, { activeTab: 'hfpef', hfSub: 'amyloid', velocityUnit: 'm/s' });
  const amMap = Object.fromEntries(am.items.map((i) => [i.key, i.value]));
  assert.equal(amMap.sPrime, '0.041');
  assert.equal(amMap.ePrime, '0.037');
  assert.equal(amMap.aPrime, '0.042');
  assert.equal(amMap.lvef, '56');
});

test('OCR: normalizes noisy multi-line stress test printout', () => {
  const noisy = `
    62M
    Protocol: MODIFIED BRUCE
    Total Exercise Time
    O8:30
    Resting HR
    68 bpm
    Max Heart Rate
    148 bpm
    1 Min Rec HR
    132 bpm
    Pre-Ex BP
    128/78 mmHg
    Peak Blood Pressure
    178/82 mmHg
    Max ST Depression
    1.5 mm
  `;
  const norm = normalizeStressOcrText(noisy);
  assert.ok(norm.includes('08:30'));
  const r = parseOcrText('exercise-capacity', noisy);
  const map = Object.fromEntries(r.items.map((i) => [i.key, i.value]));
  assert.equal(map.age, '62');
  assert.equal(map.sex, 'male');
  assert.equal(map.protocol, 'mod_bruce');
  assert.equal(map.duration, '8:30');
  assert.equal(map.restHR, '68');
  assert.equal(map.peakHR, '148');
  assert.equal(map.hrRec1, '132');
  assert.equal(map.restSBP, '128');
  assert.equal(map.restDBP, '78');
  assert.equal(map.peakSBP, '178');
  assert.equal(map.peakDBP, '82');
  assert.equal(map.stDeviationMm, '1.5');
});

import {
  computeCropRect,
  applyOcrContrastStretch,
  normalizeGeminiModel,
  callVisionApi,
  extractImageFromDataTransfer,
  extractImageFromClipboardItems,
} from './photo-scanner.js';

test('Mixed-unit echo screens & unit-suffixed Vision JSON strings', () => {
  const mixed = '{"velocityUnit":"m/s","values":{"eVel":"0.96 m/s","aVel":"0.72 m/s","septalEPrime":"6.0 cm/s","lateralEPrime":7.0,"lars":"15%","ivrt":"68 ms","peakAccel":"1,900 cm/s²"}}';
  const rMs = parseVisionResponse('diastolic', mixed, { activeTab: 'sinus', velocityUnit: 'm/s' });
  const msMap = Object.fromEntries(rMs.items.map((i) => [i.key, i.value]));
  assert.equal(msMap.eVel, '0.96');
  assert.equal(msMap.aVel, '0.72');
  assert.equal(msMap.septalEPrime, '0.06');
  assert.equal(msMap.lateralEPrime, '0.07');
  assert.equal(msMap.lars, '15');
  assert.equal(msMap.ivrt, '68');

  const rCm = parseVisionResponse('diastolic', mixed, { activeTab: 'sinus', velocityUnit: 'cm/s' });
  const cmMap = Object.fromEntries(rCm.items.map((i) => [i.key, i.value]));
  assert.equal(cmMap.eVel, '96');
  assert.equal(cmMap.septalEPrime, '6');
  assert.equal(cmMap.lateralEPrime, '7');

  const af = parseVisionResponse('diastolic', mixed, { activeTab: 'af', velocityUnit: 'cm/s' });
  const afMap = Object.fromEntries(af.items.map((i) => [i.key, i.value]));
  assert.equal(afMap.peakAccel, '1900');

  const ex = parseVisionResponse('exercise-capacity', '{"values":{"age":"58 yr","sex":"female","protocol":"Balke-Ware","duration":"8.5 min","watts":"150 W","weight":"172 lb","speed":"5.5 km/h","restHR":"64 bpm","peakHR":"148 bpm","stDeviationMm":"-1.5 mm"}}');
  const exMap = Object.fromEntries(ex.items.map((i) => [i.key, i.value]));
  assert.equal(exMap.age, '58');
  assert.equal(exMap.protocol, 'balke_f');
  assert.equal(exMap.duration, '8:30');
  assert.equal(exMap.watts, '150');
  assert.equal(exMap.weight, '172');
  assert.equal(exMap.weightUnit, 'lb');
  assert.equal(exMap.speed, '5.5');
  assert.equal(exMap.speedUnit, 'km/h');
  assert.equal(exMap.stDeviationMm, '1.5');
});

test('Redundant computed overrides auto-uncheck with auto-calc hint; discordant overrides stay checked', () => {
  const redundant = parseVisionResponse('diastolic', '{"velocityUnit":"m/s","values":{"eVel":0.96,"aVel":0.72,"eaRatioOverride":1.33,"septalEPrime":0.06,"lateralEPrime":0.07,"avgEEOverride":14.8,"trVel":2.4,"rap":5,"paspOverride":28}}', { activeTab: 'sinus', velocityUnit: 'm/s' });
  const byKey = Object.fromEntries(redundant.items.map((i) => [i.key, i]));
  assert.equal(byKey.eaRatioOverride.selected, false);
  assert.equal(byKey.eaRatioOverride.hint, 'auto-calc');
  assert.equal(byKey.avgEEOverride.selected, false);
  assert.equal(byKey.avgEEOverride.hint, 'auto-calc');
  assert.equal(byKey.paspOverride.selected, false);
  assert.equal(byKey.paspOverride.hint, 'auto-calc');

  const discordant = parseVisionResponse('diastolic', '{"velocityUnit":"cm/s","values":{"eVel":96,"aVel":72,"eaRatioOverride":2.1,"septalEPrime":6,"lateralEPrime":7,"avgEEOverride":9.0,"trVel":2.4,"rap":5,"paspOverride":45}}', { activeTab: 'sinus', velocityUnit: 'cm/s' });
  const dKey = Object.fromEntries(discordant.items.map((i) => [i.key, i]));
  assert.equal(dKey.eaRatioOverride.selected, true);
  assert.equal(dKey.avgEEOverride.selected, true);
  assert.equal(dKey.paspOverride.selected, true);
});

test('OCR: negative multi-line strain, leading decimals, LAVi (BP), PV D-Wave DT isolation, prime lookalikes & Special MS', () => {
  const echo = `
    MV E Vel
    .96 m/s
    LA Vol Ind (BP) 38
    PV D-Wave DT 210 ms
    MV DT 160 ms
    LV GLS
    -18.5%
    E" Med 6.0 cm/s
    E* Lat 7.0 cm/s
    Peak E Accel 1,900 cm/s2
    E/Vp 1.8
  `;
  const r = parseOcrText('diastolic', echo, { activeTab: 'sinus', velocityUnit: 'cm/s' });
  const m = Object.fromEntries(r.items.map((i) => [i.key, i.value]));
  assert.equal(m.eVel, '96');
  assert.equal(m.lavi, '38');
  assert.equal(m.lvGLS, '18.5');
  assert.equal(m.septalEPrime, '6');
  assert.equal(m.lateralEPrime, '7');

  const af = parseOcrText('diastolic', echo, { activeTab: 'af', velocityUnit: 'cm/s' });
  const afm = Object.fromEntries(af.items.map((i) => [i.key, i.value]));
  assert.equal(afm.pvDDT, '210');
  assert.equal(afm.dt, '160');
  assert.equal(afm.peakAccel, '1900');
  assert.equal(afm.eVp, '1.8');

  // Amyloid segmental strain must NOT let 4Ch Septal Apical overwrite Mean Apical
  const amTxt = 'Mean Apical LS\n-20%\nMean Mid LS\n-10%\nMean Basal LS\n-6%\n4Ch Septal Apical LS\n-19%\n4Ch Septal Basal LS\n-7%\nS" med 4.1 cm/s\nA° med 4.2 cm/s';
  const am = parseOcrText('diastolic', amTxt, { activeTab: 'hfpef', hfSub: 'amyloid', velocityUnit: 'cm/s' });
  const amm = Object.fromEntries(am.items.map((i) => [i.key, i.value]));
  assert.equal(amm.apicalLS, '-20');
  assert.equal(amm.midLS, '-10');
  assert.equal(amm.basalLS, '-6');
  assert.equal(amm.sepApicalLS, '-19');
  assert.equal(amm.sepBasalLS, '-7');
  assert.equal(amm.sPrime, '4.1');
  assert.equal(amm.aPrime, '4.2');

  // Special MS maps aVel to aVelMs in m/s
  const ms = parseOcrText('diastolic', 'Mitral A 165 cm/s, IVRT 55 ms', { activeTab: 'special', specialSub: 'ms', velocityUnit: 'cm/s' });
  const msm = Object.fromEntries(ms.items.map((i) => [i.key, i.value]));
  assert.equal(msm.aVelMs, '1.65');
  assert.equal(msm.ivrt, '55');
});

test('OCR: messy stress labels (Peak Exercise HR, 1-Min Recovery HR, Max Exercise BP, Max ST Level, 8.5 min)', () => {
  const txt = `
    Standard Bruce
    Total Exercise Time
    8.5 min
    Peak Exercise HR
    152
    1-Min Recovery HR
    130
    Max Exercise BP
    184/82
    Max ST Level
    -1.5 mm
  `;
  const r = parseOcrText('exercise-capacity', txt);
  const m = Object.fromEntries(r.items.map((i) => [i.key, i.value]));
  assert.equal(m.protocol, 'bruce');
  assert.equal(m.duration, '8:30');
  assert.equal(m.peakHR, '152');
  assert.equal(m.hrRec1, '130');
  assert.equal(m.peakSBP, '184');
  assert.equal(m.peakDBP, '82');
  assert.equal(m.stDeviationMm, '1.5');
});

test('Scanner helpers: computeCropRect clamps bounds and applyOcrContrastStretch inverts dark monitor', () => {
  const moved = computeCropRect({ x: 0.2, y: 0.2, w: 0.5, h: 0.5 }, 'move', 0.9, -0.9, 0.1);
  assert.deepEqual(moved, { x: 0.5, y: 0, w: 0.5, h: 0.5 });

  const shrunk = computeCropRect({ x: 0.2, y: 0.2, w: 0.4, h: 0.4 }, 'nw', 0.9, 0.9, 0.1);
  assert.ok(Math.abs(shrunk.w - 0.1) < 1e-9 && Math.abs(shrunk.h - 0.1) < 1e-9);
  assert.ok(Math.abs(shrunk.x - 0.5) < 1e-9 && Math.abs(shrunk.y - 0.5) < 1e-9);

  // Dark background (20,20,20) + bright text (220,220,220) inverted -> background 255, text 0
  const px = new Uint8ClampedArray([20, 20, 20, 255, 220, 220, 220, 255]);
  applyOcrContrastStretch(px, { invertDark: true });
  assert.equal(px[0], 255);
  assert.equal(px[4], 0);
});

test('Scanner helpers: normalizeGeminiModel migrates deprecated models and strips models/ prefix', () => {
  assert.equal(normalizeGeminiModel(''), 'gemini-3.5-flash-lite');
  assert.equal(normalizeGeminiModel(undefined), 'gemini-3.5-flash-lite');
  assert.equal(normalizeGeminiModel('gemini-2.5-flash'), 'gemini-3.5-flash-lite');
  assert.equal(normalizeGeminiModel('models/gemini-2.5-flash'), 'gemini-3.5-flash-lite');
  assert.equal(normalizeGeminiModel('gemini-2.0-flash'), 'gemini-3.5-flash-lite');
  assert.equal(normalizeGeminiModel('gemini-1.5-flash'), 'gemini-3.5-flash-lite');
  assert.equal(normalizeGeminiModel('models/gemini-3.5-flash-lite'), 'gemini-3.5-flash-lite');
  assert.equal(normalizeGeminiModel('gemini-3.6-flash'), 'gemini-3.6-flash');
  assert.equal(normalizeGeminiModel('models/gemini-3.6-flash'), 'gemini-3.6-flash');
});

try {
  // Gemini migrates deprecated model, strips models/ prefix, omits temperature, and filters thought parts
  let capturedGeminiUrl = '';
  let capturedGeminiBody = null;
  const gemOut = await callVisionApi({
    provider: 'gemini',
    model: 'models/gemini-2.5-flash',
    apiKey: 'test-key',
    prompt: 'extract',
    jpegDataUrl: 'data:image/jpeg;base64,AA==',
    fetchImpl: async (url, opts) => {
      capturedGeminiUrl = url;
      capturedGeminiBody = JSON.parse(opts.body);
      return {
        ok: true,
        json: async () => ({
          candidates: [{
            content: {
              parts: [
                { thought: true, text: 'internal reasoning {bad}' },
                { text: '{"velocityUnit":"cm/s","values":{"eVel":88}}' },
              ],
            },
          }],
        }),
      };
    },
  });
  assert.ok(capturedGeminiUrl.includes('/v1beta/models/gemini-3.5-flash-lite:generateContent'));
  assert.deepEqual(capturedGeminiBody.generationConfig, { responseMimeType: 'application/json' });
  assert.equal(gemOut, '{"velocityUnit":"cm/s","values":{"eVel":88}}');

  // Omitted model defaults to gemini-3.5-flash-lite
  let defaultGeminiUrl = '';
  await callVisionApi({
    provider: 'gemini',
    apiKey: 'test-key',
    prompt: 'extract',
    jpegDataUrl: 'data:image/jpeg;base64,AA==',
    fetchImpl: async (url) => {
      defaultGeminiUrl = url;
      return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '{}' }] } }] }) };
    },
  });
  assert.ok(defaultGeminiUrl.includes('/v1beta/models/gemini-3.5-flash-lite:generateContent'));

  // OpenAI sends response_format json_object and image detail high
  let capturedBody = null;
  await callVisionApi({
    provider: 'openai',
    model: 'gpt-4o-mini',
    apiKey: 'test-key',
    prompt: 'extract',
    jpegDataUrl: 'data:image/jpeg;base64,AA==',
    fetchImpl: async (_url, opts) => {
      capturedBody = JSON.parse(opts.body);
      return { ok: true, json: async () => ({ choices: [{ message: { content: '{}' } }] }) };
    },
  });
  assert.deepEqual(capturedBody.response_format, { type: 'json_object' });
  assert.equal(capturedBody.messages[0].content[1].image_url.detail, 'high');

  // HTTP 401
  await assert.rejects(
    () => callVisionApi({
      provider: 'gemini', apiKey: 'bad', prompt: 'p', jpegDataUrl: 'data:image/jpeg;base64,AA==',
      fetchImpl: async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'bad key' } }) }),
    }),
    /Invalid or unauthorized API key \(HTTP 401\)/
  );

  // HTTP 429
  await assert.rejects(
    () => callVisionApi({
      provider: 'openai', apiKey: 'k', prompt: 'p', jpegDataUrl: 'data:image/jpeg;base64,AA==',
      fetchImpl: async () => ({ ok: false, status: 429, json: async () => ({ error: { message: 'quota' } }) }),
    }),
    /HTTP 429/
  );

  // Timeout abort
  await assert.rejects(
    () => callVisionApi({
      provider: 'gemini', apiKey: 'k', prompt: 'p', jpegDataUrl: 'data:image/jpeg;base64,AA==',
      timeoutMs: 25,
      fetchImpl: (_url, opts) => new Promise((_res, rej) => {
        opts.signal.addEventListener('abort', () => {
          const e = new Error('aborted');
          e.name = 'AbortError';
          rej(e);
        });
      }),
    }),
    /timed out/
  );

  // External cancel signal yields AbortError
  const ext = new AbortController();
  ext.abort();
  await assert.rejects(
    () => callVisionApi({
      provider: 'gemini', apiKey: 'k', prompt: 'p', jpegDataUrl: 'data:image/jpeg;base64,AA==',
      signal: ext.signal,
      fetchImpl: (_url, opts) => {
        if (opts.signal.aborted) {
          const e = new Error('aborted');
          e.name = 'AbortError';
          return Promise.reject(e);
        }
        return Promise.resolve({ ok: true, json: async () => ({}) });
      },
    }),
    (err) => err.name === 'AbortError'
  );

  // Network / CSP error
  await assert.rejects(
    () => callVisionApi({
      provider: 'gemini', apiKey: 'k', prompt: 'p', jpegDataUrl: 'data:image/jpeg;base64,AA==',
      fetchImpl: async () => { throw new TypeError('Failed to fetch'); },
    }),
    /Network request blocked or offline/
  );

  passed++;
  console.log('  ✓ Vision API helper: Gemini thinking filter, OpenAI json_object/high detail, errors & timeout abort');
} catch (err) {
  console.error('  ✗ Vision API helper: Gemini thinking filter, OpenAI json_object/high detail, errors & timeout abort');
  console.error(`    ${err.message}`);
  process.exitCode = 1;
}

test('MBF Vision prompt includes column order warning and PET workstation schema', () => {
  const mp = buildVisionPrompt('myocardial-blood-flow', { tracer: 'rb82', software: '4dm' });
  assert.ok(mp.includes('COLUMN ORDER'));
  assert.ok(mp.includes('globalRest'));
  assert.ok(mp.includes('f18_flurpiridaz'));
  assert.ok(mp.includes('4dm'));
});

test('MBF Vision JSON parses flows, CACS, LVEF & auto-unchecks concordant MFR overrides', () => {
  const raw = '{"values":{"age":72,"sex":"Male","tracer":"Rb-82","software":"4DM","globalRest":0.76,"globalStress":1.18,"globalMfrOverride":1.55,"ladRest":0.71,"ladStress":1.12,"ladMfrOverride":1.95,"cacs":916,"restLvef":58,"stressLvef":57}}';
  const r = parseVisionResponse('myocardial-blood-flow', raw);
  assert.equal(r.error, null);
  const byKey = Object.fromEntries(r.items.map((i) => [i.key, i]));
  assert.equal(byKey.globalRest.value, '0.76');
  assert.equal(byKey.globalStress.value, '1.18');
  assert.equal(byKey.globalMfrOverride.selected, false); // 1.18/0.76 = 1.55 concordant
  assert.equal(byKey.globalMfrOverride.hint, 'auto-calc');
  assert.equal(byKey.ladMfrOverride.selected, true); // 1.12/0.71 = 1.58 vs 1.95 discordant
  assert.equal(byKey.cacs.value, '916');
  assert.equal(byKey.tracer.value, 'rb82');
});

test('MBF OCR normalizes noisy Stress/Rest/MBFR and Rest/Stress/MFR tables', () => {
  const t4dm = `
    Stress (mL/g/min) | Rest (mL/g/min) | MBFR
    LAD | 1.12 | O.71 | 1.57
    LCX | 1.45 | 0.87 | 1.66
    RCA | 1.30 | 0.75 | 1.47
    TOT | 1.18 | O.76 | 1.56
  `;
  const norm = normalizeMbfOcrText(t4dm);
  assert.ok(norm.includes('Global 1.18 0.76 1.56'));
  const r1 = parseOcrText('myocardial-blood-flow', t4dm);
  const m1 = Object.fromEntries(r1.items.map((i) => [i.key, i]));
  assert.equal(m1.ladStress.value, '1.12');
  assert.equal(m1.ladRest.value, '0.71');
  assert.equal(m1.lcxStress.value, '1.45');
  assert.equal(m1.globalStress.value, '1.18');
  assert.equal(m1.globalRest.value, '0.76');
  assert.equal(m1.globalMfrOverride.selected, false);

  const tQpet = `
    Rest mL/min/g  Stress mL/min/g  MFR
    Global .80 2.00 2.50
    LAD 0.75 1.80 2.40
  `;
  const r2 = parseOcrText('myocardial-blood-flow', tQpet);
  const m2 = Object.fromEntries(r2.items.map((i) => [i.key, i]));
  assert.equal(m2.globalRest.value, '0.8');
  assert.equal(m2.globalStress.value, '2');
  assert.equal(m2.ladRest.value, '0.75');
  assert.equal(m2.ladStress.value, '1.8');
});

test('MBF Vision JSON (adversarial): zero scores, unit-suffixed/comma strings, worstSeg & out-of-range filtering', () => {
  const raw = JSON.stringify({
    values: {
      age: 5,
      globalRest: '25 mL/min/g',
      globalStress: '1.18 mL/min/g',
      restLvef: 120,
      stressLvef: 62,
      cacs: 0,
      sss: 0,
      sds: 0,
      worstSegRest: 0.78,
      worstSegStress: 1.30,
      worstSegMfrOverride: 1.67,
      tidRatio: 1.15,
    },
  });
  const r = parseVisionResponse('myocardial-blood-flow', raw);
  assert.equal(r.error, null);
  const byKey = Object.fromEntries(r.items.map((i) => [i.key, i]));
  assert.equal(byKey.age, undefined);
  assert.equal(byKey.globalRest, undefined);
  assert.equal(byKey.restLvef, undefined);
  assert.equal(byKey.globalStress.value, '1.18');
  assert.equal(byKey.stressLvef.value, '62');
  assert.equal(byKey.cacs.value, '0');
  assert.equal(byKey.sss.value, '0');
  assert.equal(byKey.sds.value, '0');
  assert.equal(byKey.worstSegMfrOverride.selected, false);
  assert.equal(byKey.worstSegMfrOverride.hint, 'auto-calc');
  assert.equal(byKey.tidRatio.value, '1.15');

  const rawComma = '{"values":{"cacs":"1,545","globalRest":"0,76"}}';
  const rc = parseVisionResponse('myocardial-blood-flow', rawComma);
  const cMap = Object.fromEntries(rc.items.map((i) => [i.key, i.value]));
  assert.equal(cMap.cacs, '1545');
  assert.equal(cMap.globalRest, '0.76');
  const rawNeg = '{"values":{"cacs":-5,"sss":-1}}';
  const rn = parseVisionResponse('myocardial-blood-flow', rawNeg);
  assert.equal(rn.items.length, 0);
});

test('MBF OCR (adversarial): Myocardium alias, CACS 1,545, SSS/SDS, European commas, pipe single-line & bounds filtering', () => {
  const txt = `
    Stress Rest MBFR | LAD 1.12 0,71 1.57 | LCx 1.45 0,87 1.66 | RCA 1.30 0,75 1.47
    Myocardium 1.18 0,76 1.56
    CACS 1,545  SSS 6  SDS 4  Rest HR 999  Stress HR 92
  `;
  const r = parseOcrText('myocardial-blood-flow', txt);
  const m = Object.fromEntries(r.items.map((i) => [i.key, i.value]));
  assert.equal(m.ladStress, '1.12');
  assert.equal(m.ladRest, '0.71');
  assert.equal(m.lcxStress, '1.45');
  assert.equal(m.rcaRest, '0.75');
  assert.equal(m.globalStress, '1.18');
  assert.equal(m.globalRest, '0.76');
  assert.equal(m.cacs, '1545');
  assert.equal(m.sss, '6');
  assert.equal(m.sds, '4');
  assert.equal(m.restHR, undefined); // 999 > 200 filtered
  assert.equal(m.stressHR, '92');
});

test('Clipboard helper: extractImageFromDataTransfer prioritizes image/png, falls back to files, ignores text-only', () => {
  const pngFile = { name: 'shot.png', type: 'image/png' };
  const tiffFile = { name: 'shot.tiff', type: 'image/tiff' };
  const mixed = {
    items: [
      { type: 'text/plain', getAsFile: () => null },
      { type: 'image/tiff', getAsFile: () => tiffFile },
      { type: 'image/png', getAsFile: () => pngFile },
    ],
    files: [],
  };
  assert.equal(extractImageFromDataTransfer(mixed), pngFile);

  const filesOnly = {
    items: [],
    files: [
      { name: 'notes.txt', type: 'text/plain' },
      { name: 'echo.jpg', type: 'image/jpeg' },
    ],
  };
  assert.equal(extractImageFromDataTransfer(filesOnly).name, 'echo.jpg');

  const textOnly = {
    items: [{ type: 'text/plain', getAsFile: () => null }],
    files: [],
  };
  assert.equal(extractImageFromDataTransfer(textOnly), null);
  assert.equal(extractImageFromDataTransfer(null), null);

  // Skips 0-byte PNG stub and falls back to valid JPEG; handles uppercase IMAGE/PNG; ranks files
  const zeroPng = { name: 'empty.png', type: 'image/png', size: 0 };
  const validJpg = { name: 'valid.jpg', type: 'image/jpeg', size: 128 };
  const withZero = {
    items: [
      { type: 'image/png', getAsFile: () => zeroPng },
      { type: 'image/jpeg', getAsFile: () => validJpg },
    ],
    files: [],
  };
  assert.equal(extractImageFromDataTransfer(withZero), validJpg);

  const upperMime = {
    items: [{ type: 'IMAGE/PNG', getAsFile: () => ({ name: 'u.png', type: 'IMAGE/PNG', size: 64 }) }],
    files: [],
  };
  assert.equal(extractImageFromDataTransfer(upperMime).name, 'u.png');

  const rankedFiles = {
    items: [],
    files: [
      { name: 'scan.tiff', type: 'image/tiff', size: 200 },
      { name: 'empty.png', type: 'image/png', size: 0 },
      { name: 'scan.png', type: 'image/png', size: 200 },
    ],
  };
  assert.equal(extractImageFromDataTransfer(rankedFiles).name, 'scan.png');
});

try {
  const pngBlob = new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' });
  const tiffBlob = new Blob([new Uint8Array([73, 73])], { type: 'image/tiff' });
  const jpegBlob = new Blob([new Uint8Array([255, 216, 255])], { type: 'image/jpeg' });
  const emptyBlob = new Blob([], { type: 'image/png' });
  const extracted = await extractImageFromClipboardItems([
    {
      types: ['text/plain', 'image/tiff', 'image/png'],
      getType: async (t) => (t === 'image/png' ? pngBlob : tiffBlob),
    },
  ]);
  assert.ok(extracted);
  assert.equal(extracted.type, 'image/png');
  assert.equal(extracted.name, 'screenshot.png');

  // Falls back to image/jpeg when image/png getType rejects
  const recovered = await extractImageFromClipboardItems([
    {
      types: ['image/png', 'image/jpeg'],
      getType: async (t) => {
        if (t === 'image/png') throw new Error('decode failed');
        return jpegBlob;
      },
    },
  ]);
  assert.ok(recovered);
  assert.equal(recovered.type, 'image/jpeg');
  assert.equal(recovered.name, 'screenshot.jpg');

  // Skips 0-byte blob and returns next valid candidate
  const nonEmpty = await extractImageFromClipboardItems([
    {
      types: ['image/png', 'image/jpeg'],
      getType: async (t) => (t === 'image/png' ? emptyBlob : jpegBlob),
    },
  ]);
  assert.ok(nonEmpty);
  assert.equal(nonEmpty.type, 'image/jpeg');

  const none = await extractImageFromClipboardItems([
    {
      types: ['text/plain', 'text/html'],
      getType: async () => new Blob(['hi'], { type: 'text/plain' }),
    },
  ]);
  assert.equal(none, null);

  passed++;
  console.log('  ✓ Clipboard helper: extractImageFromClipboardItems prefers image/png, falls back cleanly & skips 0-byte blobs');
} catch (err) {
  console.error('  ✗ Clipboard helper: extractImageFromClipboardItems prefers image/png, falls back cleanly & skips 0-byte blobs');
  console.error(`    ${err.message}`);
  process.exitCode = 1;
}

console.log(`\nPassed ${passed} tests.\n`);
