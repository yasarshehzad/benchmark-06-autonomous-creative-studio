import * as THREE from 'three';
import { createProtoA, PROTO_A_META } from './scenes/protoA.js';
import { createProtoB, PROTO_B_META } from './scenes/protoB.js';
import { createProtoC, PROTO_C_META } from './scenes/protoC.js';
import { createHero, HERO_META } from './scenes/hero.js';
import { loadControl } from './stageb/config.js';
import { createHeroB } from './stageb/hero.js';
import { createVerticalB } from './stageb/vertical.js';
import { createCut6B } from './stageb/cut6.js';
import { createKvBlueHour, createKvFlutes, createKvEclipse } from './stageb/keyvisuals.js';
import { clamp } from './core.js';

const params = new URLSearchParams(location.search);
const sceneId = params.get('scene') || 'hero-free';
const capture = params.get('capture') === '1';
const W = parseInt(params.get('w') || '1280', 10);
const H = parseInt(params.get('h') || '720', 10);

const META = {
  'proto-a': PROTO_A_META, 'proto-b': PROTO_B_META, 'proto-c': PROTO_C_META, 'hero': HERO_META,
  'hero-free': { id: 'hero-free', title: 'ORLA — The Last Light (hero, typography-free master)', duration: 28.5, fps: 24 },
  'hero-branded': { id: 'hero-branded', title: 'ORLA — The Last Light (hero, branded master)', duration: 28.5, fps: 24 },
  'vertical': { id: 'vertical', title: 'ORLA — Bitter, beautifully. (vertical 9:16)', duration: 14.0, fps: 24 },
  'cut6': { id: 'cut6', title: 'ORLA — 6 s cutdown', duration: 6.0, fps: 24 },
  'kv-bluehour-16x9': { id: 'kv-bluehour-16x9', title: 'ORLA KV — Blue Hour 16:9', duration: 1, fps: 24 },
  'kv-bluehour-4x5': { id: 'kv-bluehour-4x5', title: 'ORLA KV — Blue Hour 4:5', duration: 1, fps: 24 },
  'kv-flutes': { id: 'kv-flutes', title: 'ORLA KV — Flutes 4:5', duration: 1, fps: 24 },
  'kv-eclipse': { id: 'kv-eclipse', title: 'ORLA KV — Eclipse 2:3', duration: 1, fps: 24 },
};
const STAGE_B_IDS = new Set(['hero-free', 'hero-branded', 'vertical', 'cut6', 'kv-bluehour-16x9', 'kv-bluehour-4x5', 'kv-flutes', 'kv-eclipse']);

async function boot() {
  // Make sure brand fonts are decoded before any label/cap textures are painted.
  const faces = [
    '600 120px "Fraunces Variable"', 'italic 430 32px "Fraunces Variable"', '560 120px "Fraunces Variable"', '430 32px "Fraunces Variable"',
    '600 24px "Hanken Grotesk"', '500 24px "Hanken Grotesk"', '650 24px "Hanken Grotesk"',
  ];
  await Promise.all(faces.map(f => document.fonts.load(f, 'ORLA Aperitivo Bitter orange rhubarb sea salt The last light, poured. Bitter, beautifully.')));
  await document.fonts.ready;

  const out = document.getElementById('out');
  out.width = W; out.height = H;
  const ctx = out.getContext('2d', { alpha: false });
  const glCanvas = document.createElement('canvas');
  glCanvas.width = W; glCanvas.height = H;

  const alphaScene = false;
  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas, antialias: true, alpha: alphaScene, premultipliedAlpha: false,
    preserveDrawingBuffer: true, powerPreference: 'high-performance', stencil: false,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = false;
  renderer.transmissionResolutionScale = parseFloat(params.get('trs') || '0.9');
  renderer.setClearColor(0x000000, alphaScene ? 0 : 1);

  let def, meta, control = null;
  if (STAGE_B_IDS.has(sceneId)) {
    control = await loadControl();
    renderer.toneMappingExposure = control.theme.exposure ?? 1.0;
    const base = { renderer, width: W, height: H, THREE, theme: control.theme, copy: control.copy, timeline: control.timeline };
    if (sceneId === 'hero-free') def = createHeroB({ ...base, mode: 'free' });
    else if (sceneId === 'hero-branded') def = createHeroB({ ...base, mode: 'branded' });
    else if (sceneId === 'vertical') def = createVerticalB(base);
    else if (sceneId === 'cut6') def = createCut6B(base);
    else if (sceneId === 'kv-bluehour-16x9' || sceneId === 'kv-bluehour-4x5') def = createKvBlueHour(base);
    else if (sceneId === 'kv-flutes') def = createKvFlutes(base);
    else if (sceneId === 'kv-eclipse') def = createKvEclipse(base);
  } else {
    const factory = { 'proto-a': createProtoA, 'proto-b': createProtoB, 'proto-c': createProtoC, 'hero': createHero }[sceneId];
    if (!factory) throw new Error('Unknown scene: ' + sceneId);
    def = factory({ renderer, width: W, height: H, THREE });
  }
  meta = META[sceneId];
  const duration = def.duration ?? meta.duration;
  const fps = def.fps ?? meta.fps;

  function renderAt(t, options = {}) {
    const tt = clamp(t, 0, duration);
    def.update(tt);
    if (def.drawBackground) def.drawBackground(ctx, tt, W, H);
    if (def.composer) {
      def.composer.render();
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(glCanvas, 0, 0, W, H);
    } else {
      renderer.render(def.scene, def.camera);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, W, H);
      if (def.drawBackground) def.drawBackground(ctx, tt, W, H);
      else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
      ctx.drawImage(glCanvas, 0, 0, W, H);
    }
    if (def.drawOverlay) def.drawOverlay(ctx, tt, W, H, glCanvas);
    if (def.drawPost2D) def.drawPost2D(ctx, tt, W, H);
    if (options.encode === false) return null;
    const format = options.format || 'image/jpeg';
    return out.toDataURL(format, options.quality ?? 0.95);
  }

  // First warm-up render (compiles shaders, creates transmission targets)
  try { renderAt(0, { encode: false }); } catch (e) { console.error('warmup failed', e); }

  const api = {
    ready: true, scene: sceneId, meta, duration, fps, width: W, height: H,
    controlSource: control?.source || null,
    renderAt,
    renderStill(t, format = 'image/png', quality = 0.96) {
      renderAt(t, { encode: false });
      return out.toDataURL(format, quality);
    },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, programs: renderer.info.programs?.length }),
  };
  window.__MOTION = api;

  // Realtime preview loop when not capturing
  if (!capture) {
    let start = performance.now();
    let paused = false, current = 0;
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') { paused = !paused; e.preventDefault(); }
      if (e.code === 'ArrowRight') { start = performance.now() - ((current + 1 / fps) % duration) * 1000; }
    });
    const tick = () => {
      if (!paused) current = ((performance.now() - start) / 1000) % duration;
      renderAt(current, { encode: false });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  document.documentElement.dataset.ready = '1';
}

boot().catch(err => {
  console.error('BOOT ERROR', err);
  const el = document.createElement('pre');
  el.style.cssText = 'color:#fff;background:#300;padding:16px;position:fixed;inset:0;z-index:99;white-space:pre-wrap;font:14px monospace';
  el.textContent = 'BOOT ERROR\n' + (err?.stack || err);
  document.body.appendChild(el);
  window.__MOTION = { ready: false, error: String(err?.stack || err) };
});
