/**
 * Reusable mobile-first Photo Scanner modal for Cardiology Helper.
 * Supports Hybrid extraction:
 *   1) Vision AI (Gemini / OpenAI BYOK API key — best for angled/glary monitor photos)
 *   2) On-Device OCR (Tesseract.js lazy-loaded from jsDelivr — no API key required)
 * Includes optional crop/rotate, dark-screen enhancement, raw text re-parse,
 * and an editable Review & Confirm checklist before populating module fields.
 */

import { esc } from './utils.js';
import {
  buildVisionPrompt,
  parseVisionResponse,
  parseOcrText,
} from './photo-extract.js';

const CFG_KEY = 'cardiology_helper_photo_cfg_v1';
const TESSERACT_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
const DEFAULT_MODELS = {
  gemini: 'gemini-3.5-flash-lite',
  openai: 'gpt-4o-mini',
};

const DEPRECATED_GEMINI_MODELS = /^gemini-(?:1\.5|2\.0|2\.5)-flash(?:-lite|-8b|-exp|-preview(?:-[\w.-]+)?)?(?:-\d+)?$/i;

export function normalizeGeminiModel(model) {
  const cleaned = String(model || '').trim().replace(/^models\//i, '');
  if (!cleaned || DEPRECATED_GEMINI_MODELS.test(cleaned)) {
    return DEFAULT_MODELS.gemini;
  }
  return cleaned;
}

let tesseractPromise = null;
let activeCloseFn = null;

export function closePhotoScanner() {
  if (typeof activeCloseFn === 'function') {
    activeCloseFn();
  }
}

export function isPhotoScannerOpen() {
  return typeof activeCloseFn === 'function';
}

const PREFERRED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp'];

function mimeRank(mime) {
  const clean = String(mime || '').toLowerCase();
  const idx = PREFERRED_IMAGE_TYPES.indexOf(clean);
  return idx === -1 ? PREFERRED_IMAGE_TYPES.length : idx;
}

function extForMime(mime) {
  const clean = String(mime || '').toLowerCase();
  if (clean === 'image/jpeg') return 'jpg';
  const sub = clean.split('/')[1] || 'png';
  return sub.replace(/[^a-z0-9]/g, '') || 'png';
}

function isNonEmptyFile(file) {
  if (!file) return false;
  if (typeof file.size === 'number' && file.size === 0) return false;
  return true;
}

export function extractImageFromDataTransfer(clipboardData) {
  if (!clipboardData) return null;
  const items = clipboardData.items;
  if (items && items.length) {
    const candidates = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item && typeof item.type === 'string' && item.type.toLowerCase().startsWith('image/')) {
        candidates.push(item);
      }
    }
    candidates.sort((a, b) => mimeRank(a.type) - mimeRank(b.type));
    for (const item of candidates) {
      const f = typeof item.getAsFile === 'function' ? item.getAsFile() : null;
      if (isNonEmptyFile(f)) return f;
    }
  }
  const files = clipboardData.files;
  if (files && files.length) {
    const fileCandidates = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (isAcceptedImageFile(f) && isNonEmptyFile(f)) {
        fileCandidates.push(f);
      }
    }
    fileCandidates.sort((a, b) => mimeRank(a.type) - mimeRank(b.type));
    if (fileCandidates.length) return fileCandidates[0];
  }
  return null;
}

export async function extractImageFromClipboardItems(clipboardItems) {
  if (!clipboardItems || !clipboardItems.length) return null;
  const candidates = [];
  for (let i = 0; i < clipboardItems.length; i++) {
    const item = clipboardItems[i];
    const types = Array.isArray(item?.types) ? item.types : [];
    for (const t of types) {
      if (typeof t === 'string' && t.toLowerCase().startsWith('image/')) {
        candidates.push({ item, type: t, rank: mimeRank(t) });
      }
    }
  }
  candidates.sort((a, b) => a.rank - b.rank);
  for (const cand of candidates) {
    if (typeof cand.item.getType !== 'function') continue;
    let blob;
    try {
      blob = await cand.item.getType(cand.type);
    } catch (_) {
      continue;
    }
    if (!isNonEmptyFile(blob)) continue;
    const finalType = blob.type || cand.type;
    if (typeof File === 'function') {
      return new File([blob], `screenshot.${extForMime(finalType)}`, { type: finalType });
    }
    return blob;
  }
  return null;
}

export function computeCropRect(orig, mode, dx, dy, minSize = 0.1) {
  let { x, y, w, h } = orig;
  if (mode === 'move') {
    x = Math.max(0, Math.min(1 - w, orig.x + dx));
    y = Math.max(0, Math.min(1 - h, orig.y + dy));
  } else {
    if (mode.includes('w')) {
      const nextX = Math.max(0, Math.min(orig.x + orig.w - minSize, orig.x + dx));
      w = orig.w + (orig.x - nextX);
      x = nextX;
    }
    if (mode.includes('e')) {
      w = Math.max(minSize, Math.min(1 - orig.x, orig.w + dx));
    }
    if (mode.includes('n')) {
      const nextY = Math.max(0, Math.min(orig.y + orig.h - minSize, orig.y + dy));
      h = orig.h + (orig.y - nextY);
      y = nextY;
    }
    if (mode.includes('s')) {
      h = Math.max(minSize, Math.min(1 - orig.y, orig.h + dy));
    }
  }
  return { x, y, w, h };
}

export function applyOcrContrastStretch(rgbaData, { invertDark = false } = {}) {
  let minL = 255;
  let maxL = 0;
  for (let i = 0; i < rgbaData.length; i += 4) {
    let lum = 0.299 * rgbaData[i] + 0.587 * rgbaData[i + 1] + 0.114 * rgbaData[i + 2];
    if (invertDark) lum = 255 - lum;
    rgbaData[i] = lum;
    if (lum < minL) minL = lum;
    if (lum > maxL) maxL = lum;
  }
  const span = Math.max(1, maxL - minL);
  for (let i = 0; i < rgbaData.length; i += 4) {
    const stretched = Math.max(0, Math.min(255, Math.round(((rgbaData[i] - minL) / span) * 255)));
    rgbaData[i] = stretched;
    rgbaData[i + 1] = stretched;
    rgbaData[i + 2] = stretched;
  }
  return rgbaData;
}

