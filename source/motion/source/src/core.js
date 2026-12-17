import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// ---------------------------------------------------------------------------
// ORLA brand palette (sRGB hex; Three converts these to linear working space)
// ---------------------------------------------------------------------------
export const PALETTE = {
  cream: '#F2E5CF',
  paper: '#EFE0C7',
  ink: '#13284A',
  ultramarine: '#1733A6',
  cobaltDeep: '#0B1B5E',
  tangerine: '#FF5A1F',
  vermilion: '#E8451A',
  aperitivo: '#D22B0C',
  amber: '#F5A23A',
  apricot: '#FFC07A',
  terracotta: '#B9512F',
  ember: '#7A1B0C',
  olive: '#4C5834',
  forest: '#07231D',
  forestDeep: '#02100D',
  gold: '#C99B55',
  white: '#FFF9EF',
};

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => clamp((v - a) / (b - a));
export const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// frame-rate independent exponential approach
export const damp = (cur, target, lambda, dt) => lerp(cur, target, 1 - Math.exp(-lambda * dt));
// normalized segment + eased value
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const segE = (t, a, b, fn) => fn(clamp((t - a) / (b - a)));
// window: 0→1 over [a,b], 1 over [b,c], 1→0 over [c,d]
export const windowE = (t, a, b, c, d, fnIn, fnOut) => {
  const fin = fnIn || easeInOutCubic, fout = fnOut || easeInOutCubic;
  if (t <= a || t >= d) return 0;
  if (t < b) return fin((t - a) / (b - a));
  if (t <= c) return 1;
  return 1 - fout((t - c) / (d - c));
};
export const bump = (t, a, b) => { const u = clamp((t - a) / (b - a)); return Math.sin(u * Math.PI); };

export const ease = {
  linear: t => t,
  inQuad: t => t * t,
  outQuad: t => 1 - (1 - t) * (1 - t),
  inOutQuad: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  inCubic: t => t * t * t,
  outCubic: t => 1 - Math.pow(1 - t, 3),
  inOutCubic: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  inQuart: t => t * t * t * t,
  outQuart: t => 1 - Math.pow(1 - t, 4),
  inOutQuart: t => t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2,
  inQuint: t => t * t * t * t * t,
  outQuint: t => 1 - Math.pow(1 - t, 5),
  inExpo: t => t === 0 ? 0 : Math.pow(2, 10 * t - 10),
  outExpo: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
  inOutExpo: t => t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2,
  inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  outSine: t => Math.sin((t * Math.PI) / 2),
  outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  outBackSoft: t => { const c1 = 0.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  inOutBack: t => { const c1 = 1.70158, c2 = c1 * 1.525; return t < 0.5 ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2 : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2; },
  outElastic: t => { if (t === 0 || t === 1) return t; const c4 = (2 * Math.PI) / 3; return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1; },
  inOutCirc: t => t < 0.5 ? (1 - Math.sqrt(1 - Math.pow(2 * t, 2))) / 2 : (Math.sqrt(1 - Math.pow(-2 * t + 2, 2)) + 1) / 2,
};

// Deterministic pseudo-random helpers ------------------------------------------------
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash1 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return s - Math.floor(s); };
export function valueNoise(x) {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash1(i), hash1(i + 1), u) * 2 - 1;
}
export function fbm1(x) {
  return valueNoise(x) * 0.6 + valueNoise(x * 2.03 + 17.1) * 0.28 + valueNoise(x * 4.1 + 3.7) * 0.12;
}

// Convenience vector/camera helpers --------------------------------------------------
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function setCamera(camera, pos, target, fov, roll = 0) {
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.up.set(Math.sin(roll), Math.cos(roll), 0);
  camera.fov = fov;
  camera.lookAt(target[0], target[1], target[2]);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}

export function mix3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }

// Smooth camera path through keyframes: [{t, pos:[x,y,z], target:[x,y,z], fov, roll}]
export function cameraTrack(keys, t, smooth = true) {
  if (t <= keys[0].t) return { ...keys[0] };
  if (t >= keys[keys.length - 1].t) return { ...keys[keys.length - 1] };
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1];
  const u0 = (t - a.t) / (b.t - a.t);
  const u = smooth ? ease.inOutCubic(clamp(u0)) : u0;
  return {
    pos: mix3(a.pos, b.pos, u),
    target: mix3(a.target, b.target, u),
    fov: lerp(a.fov ?? 35, b.fov ?? a.fov ?? 35, u),
    roll: lerp(a.roll ?? 0, b.roll ?? a.roll ?? 0, u),
  };
}

