import { createLido, VIEW_ORDER } from './lido.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const params = new URLSearchParams(location.search);
const captureMode = params.get('capture') === '1';
const forceFallback = params.get('fallback') === '1';
const quality = params.get('quality') || 'auto';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (captureMode) document.documentElement.classList.add('capture-mode');

/* ── small helpers ───────────────────────────────────────────────────────── */
const headerH = () => $('.site-header')?.offsetHeight || 76;
const scrollToEl = (el, focusEl = null) => {
  if (!el) return;
  // CSS scroll-margin-top (--header-h) keeps the target just below the sticky header.
  el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  if (focusEl) {
    window.setTimeout(() => focusEl.focus({ preventScroll: true }), reducedMotion ? 60 : 760);
  }
};

/* ── mobile menu ─────────────────────────────────────────────────────────── */
{
  const toggle = $('.menu-toggle');
  const label = $('.menu-toggle-label');
  const menu = $('#mobile-menu');
  const setOpen = (open, returnFocus = false) => {
    toggle.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    if (label) label.textContent = open ? 'Close' : 'Menu';
    if (open) {
      const first = menu.querySelector('a');
      window.setTimeout(() => first?.focus(), 40);
    } else if (returnFocus) {
      toggle.focus();
    }
  };
  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    setOpen(open);
  });
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') {
      setOpen(false, true);
    }
  });
  // If the viewport grows past the mobile breakpoint, close the sheet.
  const mq = window.matchMedia('(min-width: 961px)');
  const onChange = () => {
    if (mq.matches && toggle?.getAttribute('aria-expanded') === 'true') setOpen(false);
  };
  mq.addEventListener?.('change', onChange);
}

/* ── scroll reveals ──────────────────────────────────────────────────────── */
{
  const els = $$('.reveal');
  if (captureMode || reducedMotion || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            io.unobserve(en.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
    );
    els.forEach((el) => io.observe(el));
  }
}

/* ── hero sun: a small parallax that makes the poster feel alive ─────────── */
{
  const hero = $('.hero');
  const sun = $('.hero-sun');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (hero && sun && fine && !reducedMotion) {
    let raf = 0;
    let tx = 0;
    let ty = 0;
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 26;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 16;
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          sun.style.setProperty('--sx', `${tx.toFixed(1)}px`);
          sun.style.setProperty('--sy', `${ty.toFixed(1)}px`);
        });
      }
    });
    hero.addEventListener('pointerleave', () => {
      sun.style.setProperty('--sx', '0px');
      sun.style.setProperty('--sy', '0px');
    });
  }
}

/* ── 3D basin ────────────────────────────────────────────────────────────── */
const VIEW_INFO = {
  basin: {
    title: 'The Basin',
    desc: 'Four new works occupy the drained Jubilee Lido. Drag to look around, or choose somewhere to stand.',
  },
  'last-length': {
    title: 'The Last Length',
    desc: 'Tobias Fen, The Last Length, 2026. A single lane rope, enlarged and lifted, still divides a pool that is no longer there.',
  },
  'shallow-water': {
    title: 'Shallow Water',
    desc: 'Odile Marchetti, Shallow Water, 2026. Glazed slabs spill down the shallow steps and stop just short of the deep end.',
  },
  'high-board': {
    title: 'From the High Board',
    desc: 'The whole basin reads as one room: Towel Song on the balconies, Heat Index on the east wall, and the empty lanes below.',
  },
};

const basinSection = $('#basin');
const stage = $('#basin-stage');
const canvas = $('#lido-canvas');
const viewCopy = $('.view-copy');
const viewTitle = $('#view-title');
const viewDesc = $('#view-desc');
const viewTabs = $$('.view-tab');
const tabsWrap = $('.view-tabs');
const loaderFill = $('#loader-fill');
const loaderLabel = $('#loader-label');

let lido = null;
let lidoStarting = false;
let lidoReady = false;
let pendingView = null;
let copyTimer = 0;

function updateViewUI(viewId, immediate = false) {
  const info = VIEW_INFO[viewId];
  if (!info) return;
  viewTabs.forEach((tab) => {
    const on = tab.dataset.view === viewId;
    tab.classList.toggle('is-active', on);
    tab.setAttribute('aria-pressed', String(on));
    if (on && tabsWrap) {
      // keep the active label in view on narrow screens without moving the page
      const target = tab.offsetLeft - (tabsWrap.clientWidth - tab.clientWidth) / 2;
      const max = tabsWrap.scrollWidth - tabsWrap.clientWidth;
      const left = Math.max(0, Math.min(max, target));
      if (Math.abs(tabsWrap.scrollLeft - left) > 4) {
        tabsWrap.scrollTo({ left, behavior: immediate || reducedMotion ? 'auto' : 'smooth' });
      }
    }
  });
  const applyText = () => {
    viewTitle.textContent = info.title;
    viewDesc.textContent = info.desc;
    viewCopy?.classList.remove('is-changing');
  };
  window.clearTimeout(copyTimer);
  if (immediate || reducedMotion) {
    applyText();
  } else {
    viewCopy?.classList.add('is-changing');
    copyTimer = window.setTimeout(applyText, 170);
  }
}

