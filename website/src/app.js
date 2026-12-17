import { DEFAULT_COPY } from './copy-defaults.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const VIEW_ORDER = ['whole-basin', 'shallow-water', 'last-length', 'heat-index', 'towel-song'];

const params = new URLSearchParams(location.search);
const captureMode = params.get('capture') === '1';
const forceFallback = params.get('fallback') === '1';
const quality = params.get('quality') || 'auto';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (captureMode) document.documentElement.classList.add('capture-mode');

/* ── copy: baked defaults render first, control/copy.json overrides at runtime ── */
let copy = DEFAULT_COPY;

function deepMerge(base, extra) {
  if (Array.isArray(extra)) return extra;
  if (extra && typeof extra === 'object') {
    const out = { ...(base && typeof base === 'object' && !Array.isArray(base) ? base : {}) };
    for (const k of Object.keys(extra)) out[k] = deepMerge(out[k], extra[k]);
    return out;
  }
  return extra === undefined ? base : extra;
}

function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

function applyCopy(c) {
  const meta = c.meta || {};
  if (meta.title) document.title = meta.title;
  const setMeta = (sel, val) => {
    const el = $(sel);
    if (el && val != null) el.setAttribute('content', val);
  };
  setMeta('meta[name="description"]', meta.description);
  setMeta('meta[name="theme-color"]', meta.themeColor);
  setMeta('meta[property="og:title"]', meta.ogTitle);
  setMeta('meta[property="og:description"]', meta.ogDescription);

  $$('[data-copy]').forEach((el) => {
    const val = getPath(c, el.dataset.copy);
    if (val == null) return;
    if (el.dataset.html === '1') el.innerHTML = String(val);
    else el.textContent = String(val);
  });
  $$('[data-copy-attr]').forEach((el) => {
    for (const pair of el.dataset.copyAttr.split(';')) {
      const i = pair.indexOf(':');
      if (i < 0) continue;
      const attr = pair.slice(0, i).trim();
      const val = getPath(c, pair.slice(i + 1).trim());
      if (val != null) el.setAttribute(attr, String(val));
    }
  });
}

