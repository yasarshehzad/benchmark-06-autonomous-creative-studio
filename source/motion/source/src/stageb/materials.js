import * as THREE from 'three';
import { makeCanvas, canvasTexture, mulberry32, makeEnvironment } from '../core.js';

const lin = (hex) => new THREE.Color(hex);

// ---------------------------------------------------------------------------
// Sky dome — dusk gradient (ink → dusk blue → thin amber horizon band) that can
// be pushed to blue hour with the uDusk uniform. Tone-mapped later by OutputPass.
// ---------------------------------------------------------------------------
const SKY_STOPS = 6;
export function makeSkyDome(theme) {
  const geo = new THREE.SphereGeometry(86, 40, 24);
  const stops = [];
  for (let i = 0; i < SKY_STOPS; i++) stops.push(new THREE.Vector4(0, 0, 0, 0));
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: {
      uStops: { value: stops },
      uGain: { value: theme.sky.skyGain ?? 1.15 },
      uSunGlow: { value: 0.5 },
      uSunDir: { value: new THREE.Vector3(0.03, 0.06, -1).normalize() },
      uAmber: { value: lin(theme.palette.amber) },
      uBand: { value: 0.035 },
      uHairline: { value: 0.5 },
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vDir;
      uniform vec4 uStops[${SKY_STOPS}];
      uniform float uGain, uSunGlow, uBand, uHairline;
      uniform vec3 uSunDir, uAmber;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = uStops[0].gba;
        for (int i = 0; i < ${SKY_STOPS - 1}; i++) {
          float u = smoothstep(uStops[i].x, uStops[i + 1].x, h);
          col = mix(col, uStops[i + 1].gba, u);
        }
        // thin amber hairline at the horizon (survives into blue hour)
        float line = exp(-pow(max(h, 0.0) / max(uBand, 0.001), 2.0)) * smoothstep(-0.012, 0.004, h);
        col += uAmber * line * uHairline;
        // soft low sun scatter near the sun azimuth (no hard shapes)
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        col += uAmber * pow(sd, 24.0) * uSunGlow * 0.55;
        col += vec3(0.035, 0.055, 0.10) * pow(sd, 3.0) * 0.5;
        gl_FragColor = vec4(col * uGain, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  mesh.name = 'sky';
  return { mesh, mat };
}

// Day stops (ascending h) and blue-hour stops, 6 each, matching theme.sky.stops
export function skyStopsDay(theme) {
  const stops = [...theme.sky.stops].sort((a, b) => a.at - b.at);
  while (stops.length < SKY_STOPS) stops.push({ ...stops[stops.length - 1] });
  return stops.slice(0, SKY_STOPS);
}
export function skyStopsDusk(theme) {
  const day = skyStopsDay(theme);
  const cols = ['#070D18', '#0B1730', '#14284A', '#132340', '#0E1C36', '#060B18'];
  return day.map((d, i) => ({ at: d.at, c: lin(cols[i] || cols[cols.length - 1]) }));
}
export function setSkyDusk(skyMat, dayStops, duskStops, dusk) {
  const arr = skyMat.uniforms.uStops.value;
  for (let i = 0; i < SKY_STOPS; i++) {
    const a = dayStops[i];
    const ca = lin(a.color);
    const cb = duskStops[i].c;
    const c = ca.clone().lerp(cb, dusk);
    arr[i].set(a.at, c.r, c.g, c.b);
  }
  skyMat.uniforms.uSunGlow.value = 0.50 * (1.0 - 0.84 * dusk);
  skyMat.uniforms.uHairline.value = 0.12 + 0.42 * (1.0 - 0.72 * dusk);
  skyMat.uniforms.uBand.value = 0.007 + 0.016 * (1.0 - 0.6 * dusk);
}

// ---------------------------------------------------------------------------
// Sun disc — clean cream-amber circle with soft edge and NO internal shapes.
// Opaque CircleGeometry so it lands in the transmission buffer and shows
// through the refractive liquid.
// ---------------------------------------------------------------------------
export function makeSunDisc(theme, radius) {
  const geo = new THREE.CircleGeometry(1, 96);
  const mat = new THREE.ShaderMaterial({
    fog: false,
    uniforms: {
      uCore: { value: lin(theme.sky.sunColor || '#FFE9BC') },
      uEdge: { value: lin(theme.sky.sunEdgeColor || '#F5A23A') },
      uIntensity: { value: theme.sky.sunIntensity ?? 2.4 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv; uniform vec3 uCore, uEdge; uniform float uIntensity;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float edge = 1.0 - smoothstep(0.955, 1.0, d);
        float core = 1.0 - smoothstep(0.0, 0.92, d);
        vec3 col = mix(uEdge, uCore, core * core);
        col *= uIntensity * (0.88 + 0.22 * (1.0 - smoothstep(0.0, 0.7, d)));
        gl_FragColor = vec4(col * edge, 1.0);
      }`,
  });
  const disc = new THREE.Mesh(geo, mat);
  disc.scale.setScalar(radius);
  disc.name = 'sunDisc';
  disc.renderOrder = -5;

  // additive soft halo (transparent pass, not in transmission buffer)
  const haloMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uColor: { value: lin(theme.sky.sunEdgeColor || '#F5A23A') }, uIntensity: { value: 0.10 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv; uniform vec3 uColor; uniform float uIntensity;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float g = pow(max(0.0, 1.0 - d), 3.0);
        gl_FragColor = vec4(uColor * g * uIntensity, g * uIntensity);
      }`,
  });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), haloMat);
  halo.scale.setScalar(radius * 2.7);
  halo.position.z = -0.15;
  halo.renderOrder = -4;
  const group = new THREE.Group();
  group.add(disc); group.add(halo);
  group.userData = { disc, halo, mat, haloMat };
  return group;
}

// ---------------------------------------------------------------------------
// Dark stone / ink-lacquered floor with soft reflection + subtle mottling
// ---------------------------------------------------------------------------
function makeStoneTexture() {
  const S = 512;
  const c = makeCanvas(S, S); const g = c.getContext('2d');
  g.fillStyle = '#0A1220'; g.fillRect(0, 0, S, S);
  const rand = mulberry32(7719);
  for (let i = 0; i < 240; i++) {
    const x = rand() * S, y = rand() * S, r = 12 + rand() * 70;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    const light = rand() > 0.5;
    rg.addColorStop(0, light ? `rgba(44,62,98,${0.05 + rand() * 0.07})` : `rgba(2,4,10,${0.08 + rand() * 0.12})`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
  }
  // fine stone speckle
  for (let i = 0; i < 5000; i++) {
    const v = rand() > 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${v},${v},${v},${0.012 + rand() * 0.02})`;
    g.fillRect(rand() * S, rand() * S, 1 + rand() * 2, 1);
  }
  const t = canvasTexture(c, { anisotropy: 8 });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7);
  return t;
}
export function makeStoneFloor(theme) {
  const mat = new THREE.MeshPhysicalMaterial({
    map: makeStoneTexture(),
    color: new THREE.Color('#1C2E50'),
    roughness: 0.62, metalness: 0.0,
    clearcoat: 0.22, clearcoatRoughness: 0.42,
    envMapIntensity: 0.28,
    sheen: 0.25, sheenColor: new THREE.Color('#4C6CA8'), sheenRoughness: 0.5,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(86, 96), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0;
  mesh.receiveShadow = true;
  mesh.name = 'floor';
  return mesh;
}

// ---------------------------------------------------------------------------
// Dusk reflection environment (PMREM) for glass, gold, liquid and floor sheen
// ---------------------------------------------------------------------------
export function makeDuskEnvironment(renderer, theme) {
  return makeEnvironment(renderer, {
    top: '#060C1A', mid: '#15294A', bottom: '#03060B', horizon: 0.58,
    strips: [
      { az: -42, el: 30, w: 5.0, h: 46, color: '#FFF2DD', intensity: 0.5 },
      { az: 46, el: 24, w: 3.5, h: 40, color: '#FFD9AC', intensity: 0.38 },
      { az: -8, el: 62, w: 14, h: 9, color: '#DCE9FF', intensity: 0.18 },
    ],
    sun: { az: 180, el: 7, size: 0.16, color: '#E8963A', intensity: 0.42 },
    ground: { color: '#060D1A', edge: '#020408' },
  });
}

// ---------------------------------------------------------------------------
// Refractive liquid — MeshPhysicalMaterial transmission (built-in scene
// refraction + thickness absorption) + custom `glow` uniform that injects a
// backlit rim term (#FF7A3D) and a core/edge tonal separation.
// ---------------------------------------------------------------------------
export function makeRefractiveLiquid(theme, overrides = {}) {
  const L = theme.liquid;
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFD9C6'),
    metalness: 0,
    roughness: L.roughness ?? 0.045,
    transmission: L.transmission ?? 0.92,
    thickness: L.thickness ?? 0.6,
    ior: L.ior ?? 1.34,
    attenuationColor: new THREE.Color(L.core),
    attenuationDistance: L.absorptionDistance ?? 0.30,
    clearcoat: 0.45, clearcoatRoughness: 0.08,
    envMapIntensity: 0.75, specularIntensity: 0.75, sheen: 0.12, sheenColor: new THREE.Color(L.rim), sheenRoughness: 0.4,
    ...overrides,
  });
  const u = {
    uGlow: { value: 1.0 },
    uRimColor: { value: new THREE.Color(L.rim) },
    uCoreColor: { value: new THREE.Color(L.core) },
    uEdgeColor: { value: new THREE.Color(L.edge) },
  };
  mat.userData.u = u;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow;\nuniform vec3 uRimColor, uCoreColor, uEdgeColor;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          float _ndv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
          float _fres = pow(1.0 - _ndv, 2.2);
          float _core = pow(_ndv, 1.8);
          // three tonal steps: deep core, darker edge, backlit rim glow
          vec3 _c = mix(uEdgeColor, uCoreColor, _core) * 0.045;
          vec3 _rim = uRimColor * _fres * 0.95 + uCoreColor * 0.06;
          totalEmissiveRadiance += (_c + _rim) * uGlow;
        }`);
  };
  mat.customProgramCacheKey = () => 'orla-liquid-b';
  return mat;
}