function supportsWebGL() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function showFallback(reason = 'unsupported') {
  basinSection.classList.add('is-fallback');
  basinSection.classList.remove('is-ready');
  basinSection.setAttribute('aria-busy', 'false');
  const h = $('#basin-title-fallback');
  const p = $('.fallback-copy p');
  if (reason === 'contextlost' && h && p) {
    h.textContent = 'The 3D basin went quiet.';
    p.textContent = 'The graphics context was lost, so the interactive lido had to close. The four works are still on view above, and the still image shows the whole installation.';
  }
  window.__lidoReady = 'fallback';
  window.__lidoFallbackReason = reason;
  document.dispatchEvent(new CustomEvent('lido:fallback', { detail: { reason } }));
}

async function initLido() {
  if (lido || lidoStarting) return;
  if (forceFallback) {
    showFallback('forced');
    return;
  }
  if (!supportsWebGL()) {
    showFallback('nowebgl');
    return;
  }
  lidoStarting = true;
  basinSection.setAttribute('aria-busy', 'true');
  try {
    const instance = await createLido({
      canvas,
      container: stage,
      reducedMotion,
      capture: captureMode,
      quality,
      onProgress: (fraction, label) => {
        if (loaderFill) loaderFill.style.width = `${Math.max(6, Math.round(fraction * 100))}%`;
        if (loaderLabel) loaderLabel.textContent = label;
      },
      onViewChange: (id) => updateViewUI(id, true),
    });
    lido = instance;
    window.__lido = instance;
    lidoReady = true;
    lidoStarting = false;
    // keep the loading state on screen long enough to read on fast machines,
    // without slowing down capture or reduced-motion sessions
    const revealDelay = captureMode || reducedMotion ? 0 : 420;
    window.setTimeout(() => {
      basinSection.classList.add('is-ready');
      basinSection.setAttribute('aria-busy', 'false');
      window.__lidoReady = true;
      document.dispatchEvent(new CustomEvent('lido:ready'));
    }, revealDelay);
    if (pendingView && VIEW_ORDER.includes(pendingView)) {
      const v = pendingView;
      pendingView = null;
      window.setTimeout(() => lido?.setView(v, { instant: captureMode || reducedMotion }), captureMode ? 0 : 520);
    }
  } catch (err) {
    console.warn('Deep End: 3D basin unavailable.', err);
    lidoStarting = false;
    showFallback('error');
  }
}

// A lost WebGL context should degrade to the still image, not a black rectangle.
canvas?.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  try {
    lido?.dispose();
  } catch {}
  lido = null;
  lidoReady = false;
  showFallback('contextlost');
});

viewTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const v = tab.dataset.view;
    if (lido && lidoReady) {
      lido.setView(v);
    } else {
      pendingView = v;
      updateViewUI(v, true);
      initLido();
    }
  });
});
$('#zoom-in')?.addEventListener('click', () => lido?.zoomBy(0.3));
$('#zoom-out')?.addEventListener('click', () => lido?.zoomBy(-0.3));
$('#reset-view')?.addEventListener('click', () => lido?.resetOrbit());

// Work cards double as scene navigation.
$$('[data-goto-view]').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const view = a.dataset.gotoView;
    pendingView = view;
    updateViewUI(view, true);
    scrollToEl(basinSection, stage);
    try {
      history.replaceState(null, '', '#basin');
    } catch {}
    if (!lido && !lidoStarting) initLido();
    if (lido && lidoReady) {
      const v = pendingView;
      pendingView = null;
      window.setTimeout(() => lido?.setView(v), reducedMotion ? 100 : 420);
    }
  });
});

// Keep in-page anchors aligned exactly under the sticky header.
$$('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (!id || id === '#') return;
    const target = id === '#top' ? document.body : document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    if (id === '#top') {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      history.replaceState(null, '', location.pathname + location.search);
    } else {
      scrollToEl(target);
      if (id === '#basin' && !lido && !lidoStarting) initLido();
      try {
        history.replaceState(null, '', id);
      } catch {}
    }
  });
});

// Lazy-start WebGL shortly before the basin scrolls into view.
if (forceFallback || captureMode) {
  initLido();
} else if (location.hash === '#basin') {
  initLido();
} else if ('IntersectionObserver' in window) {
  const starter = new IntersectionObserver(
    (entries) => {
      if (entries.some((en) => en.isIntersecting)) {
        starter.disconnect();
        initLido();
      }
    },
    { rootMargin: '640px 0px' }
  );
  starter.observe(basinSection);
} else {
  window.addEventListener('load', () => initLido(), { once: true });
}

// Current year is already fixed at 2026 in copy; expose a tiny debugging surface for tests.
window.__deepEnd = {
  get lido() {
    return lido;
  },
  get ready() {
    return lidoReady;
  },
  updateViewUI,
  scrollToEl,
};
