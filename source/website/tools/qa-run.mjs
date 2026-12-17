// Stage B Playwright QA + evidence capture (real Chrome, ANGLE Metal, port 8111).
// Usage: node projects/website/stage-c/tools/qa-run.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.STAGEB_URL || 'http://127.0.0.1:8111/';
const EV = 'projects/website/stage-c/evidence';
const PROTO = 'projects/website/stage-c/prototype';
fs.mkdirSync(EV, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb', '--autoplay-policy=no-user-gesture-required'],
});

const metrics = { measured_utc: new Date().toISOString(), console: {}, pages: {} };
const attachLogs = (page, name) => {
  const logs = [];
  const push = (s) => logs.push(s);
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) push(`[${m.type()}] ${m.text().slice(0, 400)}`); });
  page.on('pageerror', (e) => push(`[pageerror] ${e.message.slice(0, 500)}`));
  page.on('requestfailed', (r) => push(`[reqfail] ${r.url().slice(0, 180)} ${r.failure()?.errorText || ''}`));
  page.on('response', (r) => { if (r.status() >= 400) push(`[http ${r.status()}] ${r.url().slice(0, 180)}`); });
  metrics.console[name] = logs;
  return logs;
};
const lcpInit = () => {
  window.__lcp = [];
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__lcp.push({ startTime: Math.round(e.startTime), tag: e.element?.tagName || '', cls: String(e.element?.className || '').slice(0, 60), url: e.url || '' });
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch {}
};
const scrollThrough = async (page, step = 560, pause = 90) => {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += step) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(pause);
  }
  await page.waitForTimeout(420);
};
const scrollViewerTop = async (page) => {
  await page.evaluate(() => {
    const h = document.querySelector('.site-header').offsetHeight;
    const top = document.querySelector('#basin-viewer').getBoundingClientRect().top + window.scrollY - h;
    window.scrollTo({ top, behavior: 'instant' });
  });
};
const fpsSample = async (page, seconds = 3) =>
  page.evaluate(async (secs) => {
    const l = window.__lido;
    l.setView('whole-basin', { instant: true });
    await new Promise((r) => setTimeout(r, 500));
    return await new Promise((resolve) => {
      let frames = 0;
      const start = performance.now();
      let last = start;
      const times = [];
      function tick(now) {
        frames++;
        times.push(now - last);
        last = now;
        if (now - start < secs * 1000) requestAnimationFrame(tick);
        else {
          const sorted = times.slice(1).sort((a, b) => a - b);
          resolve({
            seconds: secs,
            frames,
            fps: +(frames / ((now - start) / 1000)).toFixed(1),
            frameMsP50: +sorted[Math.floor(sorted.length * 0.5)].toFixed(2),
            frameMsP95: +sorted[Math.floor(sorted.length * 0.95)].toFixed(2),
            drawCalls: l.renderer.info.render.calls,
            triangles: l.renderer.info.render.triangles,
            geometries: l.renderer.info.memory.geometries,
            textures: l.renderer.info.memory.textures,
            canvas: l.renderer.domElement.width + 'x' + l.renderer.domElement.height,
            pixelRatio: l.renderer.getPixelRatio(),
          });
        }
      }
      requestAnimationFrame(tick);
    });
  }, seconds);

