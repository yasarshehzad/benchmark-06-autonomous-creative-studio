import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  mulberry32,
  paintTexture,
  friezeTexture,
  tidemarkTexture,
  plasterTexture,
  deckTexture,
  towelTexture,
  signTexture,
  glassTexture,
  puddleTexture,
  envTexture,
} from './textures.js';

export const VIEW_ORDER = ['whole-basin', 'shallow-water', 'last-length', 'heat-index', 'towel-song'];

/** Baked defaults; control/scene.json is merged over these at runtime. */
export const DEFAULT_SCENE = {
  sun: {
    azimuthDeg: 42,
    altitudeDeg: 16.5,
    color: '#FFD2A1',
    intensity: 2.55,
    target: [0.5, 2.6, -2.0],
    distance: 95,
  },
  exposure: 0.92,
  sky: { zenith: '#C9DFE2', mid: '#E2E1D0', horizon: '#F4CDA0', glow: '#FFD596' },
  fog: { color: '#EDD8B8', near: 60, far: 230 },
  sea: { near: '#3F7F86', far: '#8DB4B2', glint: '#FFE3AE' },
  environmentIntensity: 0.46,
  lights: {
    hemisphereColor: '#C9DFE2',
    hemisphereGround: '#D9BC92',
    hemisphereIntensity: 0.4,
    fillColor: '#9FCBDF',
    fillIntensity: 0.2,
  },
  colors: {
    basin: '#8CCBC6',
    lane: '#1D5D69',
    plaster: '#EAD9B8',
    trim: '#F2E4C9',
    coral: '#F15A3F',
    frieze: '#1E8C92',
    grout: '#D9CDB2',
    deck: '#E7D3B0',
  },
  views: {
    'whole-basin': {
      desktop: { pos: [-7.9, 4.75, 22.4], target: [2.5, 3.1, -7.0], fov: 38 },
      mobile: { pos: [-11.0, 5.2, 28.5], target: [1.6, 3.6, -8.0], fov: 46 },
    },
    'shallow-water': {
      desktop: { pos: [6.55, 4.15, -14.45], target: [-1.0, 1.2, -12.35], fov: 38 },
      mobile: { pos: [6.4, 4.15, -14.4], target: [-0.9, 1.3, -12.2], fov: 46 },
    },
    'last-length': {
      desktop: { pos: [0.8, 1.6, 13.8], target: [0.0, 5.2, -10.0], fov: 38 },
      mobile: { pos: [0.3, 1.6, 8.8], target: [-0.1, 7.0, -11.0], fov: 46 },
    },
    'heat-index': {
      desktop: { pos: [12.8, 4.8, -1.6], target: [20.3, 10.3, -20.0], fov: 38 },
      mobile: { pos: [10.9, 4.8, -2.0], target: [20.2, 10.2, -20.0], fov: 46 },
    },
    'towel-song': {
      desktop: { pos: [2.8, 11.5, 7.02], target: [-8.8, 4.9, 0.4], fov: 38 },
      mobile: { pos: [4.3, 11.56, 7.05], target: [-8.8, 5.2, 0.2], fov: 46 },
    },
  },
  orbit: {
    yawLimit: 0.68,
    pitchMin: -0.1,
    pitchMax: 0.22,
    minDistance: 3.2,
    maxZoomIn: 0.55,
    maxDollyOut: 0.16,
    collisionRadius: 0.42,
    transitionMs: 1200,
    driftDelayMs: 2800,
  },
  quality: { desktopShadow: 2048, mobileShadow: 1024, desktopDprCap: 1.6, mobileDprCap: 1.35 },
};

