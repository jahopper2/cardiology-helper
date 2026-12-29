import { MODULES, PLANNED_MODULES, getModuleById } from './modules/registry.js';
import { esc } from './shared/utils.js';
import { isPhotoScannerOpen, extractImageFromDataTransfer } from './shared/photo-scanner.js';

let activeModuleId = 'home';
let activeInstance = null;
let sidebarCollapsed = false;
let mobileMenuOpen = false;
let homeFilter = '';

function renderSidebarNav() {
  const list = document.getElementById('sidebarModuleList');
  if (!list) return;
  list.innerHTML = MODULES.map((m) => {
    const active = activeModuleId === m.id;
    return `<button type="button" data-nav="${esc(m.id)}" title="${esc(m.title)}"
      class="nav-item ${active ? 'nav-item-active' : ''} w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-left cursor-pointer">
      <span class="shrink-0 w-4 h-4 flex items-center justify-center">${m.iconSvg}</span>
      <div class="sidebar-label min-w-0 flex-1">
        <div class="truncate font-semibold">${esc(m.shortTitle || m.title)}</div>
        <div class="truncate text-xs text-[var(--muted-foreground)] font-normal">${esc(m.badge || m.category)}</div>
      </div>
    </button>`;
  }).join('');

  document.querySelectorAll('[data-nav]').forEach((btn) => {
    const id = btn.dataset.nav;
    if (id === 'home') {
      btn.classList.toggle('nav-item-active', activeModuleId === 'home');
    }
    btn.onclick = () => {
      navigateTo(id);
      setMobileMenu(false);
    };
  });
}

function setSidebarCollapsed(collapsed) {
  sidebarCollapsed = collapsed;
  const aside = document.getElementById('appSidebar');
  const icon = document.getElementById('collapseIcon');
  const btn = document.getElementById('collapseSidebarBtn');
  if (!aside) return;
  aside.classList.toggle('sidebar-collapsed', collapsed);
  if (icon) icon.style.transform = collapsed ? 'rotate(180deg)' : '';
  if (btn) {
    btn.setAttribute('aria-expanded', String(!collapsed));
    btn.title = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
    btn.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
  }
}