const textInventory = async (page) => {
  const data = await page.evaluate(() => {
    const vis = (el) => {
      let n = el;
      while (n && n.nodeType === 1) {
        const cs = getComputedStyle(n);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
        if (n.hasAttribute('hidden')) return false;
        if (n.classList.contains('sr-only') || n.closest('noscript')) return false;
        n = n.parentElement;
      }
      return true;
    };
    const leaves = [...document.querySelectorAll('body *')].filter((el) => {
      if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE'].includes(el.tagName)) return false;
      return el.children.length === 0 && el.textContent.trim().length > 0 && vis(el);
    });
    const items = [];
    const seen = new Set();
    for (const el of leaves) {
      const text = el.textContent.trim().replace(/\s+/g, ' ');
      const key = text + '|' + (el.className || '') + '|' + el.tagName;
      if (seen.has(key)) continue;
      seen.add(key);
      const cs = getComputedStyle(el);
      items.push({ text: text.slice(0, 180), tag: el.tagName.toLowerCase(), cls: String(el.className?.baseVal ?? el.className ?? '').slice(0, 50), size: +parseFloat(cs.fontSize).toFixed(1), family: cs.fontFamily.split(',')[0].replace(/["']/g, ''), uppercase: cs.textTransform === 'uppercase' });
    }
    const allText = items.map((i) => i.text).join(' | ');
    const html = document.documentElement.outerHTML;
    return {
      count: items.length,
      words: items.reduce((a, b) => a + b.text.split(/\s+/).length, 0),
      uppercaseStyled: items.filter((i) => i.uppercase).length,
      under14: items.filter((i) => i.size < 14).map((i) => `${i.size}px ${i.tag}.${i.cls}: ${i.text.slice(0, 50)}`),
      minFontSize: Math.min(...items.map((i) => i.size)),
      cutWordsVisible: (allText.match(/spring|August|prototype|marquee|installed in the basin|Explore Dry Spell/gi) || []),
      cutWordsSource: (html.match(/spring|August|prototype|marquee/gi) || []),
      items,
    };
  });
  return data;
};

/* ── 1 · DESKTOP 1440×900 ─────────────────────────────────────────────── */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  attachLogs(page, 'desktop');
  await page.addInitScript(lcpInit);
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction("document.fonts.status === 'loaded'", null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${EV}/desktop-hero.png` });

  metrics.pages.desktop = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const res = performance.getEntriesByType('resource');
    const sum = (a) => Math.round(a.reduce((s, r) => s + (r.transferSize || r.encodedBodySize || 0), 0) / 1024);
    const lcp = window.__lcp || [];
    const cv = document.querySelector('#lido-canvas').getBoundingClientRect();
    const headers = [...document.querySelectorAll('h1,h2,h3')].filter((h) => h.closest('.hero, .intro, .visit'));
    return {
      title: document.title,
      domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd),
      loadEventMs: Math.round(nav.loadEventEnd),
      lcpMs: lcp.length ? lcp[lcp.length - 1].startTime : null,
      lcpElement: lcp.length ? `${lcp[lcp.length - 1].tag}.${lcp[lcp.length - 1].cls}` : null,
      resources: res.length,
      transferKBHero: sum(res),
      jsBytesAtHero: Math.round(res.filter((r) => r.name.endsWith('.js')).reduce((s, r) => s + (r.transferSize || r.encodedBodySize || 0), 0) / 1024),
      heroHeight: Math.round(document.querySelector('.hero').getBoundingClientRect().height),
      heroSunCount: document.querySelectorAll('.hero-sun').length,
      heroCaptionPresent: !!document.querySelector('.hero-caption'),
      pageHeightAtHero: document.documentElement.scrollHeight,
      headerH: document.querySelector('.site-header').offsetHeight,
      canvasRect: { w: Math.round(cv.width), h: Math.round(cv.height) },
      eyebrowText: document.querySelector('.season').textContent.trim().replace(/\s+/g, ' '),
      h1: document.querySelector('h1').textContent.trim().replace(/\s+/g, ' '),
      ctas: [...document.querySelectorAll('.hero-actions .btn')].map((b) => b.textContent.trim()),
      nav: [...document.querySelectorAll('.main-nav a, .header-cta')].map((a) => a.textContent.trim()),
      count: {
        ticker: document.querySelectorAll('.ticker').length,
        heroCaption: document.querySelectorAll('.hero-caption').length,
        exBand: document.querySelectorAll('.ex-band').length,
        worksGrid: document.querySelectorAll('.works-grid').length,
        viewButtons: document.querySelectorAll('[data-view]').length,
        workCards: document.querySelectorAll('.work-card').length,
        heroImages: document.querySelectorAll('.hero img').length,
        suns: document.querySelectorAll('.hero-sun').length,
      },
    };
  });

  // intro
  await page.evaluate(() => { const h = document.querySelector('.site-header').offsetHeight; window.scrollTo({ top: document.querySelector('#dry-spell').getBoundingClientRect().top + window.scrollY - h, behavior: 'instant' }); });
  await page.waitForTimeout(700);
  await page.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('is-in')));
  await page.screenshot({ path: `${EV}/desktop-intro.png` });
  metrics.intro = await page.evaluate(() => ({
    height: Math.round(document.querySelector('#dry-spell').getBoundingClientRect().height),
    quote: document.querySelector('.intro-quote p').textContent.trim(),
    attribution: document.querySelector('.intro-quote cite').textContent.trim(),
    bodyStart: document.querySelector('.intro-body').textContent.trim().slice(0, 120),
    imageInIntro: document.querySelectorAll('#dry-spell img').length,
  }));

  // load 3D
  await scrollThrough(page);
  await page.waitForFunction("window.__lidoReady === true", null, { timeout: 60000 });
  await page.waitForTimeout(700);

  // full page (top first, reveals all in)
  await page.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('is-in')));
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${EV}/desktop-full-page.png`, fullPage: true });
  metrics.pages.desktop.pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  metrics.pages.desktop.pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  metrics.pages.desktop.basinTopAtHero = await page.evaluate(() => Math.round(document.querySelector('#basin').getBoundingClientRect().top + window.scrollY));

  // basin section (heading + canvas + works strip)
  await page.evaluate(() => { const h = document.querySelector('.site-header').offsetHeight; window.scrollTo({ top: document.querySelector('#basin').getBoundingClientRect().top + window.scrollY - h, behavior: 'instant' }); });
  await page.waitForTimeout(500);
  await page.locator('#basin').screenshot({ path: `${EV}/basin-section.png` });
  await page.screenshot({ path: `${EV}/basin-heading.png` });

  // helper hint + first drag dismiss
  await scrollViewerTop(page);
  await page.waitForTimeout(500);
  const hintBefore = await page.evaluate(() => document.querySelector('#basin-hint').className);
  const box = await page.locator('#basin-stage').boundingBox();
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.55);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.60, box.y + box.height * 0.58, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(650);
  const hintAfter = await page.evaluate(() => document.querySelector('#basin-hint').className);
  metrics.hint = { before: hintBefore, after: hintAfter, dismissed: hintAfter.includes('is-dismissed') };

  // five views via strip / whole button
  const views = ['whole-basin', 'shallow-water', 'last-length', 'heat-index', 'towel-song'];
  metrics.views = {};
  await page.evaluate(() => window.__lido.resetOrbit());
  // reset after drag: click reset tool
  await page.click('#reset-view');
  await page.waitForTimeout(500);
  for (const v of views) {
    await page.click(`#basin [data-view="${v}"]`);
    await page.waitForTimeout(1700);
    const state = await page.evaluate(() => ({
      pressed: [...document.querySelectorAll('[data-view]')].map((b) => [b.dataset.view, b.getAttribute('aria-pressed')]),
      live: document.querySelector('#view-live').textContent,
      lidoView: window.__lido.view,
      cam: window.__lido.cameraState,
      viewerTop: Math.round(document.querySelector('#basin-viewer').getBoundingClientRect().top),
      headerH: document.querySelector('.site-header').offsetHeight,
      hash: location.hash,
    }));
    metrics.views[v] = state;
    await page.screenshot({ path: `${EV}/view-${v}.png` });
  }

  // keyboard arrows + number
  await page.focus('#basin-stage');
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(1450);
  const afterLeft = await page.evaluate(() => ({ view: window.__lido.view, active: document.querySelector('[data-view][aria-pressed="true"]')?.dataset.view }));
  await page.keyboard.press('Home');
  await page.waitForTimeout(300);
  // switch to shallow-water for max zoom visual
  await page.keyboard.press('2');
  await page.waitForTimeout(1450);
  await page.click('#zoom-in');
  await page.click('#zoom-in');
  await page.click('#zoom-in');
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${EV}/max-zoom-shallow-water.png` });
  metrics.keyboard = { afterArrowLeft: afterLeft, afterKey2: await page.evaluate(() => window.__lido.view) };

  // zoom clamp + collision for every view via API
  metrics.zoomCollision = await page.evaluate(async () => {
    const l = window.__lido;
    const out = {};
    const floorAt = (x, z) => {
      if (Math.abs(x) >= 7.5 || z <= -15 || z >= 15) return 3.2;
      if (z < -13.95) return 2.56;
      if (z < -12.9) return 1.92;
      if (z < -11.85) return 1.28;
      if (z < -10.8) return 0.64;
      return 0;
    };
    for (const v of ['whole-basin', 'shallow-water', 'last-length', 'heat-index', 'towel-song']) {
      l.setView(v, { instant: true });
      await new Promise((r) => setTimeout(r, 120));
      l.zoomBy(5);
      await new Promise((r) => setTimeout(r, 1100));
      const cs = l.cameraState;
      const [x, y, z] = cs.pos;
      const [tx, ty, tz] = cs.target;
      const dist = Math.hypot(x - tx, y - ty, z - tz);
      const inPool = Math.abs(x) < 7.5 && z > -15 && z < 15;
      const floorY = floorAt(x, z);
      const clearOfFloor = y >= floorY + 0.25;
      const clearOfCoping = inPool ? (y < 3.62 ? Math.abs(x) <= 7.12 && z >= -14.58 && z <= 14.58 : true) : y >= 3.5;
      const outsideSolids = !(
        (x > -16.82 && x < 16.82 && y > 2.68 && y < 16.07 && z > -25.62 && z < -19.28) ||
        (x > 8.33 && x < 12.32 && y > 2.68 && y < 10.62 && z > 5.28 && z < 9.17) ||
        (x > 1.58 && x < 9.17 && y > 9.23 && y < 10.54 && z > 6.03 && z < 8.07)
      );
      out[v] = { pos: cs.pos, target: cs.target, dist: +dist.toFixed(2), zoom: cs.zoom, inPool, floorY, clearOfFloor, clearOfCoping, outsideSolids, safe: dist >= 3.1 && clearOfFloor && clearOfCoping && outsideSolids };
    }
    l.setView('whole-basin', { instant: true });
    return out;
  });

  // pointer drag test (orbit changes yaw)
  await page.waitForTimeout(300);
  const yawBefore = await page.evaluate(() => window.__lido.cameraState.yaw);
  const box2 = await page.locator('#basin-stage').boundingBox();
  await page.mouse.move(box2.x + box2.width * 0.5, box2.y + box2.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box2.x + box2.width * 0.5 + 160, box2.y + box2.height * 0.5 + 20, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(700);
  metrics.dragOrbit = { yawBefore, yawAfter: await page.evaluate(() => window.__lido.cameraState.yaw) };

  // desktop perf sample
  await scrollViewerTop(page);
  await page.waitForTimeout(400);
  metrics.fps = await fpsSample(page, 3);

  // text inventory (after reveals on; back to top)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(250);
  metrics.text = await textInventory(page);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${EV}/desktop-hero.png` });
  await ctx.close();
}