// ---------------------------------------------------------------------------
// Thick glass — alpha-blended physical material (speculars + env reflections)
// with injected Fresnel rim so glass reads thick where it turns away from the
// camera. The liquid stays opaque-pass/transmissive and is seen through this.
// ---------------------------------------------------------------------------
export function makeThickGlass({ tint = '#E6FFF3', rimColor = '#FFF4E2', baseAlpha = 0.05, rimAlpha = 0.55, rimStrength = 0.7, env = 2.6, roughness = 0.09 } = {}) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(tint), metalness: 0, roughness,
    clearcoat: 1.0, clearcoatRoughness: 0.02,
    transparent: true, opacity: baseAlpha, depthWrite: false,
    envMapIntensity: env, specularIntensity: 1.0, ior: 1.5,
    side: THREE.FrontSide,
  });
  const u = {
    uRimColor: { value: new THREE.Color(rimColor) },
    uRimAlpha: { value: rimAlpha },
    uRimStrength: { value: rimStrength },
    uBase: { value: baseAlpha },
    uCoolTint: { value: new THREE.Color('#8FD8C2') },
  };
  mat.userData.u = u;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRimColor, uCoolTint;\nuniform float uRimAlpha, uRimStrength, uBase;')
      .replace('#include <opaque_fragment>', /* glsl */`
        {
          float _ndv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
          float _fr = pow(1.0 - _ndv, 2.3);
          float _lum = dot(max(outgoingLight, vec3(0.0)), vec3(0.299, 0.587, 0.114));
          vec3 _col = min(outgoingLight, vec3(2.2)) * 1.1 + uRimColor * _fr * uRimStrength + uCoolTint * _fr * 0.08;
          float _a = clamp(uBase + _fr * uRimAlpha + clamp(_lum, 0.0, 1.0) * 0.85, 0.0, 0.95);
          gl_FragColor = vec4(_col, _a);
        }`);
  };
  mat.customProgramCacheKey = () => 'orla-glass-b';
  return mat;
}