// Canvas helper ----------------------------------------------------------------------
export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function canvasTexture(canvas, { srgb = true, anisotropy = 8, wrap = THREE.ClampToEdgeWrapping } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = wrap; tex.wrapT = wrap;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Procedural studio environment (equirectangular light-room drawn on canvas)
// config: { skyTop, skyMid, skyBottom, strips:[{az, el, w, h, color, intensity}], sun:{az, el, size, color, intensity}, ground }
// az/el in degrees, az=0 is +Z (front of product), positive az rotates to +X.
// ---------------------------------------------------------------------------
export function makeEnvironment(renderer, config = {}) {
  const W = 1024, H = 512;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const cfg = Object.assign({
    top: '#555555', mid: '#333333', bottom: '#0c0c0c',
    horizon: 0.52,
    strips: [],
    orbs: [],
    sun: null,
    ground: null,
  }, config);
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, cfg.top);
  grad.addColorStop(cfg.horizon, cfg.mid);
  grad.addColorStop(1, cfg.bottom);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);

  const project = (azDeg, elDeg) => {
    const az = (azDeg * Math.PI) / 180;
    const el = (elDeg * Math.PI) / 180;
    // direction: az=0 → +Z, az=90 → +X; el=90 → up
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    // EquirectangularReflectionMapping (Three): u = atan2(dir.z, dir.x)/(2π)+0.5 ... use standard mapping
    const u = Math.atan2(dir.z, dir.x) / (2 * Math.PI) + 0.5;
    const v = Math.asin(clamp(dir.y, -1, 1)) / Math.PI + 0.5; // 1 at top
    return { x: u * W, y: (1 - v) * H };
  };
  const addGlow = (x, y, rx, ry, color, intensity, wrap = true) => {
    for (const off of (wrap ? [-W, 0, W] : [0])) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.translate(x + off, y);
      g.scale(rx, ry);
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      rg.addColorStop(0, color); rg.addColorStop(0.25, color); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = intensity;
      g.fillStyle = rg;
      g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  };

  for (const s of cfg.strips) {
    const p = project(s.az, s.el ?? 25);
    const w = (s.w ?? 14) * (W / 360);
    const h = (s.h ?? 40) * (H / 180);
    addGlow(p.x, p.y, w * 0.75, h * 0.62, s.color || '#ffffff', (s.intensity ?? 1) * 0.85);
    // crisp core for defined specular strips on glass/metal
    for (const off of [-W, 0, W]) {
      g.save();
      g.translate(p.x + off, p.y);
      g.globalCompositeOperation = 'lighter';
      const rg = g.createLinearGradient(-w / 2, 0, w / 2, 0);
      rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(0.5, s.color || '#ffffff'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = clamp((s.intensity ?? 1) * 0.7, 0, 1);
      g.fillStyle = rg;
      const hg = g.createLinearGradient(0, -h, 0, h);
      g.fillRect(-w / 2, -h, w, h * 2);
      g.restore();
    }
  }
  for (const o of cfg.orbs) {
    const p = project(o.az, o.el ?? 20);
    addGlow(p.x, p.y, (o.size ?? 0.12) * W, (o.size ?? 0.12) * W, o.color || '#ffffff', o.intensity ?? 1);
  }
  if (cfg.sun) {
    const s = cfg.sun;
    const p = project(s.az, s.el ?? 15);
    addGlow(p.x, p.y, (s.size ?? 0.14) * W, (s.size ?? 0.14) * W, s.color || '#ffb060', s.intensity ?? 1.2);
  }
  if (cfg.ground) {
    g.save();
    g.globalAlpha = cfg.ground.alpha ?? 1;
    const gg = g.createLinearGradient(0, H * 0.56, 0, H);
    gg.addColorStop(0, cfg.ground.color || '#1a0f08'); gg.addColorStop(1, cfg.ground.edge || '#050302');
    g.fillStyle = gg; g.fillRect(0, H * 0.55, W, H * 0.45);
    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(tex);
  tex.dispose();
  pmrem.dispose();
  return envRT.texture;
}

// ---------------------------------------------------------------------------
// Post-processing: Render → optional DOF (Bokeh) → Bloom → Output (tone map) → Grade (grain/vignette/chroma)
// ---------------------------------------------------------------------------
const GradeShader = {
  name: 'OrlaGrade',
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.035 },
    uVignette: { value: 0.32 },
    uVignetteStart: { value: 0.35 },
    uChroma: { value: 0.0018 },
    uSaturation: { value: 1.0 },
    uContrast: { value: 1.0 },
    uLift: { value: new THREE.Vector3(0, 0, 0) },
    uTemp: { value: 0.0 },
    uFlash: { value: 0.0 },
    uFlashColor: { value: new THREE.Vector3(1, 1, 1) },
    uFade: { value: 0.0 },
    uFadeColor: { value: new THREE.Vector3(0.02, 0.02, 0.02) },
    uRes: { value: new THREE.Vector2(1280, 720) },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime, uGrain, uVignette, uVignetteStart, uChroma, uSaturation, uContrast, uTemp, uFlash, uFade;
    uniform vec3 uLift, uFlashColor, uFadeColor;
    uniform vec2 uRes;
    varying vec2 vUv;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main() {
      vec2 uv = vUv;
      vec2 dir = uv - 0.5;
      float r2 = dot(dir, dir);
      vec2 ca = dir * r2 * uChroma;
      vec3 col;
      col.r = texture2D(tDiffuse, uv + ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - ca).b;
      // temperature (positive = warmer)
      col.r *= 1.0 + uTemp * 0.055;
      col.b *= 1.0 - uTemp * 0.070;
      // contrast & saturation
      col = (col - 0.5) * uContrast + 0.5;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);
      col += uLift * (1.0 - luma);
      // vignette
      float vig = smoothstep(uVignetteStart, 0.95, sqrt(r2) * 1.42);
      col *= 1.0 - uVignette * vig;
      // fade / flash
      col = mix(col, uFadeColor, uFade);
      col = mix(col, uFlashColor, uFlash);
      // film grain, slightly stronger in mids
      vec2 px = uv * uRes;
      float n = hash(floor(px) + vec2(floor(uTime * 24.0) * 37.0, floor(uTime * 24.0) * 17.0));
      float n2 = hash(floor(px * 0.5) + vec2(floor(uTime * 24.0) * 13.0, 7.0));
      float grain = (n - 0.5) * 0.7 + (n2 - 0.5) * 0.3;
      col += grain * uGrain * (0.55 + 0.45 * (1.0 - abs(luma * 2.0 - 1.0)));
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

export function createComposer(renderer, scene, camera, width, height, opts = {}) {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(1);
  composer.setSize(width, height);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  let bokehPass = null;
  if (opts.dof) {
    bokehPass = new BokehPass(scene, camera, {
      focus: opts.dof.focus ?? 6,
      aperture: opts.dof.aperture ?? 0.015,
      maxblur: opts.dof.maxblur ?? 0.008,
    });
    composer.addPass(bokehPass);
  }
  let bloomPass = null;
  if (opts.bloom !== false) {
    const b = opts.bloom || {};
    bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), b.strength ?? 0.45, b.radius ?? 0.65, b.threshold ?? 0.82);
    composer.addPass(bloomPass);
  }
  const outputPass = new OutputPass();
  composer.addPass(outputPass);
  const gradePass = new ShaderPass(GradeShader);
  gradePass.uniforms.uRes.value.set(width, height);
  if (opts.grade) {
    const gr = opts.grade;
    for (const k of Object.keys(gr)) {
      const key = k.startsWith('u') ? k : 'u' + k[0].toUpperCase() + k.slice(1);
      const v = gr[k];
      if (Array.isArray(v) && gradePass.uniforms[key]?.value?.set) gradePass.uniforms[key].value.set(v[0], v[1], v[2]);
      else if (gradePass.uniforms[key]) gradePass.uniforms[key].value = v;
    }
  }
  composer.addPass(gradePass);

  return {
    composer, renderPass, bokehPass, bloomPass, outputPass, gradePass,
    grade: gradePass.uniforms,
    setFocus(f) { if (bokehPass) bokehPass.uniforms.focus.value = f; },
    setAperture(a) { if (bokehPass) bokehPass.uniforms.aperture.value = a; },
    setMaxBlur(b) { if (bokehPass) bokehPass.uniforms.maxblur.value = b; },
    setSize(w, h) { composer.setSize(w, h); if (bloomPass) bloomPass.setSize(w, h); gradePass.uniforms.uRes.value.set(w, h); },
  };
}

// Window-size / vignette / easing helper for grade fades
export function fadeIO(t, duration, fadeIn = 0.35, fadeOut = 0.35) {
  return clamp(Math.min(t / fadeIn, (duration - t) / fadeOut));
}

// Soft radial gradient blob shadow texture (used under objects / as matte additive contact shadow)
export function makeBlobShadowTexture(strength = 1) {
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(128, 128, 4, 128, 128, 126);
  rg.addColorStop(0, `rgba(0,0,0,${0.85 * strength})`);
  rg.addColorStop(0.35, `rgba(0,0,0,${0.55 * strength})`);
  rg.addColorStop(0.7, `rgba(0,0,0,${0.15 * strength})`);
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
  return c;
}

// Simple studio backdrop gradient texture for curved cyc walls
export function makeGradientCanvas(w, h, stops, opts = {}) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, opts.dx ?? 0, opts.dy ?? h);
  for (const [p, col] of stops) grad.addColorStop(p, col);
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  if (opts.noise) {
    const rand = mulberry32(opts.seed ?? 7);
    const img = g.getImageData(0, 0, w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (rand() - 0.5) * opts.noise;
      img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    }
    g.putImageData(img, 0, 0);
  }
  return c;
}