/* ── 2 · FALLBACK ─────────────────────────────────────────────────────── */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  attachLogs(page, 'fallback');
  await page.goto(BASE + '?fallback=1', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction("window.__lidoReady === 'fallback'", null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    document.querySelectorAll('.reveal').forEach((e) => e.classList.add('is-in'));
    const h = document.querySelector('.site-header').offsetHeight;
    window.scrollTo({ top: document.querySelector('#basin').getBoundingClientRect().top + window.scrollY - h, behavior: 'instant' });
  });
  await page.waitForTimeout(650);
  await page.screenshot({ path: `${EV}/fallback.png` });
  metrics.fallback = await page.evaluate(() => {
    const band = document.querySelector('#basin');
    const t = document.querySelector('#fallback-title').getBoundingClientRect();
    const img = document.querySelector('.basin-fallback img').getBoundingClientRect();
    const strip = document.querySelector('#works').getBoundingClientRect();
    return {
      className: band.className,
      fallbackDisplay: getComputedStyle(document.querySelector('.basin-fallback')).display,
      stageDisplay: getComputedStyle(document.querySelector('.basin-stage')).display,
      heading: document.querySelector('#fallback-title').textContent,
      fallbackImgLoaded: document.querySelector('.basin-fallback img').naturalWidth,
      headingVisible: t.bottom > 0 && t.top < innerHeight,
      imageVisible: img.bottom > 0 && img.top < innerHeight,
      stripVisible: strip.top < innerHeight && strip.bottom > 0,
      stripTop: Math.round(strip.top),
      viewerHeight: Math.round(document.querySelector('#basin-viewer').getBoundingClientRect().height),
    };
  });
  await ctx.close();
}

