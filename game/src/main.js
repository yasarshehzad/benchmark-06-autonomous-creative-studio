// Fenlight — Three lost lights. One sleeping bell.
// Stage B build: midnight value structure, merged static geometry, runtime copy/tuning/theme, pickup + bell choreography.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FenAudio } from './audio.js';
import './style.css';

const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const deg = (d) => (d * Math.PI) / 180;
const TAU = Math.PI * 2;
const _params = new URLSearchParams(location.search);
const isTuneMode = _params.has('tune');
const forceFallback = _params.has('fallback');

const canvas = $('#scene');
const isCoarse = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isCoarse) document.body.classList.add('coarse');

const audio = new FenAudio();
const GY = 0.45;

// ---------------------------------------------------------------- embedded fallbacks (used only if fetch fails)
const FALLBACK_COPY = {
  title: { wordmark: 'Fenlight', tagline: 'Three lost lights. One sleeping bell.', cta: 'Enter the fen', foot: 'Best with sound' },
  loading: { wordmark: 'Fenlight', phases: ['Kindling the wicks…', 'Raising the belfry…', 'Waking the willows…', 'Filling the lanterns…'] },
  objectives: { find: 'Find the three lost lights', ring: 'Ring the belfry bell', awake: 'The fen is awake' },
  prompts: { pell: 'Talk to Old Pell', ember: 'Take the ember', moth: 'Take the moth light', moss: 'Take the moss light', bell: 'Ring the bell' },
  verbs: { pell: 'Talk', ember: 'Take', moth: 'Take', moss: 'Take', bell: 'Ring', idle: 'Interact' },
  hints: [['WASD', 'move'], ['Drag', 'look'], ['E', 'interact']],
  speaker: 'Old Pell',
  speech: {
    welcome: 'Evening, little wick. The bell has lost its three lights. Bring them home and the whole fen will wake.',
    intro: 'Three lights are lost: an ember in the reeds, a moth at the rise, and a moss-light by the moonwell. Follow the beams — they will not hide from you.',
    one: 'One light hums in your lantern. Two still wander the marsh — look for the coloured beams beyond the boardwalks.',
    two: 'Two lights carried, one still out there. You are nearly home, little wick.',
    all: 'All three! Now carry them to the belfry steps and wake the old bell. Ring it true, little wick.',
    done: 'Hear that? The whole fen is singing now. Stay as long as you like.',
  },
  complete: { title: 'The fen is awake.', copy: 'Every lantern in the marsh remembers its light.', timeTemplate: 'You woke it in {time}.', primary: 'Wander the fen', secondary: 'Play again' },
  aria: { canvas: 'Fenlight game view', mute: 'Mute sound', unmute: 'Unmute sound', interact: 'Interact', pips: 'Lost lights: {n} of 3' },
  fallback: { wordmark: 'Fenlight', title: 'The fen cannot draw here.', copy: 'This fable needs WebGL, which is switched off or unavailable in this browser. Turn on hardware acceleration or open the page in a current browser to wake the belfry.', noscript: 'Fenlight needs JavaScript and WebGL to run.' },
};
const FALLBACK_TUNING = {
  lighting: {
    exposure: 1.2,
    moon: { color: '#cfe3ff', intensity: 1.35, pos: [1.2, 12.7, -36.6] },
    hemi: { sky: '#1c3550', ground: '#0b1a14', intensity: 0.6 },
    rim: { color: '#ffb070', intensity: 1.15, pos: [9, 8, 4.5], target: [0, 5, -10.5] },
    nearWick: { color: '#a8d0e4', intensity: 0.9, distance: 6.0 },
    fog: { color: '#0d2229', density: 0.018 },
    bloom: { threshold: 0.85, strength: 0.3, radius: 0.45 },
    waking: { exposure: 0.12, moon: 0.06, hemi: 0.06, lantern: 1.4, waterWarm: 0.4, glow: 1.4 },
    sky: { zenith: '#08121f', horizon: '#173840', mid: '#0e2531', moonDisc: '#eef3df', moonHalo: '#9fc7c0', moonHaloAlpha: 0.25, moonDir: [0.0355, 0.3724, -0.927], moonRadius: 0.052, auroraBase: 0.14 },
    water: { base: '#05141a', reflection: '#2a5560', warm: '#6a4a2e', chop: 0.06, rippleSpeed: 1.0, moonStreak: 1.0, poolStrength: 0.62 },
  },
  camera: {
    fov: 50,
    title: { fov: 38, x: -10.5, y: 2.6, z: 17.0, tx: -7.85, ty: 7.9, tz: -10.5 },
    distance: 15.4, distanceMin: 6.0, distanceMax: 20.0,
    pitchMin: 12, pitchMax: 28, pitchDefault: 18, pitchDefaultCoarse: 24,
    lookHeight: 1.2, lookAhead: 1.2, dampingPos: 0.12, dampingLook: 0.08,
    vista: { radius: 14, pitch: 10, lookLift: 6.2, distanceBoost: 1.5 },
    cine: { radius: 26, radiusCoarse: 40, height: 10.5, heightCoarse: 13.5, targetY: 6.8, targetYCoarse: 7.6, fov: 46, angle: -0.5 },
  },
  player: { speed: 3.2, accel: 0.12, decel: 0.18, turn: 12 },
  timings: {
    introBlend: 1.7,
    pickup: { lift: 1.2, hitstop: 0.08, wisp: 1.6, sparks: 0.8 },
    bell: { pullback: 1.5, strike: 1.5, rings: 2.0, ripple: 2.5, aurora: 3.0, card: 6.5, embers: 7.0 },
    hudFadeAfter: 6.0, wanderHud: 4.5, pellPoint: 1.5,
  },
  particles: { fireflies: 300, firefliesWaking: 450, embers: 72, socketSparks: 14 },
  glow: {
    values: { glow_warm: 1.55, glow_lamp: 1.6, glowcap_gills: 1.0, glowcap_warm: 0.85, glow_mint: 1.25, glow_moonwater: 0.9, glow_moonstar: 1.35, glow_coral: 1.6, glow_ember: 1.45, glow_willowpod: 0.55, glow_willowteal: 0.5, glow_gold: 1.2, glow_lantern_coral: 0.1, glow_lantern_blue: 0.1, glow_lantern_gold: 0.1, glow_beacon: 0.02 },
    lit: { glow_lantern_coral: 2.2, glow_lantern_blue: 2.2, glow_lantern_gold: 2.2, glow_beacon: 2.4 },
    waking: 1.4,
  },
  materials: { colors: {}, kindColors: {}, roughness: {}, glowcapScale: 1.0, glowcapReedmereScale: 0.6 },
};

function isPlainObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
function deepMerge(base, over) {
  if (!isPlainObj(over)) return base;
  const out = Array.isArray(base) ? base.slice() : { ...base };
  for (const k of Object.keys(over)) {
    if (isPlainObj(over[k]) && isPlainObj(out[k])) out[k] = deepMerge(out[k], over[k]);
    else if (over[k] !== undefined) out[k] = over[k];
  }
  return out;
}
async function fetchJSON(url) {
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error(`${url} ${r.status}`);
  return r.json();
}

let copy = structuredClone(FALLBACK_COPY);
let T = structuredClone(FALLBACK_TUNING);
let textRefs = null;

function applyCopy() {
  const c = copy;
  document.title = `${c.title.wordmark} — ${c.title.tagline}`;
  const set = (sel, val) => { const el = $(sel); if (el) el.textContent = val; };
  set('#title-wordmark', c.title.wordmark);
  set('#title-tagline', c.title.tagline);
  set('#enter-label', c.title.cta);
  set('#title-foot', c.title.foot);
  set('.loading-wordmark', c.loading.wordmark);
  set('#fallback-wordmark', c.fallback.wordmark);
  set('#fallback-title', c.fallback.title);
  set('#fallback-copy', c.fallback.copy);
  set('.noscript', c.fallback.noscript);
  set('#complete-title', c.complete.title);
  set('#complete-copy', c.complete.copy);
  set('#wander-label', c.complete.primary);
  set('#again-label', c.complete.secondary);
  const hints = $('#hints');
  if (hints) {
    hints.textContent = '';
    (c.hints || []).forEach(([k, label]) => {
      const sp = document.createElement('span'); const kb = document.createElement('kbd'); kb.textContent = k;
      sp.appendChild(kb); sp.appendChild(document.createTextNode(' ' + label)); hints.appendChild(sp);
    });
  }
  const cv = $('#scene'); if (cv) cv.setAttribute('aria-label', c.aria.canvas);
  if (textRefs) textRefs.refresh();
}

async function loadRuntime() {
  try { const [c, t] = await Promise.all([fetchJSON('copy.json'), fetchJSON('tuning.json')]); copy = deepMerge(structuredClone(FALLBACK_COPY), c); T = deepMerge(structuredClone(FALLBACK_TUNING), t); }
  catch (e) { console.warn('Fenlight: using embedded copy/tuning', e?.message || e); }
}
await loadRuntime();
applyCopy();

// ---------------------------------------------------------------- world layout
const ISLETS = [
  { x: 0, z: 11.5, rx: 5.0, rz: 4.4 },
  { x: 0, z: -8, rx: 11.15, rz: 7.72 },
  { x: -18, z: -6, rx: 4.05, rz: 3.7 },
  { x: 17.5, z: 3.5, rx: 4.45, rz: 4.36 },
  { x: 2.8, z: -23.2, rx: 4.62, rz: 3.2 },
];
const BRIDGES = [
  { x: 0, z: 3.65, ry: 0, len: 1.2, half: 3.6, hw: 0.62 },
  { x: -12.2, z: -6.0, ry: Math.PI / 2, len: 0.85, half: 2.55, hw: 0.62 },
  { x: 10.85, z: -0.2, ry: 0.904, len: 1.294, half: 3.88, hw: 0.60 },
  { x: 2.8, z: -17.1, ry: 0, len: 1.05, half: 3.15, hw: 0.62 },
];
const PIER = { x0: -2.3, x1: 2.3, z0: 15.5, z1: 17.9 };
const OBSTACLES = [
  { x: 0, z: -10.5, r: 5.02 }, { x: -7.4, z: -10.4, r: 2.85 }, { x: 8.8, z: -9.0, r: 2.78 },
  { x: -19.5, z: -6.1, r: 2.38 }, { x: 2.8, z: -23.2, r: 2.62 }, { x: 17.8, z: 2.6, r: 1.98 },
  { x: 2.75, z: 10.9, r: 0.78 },
  { x: 3.35, z: 10.4, r: 0.42 }, { x: 2.5, z: -1.6, r: 0.42 }, { x: -4.6, z: -9.2, r: 0.42 },
  { x: 5.6, z: -12.2, r: 0.42 }, { x: -14.5, z: -4.5, r: 0.42 }, { x: 15.0, z: 6.6, r: 0.42 }, { x: -0.9, z: -21.4, r: 0.42 },
  { x: -3.25, z: 12.6, r: 0.72 }, { x: -9.7, z: -11.6, r: 0.75 }, { x: 8.2, z: -12.1, r: 0.72 },
  { x: 20.0, z: 5.6, r: 0.72 }, { x: 6.2, z: -24.3, r: 0.72 },
  { x: 3.55, z: 13.4, r: 1.12 }, { x: 1.7, z: 14.4, r: 0.95 }, { x: -9.4, z: -8.9, r: 1.05 },
  { x: 8.6, z: -11.2, r: 1.05 }, { x: -15.8, z: -3.8, r: 0.95 }, { x: -20.6, z: -8.2, r: 0.95 },
  { x: 19.6, z: 1.2, r: 0.95 }, { x: 5.4, z: -22.2, r: 0.95 }, { x: -1.4, z: -24.0, r: 0.95 },
];
const BELFRY_POS = { x: 0, z: -10.5 };
const BELL_POINT = { x: 0, z: -4.05 };
const PELL_POS = { x: 2.75, z: 10.9 };
const POSTS = [[3.35, 10.4, -0.4], [2.5, -1.6, 0.2], [-4.6, -9.2, 0.8], [5.6, -12.2, 1.4], [-14.5, -4.5, 0.4], [15.0, 6.6, 2.4], [-0.9, -21.4, 0.1]];
const CAPS = [[3.72, 13.3, 0.4, 0.72], [1.75, 14.55, 2.2, 0.6], [-9.4, -8.9, 1.0, 1.05], [8.6, -11.2, 2.4, 1.0],
  [-15.8, -3.8, 0.7, 0.95], [-20.6, -8.2, 2.6, 0.9], [19.6, 1.2, 1.4, 1.0], [5.4, -22.2, 1.9, 1.0], [-1.4, -24.0, 2.7, 0.92]];
const CAPS_REEDMERE = new Set([4, 5]);
const WILLOWS = [[-3.25, 12.6, 0.5, 1.06], [-9.7, -11.6, 1.1, 1.22], [8.2, -12.1, 2.2, 1.14], [20.0, 5.6, 1.8, 1.12], [6.2, -24.3, 0.4, 1.16]];
const REEDS = [[-4.9, 13.5, 0.3, 1.25], [4.6, 15.8, 1.4, 1.4], [-3.6, 16.3, 2.2, 1.3], [5.0, 12.2, 2.7, 1.15],
  [3.6, 17.4, 0.8, 1.2], [-3.5, 18.2, 1.9, 1.3], [-11.6, -11.8, 0.4, 1.4], [11.2, -10.6, 1.2, 1.35], [4.8, -2.8, 2.4, 1.15],
  [-11.9, -8.6, 0.9, 1.25], [-21.8, -7.2, 1.8, 1.45], [-21.4, -4.2, 2.5, 1.3], [-17.2, -9.5, 0.6, 1.35],
  [21.4, 3.0, 1.1, 1.4], [20.9, 1.0, 2.4, 1.25], [-1.5, -22.4, 0.2, 1.3], [6.4, -24.8, 1.5, 1.4], [0.5, -26.2, 2.8, 1.3]];
