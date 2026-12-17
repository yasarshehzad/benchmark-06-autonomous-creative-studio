// FENLIGHT — Wake the Belfry
// An original third-person marsh fable for the browser. three.js + authored Forma/Blender assets.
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
const TAU = Math.PI * 2;

const canvas = $('#scene');
const isCoarse = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isCoarse) document.body.classList.add('coarse');

const audio = new FenAudio();
const GY = 0.45;
const PLAYER_R = 0.34;

// ---------------------------------------------------------------- world layout
// Islets: (x, z, rx, rz) authored in Forma (`forma/_gen_islets.py`)
const ISLETS = [
  { x: 0, z: 11.5, rx: 5.0, rz: 4.4 },
  { x: 0, z: -8, rx: 11.15, rz: 7.72 },
  { x: -18, z: -6, rx: 4.05, rz: 3.7 },
  { x: 17.5, z: 3.5, rx: 4.45, rz: 4.36 },
  { x: 2.8, z: -23.2, rx: 4.62, rz: 3.2 },
];
// Bridges: center, rotation (about Y), z-scale, shopwalk half-width
const BRIDGES = [
  { x: 0, z: 3.65, ry: 0, len: 1.2, half: 3.6, hw: 0.62 },
  { x: -12.2, z: -6.0, ry: Math.PI / 2, len: 0.85, half: 2.55, hw: 0.62 },
  { x: 10.85, z: -0.2, ry: 0.904, len: 1.294, half: 3.88, hw: 0.60 },
  { x: 2.8, z: -17.1, ry: 0, len: 1.05, half: 3.15, hw: 0.62 },
];
const PIER = { x0: -2.3, x1: 2.3, z0: 15.5, z1: 17.9 };
const OBSTACLES = [
  { x: 0, z: -10.5, r: 5.02 },      // belfry plinth
  { x: -7.4, z: -10.4, r: 2.85 },   // cottage 1
  { x: 8.8, z: -9.0, r: 2.78 },     // cottage 2
  { x: -19.5, z: -6.1, r: 2.38 },   // embershrine
  { x: 2.8, z: -23.2, r: 2.62 },    // moonwell
  { x: 17.8, z: 2.6, r: 1.98 },     // armillary perch
  { x: 2.75, z: 10.9, r: 0.78 },    // Old Pell
  { x: 3.35, z: 10.4, r: 0.42 }, { x: 2.5, z: -1.6, r: 0.42 }, { x: -4.6, z: -9.2, r: 0.42 },
  { x: 5.6, z: -12.2, r: 0.42 }, { x: -14.5, z: -4.5, r: 0.42 }, { x: 15.0, z: 6.6, r: 0.42 },
  { x: -0.9, z: -21.4, r: 0.42 },
  { x: -3.25, z: 12.6, r: 0.72 }, { x: -9.7, z: -11.6, r: 0.75 }, { x: 8.2, z: -12.1, r: 0.72 },
  { x: 20.0, z: 5.6, r: 0.72 }, { x: 6.2, z: -24.3, r: 0.72 },
  { x: 3.55, z: 13.4, r: 1.12 }, { x: 1.7, z: 14.4, r: 0.95 }, { x: -9.4, z: -8.9, r: 1.05 },
  { x: 8.6, z: -11.2, r: 1.05 }, { x: -15.8, z: -3.8, r: 0.95 }, { x: -20.6, z: -8.2, r: 0.95 },
  { x: 19.6, z: 1.2, r: 0.95 }, { x: 5.4, z: -22.2, r: 0.95 }, { x: -1.4, z: -24.0, r: 0.95 },
];
const BELL_POINT = { x: 0, z: -4.05 };
const PELL_POS = { x: 2.75, z: 10.9 };

const MOTES = [
  { id: 'ember', name: 'Ember Mote', color: 0xff7c5c, hex: '#ff7c5c', pos: new THREE.Vector3(-16.95, 1.62, -6.05), pip: 'ember', target: new THREE.Vector3(1.16, 5.18, -6.36), mats: ['glow_lantern_coral'] },
  { id: 'moth', name: 'Moth Mote', color: 0x86c9ff, hex: '#86c9ff', pos: new THREE.Vector3(16.35, 1.62, 4.75), pip: 'moth', target: new THREE.Vector3(0.0, 5.32, -6.28), mats: ['glow_lantern_blue'] },
  { id: 'moss', name: 'Moss Mote', color: 0xffe27a, hex: '#ffe27a', pos: new THREE.Vector3(2.8, 1.62, -21.2), pip: 'moss', target: new THREE.Vector3(-1.16, 5.18, -6.36), mats: ['glow_lantern_gold'] },
];

// ---------------------------------------------------------------- WebGL fallback
function showFallback(reason) {
  try {
    $('#loading').classList.add('hidden');
    $('#title').classList.add('hidden');
    $('#hud').classList.add('hidden');
    $('#hints').classList.add('hidden');
    $('#fallback').classList.remove('hidden');
    $('#fallback').style.opacity = '1';
    $('#fallback').style.visibility = 'visible';
    $('#fallback').style.pointerEvents = 'auto';
    console.warn('FENLIGHT fallback:', reason || 'WebGL unavailable');
  } catch (e) { /* noop */ }
}
function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2')) || !!(c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch (e) { return false; }
}

if (!hasWebGL()) {
  showFallback('no webgl');
} else {
  boot().catch((err) => { console.error(err); showFallback(err?.message || 'boot error'); });
}

