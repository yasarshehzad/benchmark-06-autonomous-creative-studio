import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  deckTexture,
  envTexture,
  glassTexture,
  plasterTexture,
  signTexture,
  tileTexture,
  towelTexture,
  mulberry32,
} from './textures.js';

const TAU = Math.PI * 2;
export const VIEW_ORDER = ['basin', 'last-length', 'shallow-water', 'high-board'];

/**
 * Camera positions for the four curated views. All numbers are art-directed:
 * the basin view is a low wide stance from the deep-end corner; the others
 * move close to individual works or up onto the board.
 */
const CAMERA_PRESETS = {
  basin: {
    pos: [-6.9, 8.8, 19.4],
    target: [2.0, 4.2, -6.6],
    fov: 52,
    mobile: { pos: [-4.6, 9.8, 23.2], target: [1.6, 4.8, -6.6], fov: 60 },
  },
  'last-length': {
    pos: [0.3, 2.3, 12.2],
    target: [0.2, 7.0, -2.6],
    fov: 52,
    mobile: { pos: [0.3, 2.1, 14.6], target: [0.1, 7.4, -2.8], fov: 64 },
  },
  'shallow-water': {
    pos: [4.8, 4.25, -2.4],
    target: [-1.4, 1.55, -12.3],
    fov: 46,
    mobile: { pos: [5.4, 4.9, -0.8], target: [-1.2, 1.8, -12.2], fov: 57 },
  },
  'high-board': {
    pos: [7.55, 11.25, 7.02],
    target: [5.9, 6.9, -9.5],
    fov: 58,
    mobile: { pos: [7.8, 12.3, 9.6], target: [5.2, 7.2, -9.2], fov: 64 },
  },
};