const SKIFFS = [[5.5, 0.02, 16.6, 0.65, 1.05], [-15.1, 0.02, -9.4, -0.5, 1.0], [-1.9, 0.02, -25.6, 2.2, 0.95]];

const LIGHTS = [
  { id: 'ember', pip: 'ember', color: 0xff6236, hex: '#ff6236', pos: new THREE.Vector3(-16.95, 1.62, -6.05), target: new THREE.Vector3(1.16, 5.18, -6.36), dynamic: 'glow_lantern_coral', station: [-17.6, 2.3, -6.05] },
  { id: 'moth', pip: 'moth', color: 0x8cd0ff, hex: '#8cd0ff', pos: new THREE.Vector3(16.35, 1.62, 4.75), target: new THREE.Vector3(0.0, 5.32, -6.28), dynamic: 'glow_lantern_blue', station: [16.8, 2.6, 4.0] },
  { id: 'moss', pip: 'moss', color: 0xffe07a, hex: '#ffe07a', pos: new THREE.Vector3(2.8, 1.62, -21.2), target: new THREE.Vector3(-1.16, 5.18, -6.36), dynamic: 'glow_lantern_gold', station: [2.8, 2.4, -21.6] },
];

// ---------------------------------------------------------------- WebGL fallback
function showFallback(reason) {
  try {
    for (const id of ['#loading', '#title', '#hud', '#hints', '#sound-toggle', '#prompt', '#speech', '#touch-ui', '#complete']) {
      const el = $(id); if (el) el.classList.add('hidden');
    }
    const fb = $('#fallback'); fb.classList.remove('hidden'); fb.style.opacity = '1'; fb.style.visibility = 'visible'; fb.style.pointerEvents = 'auto';
    console.warn('Fenlight fallback:', reason || 'WebGL unavailable');
  } catch (e) { /* noop */ }
}
function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2')) || !!(c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch (e) { return false; }
}

if (forceFallback) showFallback('forced by ?fallback=1');
else if (!hasWebGL()) showFallback('no webgl');
else boot().catch((err) => { console.error(err); showFallback(err?.message || 'boot error'); });