function loadConfig() {
  const defaults = {
    engine: 'ocr',
    provider: 'gemini',
    model: DEFAULT_MODELS.gemini,
    apiKey: '',
    rememberKey: true,
  };
  try {
    const raw = window.localStorage.getItem(CFG_KEY);
    if (!raw) return defaults;
    const saved = JSON.parse(raw);
    const provider = saved.provider === 'openai' ? 'openai' : 'gemini';
    const apiKey = typeof saved.apiKey === 'string' ? saved.apiKey : '';
    const rawModel = typeof saved.model === 'string' && saved.model.trim() ? saved.model.trim() : DEFAULT_MODELS[provider];
    const model = provider === 'gemini' ? normalizeGeminiModel(rawModel) : rawModel;
    const cfg = {
      engine: saved.engine === 'vision' || (apiKey && saved.engine !== 'ocr') ? 'vision' : 'ocr',
      provider,
      model,
      apiKey,
      rememberKey: saved.rememberKey !== false,
    };
    if (provider === 'gemini' && saved.model !== model) {
      saveConfig(cfg);
    }
    return cfg;
  } catch (_) {
    return defaults;
  }
}

function saveConfig(cfg) {
  try {
    const toStore = {
      engine: cfg.engine,
      provider: cfg.provider,
      model: cfg.model,
      rememberKey: cfg.rememberKey,
      apiKey: cfg.rememberKey ? cfg.apiKey : '',
    };
    window.localStorage.setItem(CFG_KEY, JSON.stringify(toStore));
  } catch (_) {}
}

function ensureTesseract() {
  if (typeof window !== 'undefined' && window.Tesseract && typeof window.Tesseract.recognize === 'function') {
    return Promise.resolve(window.Tesseract);
  }
  if (tesseractPromise) return tesseractPromise;

  tesseractPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = TESSERACT_CDN;
    script.async = true;
    script.crossOrigin = 'anonymous';

    const timer = setTimeout(() => {
      cleanup();
      tesseractPromise = null;
      reject(new Error('Loading on-device OCR timed out (network or CSP blocked). Open the standalone HTML on your phone browser, or paste text into Raw Text below.'));
    }, 20000);

    function cleanup() {
      clearTimeout(timer);
      script.onload = null;
      script.onerror = null;
    }

    script.onload = () => {
      cleanup();
      if (window.Tesseract && typeof window.Tesseract.recognize === 'function') {
        resolve(window.Tesseract);
      } else {
        tesseractPromise = null;
        reject(new Error('OCR library loaded but Tesseract global was unavailable.'));
      }
    };
    script.onerror = () => {
      cleanup();
      script.remove();
      tesseractPromise = null;
      reject(new Error('Could not load Tesseract.js OCR engine (offline or blocked by preview iframe CSP). Open the standalone HTML on your phone browser, or use Raw Text / Quick Paste below.'));
    };

    document.head.appendChild(script);
  });

  return tesseractPromise;
}

function isAcceptedImageFile(file) {
  if (!file) return false;
  if (file.type && String(file.type).toLowerCase().startsWith('image/')) return true;
  if (!file.type && typeof file.name === 'string') {
    return /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(file.name);
  }
  return false;
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read the selected image file. Try a JPEG or PNG screenshot/photo.'));
    };
    img.src = url;
  });
}

function renderRotatedCanvas(img, rotationDeg) {
  const rad = ((rotationDeg % 360) + 360) % 360;
  const swap = rad === 90 || rad === 270;
  const maxDim = 1800;
  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  const scale = Math.min(1, maxDim / Math.max(w, h, 1));
  w = Math.max(1, Math.round(w * scale));
  h = Math.max(1, Math.round(h * scale));

  const canvas = document.createElement('canvas');
  canvas.width = swap ? h : w;
  canvas.height = swap ? w : h;
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rad * Math.PI) / 180);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
  return canvas;
}

function buildPreparedCanvas(sourceCanvas, crop, { maxEdge = 1600, enhanceOcr = false, invertDark = false } = {}) {
  const sx = Math.max(0, Math.round(crop.x * sourceCanvas.width));
  const sy = Math.max(0, Math.round(crop.y * sourceCanvas.height));
  const sw = Math.max(1, Math.round(crop.w * sourceCanvas.width));
  const sh = Math.max(1, Math.round(crop.h * sourceCanvas.height));

  const clampedSw = Math.min(sw, sourceCanvas.width - sx);
  const clampedSh = Math.min(sh, sourceCanvas.height - sy);

  let scale = Math.min(1, maxEdge / Math.max(clampedSw, clampedSh, 1));
  if (enhanceOcr && Math.max(clampedSw, clampedSh) < 1400) {
    scale = Math.min(2, 1600 / Math.max(clampedSw, clampedSh, 1));
  }

  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(clampedSw * scale));
  out.height = Math.max(1, Math.round(clampedSh * scale));
  const ctx = out.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sourceCanvas, sx, sy, clampedSw, clampedSh, 0, 0, out.width, out.height);

  if (enhanceOcr) {
    const imgData = ctx.getImageData(0, 0, out.width, out.height);
    applyOcrContrastStretch(imgData.data, { invertDark });
    ctx.putImageData(imgData, 0, 0);
  }
  return out;
}