/* ── 3 · MOBILE 390×844 (isMobile, hasTouch) ──────────────────────────── */
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  attachLogs(page, 'mobile');
  await page.addInitScript(lcpInit);
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction("document.fonts.status === 'loaded'", null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `${EV}/mobile-hero.png` });
  metrics.mobile = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    heroTitlePx: getComputedStyle(document.querySelector('.hero-title')).fontSize,
    heroHeight: Math.round(document.querySelector('.hero').getBoundingClientRect().height),
    archAspect: (() => { const r = document.querySelector('.hero-arch').getBoundingClientRect(); return +(r.width / r.height).toFixed(3); })(),
    firstViewportHasHeadlineLedeCtAs: document.querySelector('.hero-actions').getBoundingClientRect().bottom <= innerHeight,
    menuButtonVisible: getComputedStyle(document.querySelector('.menu-toggle')).display !== 'none',
  }));
  // mobile menu
  await page.tap('.menu-toggle');
  await page.waitForTimeout(320);
  metrics.mobile.menuOpen = await page.evaluate(() => ({ expanded: document.querySelector('.menu-toggle').getAttribute('aria-expanded'), hidden: document.querySelector('#mobile-menu').hidden, links: [...document.querySelectorAll('#mobile-menu nav a')].map((a) => a.textContent.trim().replace(/\s+/g, ' ')) }));
  await page.screenshot({ path: `${EV}/mobile-menu.png` });
  await page.tap('.menu-toggle');
  await page.waitForTimeout(250);

  await scrollThrough(page, 480, 80);
  await page.waitForFunction("window.__lidoReady === true", null, { timeout: 60000 });
  await page.waitForTimeout(600);
  await page.evaluate(() => { document.querySelectorAll('.reveal').forEach((e) => e.classList.add('is-in')); window.scrollTo({ top: 0, behavior: 'instant' }); });
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${EV}/mobile-full.png`, fullPage: true });

  // basin framed at section top
  await page.evaluate(() => {
    const h = document.querySelector('.site-header').offsetHeight;
    window.scrollTo({ top: document.querySelector('#basin').getBoundingClientRect().top + window.scrollY - h, behavior: 'instant' });
  });
  await page.waitForTimeout(550);
  await page.screenshot({ path: `${EV}/mobile-basin-section.png` });

  // works strip: framed and snap behaviour
  await page.evaluate(() => {
    const h = document.querySelector('.site-header').offsetHeight;
    window.scrollTo({ top: document.querySelector('#works').getBoundingClientRect().top + window.scrollY - h - 4, behavior: 'instant' });
  });
  await page.waitForTimeout(450);
  await page.screenshot({ path: `${EV}/mobile-works-strip.png` });
  metrics.mobile.strip = await page.evaluate(() => {
    const s = document.querySelector('#works');
    const card = document.querySelector('.work-card');
    const cs = getComputedStyle(s);
    const ccs = getComputedStyle(card);
    return { snap: cs.scrollSnapType, cardBasis: ccs.flexBasis, cardWidth: Math.round(card.getBoundingClientRect().width), stripScrollWidth: s.scrollWidth, stripClientWidth: s.clientWidth, overflowX: document.documentElement.scrollWidth > innerWidth + 1 };
  });

  // tap Shallow Water card -> camera + pressed + live region
  await page.tap('.work-card[data-view="shallow-water"]');
  await page.waitForTimeout(1600);
  metrics.mobile.tapCard = await page.evaluate(() => ({
    view: window.__lido.view,
    pressed: [...document.querySelectorAll('[data-view]')].map((b) => [b.dataset.view, b.getAttribute('aria-pressed')]),
    live: document.querySelector('#view-live').textContent,
    viewerTop: Math.round(document.querySelector('#basin-viewer').getBoundingClientRect().top),
    headerH: document.querySelector('.site-header').offsetHeight,
    hash: location.hash,
  }));
  await page.screenshot({ path: `${EV}/mobile-basin-shallow-water.png` });

  // mobile canvas fully inside viewport (not clipped)
  metrics.mobile.canvas = await page.evaluate(() => {
    const r = document.querySelector('#basin-viewer').getBoundingClientRect();
    const c = document.querySelector('#lido-canvas').getBoundingClientRect();
    const stage = document.querySelector('#basin-stage').getBoundingClientRect();
    return { viewerTop: Math.round(r.top), viewerBottom: Math.round(r.bottom), viewerH: Math.round(r.height), canvasW: Math.round(c.width), canvasH: Math.round(c.height), stageW: Math.round(stage.width), stageH: Math.round(stage.height), innerH: innerHeight, fullyVisible: r.top >= -1 && r.bottom <= innerHeight + 1 };
  });

  // more mobile views via strip tap for evidence (Last Length, Heat Index, Towel Song)
  for (const v of ['last-length', 'heat-index', 'towel-song']) {
    await page.evaluate(() => { const h = document.querySelector('.site-header').offsetHeight; window.scrollTo({ top: document.querySelector('#works').getBoundingClientRect().top + window.scrollY - h - 4, behavior: 'instant' }); });
    await page.waitForTimeout(200);
    await page.tap(`.work-card[data-view="${v}"]`);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${EV}/mobile-view-${v}.png` });
  }

  // mobile perf with 4x CPU throttle
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await scrollViewerTop(page);
  await page.waitForTimeout(400);
  metrics.mobile.fps = await fpsSample(page, 3);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  metrics.mobile.lcp = await page.evaluate(() => ({ lcpMs: window.__lcp?.length ? window.__lcp[window.__lcp.length - 1].startTime : null, lcpElement: window.__lcp?.length ? window.__lcp[window.__lcp.length - 1].tag + '.' + window.__lcp[window.__lcp.length - 1].cls : null }));
  metrics.mobile.lcpNote = 'LCP observed at initial unthrottled mobile load; perf fps sampled separately with 4x CPU throttle.';
  await ctx.close();
}