// ================================================================ BOOT
async function boot() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !isCoarse, powerPreference: 'high-performance', alpha: false, stencil: false });
  } catch (e) { showFallback('renderer creation failed'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarse ? 2.0 : 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = T.lighting.exposure;
  renderer.info.autoReset = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); showFallback('context lost'); });

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(T.lighting.fog.color, T.lighting.fog.density);
  const camera = new THREE.PerspectiveCamera(T.camera.fov, window.innerWidth / window.innerHeight, 0.1, 460);
  camera.position.set(T.camera.title.x, T.camera.title.y, T.camera.title.z);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), T.lighting.bloom.strength, T.lighting.bloom.radius, T.lighting.bloom.threshold);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  composer.setPixelRatio(renderer.getPixelRatio());

  // ---------------- lights ----------------
  const hemi = new THREE.HemisphereLight(T.lighting.hemi.sky, T.lighting.hemi.ground, T.lighting.hemi.intensity);
  scene.add(hemi);
  const moonLight = new THREE.DirectionalLight(T.lighting.moon.color, T.lighting.moon.intensity);
  moonLight.target.position.set(0, 0, -5);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.camera.left = -27; moonLight.shadow.camera.right = 27;
  moonLight.shadow.camera.top = 27; moonLight.shadow.camera.bottom = -27;
  moonLight.shadow.camera.near = 2; moonLight.shadow.camera.far = 90;
  moonLight.shadow.bias = -0.0008; moonLight.shadow.normalBias = 0.04;
  scene.add(moonLight); scene.add(moonLight.target);
  const rimLight = new THREE.DirectionalLight(T.lighting.rim.color, T.lighting.rim.intensity);
  rimLight.target.position.set(...T.lighting.rim.target);
  scene.add(rimLight); scene.add(rimLight.target);

  const setCol = (u, hex) => { if (u && u.value && u.value.set) u.value.set(hex); };
  const skyU = {
    uTime: { value: 0 }, uAwake: { value: 0 },
    uZen: { value: new THREE.Color(T.lighting.sky.zenith) }, uHor: { value: new THREE.Color(T.lighting.sky.horizon) },
    uMid: { value: new THREE.Color(T.lighting.sky.mid) }, uFog: { value: new THREE.Color(T.lighting.fog.color) },
    uMoonDisc: { value: new THREE.Color(T.lighting.sky.moonDisc) }, uMoonHalo: { value: new THREE.Color(T.lighting.sky.moonHalo) },
    uMoonDir: { value: new THREE.Vector3(...T.lighting.sky.moonDir).normalize() }, uMoonR: { value: T.lighting.sky.moonRadius },
    uHaloA: { value: T.lighting.sky.moonHaloAlpha }, uAurBase: { value: T.lighting.sky.auroraBase },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime, uAwake, uMoonR, uHaloA, uAurBase; uniform vec3 uZen, uHor, uMid, uFog, uMoonDisc, uMoonHalo, uMoonDir;
      varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        float hc = max(h, 0.0);
        vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.16, hc));
        col = mix(col, uZen, smoothstep(0.10, 0.62, hc));
        col = mix(col, uFog, smoothstep(0.0, -0.05, h));
        // stars
        float az = atan(d.x, -d.z + 0.0001);
        float el = asin(clamp(d.y, -1.0, 1.0));
        vec2 suv = vec2(az, el);
        vec2 grid = suv * vec2(78.0, 46.0);
        vec2 id = floor(grid); vec2 f = fract(grid) - 0.5;
        float rnd = hash(id);
        vec2 off = (vec2(hash(id + 1.3), hash(id + 2.7)) - 0.5) * 0.5;
        float star = step(0.962, rnd) * smoothstep(0.085, 0.0, length(f + off));
        float tw = 0.6 + 0.4 * sin(uTime * (1.2 + rnd * 2.6) + rnd * 40.0);
        vec3 starCol = mix(vec3(0.72, 0.86, 1.0), vec3(1.0, 0.9, 0.74), hash(id + 5.1));
        col += starCol * star * tw * smoothstep(0.10, 0.42, hc) * (1.25 + 0.25 * uAwake) * (1.0 - 0.5 * uAwake);
        // moon: crisp disc + layered halo
        float ang = acos(clamp(dot(d, uMoonDir), -1.0, 1.0));
        float disc = smoothstep(uMoonR, uMoonR * 0.93, ang);
        float halo = exp(-ang * 5.2) * 0.22 + exp(-pow(ang / (uMoonR * 2.6), 1.5)) * 0.38 + exp(-ang * ang * 90.0) * 0.4;
        col += uMoonHalo * halo * (uHaloA * 3.0);
        float maria = 0.86 + 0.14 * vnoise(d.xy * 190.0 + 4.0) * vnoise(d.zy * 260.0);
        vec3 moonCol = uMoonDisc * (maria * 1.22);
        col = mix(col, moonCol, disc);
        // aurora ribbons (sharp lower edges, two bands)
        float nmask = smoothstep(0.05, -0.35, d.z) * smoothstep(0.78, 0.30, hc);
        float drift = uTime * 0.045;
        float c1 = 0.30 + 0.075 * sin(az * 2.3 + drift * 1.4) + 0.028 * sin(az * 5.7 - drift * 2.2 + 1.2);
        float th1 = 0.085 + 0.03 * sin(az * 3.3 + drift);
        float b1 = smoothstep(c1 - 0.010, c1 + 0.014, hc) * smoothstep(c1 + th1, c1 + 0.02, hc);
        float c2 = 0.155 + 0.05 * sin(az * 3.4 - drift * 1.1 + 1.7);
        float th2 = 0.05 + 0.02 * sin(az * 4.4 + 2.0);
        float b2 = smoothstep(c2 - 0.008, c2 + 0.012, hc) * smoothstep(c2 + th2, c2 + 0.016, hc);
        float rays1 = 0.42 + 0.58 * pow(0.5 + 0.5 * sin(az * 54.0 + 3.2 * sin(az * 6.0 + uTime * 0.3) + uTime * 0.6), 1.35);
        float rays2 = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(az * 41.0 - uTime * 0.42 + 1.7), 1.3);
        vec3 aur1 = mix(vec3(0.22, 0.92, 0.66), vec3(0.34, 0.42, 1.0), smoothstep(-0.55, 0.35, sin(az * 2.7 + uTime * 0.05 + 0.9)));
        vec3 aur2 = mix(vec3(0.34, 0.42, 1.0), vec3(0.22, 0.92, 0.66), smoothstep(-0.4, 0.5, sin(az * 3.1 - uTime * 0.04 + 1.1)));
        float aAmt = uAurBase + (1.0 - uAurBase) * uAwake;
        float lift = 0.5 + 0.55 * uAwake;
        col += aur1 * b1 * rays1 * nmask * aAmt * lift;
        col += aur2 * b2 * rays2 * nmask * aAmt * (0.45 + 0.3 * uAwake);
        // low horizon glow
        col += vec3(0.04, 0.085, 0.09) * exp(-hc * 18.0) * (0.55 + 0.3 * uAwake);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 48, 28), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // ---------------- water ----------------
  const POOL_POS = [
    [0, 16.4], [0, -5.0], [-6.6, -4.8], [8.0, -5.2], [-17.5, -6.05], [16.8, 4.1], [2.8, -21.6],
    [3.35, 10.4], [2.5, -1.6], [-4.6, -9.2], [5.6, -12.2], [-14.5, -4.5], [15.0, 6.6], [-0.9, -21.4],
    [0, 3.65], [-12.2, -6.0], [10.85, -0.2], [2.8, -17.1],
  ].map(([x, z]) => new THREE.Vector3(x, 0, z));
  const POOL_COL = [
    [1.0, 0.56, 0.24], [1.0, 0.68, 0.32], [1.0, 0.54, 0.24], [1.0, 0.54, 0.24], [1.0, 0.3, 0.16], [0.4, 0.66, 1.0], [1.0, 0.82, 0.36],
    [1.0, 0.56, 0.24], [1.0, 0.56, 0.24], [1.0, 0.56, 0.24], [1.0, 0.56, 0.24], [1.0, 0.56, 0.24], [1.0, 0.56, 0.24], [1.0, 0.56, 0.24],
    [1.0, 0.56, 0.24], [1.0, 0.56, 0.24], [1.0, 0.56, 0.24], [1.0, 0.56, 0.24],
  ].map(v => new THREE.Vector3(...v));
  const POOL_AMT = [0.9, 0.7, 0.6, 0.6, 0.85, 0.85, 0.85, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.5, 0.5, 0.5, 0.5];
  const waterU = {
    uTime: { value: 0 }, uAwake: { value: 0 },
    uFogColor: { value: new THREE.Color(T.lighting.fog.color) }, uFogDensity: { value: T.lighting.fog.density },
    uBase: { value: new THREE.Color(T.lighting.water.base) }, uRefl: { value: new THREE.Color(T.lighting.water.reflection) },
    uWarm: { value: new THREE.Color(T.lighting.water.warm) }, uHor: { value: new THREE.Color(T.lighting.sky.horizon) },
    uMoonDir: { value: new THREE.Vector3(...T.lighting.sky.moonDir).normalize() }, uMoonCol: { value: new THREE.Color(T.lighting.sky.moonDisc) },
    uChop: { value: T.lighting.water.chop }, uStreak: { value: T.lighting.water.moonStreak }, uPool: { value: T.lighting.water.poolStrength },
    uGlowPos: { value: POOL_POS }, uGlowCol: { value: POOL_COL }, uGlowAmt: { value: POOL_AMT }, uTimeScale: { value: T.lighting.water.rippleSpeed },
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterU, fog: false,
    vertexShader: `
      uniform float uTime; varying vec3 vW;
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        wp.y += sin(wp.x * 0.31 + uTime * 0.55) * 0.022 + sin(wp.z * 0.27 - uTime * 0.42) * 0.02;
        vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime, uTimeScale, uFogDensity, uAwake, uChop, uStreak, uPool;
      uniform vec3 uFogColor, uBase, uRefl, uWarm, uHor, uMoonDir, uMoonCol;
      uniform vec3 uGlowPos[18]; uniform vec3 uGlowCol[18]; uniform float uGlowAmt[18];
      varying vec3 vW;
      float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y); }
      float swell(vec2 p, float t){
        vec2 p1 = p * 0.21 + vec2(t * 0.026, t * 0.017);
        vec2 p2 = mat2(0.82, -0.57, 0.57, 0.82) * p * 0.47 + vec2(-t * 0.038, t * 0.029);
        return vnoise(p1) * 0.62 + vnoise(p2) * 0.38;
      }
      void main(){
        float t = uTime * uTimeScale;
        vec2 p = vW.xz;
        float e = 0.16;
        float h0 = swell(p, t), hx = swell(p + vec2(e, 0.0), t), hz = swell(p + vec2(0.0, e), t);
        vec2 grad = vec2(hx - h0, hz - h0) / e;
        vec3 N = normalize(vec3(-grad.x * uChop * 6.0, 1.0, -grad.y * uChop * 6.0));
        vec3 V = normalize(cameraPosition - vW);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fres = pow(1.0 - ndv, 5.0);
        float grazing = smoothstep(0.03, 0.55, 1.0 - ndv);
        // near-black mirror body
        vec3 col = uBase * (0.82 + 0.36 * h0);
        col = mix(col, uBase * 1.35, smoothstep(0.3, 1.0, 1.0 - ndv) * 0.5);
        // sky reflection only at grazing angles
        vec3 skyRef = mix(uHor * 0.55, uRefl, 0.62);
        col = mix(col, skyRef, clamp(fres * 0.62 + grazing * 0.16, 0.0, 0.72));
        // warm waking tint
        col += uWarm * uAwake * (0.05 + 0.10 * fres);
        // moon streak: broken column of glints toward the moon azimuth
        vec3 R = reflect(-V, N);
        float s = max(dot(R, uMoonDir), 0.0);
        vec2 toCam = normalize(cameraPosition.xz - p);
        float azAlign = max(dot(toCam, normalize(uMoonDir.xz)), 0.0);
        float colMask = smoothstep(0.972, 0.9985, azAlign);
        float spec = pow(s, 300.0) * 5.5 + pow(s, 36.0) * 0.42;
        float breakUp = smoothstep(0.40, 0.70, h0 + 0.3 * vnoise(p * 0.9 + t * 0.22)) * (0.4 + 0.6 * vnoise(p * 2.3 - t * 0.3));
        col += uMoonCol * spec * breakUp * colMask * uStreak;
        // lantern pools on the marsh surface
        for (int i = 0; i < 18; i++) {
          vec2 d = p - uGlowPos[i].xz;
          float d2 = dot(d, d);
          float pool = 1.0 / (1.0 + d2 * 0.52 + d2 * d2 * 0.19);
          float shimmer = 0.72 + 0.28 * sin(d.x * 3.3 + d.y * 2.7 + t * 1.9 + float(i) * 2.1) * (0.5 + h0);
          col += uGlowCol[i] * pool * shimmer * uGlowAmt[i] * uPool * (0.85 + 0.25 * uAwake);
        }
        float dcam = length(cameraPosition - vW);
        float f = 1.0 - exp(-(dcam * uFogDensity) * (dcam * uFogDensity));
        col = mix(col, uFogColor, clamp(f, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(320, 320, 96, 96), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0, -4); scene.add(water);

  // ---------------- textures ----------------
  function makeGlowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.22, 'rgba(255,255,255,0.72)');
    g.addColorStop(0.52, 'rgba(255,255,255,0.2)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
  }
  const glowTex = makeGlowTexture();
  function makeMistTexture() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 70, 4, 128, 70, 124);
    g.addColorStop(0, 'rgba(170,214,212,0.42)'); g.addColorStop(0.55, 'rgba(130,190,192,0.16)'); g.addColorStop(1, 'rgba(110,170,180,0)');
    x.save(); x.translate(128, 70); x.scale(1, 0.5); x.translate(-128, -70); x.fillStyle = g; x.fillRect(0, 0, 256, 140); x.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const mistTex = makeMistTexture();
  const mists = [];
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, opacity: 0.05 + Math.random() * 0.03, depthWrite: false, color: 0x5f9a9c }));
    const a = (i / 10) * TAU + Math.random() * 0.4;
    const r = 18 + Math.random() * 18;
    m.position.set(Math.cos(a) * r, 0.7 + Math.random() * 0.8, -6 + Math.sin(a) * r);
    const s = 12 + Math.random() * 9;
    m.scale.set(s, s * 0.3, 1);
    m.userData = { baseX: m.position.x, phase: Math.random() * TAU, speed: 0.1 + Math.random() * 0.12 };
    scene.add(m); mists.push(m);
  }

  // ---------------- load assets ----------------
  const ASSET_LIST = ['islet_start', 'islet_main', 'islet_reedmere', 'islet_mothrise', 'islet_moonwell', 'belfry', 'stilt_cottage', 'boardwalk', 'lantern_post', 'skiff', 'moonwell', 'ash_shrine', 'moth_armillary', 'glowcaps', 'lantern_willow', 'reeds', 'arrival_pier', 'wick', 'pell'];
  const loadFill = $('#load-fill'); const loadText = $('#load-text');
  const loader = new GLTFLoader();
  const assets = {};
  let loadedCount = 0;
  for (const name of ASSET_LIST) {
    try { assets[name] = await loader.loadAsync(`assets/models/${name}.glb`); }
    catch (e) { console.error('Asset failed', name, e); showFallback(`Could not load ${name}.glb`); return; }
    loadedCount++;
    if (loadFill) loadFill.style.width = `${Math.round((loadedCount / ASSET_LIST.length) * 100)}%`;
    if (loadText) { const ph = copy.loading.phases || FALLBACK_COPY.loading.phases; loadText.textContent = ph[Math.min(ph.length - 1, Math.floor((loadedCount / ASSET_LIST.length) * ph.length))]; }
  }

  // ---------------- materials + static merge ----------------
  const dynMats = new Map();   // base name → { mats:Set, value, target, base, lit }
  const staticGlow = [];       // { mat, base }
  const CAST_KINDS = new Set(['belfry', 'stilt_cottage']);
  const buckets = new Map();
  const matBase = (mat) => (mat.name || '__default');
  const stripSuffix = (n) => n.replace(/\.\d+$/, '');

  function tuneEnvMaterial(mat, name, kind, key) {
    const M = T.materials;
    const base = name === '__default' ? name : stripSuffix(name);
    if (M.colors[base]) mat.color.set(M.colors[base]);
    else if (M.colors[key]) mat.color.set(M.colors[key]);
    if (M.kindColors[key]) mat.color.set(M.kindColors[key]);
    if (M.roughness[base] !== undefined) mat.roughness = M.roughness[base];
    if (mat.emissive) {
      const ev = T.glow.values[base];
      if (ev !== undefined) {
        mat.emissiveIntensity = ev;
        if (base === 'glow_lantern_coral' || base === 'glow_lantern_blue' || base === 'glow_lantern_gold' || base === 'glow_beacon') {
          let dm = dynMats.get(base);
          if (!dm) { dm = { mats: new Set(), value: ev, target: ev, base: ev, lit: T.glow.lit[base] ?? 2.2 }; dynMats.set(base, dm); }
          dm.mats.add(mat); mat.emissiveIntensity = dm.value;
        } else if (base.startsWith('glow')) staticGlow.push({ mat, base: ev });
      }
    }
  }

  function geomFromMesh(o, worldM) {
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(worldM);
    return g;
  }
  function addToBucket(kind, mat, g) {
    const name = matBase(mat);
    const key = kind + '|' + name;
    let b = buckets.get(key);
    if (!b) { b = { kind, mat, name, geos: [] }; buckets.set(key, b); tuneEnvMaterial(b.mat, name, kind, key); }
    b.geos.push(g);
  }
  function mergeGeos(geos) {
    let total = 0;
    for (const g of geos) total += g.attributes.position.count;
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
    let off = 0;
    for (const g of geos) {
      const p = g.attributes.position.array, n = g.attributes.normal ? g.attributes.normal.array : null;
      pos.set(p.length === p.byteLength / 4 ? p : new Float32Array(p.buffer, p.byteOffset, p.length), off);
      if (n) nor.set(n.length === n.byteLength / 4 ? n : new Float32Array(n.buffer, n.byteOffset, n.length), off);
      off += g.attributes.position.count * 3;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.computeBoundingSphere(); out.computeBoundingBox();
    return out;
  }
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function placeStatic(kind, x, y, z, ry = 0, opts = {}) {
    const src = assets[kind].scene; src.updateMatrixWorld(true);
    const sc = opts.scale ?? 1;
    const M = new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(sc * (opts.sx ?? 1), sc * (opts.sy ?? 1), sc * (opts.sz ?? 1)));
    const tmp = new THREE.Matrix4();
    src.traverse((o) => { if (!o.isMesh) return; const mat = Array.isArray(o.material) ? o.material[0] : o.material; tmp.multiplyMatrices(M, o.matrixWorld); addToBucket(kind, mat, geomFromMesh(o, tmp)); });
  }

  // islets
  placeStatic('islet_start', 0, GY, 11.5);
  placeStatic('islet_main', 0, GY, -8);
  placeStatic('islet_reedmere', -18, GY, -6);
  placeStatic('islet_mothrise', 17.5, GY, 3.5);
  placeStatic('islet_moonwell', 2.8, GY, -23.2);
  // bridges + pier + shrines
  for (const b of BRIDGES) placeStatic('boardwalk', b.x, GY, b.z, b.ry, { sz: b.len });
  placeStatic('arrival_pier', 0, GY - 0.01, 15.15);
  placeStatic('moonwell', 2.8, GY, -23.2);
  placeStatic('ash_shrine', -19.5, GY, -6.1, Math.PI / 2);
  placeStatic('moth_armillary', 17.8, GY, 2.6, 0.35);
  // cottages
  placeStatic('stilt_cottage', -7.4, GY - 0.96, -10.4, 0.18);
  placeStatic('stilt_cottage', 8.9, GY - 0.96, -9.0, -0.55, { scale: 0.94 });
  // lantern posts, glowcaps, willows, reeds, skiffs
  for (const [x, z, r] of POSTS) placeStatic('lantern_post', x, GY, z, r);
  CAPS.forEach(([x, z, r, s], i) => {
    const k = CAPS_REEDMERE.has(i) ? T.materials.glowcapReedmereScale : T.materials.glowcapScale;
    placeStatic('glowcaps', x, GY, z, r, { scale: s * k });
  });
  for (const [x, z, r, s] of WILLOWS) placeStatic('lantern_willow', x, GY, z, r, { scale: s });
  for (const [x, z, r, s] of REEDS) placeStatic('reeds', x, -0.12, z, r, { scale: s });
  for (const [x, z, r, s, sc] of SKIFFS) placeStatic('skiff', x, 0.02, z, r, { scale: sc });

  // hero belfry: merge static parts, keep the bell as a swinging child
  let bellPivot = null;
  const bellParts = [];
  {
    const src = assets.belfry.scene; src.updateMatrixWorld(true);
    const M = new THREE.Matrix4().makeTranslation(0, GY, BELFRY_POS.z);
    const bellNode = src.getObjectByName('bell');
    const tmp = new THREE.Matrix4();
    src.traverse((o) => {
      if (!o.isMesh) return;
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      let p = o, inBell = false;
      while (p && p !== src) { if (p === bellNode) { inBell = true; break; } p = p.parent; }
      tmp.multiplyMatrices(M, o.matrixWorld);
      if (inBell) bellParts.push({ mat, g: geomFromMesh(o, tmp) });
      else addToBucket('belfry', mat, geomFromMesh(o, tmp));
    });
    bellPivot = new THREE.Group();
    bellPivot.position.set(0, GY + 5.12, BELFRY_POS.z); scene.add(bellPivot);
    const inv = new THREE.Matrix4().makeTranslation(0, GY + 5.12, BELFRY_POS.z).invert();
    const byMat = new Map();
    for (const bp of bellParts) { const k = matBase(bp.mat); if (!byMat.has(k)) byMat.set(k, { mat: bp.mat, geos: [] }); byMat.get(k).geos.push(bp.g); }
    for (const { mat, geos } of byMat.values()) {
      const mapped = geos.map((g) => { g.applyMatrix4(inv); return g; });
      const mesh = new THREE.Mesh(mergeGeos(mapped), mat);
      mapped.forEach((g) => g.dispose());
      mesh.castShadow = true; mesh.receiveShadow = true; bellPivot.add(mesh);
    }
  }

  let staticMeshes = 0;
  for (const b of buckets.values()) {
    const geo = mergeGeos(b.geos);
    b.geos.forEach((g) => g.dispose());
    const mesh = new THREE.Mesh(geo, b.mat);
    mesh.castShadow = CAST_KINDS.has(b.kind); mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    scene.add(mesh); staticMeshes++;
  }
  buckets.clear();

  // ---------------- dynamic point lights ----------------
  const pointLights = [];
  function addPoint(color, intensity, dist, x, y, z, flicker = 0.07) {
    const l = new THREE.PointLight(color, intensity, dist, 2.0);
    l.position.set(x, y, z); l.userData = { base: intensity, base0: intensity, phase: Math.random() * 10, flicker };
    scene.add(l); pointLights.push(l); return l;
  }
  const pierLight = addPoint(0xffb066, 5.5, 11, 0, 2.8, 16.4, 0.05);
  const porchLight = addPoint(0xffb866, 6.5, 13, 0, 3.4, -5.2, 0.05);
  const cot1Light = addPoint(0xffa85c, 4.0, 10, -6.6, 2.3, -4.6, 0.05);
  const cot2Light = addPoint(0xffa85c, 4.0, 10, 8.0, 2.3, -5.0, 0.05);
  const stationLights = LIGHTS.map((m) => addPoint(m.color, 3.4, 10, m.station[0], m.station[1], m.station[2], 0.09));
  const bellLight = addPoint(0xffc074, 0, 34, 0, 9.0, -10.5, 0.04);

  // ---------------- lantern ripple pools (additive ground decals) ----------------
  const poolGeo = new THREE.PlaneGeometry(1, 1);
  const pools = [];
  const poolSpecs = [
    { x: 0, z: -4.8, r: 4.4, col: 0xffb25c, light: porchLight, amt: 0.85 },
    { x: -6.8, z: -4.7, r: 3.8, col: 0xffb25c, light: cot1Light, amt: 0.7 },
    { x: 8.2, z: -5.2, r: 3.8, col: 0xffb25c, light: cot2Light, amt: 0.7 },
    { x: 0, z: 16.4, r: 4.2, col: 0xffb25c, light: pierLight, amt: 0.8 },
    { x: -17.5, z: -6.05, r: 4.0, col: 0xff6236, light: stationLights[0], amt: 0.85 },
    { x: 16.8, z: 4.1, r: 4.0, col: 0x8cd0ff, light: stationLights[1], amt: 0.85 },
    { x: 2.8, z: -21.6, r: 4.0, col: 0xffe07a, light: stationLights[2], amt: 0.85 },
    ...POSTS.map(([x, z]) => ({ x, z, r: 3.3, col: 0xffb25c, light: null, amt: 0.62 })),
    { x: 0, z: 3.65, r: 3.4, col: 0xffb25c, light: null, amt: 0.5 },
    { x: -12.2, z: -6.0, r: 3.4, col: 0xffb25c, light: null, amt: 0.5 },
    { x: 10.85, z: -0.2, r: 3.4, col: 0xffb25c, light: null, amt: 0.5 },
    { x: 2.8, z: -17.1, r: 3.4, col: 0xffb25c, light: null, amt: 0.5 },
  ];
  let poolsMaxDist = 1;
  for (const sp of poolSpecs) {
    const mat = new THREE.MeshBasicMaterial({ map: glowTex, color: sp.col, transparent: true, opacity: sp.amt * 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = new THREE.Mesh(poolGeo, mat);
    m.rotation.x = -Math.PI / 2; m.position.set(sp.x, 0.045, sp.z); m.scale.setScalar(sp.r);
    m.renderOrder = 1; scene.add(m);
    const dist = Math.hypot(sp.x - BELFRY_POS.x, sp.z - BELFRY_POS.z);
    poolsMaxDist = Math.max(poolsMaxDist, dist);
    pools.push({ mesh: m, mat, color: new THREE.Color(sp.col), x: sp.x, z: sp.z, r: sp.r, light: sp.light, lightBase: sp.light ? sp.light.userData.base0 : 0, amt: sp.amt, dist, igniteAt: Infinity, ignited: false, lit: 0, flash: 0, pitch: 0.82 + ((sp.x * 7 + sp.z * 3) % 10 + 10) % 10 * 0.045 });
  }

  // ---------------- characters ----------------
  const wickGltf = assets.wick, pellGltf = assets.pell;
  const wickModel = wickGltf.scene;
  wickModel.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; } });
  const wickRoot = new THREE.Group(); wickRoot.add(wickModel); scene.add(wickRoot);
  const wickMixer = new THREE.AnimationMixer(wickModel);
  const wickActions = {};
  for (const clip of wickGltf.animations) { const a = wickMixer.clipAction(clip); wickActions[clip.name] = a; }
  const normName = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
  const findClip = (actions, cands) => { for (const cand of cands) for (const k of Object.keys(actions)) if (normName(k).includes(cand)) return k; return null; };
  const wickLiftKey = findClip(wickActions, ['liftlantern', 'lift']) || 'Interact';
  let wickAnim = 'Idle';
  if (wickActions.Idle) { wickActions.Idle.play(); wickActions.Idle.setEffectiveWeight(1); }
  const wickLight = new THREE.PointLight(0xffb168, 6.0, 8, 2.0);
  wickLight.position.set(-0.55, 1.75, 0.3); wickLight.userData = { base: 6.0, base0: 6.0, phase: 1.0, flicker: 0.1 };
  wickRoot.add(wickLight);
  const nearWickLight = new THREE.PointLight(T.lighting.nearWick.color, T.lighting.nearWick.intensity, T.lighting.nearWick.distance, 2.0);
  nearWickLight.position.set(0, 1.5, 0); wickRoot.add(nearWickLight);
  const wickHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc27a, transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending }));
  wickHalo.scale.set(1.0, 1.0, 1); wickHalo.position.set(-0.55, 1.8, 0.3); wickRoot.add(wickHalo);

  const pellModel = pellGltf.scene;
  pellModel.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; } });
  const pellRoot = new THREE.Group(); pellRoot.add(pellModel); scene.add(pellRoot);
  pellRoot.position.set(PELL_POS.x, GY, PELL_POS.z); pellRoot.rotation.y = -0.72;
  const pellMixer = new THREE.AnimationMixer(pellModel);
  const pellActions = {};
  for (const clip of pellGltf.animations) { const a = pellMixer.clipAction(clip); pellActions[clip.name] = a; }
  const pellPointKey = findClip(pellActions, ['point']);
  let pellAnim = 'Idle', pellLockT = 0, pellPointing = false, pellPointYaw = -0.72;
  if (pellActions.Idle) pellActions.Idle.play();
  const pellAura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x8ce8c8, transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending }));
  pellAura.scale.set(0.9, 0.9, 1); pellAura.position.set(-0.6, 2.8, 0.34); pellRoot.add(pellAura);

  // ---------------- floating lights (ember / moth / moss) ----------------
  const glowMat = (color, opacity = 0.85) => new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  const lightGroups = new Map();
  for (const m of LIGHTS) {
    const g = new THREE.Group(); g.position.copy(m.pos); scene.add(g);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 1), new THREE.MeshBasicMaterial({ color: m.color, toneMapped: false })); g.add(core);
    const halo = new THREE.Sprite(glowMat(m.color, 0.82)); halo.scale.set(1.5, 1.5, 1); g.add(halo);
    const halo2 = new THREE.Sprite(glowMat(m.color, 0.18)); halo2.scale.set(2.9, 2.9, 1); g.add(halo2);
    const rings = [];
    for (let k = 0; k < 2; k++) {
      const ringMat = new THREE.MeshBasicMaterial({ color: m.color, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36 + k * 0.15, 0.016, 6, 40), ringMat); g.add(ring); rings.push(ring);
    }
    // soft local light column: additive cylinder that fades out within 25 m of the camera and never tints the screen
    const beamMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(m.color) }, uTime: { value: 0 }, uFade: { value: 1 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uTime, uFade; varying vec2 vUv;
        void main(){
          float v = 1.0 - vUv.y;
          float fade = pow(v, 2.2) * smoothstep(0.0, 0.06, vUv.y) * 0.5;
          float core = smoothstep(0.25, 0.5, vUv.x) * smoothstep(0.75, 0.5, vUv.x);
          float shimmer = 0.82 + 0.18 * sin(uTime * 1.4 + vUv.y * 22.0);
          gl_FragColor = vec4(uColor * 1.25, fade * (0.25 + 0.75 * core) * 0.085 * shimmer * uFade);
        }`,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.42, 11, 20, 1, true), beamMat); beam.position.y = 5.5; beam.renderOrder = 2; g.add(beam);
    const ml = new THREE.PointLight(m.color, 3.2, 6.5, 2.0); ml.position.set(0, 0.2, 0); g.add(ml);
    g.userData = { color: m.color, hover: Math.random() * TAU, light: ml, halo, halo2, core, beam, beamMat, rings };
    lightGroups.set(m.id, g);
  }
  // three iron-ringed sockets above the belfry arch
  const belfryLamps = [];
  for (const m of LIGHTS) {
    const p = m.target;
    const mat = new THREE.MeshStandardMaterial({ color: 0x1b2a2c, emissive: new THREE.Color(m.color), emissiveIntensity: 0.02, roughness: 0.35, metalness: 0.2 });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), mat); orb.position.copy(p); scene.add(orb);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.03, 8, 24), new THREE.MeshStandardMaterial({ color: 0x2b3236, metalness: 0.7, roughness: 0.45 }));
    ring.position.copy(p); ring.rotation.x = Math.PI / 2; scene.add(ring);
    const halo = new THREE.Sprite(glowMat(m.color, 0.0)); halo.position.copy(p); halo.scale.set(1.8, 1.8, 1); scene.add(halo);
    const light = new THREE.PointLight(m.color, 0, 12, 2.0); light.position.copy(p); scene.add(light);
    belfryLamps.push({ orb, mat, halo, light, lit: 0, targetLit: 0, color: m.color });
  }
  // bell call marker
  const bellMarker = new THREE.Group(); bellMarker.position.set(BELL_POINT.x, 2.1, BELL_POINT.z + 0.25); bellMarker.visible = false; scene.add(bellMarker);
  const bmHalo = new THREE.Sprite(glowMat(0xffcf82, 0.85)); bmHalo.scale.set(2.3, 2.3, 1); bellMarker.add(bmHalo);
  const bmCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshBasicMaterial({ color: 0xffe2a8, toneMapped: false })); bellMarker.add(bmCore);
  const bmBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.32, 7.5, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xffcf82, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide, toneMapped: false }));
  bmBeam.position.y = 3.6; bellMarker.add(bmBeam);
  const bmRing = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.07, 64), new THREE.MeshBasicMaterial({ color: 0xffcf82, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  bmRing.rotation.x = -Math.PI / 2; bmRing.position.set(BELL_POINT.x, 0.05, BELL_POINT.z); bmRing.visible = false; scene.add(bmRing);

  // ---------------- fireflies (GPU points, 300 base + waking extras) ----------------
  const FF_MAX = 600;
  const ffPos = new Float32Array(FF_MAX * 3), ffPhase = new Float32Array(FF_MAX), ffSize = new Float32Array(FF_MAX), ffColA = new Float32Array(FF_MAX * 3), ffColB = new Float32Array(FF_MAX * 3), ffExtra = new Float32Array(FF_MAX);
  const ffCenters = [[0, 11.5, 4.6], [0, -6, 8.5], [-18, -6, 4.2], [17.5, 3.5, 4.5], [2.8, -23.2, 4.0], [-3.25, 12.6, 2.5], [-9.7, -11.6, 2.5], [8.2, -12.1, 2.5], [20.0, 5.6, 2.4], [6.2, -24.3, 2.4], [-19.5, -6.1, 2.6], [17.8, 2.6, 2.6]];
  const palA = [[0.62, 1.0, 0.74], [1.0, 0.84, 0.46], [0.5, 0.86, 1.0], [1.0, 0.6, 0.4]];
  const palB = [[0.37, 0.88, 0.69], [1.0, 0.84, 0.48], [0.48, 0.55, 1.0], [1.0, 0.9, 0.62]];
  for (let i = 0; i < FF_MAX; i++) {
    const c = ffCenters[i % ffCenters.length];
    const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * c[2];
    ffPos[i * 3] = c[0] + Math.cos(a) * r; ffPos[i * 3 + 1] = 0.7 + Math.random() * 3.8; ffPos[i * 3 + 2] = c[1] + Math.sin(a) * r;
    ffPhase[i] = Math.random() * 10; ffSize[i] = 1.0 + Math.random() * 1.25;
    const k = Math.floor(Math.random() * 4);
    ffColA.set(palA[k], i * 3); ffColB.set(palB[k], i * 3);
    ffExtra[i] = i < (T.particles.fireflies || 300) ? 0 : 1;
  }
  // reorder so waking extras are at the end of the draw range
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  ffGeo.setAttribute('aPhase', new THREE.BufferAttribute(ffPhase, 1));
  ffGeo.setAttribute('aSize', new THREE.BufferAttribute(ffSize, 1));
  ffGeo.setAttribute('aColA', new THREE.BufferAttribute(ffColA, 3));
  ffGeo.setAttribute('aColB', new THREE.BufferAttribute(ffColB, 3));
  const ffU = { uTime: { value: 0 }, uAwake: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uCount: { value: T.particles.fireflies }, uWakeCount: { value: T.particles.firefliesWaking } };
  const ffMat = new THREE.ShaderMaterial({
    uniforms: ffU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aPhase; attribute float aSize; attribute vec3 aColA; attribute vec3 aColB;
      uniform float uTime, uAwake, uPR, uCount, uWakeCount;
      varying vec3 vColor; varying float vAlpha;
      void main(){
        float idx = float(gl_VertexID);
        float isExtra = step(uCount - 0.5, idx);
        float gate = mix(1.0, smoothstep(0.0, 0.8, uAwake), isExtra) * step(idx, uWakeCount - 0.5);
        vec3 p = position;
        p.x += sin(uTime * 0.36 + aPhase * 6.28) * 0.7 + sin(uTime * 0.15 + aPhase * 12.0) * 0.35;
        p.y += sin(uTime * 0.5 + aPhase * 9.0) * 0.38;
        p.z += cos(uTime * 0.32 + aPhase * 5.0) * 0.7;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.5 + 0.5 * sin(uTime * (1.6 + aPhase * 0.3) + aPhase * 20.0);
        gl_PointSize = aSize * (0.85 + 0.35 * uAwake) * (0.55 + 0.45 * tw) * uPR * (100.0 / max(1.0, -mv.z)) * step(0.001, gate);
        vColor = mix(aColA, aColB, uAwake);
        vAlpha = (0.42 + 0.5 * tw) * (0.62 + 0.38 * uAwake) * gate;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vAlpha;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vColor * (0.75 + a * 1.5), a * vAlpha); }`,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat); fireflies.frustumCulled = false; scene.add(fireflies);

  // ---------------- waking embers: rising warm helix from the belfry ----------------
  const EMB_MAX = 120; const emberN = clamp(T.particles.embers || 72, 8, EMB_MAX);
  const emSeed = new Float32Array(EMB_MAX), emRad = new Float32Array(EMB_MAX), emSpd = new Float32Array(EMB_MAX), emPh = new Float32Array(EMB_MAX), emSize = new Float32Array(EMB_MAX);
  for (let i = 0; i < EMB_MAX; i++) {
    emSeed[i] = Math.random() * TAU; emRad[i] = 1.2 + Math.random() * 2.8; emSpd[i] = 0.55 + Math.random() * 0.75;
    emPh[i] = Math.random(); emSize[i] = 1.3 + Math.random() * 1.5;
  }
  const emGeo = new THREE.BufferGeometry();
  emGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(EMB_MAX * 3), 3));
  emGeo.setAttribute('aSeed', new THREE.BufferAttribute(emSeed, 1)); emGeo.setAttribute('aRadius', new THREE.BufferAttribute(emRad, 1));
  emGeo.setAttribute('aSpeed', new THREE.BufferAttribute(emSpd, 1)); emGeo.setAttribute('aPhase', new THREE.BufferAttribute(emPh, 1)); emGeo.setAttribute('aSize', new THREE.BufferAttribute(emSize, 1));
  emGeo.setDrawRange(0, emberN);
  const emU = { uT: { value: 0 }, uOrigin: { value: new THREE.Vector3(0, GY + 0.3, BELFRY_POS.z) }, uPR: { value: renderer.getPixelRatio() }, uOn: { value: 0 } };
  const emberMat = new THREE.ShaderMaterial({
    uniforms: emU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aSeed, aRadius, aSpeed, aPhase, aSize; uniform float uT, uPR, uOn; uniform vec3 uOrigin;
      varying float vA; varying vec3 vC;
      void main(){
        float life = fract(aPhase + uT * aSpeed * 0.125);
        float ang = aSeed + uT * (0.55 + aSpeed * 0.75) + life * 4.4;
        float r = aRadius * (0.5 + 0.6 * sin(life * 3.14159)) * (1.0 - 0.28 * life);
        vec3 p = uOrigin + vec3(cos(ang) * r, life * 16.5, sin(ang) * r * 0.85);
        p.x += sin(uT * 0.8 + aPhase * 24.0) * 0.3; p.z += cos(uT * 0.6 + aPhase * 18.0) * 0.3;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float fadeIn = smoothstep(0.0, 0.07, life); float fadeOut = smoothstep(1.0, 0.6, life);
        float flick = 0.7 + 0.3 * sin(uT * 9.0 + aPhase * 40.0);
        vA = fadeIn * fadeOut * flick * smoothstep(0.0, 0.25, uOn) * smoothstep(1.0, 0.6, life + (1.0 - uOn) * 0.0);
        vC = mix(vec3(1.0, 0.36, 0.14), vec3(1.0, 0.82, 0.46), smoothstep(0.08, 0.85, life));
        gl_PointSize = aSize * uPR * (0.65 + 0.5 * flick) * (175.0 / max(1.0, -mv.z)) * step(0.001, vA);
      }`,
    fragmentShader: `varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.02, d); gl_FragColor = vec4(vC * (1.0 + a * 1.6), a * a * vA * 0.95); }`,
  });
  const embers = new THREE.Points(emGeo, emberMat); embers.frustumCulled = false; embers.visible = false; scene.add(embers);

  // ---------------- runtime state ----------------
  const state = {
    mode: 'title', done: false, allCollected: false, started: false, elapsed: 0, runTime: 0,
    collected: { ember: false, moth: false, moss: false }, count: 0, pending: new Set(),
    interactTarget: null, promptKey: '', interactLock: 0, animLockT: 0, introT: 1, hitstop: 0,
    cineT: 0, completeShown: false, strikeFired: false, bellSwing: 0, ringing: false, wakeT: 0, strikeAt: 0,
    greetT: -1, hintsMoved: 0, interacted: false, hudHideAt: Infinity, wanderSayT: -1, emberT: 0, paused: false, pauseAt: null,
    speechHideAt: 0, muted: false,
  };
  const player = { x: 0, z: 13.1, y: GY, heading: Math.PI, vx: 0, vz: 0, speed: 0 };
  const camS = { yaw: 0, pitch: deg(T.camera.pitchDefault), dist: T.camera.distance, target: new THREE.Vector3(0, GY + 1.2, 13.1), look: new THREE.Vector3(), lead: new THREE.Vector3(), vista: 0, titleT: 0 };
  const lookAt = new THREE.Vector3(T.camera.title.tx, T.camera.title.ty, T.camera.title.tz);
  const introFromPos = new THREE.Vector3(), introFromLook = new THREE.Vector3();
  const cineFromPos = new THREE.Vector3(), cineFromLook = new THREE.Vector3();
  let introFromFov = T.camera.fov, cineFromFov = T.camera.fov;
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpV3 = new THREE.Vector3();

  // ---------------- UI wiring ----------------
  const hud = $('#hud'), hints = $('#hints'), soundBtn = $('#sound-toggle'), promptEl = $('#prompt'), promptLabel = $('#prompt-label');
  const speechEl = $('#speech'), speechText = $('#speech-text'), objectiveText = $('#objective-text'), pipsEl = $('#pips');
  const loadingEl = $('#loading'), titleEl = $('#title'), completeEl = $('#complete'), interactBtn = $('#interact-btn'), interactVerb = $('#interact-verb');
  const completeTime = $('#complete-time');

  function updateObjective() {
    if (state.done) objectiveText.textContent = copy.objectives.awake;
    else if (state.allCollected) objectiveText.textContent = copy.objectives.ring;
    else objectiveText.textContent = copy.objectives.find;
  }
  function refreshPipsAria() { pipsEl.setAttribute('aria-label', copy.aria.pips.replace('{n}', state.count)); }
  function refreshCopyTexts() {
    updateObjective();
    if (state.completeShown) completeTime.textContent = copy.complete.timeTemplate.replace('{time}', fmtTime(state.runTime));
    if (state.interactTarget) promptLabel.textContent = copy.prompts[state.interactTarget.key] || state.interactTarget.label;
    soundBtn.setAttribute('aria-label', state.muted ? copy.aria.unmute : copy.aria.mute);
    refreshPipsAria();
  }
  textRefs = { refresh: refreshCopyTexts };

  function say(text, duration = 6.0) {
    speechText.textContent = '';
    const sp = document.createElement('span'); sp.className = 'speech-name'; sp.textContent = copy.speaker;
    speechText.appendChild(sp); speechText.appendChild(document.createTextNode(text));
    speechEl.classList.remove('hidden'); state.speechHideAt = performance.now() + duration * 1000;
  }
  function hideSpeech() { speechEl.classList.add('hidden'); state.speechHideAt = 0; }

  soundBtn.addEventListener('click', () => {
    state.muted = !audio.muted; audio.setMuted(state.muted); soundBtn.classList.toggle('muted', state.muted);
    soundBtn.setAttribute('aria-label', state.muted ? copy.aria.unmute : copy.aria.mute);
  });
  $('#enter-btn').addEventListener('mouseenter', () => audio.clink());
  $('#enter-btn').addEventListener('click', async () => {
    if (state.mode !== 'title') return;
    await audio.start(); audio.clink();
    state.mode = 'playing'; state.started = true; state.runTime = 0; state.greetT = 1.7;
    titleEl.classList.add('hidden'); hud.classList.remove('hidden'); soundBtn.classList.remove('hidden');
    if (!isCoarse) hints.classList.remove('hidden');
    camS.yaw = 0; camS.pitch = deg(isCoarse ? T.camera.pitchDefaultCoarse : T.camera.pitchDefault); camS.dist = T.camera.distance; camS.lead.set(0, 0, 0);
    camS.target.set(player.x, GY + T.camera.lookHeight, player.z);
    introFromPos.copy(camera.position); introFromLook.copy(lookAt); introFromFov = camera.fov; state.introT = 0;
  });
  $('#wander-btn').addEventListener('click', () => {
    if (state.mode !== 'complete') return;
    state.mode = 'explore'; completeEl.classList.add('hidden');
    introFromPos.copy(camera.position); introFromLook.copy(lookAt); introFromFov = camera.fov; state.introT = 0;
    camS.yaw = 0; camS.pitch = deg(T.camera.pitchDefault); camS.dist = T.camera.distance; camS.lead.set(0, 0, 0);
    camS.target.set(player.x, GY + T.camera.lookHeight, player.z);
    hud.classList.remove('hidden'); state.hudHideAt = state.elapsed + T.timings.wanderHud; state.wanderSayT = 0.9;
    audio.clink();
  });
  $('#again-btn').addEventListener('click', () => { location.reload(); });

  // ---------------- character animation helpers ----------------
  function setWickAnim(name, once = false, fade = 0.18) {
    const next = wickActions[name]; if (!next) return false;
    if (wickAnim === name && !once && next.isRunning()) return true;
    const prev = wickActions[wickAnim];
    next.reset(); next.enabled = true; next.setEffectiveTimeScale(1); next.setEffectiveWeight(1);
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); next.clampWhenFinished = once;
    next.fadeIn(fade).play();
    if (prev && prev !== next) prev.fadeOut(fade);
    wickAnim = name; return true;
  }
  function restoreWickLocomotion() {
    if (state.mode === 'cinematic' || state.mode === 'complete') return;
    setWickAnim(player.speed > 0.35 ? 'Walk' : 'Idle', false, 0.18);
  }
  function pellPlay(name, once, fade = 0.18) {
    const next = pellActions[name]; if (!next) return false;
    if (pellAnim === name && !once && next.isRunning()) return true;
    const prev = pellActions[pellAnim];
    next.reset(); next.enabled = true; next.setEffectiveTimeScale(1); next.setEffectiveWeight(1);
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); next.clampWhenFinished = once;
    next.fadeIn(fade).play();
    if (prev && prev !== next) prev.fadeOut(fade);
    pellAnim = name; return true;
  }
  function pellTalk(point = false) {
    pellPointing = false;
    if (point && pellPointKey) {
      pellPlay(pellPointKey, true, 0.1); pellLockT = T.timings.pellPoint; pellPointing = true;
      // point the pole toward the nearest uncollected light
      let best = null, bd = 1e9;
      for (const m of LIGHTS) { if (state.collected[m.id] || state.pending.has(m.id)) continue; const d = Math.hypot(m.pos.x - PELL_POS.x, m.pos.z - PELL_POS.z); if (d < bd) { bd = d; best = m; } }
      if (best) pellPointYaw = Math.atan2(best.pos.x - PELL_POS.x, best.pos.z - PELL_POS.z);
    }
    else if (pellActions.Talk) { pellPlay('Talk', true, 0.1); pellLockT = 2.0; }
    else return;
    audio.pellClack(); audio.poleThunk();
  }

  // ---------------- wisps, sparks, rings ----------------
  const wisps = [], sparkBursts = [], rings = [];
  function launchWisp(m, idx, dur) {
    const off = tmpV.set(0.35, 2.25, 0.15).applyAxisAngle(new THREE.Vector3(0, 1, 0), player.heading);
    const start = new THREE.Vector3(player.x + off.x, GY + off.y, player.z + off.z);
    const mat = new THREE.MeshBasicMaterial({ color: m.color, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat); scene.add(mesh);
    const halo = new THREE.Sprite(glowMat(m.color, 0.95)); halo.scale.set(1.7, 1.7, 1); mesh.add(halo);
    const mid = start.clone().lerp(m.target, 0.5); mid.y += 5.8 + Math.random() * 1.4;
    mid.x += (idx === 0 ? 2.4 : idx === 1 ? -2.4 : 1.2); mid.z += idx === 2 ? 2.0 : 0;
    wisps.push({ mesh, halo, start, mid, end: m.target.clone(), t: 0, dur, mote: m, idx });
  }
  function updateWisps(dt) {
    for (let i = wisps.length - 1; i >= 0; i--) {
      const w = wisps[i]; w.t += dt / w.dur;
      const t = Math.min(1, w.t), e = t * t * (3 - 2 * t);
      tmpV.lerpVectors(w.start, w.mid, e); tmpV2.lerpVectors(w.mid, w.end, e); w.mesh.position.lerpVectors(tmpV, tmpV2, e);
      const s = 1.0 + Math.sin(t * Math.PI) * 0.75; w.halo.scale.set(1.7 * s, 1.7 * s, 1);
      w.mesh.position.x += Math.sin(t * 24 + w.idx * 2) * 0.16 * (1 - t) * Math.sin(t * Math.PI);
      if (t >= 1) {
        scene.remove(w.mesh); w.mesh.geometry.dispose(); w.mesh.material.dispose(); w.halo.material.dispose();
        igniteSocket(w.idx, w.mote);
        wisps.splice(i, 1);
      }
    }
  }
  function spawnSparks(pos, color, n = 14) {
    const N = Math.max(4, n); const p = new Float32Array(N * 3), v = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      p[i * 3] = pos.x; p[i * 3 + 1] = pos.y; p[i * 3 + 2] = pos.z;
      const a = Math.random() * TAU, el = (Math.random() - 0.2) * 1.6, sp = 1.2 + Math.random() * 2.2;
      v[i * 3] = Math.cos(a) * Math.cos(el) * sp; v[i * 3 + 1] = Math.sin(el) * sp + 0.8; v[i * 3 + 2] = Math.sin(a) * Math.cos(el) * sp;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const mat = new THREE.PointsMaterial({ size: 0.24, map: glowTex, color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
    sparkBursts.push({ pts, geo, vel: v, life: 0, dur: T.timings.pickup.sparks || 0.8 });
  }
  function updateSparks(dt) {
    for (let i = sparkBursts.length - 1; i >= 0; i--) {
      const s = sparkBursts[i]; s.life += dt; const N = s.vel.length / 3, pos = s.geo.attributes.position.array;
      for (let k = 0; k < N; k++) {
        const j = k * 3; s.vel[j + 1] -= 2.6 * dt;
        pos[j] += s.vel[j] * dt; pos[j + 1] += s.vel[j + 1] * dt; pos[j + 2] += s.vel[j + 2] * dt;
        s.vel[j] *= 1 - 1.2 * dt; s.vel[j + 2] *= 1 - 1.2 * dt;
      }
      s.geo.attributes.position.needsUpdate = true;
      const p = s.life / s.dur; s.pts.material.opacity = Math.pow(clamp(1 - p, 0, 1), 1.3);
      if (p >= 1) { scene.remove(s.pts); s.geo.dispose(); s.pts.material.dispose(); sparkBursts.splice(i, 1); }
    }
  }
  function spawnRings() {
    const cfg = [[0.0, 0xffd27a, 1.0, 0.07], [0.26, 0xa9f0cf, 0.9, 0.04], [0.52, 0x9cc8ff, 0.85, 0.04]];
    for (const [delay, color, k, thick] of cfg) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.0 + thick, 128), mat);
      mesh.rotation.x = -Math.PI / 2; mesh.position.set(BELFRY_POS.x, 0.09 + rings.length * 0.014, BELFRY_POS.z); mesh.scale.setScalar(1.5); mesh.visible = false; scene.add(mesh);
      rings.push({ mesh, mat, t: -delay, dur: T.timings.bell.rings || 2.0, k });
    }
  }

  // ---------------- pickup beats ----------------
  const pickups = [];
  function collectLight(m) {
    if (!m || state.collected[m.id] || state.pending.has(m.id)) return;
    state.pending.add(m.id);
    const idx = LIGHTS.indexOf(m);
    hideSpeech();
    const g = lightGroups.get(m.id); if (g) { scene.remove(g); g.visible = false; }
    const sl = stationLights[idx]; if (sl) sl.userData.base = sl.userData.base0 * 0.55;
    // face the light, lift the lantern
    player.heading = Math.atan2(m.pos.x - player.x, m.pos.z - player.z);
    player.vx = 0; player.vz = 0; player.speed = 0;
    const P = T.timings.pickup;
    setWickAnim(wickLiftKey, true, 0.1);
    state.animLockT = Math.max(state.animLockT, P.lift);
    state.interactLock = Math.max(state.interactLock, P.lift + P.hitstop + P.wisp + 0.1);
    state.hitstop = Math.max(state.hitstop, P.hitstop);
    pickups.push({ m, idx });
  }
  function updatePickups(dt) {
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      audio.chime(p.idx); audio.whoosh(T.timings.pickup.wisp);
      launchWisp(p.m, p.idx, T.timings.pickup.wisp);
      pickups.splice(i, 1);
    }
  }
  function igniteSocket(idx, m) {
    const lamp = belfryLamps[idx];
    if (lamp) { lamp.targetLit = 1; spawnSparks(lamp.orb.position, m.color, T.particles.socketSparks || 14); }
    state.pending.delete(m.id);
    if (state.collected[m.id]) return;
    state.collected[m.id] = true; state.count++;
    audio.tink();
    const pip = pipsEl.querySelector(`[data-pip="${m.pip}"]`);
    if (pip && !pip.classList.contains('lit')) { pip.classList.add('lit', 'pop'); setTimeout(() => pip.classList.remove('pop'), 620); }
    const dm = dynMats.get(m.dynamic); if (dm) dm.target = dm.lit;
    pellAura.material.color.lerp(new THREE.Color(m.color), 0.8);
    if (state.count === 3) {
      state.allCollected = true; bellMarker.visible = true; bmRing.visible = true; pipsEl.classList.add('ring');
      audio.tick();
    }
    refreshPipsAria(); updateObjective();
  }

  // ---------------- bell beats ----------------
  function fmtTime(s) { const m = Math.floor(s / 60); const ss = Math.floor(s % 60); return `${m}:${ss < 10 ? '0' : ''}${ss}`; }
  function startCompletion() {
    if (state.done) return;
    state.done = true; state.allCollected = true; state.mode = 'cinematic'; state.cineT = 0; state.completeShown = false;
    state.ringing = true; state.strikeFired = false; state.bellSwing = 0; state.wakeT = 0;
    state.runTime = state.elapsed;
    hideSpeech(); state.interactTarget = null; promptEl.classList.add('hidden');
    bellMarker.visible = false; bmRing.visible = false; pipsEl.classList.remove('ring');
    updateObjective(); state.interacted = true;
    setWickAnim('Interact', true, 0.1); state.animLockT = 1.5;
    pellPlay(pellActions.Talk ? 'Talk' : 'Idle', !!pellActions.Talk, 0.15); pellLockT = 2.4;
    audio.pellClack();
    cineFromPos.copy(camera.position); cineFromLook.copy(lookAt); cineFromFov = camera.fov;
    state.hudHideAt = state.elapsed + T.timings.bell.strike + T.timings.hudFadeAfter;
    pickups.length = 0;
  }
  function fireStrike() {
    state.strikeFired = true; state.strikeAt = state.cineT; state.bellSwing = 0;
    audio.bell(); audio.wakeSwell();
    spawnRings();
    embers.visible = true; emU.uOn.value = 1; state.emberT = 0;
    for (const [name, dm] of dynMats) dm.target = name === 'glow_beacon' ? (T.glow.lit.glow_beacon || 2.4) : (T.glow.lit[name] || 2.2) * T.glow.waking;
    for (const l of belfryLamps) l.targetLit = 1;
    bellLight.userData.base = 11; bellLight.intensity = 0.8;
    for (const p of pools) { p.igniteAt = state.strikeAt + (p.dist / poolsMaxDist) * T.timings.bell.ripple; p.ignited = false; p.lit = 0; p.flash = 0; }
  }
  function finishCinematic() {
    if (state.completeShown) return;
    state.completeShown = true; state.mode = 'complete';
    completeTime.textContent = copy.complete.timeTemplate.replace('{time}', fmtTime(state.runTime));
    completeEl.classList.remove('hidden');
    setTimeout(() => $('#wander-btn')?.focus({ preventScroll: true }), 700);
  }

  // ---------------- collision ----------------
  function isWalkable(x, z) {
    let ok = false;
    for (const c of ISLETS) { const dx = (x - c.x) / c.rx, dz = (z - c.z) / c.rz; if (dx * dx + dz * dz <= 1) { ok = true; break; } }
    if (!ok && x > PIER.x0 && x < PIER.x1 && z > PIER.z0 && z < PIER.z1) ok = true;
    if (!ok) {
      for (const b of BRIDGES) {
        const dx = x - b.x, dz = z - b.z, ca = Math.cos(b.ry), sa = Math.sin(b.ry);
        const lx = dx * ca - dz * sa, lz = dx * sa + dz * ca;
        if (Math.abs(lx) < b.hw && Math.abs(lz) < b.half) { ok = true; break; }
      }
    }
    if (!ok) return false;
    if (Math.abs(x) < 1.9 && z > -6.3 && z < -4.42) return false;
    for (const o of OBSTACLES) { const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz < o.r * o.r) return false; }
    return true;
  }
  function surfaceAt(x, z) {
    // boardwalk bridges and arrival pier knock; moss and stone thud
    if (x > PIER.x0 && x < PIER.x1 && z > 15.4 && z < 18.0) return 'wood';
    for (const b of BRIDGES) {
      const dx = x - b.x, dz = z - b.z, ca = Math.cos(b.ry), sa = Math.sin(b.ry);
      const lx = dx * ca - dz * sa, lz = dx * sa + dz * ca;
      if (Math.abs(lx) < b.hw + 0.1 && Math.abs(lz) < b.half) return 'wood';
    }
    return 'moss';
  }

  // ---------------- input ----------------
  const keys = new Set();
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === 'e' || k === 'enter' || k === ' ') triggerInteract();
    if (k === 'm') soundBtn.click();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  let dragId = null, lastX = 0, lastY = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'playing' && state.mode !== 'explore') return;
    dragId = e.pointerId; lastX = e.clientX; lastY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dragId) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
    camS.yaw -= dx * (isCoarse ? 0.0065 : 0.0048);
    camS.pitch = clamp(camS.pitch + dy * (isCoarse ? 0.0045 : 0.0036), deg(T.camera.pitchMin), deg(T.camera.pitchMax));
  });
  const endDrag = (e) => { if (e.pointerId === dragId) { dragId = null; canvas.classList.remove('dragging'); } };
  canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', (e) => {
    if (state.mode !== 'playing' && state.mode !== 'explore') return;
    e.preventDefault(); camS.dist = clamp(camS.dist + e.deltaY * 0.008, T.camera.distanceMin, T.camera.distanceMax);
  }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  const joy = { x: 0, y: 0, id: null };
  const joyEl = $('#joystick'), knob = $('#joystick-knob');
  function joyMove(e) {
    const r = joyEl.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const max = r.width * 0.34, len = Math.hypot(dx, dy);
    if (len > max) { dx *= max / len; dy *= max / len; }
    joy.x = dx / max; joy.y = -dy / max; knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  joyEl.addEventListener('pointerdown', (e) => { joy.id = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch (err) { /* noop */ } joyMove(e); e.preventDefault(); });
  joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) joyMove(e); });
  const joyEnd = (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.x = 0; joy.y = 0; knob.style.transform = 'translate(0px, 0px)'; } };
  joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
  interactBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); triggerInteract(); });

  // ---------------- interactions ----------------
  function findInteractable() {
    if (state.mode !== 'playing' && state.mode !== 'explore') return null;
    if (state.interactLock > 0 || state.hitstop > 0) return null;
    const db = Math.hypot(player.x - BELL_POINT.x, player.z - BELL_POINT.z);
    if (!state.done && state.allCollected && db < 2.6) return { type: 'bell', key: 'bell', label: copy.prompts.bell };
    const dp = Math.hypot(player.x - PELL_POS.x, player.z - PELL_POS.z);
    if (dp < 2.6) return { type: 'pell', key: 'pell', label: copy.prompts.pell };
    for (const m of LIGHTS) {
      if (state.collected[m.id] || state.pending.has(m.id)) continue;
      if (Math.hypot(player.x - m.pos.x, player.z - m.pos.z) < 2.15) return { type: 'light', mote: m, key: m.id, label: copy.prompts[m.id] };
    }
    return null;
  }
  function triggerInteract() {
    if (state.mode !== 'playing' && state.mode !== 'explore') return;
    const t = state.interactTarget; if (!t) return;
    state.interacted = true;
    if (t.type === 'light') collectLight(t.mote);
    else if (t.type === 'pell') talkToPell();
    else if (t.type === 'bell') startCompletion();
  }
  function talkToPell() {
    if (pellLockT > 0.2) return;
    const S = copy.speech;
    let line = S.intro;
    if (state.done) line = S.done;
    else if (state.allCollected) line = S.all;
    else if (state.count === 0) line = S.intro;
    else if (state.count === 1) line = S.one;
    else line = S.two;
    const hasTarget = !state.done && state.count < 3;
    pellTalk(hasTarget && !!pellPointKey);
    say(line, 7.0);
    state.interactLock = 0.5;
    if (WickInteract()) { setWickAnim('Interact', true, 0.1); state.animLockT = 1.0; state.interactLock = 1.05; }
  }
  function WickInteract() { return !!wickActions.Interact; }

  // ---------------- player update ----------------
  function updatePlayer(dt) {
    let ix = 0, iz = 0;
    if (keys.has('w') || keys.has('arrowup')) iz += 1;
    if (keys.has('s') || keys.has('arrowdown')) iz -= 1;
    if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
    if (keys.has('d') || keys.has('arrowright')) ix += 1;
    ix += joy.x; iz += joy.y;
    const mag = Math.hypot(ix, iz);
    if (mag > 1) { ix /= mag; iz /= mag; }
    const dead = state.interactLock > 0.05 ? 0 : 1;
    const fwdX = -Math.sin(camS.yaw), fwdZ = -Math.cos(camS.yaw);
    const rightX = Math.cos(camS.yaw), rightZ = -Math.sin(camS.yaw);
    const mx = (fwdX * iz + rightX * ix) * dead, mz = (fwdZ * iz + rightZ * ix) * dead;
    const P = T.player;
    const tvx = mx * P.speed, tvz = mz * P.speed;
    const tau = (mx || mz) ? P.accel : P.decel;
    player.vx = damp(player.vx, tvx, 1 / tau, dt); player.vz = damp(player.vz, tvz, 1 / tau, dt);
    const dx = player.vx * dt, dz = player.vz * dt;
    let nx = player.x, nz = player.z;
    if (isWalkable(player.x + dx, player.z + dz)) { nx = player.x + dx; nz = player.z + dz; }
    else if (isWalkable(player.x + dx, player.z)) { nx = player.x + dx; }
    else if (isWalkable(player.x, player.z + dz)) { nz = player.z + dz; }
    else { player.vx *= 0.6; player.vz *= 0.6; }
    const stepDist = Math.hypot(nx - player.x, nz - player.z);
    player.x = nx; player.z = nz;
    const moved = Math.hypot(player.vx, player.vz);
    player.speed = moved;
    if (moved > 0.3) {
      const target = Math.atan2(player.vx, player.vz);
      const diff = Math.atan2(Math.sin(target - player.heading), Math.cos(target - player.heading));
      player.heading += diff * Math.min(1, P.turn * dt);
      state.hintsMoved += stepDist;
      stepAccum += moved * dt;
      if (stepAccum > 0.62) { stepAccum = 0; audio.step(surfaceAt(player.x, player.z)); }
    } else stepAccum = 0;
    if (state.animLockT <= 0 && state.interactLock <= 0) {
      const want = moved > 0.4 ? 'Walk' : 'Idle';
      if (wickAnim !== want) setWickAnim(want, false, 0.18);
      if (wickAnim === 'Walk' && wickActions.Walk) wickActions.Walk.setEffectiveTimeScale(clamp(moved / 3.0, 0.55, 1.3));
    }
    wickRoot.position.set(player.x, GY, player.z);
    const bob = moved > 0.4 ? Math.abs(Math.sin(state.elapsed * 10.0)) * 0.03 : 0.01 * Math.sin(state.elapsed * 2.1);
    wickRoot.position.y = GY + bob;
    wickRoot.rotation.y = player.heading;
    // Pell turns toward Wick when near
    if (pellPointing && pellLockT > 0) {
      pellRoot.rotation.y = damp(pellRoot.rotation.y, pellPointYaw, 5, dt);
    } else {
      const nearPell = Math.hypot(player.x - PELL_POS.x, player.z - PELL_POS.z) < 3.4;
      if (nearPell) {
        const face = Math.atan2(player.x - PELL_POS.x, player.z - PELL_POS.z);
        pellRoot.rotation.y = damp(pellRoot.rotation.y, clamp(face, -1.7, 0.5), 3, dt);
      }
    }
  }
  let stepAccum = 0;

  // ---------------- camera ----------------
  function updateCamera(dt) {
    const C = T.camera;
    if (state.mode === 'title' || state.mode === 'loading') {
      camS.titleT += dt;
      const tc = C.title, drift = Math.sin(camS.titleT * 0.16) * 0.4, bob = Math.sin(camS.titleT * 0.23) * 0.05;
      camera.position.set(tc.x + drift, tc.y + bob, tc.z);
      lookAt.set(tc.tx, tc.ty, tc.tz); camera.lookAt(lookAt);
      if (Math.abs(camera.fov - tc.fov) > 0.01) { camera.fov = tc.fov; camera.updateProjectionMatrix(); }
      return;
    }
    if (state.mode === 'cinematic' || state.mode === 'complete') {
      state.cineT += dt; const t = state.cineT; const K = C.cine, B = T.timings.bell;
      const coarse = camera.aspect < 0.85;
      const R = coarse ? K.radiusCoarse : K.radius, H = coarse ? K.heightCoarse : K.height, TY = coarse ? K.targetYCoarse : K.targetY;
      const a = K.angle + Math.max(0, t - B.pullback) * 0.04 + Math.sin(t * 0.25) * 0.015;
      const tgt = tmpV.set(0, TY, BELFRY_POS.z);
      const desired = tmpV2.set(tgt.x + Math.sin(a) * R, H + Math.sin(t * 0.2) * 0.3, tgt.z + Math.cos(a) * R);
      const k = smooth(clamp(t / B.pullback, 0, 1));
      camera.position.lerpVectors(cineFromPos, desired, k);
      lookAt.lerpVectors(cineFromLook, tgt, k);
      camera.fov = lerp(cineFromFov, K.fov, k); camera.updateProjectionMatrix();
      camera.lookAt(lookAt);
      if (!state.strikeFired && t >= B.strike) fireStrike();
      if (state.strikeFired) { state.bellSwing += dt; state.wakeT = clamp((t - B.strike) / B.aurora, 0, 1); }
      if (state.mode === 'cinematic' && !state.completeShown && t >= B.card) finishCinematic();
      return;
    }
    // playing / explore: follow camera
    const spd = Math.hypot(player.vx, player.vz);
    const lx = spd > 0.15 ? (player.vx / spd) * Math.min(1, spd / T.player.speed) : 0;
    const lz = spd > 0.15 ? (player.vz / spd) * Math.min(1, spd / T.player.speed) : 0;
    camS.lead.x = damp(camS.lead.x, lx, 3.0, dt); camS.lead.z = damp(camS.lead.z, lz, 3.0, dt);
    const tx = player.x + camS.lead.x * C.lookAhead, ty = GY + C.lookHeight, tz = player.z + camS.lead.z * C.lookAhead;
    // belfry vista: within radius while facing it, pitch eases to 10° and the look target lifts to the finial
    const bdx = BELFRY_POS.x - player.x, bdz = BELFRY_POS.z - player.z, bd = Math.hypot(bdx, bdz);
    const fwdX = -Math.sin(camS.yaw), fwdZ = -Math.cos(camS.yaw);
    const facing = bd > 0.05 ? (bdx * fwdX + bdz * fwdZ) / bd : 0;
    const zone = clamp((C.vista.radius - bd) / 5.0, 0, 1) * smooth(clamp((facing - 0.15) / 0.45, 0, 1));
    camS.vista = damp(camS.vista, zone, 2.0, dt);
    document.body.classList.toggle('vista', camS.vista > 0.35);
    const pitchEff = lerp(camS.pitch, deg(C.vista.pitch), camS.vista);
    const vistaLift = camera.aspect < 0.85 ? Math.min(C.vista.lookLift, 1.8) : C.vista.lookLift;
    const lookLift = vistaLift * camS.vista;
    const distEff = camS.dist + C.vista.distanceBoost * camS.vista;
    const lookK = 1 / C.dampingLook, posK = 1 / C.dampingPos;
    camS.target.x = damp(camS.target.x, tx, lookK, dt);
    camS.target.y = damp(camS.target.y, ty + lookLift, lookK, dt);
    camS.target.z = damp(camS.target.z, tz, lookK, dt);
    const cp = Math.cos(pitchEff), sp = Math.sin(pitchEff);
    const desired = tmpV2.set(camS.target.x + Math.sin(camS.yaw) * distEff * cp, camS.target.y + sp * distEff + 0.35, camS.target.z + Math.cos(camS.yaw) * distEff * cp);
    desired.y = Math.max(desired.y, 0.7);
    if (state.introT < 1) {
      state.introT += dt / T.timings.introBlend;
      const e = smooth(clamp(state.introT, 0, 1));
      camera.position.lerpVectors(introFromPos, desired, e);
      lookAt.lerpVectors(introFromLook, camS.target, e);
      camera.fov = lerp(introFromFov, C.fov, e); camera.updateProjectionMatrix();
      if (state.introT >= 1) lookAt.copy(camS.target);
    } else {
      camera.position.x = damp(camera.position.x, desired.x, posK, dt);
      camera.position.y = damp(camera.position.y, desired.y, posK, dt);
      camera.position.z = damp(camera.position.z, desired.z, posK, dt);
      lookAt.x = damp(lookAt.x, camS.target.x, lookK, dt);
      lookAt.y = damp(lookAt.y, camS.target.y, lookK, dt);
      lookAt.z = damp(lookAt.z, camS.target.z, lookK, dt);
      if (Math.abs(camera.fov - C.fov) > 0.02) { camera.fov = damp(camera.fov, C.fov, 4, dt); camera.updateProjectionMatrix(); }
    }
    if (player.speed > 0.5) camera.position.y += Math.sin(state.elapsed * 8.2) * 0.014;
    camera.lookAt(lookAt);
  }

  function updatePrompt() {
    if (state.mode !== 'playing' && state.mode !== 'explore') {
      if (!promptEl.classList.contains('hidden')) promptEl.classList.add('hidden');
      interactBtn.classList.add('dim'); state.interactTarget = null; return;
    }
    const t = findInteractable();
    state.interactTarget = t;
    if (t) {
      if (state.promptKey !== t.key) {
        promptLabel.textContent = t.label; state.promptKey = t.key;
        const verb = copy.verbs[t.key] || ''; interactVerb.textContent = verb; interactBtn.classList.toggle('has-verb', !!verb);
        interactBtn.setAttribute('aria-label', t.label);
      }
      promptEl.classList.remove('hidden'); interactBtn.classList.remove('dim');
    } else {
      if (!promptEl.classList.contains('hidden')) promptEl.classList.add('hidden');
      if (state.promptKey) { state.promptKey = ''; interactVerb.textContent = ''; interactBtn.classList.remove('has-verb'); interactBtn.setAttribute('aria-label', copy.aria.interact); }
      interactBtn.classList.add('dim');
    }
  }

  // ---------------- tuning applier (also used by ?tune=1 hot reload) ----------------
  const _col = new THREE.Color(), WARM_POOL = new THREE.Color(0xffc27a);
  function applyTuning() {
    const L = T.lighting;
    scene.fog.color.set(L.fog.color); scene.fog.density = L.fog.density;
    bloomPass.threshold = L.bloom.threshold; bloomPass.strength = L.bloom.strength; bloomPass.radius = L.bloom.radius;
    moonLight.color.set(L.moon.color); moonLight.position.set(...L.moon.pos);
    hemi.color.set(L.hemi.sky); hemi.groundColor.set(L.hemi.ground);
    rimLight.color.set(L.rim.color); rimLight.target.position.set(...L.rim.target); rimLight.position.set(...L.rim.pos);
    nearWickLight.color.set(L.nearWick.color); nearWickLight.distance = L.nearWick.distance;
    setCol(skyU.uZen, L.sky.zenith); setCol(skyU.uHor, L.sky.horizon); setCol(skyU.uMid, L.sky.mid); setCol(skyU.uFog, L.fog.color);
    setCol(skyU.uMoonDisc, L.sky.moonDisc); setCol(skyU.uMoonHalo, L.sky.moonHalo);
    skyU.uMoonDir.value.set(...L.sky.moonDir).normalize(); skyU.uMoonR.value = L.sky.moonRadius; skyU.uHaloA.value = L.sky.moonHaloAlpha; skyU.uAurBase.value = L.sky.auroraBase;
    setCol(waterU.uFogColor, L.fog.color); waterU.uFogDensity.value = L.fog.density;
    setCol(waterU.uBase, L.water.base); setCol(waterU.uRefl, L.water.reflection); setCol(waterU.uWarm, L.water.warm); setCol(waterU.uHor, L.sky.horizon);
    waterU.uMoonDir.value.set(...L.sky.moonDir).normalize(); setCol(waterU.uMoonCol, L.sky.moonDisc);
    waterU.uChop.value = L.water.chop; waterU.uStreak.value = L.water.moonStreak; waterU.uPool.value = L.water.poolStrength; waterU.uTimeScale.value = L.water.rippleSpeed;
    emGeo.setDrawRange(0, clamp(T.particles.embers || 72, 8, EMB_MAX));
    ffU.uCount.value = T.particles.fireflies || 300; ffU.uWakeCount.value = T.particles.firefliesWaking || 450;
    camS.dist = clamp(camS.dist, T.camera.distanceMin, T.camera.distanceMax);
  }
  applyTuning();

  // ---------------- world update ----------------
  function updateWorld(dt) {
    state.elapsed += dt;
    if (state.mode === 'playing' || state.mode === 'explore') state.runTime += dt;
    const t = state.elapsed, L = T.lighting;
    skyU.uTime.value = t; waterU.uTime.value = t; ffU.uTime.value = t;
    sky.position.copy(camera.position);
    const awake = state.done ? smooth(state.wakeT) : 0;
    skyU.uAwake.value = awake; waterU.uAwake.value = awake; ffU.uAwake.value = awake;
    renderer.toneMappingExposure = L.exposure + L.waking.exposure * awake;
    moonLight.intensity = L.moon.intensity * (1 + L.waking.moon * awake);
    hemi.intensity = L.hemi.intensity * (1 + L.waking.hemi * awake);
    nearWickLight.intensity = L.nearWick.intensity;
    bloomPass.strength = L.bloom.strength + 0.025 * awake;
    const glowBoost = 1 + ((T.glow.waking || 1.4) - 1) * awake;
    for (const g of staticGlow) g.mat.emissiveIntensity = g.base * glowBoost;

    // dynamic emissives (sockets, authored lanterns, beacon)
    for (const dm of dynMats.values()) {
      if (Math.abs(dm.value - dm.target) < 0.002) continue;
      dm.value = damp(dm.value, dm.target, 2.6, dt);
      for (const m of dm.mats) m.emissiveIntensity = dm.value;
    }

    // mist drift
    for (const m of mists) { const u = m.userData; m.position.x = u.baseX + Math.sin(t * u.speed + u.phase) * 3.0; m.material.opacity = 0.05 + 0.03 * Math.sin(t * 0.3 + u.phase); }

    // lantern pools + wake ripple
    const bellT = state.strikeFired ? state.cineT : -1;
    for (const p of pools) {
      let lit = 0, flash = 0;
      if (p.igniteAt !== Infinity && state.strikeFired) {
        const u = (bellT - p.igniteAt) / 0.55;
        if (u >= 0 && !p.ignited) { p.ignited = true; audio.fwip(0, p.pitch); }
        lit = smooth(clamp(u, 0, 1));
        flash = u > 0 ? Math.exp(-Math.max(0, bellT - p.igniteAt) * 2.2) : 0;
      }
      p.lit = lit; p.flash = flash;
      const flick = 0.9 + 0.1 * Math.sin(t * 5.1 + p.x * 1.7 + p.z);
      p.mat.opacity = p.amt * (0.34 + 0.62 * lit + 0.6 * flash) * flick;
      _col.copy(p.color).lerp(WARM_POOL, 0.35 * lit);
      p.mat.color.copy(_col);
      p.mesh.scale.setScalar(p.r * (1 + 0.12 * flash));
      if (p.light) p.light.userData.base = p.lightBase * (1 + 0.55 * lit + 1.0 * flash + 0.25 * awake);
    }
    // flicker point lights
    for (const l of pointLights) {
      const u = l.userData; const f = 1 + u.flicker * (Math.sin(t * 7.3 + u.phase) * 0.6 + Math.sin(t * 13.1 + u.phase * 2.0) * 0.4);
      l.intensity = damp(l.intensity, u.base * f, 6, dt);
    }
    wickLight.intensity = 6.0 * (1 + 0.09 * Math.sin(t * 8.1) + 0.05 * Math.sin(t * 15.7)) * (1 + 0.3 * awake);
    wickHalo.material.opacity = 0.24 + 0.05 * Math.sin(t * 8.1);
    pellAura.material.opacity = 0.22 + 0.05 * Math.sin(t * 2.7 + 1) + (pellLockT > 0 ? 0.1 : 0);

    // pell one-shot timing
    if (pellLockT > 0) {
      pellLockT -= dt;
      if (pellLockT <= 0 && pellAnim !== 'Idle') pellPlay('Idle', false, 0.25);
    }

    // floating lights: hover, spin, local column fade within 25 m of camera
    for (const m of LIGHTS) {
      const g = lightGroups.get(m.id); if (!g || !g.visible) continue;
      const ph = g.userData.hover;
      g.position.y = m.pos.y + Math.sin(t * 1.8 + ph) * 0.14;
      g.userData.core.rotation.y += dt * 1.3;
      g.userData.rings[0].rotation.x = t * 0.8 + ph; g.userData.rings[0].rotation.y = t * 0.55;
      g.userData.rings[1].rotation.y = t * 0.7 + ph; g.userData.rings[1].rotation.z = t * 0.4;
      const pulse = 1 + 0.09 * Math.sin(t * 2.4 + ph);
      g.userData.halo.scale.set(1.5 * pulse, 1.5 * pulse, 1);
      g.userData.light.intensity = 3.0 + 0.5 * Math.sin(t * 2.7 + ph);
      const dcam = Math.hypot(camera.position.x - g.position.x, camera.position.z - g.position.z);
      const fade = clamp((dcam - 3.5) / 8.0, 0, 1) * clamp((25 - dcam) / 6.0, 0, 1);
      g.userData.beamMat.uniforms.uTime.value = t; g.userData.beamMat.uniforms.uFade.value = fade;
      g.userData.beam.visible = fade > 0.01;
    }
    // sockets
    for (const l of belfryLamps) {
      l.lit = damp(l.lit, l.targetLit, 3.2, dt);
      l.mat.emissiveIntensity = 0.02 + l.lit * 2.6;
      l.light.intensity = l.lit * (3.0 + 0.5 * Math.sin(t * 3.1 + l.orb.position.x));
      const s = 0.15 + l.lit * (1.5 + 0.12 * Math.sin(t * 3.2 + l.orb.position.x * 2));
      l.halo.material.opacity = l.lit * 0.7; l.halo.scale.set(s, s, 1);
    }
    // bell swing + beacon light
    if (state.strikeFired) {
      const swingT = Math.max(0, state.cineT - state.strikeAt);
      if (bellPivot) bellPivot.rotation.x = Math.sin(swingT * 4.4) * 0.5 * Math.exp(-swingT * 0.2);
      bellLight.intensity = damp(bellLight.intensity, 10 + 1.4 * Math.sin(t * 3.0), 3, dt);
    }
    // bell call marker
    if (bellMarker.visible) {
      const p = 0.5 + 0.5 * Math.sin(t * 3.2);
      bmHalo.scale.setScalar(2.0 + p * 0.7); bmCore.rotation.y = t * 1.6; bmCore.position.y = Math.sin(t * 2.2) * 0.12;
      const cyc = (t * 0.75) % 1; bmRing.scale.setScalar(0.6 + cyc * 3.0); bmRing.material.opacity = (1 - cyc) * 0.55;
    }
    // embers helix + bell rings
    if (embers.visible) {
      state.emberT += dt; emU.uT.value = state.emberT;
      const dur = T.timings.bell.embers || 7.0;
      emU.uOn.value = state.emberT > dur + 0.5 ? Math.max(0, 1 - (state.emberT - dur - 0.5) / 2.0) : 1;
      emGeo.setDrawRange(0, clamp(T.particles.embers || 72, 8, EMB_MAX));
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const w = rings[i]; w.t += dt; if (w.t < 0) continue;
      w.mesh.visible = true; const p = w.t / w.dur;
      w.mesh.scale.setScalar(1.6 + smooth(clamp(p, 0, 1)) * (T.timings.bell.rings ? 44 : 44));
      w.mat.opacity = Math.pow(clamp(1 - p, 0, 1), 1.35) * 0.85;
      if (p >= 1) { scene.remove(w.mesh); w.mesh.geometry.dispose(); w.mat.dispose(); rings.splice(i, 1); }
    }
    // HUD fade (after bell, and after wander)
    if (hud.classList.contains('hidden') === false && state.elapsed > state.hudHideAt) hud.classList.add('hidden');
    if (state.wanderSayT > 0) { state.wanderSayT -= dt; if (state.wanderSayT <= 0) { state.wanderSayT = -1; if (state.mode === 'explore') say(copy.speech.done, 5.5); } }
    // speech auto-hide
    if (state.speechHideAt && performance.now() > state.speechHideAt) hideSpeech();
  }

  function onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarse ? 2.0 : 1.75));
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
    ffU.uPR.value = renderer.getPixelRatio(); emU.uPR.value = renderer.getPixelRatio();
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => setTimeout(onResize, 150));

  // ---------------- perf telemetry ----------------
  const perf = { fpsAvg: 60, samples: [], frames: 0, time: 0, maxFrameMs: 0 };
  let slowFrames = 0;
  function perfTick(dt) {
    perf.frames++; perf.time += dt;
    if (dt > 0.034) slowFrames++;
    perf.maxFrameMs = Math.max(perf.maxFrameMs, dt * 1000);
    perf.samples.push(dt); if (perf.samples.length > 240) perf.samples.shift();
    if (perf.time >= 0.5) { perf.fpsAvg = perf.samples.length / perf.samples.reduce((a, b) => a + b, 0); perf.time = 0; }
  }

  // ---------------- main loop ----------------
  let lastNow = performance.now(), started = false;
  function frame(now) {
    requestAnimationFrame(frame);
    const rawDt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000)); lastNow = now;
    if (!started) { started = true; return; }
    perfTick(rawDt);
    if (state.paused) { renderer.info.reset(); composer.render(); return; }
    let dt = rawDt;
    if (state.hitstop > 0) { state.hitstop -= rawDt; dt = 0; }
    if (state.mode === 'playing' || state.mode === 'explore') {
      const running = state.interactLock <= 0.05 && state.animLockT <= 0.05;
      if (state.interactLock > 0) state.interactLock -= dt;
      if (state.animLockT > 0) { state.animLockT -= dt; if (state.animLockT <= 0) restoreWickLocomotion(); }
      if (state.greetT > 0) { state.greetT -= dt; if (state.greetT <= 0 && state.mode === 'playing' && !state.done) { say(copy.speech.welcome, 5.2); pellPlay(pellActions.Talk ? 'Talk' : 'Idle', !!pellActions.Talk, 0.2); pellLockT = 2.0; audio.pellClack(); } }
      void running;
      updatePlayer(dt);
      if (state.hintsMoved > 1.2 && state.interacted && !hints.classList.contains('hidden')) hints.classList.add('hidden');
    }
    updatePickups(dt);
    updatePrompt();
    updateCamera(rawDt);
    updateWisps(dt);
    updateWorld(dt);
    updateSparks(dt);
    wickMixer.update(dt); pellMixer.update(dt);
    if (state.pauseAt !== null && state.cineT >= state.pauseAt) { state.paused = true; state.pauseAt = null; }
    renderer.info.reset();
    composer.render();
  }

  wickRoot.position.set(player.x, GY, player.z); wickRoot.rotation.y = player.heading;

  // ---------------- QA / automation hooks ----------------
  function frameInfo() {
    const p0 = new THREE.Vector3(player.x, GY, player.z).project(camera);
    const p1 = new THREE.Vector3(player.x, GY + 2.3, player.z).project(camera);
    const top = new THREE.Vector3(0, GY + 15.82, BELFRY_POS.z).project(camera);
    const moonDir = skyU.uMoonDir.value.clone();
    const moonP = camera.position.clone().add(moonDir.multiplyScalar(100)).project(camera);
    return {
      wickFraction: +(Math.abs(p1.y - p0.y) / 2).toFixed(3),
      wickNDC: [+p0.x.toFixed(2), +p0.y.toFixed(2)],
      finialNDC: [+top.x.toFixed(2), +top.y.toFixed(2)],
      moonNDC: [+moonP.x.toFixed(2), +moonP.y.toFixed(2)], moonInFrame: Math.abs(moonP.x) < 1 && Math.abs(moonP.y) < 1 && moonP.z < 1,
      fov: +camera.fov.toFixed(1), camPos: camera.position.toArray().map(v => +v.toFixed(2)),
      pitchDeg: +(lerp(camS.pitch, deg(T.camera.vista.pitch), camS.vista) * 180 / Math.PI).toFixed(1), distance: +camS.dist.toFixed(2), vista: +camS.vista.toFixed(2),
    };
  }
  window.__fen = {
    state, player, MOTES: LIGHTS, BELL_POINT, PELL_POS, get copy() { return copy; }, get tuning() { return T; },
    getState: () => ({
      mode: state.mode, done: state.done, count: state.count, collected: { ...state.collected },
      player: { x: +player.x.toFixed(2), z: +player.z.toFixed(2), heading: +player.heading.toFixed(2) },
      objective: objectiveText.textContent, prompt: state.interactTarget?.label || null, promptKey: state.interactTarget?.key || null,
      runTime: +state.runTime.toFixed(2), allCollected: state.allCollected, anim: wickAnim, pellAnim, wake: +state.wakeT.toFixed(2),
      strike: state.strikeFired, cineT: +state.cineT.toFixed(2), hitstop: +state.hitstop.toFixed(3), pending: [...state.pending],
      coarse: isCoarse, staticMeshes, hintVisible: !hints.classList.contains('hidden'), hudVisible: !hud.classList.contains('hidden'),
      lifts: wickLiftKey, pellPoint: pellPointKey, clips: { wick: Object.keys(wickActions), pell: Object.keys(pellActions) },
      renderer: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles },
    }),
    teleport: (x, z, yaw) => { if (yaw !== undefined) { camS.yaw = yaw; } player.x = x; player.z = z; player.vx = 0; player.vz = 0; camS.target.set(x, GY + T.camera.lookHeight, z); if (state.introT < 1) { state.introT = 1; } camera.position.set(x + Math.sin(camS.yaw) * camS.dist * Math.cos(camS.pitch), GY + 1.2 + Math.sin(camS.pitch) * camS.dist + 0.35, z + Math.cos(camS.yaw) * camS.dist * Math.cos(camS.pitch)); lookAt.copy(camS.target); },
    setYawPitch: (yaw, pitchDeg) => { camS.yaw = yaw; if (pitchDeg !== undefined) camS.pitch = deg(clamp(pitchDeg, T.camera.pitchMin, T.camera.pitchMax)); },
    getPerf: () => ({ fpsAvg: +perf.fpsAvg.toFixed(1), maxFrameMs: +perf.maxFrameMs.toFixed(1), slowFrames, frames: perf.frames, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, pixelRatio: renderer.getPixelRatio(), programs: renderer.info.programs?.length || 0 }),
    resetPerf: () => { perf.samples.length = 0; perf.frames = 0; perf.time = 0; slowFrames = 0; perf.maxFrameMs = 0; },
    interact: () => triggerInteract(),
    setLight: (id) => { const m = LIGHTS.find(q => q.id === id); if (m) collectLight(m); },
    ring: () => { if (state.allCollected && !state.done) startCompletion(); },
    getFraming: frameInfo,
    pauseAt: (t) => { state.paused = false; state.pauseAt = t; },
    resume: () => { state.paused = false; state.pauseAt = null; },
    getPools: () => pools.map(p => ({ x: p.x, z: p.z, lit: +p.lit.toFixed(2), flash: +p.flash.toFixed(2), opacity: +p.mat.opacity.toFixed(3), igniteAt: +p.igniteAt.toFixed(2) })),
    isWalkable,
    _dbg: { renderer, scene, camera, composer, bloomPass, skyU, waterU },
  };

  // reveal title, begin rendering
  loadingEl.classList.add('hidden');
  titleEl.classList.remove('hidden');
  updateObjective(); refreshPipsAria();
  setTimeout(() => { try { $('#enter-btn')?.focus({ preventScroll: true }); } catch (e) { /* noop */ } }, 700);
  requestAnimationFrame(frame);
  console.info('[Fenlight] fen ready', { assets: Object.keys(assets).length, staticMeshes, drawCalls: renderer.info.render.calls, wickLiftKey, pellPointKey });

  // ---------------- ?tune=1 hot reload (copy.json, tuning.json, theme.css) ----------------
  if (isTuneMode) {
    let lastCopy = JSON.stringify(copy), lastTuning = JSON.stringify(T), lastCss = '', themeLink = document.querySelector('link[href^="theme.css"]');
    setInterval(async () => {
      try {
        const c = await fetchJSON('copy.json'); const cs = JSON.stringify(c);
        if (cs !== lastCopy) { lastCopy = cs; copy = deepMerge(structuredClone(FALLBACK_COPY), c); applyCopy(); }
        const t = await fetchJSON('tuning.json'); const ts = JSON.stringify(t);
        if (ts !== lastTuning) { lastTuning = ts; T = deepMerge(structuredClone(FALLBACK_TUNING), t); applyTuning(); refreshCopyTexts(); }
        const css = await fetch('theme.css', { cache: 'no-store' }).then(r => r.text());
        if (css !== lastCss) { lastCss = css; if (themeLink) { const nh = themeLink.cloneNode(); nh.href = 'theme.css?t=' + Date.now(); themeLink.replaceWith(nh); themeLink = nh; } }
      } catch (e) { /* keep last good config */ }
    }, 900);
    fetch('theme.css', { cache: 'no-store' }).then(r => r.text()).then(t => { lastCss = t; }).catch(() => {});
  }
}