function cloneTile(base, rx, ry) {
  const t = base.clone();
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

export async function createLido({
  canvas,
  container,
  onProgress = () => {},
  onViewChange = () => {},
  reducedMotion = false,
  capture = false,
  quality = 'auto',
}) {
  const isSmall = () => container.clientWidth < 760;
  let width = container.clientWidth || 1;
  let height = container.clientHeight || 1;

  onProgress(0.06, 'Mixing the light');

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: capture,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(
    capture ? Math.min(window.devicePixelRatio || 1, 2) : Math.min(window.devicePixelRatio || 1, isSmall() ? 1.35 : 1.65)
  );
  renderer.setSize(width, height, false);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xf7b489, 0.0026);

  const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 600);

  // ── environment ──────────────────────────────────────────────────────────
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envSrc = envTexture();
  const envRT = pmrem.fromEquirectangular(envSrc);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.62;
  envSrc.dispose();
  pmrem.dispose();

  onProgress(0.16, 'Laying tile');
  await nextFrame();

  // ── materials ────────────────────────────────────────────────────────────
  const tileFloorBase = tileTexture({ base: '#2CA8AD', alt: '#1A9099', grout: '#EADAC1', seed: 11, groutPx: 5 });
  const tileStepBase = tileTexture({ base: '#4DBDC0', alt: '#31A5AA', grout: '#F1E1C7', seed: 23, groutPx: 5 });
  const tileWallBase = tileTexture({ base: '#218C97', alt: '#147481', grout: '#D8E2D3', seed: 31, groutPx: 4 });
  const tileDeepBase = tileTexture({ base: '#176F7E', alt: '#0E5B6D', grout: '#BFDAD4', seed: 47, groutPx: 4 });
  // ShapeGeometry uses local metre coordinates as UVs, so repeat = tiles per metre.
  const deckMap = deckTexture([0.25, 0.25]);
  const plasterMap = plasterTexture('#F3E3C6', [2, 1]);

  const mat = {
    plaster: new THREE.MeshStandardMaterial({ map: plasterMap, color: 0xffffff, roughness: 0.9, metalness: 0 }),
    plasterLight: new THREE.MeshStandardMaterial({ color: 0xf8ecd4, roughness: 0.86 }),
    plasterShade: new THREE.MeshStandardMaterial({ color: 0xe2cba9, roughness: 0.92 }),
    coral: new THREE.MeshStandardMaterial({ color: 0xff5a3c, roughness: 0.58, metalness: 0.02 }),
    coralSoft: new THREE.MeshStandardMaterial({ color: 0xf26a4d, roughness: 0.75 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xd9ded8, roughness: 0.28, metalness: 0.85, envMapIntensity: 1.25 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xe7b564, roughness: 0.3, metalness: 0.78, envMapIntensity: 1.1 }),
    lane: new THREE.MeshStandardMaterial({ color: 0xf9e8c9, roughness: 0.5, metalness: 0.02 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x0c3339, roughness: 0.5, metalness: 0.1 }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x0e6d68, roughness: 0.8, side: THREE.DoubleSide }),
    foliage2: new THREE.MeshStandardMaterial({ color: 0x1a8b7c, roughness: 0.8, side: THREE.DoubleSide }),
    terracotta: new THREE.MeshStandardMaterial({ color: 0xd9573c, roughness: 0.85 }),
    deck: new THREE.MeshStandardMaterial({ map: deckMap, color: 0xffffff, roughness: 0.9 }),
    // 35cm glazed tiles: large enough to read cleanly at an angle, dense enough to feel like a lido.
    poolFloor: new THREE.MeshStandardMaterial({
      map: cloneTile(tileFloorBase, 5.36, 9.2),
      roughness: 0.36,
      metalness: 0.04,
      envMapIntensity: 0.85,
    }),
    poolWall: new THREE.MeshStandardMaterial({
      map: cloneTile(tileWallBase, 10.7, 1.14),
      roughness: 0.36,
      metalness: 0.04,
      envMapIntensity: 0.8,
    }),
    poolDeep: new THREE.MeshStandardMaterial({
      map: cloneTile(tileDeepBase, 5.36, 1.14),
      roughness: 0.4,
      metalness: 0.04,
      envMapIntensity: 0.75,
    }),
  };

  const group = new THREE.Group();
  scene.add(group);

  function add(mesh, { cast = true, receive = true } = {}) {
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    group.add(mesh);
    return mesh;
  }

  /** Box whose faces all get square 25cm tiles. */
  function tiledBox(w, h, d, baseTex, { sideTex = baseTex } = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mk = (t, rx, ry) =>
      new THREE.MeshStandardMaterial({
        map: cloneTile(t, rx / 2, ry / 2),
        roughness: 0.38,
        metalness: 0.04,
        envMapIntensity: 0.85,
      });
    const mx = mk(sideTex, d, h);
    const my = mk(baseTex, w, d);
    const mz = mk(baseTex, w, h);
    return new THREE.Mesh(geo, [mx, mx, my, my, mz, mz]);
  }

  // ── sky, sun, sea, clouds ────────────────────────────────────────────────
  const sunDir = new THREE.Vector3(58, 31, -88).normalize();

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(360, 40, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uSunDir: { value: sunDir },
        cTop: { value: new THREE.Color('#0B536B') },
        cHigh: { value: new THREE.Color('#1C8C9D') },
        cMid: { value: new THREE.Color('#FFA172') },
        cHorizon: { value: new THREE.Color('#FFD09C') },
        cLow: { value: new THREE.Color('#FFB482') },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_Position.z = gl_Position.w; // force behind everything
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        uniform vec3 uSunDir, cTop, cHigh, cMid, cHorizon, cLow;
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 col = mix(cHorizon, cMid, smoothstep(0.0, 0.11, h));
          col = mix(col, cHigh, smoothstep(0.055, 0.26, h));
          col = mix(col, cTop, smoothstep(0.2, 0.68, h));
          col = mix(col, cLow, smoothstep(0.02, -0.12, h));
          float sd = max(dot(d, normalize(uSunDir)), 0.0);
          col += vec3(1.0, 0.55, 0.3) * (pow(sd, 8.0) * 0.22 + pow(sd, 60.0) * 0.4);
          // warm wash low on the horizon opposite the sun
          col += vec3(1.0, 0.62, 0.42) * exp(-abs(h) * 16.0) * 0.12;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  const sunPos = new THREE.Vector3(58, 31, -88);
  const sunGroup = new THREE.Group();
  sunGroup.position.copy(sunPos);
  sunGroup.lookAt(0, 4, 16);
  scene.add(sunGroup);

  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(6.4, 64),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        cCore: { value: new THREE.Color('#FFF0C4') },
        cEdge: { value: new THREE.Color('#FF8A56') },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        varying vec2 vUv; uniform vec3 cCore, cEdge;
        void main(){
          float d = length(vUv - 0.5) * 2.0;
          vec3 col = mix(cCore, cEdge, smoothstep(0.12, 1.0, d));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  sunGroup.add(sunDisc);

  const sunHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(58, 58),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        varying vec2 vUv;
        void main(){
          float d = length(vUv - 0.5) * 2.0;
          float a = smoothstep(1.0, 0.1, d);
          a = pow(a, 3.2) * 0.42;
          gl_FragColor = vec4(1.0, 0.66, 0.42, a);
        }
      `,
    })
  );
  sunHalo.position.z = -0.2;
  sunGroup.add(sunHalo);

  // sea plane far behind the lido
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 520),
    new THREE.ShaderMaterial({
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        cNear: { value: new THREE.Color('#2C9DAC') },
        cFar: { value: new THREE.Color('#FFC29B') },
        cGlint: { value: new THREE.Color('#FFF0CB') },
      },
      vertexShader: `varying vec2 vUv; varying vec3 vWorld; void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); vWorld=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
      fragmentShader: `
        varying vec2 vUv; varying vec3 vWorld;
        uniform float uTime; uniform vec3 cNear, cFar, cGlint;
        void main(){
          float farMix = smoothstep(0.0, 1.0, vUv.y);
          vec3 col = mix(cNear, cFar, pow(farMix, 1.4));
          float band = sin(vWorld.z * 0.2 + uTime * 0.25 + sin(vWorld.x * 0.07) * 2.0) * 0.5 + 0.5;
          float glint = pow(band, 10.0) * smoothstep(420.0, 60.0, abs(vWorld.x - 70.0)) * 0.55;
          col += cGlint * glint;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(40, 1.7, -320);
  scene.add(sea);

  // A clean gradient sky keeps the scene poster-like: no cloud props competing
  // with the architecture. Only a few seagull strokes will mark the air.

  // ── lights ───────────────────────────────────────────────────────────────
  const hemi = new THREE.HemisphereLight(0xaee6e8, 0xffc79c, 0.62);
  scene.add(hemi);

  const sunLight = new THREE.DirectionalLight(0xffd9a8, 2.75);
  sunLight.position.set(27, 33, 24);
  sunLight.target.position.set(0, 3.2, -6);
  scene.add(sunLight.target);
  sunLight.castShadow = true;
  const shadowSize = quality === 'low' || isSmall() ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.left = -31;
  sunLight.shadow.camera.right = 31;
  sunLight.shadow.camera.top = 33;
  sunLight.shadow.camera.bottom = -24;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 110;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.035;
  scene.add(sunLight);

  const fill = new THREE.DirectionalLight(0x6fc9d3, 0.28);
  fill.position.set(-22, 12, 16);
  scene.add(fill);

  // ── deck and basin ───────────────────────────────────────────────────────
  onProgress(0.3, 'Draining the pool');
  await nextFrame();

  // The deck is a ring: a large plane with the 15 × 30 m basin cut out.
  // Local (x, y) maps to world (x, -z) after the -90° turn about X.
  {
    const deckShape = new THREE.Shape();
    deckShape.moveTo(-70, -64);
    deckShape.lineTo(70, -64);
    deckShape.lineTo(70, 44);
    deckShape.lineTo(-70, 44);
    deckShape.lineTo(-70, -64);
    const hole = new THREE.Path();
    hole.moveTo(-7.5, -15);
    hole.lineTo(7.5, -15);
    hole.lineTo(7.5, 15);
    hole.lineTo(-7.5, 15);
    hole.lineTo(-7.5, -15);
    deckShape.holes.push(hole);
    const deck = new THREE.Mesh(new THREE.ShapeGeometry(deckShape), mat.deck);
    deck.rotation.x = -Math.PI / 2;
    deck.position.set(0, 3.2, 0);
    deck.receiveShadow = true;
    group.add(deck);
  }

  // pool floor (from steps at z=-10.8 to deep end wall at z=15)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(15, 25.8), mat.poolFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 2.1);
  floor.receiveShadow = true;
  group.add(floor);

  // side walls
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 3.2), mat.poolWall);
    wall.position.set(s * 7.5, 1.6, 0);
    wall.rotation.y = s === -1 ? Math.PI / 2 : -Math.PI / 2;
    wall.receiveShadow = true;
    group.add(wall);

    // cream band and coral pin-line at the top of the tile
    const band = new THREE.Mesh(new THREE.PlaneGeometry(29.9, 0.3), new THREE.MeshStandardMaterial({ color: 0xf6e8d0, roughness: 0.35 }));
    band.position.set(s * 7.485, 2.86, 0);
    band.rotation.y = s === -1 ? Math.PI / 2 : -Math.PI / 2;
    band.receiveShadow = true;
    group.add(band);
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, 29.9), mat.coral);
    pin.position.set(s * 7.475, 2.62, 0);
    group.add(pin);
  }

  // deep end wall (z=+15), faces the pool
  const deepWall = new THREE.Mesh(new THREE.PlaneGeometry(15, 3.2), mat.poolDeep);
  deepWall.position.set(0, 1.6, 15);
  deepWall.rotation.y = Math.PI;
  deepWall.receiveShadow = true;
  group.add(deepWall);

  // stepping stones / shallow-end steps: 4 broad steps down into the basin
  for (let i = 0; i < 4; i++) {
    const top = 2.56 - i * 0.64;
    const len = 1.05 * (i + 1);
    const step = tiledBox(15, top, len, tileStepBase);
    step.position.set(0, top / 2, -15 + len / 2);
    add(step);
  }

  // coping stones around the basin
  for (const s of [-1, 1]) {
    const coping = new RoundedBoxGeometry(0.66, 0.22, 31.4, 2, 0.05);
    const m = add(new THREE.Mesh(coping, mat.plasterLight));
    m.position.set(s * 7.66, 3.28, 0);
  }
  const copingNear = add(new THREE.Mesh(new RoundedBoxGeometry(16.0, 0.22, 0.66, 2, 0.05), mat.plasterLight));
  copingNear.position.set(0, 3.28, 15.08);
  const copingFar = add(new THREE.Mesh(new RoundedBoxGeometry(16.0, 0.22, 0.4, 2, 0.05), mat.plasterLight));
  copingFar.position.set(0, 3.28, -15.05);

  // lane lines and T bars, painted on the drained floor
  for (const x of [-5, -2.5, 0, 2.5, 5]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.012, 25.2), mat.lane);
    line.position.set(x, 0.012, 2.2);
    line.receiveShadow = true;
    group.add(line);
  }
  for (const x of [-6.25, -3.75, -1.25, 1.25, 3.75, 6.25]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.012, 0.24), mat.lane);
    bar.position.set(x, 0.012, 14.15);
    bar.receiveShadow = true;
    group.add(bar);
  }
  // faded "DEEP END" painted on the floor at the deep end
  {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 1024, 256);
    ctx.fillStyle = '#FFF0D4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 180px "Bricolage Grotesque", Arial, sans-serif';
    ctx.fillText('DEEP END', 512, 136);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const text = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 1.35),
      new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: 0.66, roughness: 0.5, depthWrite: false })
    );
    text.rotation.x = -Math.PI / 2;
    text.position.set(0, 0.018, 11.9);
    text.receiveShadow = true;
    group.add(text);
  }

  // ── pavilion at the shallow end ──────────────────────────────────────────
  onProgress(0.42, 'Building the pavilion');
  await nextFrame();

  const ARCHES = [-7.6, 0, 7.6];
  const ARCH_R = 2.15;
  const SPRING_Y = 8.15;
  const BASE_Y = 3.2;
  const facadeFront = -20;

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
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: false, curveSegments: 24 });
    const facade = new THREE.Mesh(geo, mat.plaster);
    facade.position.z = facadeFront - 0.9;
    add(facade);
  }

  // wings
  {
    const wingR = add(new THREE.Mesh(new THREE.BoxGeometry(9, 11.2, 5), mat.plaster));
    wingR.position.set(20.5, 3.2 + 5.6, -22.5);
    const wingL = add(new THREE.Mesh(new THREE.BoxGeometry(9, 10.4, 5), mat.plaster));
    wingL.position.set(-20.5, 3.2 + 5.2, -22.5);

    // raised central parapet behind the sign
    const parapet = add(new THREE.Mesh(new RoundedBoxGeometry(13.2, 1.25, 4.4, 2, 0.08), mat.plasterLight));
    parapet.position.set(0, 14.9, -22.35);

    // cornice lines
    const cornice = add(new THREE.Mesh(new THREE.BoxGeometry(32.6, 0.26, 0.42), mat.plasterLight));
    cornice.position.set(0, 14.34, -19.86);
    const baseLine = add(new THREE.Mesh(new THREE.BoxGeometry(32.2, 0.12, 0.3), mat.coral));
    baseLine.position.set(0, 3.34, -19.88);

    // pilasters
    for (const x of [-15.55, -11.35, 11.35, 15.55]) {
      const pil = add(new THREE.Mesh(new RoundedBoxGeometry(0.82, 11.1, 0.36, 2, 0.05), mat.plasterLight));
      pil.position.set(x, 8.75, -19.86);
      const cap = add(new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.24, 0.5), mat.plasterLight));
      cap.position.set(x, 9.55, -19.82);
      const foot = add(new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.3, 0.5), mat.plasterLight));
      foot.position.set(x, 3.48, -19.82);
    }
  }

  // recessed arched entrances with glazing and mullions
  ARCHES.forEach((cx, i) => {
    const glassShape = new THREE.Shape();
    const r = 1.78;
    const sp = 8.02;
    glassShape.moveTo(cx - r, 3.36);
    glassShape.lineTo(cx + r, 3.36);
    glassShape.lineTo(cx + r, sp);
    glassShape.absarc(cx, sp, r, 0, Math.PI, false);
    glassShape.lineTo(cx - r, 3.36);
    const glassMat = new THREE.MeshStandardMaterial({
      color: i === 1 ? 0xf28a63 : 0x135f70,
      emissive: i === 1 ? 0xc84f33 : 0x0a3f4c,
      emissiveIntensity: i === 1 ? 0.5 : 0.42,
      roughness: 0.18,
      metalness: 0.45,
      envMapIntensity: 1.1,
    });
    const glass = new THREE.Mesh(new THREE.ShapeGeometry(glassShape, 24), glassMat);
    glass.position.z = -22.82;
    group.add(glass);

    // recess floor, sides and ceiling (gives the opening real depth)
    const recessFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.26, 2.85), new THREE.MeshStandardMaterial({ color: 0xe7d2af, roughness: 0.8 }));
    recessFloor.rotation.x = -Math.PI / 2;
    recessFloor.position.set(cx, 3.22, -21.45);
    recessFloor.receiveShadow = true;
    group.add(recessFloor);
    for (const s of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.24, 7.1, 2.85), mat.plasterShade);
      side.position.set(cx + s * (ARCH_R - 0.1), 6.75, -21.45);
      add(side, { cast: false });
    }
    const backPanel = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 6.9), new THREE.MeshStandardMaterial({ color: 0x0d3540, roughness: 0.7 }));
    backPanel.position.set(cx, 6.7, -22.86);
    group.add(backPanel);

    // mullions on the glazing
    const mullionMat = mat.plasterLight;
    for (const dx of i === 1 ? [-0.9, 0, 0.9] : [-0.6, 0.6]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 6.2, 0.16), mullionMat);
      m.position.set(cx + dx, 6.4, -22.66);
      m.castShadow = false;
      group.add(m);
    }
    for (const yy of [5.25, 8.02]) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.13, 0.18), mullionMat);
      t.position.set(cx, yy, -22.64);
      group.add(t);
    }
    const topArc = new THREE.Mesh(new THREE.TorusGeometry(1.76, 0.06, 6, 30, Math.PI), mullionMat);
    topArc.position.set(cx, 8.02, -22.65);
    group.add(topArc);
  });

  // balcony ledge + rails, sign, and the two facade towels
  {
    const ledge = add(new THREE.Mesh(new RoundedBoxGeometry(21.5, 0.2, 0.62, 2, 0.05), mat.plasterLight));
    ledge.position.set(0, 12.15, -19.78);
    const rail = add(new THREE.Mesh(new THREE.BoxGeometry(21.5, 0.055, 0.055), mat.steel));
    rail.position.set(0, 12.95, -19.52);
    const mid = add(new THREE.Mesh(new THREE.BoxGeometry(21.5, 0.035, 0.035), mat.steel));
    mid.position.set(0, 12.6, -19.52);
    for (let x = -10.5; x <= 10.5; x += 3) {
      const post = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 0.05), mat.steel));
      post.position.set(x, 12.55, -19.53);
    }
    const bracketGeo = new THREE.ConeGeometry(0.16, 0.5, 4);
    for (const x of [-8.5, -4.2, 0, 4.2, 8.5]) {
      const b = add(new THREE.Mesh(bracketGeo, mat.steel));
      b.rotation.x = Math.PI / 2;
      b.position.set(x, 11.95, -19.7);
    }

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(10.8, 2.02),
      new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.62, metalness: 0.02, envMapIntensity: 0.5 })
    );
    sign.position.set(0, 13.86, -19.8);
    group.add(sign);
    const signBack = add(new THREE.Mesh(new THREE.BoxGeometry(11.0, 2.2, 0.16), mat.coral));
    signBack.position.set(0, 13.86, -19.89);
  }

  // ── left colonnade ────────────────────────────────────────────────────────
  {
    // back wall with tall arched doorways
    const backWall = add(new THREE.Mesh(new THREE.BoxGeometry(0.44, 4.35, 37), mat.plaster));
    backWall.position.set(-13.75, 3.2 + 2.175, -1.5);

    const doorCols = [0x1a7f8b, 0xf06a4c, 0x0f5e70, 0xf5d8ae, 0x1a7f8b];
    [-14.5, -7.4, -0.3, 6.8, 13.9].forEach((z, i) => {
      const s = new THREE.Shape();
      s.moveTo(-0.95, 0);
      s.lineTo(0.95, 0);
      s.lineTo(0.95, 2.7);
      s.absarc(0, 2.7, 0.95, 0, Math.PI, false);
      s.lineTo(-0.95, 0);
      const door = new THREE.Mesh(
        new THREE.ShapeGeometry(s, 16),
        new THREE.MeshStandardMaterial({ color: doorCols[i], roughness: 0.42, metalness: 0.18, envMapIntensity: 0.8 })
      );
      door.rotation.y = Math.PI / 2;
      door.position.set(-13.51, 3.36, z);
      group.add(door);
      // frame line
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.7, 2.06), mat.plasterLight);
      frame.position.set(-13.55, 5.2, z);
      group.add(frame);
      door.position.x = -13.46;
    });

    // roof slab and coral fascia
    const roof = add(new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.34, 37.4), mat.plasterLight));
    roof.position.set(-11.55, 7.68, -1.4);
    const fascia = add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 37.4), mat.coral));
    fascia.position.set(-9.16, 7.58, -1.4);
    const roofBack = add(new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.62, 37.4, 2, 0.07), mat.plasterLight));
    roofBack.position.set(-13.7, 7.82, -1.4);

    // columns
    const colGeo = new RoundedBoxGeometry(0.44, 3.86, 0.44, 2, 0.055);
    for (let z = -17.6; z <= 15.8; z += 3.34) {
      const col = add(new THREE.Mesh(colGeo, mat.plasterLight));
      col.position.set(-9.68, 5.72, z);
      const cap = add(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.2, 0.72), mat.plasterLight));
      cap.position.set(-9.68, 7.4, z);
      const base = add(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.72), mat.plasterLight));
      base.position.set(-9.68, 3.34, z);
    }
  }

  // right-hand low sea wall and coral cap
  {
    const wall = add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.6, 35), mat.plaster));
    wall.position.set(19.2, 3.5, -1.5);
    const cap = add(new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.13, 35.2, 2, 0.04), mat.coral));
    cap.position.set(19.2, 3.83, -1.5);
  }

  // -- towels: oversized textiles draped from the balcony and colonnade -----
  onProgress(0.52, 'Hanging the towels');
  await nextFrame();

  const towelPatterns = {
    redCream: [
      ['#FF5A3C', 0.24],
      ['#FFF1D6', 0.07],
      ['#FF5A3C', 0.06],
      ['#FFC857', 0.1],
      ['#FFF1D6', 0.1],
      ['#FF5A3C', 0.2],
      ['#FFF1D6', 0.05],
      ['#0B9CA3', 0.12],
      ['#FFF1D6', 0.06],
    ],
    aquaCoral: [
      ['#0B9CA3', 0.28],
      ['#FFF1D6', 0.08],
      ['#21BFC0', 0.1],
      ['#FF5A3C', 0.16],
      ['#FFF1D6', 0.06],
      ['#0B9CA3', 0.16],
      ['#FFC857', 0.06],
      ['#FFF1D6', 0.1],
    ],
    butterCoral: [
      ['#FFC857', 0.26],
      ['#FFF1D6', 0.08],
      ['#FF5A3C', 0.18],
      ['#FFF1D6', 0.06],
      ['#FF5A3C', 0.07],
      ['#0B2F32', 0.07],
      ['#FFC857', 0.16],
      ['#FFF1D6', 0.12],
    ],
  };

  const towels = [];
  function addTowel({ width, height, pattern, seed, x, y, z, rotY = 0, amp = 1 }) {
    const geo = new THREE.PlaneGeometry(width, height, 14, 26);
    geo.translate(0, -height / 2, 0);
    const map = towelTexture(pattern, seed);
    const material = new THREE.MeshStandardMaterial({
      map,
      side: THREE.DoubleSide,
      roughness: 0.94,
      metalness: 0,
      envMapIntensity: 0.4,
    });
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = {
      base: Float32Array.from(geo.attributes.position.array),
      width,
      height,
      seed,
      amp,
    };
    group.add(mesh);
    towels.push(mesh);
    return mesh;
  }

  // facade towels hang over the balcony edge
  addTowel({ width: 2.35, height: 3.75, pattern: towelPatterns.redCream, seed: 4, x: -3.85, y: 12.15, z: -19.5, amp: 0.95 });
  addTowel({ width: 2.35, height: 3.4, pattern: towelPatterns.aquaCoral, seed: 9, x: 3.85, y: 12.15, z: -19.5, amp: 0.85 });
  // left colonnade towels face the pool (+X)
  addTowel({ width: 2.3, height: 3.7, pattern: towelPatterns.aquaCoral, seed: 2, x: -9.09, y: 7.45, z: -10.2, rotY: Math.PI / 2, amp: 1 });
  addTowel({ width: 2.5, height: 4.05, pattern: towelPatterns.butterCoral, seed: 6, x: -9.09, y: 7.45, z: -3.5, rotY: Math.PI / 2, amp: 1.05 });
  addTowel({ width: 2.2, height: 3.25, pattern: towelPatterns.redCream, seed: 12, x: -9.09, y: 7.45, z: 3.4, rotY: Math.PI / 2, amp: 0.9 });
  addTowel({ width: 2.3, height: 3.55, pattern: towelPatterns.aquaCoral, seed: 8, x: -9.09, y: 7.45, z: 9.8, rotY: Math.PI / 2, amp: 0.85 });

  function animateTowel(mesh, t) {
    if (reducedMotion) t = 0.8;
    const pos = mesh.geometry.attributes.position;
    const base = mesh.userData.base;
    const { width, height, seed, amp } = mesh.userData;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const drop = -by / height; // 0 at top, 1 at bottom
      const curl = Math.pow(drop, 1.25);
      const wave =
        Math.sin(bx * 2.1 + t * 1.25 + seed * 1.7) * 0.16 * curl +
        Math.sin(bx * 4.2 - t * 1.8 + by * 0.75 + seed) * 0.055 * curl +
        Math.sin(t * 0.7 + seed) * 0.08 * curl * curl;
      // top wraps gently over the rail, bottom drifts out
      const drape = 0.1 + drop * drop * 0.22;
      pos.setZ(i, (wave * amp) + drape * (drop > 0.02 ? 1 : 0));
      pos.setY(i, by - (drop > 0.02 ? 0.06 * drop : 0));
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }

  // ── diving tower + boards ────────────────────────────────────────────────
  onProgress(0.6, 'Raising the boards');
  await nextFrame();

  {
    const tx = 10.3;
    const tz = 7.2;

    const shaft = add(new THREE.Mesh(new RoundedBoxGeometry(2.75, 6.25, 2.75, 3, 0.08), mat.plaster));
    shaft.position.set(tx, 6.42, tz);

    // tiled wainscot on the faces toward the pool and the deep end
    const tileFront = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.95), new THREE.MeshStandardMaterial({ map: cloneTile(tileWallBase, 1.35, 0.975), roughness: 0.4 }));
    tileFront.position.set(tx, 4.27, tz + 1.386);
    tileFront.receiveShadow = true;
    group.add(tileFront);
    const tileSide = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.95), new THREE.MeshStandardMaterial({ map: cloneTile(tileWallBase, 1.35, 0.975), roughness: 0.4 }));
    tileSide.rotation.y = -Math.PI / 2;
    tileSide.position.set(tx - 1.386, 4.27, tz);
    tileSide.receiveShadow = true;
    group.add(tileSide);

    // steps up to the low platform
    const stepA = add(new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.7, 0.85, 2, 0.05), mat.plasterLight));
    stepA.position.set(tx, 3.55, tz + 1.78);
    const stepB = add(new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.36, 0.85, 2, 0.05), mat.plasterLight));
    stepB.position.set(tx, 3.38, tz + 2.5);
    // low platform
    const lowPlat = add(new THREE.Mesh(new RoundedBoxGeometry(3.3, 0.2, 2.9, 2, 0.05), mat.plasterLight));
    lowPlat.position.set(10.25, 6.02, 7.15);
    const lowLip = add(new THREE.Mesh(new RoundedBoxGeometry(3.36, 0.14, 2.96, 2, 0.04), mat.coral));
    lowLip.position.set(10.25, 5.88, 7.15);
    // low board
    const lowBoard = add(new THREE.Mesh(new RoundedBoxGeometry(3.3, 0.15, 0.82, 2, 0.05), new THREE.MeshStandardMaterial({ color: 0xf8ead0, roughness: 0.55 })));
    lowBoard.position.set(6.88, 6.19, 7.05);
    const lowTip = add(new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.17, 0.84, 2, 0.04), mat.coral));
    lowTip.position.set(5.36, 6.19, 7.05);
    const lowStrut = add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 0.14), mat.steel));
    lowStrut.position.set(7.15, 5.25, 7.05);
    lowStrut.rotation.z = 0.5;

    // top platform
    const topPlat = add(new THREE.Mesh(new RoundedBoxGeometry(3.55, 0.28, 3.3, 2, 0.06), mat.plasterLight));
    topPlat.position.set(tx, 9.66, tz);
    const topLip = add(new THREE.Mesh(new RoundedBoxGeometry(3.61, 0.16, 3.36, 2, 0.05), mat.coral));
    topLip.position.set(tx, 9.49, tz);

    // steel guard rails on the top platform
    function railSeg(x1, z1, x2, z2, baseY, h = 1.06) {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      for (const yy of [h, h * 0.52]) {
        const r = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, len), mat.steel);
        r.position.set((x1 + x2) / 2, baseY + yy, (z1 + z2) / 2);
        r.rotation.y = ang;
        r.castShadow = true;
        group.add(r);
      }
      const posts = Math.max(2, Math.round(len / 1.05) + 1);
      for (let i = 0; i < posts; i++) {
        const f = i / (posts - 1);
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.05), mat.steel);
        p.position.set(x1 + dx * f, baseY + h / 2, z1 + dz * f);
        p.castShadow = true;
        group.add(p);
      }
    }
    const topY = 9.8;
    railSeg(tx - 1.72, tz + 1.58, tx + 1.72, tz + 1.58, topY);
    railSeg(tx + 1.72, tz - 1.58, tx + 1.72, tz + 1.58, topY);
    railSeg(tx - 1.72, tz - 1.58, tx + 1.72, tz - 1.58, topY);
    railSeg(tx - 1.72, tz - 1.58, tx - 1.72, tz - 0.62, topY);
    railSeg(tx - 1.72, tz + 0.62, tx - 1.72, tz + 1.58, topY);
    // low platform rails
    railSeg(8.65, 8.56, 11.85, 8.56, 6.12, 0.92);
    railSeg(8.65, 6.0, 8.65, 6.55, 6.12, 0.92);
    railSeg(11.85, 6.0, 11.85, 8.56, 6.12, 0.92);

    // the high board, reaching out over the drained basin
    const boardMat = new THREE.MeshStandardMaterial({ color: 0xff5a3c, roughness: 0.5, metalness: 0.02 });
    const board = add(new THREE.Mesh(new RoundedBoxGeometry(6.45, 0.19, 0.98, 3, 0.06), boardMat));
    board.position.set(5.36, 9.88, 7.03);
    const boardTip = add(new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.2, 1.0, 2, 0.05), new THREE.MeshStandardMaterial({ color: 0xfff0d5, roughness: 0.5 })));
    boardTip.position.set(2.32, 9.88, 7.03);
    for (const gx of [2.95, 3.32]) {
      const groove = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.86), new THREE.MeshStandardMaterial({ color: 0x9d2f1c, roughness: 0.7 }));
      groove.position.set(gx, 9.982, 7.03);
      group.add(groove);
    }
    const brace = add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), mat.steel));
    brace.position.set(8.05, 8.95, 7.03);
    brace.rotation.z = 0.62;
    // ladder up the back of the tower
    for (const dz of [-0.24, 0.24]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 5.2, 8), mat.steel);
      r.position.set(tx + 1.43, 6.3, tz + dz + 0.4);
      group.add(r);
    }
    for (let y = 4.2; y < 9.4; y += 0.5) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.48, 8), mat.steel);
      rung.rotation.x = Math.PI / 2;
      rung.position.set(tx + 1.43, y, tz + 0.4);
      group.add(rung);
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
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 26, 0.055, 8, false), mat.steel);
      tube.castShadow = true;
      group.add(tube);
    }
    for (let y = 1.6; y < 3.25; y += 0.4) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.64, 8), mat.steel);
      rung.rotation.x = Math.PI / 2;
      rung.position.set(x, y, z);
      rung.castShadow = true;
      group.add(rung);
    }
  }
  addLadder(1, 11.4);
  addLadder(-1, -5.8);

  // ── Shallow Water (Odile Marchetti) ──────────────────────────────────────
  onProgress(0.68, 'Pouring the glazed tide');
  await nextFrame();

  function glaze(color, { rough = 0.07, coat = 1 } = {}) {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness: rough,
      metalness: 0.04,
      clearcoat: coat,
      clearcoatRoughness: 0.035,
      envMapIntensity: 2.0,
      specularIntensity: 1.0,
    });
  }

  {
    const slabs = [
      // x, y, z, w, thickness, depth, rotX, rotZ, colour
      [-1.45, 2.8, -14.28, 3.6, 0.5, 1.38, -0.17, 0.03, 0x1657c7],
      [-1.02, 2.16, -13.12, 3.85, 0.5, 1.46, -0.145, -0.025, 0x10a9ba],
      [-0.58, 1.52, -11.98, 4.05, 0.52, 1.5, -0.12, 0.02, 0x07808f],
      [-0.12, 0.88, -10.82, 4.35, 0.54, 1.56, -0.1, -0.018, 0xf7e5c6],
      [0.3, 0.32, -9.46, 4.8, 0.58, 1.68, -0.055, 0.025, 0xff5a3c],
      [0.75, 0.3, -7.72, 5.55, 0.56, 2.4, 0, 0.04, 0x1a6fd0],
    ];
    for (const [x, y, z, w, t, d, rx, rz, color] of slabs) {
      const geo = new RoundedBoxGeometry(w, t, d, 6, Math.min(0.18, t * 0.4));
      const m = add(new THREE.Mesh(geo, glaze(color)));
      m.position.set(x, y, z);
      m.rotation.x = rx;
      m.rotation.z = rz;
    }
    // a few glazed "droplets" that escaped the spill
    for (const [x, y, z, r, color] of [
      [2.45, 1.78, -12.35, 0.46, 0x21b6c3],
      [2.75, 0.36, -9.95, 0.34, 0xff7a5a],
      [-3.25, 2.78, -14.15, 0.36, 0xffc857],
      [3.65, 0.36, -7.45, 0.4, 0x1a9aa9],
    ]) {
      const drop = add(new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), glaze(color, { rough: 0.05 })));
      drop.scale.y = 0.78;
      drop.position.set(x, y, z);
    }
  }

  // ── The Last Length (Tobias Fen) ─────────────────────────────────────────
  {
    const ropePts = [
      new THREE.Vector3(-11.3, 9.0, -13.8),
      new THREE.Vector3(-6.0, 12.8, -12.2),
      new THREE.Vector3(0.8, 14.9, -12.8),
      new THREE.Vector3(8.0, 14.8, -15.5),
      new THREE.Vector3(16.2, 12.6, -19.4),
    ];
    const curve = new THREE.CatmullRomCurve3(ropePts, false, 'catmullrom', 0.5);
    const rope = new THREE.Group();

    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.038, 6, false), new THREE.MeshStandardMaterial({ color: 0x0a2c31, roughness: 0.5, metalness: 0.3 }));
    cable.castShadow = true;
    rope.add(cable);

    const count = 58;
    const floatGeo = new THREE.SphereGeometry(0.31, 18, 12);
    const floatMat = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.04, envMapIntensity: 0.9 });
    const floats = new THREE.InstancedMesh(floatGeo, floatMat, count);
    floats.castShadow = true;
    floats.receiveShadow = true;
    const palette = [0xff5a3c, 0xfff0d5, 0x25b8ba, 0xfff0d5, 0xff5a3c, 0xffc857, 0xfff0d5, 0x168b9a, 0xfff0d5];
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const isBig = i % 8 === 2;
      const r = isBig ? 1.28 : 1.0;
      dummy.position.copy(p);
      dummy.quaternion.setFromUnitVectors(up, tan);
      dummy.scale.set(r, r * 1.12, r);
      dummy.updateMatrix();
      floats.setMatrixAt(i, dummy.matrix);
      floats.setColorAt(i, col.setHex(isBig ? 0x0c6d7b : palette[i % palette.length]));
    }
    floats.instanceMatrix.needsUpdate = true;
    if (floats.instanceColor) floats.instanceColor.needsUpdate = true;
    rope.add(floats);

    // two simple steel collars where the rope meets architecture
    for (const [x, y, z] of [
      [-11.3, 9.0, -13.8],
      [16.2, 12.6, -19.4],
    ]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 8, 20), mat.steel);
      collar.position.set(x, y, z);
      collar.rotation.y = Math.PI / 2;
      collar.castShadow = true;
      group.add(collar);
    }
    // slim steel post carrying the colonnade-side anchor
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.35, 10), mat.steel);
    post.position.set(-11.3, 8.22, -13.8);
    post.castShadow = true;
    group.add(post);
    group.add(rope);
    scene.userData.rope = rope;
  }

  // ── Heat Index (June Achterberg): glass lenses on the east wing ──────────
  {
    const lenses = [
      { x: 20.25, y: 10.3, r: 2.25, seed: 0, rim: 0.16 },
      { x: 17.15, y: 7.1, r: 0.95, seed: 1, rim: 0.1 },
      { x: 23.0, y: 6.9, r: 1.15, seed: 2, rim: 0.11 },
      { x: 22.55, y: 13.0, r: 0.62, seed: 3, rim: 0.08 },
      { x: 17.25, y: 12.75, r: 0.5, seed: 2, rim: 0.07 },
      { x: 19.5, y: 5.6, r: 0.46, seed: 1, rim: 0.07 },
    ];
    for (const l of lenses) {
      const face = new THREE.Mesh(
        new THREE.CircleGeometry(l.r, 48),
        new THREE.MeshPhysicalMaterial({
          map: glassTexture(l.seed),
          color: 0xffffff,
          roughness: 0.05,
          metalness: 0.55,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
          envMapIntensity: 1.35,
        })
      );
      face.position.set(l.x, l.y, -19.82);
      group.add(face);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(l.r + l.rim * 0.45, l.rim, 12, 56), l.r > 2 ? mat.brass : mat.coral);
      rim.position.set(l.x, l.y, -19.7);
      rim.castShadow = false;
      group.add(rim);
    }
  }

  // ── parasols, loungers and plants ────────────────────────────────────────
  onProgress(0.76, 'Setting out the parasols');
  await nextFrame();

  function addParasol(x, z, canopyA = 0xff5a3c, canopyB = 0xfff0d6, radius = 2.1) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.35, 10), mat.plasterLight);
    pole.position.y = 1.675;
    pole.castShadow = true;
    g.add(pole);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.14, 16), mat.plasterLight);
    base.position.y = 0.07;
    g.add(base);

    const coneGeo = new THREE.ConeGeometry(radius, 0.72, 12, 1, true).toNonIndexed();
    const pos = coneGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const ca = new THREE.Color(canopyA);
    const cb = new THREE.Color(canopyB);
    for (let f = 0; f < pos.count / 3; f++) {
      const c = f % 2 === 0 ? ca : cb;
      for (let k = 0; k < 3; k++) {
        colors[(f * 3 + k) * 3] = c.r;
        colors[(f * 3 + k) * 3 + 1] = c.g;
        colors[(f * 3 + k) * 3 + 2] = c.b;
      }
    }
    coneGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const canopy = new THREE.Mesh(
      coneGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: THREE.DoubleSide })
    );
    canopy.position.y = 3.38;
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    g.add(canopy);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mat.brass);
    finial.position.y = 3.79;
    g.add(finial);
    g.position.set(x, 3.2, z);
    group.add(g);
  }

  function addLounger(x, z, rotY = 0, cushion = 0xf8ead0) {
    const g = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xf5e7ce, roughness: 0.6 });
    const cushionMat = new THREE.MeshStandardMaterial({ color: cushion, roughness: 0.86 });
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.14, 1.42, 2, 0.05), cushionMat);
    seat.position.set(0, 0.48, 0.08);
    seat.castShadow = true;
    g.add(seat);
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.14, 0.88, 2, 0.05), cushionMat);
    back.position.set(0, 0.8, -0.92);
    back.rotation.x = 0.72;
    back.castShadow = true;
    g.add(back);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 1.9), frameMat);
    base.position.set(0, 0.36, -0.12);
    base.castShadow = true;
    g.add(base);
    for (const [lx, lz] of [
      [-0.33, 0.55],
      [0.33, 0.55],
      [-0.33, -0.72],
      [0.33, -0.72],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.38, 0.07), frameMat);
      leg.position.set(lx, 0.19, lz);
      g.add(leg);
    }
    // folded towel roll at the foot
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.6, 12), new THREE.MeshStandardMaterial({ color: 0x23b3b5, roughness: 0.9 }));
    roll.rotation.z = Math.PI / 2;
    roll.position.set(0.02, 0.64, 0.66);
    roll.castShadow = true;
    g.add(roll);
    g.position.set(x, 3.2, z);
    g.rotation.y = rotY;
    group.add(g);
  }

  addParasol(15.0, -10.6, 0xff5a3c, 0xfff0d6, 2.15);
  addParasol(15.7, -3.4, 0xffc857, 0xfff0d6, 2.0);
  addParasol(14.7, 2.1, 0x1ba4ad, 0xfff0d6, 2.1);
  addParasol(15.5, 14.2, 0xff5a3c, 0xfff0d6, 2.0);
  addLounger(14.7, -12.1, 0.35, 0xf8ead0);
  addLounger(16.2, -11.2, -0.25, 0xffd9a0);
  addLounger(15.2, -4.9, 0.3, 0xf8ead0);
  addLounger(15.0, 3.5, 0.2, 0xfff0d6);
  addLounger(16.4, 15.2, -0.5, 0xf8ead0);

  // potted agaves flanking the pavilion steps
  function addAgave(x, z, scale = 1) {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.72 * scale, 0.52 * scale, 1.05 * scale, 20), mat.terracotta);
    pot.position.y = 0.525 * scale;
    pot.castShadow = true;
    pot.receiveShadow = true;
    g.add(pot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.72 * scale, 0.075 * scale, 8, 24), mat.terracotta);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.05 * scale;
    g.add(rim);
    const leafGeo = new THREE.ConeGeometry(0.19 * scale, 1.8 * scale, 5);
    leafGeo.translate(0, 0.9 * scale, 0);
    const N = 11;
    for (let i = 0; i < N; i++) {
      const leaf = new THREE.Mesh(leafGeo, i % 2 ? mat.foliage : mat.foliage2);
      leaf.position.y = 1.0 * scale;
      leaf.rotation.y = (i / N) * TAU + (i % 2) * 0.2;
      leaf.rotation.z = 0.32 + (i % 3) * 0.18;
      leaf.scale.set(1, 0.82 + (i % 4) * 0.09, 1);
      leaf.castShadow = true;
      g.add(leaf);
    }
    g.position.set(x, 3.2, z);
    group.add(g);
  }
  addAgave(-12.3, -17.8, 1.05);
  addAgave(13.3, -17.8, 1.05);
  addAgave(18.2, 4.9, 0.82);

  // ── seagulls (simple ink-coloured wing strokes high over the sea) ────────
  const birds = [];
  {
    const birdMat = new THREE.LineBasicMaterial({ color: 0x163e46, transparent: true, opacity: 0.62, fog: false });
    const wingPts = [
      [0, 0, 0],
      [0.9, 0.25, 0],
      [0, 0, 0],
      [-0.9, 0.25, 0],
    ];
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group();
      const geo = new THREE.BufferGeometry().setFromPoints(wingPts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      const l = new THREE.LineSegments(geo, birdMat);
      g.add(l);
      g.userData = {
        r: 16 + i * 5.5,
        speed: 0.05 + i * 0.007,
        phase: i * 1.9,
        y: 24 + (i % 4) * 4.2,
        cx: -8 + (i % 3) * 14,
        cz: -66 - (i % 2) * 22,
        s: 0.75 + (i % 3) * 0.25,
      };
      g.scale.setScalar(g.userData.s);
      group.add(g);
      birds.push(g);
    }
  }

  onProgress(0.86, 'Letting the afternoon in');
  await nextFrame();

  // ── camera rig ───────────────────────────────────────────────────────────
  const state = {
    view: 'basin',
    basePos: new THREE.Vector3(),
    baseTarget: new THREE.Vector3(),
    fov: 46,
    orbitTarget: { yaw: 0, pitch: 0 },
    orbitCur: { yaw: 0, pitch: 0 },
    zoomTarget: 0,
    zoomCur: 0,
    transition: null,
    dragging: false,
    lastX: 0,
    lastY: 0,
    moved: 0,
    pointers: new Map(),
    pinchStart: 0,
    pinchZoom: 0,
    lastInteract: 0,
    forcedActive: capture,
    visible: true,
    ready: false,
    customPose: null,
    autoDrift: !reducedMotion && !capture,
  };

  const currentPos = new THREE.Vector3();
  const currentTarget = new THREE.Vector3();
  const tmpPos = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();
  const tmpOffset = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler();

  function resolvePose(viewId = state.view) {
    const p = CAMERA_PRESETS[viewId];
    const useMobile = width / height < 0.82;
    const c = useMobile && p.mobile ? p.mobile : p;
    return {
      pos: new THREE.Vector3(...c.pos),
      target: new THREE.Vector3(...c.target),
      fov: c.fov,
    };
  }

  function applyOrbit(basePos, baseTarget, orbit, zoom, outPos, outTarget) {
    outTarget.copy(baseTarget);
    tmpOffset.copy(basePos).sub(baseTarget);
    const dist = tmpOffset.length();
    const mult = 1 - zoom * 0.2;
    tmpEuler.set(orbit.pitch, orbit.yaw, 0, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);
    tmpOffset.applyQuaternion(tmpQuat).multiplyScalar(mult);
    outPos.copy(baseTarget).add(tmpOffset);
    if (dist < 0.01) outPos.copy(basePos);
  }

  function snapToView(viewId, instant = true) {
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
    onViewChange(viewId);
  }

  function setView(viewId, { instant = false, silent = false } = {}) {
    if (!CAMERA_PRESETS[viewId]) return;
    if (viewId === state.view && !instant) {
      resetOrbit();
      return;
    }
    state.view = viewId;
    state.customPose = null;
    state.orbitTarget.yaw = state.orbitTarget.pitch = 0;
    state.zoomTarget = 0;
    state.lastInteract = performance.now();
    if (instant || reducedMotion || capture) {
      snapToView(viewId, true);
      return;
    }
    const pose = resolvePose(viewId);
    state.transition = {
      fromPos: currentPos.clone(),
      fromTarget: currentTarget.clone(),
      fromFov: camera.fov,
      toPos: pose.pos,
      toTarget: pose.target,
      toFov: pose.fov,
      start: performance.now(),
      duration: 1550,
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
  }

  function zoomBy(delta) {
    state.zoomTarget = THREE.MathUtils.clamp(state.zoomTarget + delta, -1, 1);
    state.lastInteract = performance.now();
  }

  // ── pointer + keyboard interaction ───────────────────────────────────────
  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    container.focus({ preventScroll: true });
    canvas.setPointerCapture?.(e.pointerId);
    state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (state.pointers.size === 1) {
      state.dragging = true;
      state.moved = 0;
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
        const dz = (d - state.pinchStart) / 180;
        state.zoomTarget = THREE.MathUtils.clamp(state.pinchZoom + dz, -1, 1);
        state.lastInteract = performance.now();
      }
      return;
    }
    if (!state.dragging) return;
    // finish any in-flight camera move when the visitor takes the wheel
    if (state.transition) {
      const to = state.transition.toPos;
      currentPos.copy(to);
      currentTarget.copy(state.transition.toTarget);
      state.basePos.copy(to);
      state.baseTarget.copy(state.transition.toTarget);
      state.fov = state.transition.toFov;
      state.transition = null;
    }
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    state.moved += Math.abs(dx) + Math.abs(dy);
    const yawLimit = 0.72;
    const pitchMin = -0.12;
    const pitchMax = 0.26;
    state.orbitTarget.yaw = THREE.MathUtils.clamp(state.orbitTarget.yaw + dx * 0.0031, -yawLimit, yawLimit);
    state.orbitTarget.pitch = THREE.MathUtils.clamp(state.orbitTarget.pitch + dy * 0.0019, pitchMin, pitchMax);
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
      e.preventDefault();
    } else if (e.key === 'ArrowLeft') {
      cycleView(-1);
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
    } else if (['1', '2', '3', '4'].includes(e.key)) {
      setView(VIEW_ORDER[Number(e.key) - 1]);
      e.preventDefault();
    }
  }
  function onWheel(e) {
    // Only capture the wheel once the visitor has deliberately clicked or tabbed into the scene.
    if (document.activeElement !== container) return;
    e.preventDefault();
    zoomBy(e.deltaY > 0 ? -0.16 : 0.16);
  }

  container.addEventListener('pointerdown', onPointerDown);
  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('pointerup', onPointerUp);
  container.addEventListener('pointercancel', onPointerUp);
  container.addEventListener('dblclick', onDoubleClick);
  container.addEventListener('keydown', onKeyDown);
  container.addEventListener('wheel', onWheel, { passive: false });

  // ── resize ───────────────────────────────────────────────────────────────
  let lastNarrow = width / height < 0.82;
  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    if (w === width && h === height) return;
    width = w;
    height = h;
    renderer.setPixelRatio(
      capture ? Math.min(window.devicePixelRatio || 1, 2) : Math.min(window.devicePixelRatio || 1, w < 760 ? 1.35 : 1.65)
    );
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (state.customPose) return; // editorial captures keep their exact framing through resizes
    const narrow = width / height < 0.82;
    const wasTransitioning = !!state.transition;
    const base = resolvePose(state.view);
    state.basePos.copy(base.pos);
    state.baseTarget.copy(base.target);
    if (narrow !== lastNarrow || wasTransitioning || capture) {
      lastNarrow = narrow;
      snapToView(state.view, true);
    } else {
      state.fov = base.fov;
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
    { rootMargin: '120px' }
  );
  io.observe(container);

  // ── compile, first frame, loop ───────────────────────────────────────────
  snapToView('basin', true);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  onProgress(0.93, 'Warming the tiles');
  try {
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
  } catch {
    // compileAsync is an optimisation only; rendering still works without it.
  }
  await nextFrame();

  let elapsed = 0;
  let lastNow = performance.now();
  let raf = 0;
  let running = true;

  // A tiny deterministic first pose so the 3D scene never exposes a blank frame.
  renderer.render(scene, camera);
  onProgress(1, 'The lido is open');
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

    // towels
    for (const tw of towels) animateTowel(tw, t);
    // rope installation breathes almost imperceptibly
    if (scene.userData.rope) {
      scene.userData.rope.position.y = Math.sin(t * 0.55) * 0.055;
      scene.userData.rope.rotation.z = Math.sin(t * 0.31) * 0.004;
    }
    // sea, clouds, birds, motes
    sea.material.uniforms.uTime.value = t;
    sunHalo.scale.setScalar(1 + Math.sin(t * 0.4) * 0.035);
    for (const b of birds) {
      const u = b.userData;
      const a = t * u.speed * 0.35 + u.phase;
      b.position.set(u.cx + Math.cos(a) * u.r, u.y + Math.sin(a * 2.1) * 1.1, u.cz + Math.sin(a) * u.r * 0.55);
      b.rotation.y = -a;
      b.children[0].rotation.z = reducedMotion ? 0 : Math.sin(t * 2.3 + u.phase) * 0.18;
    }
    // camera motion
    const now = performance.now();
    let basePos = state.basePos;
    let baseTarget = state.baseTarget;

    if (state.transition) {
      const tr = state.transition;
      let k = (now - tr.start) / tr.duration;
      k = Math.min(1, Math.max(0, k));
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      currentPos.lerpVectors(tr.fromPos, tr.toPos, e);
      currentTarget.lerpVectors(tr.fromTarget, tr.toTarget, e);
      camera.fov = THREE.MathUtils.lerp(tr.fromFov, tr.toFov, e);
      camera.updateProjectionMatrix();
      state.basePos.copy(tr.toPos);
      state.baseTarget.copy(tr.toTarget);
      state.fov = tr.toFov;
      state.orbitCur.yaw = state.orbitCur.pitch = 0;
      state.zoomCur = 0;
      camera.position.copy(currentPos);
      camera.lookAt(currentTarget);
      if (k >= 1) {
        state.transition = null;
        state.lastInteract = now;
      }
    } else {
      const damp = 1 - Math.exp(-dt * 8.5);
      state.orbitCur.yaw += (state.orbitTarget.yaw - state.orbitCur.yaw) * damp;
      state.orbitCur.pitch += (state.orbitTarget.pitch - state.orbitCur.pitch) * damp;
      state.zoomCur += (state.zoomTarget - state.zoomCur) * damp;
      applyOrbit(basePos, baseTarget, state.orbitCur, state.zoomCur, tmpPos, tmpTarget);
      // slow idle drift when nobody is interacting
      const idle = now - state.lastInteract;
      if (state.autoDrift && !state.dragging && idle > 2200) {
        const strength = Math.min(1, (idle - 2200) / 2600);
        tmpPos.x += Math.sin(elapsed * 0.19) * 0.12 * strength;
        tmpPos.y += Math.sin(elapsed * 0.27 + 1.2) * 0.05 * strength;
      }
      camera.position.copy(tmpPos);
      camera.fov = state.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(tmpTarget);
    }

    renderer.render(scene, camera);
  }

  // keep parallax sky centred on the camera so the horizon never shifts
  function centreSky() {
    sky.position.copy(camera.position);
  }
  // patch into render loop using onBeforeRender on sky instead of per-frame override
  sky.onBeforeRender = (r, s, cam) => {
    sky.position.copy(cam.position);
    sky.updateMatrixWorld();
  };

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
    setActive(v) {
      state.forcedActive = !!v;
    },
    /** Direct pose for high-resolution editorial captures. */
    setPose({ pos, target, fov = 46 }, instant = true) {
      state.transition = null;
      state.orbitTarget.yaw = state.orbitTarget.pitch = 0;
      state.orbitCur.yaw = state.orbitCur.pitch = 0;
      state.zoomTarget = state.zoomCur = 0;
      state.basePos.set(...pos);
      state.baseTarget.set(...target);
      state.fov = fov;
      state.customPose = { pos: [...pos], target: [...target], fov };
      state.autoDrift = false;
      applyOrbit(state.basePos, state.baseTarget, state.orbitCur, state.zoomCur, currentPos, currentTarget);
      camera.position.copy(currentPos);
      camera.fov = state.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(currentTarget);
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