export async function callVisionApi({
  provider,
  model,
  apiKey,
  prompt,
  jpegDataUrl,
  fetchImpl = fetch,
  timeoutMs = 45000,
  signal,
} = {}) {
  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey) {
    throw new Error('Enter a Gemini or OpenAI API key in Vision API Settings, or switch to On-Device OCR.');
  }
  const base64 = String(jpegDataUrl || '').split(',')[1] || '';

  const controller = new AbortController();
  let timedOut = false;
  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onExternalAbort, { once: true });
  }
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  let res;
  try {
    if (provider === 'openai') {
      res = await fetchImpl('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cleanKey}`,
        },
        body: JSON.stringify({
          model: model || DEFAULT_MODELS.openai,
          temperature: 0,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                { type: 'image_url', image_url: { url: jpegDataUrl, detail: 'high' } },
              ],
            },
          ],
        }),
      });
    } else {
      const useModel = encodeURIComponent(normalizeGeminiModel(model));
      res = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${useModel}:generateContent?key=${encodeURIComponent(cleanKey)}`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: 'image/jpeg', data: base64 } },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      });
    }
  } catch (err) {
    if (timedOut) {
      throw new Error(`Vision API request timed out after ${Math.round(timeoutMs / 1000)}s. Try cropping closer or retry.`);
    }
    if (signal?.aborted || err?.name === 'AbortError') {
      const abortErr = new Error('Request cancelled.');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    throw new Error('Network request blocked or offline. Note that Antigravity preview iframes block external API calls; open the standalone HTML on your phone browser, or paste text below.');
  } finally {
    clearTimeout(timeoutId);
    if (signal) signal.removeEventListener('abort', onExternalAbort);
  }

  if (!res.ok) {
    let errText = '';
    try {
      const j = await res.json();
      errText = j?.error?.message || '';
    } catch (_) {}
    if (res.status === 401 || res.status === 403) {
      throw new Error(`Invalid or unauthorized API key (HTTP ${res.status}). ${errText}`.trim());
    }
    if (res.status === 429) {
      throw new Error(`API rate limit / quota exceeded (HTTP 429). ${errText}`.trim());
    }
    throw new Error(`Vision API error (HTTP ${res.status}). ${errText}`.trim());
  }

  const data = await res.json();
  if (provider === 'openai') {
    const content = data?.choices?.[0]?.message?.content;
    return typeof content === 'string' ? content : JSON.stringify(content || '');
  }
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts
    .filter((p) => p && !p.thought && typeof p.text === 'string')
    .map((p) => p.text)
    .join('\n')
    .trim();
}

export function openPhotoScanner({ moduleId, title, context, onApply, initialFile }) {
  // Properly tear down any open scanner instance (removes keydown/paste listeners + aborts pending fetch)
  closePhotoScanner();

  const ctx = typeof context === 'function' ? context() : (context || {});
  const cfg = loadConfig();

  let loadedImg = null;
  let rotatedCanvas = null;
  let rotationDeg = 0;
  let crop = { x: 0, y: 0, w: 1, h: 1 };
  let invertDark = moduleId === 'diastolic' || moduleId === 'myocardial-blood-flow';
  let extractedItems = [];
  let isBusy = false;
  let isClosed = false;
  let activeAbort = null;
  let settingsOpen = cfg.engine === 'vision' && !cfg.apiKey;
  let rawPanelOpen = false;
  let notesText = '';
  let statusText = '';
  let statusKind = 'info'; // 'info' | 'warn' | 'error' | 'ok'

  const backdrop = document.createElement('div');
  backdrop.id = 'photoScannerModal';
  backdrop.className = 'fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', title || 'Scan Photo');

  backdrop.innerHTML = `
    <div id="psSheet" class="w-full max-w-full overflow-x-hidden sm:max-w-2xl max-h-[92%] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-2xl flex flex-col">
      <!-- Header -->
      <div class="sticky top-0 z-10 flex items-center justify-between gap-2 px-4 py-3 bg-[var(--card)] border-b border-[var(--border)]">
        <div class="min-w-0">
          <h2 class="text-sm font-bold text-[var(--foreground)] truncate">${esc(title || 'Scan Photo')}</h2>
          <p class="text-xs text-[var(--muted-foreground)] truncate">Optional data entry · review every value before populating</p>
        </div>
        <button id="psCloseBtn" type="button" aria-label="Close photo scanner"
          class="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer shrink-0">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>

      <!-- Body -->
      <div class="p-4 space-y-4">
        <!-- Engine Selector -->
        <div class="space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="inline-flex rounded-lg border border-[var(--border)] overflow-hidden text-xs">
              <button type="button" data-engine="vision" class="ps-engine-btn px-3 py-1.5 font-medium cursor-pointer">Vision AI</button>
              <button type="button" data-engine="ocr" class="ps-engine-btn px-3 py-1.5 font-medium cursor-pointer">On-Device OCR</button>
            </div>
            <button id="psToggleSettingsBtn" type="button" class="text-xs font-medium text-[var(--link)] hover:underline cursor-pointer">
              Vision API Settings
            </button>
          </div>
          <p id="psEngineHint" class="text-xs text-[var(--muted-foreground)] m-0"></p>
        </div>

        <!-- Collapsible Vision API Settings -->
        <div id="psSettingsDrawer" class="hidden rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 space-y-2.5 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div class="min-w-0">
              <label for="psProviderSelect" class="block font-medium text-[var(--foreground)] mb-1">Provider</label>
              <select id="psProviderSelect" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs">
                <option value="gemini">Google Gemini (Recommended)</option>
                <option value="openai">OpenAI (GPT-4o / mini)</option>
              </select>
            </div>
            <div class="min-w-0">
              <label for="psModelInput" class="block font-medium text-[var(--foreground)] mb-1">Model</label>
              <input id="psModelInput" type="text" class="field-input w-full rounded-lg px-2.5 py-1.5 text-xs font-mono" />
            </div>
          </div>
          <div>
            <label for="psApiKeyInput" class="block font-medium text-[var(--foreground)] mb-1">API Key (stored only in your browser)</label>
            <div class="flex gap-2 min-w-0">
              <input id="psApiKeyInput" type="password" autocomplete="off" placeholder="Paste Gemini or OpenAI API key…"
                class="field-input flex-1 min-w-0 rounded-lg px-2.5 py-1.5 text-xs font-mono" />
              <button id="psClearKeyBtn" type="button" class="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--secondary)] cursor-pointer shrink-0">
                Clear Key
              </button>
            </div>
          </div>
          <label class="inline-flex items-center gap-2 cursor-pointer text-[var(--muted-foreground)]">
            <input id="psRememberKeyChk" type="checkbox" class="accent-[var(--primary)]" />
            <span>Remember API key on this device (localStorage)</span>
          </label>
        </div>

        <!-- Capture Inputs (Hidden) -->
        <input id="psCameraInput" type="file" accept="image/*" capture="environment" class="hidden" />
        <input id="psFileInput" type="file" accept="image/*" class="hidden" />

        <!-- Dropzone / Capture Buttons -->
        <div id="psDropZone" class="rounded-xl border border-dashed border-[var(--border)] bg-[var(--background)] p-4 text-center space-y-3">
          <div id="psEmptyPrompt" class="space-y-3">
            <div class="text-xs text-[var(--muted-foreground)]">
              Take a photo, upload an image, or paste a screenshot of the echo screen, stress test printout, or PET MBF table (drag &amp; drop or <span class="font-mono">Ctrl/⌘+V</span> also work).
            </div>
            <div class="flex flex-wrap items-center justify-center gap-2">
              <button id="psTakePhotoBtn" type="button"
                class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 cursor-pointer">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                Take Photo
              </button>
              <button id="psChooseFileBtn" type="button"
                class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--secondary)] cursor-pointer">
                Choose Photo
              </button>
              <button id="psPasteScreenshotBtn" type="button"
                class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--secondary)] cursor-pointer">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>
                Paste Screenshot
              </button>
            </div>
          </div>

          <div id="psPasteCatcherWrap" class="hidden relative">
            <div id="psPasteCatcher" tabindex="0" contenteditable="true" inputmode="none" role="textbox" aria-label="Paste screenshot area"
              class="min-h-[44px] w-full rounded-lg border border-dashed border-[var(--primary)] bg-[var(--card)] px-3 py-2.5 text-xs text-transparent caret-transparent focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 cursor-text select-none"></div>
            <div class="pointer-events-none absolute inset-0 flex items-center justify-center px-3 text-center text-xs text-[var(--muted-foreground)]">
              <span>Click or tap here, then press <span class="font-mono font-semibold text-[var(--foreground)]">Ctrl/⌘+V</span> (or right-click / long-press → Paste)</span>
            </div>
          </div>

          <!-- Preview + Optional Unclipped Crop Overlay -->
          <div id="psPreviewArea" class="hidden space-y-3">
            <div id="psStageWrap" class="flex justify-center p-3">
              <div id="psStage" class="relative inline-block max-w-full select-none">
                <canvas id="psPreviewCanvas" class="block max-w-full max-h-[300px] h-auto w-auto rounded-lg border border-[var(--border)] bg-black/90"></canvas>
                <div id="psCropShade" class="pointer-events-none absolute inset-0 overflow-hidden rounded-lg">
                  <div id="psCropShadeHole" class="ps-crop-shade"></div>
                </div>
                <div id="psCropBox" class="ps-crop-box">
                  <div data-handle="nw" class="ps-crop-handle ps-crop-nw"></div>
                  <div data-handle="ne" class="ps-crop-handle ps-crop-ne"></div>
                  <div data-handle="sw" class="ps-crop-handle ps-crop-sw"></div>
                  <div data-handle="se" class="ps-crop-handle ps-crop-se"></div>
                </div>
              </div>
            </div>
            <div class="flex flex-wrap items-center justify-center gap-2 text-xs">
              <button id="psRetakePhotoBtn" type="button" class="px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">Retake</button>
              <button id="psReplacePhotoBtn" type="button" class="px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">Choose Other</button>
              <button id="psPasteReplaceBtn" type="button" class="px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">Paste New</button>
              <button id="psRotateBtn" type="button" class="px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">Rotate 90°</button>
              <button id="psResetCropBtn" type="button" class="px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">Reset Crop</button>
              <label id="psInvertLabel" class="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[var(--card)] border border-[var(--border)] cursor-pointer">
                <input id="psInvertDarkChk" type="checkbox" class="accent-[var(--primary)]" />
                <span>Invert Dark Monitor</span>
              </label>
            </div>
            <div>
              <button id="psExtractBtn" type="button"
                class="w-full sm:w-auto px-5 py-2 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 cursor-pointer disabled:opacity-50">
                Extract Values
              </button>
            </div>
          </div>
        </div>

        <!-- Status / Progress Bar -->
        <div id="psStatusBar" class="hidden rounded-lg px-3 py-2 text-xs border break-words"></div>

        <!-- Review & Confirm Checklist -->
        <div id="psReviewSection" class="hidden space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Review &amp; Confirm Extracted Values</h3>
            <div class="flex items-center gap-2 text-xs">
              <button id="psSelectAllBtn" type="button" class="text-[var(--link)] hover:underline cursor-pointer">Select All</button>
              <span class="text-[var(--muted-foreground)]">·</span>
              <button id="psDeselectAllBtn" type="button" class="text-[var(--link)] hover:underline cursor-pointer">Clear</button>
            </div>
          </div>
          <div id="psNotesBanner" class="hidden rounded-lg px-3 py-2 text-xs pill-info"></div>
          <div id="psItemsList" class="space-y-1.5 max-h-64 overflow-y-auto pr-1"></div>
        </div>

        <!-- Collapsible Raw Text / Re-Parse -->
        <div class="rounded-xl border border-[var(--border)] bg-[var(--background)]">
          <button id="psToggleRawBtn" type="button"
            class="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-[var(--foreground)] cursor-pointer">
            <span>Raw Extracted Text / Re-Parse</span>
            <span id="psRawChevron">▾</span>
          </button>
          <div id="psRawPanel" class="hidden px-3 pb-3 space-y-2">
            <p class="text-xs text-[var(--muted-foreground)] m-0">Fix any misread digits or paste OCR/JSON text directly, then click Re-Parse.</p>
            <textarea id="psRawText" rows="4" placeholder="Paste or edit extracted echo, stress test, or PET MBF text or JSON…"
              class="field-input w-full rounded-lg p-2 text-xs font-mono"></textarea>
            <div class="flex justify-end">
              <button id="psReParseBtn" type="button"
                class="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] text-[var(--foreground)] cursor-pointer">
                Re-Parse Text
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="sticky bottom-0 flex items-center justify-end gap-2 px-4 pt-3 bg-[var(--card)] border-t border-[var(--border)]" style="padding-bottom: max(0.75rem, env(safe-area-inset-bottom));">
        <button id="psCancelBtn" type="button"
          class="px-3.5 py-2 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--secondary)] cursor-pointer">
          Cancel
        </button>
        <button id="psApplyBtn" type="button" disabled
          class="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
          Populate 0 Values
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);
  const el = (id) => backdrop.querySelector(`#${id}`);

  // Populate initial controls
  el('psProviderSelect').value = cfg.provider;
  el('psModelInput').value = cfg.model;
  el('psApiKeyInput').value = cfg.apiKey;
  el('psRememberKeyChk').checked = cfg.rememberKey;
  el('psInvertDarkChk').checked = invertDark;

  function setStatus(msg, kind = 'info') {
    if (isClosed) return;
    statusText = msg;
    statusKind = kind;
    const bar = el('psStatusBar');
    if (!bar) return;
    if (!msg) {
      bar.className = 'hidden rounded-lg px-3 py-2 text-xs border break-words';
      bar.textContent = '';
      return;
    }
    const cls = kind === 'error'
      ? 'pill-abn'
      : kind === 'warn'
        ? 'pill-warn'
        : kind === 'ok'
          ? 'pill-norm'
          : 'pill-info';
    bar.className = `${cls} rounded-lg px-3 py-2 text-xs break-words`;
    bar.textContent = msg;
  }

  function syncEngineUI() {
    if (isClosed) return;
    backdrop.querySelectorAll('.ps-engine-btn').forEach((btn) => {
      const active = btn.dataset.engine === cfg.engine;
      btn.className = `ps-engine-btn px-3 py-1.5 font-medium cursor-pointer ${active
        ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold'
        : 'bg-[var(--background)] text-[var(--muted-foreground)]'}`;
    });
    const hint = el('psEngineHint');
    if (cfg.engine === 'vision') {
      hint.textContent = cfg.apiKey
        ? `Using ${cfg.provider === 'openai' ? 'OpenAI' : 'Google Gemini'} Vision (${cfg.model}) — best accuracy for angled or glary monitor photos.`
        : 'Vision AI gives the highest accuracy on angled monitor photos. Enter a Gemini or OpenAI key in Vision API Settings (or switch to On-Device OCR).';
    } else {
      hint.textContent = '100% local Tesseract.js OCR — no API key needed; works best on straight-on screenshots or crisp printouts.';
    }
    el('psSettingsDrawer').classList.toggle('hidden', !settingsOpen);
    el('psInvertLabel').classList.toggle('hidden', cfg.engine !== 'ocr');
    el('psExtractBtn').textContent = isBusy
      ? 'Extracting…'
      : (cfg.engine === 'vision' ? 'Extract with Vision AI' : 'Extract with On-Device OCR');
    el('psExtractBtn').disabled = isBusy;
    ['psRetakePhotoBtn', 'psReplacePhotoBtn', 'psPasteReplaceBtn', 'psRotateBtn', 'psResetCropBtn', 'psReParseBtn'].forEach((btnId) => {
      const btn = el(btnId);
      if (btn) btn.disabled = isBusy;
    });
  }

  function syncRawPanel() {
    if (isClosed) return;
    el('psRawPanel').classList.toggle('hidden', !rawPanelOpen);
    el('psRawChevron').textContent = rawPanelOpen ? '▴' : '▾';
  }

  function syncCropOverlay() {
    if (isClosed) return;
    const styleCoords = (node) => {
      if (!node) return;
      node.style.left = `${crop.x * 100}%`;
      node.style.top = `${crop.y * 100}%`;
      node.style.width = `${crop.w * 100}%`;
      node.style.height = `${crop.h * 100}%`;
    };
    styleCoords(el('psCropBox'));
    styleCoords(el('psCropShadeHole'));
  }

  function updateApplyButton() {
    if (isClosed) return;
    const count = extractedItems.filter((it) => it.selected && it.value !== '').length;
    const btn = el('psApplyBtn');
    btn.textContent = `Populate ${count} ${count === 1 ? 'Value' : 'Values'}`;
    btn.disabled = count === 0;
  }

  function renderItems() {
    if (isClosed) return;
    const section = el('psReviewSection');
    const list = el('psItemsList');
    const notesBanner = el('psNotesBanner');
    if (notesText) {
      notesBanner.textContent = notesText;
      notesBanner.classList.remove('hidden');
    } else {
      notesBanner.classList.add('hidden');
    }
    if (extractedItems.length === 0) {
      section.classList.add('hidden');
      list.innerHTML = '';
      updateApplyButton();
      return;
    }
    section.classList.remove('hidden');
    list.innerHTML = extractedItems.map((it, idx) => {
      let editorHtml = '';
      if (it.kind === 'boolean') {
        editorHtml = `<select data-idx="${idx}" class="ps-item-val field-input rounded-md px-2 py-1 text-xs">
          <option value="true" ${it.value === true || it.value === 'true' ? 'selected' : ''}>Yes</option>
          <option value="false" ${it.value === false || it.value === 'false' ? 'selected' : ''}>No</option>
        </select>`;
      } else if (it.kind === 'enum' && Array.isArray(it.options)) {
        editorHtml = `<select data-idx="${idx}" class="ps-item-val field-input rounded-md px-2 py-1 text-xs">
          ${it.options.map(([val, lbl]) => `<option value="${esc(val)}" ${String(it.value) === String(val) ? 'selected' : ''}>${esc(lbl)}</option>`).join('')}
        </select>`;
      } else {
        const inputMode = it.kind === 'duration' ? 'text' : 'decimal';
        editorHtml = `<input data-idx="${idx}" type="text" inputmode="${inputMode}" value="${esc(it.value)}"
          class="ps-item-val field-input w-24 sm:w-28 rounded-md px-2 py-1 text-xs font-mono tabular-nums text-right" />`;
      }
      const hintBadge = it.hint ? `<span class="pill-miss px-1.5 py-0.5 rounded text-xs font-normal shrink-0">(${esc(it.hint)})</span>` : '';
      return `<div class="flex items-center justify-between gap-2 p-2 rounded-lg border border-[var(--border)] bg-[var(--background)]">
        <label class="flex items-center gap-2 min-w-0 flex-1 cursor-pointer text-xs">
          <input type="checkbox" data-idx="${idx}" class="ps-item-chk accent-[var(--primary)] shrink-0" ${it.selected ? 'checked' : ''} />
          <span class="font-medium text-[var(--foreground)] truncate">${esc(it.label)}</span>
          ${hintBadge}
        </label>
        <div class="flex items-center gap-1.5 shrink-0">
          ${editorHtml}
          <span data-unit-for="${esc(it.key)}" class="text-xs text-[var(--muted-foreground)] w-14 sm:w-16 truncate">${esc(it.unit || '')}</span>
        </div>
      </div>`;
    }).join('');

    list.querySelectorAll('.ps-item-chk').forEach((chk) => {
      chk.addEventListener('change', (ev) => {
        const i = Number(ev.target.dataset.idx);
        if (extractedItems[i]) extractedItems[i].selected = ev.target.checked;
        updateApplyButton();
      });
    });
    list.querySelectorAll('.ps-item-val').forEach((inp) => {
      const evtName = inp.tagName === 'SELECT' ? 'change' : 'input';
      inp.addEventListener(evtName, (ev) => {
        const i = Number(ev.target.dataset.idx);
        const item = extractedItems[i];
        if (!item) return;
        inp.style.borderColor = '';
        item.value = item.kind === 'boolean' ? ev.target.value === 'true' : ev.target.value;
        // Dynamically mirror speedUnit / weightUnit edits onto dependent unit labels
        if (item.key === 'speedUnit') {
          const sp = extractedItems.find((x) => x.key === 'speed');
          if (sp) sp.unit = item.value;
          const badge = list.querySelector('[data-unit-for="speed"]');
          if (badge) badge.textContent = item.value;
        } else if (item.key === 'weightUnit') {
          const wt = extractedItems.find((x) => x.key === 'weight');
          if (wt) wt.unit = item.value;
          const badge = list.querySelector('[data-unit-for="weight"]');
          if (badge) badge.textContent = item.value;
        }
        updateApplyButton();
      });
    });
    updateApplyButton();
  }

  function redrawPreview() {
    if (isClosed || !loadedImg) return;
    rotatedCanvas = renderRotatedCanvas(loadedImg, rotationDeg);
    const preview = el('psPreviewCanvas');
    preview.width = rotatedCanvas.width;
    preview.height = rotatedCanvas.height;
    const pctx = preview.getContext('2d');
    pctx.drawImage(rotatedCanvas, 0, 0);
    syncCropOverlay();
  }

  let fileLoadId = 0;
  let pasteAttemptId = 0;

  function hidePasteCatcher() {
    const wrap = el('psPasteCatcherWrap');
    if (wrap) wrap.classList.add('hidden');
    const catcher = el('psPasteCatcher');
    if (catcher) catcher.textContent = '';
  }

  function showPasteCatcher(msg, kind = 'info', { focus = true } = {}) {
    if (isClosed) return;
    const wrap = el('psPasteCatcherWrap');
    if (wrap) wrap.classList.remove('hidden');
    const catcher = el('psPasteCatcher');
    if (catcher) {
      catcher.textContent = '';
      if (focus) catcher.focus();
    }
    setStatus(msg, kind);
  }

  async function handleFile(file, { source = 'file' } = {}) {
    if (isClosed || isBusy) return;
    if (!isAcceptedImageFile(file)) {
      setStatus('Please select an image file (JPEG, PNG, WebP, or HEIC).', 'warn');
      return;
    }
    const loadId = ++fileLoadId;
    pasteAttemptId++;
    try {
      setStatus('Loading image…', 'info');
      const img = await loadImageFromFile(file);
      if (isClosed || isBusy || loadId !== fileLoadId) return;
      loadedImg = img;
      rotationDeg = 0;
      crop = { x: 0, y: 0, w: 1, h: 1 };
      extractedItems = [];
      notesText = '';
      const rawEl = el('psRawText');
      if (rawEl) rawEl.value = '';
      renderItems();
      redrawPreview();
      el('psEmptyPrompt').classList.add('hidden');
      hidePasteCatcher();
      el('psPreviewArea').classList.remove('hidden');
      setStatus(
        source === 'paste'
          ? 'Screenshot pasted. Optionally drag the corners to crop around measurements, then tap Extract.'
          : 'Ready. Optionally drag the corners to crop around measurements, then tap Extract.',
        'ok'
      );
    } catch (err) {
      if (isClosed || loadId !== fileLoadId) return;
      setStatus(err.message, 'error');
    }
  }

  async function pasteFromClipboard() {
    if (isClosed || isBusy) return;
    const attempt = ++pasteAttemptId;
    if (navigator.clipboard && typeof navigator.clipboard.read === 'function') {
      let readPromise;
      try {
        readPromise = navigator.clipboard.read();
      } catch (_) {
        showPasteCatcher(
          'Browser clipboard access was blocked or unavailable. Click or tap the box below and press Ctrl/⌘+V (or right-click / long-press → Paste).',
          'info'
        );
        return;
      }
      showPasteCatcher(
        'Checking clipboard… Tap "Paste" if prompted, or click/tap the box below and press Ctrl/⌘+V.',
        'info',
        { focus: false }
      );
      try {
        const items = await readPromise;
        if (isClosed || isBusy || attempt !== pasteAttemptId) return;
        const file = await extractImageFromClipboardItems(items);
        if (isClosed || isBusy || attempt !== pasteAttemptId) return;
        if (file) {
          await handleFile(file, { source: 'paste' });
          return;
        }
        showPasteCatcher(
          'No image found on your clipboard. Copy a screenshot first, then click Paste Screenshot again or paste into the box below.',
          'warn'
        );
        return;
      } catch (_) {
        if (isClosed || isBusy || attempt !== pasteAttemptId) return;
        showPasteCatcher(
          'Browser clipboard access was blocked or unavailable. Click or tap the box below and press Ctrl/⌘+V (or right-click / long-press → Paste).',
          'info'
        );
        return;
      }
    }
    showPasteCatcher(
      'Click or tap the box below and press Ctrl/⌘+V (or right-click / long-press → Paste) to paste your screenshot.',
      'info'
    );
  }

  function runRawParse(rawText, { silentWhenEmpty = false } = {}) {
    if (isClosed) return;
    const trimmed = String(rawText || '').trim();
    if (!trimmed) {
      if (!silentWhenEmpty) setStatus('No text to parse yet. Extract from a photo or paste text into Raw Text.', 'warn');
      return;
    }
    const looksJson = trimmed.startsWith('{') || /^```json/i.test(trimmed);
    const result = looksJson
      ? parseVisionResponse(moduleId, trimmed, ctx)
      : parseOcrText(moduleId, trimmed, ctx);

    notesText = result.notes || '';
    extractedItems = result.items || [];
    renderItems();

    if (result.error) {
      setStatus(result.error, 'error');
      rawPanelOpen = true;
      syncRawPanel();
    } else if (extractedItems.length === 0) {
      setStatus('No recognized measurements found. Expand Raw Text below to fix misread digits and tap Re-Parse.', 'warn');
      rawPanelOpen = true;
      syncRawPanel();
    } else {
      setStatus(`Found ${extractedItems.length} ${extractedItems.length === 1 ? 'value' : 'values'}. Review, uncheck anything inaccurate, then tap Populate.`, 'ok');
    }
  }

  async function runExtraction() {
    if (isClosed || !rotatedCanvas || isBusy) return;
    isBusy = true;
    activeAbort = new AbortController();
    syncEngineUI();
    try {
      if (cfg.engine === 'vision') {
        if (!cfg.apiKey.trim()) {
          settingsOpen = true;
          setStatus('Enter a Gemini or OpenAI API key above, or switch to On-Device OCR.', 'warn');
          return;
        }
        setStatus(`Sending cropped photo to ${cfg.provider === 'openai' ? 'OpenAI' : 'Gemini'} Vision…`, 'info');
        const prepared = buildPreparedCanvas(rotatedCanvas, crop, { maxEdge: 1600, enhanceOcr: false });
        const jpegDataUrl = prepared.toDataURL('image/jpeg', 0.88);
        const prompt = buildVisionPrompt(moduleId, ctx);
        const raw = await callVisionApi({
          provider: cfg.provider,
          model: cfg.model,
          apiKey: cfg.apiKey,
          prompt,
          jpegDataUrl,
          signal: activeAbort.signal,
        });
        if (isClosed) return;
        el('psRawText').value = raw;
        const parsed = parseVisionResponse(moduleId, raw, ctx);
        notesText = parsed.notes || '';
        extractedItems = parsed.items || [];
        renderItems();
        if (parsed.error) {
          rawPanelOpen = true;
          syncRawPanel();
          setStatus(parsed.error, 'error');
        } else if (extractedItems.length === 0) {
          rawPanelOpen = true;
          syncRawPanel();
          setStatus('Vision AI returned no recognized values. Check Raw Text or try cropping closer to the measurement table.', 'warn');
        } else {
          setStatus(`Extracted ${extractedItems.length} ${extractedItems.length === 1 ? 'value' : 'values'} with Vision AI. Review before populating.`, 'ok');
        }
      } else {
        setStatus('Loading On-Device OCR engine (Tesseract.js)…', 'info');
        const Tesseract = await ensureTesseract();
        if (isClosed) return;
        const prepared = buildPreparedCanvas(rotatedCanvas, crop, {
          maxEdge: 1600,
          enhanceOcr: true,
          invertDark,
        });
        const pngDataUrl = prepared.toDataURL('image/png');
        const out = await Tesseract.recognize(pngDataUrl, 'eng', {
          logger: (m) => {
            if (!isClosed && m && typeof m.progress === 'number') {
              const pct = Math.round(m.progress * 100);
              setStatus(`Running On-Device OCR… ${pct}%${m.status ? ` (${m.status})` : ''}`, 'info');
            }
          },
        });
        if (isClosed) return;
        const text = out?.data?.text || '';
        el('psRawText').value = text;
        runRawParse(text);
      }
    } catch (err) {
      if (isClosed || err?.name === 'AbortError') return;
      setStatus(err.message || 'Extraction failed.', 'error');
      rawPanelOpen = true;
      syncRawPanel();
    } finally {
      activeAbort = null;
      isBusy = false;
      syncEngineUI();
    }
  }

  // Interactive crop drag / corner resize via pointer events
  let dragState = null;
  function startCropDrag(ev, mode) {
    const stage = el('psStage');
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    ev.preventDefault();
    ev.stopPropagation();
    dragState = {
      mode,
      startX: ev.clientX,
      startY: ev.clientY,
      rectW: rect.width,
      rectH: rect.height,
      orig: { ...crop },
    };
    window.addEventListener('pointermove', onCropMove);
    window.addEventListener('pointerup', endCropDrag);
    window.addEventListener('pointercancel', endCropDrag);
  }
  function onCropMove(ev) {
    if (!dragState) return;
    const dx = (ev.clientX - dragState.startX) / dragState.rectW;
    const dy = (ev.clientY - dragState.startY) / dragState.rectH;
    crop = computeCropRect(dragState.orig, dragState.mode, dx, dy, 0.1);
    syncCropOverlay();
  }
  function endCropDrag() {
    dragState = null;
    window.removeEventListener('pointermove', onCropMove);
    window.removeEventListener('pointerup', endCropDrag);
    window.removeEventListener('pointercancel', endCropDrag);
  }

  function closeModal() {
    if (isClosed) return;
    isClosed = true;
    if (activeAbort) {
      activeAbort.abort();
      activeAbort = null;
    }
    endCropDrag();
    document.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('paste', onPaste);
    if (activeCloseFn === closeModal) activeCloseFn = null;
    backdrop.remove();
  }
  activeCloseFn = closeModal;

  function onKeyDown(ev) {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      closeModal();
    }
  }

  function onPaste(ev) {
    const f = extractImageFromDataTransfer(ev.clipboardData);
    if (!f) return;
    ev.preventDefault();
    if (isBusy) return;
    hidePasteCatcher();
    handleFile(f, { source: 'paste' });
  }

  // Bind UI events
  el('psCloseBtn').addEventListener('click', closeModal);
  el('psCancelBtn').addEventListener('click', closeModal);
  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) closeModal();
  });

  backdrop.querySelectorAll('.ps-engine-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      cfg.engine = btn.dataset.engine;
      if (cfg.engine === 'vision' && !cfg.apiKey) settingsOpen = true;
      saveConfig(cfg);
      syncEngineUI();
    });
  });

  el('psToggleSettingsBtn').addEventListener('click', () => {
    settingsOpen = !settingsOpen;
    syncEngineUI();
  });

  el('psProviderSelect').addEventListener('change', (ev) => {
    const prev = cfg.provider;
    cfg.provider = ev.target.value === 'openai' ? 'openai' : 'gemini';
    if (!cfg.model || cfg.model === DEFAULT_MODELS[prev]) {
      cfg.model = DEFAULT_MODELS[cfg.provider];
      el('psModelInput').value = cfg.model;
    }
    saveConfig(cfg);
    syncEngineUI();
  });

  el('psModelInput').addEventListener('input', (ev) => {
    cfg.model = ev.target.value.trim() || DEFAULT_MODELS[cfg.provider];
    saveConfig(cfg);
    syncEngineUI();
  });

  el('psApiKeyInput').addEventListener('input', (ev) => {
    cfg.apiKey = ev.target.value.trim();
    saveConfig(cfg);
    syncEngineUI();
  });

  el('psRememberKeyChk').addEventListener('change', (ev) => {
    cfg.rememberKey = ev.target.checked;
    saveConfig(cfg);
  });

  el('psClearKeyBtn').addEventListener('click', () => {
    cfg.apiKey = '';
    el('psApiKeyInput').value = '';
    saveConfig(cfg);
    syncEngineUI();
    setStatus('API key cleared from this device.', 'info');
  });

  el('psTakePhotoBtn').addEventListener('click', () => el('psCameraInput').click());
  el('psRetakePhotoBtn').addEventListener('click', () => el('psCameraInput').click());
  el('psChooseFileBtn').addEventListener('click', () => el('psFileInput').click());
  el('psReplacePhotoBtn').addEventListener('click', () => el('psFileInput').click());
  el('psPasteScreenshotBtn').addEventListener('click', pasteFromClipboard);
  el('psPasteReplaceBtn').addEventListener('click', pasteFromClipboard);
  el('psPasteCatcher').addEventListener('input', () => {
    const catcher = el('psPasteCatcher');
    if (catcher) catcher.textContent = '';
    setStatus('Only screenshots/images can be pasted here. To paste text, use Raw Extracted Text below or Quick Paste.', 'warn');
  });

  el('psCameraInput').addEventListener('change', (ev) => {
    const f = ev.target.files?.[0];
    if (f) handleFile(f);
    ev.target.value = '';
  });
  el('psFileInput').addEventListener('change', (ev) => {
    const f = ev.target.files?.[0];
    if (f) handleFile(f);
    ev.target.value = '';
  });

  const dz = el('psDropZone');
  dz.addEventListener('dragover', (ev) => {
    ev.preventDefault();
    dz.classList.add('border-[var(--primary)]');
  });
  dz.addEventListener('dragleave', () => dz.classList.remove('border-[var(--primary)]'));
  dz.addEventListener('drop', (ev) => {
    ev.preventDefault();
    dz.classList.remove('border-[var(--primary)]');
    if (isBusy) return;
    const f = ev.dataTransfer?.files?.[0];
    if (f) handleFile(f);
  });

  el('psRotateBtn').addEventListener('click', () => {
    rotationDeg = (rotationDeg + 90) % 360;
    crop = { x: 0, y: 0, w: 1, h: 1 };
    redrawPreview();
  });
  el('psResetCropBtn').addEventListener('click', () => {
    crop = { x: 0, y: 0, w: 1, h: 1 };
    syncCropOverlay();
  });
  el('psInvertDarkChk').addEventListener('change', (ev) => {
    invertDark = ev.target.checked;
  });

  el('psCropBox').addEventListener('pointerdown', (ev) => {
    const h = ev.target.dataset?.handle;
    startCropDrag(ev, h || 'move');
  });

  el('psExtractBtn').addEventListener('click', runExtraction);

  el('psSelectAllBtn').addEventListener('click', () => {
    extractedItems.forEach((it) => { it.selected = true; });
    renderItems();
  });
  el('psDeselectAllBtn').addEventListener('click', () => {
    extractedItems.forEach((it) => { it.selected = false; });
    renderItems();
  });

  el('psToggleRawBtn').addEventListener('click', () => {
    rawPanelOpen = !rawPanelOpen;
    syncRawPanel();
  });
  el('psReParseBtn').addEventListener('click', () => {
    runRawParse(el('psRawText').value);
  });

  el('psApplyBtn').addEventListener('click', () => {
    const out = {};
    let count = 0;
    for (let i = 0; i < extractedItems.length; i++) {
      const it = extractedItems[i];
      if (!it.selected || it.value === '' || it.value === null || it.value === undefined) continue;
      if (it.kind === 'boolean') {
        out[it.key] = Boolean(it.value);
      } else if (it.kind === 'enum' || it.kind === 'duration') {
        out[it.key] = String(it.value).trim();
      } else {
        const cleaned = String(it.value).trim();
        const n = Number(cleaned);
        if (!cleaned || !Number.isFinite(n)) {
          const inp = backdrop.querySelector(`.ps-item-val[data-idx="${i}"]`);
          if (inp) {
            inp.style.borderColor = 'var(--error)';
            inp.focus();
          }
          setStatus(`Invalid number for "${it.label}": "${cleaned}". Fix or uncheck it before populating.`, 'error');
          return;
        }
        out[it.key] = n;
      }
      count++;
    }
    if (count > 0 && typeof onApply === 'function') {
      onApply(out, count);
    }
    closeModal();
  });

  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('paste', onPaste);

  syncEngineUI();
  syncRawPanel();
  syncCropOverlay();
  if (statusText) setStatus(statusText, statusKind);
  if (initialFile) {
    handleFile(initialFile, { source: 'paste' });
  }
}