/* ── 4 · DEEP LINK + JS DISABLED fallback check ───────────────────────── */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  attachLogs(page, 'deeplink');
  await page.goto(BASE + '?capture=1#basin/towel-song', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction("window.__lidoReady === true", null, { timeout: 60000 });
  await page.waitForTimeout(900);
  metrics.deepLink = await page.evaluate(() => ({ hash: location.hash, view: window.__lido?.view, pressed: [...document.querySelectorAll('[data-view]')].map((b) => [b.dataset.view, b.getAttribute('aria-pressed')]), active: document.querySelector('[data-view][aria-pressed="true"]')?.dataset.view }));
  await ctx.close();
  const nojs = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const p2 = await nojs.newPage();
  await p2.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  metrics.noJs = await p2.evaluate(() => ({
    fallbackDisplay: getComputedStyle(document.querySelector('.basin-fallback')).display,
    stageDisplay: getComputedStyle(document.querySelector('.basin-stage')).display,
    heading: document.querySelector('#basin-title').textContent.trim().replace(/\s+/g, ' '),
    workCards: document.querySelectorAll('.work-card').length,
    fallbackImgVisible: getComputedStyle(document.querySelector('.basin-fallback img')).display !== 'none',
  })).catch(() => ({ note: 'javaScriptEnabled:false context evaluate unavailable' }));
  await nojs.close();
}