async function loadCopy() {
  try {
    const res = await fetch('control/copy.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('copy unavailable');
    const remote = await res.json();
    copy = deepMerge(DEFAULT_COPY, remote);
  } catch {
    copy = DEFAULT_COPY;
  }
  applyCopy(copy);
  window.__copy = copy;
  return copy;
}

/* ── scene config: read at runtime when the lido chunk loads ─────────────── */
let sceneConfigPromise = null;
function getSceneConfig() {
  if (!sceneConfigPromise) {
    sceneConfigPromise = fetch('control/scene.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  }
  return sceneConfigPromise;
}

/* ── scrolling helper ────────────────────────────────────────────────────── */
const scrollToEl = (el, focusEl = null) => {
  if (!el) return;
  el.scrollIntoView({ behavior: reducedMotion || captureMode ? 'auto' : 'smooth', block: 'start' });
  if (focusEl) {
    window.setTimeout(() => focusEl.focus({ preventScroll: true }), reducedMotion || captureMode ? 40 : 720);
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
    if (label) label.textContent = open ? copy.header.menuClose : copy.header.menuOpen;
    if (open) {
      const first = menu.querySelector('a');
      window.setTimeout(() => first?.focus(), 40);
    } else if (returnFocus) {
      toggle.focus();
    }
  };
  toggle?.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') setOpen(false, true);
  });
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

/* ── hero sun: gentle pointer parallax ───────────────────────────────────── */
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
      tx = ((e.clientX - r.left) / r.width - 0.5) * 22;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 14;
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

/* ── basin band UI + lazy 3D ─────────────────────────────────────────────── */
const band = $('#basin');
const viewer = $('#basin-viewer');
const stage = $('#basin-stage');
const canvas = $('#lido-canvas');
const loaderFill = $('#loader-fill');
const hint = $('#basin-hint');
const liveEl = $('#view-live');
const strip = $('#works');
const viewButtons = $$('[data-view]', band);

let lido = null;
let lidoStarting = false;
let lidoReady = false;
let pendingView = null;
let currentView = 'whole-basin';
let copyLoaded = false;

function parseHashView() {
  const m = location.hash.match(/^#basin\/([a-z-]+)$/);
  return m && VIEW_ORDER.includes(m[1]) ? m[1] : null;
}

function updateViewUI(viewId) {
  if (!VIEW_ORDER.includes(viewId)) return;
  currentView = viewId;
  viewButtons.forEach((b) => {
    const on = b.dataset.view === viewId;
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('is-active', on);
  });
  const live = getPath(copy, `views.${viewId}.live`);
  if (liveEl && live) {
    liveEl.textContent = '';
    window.setTimeout(() => {
      liveEl.textContent = live;
    }, 30);
  }
  // On narrow screens the strip scrolls sideways, never the page.
  if (window.matchMedia('(max-width: 820px)').matches && strip && strip.scrollWidth > strip.clientWidth + 4) {
    const card = viewButtons.find((b) => b.dataset.view === viewId && b.classList.contains('work-card'));
    if (card) {
      strip.scrollTo({ left: Math.max(0, card.offsetLeft - 20), behavior: reducedMotion || captureMode ? 'auto' : 'smooth' });
    }
  }
  window.__lidoView = viewId;
}

function onLidoViewChange(id) {
  updateViewUI(id);
  const hash = location.hash;
  if (hash.startsWith('#basin/') && hash !== `#basin/${id}`) {
    try {
      history.replaceState(null, '', `#basin/${id}`);
    } catch {}
  } else if (!hash && document.activeElement === stage) {
    try {
      history.replaceState(null, '', `#basin/${id}`);
    } catch {}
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
  band.classList.add('is-fallback');
  band.classList.remove('is-ready');
  band.setAttribute('aria-busy', 'false');
  if (reason === 'contextlost' || reason === 'error') {
    const h = $('#fallback-title');
    const p = $('#fallback-body');
    if (h && copy.basin.fallbackContextHeading) h.textContent = copy.basin.fallbackContextHeading;
    if (p && copy.basin.fallbackContextBody) p.textContent = copy.basin.fallbackContextBody;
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
  band.setAttribute('aria-busy', 'true');
  if (loaderFill) loaderFill.style.width = '8%';
  try {
    try {
      await document.fonts?.ready;
    } catch {}
    const [mod, sceneCfg] = await Promise.all([import('./lido.js'), getSceneConfig()]);
    const instance = await mod.createLido({
      canvas,
      container: stage,
      sceneConfig: sceneCfg,
      reducedMotion,
      capture: captureMode,
      quality,
      onProgress: (fraction) => {
        if (loaderFill) loaderFill.style.width = `${Math.max(6, Math.min(100, Math.round(fraction * 100)))}%`;
      },
      onViewChange: (id) => {
        // Ignore the constructor's initial snap while a requested view is pending.
        if (pendingView) return;
        onLidoViewChange(id);
      },
      onFirstInteract: () => hint?.classList.add('is-dismissed'),
    });
    lido = instance;
    window.__lido = instance;
    lidoReady = true;
    lidoStarting = false;
    const revealDelay = captureMode || reducedMotion ? 0 : 360;
    window.setTimeout(() => {
      band.classList.add('is-ready');
      band.setAttribute('aria-busy', 'false');
      window.__lidoReady = true;
      document.dispatchEvent(new CustomEvent('lido:ready'));
      if (pendingView) {
        const v = pendingView;
        pendingView = null;
        updateViewUI(v);
        window.setTimeout(
          () => lido?.setView(v, { instant: captureMode || reducedMotion }),
          captureMode ? 0 : 60
        );
      }
    }, revealDelay);
  } catch (err) {
    console.warn('Deep End: 3D basin unavailable.', err);
    lidoStarting = false;
    showFallback('error');
  }
}

canvas?.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  try {
    lido?.dispose();
  } catch {}
  lido = null;
  lidoReady = false;
  showFallback('contextlost');
});

function selectView(viewId, { fromHash = false, scroll = true, push = true, instant = false } = {}) {
  if (!VIEW_ORDER.includes(viewId)) return;
  pendingView = null;
  if (push && !fromHash) {
    const newHash = `#basin/${viewId}`;
    if (location.hash !== newHash) {
      try {
        history.pushState(null, '', newHash);
      } catch {}
    }
  }
  if (fromHash) {
    // update UI immediately, camera follows when ready
    updateViewUI(viewId);
  } else {
    updateViewUI(viewId);
  }
  if (scroll) scrollToEl(viewer);
  if (lido && lidoReady) {
    lido.setView(viewId, { instant: instant || reducedMotion || captureMode });
  } else {
    pendingView = viewId;
    initLido();
  }
}

viewButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectView(btn.dataset.view, {
      scroll: true,
      push: true,
      instant: btn.dataset.view === currentView && btn.getAttribute('aria-pressed') === 'true' ? false : false,
    });
  });
});

$('#zoom-in')?.addEventListener('click', () => lido?.zoomBy(0.32));
$('#zoom-out')?.addEventListener('click', () => lido?.zoomBy(-0.32));
$('#reset-view')?.addEventListener('click', () => lido?.resetOrbit());

// Deep links (#basin/<view>) survive reload and back/forward navigation.
window.addEventListener('popstate', () => {
  const v = parseHashView();
  if (v) {
    selectView(v, { fromHash: true, scroll: false, push: false });
  } else if (lido && lidoReady && currentView !== 'whole-basin' && !location.hash.startsWith('#basin/')) {
    pendingView = null;
    updateViewUI('whole-basin');
    lido.setView('whole-basin', { instant: false });
  }
});

const initialHashView = parseHashView();
if (initialHashView) {
  updateViewUI(initialHashView);
  pendingView = initialHashView;
}

if (forceFallback) {
  showFallback('forced');
} else if (captureMode || initialHashView) {
  initLido();
  if (initialHashView) window.setTimeout(() => scrollToEl(viewer), 120);
} else if ('IntersectionObserver' in window) {
  const starter = new IntersectionObserver(
    (entries) => {
      if (entries.some((en) => en.isIntersecting)) {
        starter.disconnect();
        initLido();
      }
    },
    { rootMargin: '620px 0px' }
  );
  starter.observe(band);
} else {
  window.addEventListener('load', () => initLido(), { once: true });
}

loadCopy().finally(() => {
  copyLoaded = true;
  // Re-apply the live-region string for the current view once copy is loaded.
  if (currentView) updateViewUI(currentView);
});

window.__deepEnd = {
  get lido() {
    return lido;
  },
  get ready() {
    return lidoReady;
  },
  get view() {
    return currentView;
  },
  get copy() {
    return copy;
  },
  updateViewUI,
  scrollToEl,
  selectView,
};
