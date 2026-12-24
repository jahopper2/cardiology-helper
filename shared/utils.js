/**
 * Shared utility & UI helpers for Cardiology Helper modules.
 */

export function isNum(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

export function posNum(v) {
  return isNum(v) && v > 0;
}

export function nonNegNum(v) {
  return isNum(v) && v >= 0;
}

export function numVal(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function round(v, d = 2) {
  if (!isNum(v)) return null;
  const f = 10 ** d;
  return Math.round(v * f) / f;
}

export function cmp(val, threshold, op) {
  if (!isNum(val)) return null;
  if (op === '<=') return val <= threshold;
  if (op === '<') return val < threshold;
  if (op === '>=') return val >= threshold;
  if (op === '>') return val > threshold;
  return null;
}

export function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[m]));
}

export function collectInvalidFields(pairs) {
  const errs = [];
  for (const [label, val, allowZero] of pairs) {
    if (val === null || val === undefined || !isNum(val)) continue;
    if (allowZero ? val < 0 : val <= 0) {
      errs.push(`${label} must be ${allowZero ? '≥ 0' : '> 0'} (entered ${val}; ignored).`);
    }
  }
  return errs;
}

export function numInput(id, label, value, unit, placeholder, step = 'any', hint = '', disabled = false) {
  return `<div class="min-w-0">
    <label for="${id}" class="flex items-center justify-between gap-1 text-xs font-medium text-[var(--foreground)] mb-1">
      <span class="truncate">${label}</span>
      ${hint ? `<span id="hint_${id}" class="text-xs text-[var(--muted-foreground)] font-normal shrink-0">${hint}</span>` : ''}
    </label>
    <div class="field-input flex items-center w-full rounded-lg px-2.5 py-1.5 gap-1.5 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}">
      <input id="${id}" data-field="${id}" type="number" step="${step}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${disabled ? 'disabled' : ''}
        class="w-full min-w-0 flex-1 bg-transparent border-0 p-0 text-sm font-mono tabular-nums text-[var(--foreground)] placeholder:text-[var(--placeholder)] focus:outline-none disabled:cursor-not-allowed" />
      ${unit ? `<span class="text-xs text-[var(--muted-foreground)] pointer-events-none shrink-0 whitespace-nowrap">${unit}</span>` : ''}
    </div>
  </div>`;
}

export function statusPill(status, text) {
  const c = status === 'abnormal'
    ? 'pill-abn'
    : status === 'normal'
      ? 'pill-norm'
      : status === 'warn'
        ? 'pill-warn'
        : status === 'info'
          ? 'pill-info'
          : 'pill-miss';
  const icon = status === 'abnormal' ? '▲' : status === 'normal' ? '✓' : status === 'warn' ? '!' : status === 'info' ? 'i' : '—';
  return `<span class="${c} inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium shrink-0 whitespace-nowrap">${icon} ${esc(text)}</span>`;
}

export async function copyTextWithFeedback(text, btnEl) {
  if (!text) return false;
  let copied = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      copied = true;
    }
  } catch (_) {}
  if (!copied) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      copied = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (_) {}
  }
  if (btnEl) {
    const prev = btnEl.dataset.origLabel || btnEl.textContent;
    btnEl.dataset.origLabel = prev;
    btnEl.textContent = copied ? 'Copied ✓' : 'Select & Copy';
    setTimeout(() => {
      if (btnEl) btnEl.textContent = prev;
    }, 1600);
  }
  return copied;
}