// ================================================================ BOOT
async function boot() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !isCoarse, powerPreference: 'high-performance', alpha: false, stencil: false });
  } catch (e) { showFallback('renderer creation failed'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarse ? 1.5 : 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  renderer.info.autoReset = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); showFallback('context lost'); });

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0c2a31, 0.0145); scene.fog.color.setRGB(0.032, 0.095, 0.112);
  const camera = new THREE.PerspectiveCamera(47, window.innerWidth / window.innerHeight, 0.1, 420);
  camera.position.set(-10, 9, 13);

  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.34, 0.5, 0.82);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  composer.setPixelRatio(renderer.getPixelRatio());

  // ---------------- lights ----------------
  const hemi = new THREE.HemisphereLight(0x4696a8, 0x0b1a18, 1.3);
  scene.add(hemi);
  scene.add(new THREE.AmbientLight(0x1a3945, 0.42));
  const moonLight = new THREE.DirectionalLight(0xb2d2ff, 3.0);
  moonLight.position.set(-18, 25, -27);
  moonLight.target.position.set(0, 0, -6);
  moonLight.castShadow = true;
  const sm = isCoarse ? 1024 : 2048;
  moonLight.shadow.mapSize.set(sm, sm);
  moonLight.shadow.camera.left = -26; moonLight.shadow.camera.right = 26;
  moonLight.shadow.camera.top = 26; moonLight.shadow.camera.bottom = -26;
  moonLight.shadow.camera.near = 4; moonLight.shadow.camera.far = 80;
  moonLight.shadow.bias = -0.0009;
  moonLight.shadow.normalBias = 0.035;
  scene.add(moonLight); scene.add(moonLight.target);
  const fillLight = new THREE.DirectionalLight(0x5b9db9, 0.8);
  fillLight.position.set(16, 11, 24); fillLight.target.position.set(0, 2, -7); scene.add(fillLight); scene.add(fillLight.target);

  // ---------------- sky dome ----------------
  const skyUniforms = { uTime: { value: 0 }, uAwake: { value: 0 } };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTime; uniform float uAwake; varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453123); }
      void main(){
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 zen = vec3(0.006, 0.018, 0.05);
        vec3 mid = vec3(0.018, 0.072, 0.108);
        vec3 hor = vec3(0.040, 0.125, 0.150);
        vec3 col = mix(hor, mid, smoothstep(0.0, 0.22, h));
        col = mix(col, zen, smoothstep(0.16, 0.72, h));
        float north = smoothstep(0.15, -0.85, d.z);
        float belt = smoothstep(0.30, 0.03, h) * smoothstep(0.0, 0.07, h);
        col += vec3(0.15, 0.045, 0.08) * belt * north * (0.5 + 0.28 * uAwake);
        col += vec3(0.10, 0.075, 0.03) * belt * (1.0 - north) * 0.35;
        // stars
        float az = atan(d.x, -d.z + 0.0001);
        vec2 suv = vec2(az, asin(clamp(d.y, -1.0, 1.0)));
        vec2 grid = suv * vec2(86.0, 52.0);
        vec2 id = floor(grid); vec2 f = fract(grid) - 0.5;
        float rnd = hash(id);
        vec2 off = (vec2(hash(id + 1.3), hash(id + 2.7)) - 0.5) * 0.55;
        float star = step(0.955, rnd) * smoothstep(0.10, 0.0, length(f + off));
        float tw = 0.62 + 0.38 * sin(uTime * (1.4 + rnd * 2.8) + rnd * 40.0);
        vec3 starCol = mix(vec3(0.72, 0.86, 1.0), vec3(1.0, 0.9, 0.72), hash(id + 5.1));
        col += starCol * star * tw * smoothstep(0.07, 0.4, h) * 1.5;
        // moon
        vec3 md = normalize(vec3(-0.36, 0.20, -0.90));
        float ang = acos(clamp(dot(d, md), -1.0, 1.0));
        float halo2 = exp(-ang * 6.5);
        float halo = exp(-ang * ang * 22.0);
        float disc = smoothstep(0.068, 0.060, ang);
        float maria = 0.84 + 0.16 * sin(d.x * 170.0 + d.y * 120.0) * sin(d.y * 205.0 - d.x * 95.0);
        vec3 moonCol = vec3(0.82, 0.95, 0.86);
        col += vec3(0.45, 0.72, 0.70) * halo2 * 0.22;
        col += vec3(0.6, 0.85, 0.8) * halo * 0.32;
        col = mix(col, moonCol * maria * 1.32, disc);
        // aurora curtains in the northern sky
        float nmask = smoothstep(-0.05, -0.62, d.z) * smoothstep(0.82, 0.42, h);
        float center1 = 0.275 + 0.065 * sin(az * 2.6 + sin(az * 1.35 + uTime * 0.07) * 1.1 + uTime * 0.09);
        float band1 = exp(-pow((h - center1) / 0.062, 2.0));
        float center2 = 0.165 + 0.04 * sin(az * 3.4 - uTime * 0.06 + 1.3);
        float band2 = exp(-pow((h - center2) / 0.038, 2.0));
        float rays = 0.5 + 0.5 * sin(az * 34.0 + 4.0 * sin(az * 5.0 + uTime * 0.22) + uTime * 0.38);
        vec3 aurCol = mix(vec3(0.17, 0.86, 0.62), vec3(0.30, 0.42, 0.95), smoothstep(-0.1, 0.65, sin(az * 1.9 + uTime * 0.06 + 0.4)));
        float aAmt = 0.30 + 0.70 * uAwake;
        col += aurCol * band1 * (0.34 + 0.66 * rays) * nmask * aAmt * (0.95 + 0.38 * uAwake);
        col += vec3(0.22, 0.58, 0.86) * band2 * (0.45 + 0.55 * rays) * nmask * aAmt * 0.5;
        // low horizon glow
        col += vec3(0.05, 0.11, 0.11) * exp(-h * 16.0) * (0.5 + 0.25 * uAwake);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 40, 24), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10;
  scene.add(sky);

  // ---------------- water ----------------
  const glowPos = [
    new THREE.Vector3(0, 1.2, 17.2), new THREE.Vector3(0, 3.0, -4.4), new THREE.Vector3(-7.4, 2.0, -4.8),
    new THREE.Vector3(8.8, 2.0, -5.2), new THREE.Vector3(-16.8, 1.4, -6.0), new THREE.Vector3(16.2, 1.4, 4.6),
    new THREE.Vector3(2.8, 1.4, -21.4), new THREE.Vector3(0, 1.2, 2.6),
  ];
  const glowCol = [
    new THREE.Vector3(1.0, 0.55, 0.22), new THREE.Vector3(1.0, 0.68, 0.3), new THREE.Vector3(1.0, 0.52, 0.22),
    new THREE.Vector3(1.0, 0.52, 0.22), new THREE.Vector3(1.0, 0.34, 0.2), new THREE.Vector3(0.35, 0.62, 1.0),
    new THREE.Vector3(1.0, 0.85, 0.36), new THREE.Vector3(1.0, 0.6, 0.26),
  ];
  const waterUniforms = {
    uTime: { value: 0 }, uFogColor: { value: new THREE.Color().setRGB(0.032, 0.095, 0.112) }, uFogDensity: { value: 0.0145 }, uAwake: { value: 0 },
    uGlowPos: { value: glowPos }, uGlowCol: { value: glowCol }, uGlowAmt: { value: 0.8 },
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms, fog: false,
    vertexShader: `
      uniform float uTime; varying vec3 vW;
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        wp.y += sin(wp.x * 0.55 + uTime * 0.9) * 0.05 + sin(wp.z * 0.72 - uTime * 0.7) * 0.045 + sin((wp.x + wp.z) * 0.31 + uTime * 0.45) * 0.03;
        vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uFogColor; uniform float uFogDensity; uniform float uAwake; uniform float uGlowAmt;
      uniform vec3 uGlowPos[8]; uniform vec3 uGlowCol[8]; varying vec3 vW;
      void main(){
        vec3 V = normalize(cameraPosition - vW);
        float r1 = sin(vW.x * 1.15 + uTime * 1.05 + sin(vW.z * 0.6 + uTime * 0.3) * 1.3) * sin(vW.z * 1.45 - uTime * 0.8 + sin(vW.x * 0.5) * 1.2);
        float r2 = sin((vW.x + vW.z) * 0.82 - uTime * 0.55) * sin((vW.x - vW.z) * 1.05 + uTime * 0.62);
        float rip = r1 * 0.6 + r2 * 0.4;
        float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 2.4);
        vec3 deep = vec3(0.006, 0.034, 0.048);
        vec3 shallow = vec3(0.018, 0.082, 0.094);
        vec3 col = mix(deep, shallow, smoothstep(-0.45, 0.65, rip));
        col += vec3(0.085, 0.215, 0.225) * fres * (0.45 + 0.14 * r2);
        col += vec3(0.05, 0.12, 0.11) * uAwake * fres;
        // moon glints
        vec3 N = normalize(vec3(rip * 0.28 + r2 * 0.14, 1.0, r2 * 0.28 - rip * 0.14));
        vec3 moonDir = normalize(vec3(-0.36, 0.20, -0.90));
        vec3 R = reflect(-moonDir, N);
        float spec = pow(max(dot(R, V), 0.0), 90.0);
        col += vec3(0.62, 0.86, 0.82) * spec * 1.7;
        float glint = smoothstep(0.82, 1.0, rip) * smoothstep(0.15, 0.75, fres);
        col += vec3(0.10, 0.22, 0.23) * glint * 0.55;
        // lantern pools reflecting in the marsh
        for (int i = 0; i < 8; i++) {
          vec2 d = vW.xz - uGlowPos[i].xz;
          float dist2 = dot(d, d);
          float pool = 1.0 / (1.0 + dist2 * 0.19 + dist2 * dist2 * 0.0016);
          float shimmer = 0.72 + 0.28 * sin(vW.x * 3.1 + vW.z * 2.3 + uTime * 1.7 + float(i) * 2.1);
          col += uGlowCol[i] * pool * shimmer * uGlowAmt * (0.32 + 0.08 * uAwake);
        }
        float dcam = length(cameraPosition - vW);
        float f = 1.0 - exp(-(dcam * uFogDensity) * (dcam * uFogDensity));
        col = mix(col, uFogColor, clamp(f, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(300, 300, 110, 110), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0, -4);
  scene.add(water);

  // ---------------- mist sprites ----------------
  function makeGlowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.75)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
  }
  const glowTex = makeGlowTexture();
  function makeMistTexture() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 70, 4, 128, 70, 124);
    g.addColorStop(0, 'rgba(190,228,222,0.55)'); g.addColorStop(0.55, 'rgba(150,205,205,0.22)'); g.addColorStop(1, 'rgba(120,180,190,0)');
    x.save(); x.translate(128, 70); x.scale(1, 0.5); x.translate(-128, -70); x.fillStyle = g; x.fillRect(0, 0, 256, 140); x.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const mistTex = makeMistTexture();
  const mists = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, opacity: 0.16 + Math.random() * 0.1, depthWrite: false, color: 0xa9d8d2 }));
    const a = (i / 14) * TAU + Math.random() * 0.4;
    const r = 11 + Math.random() * 24;
    m.position.set(Math.cos(a) * r, 0.9 + Math.random() * 1.3, -5 + Math.sin(a) * r);
    const s = 11 + Math.random() * 10;
    m.scale.set(s, s * 0.34, 1);
    m.userData = { baseX: m.position.x, phase: Math.random() * TAU, speed: 0.12 + Math.random() * 0.14 };
    scene.add(m); mists.push(m);
  }

  // ---------------- dynamic point lights (kept few for perf) ----------------
  const pointLights = [];
  function addPoint(color, intensity, dist, x, y, z, flicker = 0.08) {
    const l = new THREE.PointLight(color, intensity, dist, 2.0);
    l.position.set(x, y, z); l.userData = { base: intensity, phase: Math.random() * 10, flicker };
    scene.add(l); pointLights.push(l); return l;
  }
  addPoint(0xffb066, 2.7, 11, 0, 2.8, 16.4, 0.06);        // pier lamps
  addPoint(0xffc27a, 3.8, 14, 0, 3.4, -5.2, 0.05);        // belfry porch
  addPoint(0xffa85c, 2.0, 10, -6.6, 2.3, -4.6, 0.05);     // cottage 1 windows / porch
  addPoint(0xffa85c, 2.0, 10, 8.0, 2.3, -5.0, 0.05);      // cottage 2
  const emberLight = addPoint(0xff6a45, 2.8, 11, -17.6, 2.3, -6.05, 0.12);
  const mothLight = addPoint(0x6fb9ff, 2.8, 11, 16.8, 2.6, 4.0, 0.1);
  const mossLight = addPoint(0xffdc6a, 2.8, 11, 2.8, 2.4, -21.6, 0.1);
  const bellLight = addPoint(0xffc074, 0, 30, 0, 8.6, -10.5, 0.04);

  // ---------------- load assets ----------------
  const ASSET_LIST = [
    'islet_start', 'islet_main', 'islet_reedmere', 'islet_mothrise', 'islet_moonwell',
    'belfry', 'stilt_cottage', 'boardwalk', 'lantern_post', 'skiff', 'moonwell', 'ash_shrine',
    'moth_armillary', 'glowcaps', 'lantern_willow', 'reeds', 'arrival_pier', 'wick', 'pell',
  ];
  let loadedCount = 0;
  const loadFill = $('#load-fill'); const loadText = $('#load-text');
  const loader = new GLTFLoader();
  const loadPhase = ['Kindling the wicks…', 'Raising the belfry…', 'Waking the willows…', 'Filling the lanterns…'];
  const assets = {};
  for (const name of ASSET_LIST) {
    try {
      assets[name] = await loader.loadAsync(`assets/models/${name}.glb`);
    } catch (e) {
      console.error('Asset failed', name, e);
      showFallback(`Could not load ${name}.glb`);
      return;
    }
    loadedCount++;
    if (loadFill) loadFill.style.width = `${Math.round((loadedCount / ASSET_LIST.length) * 100)}%`;
    if (loadText) loadText.textContent = loadPhase[Math.min(loadPhase.length - 1, Math.floor((loadedCount / ASSET_LIST.length) * loadPhase.length))];
  }

  // ---------------- materials: HDR-ish glow tuning ----------------
  const GLOW = {
    glow_warm: 2.1, glow_lamp: 2.4, glowcap_gills: 1.6, glowcap_warm: 1.35, glow_mint: 1.8,
    glow_moonwater: 1.35, glow_moonstar: 2.0, glow_coral: 2.3, glow_ember: 2.0,
    glow_willowpod: 2.0, glow_willowteal: 1.75, glow_gold: 1.8,
    glow_lantern_coral: 0.14, glow_lantern_blue: 0.14, glow_lantern_gold: 0.14, glow_beacon: 0.02,
  };
  const NO_SHADOW_CAST = new Set(['path_stone', 'path_stone_dark', 'shore_pebble', 'moss', 'moss_deep', 'moss_leaf',
    'islet_moss', 'islet_moss_hi', 'reed_green', 'reed_stalk', 'reed_cattail', 'willow_leaf', 'willow_strand',
    'stem_pale', 'dock_rope', 'post_iron', 'belfry_iron', 'pier_pile', 'balusters', 'glow_warm', 'glow_lamp', 'glowcap_gills', 'glowcap_warm']);
  const dynMats = new Map(); // base name -> { mats:Set, value, target }
  for (const b of ['glow_lantern_coral', 'glow_lantern_blue', 'glow_lantern_gold', 'glow_beacon']) dynMats.set(b, { mats: new Set(), value: GLOW[b], target: GLOW[b] });
  const dynBase = (n) => n.replace(/\.\d+$/, '');
  function tuneMaterial(mat) {
    if (!mat) return;
    const base = dynBase(mat.name || '');
    if (base in GLOW && mat.emissive) {
      if (dynMats.has(base)) { dynMats.get(base).mats.add(mat); mat.emissiveIntensity = dynMats.get(base).value; }
      else mat.emissiveIntensity = GLOW[base];
    }
    if (base === 'islet_moss' || base === 'islet_moss_hi') { mat.roughness = 0.98; }
    if (base === 'islet_rock') { mat.roughness = 0.9; }
  }
  function prep(root, cast = true, receive = true) {
    root.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      let noCast = false;
      for (const m of mats) { tuneMaterial(m); if (m && NO_SHADOW_CAST.has(dynBase(m.name || ''))) noCast = true; }
      o.castShadow = cast && !noCast;
      o.receiveShadow = receive;
    });
  }
  function place(name, x, y, z, ry = 0, opts = {}) {
    const src = assets[name].scene.clone(true);
    const sc = opts.scale ?? 1;
    prep(src, opts.cast !== false, opts.receive !== false);
    const g = new THREE.Group();
    g.add(src);
    g.position.set(x, y, z); g.rotation.y = ry; g.scale.set(sc * (opts.sx ?? 1), sc * (opts.sy ?? 1), sc * (opts.sz ?? 1));
    scene.add(g);
    return g;
  }

  // ---------------- spawn the fen ----------------
  place('islet_start', 0, GY, 11.5, 0, { cast: false });
  place('islet_main', 0, GY, -8, 0, { cast: false });
  place('islet_reedmere', -18, GY, -6, 0, { cast: false });
  place('islet_mothrise', 17.5, GY, 3.5, 0, { cast: false });
  place('islet_moonwell', 2.8, GY, -23.2, 0, { cast: false });
  for (const b of BRIDGES) place('boardwalk', b.x, GY, b.z, b.ry, { sz: b.len });
  place('arrival_pier', 0, GY - 0.01, 15.15, 0);

  // hero belfry + bell pivot
  const belfry = place('belfry', 0, GY, -10.5, 0);
  let bellPivot = null;
  {
    const bellNode = belfry.getObjectByName('bell');
    if (bellNode) {
      belfry.updateMatrixWorld(true);
      bellPivot = new THREE.Group();
      bellPivot.position.set(0, 5.12, 0);
      belfry.add(bellPivot);
      bellPivot.attach(bellNode);
    } else { console.warn('bell node not found'); }
  }
  const beaconNode = belfry.getObjectByName('beacon');

  place('stilt_cottage', -7.4, GY - 0.96, -10.4, 0.18);
  place('stilt_cottage', 8.9, GY - 0.96, -9.0, -0.55, { scale: 0.94 });
  place('moonwell', 2.8, GY, -23.2, 0);
  place('ash_shrine', -19.5, GY, -6.1, Math.PI / 2);
  place('moth_armillary', 17.8, GY, 2.6, 0.35);

  // lantern posts
  const POSTS = [[3.35, 10.4, -0.4], [2.5, -1.6, 0.2], [-4.6, -9.2, 0.8], [5.6, -12.2, 1.4], [-14.5, -4.5, 0.4], [15.0, 6.6, 2.4], [-0.9, -21.4, 0.1]];
  for (const [x, z, r] of POSTS) place('lantern_post', x, GY, z, r);

  // glowing mushroom clusters
  const CAPS = [[3.72, 13.3, 0.4, 0.72], [1.75, 14.55, 2.2, 0.6], [-9.4, -8.9, 1.0, 1.05], [8.6, -11.2, 2.4, 1.0],
    [-15.8, -3.8, 0.7, 0.95], [-20.6, -8.2, 2.6, 0.9], [19.6, 1.2, 1.4, 1.0], [5.4, -22.2, 1.9, 1.0], [-1.4, -24.0, 2.7, 0.92]];
  for (const [x, z, r, s] of CAPS) place('glowcaps', x, GY, z, r, { scale: s });

  // lantern willows
  const WILLOWS = [[-3.25, 12.6, 0.5, 1.06], [-9.7, -11.6, 1.1, 1.22], [8.2, -12.1, 2.2, 1.14], [20.0, 5.6, 1.8, 1.12], [6.2, -24.3, 0.4, 1.16]];
  for (const [x, z, r, s] of WILLOWS) place('lantern_willow', x, GY, z, r, { scale: s });

  // reeds (no collision - soft shoreline dressing)
  const REEDS = [[-4.9, 13.5, 0.3, 1.25], [4.6, 15.8, 1.4, 1.4], [-3.6, 16.3, 2.2, 1.3], [5.0, 12.2, 2.7, 1.15],
    [3.6, 17.4, 0.8, 1.2], [-3.5, 18.2, 1.9, 1.3], [-11.6, -11.8, 0.4, 1.4], [11.2, -10.6, 1.2, 1.35], [4.8, -2.8, 2.4, 1.15],
    [-11.9, -8.6, 0.9, 1.25], [-21.8, -7.2, 1.8, 1.45], [-21.4, -4.2, 2.5, 1.3], [-17.2, -9.5, 0.6, 1.35],
    [21.4, 3.0, 1.1, 1.4], [20.9, 1.0, 2.4, 1.25], [-1.5, -22.4, 0.2, 1.3], [6.4, -24.8, 1.5, 1.4], [0.5, -26.2, 2.8, 1.3]];
  for (const [x, z, r, s] of REEDS) place('reeds', x, -0.12, z, r, { scale: s, cast: false });

  // moored skiffs
  place('skiff', 5.5, 0.02, 16.6, 0.65, { scale: 1.05 });
  place('skiff', -15.1, 0.02, -9.4, -0.5, { scale: 1.0 });
  place('skiff', -1.9, 0.02, -25.6, 2.2, { scale: 0.95 });

  // ---------------- characters ----------------
  const wickGltf = assets.wick, pellGltf = assets.pell;
  const wickModel = wickGltf.scene;
  wickModel.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; } });
  const wickRoot = new THREE.Group(); wickRoot.add(wickModel); scene.add(wickRoot);
  const wickMixer = new THREE.AnimationMixer(wickModel);
  const wickActions = {};
  for (const clip of wickGltf.animations) { const a = wickMixer.clipAction(clip); wickActions[clip.name] = a; }
  let wickAnim = 'Idle';
  wickActions.Idle?.play();
  wickActions.Idle && (wickActions.Idle.weight = 1);
  wickActions.Walk && (wickActions.Walk.weight = 0);
  // warm lantern light carried by Wick
  const wickLight = new THREE.PointLight(0xffb168, 1.6, 7, 2.0);
  wickLight.position.set(-0.72, 1.45, 0.24); wickLight.userData = { base: 1.6, phase: 1.0, flicker: 0.1 };
  wickRoot.add(wickLight);
  const wickHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc27a, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
  wickHalo.scale.set(1.15, 1.15, 1); wickHalo.position.set(-0.72, 1.42, 0.24); wickRoot.add(wickHalo);

  const pellModel = pellGltf.scene;
  pellModel.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; } });
  const pellRoot = new THREE.Group(); pellRoot.add(pellModel); scene.add(pellRoot);
  pellRoot.position.set(PELL_POS.x, GY, PELL_POS.z); pellRoot.rotation.y = -0.72;
  const pellMixer = new THREE.AnimationMixer(pellModel);
  const pellActions = {};
  for (const clip of pellGltf.animations) { const a = pellMixer.clipAction(clip); pellActions[clip.name] = a; }
  pellActions.Idle?.play();
  let pellTalking = 0;
  const pellAura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x9fffe0, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
  pellAura.scale.set(1.0, 1.0, 1); pellAura.position.set(-0.63, 2.78, 0.36); pellRoot.add(pellAura);

  // ---------------- motes & belfry progress lamps ----------------
  const glowMat = (color, opacity = 0.85, scale = 1) => new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  const moteGroups = new Map();
  const beamGeo = new THREE.CylinderGeometry(0.05, 0.42, 13, 12, 1, true);
  for (const m of MOTES) {
    const g = new THREE.Group(); g.position.copy(m.pos); scene.add(g);
    const coreMat = new THREE.MeshBasicMaterial({ color: m.color, toneMapped: false });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 1), coreMat); g.add(core);
    const halo = new THREE.Sprite(glowMat(m.color, 0.78)); halo.scale.set(1.7, 1.7, 1); g.add(halo);
    const halo2 = new THREE.Sprite(glowMat(m.color, 0.22)); halo2.scale.set(4.0, 4.0, 1); g.add(halo2);
    for (let k = 0; k < 2; k++) {
      const ringMat = new THREE.MeshBasicMaterial({ color: m.color, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38 + k * 0.16, 0.018, 6, 40), ringMat); g.add(ring);
      g.userData['ring' + k] = ring;
    }
    const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(m.color) }, uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uTime; varying vec2 vUv; void main(){ float fade = pow(1.0 - vUv.y, 2.6) * smoothstep(0.0, 0.08, vUv.y); float shimmer = 0.8 + 0.2 * sin(uTime * 1.6 + vUv.y * 26.0); gl_FragColor = vec4(uColor * 1.15, fade * 0.105 * shimmer); }` });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.34, 13, 16, 1, true), beamMat); beam.position.y = 6.5; g.add(beam);
    const groundGlow = new THREE.Sprite(glowMat(m.color, 0.5)); groundGlow.scale.set(3.0, 1.6, 1); groundGlow.position.y = -1.35; g.add(groundGlow);
    const ml = new THREE.PointLight(m.color, 1.6, 6, 2.0); ml.position.set(0, 0.2, 0); g.add(ml);
    g.userData = { ...g.userData, color: m.color, hover: Math.random() * TAU, light: ml, halo, halo2, core, beam, beamMat };
    moteGroups.set(m.id, g);
  }
  // three lamp sockets on the belfry front arch
  const belfryLamps = [];
  for (const m of MOTES) {
    const p = m.target;
    const mat = new THREE.MeshStandardMaterial({ color: 0x1b2a2c, emissive: new THREE.Color(m.color), emissiveIntensity: 0.02, roughness: 0.35, metalness: 0.2 });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), mat); orb.position.copy(p); scene.add(orb);
    // little iron cage ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.028, 8, 24), new THREE.MeshStandardMaterial({ color: 0x10181a, metalness: 0.8, roughness: 0.4 }));
    ring.position.copy(p); ring.rotation.x = Math.PI / 2; scene.add(ring);
    const halo = new THREE.Sprite(glowMat(m.color, 0.0)); halo.position.copy(p); halo.scale.set(1.8, 1.8, 1); scene.add(halo);
    const light = new THREE.PointLight(m.color, 0, 12, 2.0); light.position.copy(p); scene.add(light);
    belfryLamps.push({ orb, mat, halo, light, lit: 0, targetLit: 0, color: m.color });
  }
  // bell call marker (appears when all three motes are carried)
  const bellMarker = new THREE.Group(); bellMarker.position.set(BELL_POINT.x, 2.1, BELL_POINT.z + 0.25); bellMarker.visible = false; scene.add(bellMarker);
  const bmHalo = new THREE.Sprite(glowMat(0xffcf82, 0.9)); bmHalo.scale.set(2.6, 2.6, 1); bellMarker.add(bmHalo);
  const bmCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshBasicMaterial({ color: 0xffe2a8, toneMapped: false })); bellMarker.add(bmCore);
  const bmBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.38, 9, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffcf82, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  bmBeam.position.y = 4.3; bellMarker.add(bmBeam);
  const bmRing = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.09, 48), new THREE.MeshBasicMaterial({ color: 0xffcf82, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  bmRing.rotation.x = -Math.PI / 2; bmRing.position.set(BELL_POINT.x, 0.04, BELL_POINT.z); bmRing.visible = false; scene.add(bmRing);

  // ---------------- fireflies (GPU points) ----------------
  const FF_COUNT = 300;
  const ffPos = new Float32Array(FF_COUNT * 3), ffPhase = new Float32Array(FF_COUNT), ffSize = new Float32Array(FF_COUNT), ffCol = new Float32Array(FF_COUNT * 3);
  const ffCenters = [
    [0, 11.5, 4.6], [0, -6, 8.5], [-18, -6, 4.2], [17.5, 3.5, 4.5], [2.8, -23.2, 4.0], [-3.25, 12.6, 2.5], [-9.7, -11.6, 2.5],
    [8.2, -12.1, 2.5], [20.0, 5.6, 2.4], [6.2, -24.3, 2.4], [-19.5, -6.1, 2.6], [17.8, 2.6, 2.6], [2.8, -23.2, 2.2],
  ];
  const palette = [[0.65, 1.0, 0.72], [1.0, 0.86, 0.48], [0.55, 0.9, 1.0], [1.0, 0.62, 0.42]];
  for (let i = 0; i < FF_COUNT; i++) {
    const c = ffCenters[i % ffCenters.length];
    const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * c[2];
    ffPos[i * 3] = c[0] + Math.cos(a) * r; ffPos[i * 3 + 1] = 0.7 + Math.random() * 3.6; ffPos[i * 3 + 2] = c[1] + Math.sin(a) * r;
    ffPhase[i] = Math.random() * 10; ffSize[i] = 1.1 + Math.random() * 1.3;
    const pc = palette[Math.floor(Math.random() * palette.length)];
    ffCol[i * 3] = pc[0]; ffCol[i * 3 + 1] = pc[1]; ffCol[i * 3 + 2] = pc[2];
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  ffGeo.setAttribute('aPhase', new THREE.BufferAttribute(ffPhase, 1));
  ffGeo.setAttribute('aSize', new THREE.BufferAttribute(ffSize, 1));
  ffGeo.setAttribute('aColor', new THREE.BufferAttribute(ffCol, 3));
  const ffUniforms = { uTime: { value: 0 }, uAwake: { value: 0 }, uPR: { value: renderer.getPixelRatio() } };
  const ffMat = new THREE.ShaderMaterial({
    uniforms: ffUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aPhase; attribute float aSize; attribute vec3 aColor; uniform float uTime; uniform float uAwake; uniform float uPR;
      varying vec3 vColor; varying float vAlpha;
      void main(){
        vec3 p = position;
        p.x += sin(uTime * 0.42 + aPhase * 6.28) * 0.75 + sin(uTime * 0.17 + aPhase * 12.0) * 0.4;
        p.y += sin(uTime * 0.55 + aPhase * 9.0) * 0.4;
        p.z += cos(uTime * 0.37 + aPhase * 5.0) * 0.75;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.5 + 0.5 * sin(uTime * (1.8 + aPhase * 0.25) + aPhase * 20.0);
        float born = smoothstep(0.0, 0.35, fract(aPhase * 0.37) + uAwake * 0.4);
        gl_PointSize = aSize * (0.8 + 0.6 * uAwake) * (0.55 + 0.45 * tw) * uPR * (105.0 / max(1.0, -mv.z));
        vColor = aColor; vAlpha = (0.45 + 0.55 * tw) * (0.55 + 0.45 * uAwake);
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vAlpha;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor * (0.7 + a * 1.4), a * vAlpha);
      }`,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat); fireflies.frustumCulled = false; scene.add(fireflies);

  // ---------------- runtime state ----------------
  const state = {
    mode: 'title', done: false, allCollected: false, started: false, elapsed: 0, runTime: 0,
    collected: { ember: false, moth: false, moss: false }, count: 0,
    interactTarget: null, promptKey: '', speechTimer: 0, interactLock: 0, introT: 1,
    cineT: 0, completeShown: false, bellSwing: 0, ringing: false, wakeT: 0,
  };
  const player = { x: 0, z: 13.1, y: GY, heading: Math.PI, vx: 0, vz: 0, speed: 0 };
  let camYaw = 0, camPitch = 0.35, camDist = isCoarse ? 9.2 : 8.3;
  const camTarget = new THREE.Vector3(0, GY + 1.25, 13.1);
  const lookAt = new THREE.Vector3(0, GY + 1.25, 13.1);
  const introFromPos = new THREE.Vector3(), introFromLook = new THREE.Vector3();
  const cineFromPos = new THREE.Vector3(), cineFromLook = new THREE.Vector3();
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
  let titleAngle = -0.55;
  let stepAccum = 0;

  // ---------------- wisps (mote → belfry) ----------------
  const wisps = [];
  function launchWisp(mote, index) {
    const mg = moteGroups.get(mote.id);
    const start = mg ? mg.position.clone() : mote.pos.clone();
    const startPos = new THREE.Vector3(player.x - 0.7, 1.45, player.z);
    start.copy(startPos);
    const mat = new THREE.MeshBasicMaterial({ color: mote.color, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), mat); scene.add(mesh);
    const halo = new THREE.Sprite(glowMat(mote.color, 0.95)); halo.scale.set(1.6, 1.6, 1); mesh.add(halo);
    // arc control point
    const mid = startPos.clone().lerp(mote.target, 0.5); mid.y += 6.0 + Math.random() * 1.5; mid.x += (Math.random() - 0.5) * 4;
    wisps.push({ mesh, halo, start: startPos, mid, end: mote.target.clone(), t: 0, dur: 1.9, mote, index });
  }
  function updateWisps(dt) {
    for (let i = wisps.length - 1; i >= 0; i--) {
      const w = wisps[i]; w.t += dt / w.dur;
      const t = Math.min(1, w.t), e = smooth(t);
      // quadratic bezier
      tmpV.lerpVectors(w.start, w.mid, e); tmpV2.lerpVectors(w.mid, w.end, e); w.mesh.position.lerpVectors(tmpV, tmpV2, e);
      const s = 1.0 + Math.sin(t * Math.PI) * 0.8; w.halo.scale.set(1.6 * s, 1.6 * s, 1);
      w.mesh.position.x += Math.sin(t * 22 + w.index) * 0.16 * (1 - t);
      if (t >= 1) {
        scene.remove(w.mesh); w.mesh.geometry.dispose(); w.mesh.material.dispose(); w.halo.material.dispose();
        const lamp = belfryLamps[w.index]; if (lamp) { lamp.targetLit = 1; audio.tick(); }
        wisps.splice(i, 1);
      }
    }
  }

  // ---------------- glints / completion particles ----------------
  const burst = { active: false, pts: null, vel: null, life: 0, dur: 6.0, geo: null };
  function spawnBurst() {
    const N = 280; const pos = new Float32Array(N * 3), col = new Float32Array(N * 3); const vel = new Float32Array(N * 3);
    const cols = [[1.0, 0.78, 0.36], [0.6, 1.0, 0.82], [1.0, 0.48, 0.34], [0.55, 0.82, 1.0], [1.0, 0.9, 0.5]];
    for (let i = 0; i < N; i++) {
      const a = Math.random() * TAU, rr = 1.2 + Math.random() * 3.2, h = 2.2 + Math.random() * 9.5;
      pos[i * 3] = Math.cos(a) * rr; pos[i * 3 + 1] = h; pos[i * 3 + 2] = -10.5 + Math.sin(a) * rr;
      const sp = 1.4 + Math.random() * 3.8;
      vel[i * 3] = Math.cos(a) * sp + (Math.random() - 0.5) * 1.5; vel[i * 3 + 1] = 0.8 + Math.random() * 3.6; vel[i * 3 + 2] = Math.sin(a) * sp + (Math.random() - 0.5) * 1.5;
      const c = cols[Math.floor(Math.random() * cols.length)];
      col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.42, map: glowTex, vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
    burst.active = true; burst.pts = pts; burst.vel = vel; burst.life = 0; burst.geo = geo;
  }
  const waves = [];
  function spawnWave(delay, color) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.055, 96), mat);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(0, 0.09 + waves.length * 0.012, -10.5); mesh.scale.setScalar(0.4); mesh.visible = false; scene.add(mesh);
    waves.push({ mesh, mat, t: -delay, dur: 4.4 });
  }
  spawnWave(0.0, 0xffd27a); spawnWave(0.35, 0xa9f0cf); spawnWave(0.7, 0x86c9ff);

  // ---------------- UI wiring ----------------
  const hud = $('#hud'), hints = $('#hints'), soundBtn = $('#sound-toggle'), promptEl = $('#prompt'), promptKey = $('#prompt-key'), promptLabel = $('#prompt-label');
  const speechEl = $('#speech'), speechText = $('#speech-text'), objectiveText = $('#objective-text'), pipsEl = $('#pips');
  const loadingEl = $('#loading'), titleEl = $('#title'), completeEl = $('#complete');
  const interactBtn = $('#interact-btn');

  function updatePips() {
    for (const m of MOTES) { pipsEl.querySelector(`[data-pip="${m.pip}"]`)?.classList.toggle('lit', !!state.collected[m.id]); }
    pipsEl.setAttribute('aria-label', `Lost lights gathered: ${state.count} of 3`);
  }
  function updateObjective() {
    if (state.done) objectiveText.textContent = 'The fen is awake';
    else if (state.allCollected) objectiveText.textContent = 'Ring the Belfry Bell';
    else if (state.count > 0) objectiveText.textContent = 'Carry the lights home';
    else objectiveText.textContent = 'Wake the Belfry';
    pipsEl.querySelectorAll('.pip').forEach((p, i) => {
      const m = MOTES[i];
      if (state.allCollected && !state.done) p.style.animation = 'none';
      p.style.animation = (state.allCollected && !state.done) ? 'pipPulse 1.2s ease-in-out infinite' : '';
    });
  }
  const styleEl = document.createElement('style');
  styleEl.textContent = '@keyframes pipPulse{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-2px) scale(1.12)}}';
  document.head.appendChild(styleEl);

  soundBtn.addEventListener('click', () => {
    const muted = !audio.muted; audio.setMuted(muted); soundBtn.classList.toggle('muted', muted);
    soundBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  });

  let speechHideAt = 0;
  function say(text, duration = 6.0) {
    speechText.textContent = text; speechEl.classList.remove('hidden'); speechHideAt = performance.now() + duration * 1000;
  }
  function hideSpeech() { speechEl.classList.add('hidden'); speechHideAt = 0; }

  $('#enter-btn').addEventListener('click', async () => {
    if (state.mode !== 'title') return;
    await audio.start();
    audio.tick();
    state.mode = 'playing'; state.started = true; state.runTime = 0;
    titleEl.classList.add('hidden'); hud.classList.remove('hidden'); hints.classList.remove('hidden'); soundBtn.classList.remove('hidden');
    camYaw = 0; camPitch = 0.35; camDist = isCoarse ? 9.2 : 8.3;
    introFromPos.copy(camera.position); introFromLook.copy(lookAt);
    state.introT = 0;
    // welcome from Old Pell after a beat
    setTimeout(() => { if (state.started && !state.done && state.mode === 'playing') { say('Evening, little wick. The bell has lost its three lights. Bring them home and the whole fen will wake.', 5.2); pellTalk(true); } }, 1600);
  });
  $('#wander-btn').addEventListener('click', () => {
    if (state.mode !== 'complete') return;
    state.mode = 'explore'; completeEl.classList.add('hidden');
    introFromPos.copy(camera.position); introFromLook.copy(lookAt); state.introT = 0;
    camYaw = 0; camPitch = 0.36; camDist = isCoarse ? 9.2 : 8.5;
    audio.tick();
    setTimeout(() => { if (state.mode === 'explore') say('Hear that? The whole fen is singing now. Stay as long as you like.', 5.5); }, 900);
  });

  function pellTalk(fromProximity = false) {
    if (!pellActions.Talk) return;
    pellTalking = 2.0;
    const talk = pellActions.Talk;
    talk.reset(); talk.setLoop(THREE.LoopOnce, 1); talk.clampWhenFinished = true; talk.setEffectiveWeight(1); talk.play();
    if (pellActions.Idle) pellActions.Idle.crossFadeTo(talk, 0.2, false);
    audio.talkBlip();
  }

  // ---------------- collision ----------------
  function isWalkable(x, z) {
    let ok = false;
    for (const c of ISLETS) { const dx = (x - c.x) / c.rx, dz = (z - c.z) / c.rz; if (dx * dx + dz * dz <= 1) { ok = true; break; } }
    if (!ok) {
      if (x > PIER.x0 && x < PIER.x1 && z > PIER.z0 && z < PIER.z1) ok = true;
    }
    if (!ok) {
      for (const b of BRIDGES) {
        const dx = x - b.x, dz = z - b.z;
        const ca = Math.cos(b.ry), sa = Math.sin(b.ry);
        // inverse rotate around Y: local = R(-ry) * world
        const lx = dx * ca - dz * sa, lz = dx * sa + dz * ca;
        if (Math.abs(lx) < b.hw && Math.abs(lz) < b.half) { ok = true; break; }
      }
    }
    if (!ok) return false;
    // belfry front steps (keep the player at the stair foot, where the bell rope is within reach)
    if (Math.abs(x) < 1.9 && z > -6.3 && z < -4.42) return false;
    for (const o of OBSTACLES) { const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz < o.r * o.r) return false; }
    return true;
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

  // pointer orbit / drag look on canvas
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
    camYaw -= dx * (isCoarse ? 0.0065 : 0.0048);
    camPitch = clamp(camPitch + dy * (isCoarse ? 0.0045 : 0.0036), 0.16, 0.96);
  });
  const endDrag = (e) => { if (e.pointerId === dragId) { dragId = null; canvas.classList.remove('dragging'); } };
  canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', (e) => { if (state.mode !== 'playing' && state.mode !== 'explore') return; e.preventDefault(); camDist = clamp(camDist + e.deltaY * 0.006, 5.2, 10.6); }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // virtual joystick
  const joy = { x: 0, y: 0, id: null };
  const joyEl = $('#joystick'), knob = $('#joystick-knob');
  function joyMove(e) {
    const r = joyEl.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const max = r.width * 0.34; const len = Math.hypot(dx, dy);
    if (len > max) { dx *= max / len; dy *= max / len; }
    joy.x = dx / max; joy.y = -dy / max;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  joyEl.addEventListener('pointerdown', (e) => { joy.id = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e); e.preventDefault(); });
  joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) joyMove(e); });
  const joyEnd = (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.x = 0; joy.y = 0; knob.style.transform = 'translate(0px, 0px)'; } };
  joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
  interactBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); triggerInteract(); });

  // ---------------- interactions ----------------
  function findInteractable() {
    if (state.mode !== 'playing' && state.mode !== 'explore') return null;
    if (state.interactLock > 0) return null;
    // bell first when eligible
    const db = Math.hypot(player.x - BELL_POINT.x, player.z - BELL_POINT.z);
    if (!state.done && state.allCollected && db < 2.5) return { type: 'bell', label: 'Ring the Belfry Bell' };
    // pell
    const dp = Math.hypot(player.x - PELL_POS.x, player.z - PELL_POS.z);
    if (dp < 2.45) return { type: 'pell', label: state.done ? 'Talk to Old Pell' : 'Ask Old Pell' };
    // motes
    for (const m of MOTES) {
      if (state.collected[m.id]) continue;
      const d = Math.hypot(player.x - m.pos.x, player.z - m.pos.z);
      if (d < 2.05) return { type: 'mote', mote: m, label: `Gather the ${m.name}` };
    }
    return null;
  }
  function triggerInteract() {
    if (state.mode !== 'playing' && state.mode !== 'explore') return;
    const t = state.interactTarget;
    if (!t) return;
    if (t.type === 'mote') collectMote(t.mote);
    else if (t.type === 'pell') talkToPell();
    else if (t.type === 'bell') startCompletion();
  }
  function talkToPell() {
    if (pellTalking > 0.2) return;
    pellTalk();
    if (state.done) say('Hear that? The whole fen is singing now. Stay as long as you like.', 5.5);
    else if (state.allCollected) say('All three! Now carry them to the belfry steps and wake the old bell. Ring it true, little wick.', 6.0);
    else if (state.count === 0) say('Three lights are lost: an ember in the reeds, a moth at the rise, and a moss-light by the moonwell. Follow the beams — they will not hide from you.', 7.0);
    else if (state.count === 1) say('One light hums in your lantern. Two still wander the marsh — look for the colored beams beyond the boardwalks.', 6.0);
    else say('Two lights carried, one still out there. You are nearly home, little wick.', 5.5);
    state.interactLock = 0.5;
    if (wickActions.Interact) { setWickAnim('Interact', true); state.interactLock = 0.9; setTimeout(() => { state.interactLock = 0; restoreWickLocomotion(); }, 950); }
  }
  function collectMote(m) {
    if (state.collected[m.id]) return;
    state.collected[m.id] = true; state.count++;
    const idx = MOTES.indexOf(m);
    const g = moteGroups.get(m.id); if (g) { scene.remove(g); }
    launchWisp(m, idx);
    updatePips(); updateObjective();
    audio.chime(idx);
    // register material targets for authored lanterns
    for (const nm of m.mats) { const dm = dynMats.get(nm); if (dm) dm.target = 2.5; }
    // station light celebration
    const sl = [emberLight, mothLight, mossLight][idx]; if (sl) { sl.userData.base = 4.2; sl.intensity = 4.4; }
    // wick reacts
    if (wickActions.Interact) { setWickAnim('Interact', true); state.interactLock = 0.75; }
    setTimeout(() => { state.interactLock = 0; restoreWickLocomotion(); }, 820);
    if (state.count === 3) {
      state.allCollected = true;
      bellMarker.visible = true; bmRing.visible = true;
      updateObjective();
      setTimeout(() => { audio.tick(); }, 500);
    }
    // gentle camera-relative nudge: face the mote
    player.heading = Math.atan2(m.pos.x - player.x, m.pos.z - player.z);
  }
  function setWickAnim(name, once = false) {
    const next = wickActions[name]; if (!next) return;
    if (wickAnim === name && !once) return;
    const prev = wickActions[wickAnim];
    next.reset(); next.enabled = true; next.setEffectiveTimeScale(1); next.setEffectiveWeight(1);
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); next.clampWhenFinished = once; next.play();
    if (prev && prev !== next) prev.crossFadeTo(next, 0.22, false);
    wickAnim = name;
  }
  function restoreWickLocomotion() {
    if (state.mode === 'cinematic' || state.mode === 'complete') return;
    setWickAnim(player.speed > 0.35 ? 'Walk' : 'Idle');
  }

  // ---------------- completion ----------------
  function fmtTime(s) { const m = Math.floor(s / 60); const ss = Math.floor(s % 60); return `${m}:${ss < 10 ? '0' : ''}${ss}`; }
  function startCompletion() {
    if (state.done) return;
    state.done = true; state.allCollected = true;
    state.mode = 'cinematic'; state.cineT = 0; state.completeShown = false; state.ringing = true; state.bellSwing = 0;
    state.runTime = state.elapsed;
    hideSpeech(); state.interactTarget = null; promptEl.classList.add('hidden');
    bellMarker.visible = false; bmRing.visible = false;
    objectiveText.textContent = 'The fen is awake';
    if (wickActions.Interact) setWickAnim('Interact', true);
    pellTalk();
    cineFromPos.copy(camera.position); cineFromLook.copy(lookAt);
    audio.bell();
    dynMats.get('glow_beacon').target = 4.8;
    for (const nm of ['glow_lantern_coral', 'glow_lantern_blue', 'glow_lantern_gold']) dynMats.get(nm).target = 2.9;
    for (const b of belfryLamps) b.targetLit = 1;
    belfryLamps.forEach((l, i) => { l.targetLit = 1; });
    bellLight.userData.base = 10; bellLight.intensity = 0.5;
    setTimeout(() => { if (state.done) { spawnBurst(); } }, 160);
    // gently lift all lights
    for (const l of pointLights) { if (l !== bellLight) l.userData.base *= 1.22; }
  }
  function finishCinematic() {
    if (state.completeShown) return;
    state.completeShown = true; state.mode = 'complete';
    $('#complete-time').textContent = fmtTime(state.runTime);
    completeEl.classList.remove('hidden');
    setTimeout(() => $('#wander-btn')?.focus({ preventScroll: true }), 650);
  }

  // ================================================================ UPDATE
  function updatePlayer(dt) {
    let ix = 0, iz = 0;
    if (keys.has('w') || keys.has('arrowup')) iz += 1;
    if (keys.has('s') || keys.has('arrowdown')) iz -= 1;
    if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
    if (keys.has('d') || keys.has('arrowright')) ix += 1;
    ix += joy.x; iz += joy.y;
    const mag = Math.hypot(ix, iz);
    if (mag > 1) { ix /= mag; iz /= mag; }
    const dead = state.interactLock > 0.45 ? 0 : 1;
    const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
    const rightX = Math.cos(camYaw), rightZ = -Math.sin(camYaw);
    const mx = (fwdX * iz + rightX * ix) * dead;
    const mz = (fwdZ * iz + rightZ * ix) * dead;
    const SPEED = 4.1;
    const targetVx = mx * SPEED, targetVz = mz * SPEED;
    player.vx = damp(player.vx, targetVx, 12, dt); player.vz = damp(player.vz, targetVz, 12, dt);
    const dx = player.vx * dt, dz = player.vz * dt;
    let nx = player.x, nz = player.z;
    if (isWalkable(player.x + dx, player.z + dz)) { nx = player.x + dx; nz = player.z + dz; }
    else if (isWalkable(player.x + dx, player.z)) { nx = player.x + dx; }
    else if (isWalkable(player.x, player.z + dz)) { nz = player.z + dz; }
    else { player.vx *= 0.6; player.vz *= 0.6; }
    player.x = nx; player.z = nz;
    // keep inside walkable after slide (safety)
    if (!isWalkable(player.x, player.z)) { /* should not happen */ }
    const moved = Math.hypot(player.vx, player.vz);
    player.speed = moved;
    if (moved > 0.4) {
      const target = Math.atan2(player.vx, player.vz);
      const diff = Math.atan2(Math.sin(target - player.heading), Math.cos(target - player.heading));
      player.heading += diff * Math.min(1, 11 * dt);
      // footsteps
      stepAccum += moved * dt;
      if (stepAccum > 0.62) { stepAccum = 0; audio.step(); }
    } else stepAccum = 0;
    if (state.interactLock <= 0) {
      const want = moved > 0.45 ? 'Walk' : 'Idle';
      if (wickAnim !== want) setWickAnim(want);
      if (wickAnim === 'Walk' && wickActions.Walk) wickActions.Walk.setEffectiveTimeScale(clamp(moved / 3.8, 0.55, 1.25));
    }
    wickRoot.position.set(player.x, GY, player.z);
    // small waddle bob on top of animation so motion reads at distance
    const bob = moved > 0.4 ? Math.abs(Math.sin(state.elapsed * 10.5)) * 0.035 : 0.012 * Math.sin(state.elapsed * 2.1);
    wickRoot.position.y = GY + bob;
    wickRoot.rotation.y = player.heading;
    // pell talks to player when near (auto face slightly)
    const nearPell = Math.hypot(player.x - PELL_POS.x, player.z - PELL_POS.z) < 3.0;
    if (nearPell) {
      const face = Math.atan2(player.x - PELL_POS.x, player.z - PELL_POS.z);
      pellRoot.rotation.y = damp(pellRoot.rotation.y, clamp(face, -1.6, 0.4), 3, dt);
    }
  }

  function updateCamera(dt) {
    const aspect = camera.aspect;
    if (state.mode === 'title' || state.mode === 'loading') {
      titleAngle += dt * 0.035;
      const mob = aspect < 0.8;
      const tgt = mob ? tmpV.set(0.6, 7.6, -9.8) : tmpV.set(-8.0, 5.0, -9.5);
      const R = mob ? 30.5 : 26.5;
      const pos = tmpV2.set(
        mob ? tgt.x + 0.8 + Math.sin(titleAngle * 0.55) * 0.8 : tgt.x - 1.5 + Math.sin(titleAngle * 0.6) * 1.1,
        (mob ? 10.6 : 8.8) + Math.sin(titleAngle * 1.3) * 0.35,
        tgt.z + R);
      camera.position.copy(pos); lookAt.copy(tgt); camera.lookAt(lookAt);
      return;
    }
    if (state.mode === 'cinematic' || state.mode === 'complete') {
      state.cineT += dt;
      const t = state.cineT;
      const e = smooth(clamp(t / 2.3, 0, 1));
      const a = -0.52 + (t - 2.0) * 0.035 + (state.mode === 'complete' ? 0.02 * Math.sin(t * 0.3) : 0);
      const R = aspect < 0.8 ? 23.5 : 18.2;
      const tgt = tmpV.set(0, 6.1, -10.2);
      const desired = tmpV2.set(tgt.x + Math.sin(a) * R, 8.5 + Math.sin(t * 0.22) * 0.45, tgt.z + Math.cos(a) * R);
      const mix = smooth(clamp(t / 2.4, 0, 1));
      camera.position.lerpVectors(cineFromPos, desired, mix);
      lookAt.lerpVectors(cineFromLook, tgt, mix);
      camera.lookAt(lookAt);
      if (state.mode === 'cinematic' && t > 4.6) finishCinematic();
      return;
    }
    // playing / explore: follow camera
    const targetPos = tmpV.set(player.x, GY + 1.38, player.z);
    camTarget.x = damp(camTarget.x, targetPos.x, 14, dt); camTarget.y = damp(camTarget.y, targetPos.y, 8, dt); camTarget.z = damp(camTarget.z, targetPos.z, 14, dt);
    const cp = Math.cos(camPitch), sp = Math.sin(camPitch);
    const desired = tmpV2.set(camTarget.x + Math.sin(camYaw) * camDist * cp, camTarget.y + sp * camDist + 0.4, camTarget.z + Math.cos(camYaw) * camDist * cp);
    // keep camera above water
    desired.y = Math.max(desired.y, 0.7);
    if (state.introT < 1) {
      state.introT += dt / 1.7;
      const e = smooth(clamp(state.introT, 0, 1));
      camera.position.lerpVectors(introFromPos, desired, e);
      lookAt.lerpVectors(introFromLook, camTarget, e);
    } else {
      camera.position.x = damp(camera.position.x, desired.x, 10, dt);
      camera.position.y = damp(camera.position.y, desired.y, 10, dt);
      camera.position.z = damp(camera.position.z, desired.z, 10, dt);
      lookAt.x = damp(lookAt.x, camTarget.x, 12, dt); lookAt.y = damp(lookAt.y, camTarget.y, 12, dt); lookAt.z = damp(lookAt.z, camTarget.z, 12, dt);
    }
    // subtle handheld sway while moving
    if (player.speed > 0.5) camera.position.y += Math.sin(state.elapsed * 8.2) * 0.02;
    camera.lookAt(lookAt);
  }

  function updatePrompt() {
    if (state.mode !== 'playing' && state.mode !== 'explore') { promptEl.classList.add('hidden'); interactBtn.classList.add('dim'); return; }
    const t = findInteractable();
    state.interactTarget = t;
    if (t) {
      if (state.promptKey !== t.type + t.label) { promptLabel.textContent = t.label; state.promptKey = t.type + t.label; }
      promptEl.classList.remove('hidden'); interactBtn.classList.remove('dim');
    } else {
      promptEl.classList.add('hidden'); interactBtn.classList.add('dim'); state.promptKey = '';
    }
  }

  const glowValueUpdate = (dt) => {
    for (const [name, dm] of dynMats) {
      if (Math.abs(dm.value - dm.target) < 0.002) continue;
      dm.value = damp(dm.value, dm.target, 2.6, dt);
      for (const m of dm.mats) m.emissiveIntensity = dm.value;
    }
  };

  function updateWorld(dt) {
    state.elapsed += dt;
    if (state.mode === 'playing' || state.mode === 'explore') state.runTime += dt;
    const t = state.elapsed;
    skyUniforms.uTime.value = t; waterUniforms.uTime.value = t; ffUniforms.uTime.value = t;
    sky.position.copy(camera.position);
    // wake transition
    if (state.done) state.wakeT = Math.min(1, state.wakeT + dt / 3.2);
    const awake = smooth(state.wakeT);
    skyUniforms.uAwake.value = awake; waterUniforms.uAwake.value = awake; ffUniforms.uAwake.value = awake;
    waterUniforms.uGlowAmt.value = 0.78 + 0.35 * awake;
    bloomPass.strength = 0.34 + 0.055 * awake + (state.ringing ? 0.045 * Math.exp(-state.bellSwing * 0.5) : 0);
    moonLight.intensity = 3.0 + 0.12 * awake;
    hemi.intensity = 1.3 + 0.07 * awake;
    glowValueUpdate(dt);

    // firefly supervisor
    // mist drift
    for (const m of mists) { const u = m.userData; m.position.x = u.baseX + Math.sin(t * u.speed + u.phase) * 3.2; m.material.opacity = 0.13 + 0.05 * Math.sin(t * 0.3 + u.phase); }

    // flicker point lights
    for (const l of pointLights) {
      const u = l.userData; const f = 1 + u.flicker * (Math.sin(t * 7.3 + u.phase) * 0.6 + Math.sin(t * 13.1 + u.phase * 2.0) * 0.4);
      if (l !== wickLight) l.intensity = damp(l.intensity, u.base * f, 6, dt);
    }
    wickLight.intensity = 1.6 * (1 + 0.09 * Math.sin(t * 8.1) + 0.05 * Math.sin(t * 15.7));
    wickHalo.material.opacity = 0.27 + 0.05 * Math.sin(t * 8.1);
    pellAura.material.opacity = 0.26 + 0.06 * Math.sin(t * 2.7 + 1) + (pellTalking > 0 ? 0.1 : 0);

    // pell talk timing
    if (pellTalking > 0) {
      pellTalking -= dt;
      if (pellTalking <= 0 && pellActions.Idle) {
        if (pellActions.Talk && pellActions.Talk.isRunning()) pellActions.Talk.crossFadeTo(pellActions.Idle, 0.3, false);
        pellActions.Idle.setEffectiveWeight(1); pellActions.Idle.play();
      }
    }
    // mote hover + spin
    let mi = 0;
    for (const m of MOTES) {
      const g = moteGroups.get(m.id);
      if (g) {
        const ph = g.userData.hover;
        g.position.y = m.pos.y + Math.sin(t * 1.8 + ph) * 0.14;
        g.userData.core.rotation.y += dt * 1.3;
        g.userData.ring0.rotation.x = t * 0.8 + ph; g.userData.ring0.rotation.y = t * 0.55;
        g.userData.ring1.rotation.y = t * 0.7 + ph; g.userData.ring1.rotation.z = t * 0.4;
        const pulse = 1 + 0.1 * Math.sin(t * 2.4 + ph);
        g.userData.halo.scale.set(1.7 * pulse, 1.7 * pulse, 1);
        g.userData.light.intensity = 1.5 + 0.4 * Math.sin(t * 2.7 + ph);
        if (g.userData.beamMat) g.userData.beamMat.uniforms.uTime.value = t;
      }
      mi++;
    }
    // belfry lamps (progress)
    for (const l of belfryLamps) {
      l.lit = damp(l.lit, l.targetLit, 2.8, dt);
      l.mat.emissiveIntensity = 0.02 + l.lit * 3.1;
      l.light.intensity = l.lit * (1.4 + 0.25 * Math.sin(t * 3.1 + l.light.position.x));
      const s = 0.2 + l.lit * (1.45 + 0.12 * Math.sin(t * 3.2 + l.orb.position.x * 2));
      l.halo.material.opacity = l.lit * 0.72; l.halo.scale.set(s, s, 1);
    }
    // beacon glow
    if (state.ringing) {
      state.bellSwing += dt;
      if (bellPivot) bellPivot.rotation.x = Math.sin(state.bellSwing * 4.6) * 0.5 * Math.exp(-state.bellSwing * 0.22);
      bellLight.intensity = damp(bellLight.intensity, (9 + 1.3 * Math.sin(t * 3.0)) * (0.6 + 0.4 * state.wakeT), 3, dt);
    } else if (bellPivot && state.done) {
      if (bellPivot) bellPivot.rotation.x = damp(bellPivot.rotation.x, 0, 1.5, dt);
    }
    // bell marker pulse
    if (bellMarker.visible) {
      const p = 0.5 + 0.5 * Math.sin(t * 3.2);
      bmHalo.scale.setScalar(2.4 + p * 0.8); bmCore.rotation.y = t * 1.6; bmCore.position.y = Math.sin(t * 2.2) * 0.12;
      const cyc = (t * 0.8) % 1; bmRing.scale.setScalar(0.6 + cyc * 3.2); bmRing.material.opacity = (1 - cyc) * 0.55;
    }
    // completion particles
    if (burst.active) {
      burst.life += dt; const k = burst.life, N = burst.vel.length / 3;
      const pos = burst.geo.attributes.position.array, vel = burst.vel;
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        vel[j + 1] -= 0.35 * dt;
        pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
        vel[j] *= (1 - 0.25 * dt); vel[j + 2] *= (1 - 0.25 * dt);
      }
      burst.geo.attributes.position.needsUpdate = true;
      burst.pts.material.opacity = clamp(1 - k / burst.dur, 0, 1) * clamp(k * 4, 0, 1);
      if (k >= burst.dur) { scene.remove(burst.pts); burst.geo.dispose(); burst.pts.material.dispose(); burst.active = false; }
    }
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i]; w.t += dt; if (w.t < 0) continue;
      w.mesh.visible = true; const p = w.t / w.dur;
      w.mesh.scale.setScalar(0.5 + p * 43); w.mat.opacity = Math.pow(clamp(1 - p, 0, 1), 1.7) * 0.85;
      if (p >= 1) { scene.remove(w.mesh); w.mesh.geometry.dispose(); w.mat.dispose(); waves.splice(i, 1); }
    }
    // speech auto-hide
    if (speechHideAt && performance.now() > speechHideAt) hideSpeech();
  }

  function onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarse ? 1.5 : 1.75));
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
    ffUniforms.uPR.value = renderer.getPixelRatio();
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => setTimeout(onResize, 150));

  // ---------------- perf telemetry ----------------
  const perf = { fpsAvg: 60, samples: [], frames: 0, time: 0, minFps: 0, maxFrameMs: 0 };
  let slowFrames = 0;
  function perfTick(dt) {
    perf.frames++; perf.time += dt;
    if (dt > 0.034) slowFrames++;
    perf.maxFrameMs = Math.max(perf.maxFrameMs, dt * 1000);
    perf.samples.push(dt);
    if (perf.samples.length > 180) perf.samples.shift();
    if (perf.time >= 0.5) {
      perf.fpsAvg = perf.samples.length / perf.samples.reduce((a, b) => a + b, 0);
      perf.time = 0;
    }
  }

  // ---------------- main loop ----------------
  let lastNow = performance.now();
  let started = false;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000)); lastNow = now;
    if (!started) { started = true; lastNow = now; return; }
    perfTick(dt);
    if (state.mode === 'playing' || state.mode === 'explore') {
      if (state.interactLock > 0) state.interactLock -= dt;
      updatePlayer(dt);
    }
    updatePrompt();
    updateCamera(dt);
    updateWisps(dt);
    updateWorld(dt);
    wickMixer.update(dt); pellMixer.update(dt);
    renderer.info.reset();
    composer.render();
  }

  // initial transforms
  wickRoot.position.set(player.x, GY, player.z); wickRoot.rotation.y = player.heading;

  // expose QA / automation hooks
  window.__fen = {
    state, player, MOTES, BELL_POINT, PELL_POS,
    getState: () => ({
      mode: state.mode, done: state.done, count: state.count, collected: { ...state.collected },
      player: { x: +player.x.toFixed(2), z: +player.z.toFixed(2), heading: +player.heading.toFixed(2) },
      objective: objectiveText.textContent, prompt: state.interactTarget?.label || null,
      runTime: +state.runTime.toFixed(2), allCollected: state.allCollected, anim: wickAnim, wake: +state.wakeT.toFixed(2),
      coarse: isCoarse, renderer: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles },
    }),
    teleport: (x, z, yaw) => { if (yaw !== undefined) camYaw = yaw; player.x = x; player.z = z; camTarget.set(x, GY + 1.32, z); },
    teleportToMote: (id) => { const m = MOTES.find(q => q.id === id); const ang = Math.atan2(player.x, 0); /* noop */ },
    getPerf: () => ({ fpsAvg: +perf.fpsAvg.toFixed(1), maxFrameMs: +perf.maxFrameMs.toFixed(1), slowFrames, frames: perf.frames, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, pixelRatio: renderer.getPixelRatio() }),
    resetPerf: () => { perf.samples.length = 0; perf.frames = 0; perf.time = 0; slowFrames = 0; perf.maxFrameMs = 0; },
    interact: () => triggerInteract(),
    setMote: (id) => { const m = MOTES.find(q => q.id === id); if (m) collectMote(m); },
    ring: () => { if (state.allCollected && !state.done) startCompletion(); },
  };

  // reveal title, begin rendering
  loadingEl.classList.add('hidden');
  titleEl.classList.remove('hidden');
  updatePips(); updateObjective();
  // soft focus for accessibility on entry button
  setTimeout(() => { try { $('#enter-btn')?.focus({ preventScroll: true }); } catch (e) { /* noop */ } }, 700);
  requestAnimationFrame(frame);
  console.info('[FENLIGHT] fen ready', { assets: Object.keys(assets).length, meshesInBelfry: belfry.children.length, bellPivot: !!bellPivot });
}