function setMobileMenu(open) {
  mobileMenuOpen = open;
  const aside = document.getElementById('appSidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  const btn = document.getElementById('mobileMenuBtn');
  if (aside) {
    aside.classList.toggle('-translate-x-full', !open);
    aside.classList.toggle('translate-x-0', open);
  }
  if (backdrop) backdrop.classList.toggle('hidden', !open);
  if (btn) btn.setAttribute('aria-expanded', String(open));
}

function renderHomeGridHtml() {
  const q = homeFilter.trim().toLowerCase();
  const visibleModules = MODULES.filter((m) =>
    !q || `${m.title} ${m.subtitle} ${m.category} ${(m.tags || []).join(' ')}`.toLowerCase().includes(q)
  );
  const visiblePlanned = PLANNED_MODULES.filter((p) =>
    !q || `${p.title} ${p.description} ${p.category}`.toLowerCase().includes(q)
  );

  return `
    <!-- Active Modules Grid -->
    <section class="space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Available Clinical Modules</h2>
        <span class="text-xs text-[var(--muted-foreground)]">Click any card to launch</span>
      </div>
      ${visibleModules.length === 0
        ? `<div class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 text-center text-xs text-[var(--muted-foreground)]">No modules match "${esc(homeFilter)}".</div>`
        : `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          ${visibleModules.map((m) => `
            <article tabindex="0" role="button" class="module-card rounded-xl p-5 flex flex-col justify-between gap-4 cursor-pointer" data-launch="${esc(m.id)}">
              <div class="space-y-3">
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <span class="w-10 h-10 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center shrink-0">
                      ${m.iconSvg}
                    </span>
                    <div class="min-w-0">
                      <div class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] truncate">${esc(m.category)}</div>
                      <h3 class="text-base font-bold tracking-tight text-[var(--foreground)] leading-snug">${esc(m.title)}</h3>
                    </div>
                  </div>
                  <span class="pill-info px-2 py-0.5 rounded text-xs font-semibold shrink-0 whitespace-nowrap">${esc(m.badge)}</span>
                </div>
                <p class="text-xs text-[var(--muted-foreground)] leading-relaxed">${esc(m.subtitle)}</p>
                ${m.highlights?.length ? `
                  <div class="flex flex-wrap gap-1.5">
                    ${m.highlights.map((h) => `<span class="px-2 py-0.5 rounded-md bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--foreground)]">${esc(h)}</span>`).join('')}
                  </div>` : ''}
              </div>
              <div class="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2 text-xs">
                <span class="text-[var(--muted-foreground)]">${esc(m.guidelineRef || '')}</span>
                <span class="font-semibold text-[var(--link)] shrink-0">Open Module →</span>
              </div>
            </article>`).join('')}
        </div>`}
    </section>

    <!-- Planned / Plug-in Architecture Preview -->
    ${visiblePlanned.length > 0 ? `
    <section class="space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Ready to Plug In Next</h2>
        <span class="text-xs text-[var(--muted-foreground)]">Ask anytime to add a new module</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        ${visiblePlanned.map((p) => `
          <div class="rounded-xl border border-dashed border-[var(--border)] bg-[var(--card)]/70 p-4 space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-[var(--foreground)]">${esc(p.title)}</span>
              <span class="pill-miss px-2 py-0.5 rounded text-xs">Planned</span>
            </div>
            <div class="text-xs text-[var(--muted-foreground)]">${esc(p.category)}</div>
            <p class="text-xs text-[var(--muted-foreground)] leading-relaxed">${esc(p.description)}</p>
          </div>`).join('')}
      </div>
    </section>` : ''}`;
}

function renderHomeDashboard(host) {
  host.innerHTML = `<div class="space-y-6">
    <!-- Hero Header -->
    <section class="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="text-xl sm:text-2xl font-bold tracking-tight">Cardiology Helper</h1>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--secondary)] text-[var(--secondary-foreground)]">${MODULES.length} Active Modules</span>
          </div>
          <p class="text-xs sm:text-sm text-[var(--muted-foreground)] max-w-2xl">
            Modular clinical decision-support suite for echocardiography, exercise stress testing, and quantitative PET myocardial blood flow. Select a module below or from the sidebar.
          </p>
        </div>
        <div class="w-full sm:w-64 shrink-0">
          <label for="moduleSearchInput" class="sr-only">Filter clinical modules</label>
          <input id="moduleSearchInput" type="search" value="${esc(homeFilter)}" placeholder="Filter modules or calculators…"
            class="field-input w-full rounded-lg px-3 py-1.5 text-xs" />
        </div>
      </div>
    </section>

    <div id="homeModulesSlot" class="space-y-6"></div>
  </div>`;

  const updateGrid = () => {
    const slot = document.getElementById('homeModulesSlot');
    if (!slot) return;
    slot.innerHTML = renderHomeGridHtml();
    slot.querySelectorAll('[data-launch]').forEach((card) => {
      card.addEventListener('click', () => navigateTo(card.dataset.launch));
      card.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          navigateTo(card.dataset.launch);
        }
      });
    });
  };

  updateGrid();

  const searchEl = document.getElementById('moduleSearchInput');
  if (searchEl) {
    searchEl.addEventListener('input', (ev) => {
      homeFilter = ev.target.value;
      updateGrid();
    });
  }
}

function getSafeHash() {
  try {
    return (window.location && window.location.hash ? window.location.hash : '').replace(/^#/, '');
  } catch (_) {
    return '';
  }
}

export function navigateTo(targetId, { updateHash = true } = {}) {
  const host = document.getElementById('moduleHost');
  if (!host) return;

  if (activeInstance && typeof activeInstance.unmount === 'function') {
    activeInstance.unmount();
    activeInstance = null;
  }

  const mod = targetId === 'home' ? null : getModuleById(targetId);
  activeModuleId = mod ? mod.id : 'home';

  if (updateHash && typeof window !== 'undefined' && window.history) {
    try {
      const desiredHash = `#${activeModuleId}`;
      if (window.location.hash !== desiredHash) {
        window.history.replaceState(null, '', desiredHash);
      }
    } catch (_) {}
  }

  const sub = document.getElementById('mobileModuleSubtitle');
  if (sub) sub.textContent = mod ? `${mod.shortTitle || mod.title} · ${mod.badge || mod.category}` : 'Home · Module Hub';
  try {
    document.title = mod ? `${mod.shortTitle || mod.title} — Cardiology Helper` : 'Cardiology Helper — Clinical Decision Suite';
  } catch (_) {}

  renderSidebarNav();

  if (mod) {
    activeInstance = mod.mount(host, { navigateTo });
  } else {
    renderHomeDashboard(host);
  }
}

export function initApp() {
  document.getElementById('collapseSidebarBtn')?.addEventListener('click', () => setSidebarCollapsed(!sidebarCollapsed));
  document.getElementById('mobileMenuBtn')?.addEventListener('click', () => setMobileMenu(!mobileMenuOpen));
  document.getElementById('sidebarBackdrop')?.addEventListener('click', () => setMobileMenu(false));
  document.getElementById('brandHomeBtn')?.addEventListener('click', () => { navigateTo('home'); setMobileMenu(false); });
  document.getElementById('mobileHomeBtn')?.addEventListener('click', () => { navigateTo('home'); setMobileMenu(false); });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && mobileMenuOpen) {
      setMobileMenu(false);
    } else if ((ev.ctrlKey || ev.metaKey) && ev.shiftKey && (ev.key.toLowerCase() === 'c' || ev.code === 'KeyC')) {
      if (activeInstance && typeof activeInstance.copyReport === 'function') {
        ev.preventDefault();
        activeInstance.copyReport();
      }
    } else if (ev.altKey && (ev.key.toLowerCase() === 'r' || ev.code === 'KeyR')) {
      if (activeInstance && typeof activeInstance.reset === 'function') {
        ev.preventDefault();
        activeInstance.reset();
      }
    }
  });

  document.addEventListener('paste', (ev) => {
    if (isPhotoScannerOpen()) return;
    if (!activeInstance || typeof activeInstance.openScanner !== 'function') return;
    const imgFile = extractImageFromDataTransfer(ev.clipboardData);
    if (!imgFile) return;
    ev.preventDefault();
    activeInstance.openScanner(imgFile);
  });

  window.addEventListener('hashchange', () => {
    const id = getSafeHash() || 'home';
    if (id !== activeModuleId) navigateTo(id, { updateHash: false });
  });

  const initialId = getSafeHash() || 'home';
  navigateTo(getModuleById(initialId) ? initialId : 'home', { updateHash: false });
}

initApp();