function deepMerge(base, extra) {
  if (Array.isArray(extra)) return extra.slice();
  if (extra && typeof extra === 'object') {
    const out = { ...(base && typeof base === 'object' && !Array.isArray(base) ? base : {}) };
    for (const k of Object.keys(extra)) out[k] = deepMerge(out[k], extra[k]);
    return out;
  }
  return extra === undefined || extra === null ? base : extra;
}

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp = THREE.MathUtils.clamp;
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
const easeInOutCubic = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export async function createLido({
  canvas,
  container,
  sceneConfig = null,
  onProgress = () => {},
  onViewChange = () => {},
  onFirstInteract = () => {},
  reducedMotion = false,
  capture = false,
  quality = 'auto',
}) {
  const cfg = deepMerge(DEFAULT_SCENE, sceneConfig || {});
  const colors = cfg.colors;
  const orbitCfg = cfg.orbit;
  const isSmall = () => container.clientWidth < 760;
  let width = Math.max(1, container.clientWidth || 1);
  let height = Math.max(1, container.clientHeight || 1);

  onProgress(0.04);
  try {
    await document.fonts?.ready;
  } catch {}

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: capture,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = cfg.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const dprCap = isSmall() ? cfg.quality.mobileDprCap : cfg.quality.desktopDprCap;
  renderer.setPixelRatio(capture ? Math.min(window.devicePixelRatio || 1, 2) : Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.setSize(width, height, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(cfg.sky.horizon);
  scene.fog = new THREE.Fog(cfg.fog.color, cfg.fog.near, cfg.fog.far);

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.12, 760);

  // ── environment (winter afternoon PMREM) ─────────────────────────────────
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envSrc = envTexture();
  const envRT = pmrem.fromEquirectangular(envSrc);
  scene.environment = envRT.texture;
  scene.environmentIntensity = cfg.environmentIntensity;
  envSrc.dispose();
  pmrem.dispose();

  // ── sun geometry from scene.json (azimuth clockwise from +Z toward +X) ────
  const sunDir = new THREE.Vector3(
    Math.cos(cfg.sun.altitudeDeg * DEG) * Math.sin(cfg.sun.azimuthDeg * DEG),
    Math.sin(cfg.sun.altitudeDeg * DEG),
    Math.cos(cfg.sun.altitudeDeg * DEG) * Math.cos(cfg.sun.azimuthDeg * DEG)
  ).normalize();
  const sunTarget = new THREE.Vector3(...cfg.sun.target);
  const sunPos = sunTarget.clone().addScaledVector(sunDir, cfg.sun.distance);

  onProgress(0.12);
  await nextFrame();

  // ── textures + materials ─────────────────────────────────────────────────
  const repeatTex = (t, rx, ry) => {
    const c = t.clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return c;
  };
  const paintBase = paintTexture(colors.basin, 5);
  const friezeBase = friezeTexture(colors.frieze, colors.grout, 7);
  const plasterBase = plasterTexture(colors.plaster, 13);
  const tideMap = tidemarkTexture(19);
  const deckMap = deckTexture([0.25, 0.25], colors.deck);
  const puddleMap = puddleTexture(23);

  const mat = {
    plaster: new THREE.MeshStandardMaterial({ map: plasterBase, roughness: 0.93, metalness: 0, envMapIntensity: 0.35 }),
    trim: new THREE.MeshStandardMaterial({ color: colors.trim, roughness: 0.86, metalness: 0, envMapIntensity: 0.45 }),
    plasterShade: new THREE.MeshStandardMaterial({ color: '#D6C09D', roughness: 0.93, metalness: 0 }),
    coral: new THREE.MeshStandardMaterial({ color: colors.coral, roughness: 0.56, metalness: 0.02, envMapIntensity: 0.55 }),
    coralDeep: new THREE.MeshStandardMaterial({ color: '#B43E2B', roughness: 0.7, metalness: 0 }),
    steel: new THREE.MeshStandardMaterial({ color: '#D8DCD5', roughness: 0.26, metalness: 0.9, envMapIntensity: 1.3 }),
    brass: new THREE.MeshStandardMaterial({ color: '#D6A044', roughness: 0.26, metalness: 0.88, envMapIntensity: 1.45 }),
    deck: new THREE.MeshStandardMaterial({ map: deckMap, roughness: 0.9, metalness: 0, envMapIntensity: 0.3 }),
    paintFloor: new THREE.MeshStandardMaterial({ map: repeatTex(paintBase, 3, 5.2), roughness: 0.62, metalness: 0.02, envMapIntensity: 0.55 }),
    paintWall: new THREE.MeshStandardMaterial({ map: repeatTex(paintBase, 6, 0.7), roughness: 0.64, metalness: 0.02, envMapIntensity: 0.5 }),
    paintStep: new THREE.MeshStandardMaterial({ map: repeatTex(paintBase, 2.4, 0.5), roughness: 0.62, metalness: 0.02, envMapIntensity: 0.5 }),
    lane: new THREE.MeshStandardMaterial({ color: colors.lane, roughness: 0.72, metalness: 0.01, envMapIntensity: 0.4 }),
    frieze: new THREE.MeshPhysicalMaterial({
      map: friezeBase,
      roughness: 0.2,
      metalness: 0.04,
      clearcoat: 0.7,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.35,
    }),
    wainscot: new THREE.MeshPhysicalMaterial({
      map: repeatTex(friezeBase, 4.4, 6.5),
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.3,
    }),
    tidemark: new THREE.MeshBasicMaterial({ map: tideMap, transparent: true, opacity: 0.9, depthWrite: false }),
    glassDeep: new THREE.MeshStandardMaterial({
      color: '#17566A',
      roughness: 0.16,
      metalness: 0.55,
      emissive: '#0B3644',
      emissiveIntensity: 0.35,
      envMapIntensity: 1.3,
    }),
    glassWarm: new THREE.MeshStandardMaterial({
      color: '#E27A58',
      roughness: 0.16,
      metalness: 0.4,
      emissive: '#8A301E',
      emissiveIntensity: 0.3,
      envMapIntensity: 1.25,
    }),
    windowDark: new THREE.MeshStandardMaterial({ color: '#0B2E38', roughness: 0.75 }),
    doorTeal: new THREE.MeshStandardMaterial({ color: '#1B7680', roughness: 0.4, metalness: 0.18, envMapIntensity: 0.85 }),
    doorCoral: new THREE.MeshStandardMaterial({ color: '#DD6B4E', roughness: 0.42, metalness: 0.16, envMapIntensity: 0.85 }),
    doorCream: new THREE.MeshStandardMaterial({ color: '#E8D4AC', roughness: 0.48, metalness: 0.12, envMapIntensity: 0.8 }),
    terracotta: new THREE.MeshStandardMaterial({ color: '#C46645', roughness: 0.88, metalness: 0 }),
    foliage: new THREE.MeshStandardMaterial({ color: '#3F7F6E', roughness: 0.82, side: THREE.DoubleSide }),
    foliage2: new THREE.MeshStandardMaterial({ color: '#5B9785', roughness: 0.82, side: THREE.DoubleSide }),
    cushionCream: new THREE.MeshStandardMaterial({ color: '#EADFC7', roughness: 0.9 }),
    cushionButter: new THREE.MeshStandardMaterial({ color: '#DFB25C', roughness: 0.9 }),
    cushionTeal: new THREE.MeshStandardMaterial({ color: '#3B8F91', roughness: 0.9 }),
    parasol: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: THREE.DoubleSide, envMapIntensity: 0.3 }),
    float: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.34, metalness: 0.03, clearcoat: 0.55, clearcoatRoughness: 0.18, envMapIntensity: 1.0 }),
    cable: new THREE.MeshStandardMaterial({ color: '#172F33', roughness: 0.48, metalness: 0.4 }),
    puddle: new THREE.MeshPhysicalMaterial({
      map: puddleMap,
      roughness: 0.05,
      metalness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.35,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    leaf: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, side: THREE.DoubleSide }),
  };

  // ── static geometry merger (shared materials → one draw call each) ───────
  const group = new THREE.Group();
  scene.add(group);
  const buckets = new Map();
  const keepAttrs = ['position', 'normal', 'uv', 'color'];
  const _p = new THREE.Vector3();
  const _q = new THREE.Quaternion();
  const _s = new THREE.Vector3();
  const _e = new THREE.Euler();
  const _m = new THREE.Matrix4();

  function cleanGeo(geo) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) {
      if (!keepAttrs.includes(name)) g.deleteAttribute(name);
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const n = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    g.morphAttributes = {};
    return g;
  }

  function addStatic(geo, material, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], cast = true, receive = true } = {}) {
    const g = cleanGeo(geo);
    _e.set(r[0], r[1], r[2]);
    _q.setFromEuler(_e);
    _m.compose(_p.set(p[0], p[1], p[2]), _q, _s.set(s[0], s[1], s[2]));
    g.applyMatrix4(_m);
    let b = buckets.get(material);
    if (!b) {
      b = { geos: [], cast: false, receive: false };
      buckets.set(material, b);
    }
    b.geos.push(g);
    if (cast) b.cast = true;
    if (receive) b.receive = true;
    return g;
  }

  function finalizeStatic() {
    for (const [material, bucket] of buckets) {
      if (!bucket.geos.length) continue;
      const merged = mergeGeometries(bucket.geos, false);
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = bucket.cast;
      mesh.receiveShadow = bucket.receive;
      group.add(mesh);
      for (const g of bucket.geos) g.dispose();
    }
    buckets.clear();
  }

  function fitUV(geo, minX, minY, maxX, maxY) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    if (!uv) return;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / (maxX - minX), (pos.getY(i) - minY) / (maxY - minY));
    }
    uv.needsUpdate = true;
  }

  function scaleU(geo, times) {
    const uv = geo.attributes.uv;
    if (!uv) return geo;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * times);
    uv.needsUpdate = true;
    return geo;
  }

  // ── sky (pale winter gradient, off-frame sun glow, no disc) ───────────────
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(430, 36, 22),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: false,
      uniforms: {
        uSunDir: { value: sunDir.clone() },
        cZenith: { value: new THREE.Color(cfg.sky.zenith) },
        cMid: { value: new THREE.Color(cfg.sky.mid) },
        cHorizon: { value: new THREE.Color(cfg.sky.horizon) },
        cGlow: { value: new THREE.Color(cfg.sky.glow) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_Position.z = gl_Position.w;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        uniform vec3 uSunDir, cZenith, cMid, cHorizon, cGlow;
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          float up = clamp(h, 0.0, 1.0);
          vec3 col = mix(cHorizon, cMid, smoothstep(0.0, 0.2, up));
          col = mix(col, cZenith, smoothstep(0.1, 0.62, up));
          col = mix(col, cHorizon, exp(-abs(h) * 15.0) * 0.34);
          if (h < 0.0) col = mix(cHorizon, cHorizon * 0.82, smoothstep(0.0, -0.35, h));
          float sd = max(dot(d, normalize(uSunDir)), 0.0);
          col = mix(col, cGlow, pow(sd, 9.0) * 0.38 + pow(sd, 80.0) * 0.4);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }
      `,
    })
  );
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);
  sky.onBeforeRender = (r, s, cam) => {
    sky.position.copy(cam.position);
    sky.updateMatrixWorld();
  };

  // ── sea (cold winter water, single glitter path, distance haze) ──────────
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(1100, 620),
    new THREE.ShaderMaterial({
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        cNear: { value: new THREE.Color(cfg.sea.near) },
        cFar: { value: new THREE.Color(cfg.sea.far) },
        cGlint: { value: new THREE.Color(cfg.sea.glint) },
        cHaze: { value: new THREE.Color(cfg.fog.color) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorld;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorld = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorld;
        uniform float uTime;
        uniform vec3 cNear, cFar, cGlint, cHaze;
        void main() {
          float farMix = smoothstep(0.0, 1.0, vUv.y);
          vec3 col = mix(cNear, cFar, pow(farMix, 1.35));
          // slow swell bands
          float swell = sin(vWorld.z * 0.42 + vWorld.x * 0.08 + uTime * 0.22 + sin(vWorld.x * 0.05) * 2.2) * 0.5 + 0.5;
          col += vec3(0.09, 0.13, 0.13) * smoothstep(0.68, 0.96, swell) * (0.3 + 0.7 * farMix);
          // one glitter path toward the low sun, visible beyond the sea wall
          float cx = 56.0 + (vUv.y - 0.35) * 34.0;
          float halfW = 8.0 + 34.0 * farMix;
          float lane = exp(-pow((vWorld.x - cx) / halfW, 2.0));
          float shimmer = sin(vWorld.z * 1.65 + vWorld.x * 0.55 + uTime * 0.65) * 0.5 + 0.5;
          float shimmer2 = sin(vWorld.x * 1.25 - vWorld.z * 0.35 - uTime * 0.4 + 1.7) * 0.5 + 0.5;
          float spark = pow(clamp(shimmer * 0.62 + shimmer2 * 0.5, 0.0, 1.0), 6.0);
          float glint = lane * (spark * 1.25 + smoothstep(0.8, 0.99, swell) * 0.18) * (0.25 + 0.75 * farMix);
          col += cGlint * glint;
          // distance haze only beyond the sea wall horizon
          col = mix(col, cHaze, smoothstep(0.72, 1.0, farMix) * 0.62);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(85, 1.72, -372);
  scene.add(sea);

  // ── lights ───────────────────────────────────────────────────────────────
  const hemi = new THREE.HemisphereLight(cfg.lights.hemisphereColor, cfg.lights.hemisphereGround, cfg.lights.hemisphereIntensity);
  scene.add(hemi);

  const sunLight = new THREE.DirectionalLight(cfg.sun.color, cfg.sun.intensity);
  sunLight.position.copy(sunPos);
  sunLight.target.position.copy(sunTarget);
  scene.add(sunLight.target);
  scene.add(sunLight);
  sunLight.castShadow = true;
  const shadowSize = capture || quality === 'high' ? cfg.quality.desktopShadow : isSmall() ? cfg.quality.mobileShadow : cfg.quality.desktopShadow;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  const sc = sunLight.shadow.camera;
  sc.left = -42;
  sc.right = 42;
  sc.top = 38;
  sc.bottom = -38;
  sc.near = 18;
  sc.far = 190;
  sc.updateProjectionMatrix();
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.045;

  const fill = new THREE.DirectionalLight(cfg.lights.fillColor, cfg.lights.fillIntensity);
  fill.position.set(-28, 18, 22);
  scene.add(fill);

  // ── deck + basin shell ───────────────────────────────────────────────────
  onProgress(0.22);
  await nextFrame();
  {
    const deckShape = new THREE.Shape();
    deckShape.moveTo(-80, -76);
    deckShape.lineTo(80, -76);
    deckShape.lineTo(80, 46);
    deckShape.lineTo(-80, 46);
    deckShape.lineTo(-80, -76);
    const hole = new THREE.Path();
    hole.moveTo(-7.5, -15);
    hole.lineTo(7.5, -15);
    hole.lineTo(7.5, 15);
    hole.lineTo(-7.5, 15);
    hole.lineTo(-7.5, -15);
    deckShape.holes.push(hole);
    const deckGeo = new THREE.ShapeGeometry(deckShape);
    addStatic(deckGeo, mat.deck, { p: [0, 3.2, 0], r: [-Math.PI / 2, 0, 0], cast: false, receive: true });
  }

  // pale painted pool floor + walls
  addStatic(new THREE.PlaneGeometry(15, 25.8), mat.paintFloor, { p: [0, 0, 2.1], r: [-Math.PI / 2, 0, 0], cast: false, receive: true });
  addStatic(new THREE.PlaneGeometry(30, 3.2), mat.paintWall, { p: [-7.5, 1.6, 0], r: [0, Math.PI / 2, 0], cast: false, receive: true });
  addStatic(new THREE.PlaneGeometry(30, 3.2), mat.paintWall, { p: [7.5, 1.6, 0], r: [0, -Math.PI / 2, 0], cast: false, receive: true });
  addStatic(new THREE.PlaneGeometry(15, 3.2), mat.paintWall, { p: [0, 1.6, 15], r: [0, Math.PI, 0], cast: false, receive: true });

  // four broad shallow-end steps
  const STEP_LEN = 4.2;
  const stepTops = [2.56, 1.92, 1.28, 0.64];
  for (let i = 0; i < 4; i++) {
    const top = stepTops[i];
    const len = 1.05 * (i + 1);
    addStatic(new THREE.BoxGeometry(15, top, len), mat.paintStep, { p: [0, top / 2, -15 + len / 2], cast: true, receive: true });
    // pale nosing inlay on each tread
    addStatic(new THREE.BoxGeometry(15, 0.022, 0.075), mat.trim, { p: [0, top + 0.006, -15 + len - 0.055], cast: false, receive: true });
  }

  // coping stones
  addStatic(new RoundedBoxGeometry(0.66, 0.22, 31.4, 1, 0.05), mat.trim, { p: [-7.66, 3.28, 0] });
  addStatic(new RoundedBoxGeometry(0.66, 0.22, 31.4, 1, 0.05), mat.trim, { p: [7.66, 3.28, 0] });
  addStatic(new RoundedBoxGeometry(16.0, 0.22, 0.66, 1, 0.05), mat.trim, { p: [0, 3.28, 15.08] });
  addStatic(new RoundedBoxGeometry(16.0, 0.22, 0.4, 1, 0.05), mat.trim, { p: [0, 3.28, -15.05] });

  // frieze, tidemark and coral pin-line on the three pool walls
  {
    const addBands = (length, makePos, makeRot) => {
      // 15cm glazed tile frieze at the old waterline
      const friezeGeo = scaleU(new THREE.PlaneGeometry(length, 0.15), length / 1.2);
      addStatic(friezeGeo, mat.frieze, { p: makePos(2.6, 0.006), r: makeRot(), cast: false, receive: true });
      // faint 30cm tidemark below coping
      const tideGeo = scaleU(new THREE.PlaneGeometry(length, 0.085), length / 3.2);
      addStatic(tideGeo, mat.tidemark, { p: makePos(3.045, 0.009), r: makeRot(), cast: false, receive: false });
      // slim coral pin-line under the frieze
      addStatic(new THREE.PlaneGeometry(length, 0.032), mat.coral, { p: makePos(2.475, 0.007), r: makeRot(), cast: false, receive: false });
    };
    addBands(29.86, (y, inset) => [-7.5 + inset, y, 0], () => [0, Math.PI / 2, 0]);
    addBands(29.86, (y, inset) => [7.5 - inset, y, 0], () => [0, -Math.PI / 2, 0]);
    addBands(14.97, (y, inset) => [0, y, 15 - inset], () => [0, Math.PI, 0]);
  }

  // painted lane stripes + T bars
  for (const x of [-5, -2.5, 0, 2.5, 5]) {
    addStatic(new THREE.BoxGeometry(0.22, 0.012, 25.1), mat.lane, { p: [x, 0.012, 2.2], cast: false, receive: true });
  }
  for (const x of [-6.25, -3.75, -1.25, 1.25, 3.75, 6.25]) {
    addStatic(new THREE.BoxGeometry(1.05, 0.012, 0.22), mat.lane, { p: [x, 0.012, 14.05], cast: false, receive: true });
  }

  // ── pavilion (lime plaster, three arches, sign) ───────────────────────────
  onProgress(0.32);
  await nextFrame();
  const ARCHES = [-7.6, 0, 7.6];
  const ARCH_R = 2.15;
  const SPRING_Y = 8.15;
  const BASE_Y = 3.2;
  const FACADE_FRONT = -20;

  function archPath(cx, r, springY, baseY) {
    const p = new THREE.Path();
    p.moveTo(cx - r, baseY);
    p.lineTo(cx + r, baseY);
    p.lineTo(cx + r, springY);
    p.absarc(cx, springY, r, 0, Math.PI, false);
    p.lineTo(cx - r, baseY);
    return p;
  }

  {
    const shape = new THREE.Shape();
    shape.moveTo(-16, BASE_Y);
    shape.lineTo(16, BASE_Y);
    shape.lineTo(16, 14.4);
    shape.lineTo(-16, 14.4);
    shape.lineTo(-16, BASE_Y);
    for (const cx of ARCHES) shape.holes.push(archPath(cx, ARCH_R, SPRING_Y, BASE_Y));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: false, curveSegments: 22 });
    fitUV(geo, -16, BASE_Y, 16, 14.4);
    addStatic(geo, mat.plaster, { p: [0, 0, FACADE_FRONT - 0.9] });

    // wings
    addStatic(new THREE.BoxGeometry(9, 11.2, 5), mat.plaster, { p: [20.5, 8.8, -22.5] });
    addStatic(new THREE.BoxGeometry(9, 10.4, 5), mat.plaster, { p: [-20.5, 8.4, -22.5] });

    // raised parapet behind the sign, cornice, base line, pilasters
    addStatic(new RoundedBoxGeometry(13.2, 1.25, 4.4, 1, 0.08), mat.trim, { p: [0, 14.9, -22.35] });
    addStatic(new THREE.BoxGeometry(32.6, 0.26, 0.42), mat.trim, { p: [0, 14.34, -19.86] });
    addStatic(new THREE.BoxGeometry(32.2, 0.12, 0.3), mat.coral, { p: [0, 3.34, -19.88] });
    for (const x of [-15.55, -11.35, 11.35, 15.55]) {
      addStatic(new RoundedBoxGeometry(0.82, 11.1, 0.36, 1, 0.05), mat.trim, { p: [x, 8.75, -19.86] });
      addStatic(new THREE.BoxGeometry(1.08, 0.24, 0.5), mat.trim, { p: [x, 9.55, -19.82] });
      addStatic(new THREE.BoxGeometry(1.08, 0.3, 0.5), mat.trim, { p: [x, 3.48, -19.82] });
    }
    // extra slim piers between the arches
    for (const x of [-3.85, 3.85]) {
      addStatic(new THREE.BoxGeometry(0.36, 11.0, 0.24), mat.trim, { p: [x, 8.72, -19.88] });
      addStatic(new THREE.BoxGeometry(0.56, 0.2, 0.36), mat.trim, { p: [x, 9.55, -19.84] });
      addStatic(new THREE.BoxGeometry(0.56, 0.26, 0.36), mat.trim, { p: [x, 3.46, -19.84] });
    }
    // a short sill course under each arch
    for (const cx of ARCHES) {
      addStatic(new THREE.BoxGeometry(4.5, 0.2, 0.4), mat.trim, { p: [cx, 3.3, -19.84] });
    }
  }

  ARCHES.forEach((cx, i) => {
    const glassShape = new THREE.Shape();
    const r = 1.78;
    const sp = 8.02;
    glassShape.moveTo(cx - r, 3.36);
    glassShape.lineTo(cx + r, 3.36);
    glassShape.lineTo(cx + r, sp);
    glassShape.absarc(cx, sp, r, 0, Math.PI, false);
    glassShape.lineTo(cx - r, 3.36);
    addStatic(new THREE.ShapeGeometry(glassShape, 20), i === 1 ? mat.glassWarm : mat.glassDeep, { p: [0, 0, -22.84], cast: false, receive: false });
    addStatic(new THREE.PlaneGeometry(4.3, 7.0), mat.windowDark, { p: [cx, 6.72, -22.9], cast: false, receive: false });

    // recess floor + reveal cheeks
    addStatic(new THREE.PlaneGeometry(4.2, 2.8), mat.plasterShade, { p: [cx, 3.22, -21.45], r: [-Math.PI / 2, 0, 0], cast: false, receive: true });
    for (const s of [-1, 1]) {
      addStatic(new THREE.BoxGeometry(0.24, 7.1, 2.85), mat.plasterShade, { p: [cx + s * (ARCH_R - 0.1), 6.75, -21.45], cast: false, receive: true });
    }
    // mullions
    for (const dx of i === 1 ? [-0.9, 0, 0.9] : [-0.58, 0.58]) {
      addStatic(new THREE.BoxGeometry(0.1, 6.12, 0.14), mat.trim, { p: [cx + dx, 6.38, -22.66], cast: false, receive: false });
    }
    for (const yy of [5.25, 8.02]) {
      addStatic(new THREE.BoxGeometry(3.5, 0.11, 0.16), mat.trim, { p: [cx, yy, -22.64], cast: false, receive: false });
    }
    addStatic(new THREE.TorusGeometry(1.76, 0.058, 6, 28, Math.PI), mat.trim, { p: [cx, 8.02, -22.65], cast: false, receive: false });
  });

  // balcony ledge, rails and brackets
  {
    addStatic(new RoundedBoxGeometry(21.5, 0.2, 0.62, 1, 0.05), mat.trim, { p: [0, 12.15, -19.78] });
    addStatic(new THREE.BoxGeometry(21.5, 0.055, 0.055), mat.steel, { p: [0, 12.95, -19.52] });
    addStatic(new THREE.BoxGeometry(21.5, 0.035, 0.035), mat.steel, { p: [0, 12.6, -19.52] });
    for (let x = -10.5; x <= 10.5; x += 3) {
      addStatic(new THREE.BoxGeometry(0.05, 0.8, 0.05), mat.steel, { p: [x, 12.55, -19.53] });
    }
    for (const x of [-8.5, -4.2, 0, 4.2, 8.5]) {
      addStatic(new THREE.ConeGeometry(0.16, 0.5, 4), mat.steel, { p: [x, 11.95, -19.7], r: [Math.PI / 2, 0, 0] });
    }
    // sign back panel (sign face itself is a separate textured mesh)
    addStatic(new THREE.BoxGeometry(11.0, 2.2, 0.16), mat.coral, { p: [0, 13.86, -19.89] });
  }

  // ── left colonnade ────────────────────────────────────────────────────────
  {
    addStatic(new THREE.BoxGeometry(0.44, 4.35, 37), mat.plaster, { p: [-13.75, 5.375, -1.5] });
    addStatic(new THREE.BoxGeometry(4.8, 0.34, 37.4), mat.trim, { p: [-11.55, 7.68, -1.4] });
    addStatic(new THREE.BoxGeometry(0.14, 0.5, 37.4), mat.coral, { p: [-9.16, 7.58, -1.4] });
    addStatic(new RoundedBoxGeometry(0.6, 0.62, 37.4, 1, 0.07), mat.trim, { p: [-13.7, 7.82, -1.4] });

    // steel rod along the roof edge for the towels
    addStatic(new THREE.BoxGeometry(0.05, 0.05, 28.6), mat.steel, { p: [-9.03, 7.47, -5.0] });

    const colGeo = new RoundedBoxGeometry(0.5, 3.86, 0.44, 1, 0.06);
    for (let z = -17.6; z <= 15.81; z += 3.34) {
      addStatic(colGeo, mat.trim, { p: [-9.68, 5.72, z] });
      addStatic(new THREE.BoxGeometry(0.78, 0.2, 0.78), mat.trim, { p: [-9.68, 7.4, z] });
      addStatic(new THREE.BoxGeometry(0.78, 0.24, 0.78), mat.trim, { p: [-9.68, 3.34, z] });
    }

    const doorCols = [mat.doorTeal, mat.doorCoral, mat.doorTeal, mat.doorCoral, mat.doorCream];
    [-14.5, -7.4, -0.3, 6.8, 13.9].forEach((z, i) => {
      const s = new THREE.Shape();
      s.moveTo(-0.95, 0);
      s.lineTo(0.95, 0);
      s.lineTo(0.95, 2.7);
      s.absarc(0, 2.7, 0.95, 0, Math.PI, false);
      s.lineTo(-0.95, 0);
      addStatic(new THREE.ShapeGeometry(s, 16), doorCols[i], { p: [-13.49, 3.36, z], r: [0, Math.PI / 2, 0], cast: false, receive: true });
      // arched trim frame
      addStatic(new THREE.TorusGeometry(1.0, 0.065, 6, 24, Math.PI), mat.trim, { p: [-13.47, 6.06, z], r: [0, Math.PI / 2, 0], cast: false, receive: false });
      for (const dz of [-1.0, 1.0]) {
        addStatic(new THREE.BoxGeometry(0.1, 2.7, 0.13), mat.trim, { p: [-13.47, 4.72, z + dz], cast: false, receive: false });
      }
    });
  }

  // right-hand low sea wall with coral cap
  addStatic(new THREE.BoxGeometry(0.36, 0.6, 35), mat.plaster, { p: [19.2, 3.5, -1.5] });
  addStatic(new RoundedBoxGeometry(0.56, 0.13, 35.2, 1, 0.04), mat.coral, { p: [19.2, 3.83, -1.5] });

  // ── diving tower + high board ─────────────────────────────────────────────
  onProgress(0.42);
  await nextFrame();
  {
    const tx = 10.3;
    const tz = 7.2;
    addStatic(new RoundedBoxGeometry(2.75, 6.25, 2.75, 1, 0.08), mat.plaster, { p: [tx, 6.42, tz] });

    // tiled wainscot on the two pool-facing faces
    addStatic(new THREE.PlaneGeometry(2.6, 1.0), mat.wainscot, { p: [tx, 3.95, tz + 1.381], cast: false, receive: true });
    addStatic(new THREE.PlaneGeometry(2.6, 1.0), mat.wainscot, { p: [tx - 1.381, 3.95, tz], r: [0, -Math.PI / 2, 0], cast: false, receive: true });
    addStatic(new THREE.BoxGeometry(2.76, 0.07, 0.05), mat.coral, { p: [tx, 4.48, tz + 1.39] });
    addStatic(new THREE.BoxGeometry(0.05, 0.07, 2.76), mat.coral, { p: [tx - 1.39, 4.48, tz] });

    // steps up to the low platform
    addStatic(new RoundedBoxGeometry(2.2, 0.7, 0.85, 1, 0.05), mat.trim, { p: [tx, 3.55, tz + 1.78] });
    addStatic(new RoundedBoxGeometry(2.2, 0.36, 0.85, 1, 0.05), mat.trim, { p: [tx, 3.38, tz + 2.5] });
    // low platform
    addStatic(new RoundedBoxGeometry(3.3, 0.2, 2.9, 1, 0.05), mat.trim, { p: [10.25, 6.02, 7.15] });
    addStatic(new RoundedBoxGeometry(3.36, 0.14, 2.96, 1, 0.04), mat.coral, { p: [10.25, 5.88, 7.15] });
    // low board
    addStatic(new RoundedBoxGeometry(3.3, 0.15, 0.82, 1, 0.05), mat.trim, { p: [6.88, 6.19, 7.05] });
    addStatic(new RoundedBoxGeometry(0.36, 0.17, 0.84, 1, 0.04), mat.coral, { p: [5.36, 6.19, 7.05] });
    addStatic(new THREE.BoxGeometry(0.14, 1.9, 0.14), mat.steel, { p: [7.15, 5.25, 7.05], r: [0, 0, 0.5] });

    // top platform
    addStatic(new RoundedBoxGeometry(3.55, 0.28, 3.3, 1, 0.06), mat.trim, { p: [tx, 9.66, tz] });
    addStatic(new RoundedBoxGeometry(3.61, 0.16, 3.36, 1, 0.05), mat.coral, { p: [tx, 9.49, tz] });

    const railSeg = (x1, z1, x2, z2, baseY, h = 1.06) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      for (const yy of [h, h * 0.52]) {
        addStatic(new THREE.BoxGeometry(0.045, 0.045, len), mat.steel, { p: [(x1 + x2) / 2, baseY + yy, (z1 + z2) / 2], r: [0, ang, 0] });
      }
      const posts = Math.max(2, Math.round(len / 1.05) + 1);
      for (let i = 0; i < posts; i++) {
        const f = i / (posts - 1);
        addStatic(new THREE.BoxGeometry(0.05, h, 0.05), mat.steel, { p: [x1 + dx * f, baseY + h / 2, z1 + dz * f] });
      }
    };
    const topY = 9.8;
    railSeg(tx - 1.72, tz + 1.58, tx + 1.72, tz + 1.58, topY);
    railSeg(tx + 1.72, tz - 1.58, tx + 1.72, tz + 1.58, topY);
    railSeg(tx - 1.72, tz - 1.58, tx + 1.72, tz - 1.58, topY);
    railSeg(tx - 1.72, tz - 1.58, tx - 1.72, tz - 0.62, topY);
    railSeg(tx - 1.72, tz + 0.62, tx - 1.72, tz + 1.58, topY);
    railSeg(8.65, 8.56, 11.85, 8.56, 6.12, 0.92);
    railSeg(8.65, 6.0, 8.65, 6.55, 6.12, 0.92);
    railSeg(11.85, 6.0, 11.85, 8.56, 6.12, 0.92);

    // high board reaching over the basin
    addStatic(new RoundedBoxGeometry(6.45, 0.19, 0.98, 1, 0.06), mat.coral, { p: [5.36, 9.88, 7.03] });
    addStatic(new RoundedBoxGeometry(0.38, 0.2, 1.0, 1, 0.05), mat.trim, { p: [2.32, 9.88, 7.03] });
    for (const gx of [2.95, 3.32]) {
      addStatic(new THREE.BoxGeometry(0.07, 0.016, 0.86), mat.coralDeep, { p: [gx, 9.985, 7.03] });
    }
    addStatic(new THREE.BoxGeometry(0.16, 2.2, 0.16), mat.steel, { p: [8.05, 8.95, 7.03], r: [0, 0, 0.62] });
    // ladder up the back of the tower
    for (const dz of [-0.24, 0.24]) {
      addStatic(new THREE.CylinderGeometry(0.035, 0.035, 5.2, 8), mat.steel, { p: [tx + 1.43, 6.3, tz + 0.4 + dz] });
    }
    for (let y = 4.2; y < 9.4; y += 0.5) {
      addStatic(new THREE.CylinderGeometry(0.028, 0.028, 0.48, 8), mat.steel, { p: [tx + 1.43, y, tz + 0.4], r: [Math.PI / 2, 0, 0] });
    }
  }

  // ── pool ladders ──────────────────────────────────────────────────────────
  function addLadder(side, z) {
    const x = side * 7.27;
    for (const dz of [-0.32, 0.32]) {
      const pts = [
        new THREE.Vector3(side * 6.95, 3.92, z + dz),
        new THREE.Vector3(side * 7.16, 3.76, z + dz),
        new THREE.Vector3(x, 3.2, z + dz),
        new THREE.Vector3(x, 1.35, z + dz),
      ];
      const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, 0.055, 8, false);
      addStatic(tube, mat.steel, {});
    }
    for (let y = 1.6; y < 3.25; y += 0.4) {
      addStatic(new THREE.CylinderGeometry(0.04, 0.04, 0.64, 8), mat.steel, { p: [x, y, z], r: [Math.PI / 2, 0, 0] });
    }
  }
  addLadder(1, 11.4);
  addLadder(-1, -5.8);

  // ── winter props: furled parasols, stacked loungers, agaves ──────────────
  onProgress(0.52);
  await nextFrame();
  {
    const colorPairs = {
      coral: ['#E9563B', '#FFF1DA'],
      butter: ['#E2B45C', '#FFF1DA'],
      teal: ['#2A8D92', '#FFF1DA'],
    };
    const canopyTop = new THREE.CylinderGeometry(0.07, 0.27, 1.35, 10, 1, true).toNonIndexed();
    const canopyTail = new THREE.CylinderGeometry(0.27, 0.1, 0.46, 10, 1, true).toNonIndexed();

    function coloredCanopy(baseGeo, pair) {
      const g = baseGeo.clone();
      const pos = g.attributes.position;
      const colorsArr = new Float32Array(pos.count * 3);
      const ca = new THREE.Color(pair[0]);
      const cb = new THREE.Color(pair[1]);
      const faces = pos.count / 3;
      for (let f = 0; f < faces; f++) {
        // 10 radial panels around the cone: alternate two fabric colours
        const panel = Math.floor((f % 20) / 2);
        const c = panel % 2 === 0 ? ca : cb;
        for (let k = 0; k < 3; k++) {
          colorsArr[(f * 3 + k) * 3] = c.r;
          colorsArr[(f * 3 + k) * 3 + 1] = c.g;
          colorsArr[(f * 3 + k) * 3 + 2] = c.b;
        }
      }
      g.setAttribute('color', new THREE.BufferAttribute(colorsArr, 3));
      return g;
    }
    const canopyGeo = {};
    for (const k of Object.keys(colorPairs)) {
      const top = coloredCanopy(canopyTop, colorPairs[k]);
      const tail = coloredCanopy(canopyTail, colorPairs[k]);
      canopyGeo[k] = [top, tail];
    }

    function addFurledParasol(x, z, key, rot = 0) {
      const [top, tail] = canopyGeo[key];
      // top: y 5.0 → 6.35 ; tail: y 4.54 → 5.0
      addStatic(top, mat.parasol, { p: [x, 5.675, z], r: [0, rot, 0] });
      addStatic(tail, mat.parasol, { p: [x, 4.77, z], r: [0, rot + 0.3, 0] });
      addStatic(new THREE.CylinderGeometry(0.045, 0.055, 3.55, 8), mat.trim, { p: [x, 4.975, z] });
      addStatic(new THREE.CylinderGeometry(0.3, 0.36, 0.12, 12), mat.trim, { p: [x, 3.26, z] });
      addStatic(new THREE.SphereGeometry(0.075, 10, 8), mat.brass, { p: [x, 6.44, z] });
      addStatic(new THREE.TorusGeometry(0.272, 0.026, 6, 16), mat.trim, { p: [x, 5.0, z], r: [Math.PI / 2, 0, 0] });
      addStatic(new THREE.TorusGeometry(0.125, 0.022, 6, 14), mat.trim, { p: [x, 4.62, z], r: [Math.PI / 2, 0, 0] });
    }
    addFurledParasol(15.25, -11.7, 'coral', 0.2);
    addFurledParasol(15.7, -5.1, 'butter', 1.1);
    addFurledParasol(14.85, 0.9, 'teal', 2.2);
    addFurledParasol(15.45, 7.1, 'coral', 0.6);
    addFurledParasol(15.1, 13.9, 'butter', 1.7);

    const rot2 = (lx, lz, ry) => [lx * Math.cos(ry) + lz * Math.sin(ry), -lx * Math.sin(ry) + lz * Math.cos(ry)];
    function addLoungerStack(x, z, ry, layers = 4) {
      const cushionMats = [mat.cushionCream, mat.cushionButter, mat.cushionTeal, mat.cushionCream];
      // slim metal stand
      for (const [lx, lz] of [[-0.33, 0.66], [0.33, 0.66], [-0.33, -0.66], [0.33, -0.66]]) {
        const [wx, wz] = rot2(lx, lz, ry);
        addStatic(new THREE.BoxGeometry(0.055, 0.34, 0.055), mat.steel, { p: [x + wx, 3.37, z + wz], r: [0, ry, 0] });
      }
      for (const lz of [-0.66, 0.66]) {
        const [wx, wz] = rot2(0, lz, ry);
        addStatic(new THREE.BoxGeometry(0.78, 0.05, 0.05), mat.steel, { p: [x + wx, 3.53, z + wz], r: [0, ry, 0] });
      }
      for (let i = 0; i < layers; i++) {
        const [ox, oz] = rot2(0.025 * (i - (layers - 1) / 2), 0.02 * (i % 2 ? 1 : -1), ry);
        addStatic(new RoundedBoxGeometry(0.78, 0.055, 1.72, 1, 0.025), mat.trim, { p: [x + ox, 3.565 + i * 0.15, z + oz], r: [0, ry + i * 0.012, 0] });
        addStatic(new RoundedBoxGeometry(0.72, 0.085, 1.55, 1, 0.04), cushionMats[i % cushionMats.length], { p: [x + ox, 3.63 + i * 0.15, z + oz], r: [0, ry + i * 0.012, 0] });
      }
      // a folded cream towel on top
      addStatic(new RoundedBoxGeometry(0.62, 0.07, 0.5, 1, 0.03), mat.trim, { p: [x, 3.63 + layers * 0.15 - 0.01, z + 0.36 * Math.cos(ry)], r: [0, ry + 0.2, 0] });
    }
    addLoungerStack(15.9, -8.9, 0.22, 5);
    addLoungerStack(15.2, 4.4, -0.24, 4);
    addLoungerStack(15.6, 11.0, 0.16, 4);

    function addAgave(x, z, scale = 1) {
      addStatic(new THREE.CylinderGeometry(0.62 * scale, 0.48 * scale, 1.0 * scale, 16), mat.terracotta, { p: [x, 3.2 + 0.5 * scale, z] });
      addStatic(new THREE.TorusGeometry(0.62 * scale, 0.06 * scale, 6, 20), mat.terracotta, { p: [x, 3.2 + 1.0 * scale, z], r: [Math.PI / 2, 0, 0] });
      const leafGeo = new THREE.ConeGeometry(0.17 * scale, 1.7 * scale, 5);
      leafGeo.translate(0, 0.85 * scale, 0);
      const N = 11;
      for (let i = 0; i < N; i++) {
        addStatic(leafGeo, i % 2 ? mat.foliage : mat.foliage2, {
          p: [x, 3.2 + 0.98 * scale, z],
          r: [0, (i / N) * TAU + (i % 2) * 0.2, 0.34 + (i % 3) * 0.17],
          s: [1, 0.84 + (i % 4) * 0.08, 1],
        });
      }
    }
    addAgave(-12.5, -17.9, 1.0);
    addAgave(12.9, -18.0, 1.0);
    addAgave(18.0, 5.1, 0.82);
    addAgave(18.2, -12.8, 0.78);
  }

  // ── merge all static architecture into shared-material meshes ─────────────
  onProgress(0.6);
  await nextFrame();
  finalizeStatic();

  // ── pools of light: puddle, floor lettering, blown leaves ────────────────
  {
    // irregular puddle in the deep end, carrying a painted pavilion reflection
    const shape = new THREE.Shape();
    const pts = [];
    const N = 18;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      const rx = 3.0 * (1 + 0.1 * Math.sin(3 * a + 0.4) + 0.06 * Math.cos(5 * a + 1.1));
      const rz = 1.42 * (1 + 0.13 * Math.cos(2 * a + 0.3) + 0.05 * Math.sin(4 * a));
      pts.push(new THREE.Vector2(Math.cos(a) * rx, Math.sin(a) * rz));
    }
    shape.moveTo(pts[0].x, pts[0].y);
    shape.splineThru([...pts.slice(1), pts[0]]);
    const pg = new THREE.ShapeGeometry(shape, 18);
    // normalise UVs to the puddle bounds
    const uv = pg.attributes.uv;
    const pos = pg.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) / 6.4 + 0.5, pos.getY(i) / 3.2 + 0.5);
    }
    const puddle = new THREE.Mesh(pg, mat.puddle);
    puddle.rotation.x = -Math.PI / 2;
    puddle.rotation.z = 0.1;
    puddle.position.set(0.9, 0.024, 9.4);
    puddle.receiveShadow = true;
    puddle.renderOrder = 2;
    group.add(puddle);
  }

  // faded DEEP END lettering painted on the floor toward the deep end
  {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 128);
    ctx.fillStyle = colors.lane;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 86px "Bricolage Grotesque", "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('DEEP END', 256, 68);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const text = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.05),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
    );
    text.rotation.x = -Math.PI / 2;
    text.position.set(0, 0.02, 12.9);
    text.renderOrder = 1;
    group.add(text);
  }

  // a few blown leaves on the floor and steps
  {
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0.12);
    leafShape.quadraticCurveTo(0.075, 0.04, 0.05, -0.06);
    leafShape.quadraticCurveTo(0.02, -0.11, 0, -0.15);
    leafShape.quadraticCurveTo(-0.02, -0.11, -0.05, -0.06);
    leafShape.quadraticCurveTo(-0.075, 0.04, 0, 0.12);
    const leafGeo = new THREE.ShapeGeometry(leafShape, 4);
    leafGeo.rotateX(-Math.PI / 2);
    const leafCount = 20;
    const leaves = new THREE.InstancedMesh(leafGeo, mat.leaf, leafCount);
    const rand = mulberry32(301);
    const dummy = new THREE.Object3D();
    const leafCols = ['#B8672F', '#A64D2B', '#C58F3C', '#7C4A2B', '#D07A3A'];
    const col = new THREE.Color();
    for (let i = 0; i < leafCount; i++) {
      let x;
      let y = 0.024;
      let z;
      if (i < 12) {
        // pool floor
        x = -6.4 + rand() * 12.8;
        z = 0.2 + rand() * 13.2;
        // keep most leaves off the mirror-still centre of the puddle
        if (Math.abs(x - 0.9) < 1.9 && Math.abs(z - 9.4) < 0.8) z += 2.1;
      } else if (i < 16) {
        x = -4.6 + rand() * 9.2;
        z = -14.5 + rand() * 1.0;
        y = stepTops[0] + 0.028;
      } else if (i < 18) {
        x = -3.2 + rand() * 6.4;
        z = -13.4 + rand() * 0.9;
        y = stepTops[1] + 0.028;
      } else {
        x = 7.4 + rand() * 0.5;
        z = 14.65;
        y = 3.405;
      }
      const s = 0.75 + rand() * 0.8;
      dummy.position.set(x, y, z);
      dummy.rotation.set((rand() - 0.5) * 0.22, rand() * TAU, (rand() - 0.5) * 0.22);
      dummy.scale.set(s, s, s * (0.85 + rand() * 0.35));
      dummy.updateMatrix();
      leaves.setMatrixAt(i, dummy.matrix);
      leaves.setColorAt(i, col.set(leafCols[Math.floor(rand() * leafCols.length)]));
    }
    leaves.castShadow = true;
    leaves.receiveShadow = true;
    leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    leaves.computeBoundingSphere?.();
    group.add(leaves);
  }

  // ── Shallow Water (Odile Marchetti): 160 irregular glazed ceramic shards ──
  onProgress(0.68);
  await nextFrame();
  {
    const rand = mulberry32(404);
    function makeShardGeometry(seed) {
      const r = mulberry32(seed);
      const n = 10;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + (r() - 0.5) * 0.24;
        const rad = 0.3 + r() * 0.15;
        pts.push(new THREE.Vector2(Math.cos(a) * rad, Math.sin(a) * rad * 0.8));
      }
      const sh = new THREE.Shape();
      sh.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < n; i++) sh.lineTo(pts[i].x, pts[i].y);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, {
        depth: 0.034,
        bevelEnabled: true,
        bevelSize: 0.02,
        bevelThickness: 0.011,
        bevelSegments: 1,
        steps: 1,
        curveSegments: 1,
      });
      g.center();
      g.rotateX(-Math.PI / 2);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        pos.setY(i, pos.getY(i) + 0.06 * (x * x * 1.3 + z * z * 0.7));
      }
      g.computeVertexNormals();
      return g;
    }
    const shardGeos = [makeShardGeometry(11), makeShardGeometry(29), makeShardGeometry(53)];

    const levels = [
      { top: stepTops[0], z0: -14.95, z1: -14.0, cx: -0.9, halfW0: 3.0, halfW1: 2.7, n: 38 },
      { top: stepTops[1], z0: -13.94, z1: -12.96, cx: -0.25, halfW0: 2.6, halfW1: 2.1, n: 42 },
      { top: stepTops[2], z0: -12.88, z1: -11.9, cx: 0.3, halfW0: 2.0, halfW1: 1.45, n: 42 },
      { top: stepTops[3], z0: -11.84, z1: -11.15, cx: 0.72, halfW0: 1.35, halfW1: 0.85, n: 38 },
    ];
    const palette = {
      celadon: ['#6CA99A', '#7DB8A8', '#5E9D92', '#8FC4B3', '#73B0A2'],
      cream: ['#EFE2C6', '#F4EAD2', '#E8D7B6', '#F7EFD9', '#EADCC0'],
      cobalt: ['#2B5CA8', '#356BB8', '#244E94', '#3C74C0', '#2F5FA6'],
    };
    const families = ['celadon', 'cream', 'cobalt'];
    const items = [];
    const bucketsIdx = { celadon: [], cream: [], cobalt: [] };

    levels.forEach((lv, li) => {
      const cols = 7;
      const rows = Math.ceil(lv.n / cols);
      for (let i = 0; i < lv.n; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        // jittered 7-column grid across the full width of the tongue, so the spill is dense, not a centre pile
        const u = ((col + 0.15 + rand() * 0.7) / cols) * 2 - 1;
        const t = Math.min(1, (row + 0.12 + rand() * 0.76) / rows);
        const halfW = lv.halfW0 + (lv.halfW1 - lv.halfW0) * t;
        const x = lv.cx + u * halfW * (0.94 + rand() * 0.1);
        const z = lv.z0 + t * (lv.z1 - lv.z0) + (rand() - 0.5) * 0.04;
        const y = lv.top + 0.036 + rand() * 0.034 + (rand() > 0.78 ? 0.02 : 0);
        const family = families[(i + li) % 3];
        items.push({
          p: [x, y, z],
          r: [(rand() - 0.5) * 0.18, (rand() - 0.5) * 2.2 + (li % 2 ? 0.28 : -0.24), (rand() - 0.5) * 0.2],
          s: [0.96 + rand() * 0.52, 1, 0.86 + rand() * 0.42],
          family,
          col: palette[family][Math.floor(rand() * palette[family].length)],
        });
      }
    });

    // exactly 160 irregular glazed shards, grouped into three shared glazed families (3 draw calls)
    items.forEach((it) => bucketsIdx[it.family].push(it));
    const shardMats = {
      celadon: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.03, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 1.65, specularIntensity: 1 }),
      cream: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.33, metalness: 0.02, clearcoat: 0.75, clearcoatRoughness: 0.12, envMapIntensity: 1.4, specularIntensity: 1 }),
      cobalt: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.17, metalness: 0.04, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.8, specularIntensity: 1 }),
    };
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    families.forEach((family, fi) => {
      const list = bucketsIdx[family];
      const inst = new THREE.InstancedMesh(shardGeos[fi], shardMats[family], list.length);
      list.forEach((it, i) => {
        dummy.position.set(it.p[0], it.p[1], it.p[2]);
        dummy.rotation.set(it.r[0], it.r[1], it.r[2]);
        dummy.scale.set(it.s[0], it.s[1], it.s[2]);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        inst.setColorAt(i, col.set(it.col));
      });
      inst.castShadow = true;
      inst.receiveShadow = true;
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere?.();
      group.add(inst);
    });
  }

  // ── The Last Length (Tobias Fen): garland + art-directed raking shadow ────
  onProgress(0.78);
  await nextFrame();
  const ropeGroup = new THREE.Group();
  {
    const ropePts = [
      new THREE.Vector3(-11.25, 9.15, -13.6),
      new THREE.Vector3(-8.2, 10.6, -12.9),
      new THREE.Vector3(-4.6, 12.1, -12.35),
      new THREE.Vector3(-0.6, 13.5, -12.15),
      new THREE.Vector3(3.6, 14.05, -12.9),
      new THREE.Vector3(8.6, 13.65, -15.8),
      new THREE.Vector3(15.8, 12.3, -19.15),
    ];
    const curve = new THREE.CatmullRomCurve3(ropePts, false, 'catmullrom', 0.5);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.032, 5, false), mat.cable);
    cable.castShadow = true;
    ropeGroup.add(cable);

    const count = 62;
    const floatGeo = new THREE.SphereGeometry(0.3, 9, 6);
    const floats = new THREE.InstancedMesh(floatGeo, mat.float, count);
    const palette = ['#F15A3F', '#FFF1DA', '#2E98A0', '#FFF1DA', '#F15A3F', '#E2B45C', '#FFF1DA', '#1F7A8A', '#FFF1DA'];
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    const r = mulberry32(88);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const isBig = i % 9 === 4;
      const sc = (isBig ? 1.24 : 1.0) * (0.88 + r() * 0.18);
      // a touch of sag: floats droop slightly below the cable
      dummy.position.copy(p).y -= 0.03 + (isBig ? 0.05 : 0.015) * Math.sin(Math.PI * t);
      dummy.quaternion.setFromUnitVectors(up, tan);
      dummy.scale.set(sc, sc * 1.16, sc);
      dummy.updateMatrix();
      floats.setMatrixAt(i, dummy.matrix);
      floats.setColorAt(i, col.set(isBig ? '#195C6B' : palette[i % palette.length]));
    }
    floats.castShadow = true;
    floats.receiveShadow = true;
    floats.instanceMatrix.needsUpdate = true;
    if (floats.instanceColor) floats.instanceColor.needsUpdate = true;
    floats.computeBoundingSphere?.();
    ropeGroup.add(floats);

    // steel collars and support arms at the two ends
    addStatic(new THREE.TorusGeometry(0.16, 0.045, 8, 18), mat.steel, { p: [-11.25, 9.15, -13.6], r: [0, Math.PI / 2, 0] });
    addStatic(new THREE.CylinderGeometry(0.05, 0.07, 1.38, 10), mat.steel, { p: [-11.25, 8.56, -13.6] });
    addStatic(new THREE.TorusGeometry(0.16, 0.045, 8, 18), mat.steel, { p: [15.8, 12.3, -19.15], r: [0, 0, 0] });
    addStatic(new THREE.BoxGeometry(0.07, 0.07, 0.98), mat.steel, { p: [15.8, 12.3, -19.62] });
    addStatic(new THREE.BoxGeometry(0.07, 0.07, 0.07), mat.steel, { p: [15.8, 12.3, -20.04] });
    group.add(ropeGroup);

    // Art-directed cast-only garland: invisible in colour, but throws the low sun's
    // chain of float shadows across the lanes in the foreground of the basin.
    const proxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true });
    const proxy = new THREE.Group();
    const proxyPts = [
      new THREE.Vector3(-5.2, 0.55, -0.4),
      new THREE.Vector3(-2.7, 0.92, -0.15),
      new THREE.Vector3(0.0, 1.05, 0.0),
      new THREE.Vector3(2.7, 0.86, 0.18),
      new THREE.Vector3(5.2, 0.35, 0.55),
    ];
    const pCurve = new THREE.CatmullRomCurve3(proxyPts, false, 'catmullrom', 0.5);
    const pCable = new THREE.Mesh(new THREE.TubeGeometry(pCurve, 36, 0.03, 5, false), proxyMat);
    pCable.castShadow = true;
    pCable.frustumCulled = false;
    proxy.add(pCable);
    const pCount = 27;
    const pFloats = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 7, 5), proxyMat, pCount);
    for (let i = 0; i < pCount; i++) {
      const t = (i + 0.5) / pCount;
      dummy.position.copy(pCurve.getPointAt(t));
      dummy.quaternion.identity();
      dummy.scale.set(1.1, 1.1, 1.1);
      dummy.updateMatrix();
      pFloats.setMatrixAt(i, dummy.matrix);
    }
    pFloats.instanceMatrix.needsUpdate = true;
    pFloats.castShadow = true;
    pFloats.frustumCulled = false;
    proxy.add(pFloats);
    // tuned so the shadow ribbon from the sun vector crosses the lane lines around z = 1–5
    proxy.position.set(14.0, 5.4, 17.6);
    group.add(proxy);
  }

  // ── Heat Index (June Achterberg): thick transmissive glass lenses, brass rims
  {
    const lenses = [
      { x: 20.25, y: 10.3, r: 2.2, seed: 0, rim: 0.16 },
      { x: 17.1, y: 7.05, r: 0.92, seed: 1, rim: 0.1 },
      { x: 23.05, y: 6.85, r: 1.12, seed: 2, rim: 0.11 },
      { x: 22.55, y: 12.85, r: 0.6, seed: 3, rim: 0.08 },
      { x: 17.35, y: 12.65, r: 0.5, seed: 2, rim: 0.075 },
      { x: 19.55, y: 5.55, r: 0.44, seed: 1, rim: 0.07 },
    ];
    const lensMats = [0, 1, 2, 3].map(
      (seed) =>
        new THREE.MeshPhysicalMaterial({
          map: glassTexture(seed),
          color: 0xffffff,
          roughness: 0.08,
          metalness: 0,
          transmission: 0.56,
          thickness: 0.78,
          ior: 1.46,
          attenuationColor: new THREE.Color(seed === 2 ? '#D98052' : '#2E8C96'),
          attenuationDistance: 2.6,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
          envMapIntensity: 1.65,
          specularIntensity: 1,
        })
    );
    for (const l of lenses) {
      const geo = new THREE.CylinderGeometry(l.r, l.r * 0.965, 0.26, 36, 1, false);
      geo.rotateX(Math.PI / 2);
      const face = new THREE.Mesh(geo, lensMats[l.seed]);
      face.position.set(l.x, l.y, -19.81);
      face.castShadow = false;
      face.receiveShadow = false;
      group.add(face);
      // brass rim + slim inner shadow ring, merged into the brass bucket
      addStatic(new THREE.TorusGeometry(l.r + l.rim * 0.34, l.rim, 8, 30), mat.brass, { p: [l.x, l.y, -19.66], cast: false, receive: false });
      addStatic(new THREE.TorusGeometry(l.r + l.rim * 1.28, l.rim * 0.26, 6, 24), mat.coralDeep, { p: [l.x, l.y, -19.7], cast: false, receive: false });
    }
  }

  // sign face on the pavilion (unique texture, separate draw call)
  {
    const signMat = new THREE.MeshStandardMaterial({ map: signTexture(colors.coral), roughness: 0.64, metalness: 0.02, envMapIntensity: 0.5 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 2.02), signMat);
    sign.position.set(0, 13.86, -19.795);
    group.add(sign);
  }

  // merge any static additions made after the first finalize (collars, lens rims)
  finalizeStatic();

  // ── Towel Song (Sami Okoro): woven stripes, fringe, gravity sag, slow wind ─
  onProgress(0.86);
  await nextFrame();
  const towelPatterns = {
    redCream: [
      ['#E9563B', 0.22],
      ['#FFF1DA', 0.055],
      ['#E2B45C', 0.08],
      ['#FFF1DA', 0.06],
      ['#E9563B', 0.17],
      ['#2A8D92', 0.085],
      ['#FFF1DA', 0.075],
      ['#E9563B', 0.19],
    ],
    aquaCoral: [
      ['#2A8D92', 0.25],
      ['#FFF1DA', 0.07],
      ['#63B7B2', 0.09],
      ['#E9563B', 0.15],
      ['#FFF1DA', 0.06],
      ['#2A8D92', 0.15],
      ['#E2B45C', 0.06],
      ['#FFF1DA', 0.085],
    ],
    butterCoral: [
      ['#E2B45C', 0.24],
      ['#FFF1DA', 0.07],
      ['#E9563B', 0.17],
      ['#FFF1DA', 0.06],
      ['#E9563B', 0.065],
      ['#1D4C52', 0.07],
      ['#E2B45C', 0.15],
      ['#FFF1DA', 0.11],
    ],
  };
  const towelMats = {
    redCream: new THREE.MeshStandardMaterial({ map: towelTexture(towelPatterns.redCream, 4), side: THREE.DoubleSide, roughness: 0.96, metalness: 0, envMapIntensity: 0.28 }),
    aquaCoral: new THREE.MeshStandardMaterial({ map: towelTexture(towelPatterns.aquaCoral, 9), side: THREE.DoubleSide, roughness: 0.96, metalness: 0, envMapIntensity: 0.28 }),
    butterCoral: new THREE.MeshStandardMaterial({ map: towelTexture(towelPatterns.butterCoral, 14), side: THREE.DoubleSide, roughness: 0.96, metalness: 0, envMapIntensity: 0.28 }),
  };

  const towels = [];
  function buildTowelMesh({ width, height, matKey, seed, x, y, z, rotY = 0, amp = 1 }) {
    const cols = 14;
    const rows = 28;
    const pos = [];
    const uvs = [];
    const idx = [];
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        pos.push((c / cols - 0.5) * width, -height * (r / rows), 0);
        uvs.push(c / cols, 1 - r / rows);
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = r * (cols + 1) + c;
        const b = a + 1;
        const cc = a + cols + 1;
        const d = cc + 1;
        idx.push(a, cc, b, b, cc, d);
      }
    }
    // fringed bottom edge: 26 strips, each its own hanging quad beyond the woven body
    const rand = mulberry32(seed * 13 + 5);
    const strips = 26;
    const fringeLen = 0.27;
    for (let k = 0; k < strips; k++) {
      const u0 = k / strips;
      const u1 = (k + 0.64) / strips;
      const x0 = (u0 - 0.5) * width;
      const x1 = (u1 - 0.5) * width;
      const len = fringeLen * (0.78 + rand() * 0.32);
      const base = pos.length / 3;
      pos.push(x0, -height, 0, x1, -height, 0, x0, -height - len, 0, x1, -height - len, 0);
      // sample the bottom stripe of the weave
      uvs.push(u0, 0.04, u1, 0.04, u0, 0.008, u1, 0.008);
      idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, towelMats[matKey]);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { base: Float32Array.from(pos), width, height, seed, amp };
    group.add(mesh);
    towels.push(mesh);
    return mesh;
  }

  // two oversized towels hang from the balcony, four from the colonnade roof edge
  buildTowelMesh({ width: 2.35, height: 3.75, matKey: 'redCream', seed: 4, x: -3.85, y: 12.15, z: -19.44, amp: 0.88 });
  buildTowelMesh({ width: 2.35, height: 3.4, matKey: 'aquaCoral', seed: 9, x: 3.85, y: 12.15, z: -19.44, amp: 0.8 });
  buildTowelMesh({ width: 2.3, height: 3.7, matKey: 'aquaCoral', seed: 2, x: -9.06, y: 7.46, z: -10.2, rotY: Math.PI / 2, amp: 0.95 });
  buildTowelMesh({ width: 2.5, height: 4.05, matKey: 'butterCoral', seed: 6, x: -9.06, y: 7.46, z: -3.5, rotY: Math.PI / 2, amp: 1.0 });
  buildTowelMesh({ width: 2.2, height: 3.25, matKey: 'redCream', seed: 12, x: -9.06, y: 7.46, z: 3.4, rotY: Math.PI / 2, amp: 0.86 });
  buildTowelMesh({ width: 2.3, height: 3.55, matKey: 'aquaCoral', seed: 8, x: -9.06, y: 7.46, z: 9.8, rotY: Math.PI / 2, amp: 0.82 });

  function animateTowel(mesh, t) {
    const pos = mesh.geometry.attributes.position;
    const base = mesh.userData.base;
    const { height, seed, amp } = mesh.userData;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const isFringe = by < -height - 1e-4;
      if (!isFringe) {
        const drop = Math.min(1, Math.max(0, -by / height));
        // slower winter wind than v1: lower frequencies, long lazy billow
        const wave =
          Math.sin(bx * 1.9 + t * 0.62 + seed * 1.3) * 0.13 * Math.pow(drop, 1.25) +
          Math.sin(bx * 3.7 - t * 0.86 + by * 0.7 + seed) * 0.045 * drop +
          Math.sin(t * 0.38 + seed * 0.7) * 0.075 * drop * drop;
        // gravity sag: cloth pulls back toward vertical, with a small hem drop at the centre
        const drape = 0.07 + Math.pow(drop, 1.7) * 0.2;
        const z = wave * amp + drape * (drop > 0.01 ? 1 : 0);
        const x = bx + Math.sin(t * 0.34 + seed * 1.1 + drop * 1.5) * 0.04 * drop;
        const y = by - 0.035 * Math.sin(drop * Math.PI) + 0.02 * Math.sin(t * 0.3 + seed) * drop;
        pos.setXYZ(i, x, y, z);
      } else {
        // fringe inherits the hem motion at drop=1, then swings a little freer
        const fd = Math.max(0, Math.min(1.2, (-by - height) / 0.3));
        const wave =
          Math.sin(bx * 1.9 + t * 0.62 + seed * 1.3) * 0.13 +
          Math.sin(bx * 3.7 - t * 0.86 - height * 0.7 + seed) * 0.045 +
          Math.sin(t * 0.38 + seed * 0.7) * 0.075;
        const baseZ = wave * amp + 0.27;
        const z = baseZ + fd * 0.11 + Math.sin(t * 0.95 + bx * 5.8 + seed) * 0.05 * fd;
        const x = bx + Math.sin(t * 0.34 + seed * 1.1 + 1.5) * 0.04 * amp + Math.sin(t * 0.8 + seed * 2 + bx * 2.0) * 0.022 * fd;
        const y = by - fd * 0.028;
        pos.setXYZ(i, x, y, z);
      }
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }
  // settle all towels into their resting winter drape immediately
  for (const tw of towels) animateTowel(tw, 0.8);

  // ── camera rig: five curated views, orbit, zoom clamp, collision ───────────
  const narrowNow = () => width / height < 0.82;
  const state = {
    view: 'whole-basin',
    basePos: new THREE.Vector3(),
    baseTarget: new THREE.Vector3(),
    fov: 38,
    orbitTarget: { yaw: 0, pitch: 0 },
    orbitCur: { yaw: 0, pitch: 0 },
    zoomTarget: 0,
    zoomCur: 0,
    transition: null,
    dragging: false,
    pointers: new Map(),
    pinchStart: 0,
    pinchZoom: 0,
    lastInteract: 0,
    interacted: false,
    forcedActive: capture,
    ready: false,
    customPose: null,
    autoDrift: !reducedMotion && !capture,
  };

  const currentPos = new THREE.Vector3();
  const currentTarget = new THREE.Vector3();
  const orbitOffset = new THREE.Vector3();
  const orbitEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const orbitQuat = new THREE.Quaternion();

  // solid volumes, expanded by the collision radius; the camera is pushed out of any it enters
  const colliders = [
    { min: [-16.4, 3.1, -25.2], max: [16.4, 15.65, -19.7] }, // pavilion core + sign
    { min: [16.0, 3.1, -25.2], max: [25.3, 14.5, -19.85] }, // east wing
    { min: [-25.3, 3.1, -25.2], max: [-16.0, 13.8, -19.85] }, // west wing
    { min: [-14.1, 3.3, -20.3], max: [-13.1, 8.1, 17.6] }, // colonnade wall + roof back
    { min: [-14.0, 7.45, -20.3], max: [-9.03, 8.1, 17.6] }, // colonnade roof slab
    { min: [8.75, 3.1, 5.7], max: [11.9, 10.2, 8.75] }, // tower shaft + top platform
    { min: [2.0, 9.65, 6.45], max: [8.75, 10.12, 7.65] }, // high board
    { min: [18.9, 3.1, -19.3], max: [19.6, 3.98, 16.3] }, // sea wall
  ];
  for (let z = -17.6; z <= 15.81; z += 3.34) {
    colliders.push({ min: [-9.98, 3.1, z - 0.3], max: [-9.38, 7.92, z + 0.3] }); // colonnade columns
  }

  function resolveCollisions(pos) {
    const R = orbitCfg.collisionRadius;
    // keep within the general site envelope
    pos.x = clamp(pos.x, -28, 28);
    pos.z = clamp(pos.z, -27, 31);
    pos.y = clamp(pos.y, 0.35, 25);

    // pool container: below deck level the camera stays inside the basin, above it clears the coping
    const insideXZ = Math.abs(pos.x) < 7.5 && pos.z > -15 && pos.z < 15;
    const inPoolFootprint = Math.abs(pos.x) < 7.9 && pos.z > -15.35 && pos.z < 15.35;
    if (inPoolFootprint) {
      if (pos.y < 3.2 + R) {
        // inside the basin: clamp to the inner walls and stay above the local floor / step
        pos.x = clamp(pos.x, -7.5 + R, 7.5 - R);
        pos.z = clamp(pos.z, -15 + R, 15 - R);
        let floorY = 0;
        if (pos.z < -13.95) floorY = 2.56;
        else if (pos.z < -12.9) floorY = 1.92;
        else if (pos.z < -11.85) floorY = 1.28;
        else if (pos.z < -10.8) floorY = 0.64;
        pos.y = Math.max(pos.y, floorY + R * 0.8);
      } else if (!insideXZ) {
        // crossing the coping: give a little headroom
        pos.y = Math.max(pos.y, 3.2 + R + 0.08);
      }
    } else {
      pos.y = Math.max(pos.y, 3.2 + R * 0.7);
    }

    // push out of solid volumes along the axis of least penetration
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const b of colliders) {
        const minX = b.min[0] - R;
        const maxX = b.max[0] + R;
        const minY = b.min[1] - R;
        const maxY = b.max[1] + R;
        const minZ = b.min[2] - R;
        const maxZ = b.max[2] + R;
        if (pos.x > minX && pos.x < maxX && pos.y > minY && pos.y < maxY && pos.z > minZ && pos.z < maxZ) {
          const dxMin = pos.x - minX;
          const dxMax = maxX - pos.x;
          const dyMin = pos.y - minY;
          const dyMax = maxY - pos.y;
          const dzMin = pos.z - minZ;
          const dzMax = maxZ - pos.z;
          const m = Math.min(dxMin, dxMax, dyMin, dyMax, dzMin, dzMax);
          if (m === dxMin) pos.x = minX - 0.001;
          else if (m === dxMax) pos.x = maxX + 0.001;
          else if (m === dyMin) pos.y = minY - 0.001;
          else if (m === dyMax) pos.y = maxY + 0.001;
          else if (m === dzMin) pos.z = minZ - 0.001;
          else pos.z = maxZ + 0.001;
          moved = true;
        }
      }
      if (!moved) break;
    }
    return pos;
  }

  function resolvePose(viewId) {
    const p = cfg.views[viewId] || DEFAULT_SCENE.views[viewId];
    const c = narrowNow() && p.mobile ? p.mobile : p.desktop || p;
    return { pos: new THREE.Vector3(...c.pos), target: new THREE.Vector3(...c.target), fov: c.fov };
  }

  function applyOrbit(basePos, baseTarget, orbit, zoom, outPos, outTarget) {
    outTarget.copy(baseTarget);
    orbitOffset.copy(basePos).sub(baseTarget);
    const baseDist = orbitOffset.length();
    if (baseDist < 0.02) {
      outPos.copy(basePos);
      return;
    }
    const closest = Math.min(baseDist, Math.max(orbitCfg.minDistance, baseDist * (1 - orbitCfg.maxZoomIn)));
    const dist = zoom >= 0 ? THREE.MathUtils.lerp(baseDist, closest, zoom) : baseDist * (1 + -zoom * orbitCfg.maxDollyOut);
    orbitEuler.set(orbit.pitch, orbit.yaw, 0, 'YXZ');
    orbitQuat.setFromEuler(orbitEuler);
    orbitOffset.applyQuaternion(orbitQuat).setLength(dist);
    outPos.copy(baseTarget).add(orbitOffset);
    resolveCollisions(outPos);
  }

  function notifyFirstInteract() {
    if (state.interacted) return;
    state.interacted = true;
    try {
      onFirstInteract();
    } catch {}
  }

  function snapToView(viewId, silent = false) {
    state.view = viewId;
    state.customPose = null;
    const pose = resolvePose(viewId);
    state.basePos.copy(pose.pos);
    state.baseTarget.copy(pose.target);
    state.fov = pose.fov;
    state.orbitTarget.yaw = state.orbitTarget.pitch = 0;
    state.orbitCur.yaw = state.orbitCur.pitch = 0;
    state.zoomTarget = state.zoomCur = 0;
    state.transition = null;
    applyOrbit(state.basePos, state.baseTarget, state.orbitCur, state.zoomCur, currentPos, currentTarget);
    camera.position.copy(currentPos);
    camera.fov = state.fov;
    camera.updateProjectionMatrix();
    camera.lookAt(currentTarget);
    if (!silent) onViewChange(viewId);
  }

  function setView(viewId, { instant = false, silent = false } = {}) {
    if (!cfg.views[viewId]) return;
    if (viewId === state.view && !instant) {
      resetOrbit();
      if (!silent) onViewChange(viewId);
      return;
    }
    state.view = viewId;
    state.customPose = null;
    state.orbitTarget.yaw = state.orbitTarget.pitch = 0;
    state.zoomTarget = 0;
    state.lastInteract = performance.now();
    if (instant || reducedMotion) {
      snapToView(viewId, silent);
      return;
    }
    const pose = resolvePose(viewId);
    const dist = currentPos.distanceTo(pose.pos);
    state.transition = {
      fromPos: currentPos.clone(),
      fromTarget: currentTarget.clone(),
      fromFov: camera.fov,
      toPos: pose.pos,
      toTarget: pose.target,
      toFov: pose.fov,
      arc: dist > 4 ? Math.min(3.4, dist * 0.15) : 0,
      start: performance.now(),
      duration: orbitCfg.transitionMs,
    };
    if (!silent) onViewChange(viewId);
  }

  function cycleView(dir = 1) {
    const i = VIEW_ORDER.indexOf(state.view);
    setView(VIEW_ORDER[(i + dir + VIEW_ORDER.length) % VIEW_ORDER.length]);
  }

  function resetOrbit() {
    state.orbitTarget.yaw = 0;
    state.orbitTarget.pitch = 0;
    state.zoomTarget = 0;
    state.lastInteract = performance.now();
    // if a move was in flight, finish it at its destination
    if (state.transition) {
      const tr = state.transition;
      state.basePos.copy(tr.toPos);
      state.baseTarget.copy(tr.toTarget);
      state.fov = tr.toFov;
      state.transition = null;
    }
  }

  function zoomBy(delta) {
    state.zoomTarget = clamp(state.zoomTarget + delta, -1, 1);
    state.lastInteract = performance.now();
    notifyFirstInteract();
  }

  // ── pointer + keyboard interaction ────────────────────────────────────────
  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    container.focus({ preventScroll: true });
    canvas.setPointerCapture?.(e.pointerId);
    state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (state.pointers.size === 1) {
      state.dragging = true;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      container.classList.add('is-dragging');
    } else if (state.pointers.size === 2) {
      const pts = [...state.pointers.values()];
      state.pinchStart = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      state.pinchZoom = state.zoomTarget;
      state.dragging = false;
    }
  }

  function onPointerMove(e) {
    if (!state.pointers.has(e.pointerId)) return;
    const prev = state.pointers.get(e.pointerId);
    state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (state.pointers.size === 2) {
      const pts = [...state.pointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (state.pinchStart > 0) {
        state.zoomTarget = clamp(state.pinchZoom + (d - state.pinchStart) / 180, -1, 1);
        state.lastInteract = performance.now();
        notifyFirstInteract();
      }
      return;
    }
    if (!state.dragging) return;
    // finish any in-flight move when the visitor takes the wheel
    if (state.transition) {
      const tr = state.transition;
      state.basePos.copy(tr.toPos);
      state.baseTarget.copy(tr.toTarget);
      state.fov = tr.toFov;
      state.transition = null;
      state.orbitCur.yaw = state.orbitCur.pitch = 0;
      state.zoomCur = 0;
      currentTarget.copy(tr.toTarget);
      currentPos.copy(state.basePos);
    }
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    if (Math.abs(dx) + Math.abs(dy) > 1) notifyFirstInteract();
    state.orbitTarget.yaw = clamp(state.orbitTarget.yaw + dx * 0.0031, -orbitCfg.yawLimit, orbitCfg.yawLimit);
    state.orbitTarget.pitch = clamp(state.orbitTarget.pitch + dy * 0.0019, orbitCfg.pitchMin, orbitCfg.pitchMax);
    state.lastInteract = performance.now();
  }

  function onPointerUp(e) {
    state.pointers.delete(e.pointerId);
    if (state.pointers.size < 2) state.pinchStart = 0;
    if (state.pointers.size === 0) {
      state.dragging = false;
      container.classList.remove('is-dragging');
    }
    try {
      canvas.releasePointerCapture?.(e.pointerId);
    } catch {}
  }

  function onDoubleClick() {
    resetOrbit();
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowRight') {
      cycleView(1);
      notifyFirstInteract();
      e.preventDefault();
    } else if (e.key === 'ArrowLeft') {
      cycleView(-1);
      notifyFirstInteract();
      e.preventDefault();
    } else if (e.key === '+' || e.key === '=' || e.key === 'ArrowUp') {
      zoomBy(0.25);
      e.preventDefault();
    } else if (e.key === '-' || e.key === '_' || e.key === 'ArrowDown') {
      zoomBy(-0.25);
      e.preventDefault();
    } else if (e.key === 'Home' || e.key === '0') {
      resetOrbit();
      e.preventDefault();
    } else if (['1', '2', '3', '4', '5'].includes(e.key)) {
      const id = VIEW_ORDER[Number(e.key) - 1];
      if (id) {
        setView(id);
        notifyFirstInteract();
      }
      e.preventDefault();
    }
  }

  function onWheel(e) {
    // The page keeps scrolling until the visitor clicks or tabs into the scene.
    if (document.activeElement !== container) return;
    e.preventDefault();
    zoomBy(e.deltaY > 0 ? -0.14 : 0.14);
  }

  container.addEventListener('pointerdown', onPointerDown);
  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('pointerup', onPointerUp);
  container.addEventListener('pointercancel', onPointerUp);
  container.addEventListener('dblclick', onDoubleClick);
  container.addEventListener('keydown', onKeyDown);
  container.addEventListener('wheel', onWheel, { passive: false });

  // ── resize ────────────────────────────────────────────────────────────────
  let lastNarrow = narrowNow();
  function resize() {
    const w = Math.max(1, container.clientWidth || 1);
    const h = Math.max(1, container.clientHeight || 1);
    if (w === width && h === height) return;
    width = w;
    height = h;
    const cap = w < 760 ? cfg.quality.mobileDprCap : cfg.quality.desktopDprCap;
    renderer.setPixelRatio(capture ? Math.min(window.devicePixelRatio || 1, 2) : Math.min(window.devicePixelRatio || 1, cap));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (state.customPose) return;
    const narrow = narrowNow();
    const pose = resolvePose(state.view);
    state.basePos.copy(pose.pos);
    state.baseTarget.copy(pose.target);
    state.fov = pose.fov;
    if (narrow !== lastNarrow || state.transition) {
      lastNarrow = narrow;
      if (!state.transition) snapToView(state.view, true);
    }
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  // ── visibility / intersection ────────────────────────────────────────────
  let outOfView = false;
  const io = new IntersectionObserver(
    (entries) => {
      outOfView = !entries[0].isIntersecting;
    },
    { rootMargin: '140px' }
  );
  io.observe(container);

  // ── compile, first frame, loop ───────────────────────────────────────────
  snapToView('whole-basin', true);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  onProgress(0.94);
  try {
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
  } catch {}
  await nextFrame();

  let elapsed = 0;
  let lastNow = performance.now();
  let raf = 0;
  let running = true;

  renderer.render(scene, camera);
  onProgress(1);
  state.ready = true;

  function frame() {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (document.hidden || (outOfView && !state.forcedActive)) {
      lastNow = performance.now();
      return;
    }
    const nowFrame = performance.now();
    const dt = Math.min((nowFrame - lastNow) / 1000, 0.05);
    lastNow = nowFrame;
    elapsed += dt;
    const t = reducedMotion ? 0 : elapsed;

    if (!reducedMotion) {
      for (const tw of towels) animateTowel(tw, t);
      sea.material.uniforms.uTime.value = t;
      if (ropeGroup) {
        ropeGroup.position.y = Math.sin(t * 0.42) * 0.035;
        ropeGroup.rotation.z = Math.sin(t * 0.27) * 0.0025;
      }
    }

    const now = performance.now();
    if (state.transition) {
      const tr = state.transition;
      let k = clamp((now - tr.start) / tr.duration, 0, 1);
      const e = easeInOutCubic(k);
      currentPos.lerpVectors(tr.fromPos, tr.toPos, e);
      if (tr.arc) currentPos.y += tr.arc * Math.sin(Math.PI * e);
      resolveCollisions(currentPos);
      currentTarget.lerpVectors(tr.fromTarget, tr.toTarget, e);
      camera.position.copy(currentPos);
      camera.fov = THREE.MathUtils.lerp(tr.fromFov, tr.toFov, e);
      camera.updateProjectionMatrix();
      camera.lookAt(currentTarget);
      // keep orbit state anchored at the destination while travelling
      state.basePos.copy(tr.toPos);
      state.baseTarget.copy(tr.toTarget);
      state.fov = tr.toFov;
      state.orbitCur.yaw = state.orbitCur.pitch = 0;
      state.zoomCur = 0;
      if (k >= 1) {
        state.transition = null;
        state.lastInteract = now;
        applyOrbit(state.basePos, state.baseTarget, state.orbitCur, state.zoomCur, currentPos, currentTarget);
        camera.position.copy(currentPos);
        camera.lookAt(currentTarget);
      }
    } else {
      const damp = 1 - Math.exp(-dt * 8.5);
      state.orbitCur.yaw += (state.orbitTarget.yaw - state.orbitCur.yaw) * damp;
      state.orbitCur.pitch += (state.orbitTarget.pitch - state.orbitCur.pitch) * damp;
      state.zoomCur += (state.zoomTarget - state.zoomCur) * damp;
      applyOrbit(state.basePos, state.baseTarget, state.orbitCur, state.zoomCur, currentPos, currentTarget);
      const idle = now - state.lastInteract;
      if (state.autoDrift && !state.dragging && idle > orbitCfg.driftDelayMs) {
        const strength = Math.min(1, (idle - orbitCfg.driftDelayMs) / 2600);
        currentPos.x += Math.sin(elapsed * 0.17) * 0.07 * strength;
        currentPos.y += Math.sin(elapsed * 0.24 + 1.2) * 0.03 * strength;
      }
      camera.position.copy(currentPos);
      camera.fov = state.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(currentTarget);
    }

    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);

  const api = {
    setView,
    cycleView,
    zoomBy,
    resetOrbit,
    snapToView,
    nextView: () => cycleView(1),
    get view() {
      return state.view;
    },
    get ready() {
      return state.ready;
    },
    get cameraState() {
      return {
        pos: camera.position.toArray().map((n) => +n.toFixed(3)),
        target: currentTarget.toArray().map((n) => +n.toFixed(3)),
        fov: +camera.fov.toFixed(2),
        zoom: +state.zoomCur.toFixed(3),
        yaw: +state.orbitCur.yaw.toFixed(3),
        pitch: +state.orbitCur.pitch.toFixed(3),
        transitioning: !!state.transition,
      };
    },
    get stats() {
      return {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
      };
    },
    setActive(v) {
      state.forcedActive = !!v;
    },
    /** Direct pose + exact framing for editorial stills and captures. */
    setPose({ pos, target, fov = 38 }, instant = true) {
      state.transition = null;
      state.orbitTarget.yaw = state.orbitTarget.pitch = 0;
      state.orbitCur.yaw = state.orbitCur.pitch = 0;
      state.zoomTarget = state.zoomCur = 0;
      state.basePos.set(...pos);
      state.baseTarget.set(...target);
      state.fov = fov;
      state.customPose = { pos: [...pos], target: [...target], fov };
      state.autoDrift = false;
      currentPos.copy(state.basePos);
      currentTarget.copy(state.baseTarget);
      camera.position.copy(currentPos);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.lookAt(currentTarget);
      if (!reducedMotion) {
        for (const tw of towels) animateTowel(tw, 0.8);
      }
      renderer.render(scene, camera);
    },
    render() {
      renderer.render(scene, camera);
    },
    resize,
    renderer,
    scene,
    camera,
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('dblclick', onDoubleClick);
      container.removeEventListener('keydown', onKeyDown);
      container.removeEventListener('wheel', onWheel);
      renderer.dispose();
    },
  };

  return api;
}