/* ── 5 · bundle + image budget summary ────────────────────────────────── */
try {
  metrics.bundles = JSON.parse(fs.readFileSync(path.join(EV, 'build-metrics.json'), 'utf8'));
} catch {}
const imgSizes = {};
for (const f of fs.readdirSync(path.join(PROTO, 'assets/img'))) {
  const st = fs.statSync(path.join(PROTO, 'assets/img', f));
  imgSizes[f] = { bytes: st.size, kb: +(st.size / 1024).toFixed(1) };
}
metrics.images = imgSizes;
for (const k of Object.keys(metrics.console)) metrics.console[k + 'ErrorCount'] = metrics.console[k].length;

fs.writeFileSync(path.join(EV, 'qa-metrics.json'), JSON.stringify(metrics, null, 2));
console.log(JSON.stringify({
  console: Object.fromEntries(Object.keys(metrics.console).filter((k) => !k.endsWith('ErrorCount')).map((k) => [k, metrics.console[k]])),
  pageHeight: metrics.pages.desktop?.pageHeight,
  canvasRect: metrics.pages.desktop?.canvasRect,
  count: metrics.pages.desktop?.count,
  text: metrics.text && { count: metrics.text.count, words: metrics.text.words, uppercase: metrics.text.uppercaseStyled, under14: metrics.text.under14, cutVisible: metrics.text.cutWordsVisible, cutSource: metrics.text.cutWordsSource, minFont: metrics.text.minFontSize },
  fps: metrics.fps,
  mobileFps: metrics.mobile?.fps,
  mobile: { ...metrics.mobile, fps: undefined, lcp: undefined },
  keyboard: metrics.keyboard,
  hint: metrics.hint,
  deepLink: metrics.deepLink,
  noJs: metrics.noJs,
  fallback: metrics.fallback,
  views: Object.fromEntries(Object.entries(metrics.views || {}).map(([k, v]) => [k, { lidoView: v.lidoView, live: v.live, hash: v.hash, cam: v.cam }])),
  zoomCollision: metrics.zoomCollision,
  dragOrbit: metrics.dragOrbit,
  images: metrics.images,
}, null, 1));
await browser.close();
