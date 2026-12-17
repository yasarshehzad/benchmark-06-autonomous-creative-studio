import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE, makeCanvas, canvasTexture, mulberry32, makeBlobShadowTexture, clamp, lerp, smoothstep, ease } from './core.js';
import { makeGlassMaterial, makeLiquidMaterial, makeGoldMaterial } from './product.js';

// ---------------------------------------------------------------------------
// Contact / blob shadow card
// ---------------------------------------------------------------------------
export function createContactShadow({ width = 1.6, depth = 1.2, opacity = 0.55, color = '#1a0904' } = {}) {
  const tex = canvasTexture(makeBlobShadowTexture(1), { srgb: false });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, color: new THREE.Color(color), toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.006;
  mesh.renderOrder = 0;
  return mesh;
}

// ---------------------------------------------------------------------------
// Plinth / display disc (lathe with softly rounded top edge)
// ---------------------------------------------------------------------------
export function createPlinth({ radius = 1.05, height = 0.16, color = PALETTE.cream, roughness = 0.58, clearcoat = 0.12, envMapIntensity = 0.75, segments = 160 } = {}) {
  const bevel = Math.min(0.035, height * 0.28);
  const profile = [
    [0.0, 0.0], [radius - bevel * 1.6, 0.0], [radius - bevel * 0.4, bevel * 0.35], [radius, bevel * 1.15],
    [radius, height - bevel], [radius - bevel * 0.35, height - bevel * 0.25], [radius - bevel * 1.25, height], [0.0, height],
  ];
  const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(color), roughness, metalness: 0, clearcoat, clearcoatRoughness: 0.5, envMapIntensity });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

// ---------------------------------------------------------------------------
// Rocks / stemless tumbler with animated liquid fill
// ---------------------------------------------------------------------------
const TUMBLER_PROFILE = [
  [0.000, 0.000], [0.240, 0.000], [0.308, 0.012], [0.333, 0.036], [0.344, 0.082],
  [0.366, 0.185], [0.400, 0.340], [0.438, 0.540], [0.462, 0.720], [0.474, 0.840],
  [0.473, 0.888], [0.463, 0.916], [0.449, 0.920], // outer lip
  [0.442, 0.905], [0.440, 0.860], [0.432, 0.790], [0.410, 0.560], [0.376, 0.365],
  [0.341, 0.242], [0.314, 0.126], [0.290, 0.108], [0.200, 0.104], [0.000, 0.102],
];
const TUMBLER_INNER = [[0.104, 0.290], [0.126, 0.314], [0.242, 0.341], [0.365, 0.376], [0.560, 0.410], [0.790, 0.432], [0.860, 0.440]];
export function tumblerInnerRadius(y) {
  if (y <= TUMBLER_INNER[0][0]) return TUMBLER_INNER[0][1];
  for (let i = 0; i < TUMBLER_INNER.length - 1; i++) {
    const [y0, r0] = TUMBLER_INNER[i], [y1, r1] = TUMBLER_INNER[i + 1];
    if (y <= y1) return lerp(r0, r1, (y - y0) / (y1 - y0));
  }
  return TUMBLER_INNER[TUMBLER_INNER.length - 1][1];
}
export const TUMBLER = { rimY: 0.918, rimR: 0.458, innerBottomY: 0.104, maxFill: 0.80 };

export function createTumbler(opts = {}) {
  const { glass: glassOverride = {}, liquid: liquidOverride = {}, segments = 192 } = opts;
  const group = new THREE.Group();
  group.name = 'ORLA_Tumbler';
  const glassGeo = new THREE.LatheGeometry(TUMBLER_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  glassGeo.computeVertexNormals();
  const glassMat = makeGlassMaterial({
    roughness: 0.016, thickness: 0.12, attenuationColor: new THREE.Color('#EAF6FF'), attenuationDistance: 2.6,
    envMapIntensity: 2.0, ior: 1.5, specularIntensity: 1.0, ...glassOverride,
  });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.renderOrder = 2; glass.castShadow = false; glass.receiveShadow = false;
  group.add(glass);

  const liquidMat = makeLiquidMaterial({
    color: new THREE.Color('#CE2A0C'), emissive: new THREE.Color('#C02007'), emissiveIntensity: 0.5, roughness: 0.12, clearcoat: 0.9, ...liquidOverride,
  });
  let liquidMesh = new THREE.Mesh(new THREE.BufferGeometry(), liquidMat);
  liquidMesh.name = 'tumblerLiquid'; liquidMesh.renderOrder = 1; liquidMesh.visible = false;
  group.add(liquidMesh);
  let currentLevel = 0;
  function setFill(level) {
    level = clamp(level, 0, 0.86);
    if (Math.abs(level - currentLevel) < 0.0006 && liquidMesh.visible) return;
    currentLevel = level;
    if (level <= 0.112) { liquidMesh.visible = false; return; }
    liquidMesh.visible = true;
    const pts = [[0.0, 0.098], [0.27, 0.098], [0.30, 0.112]];
    const ys = [];
    for (let y = 0.14; y < level - 0.012; y += 0.045) ys.push(y);
    for (const y of ys) pts.push([tumblerInnerRadius(y) - 0.006, y]);
    const topR = tumblerInnerRadius(level) - 0.006;
    pts.push([topR, level - 0.006]);
    pts.push([Math.max(0.02, topR - 0.022), level]); // meniscus lip
    pts.push([0.0, level - 0.002]);
    const geo = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 80);
    geo.computeVertexNormals();
    liquidMesh.geometry.dispose();
    liquidMesh.geometry = geo;
  }
  group.userData = { glass, glassMat, liquidMesh, liquidMat, setFill, getFill: () => currentLevel, innerRadius: tumblerInnerRadius };
  return group;
}

// ---------------------------------------------------------------------------
// Crystal-clear ice cube (kept opaque so it reads correctly through transmissive glass)
// ---------------------------------------------------------------------------
export function createIceCube({ size = 0.25, color = '#D7EDFF', coreColor = '#DFF4FF', seed = 1 } = {}) {
  const group = new THREE.Group();
  const geo = new RoundedBoxGeometry(size, size * 0.94, size * 0.98, 8, size * 0.21);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.055,
    metalness: 0.0,
    transmission: 1.0,
    thickness: size * 0.9,
    ior: 1.31,
    attenuationColor: new THREE.Color('#CFEAFF'),
    attenuationDistance: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.0,
    specularIntensity: 1.0,
  });
  const cube = new THREE.Mesh(geo, mat);
  group.add(cube);
  // cloudy inner heart + trapped air pearls + bright fracture planes
  const rand = mulberry32(seed * 977 + 13);
  const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(coreColor), transparent: true, opacity: 0.16, depthWrite: false });
  const core = new THREE.Mesh(new THREE.SphereGeometry(size * 0.27, 18, 12), coreMat);
  core.scale.set(1.2, 0.72, 0.95); core.position.set((rand() - 0.5) * size * 0.1, (rand() - 0.5) * size * 0.08, (rand() - 0.5) * size * 0.08);
  core.rotation.set(rand() * 2, rand() * 2, rand() * 2);
  group.add(core);
  const pearlMat = new THREE.MeshBasicMaterial({ color: 0xEAF7FF, transparent: true, opacity: 0.62, depthWrite: false });
  for (let i = 0; i < 7; i++) {
    const rr = size * (0.022 + rand() * 0.03);
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(rr, 10, 8), pearlMat);
    pearl.position.set((rand() - 0.5) * size * 0.56, (rand() - 0.45) * size * 0.5, (rand() - 0.5) * size * 0.56);
    pearl.scale.set(1, 1.25 + rand() * 0.5, 1);
    group.add(pearl);
  }
  const crackMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  for (let i = 0; i < 3; i++) {
    const s = size * (0.16 + rand() * 0.22);
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(s * 1.4, s * 0.55), crackMat);
    crack.position.set((rand() - 0.5) * size * 0.3, (rand() - 0.5) * size * 0.25, (rand() - 0.5) * size * 0.3);
    crack.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    group.add(crack);
  }
  group.userData = { cube, mat };
  return group;
}

export function createIceMaterials() { return {}; }

// ---------------------------------------------------------------------------
// Procedural orange slice (rind + pith + juicy segments + pulp vesicles)
// Built in the XY plane, thickness along Z. radius default 0.40 (≈ 80 mm slice)
// ---------------------------------------------------------------------------
export function createOrangeSlice({ radius = 0.40, thickness = 0.062, segments = 9, rindColor = '#F26A1B', fleshColor = '#FF7C22', pithColor = '#FFEBD2', seed = 5 } = {}) {
  const group = new THREE.Group();
  group.name = 'OrangeSlice';
  const rand = mulberry32(seed * 1337 + 7);
  const mats = {
    rind: new THREE.MeshPhysicalMaterial({ color: new THREE.Color(rindColor), roughness: 0.46, clearcoat: 0.25, clearcoatRoughness: 0.5, envMapIntensity: 0.9 }),
    pith: new THREE.MeshStandardMaterial({ color: new THREE.Color(pithColor), roughness: 0.82, metalness: 0 }),
    flesh: new THREE.MeshPhysicalMaterial({ color: new THREE.Color(fleshColor), roughness: 0.27, clearcoat: 0.65, clearcoatRoughness: 0.18, emissive: new THREE.Color('#FF4A00'), emissiveIntensity: 0.22, envMapIntensity: 1.25, sheen: 0.5, sheenColor: new THREE.Color('#FFC15A') }),
    juice: new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#FF9A3D'), roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.08, emissive: new THREE.Color('#FF6A10'), emissiveIntensity: 0.4, envMapIntensity: 1.5 }),
  };

  // Rind outer band (open cylinder, axis Z)
  const rind = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness, 112, 1, true), mats.rind);
  rind.rotation.x = Math.PI / 2;
  group.add(rind);
  // Rind face rims (both sides)
  for (const sgn of [1, -1]) {
    const rim = new THREE.Mesh(new THREE.RingGeometry(radius * 0.855, radius * 1.001, 112), mats.rind);
    rim.position.z = sgn * thickness * 0.499;
    if (sgn < 0) rim.rotation.y = Math.PI;
    group.add(rim);
    const pithRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.80, radius * 0.862, 112), mats.pith);
    pithRing.position.z = sgn * thickness * 0.502;
    if (sgn < 0) pithRing.rotation.y = Math.PI;
    group.add(pithRing);
  }
  // Pith membrane discs just behind segment faces (gaps between segments read as pith)
  const memGeo = new THREE.CircleGeometry(radius * 0.805, 96);
  for (const sgn of [1, -1]) {
    const mem = new THREE.Mesh(memGeo, mats.pith);
    mem.position.z = sgn * (thickness * 0.74 * 0.5 + 0.0006);
    if (sgn < 0) mem.rotation.y = Math.PI;
    group.add(mem);
  }

  // Flesh wedges (extruded, beveled)
  const step = (Math.PI * 2) / segments;
  const gap = 0.05; // radians of pith gap between segments
  const rOuter = radius * 0.79, rInner = radius * 0.045;
  const depthSeg = thickness * 0.74 * 0.92, bevelT = thickness * 0.065;
  for (let i = 0; i < segments; i++) {
    const a0 = i * step + gap / 2, a1 = (i + 1) * step - gap / 2;
    const shape = new THREE.Shape();
    shape.moveTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
    shape.lineTo(Math.cos(a0) * rOuter, Math.sin(a0) * rOuter);
    shape.absarc(0, 0, rOuter, a0, a1, false);
    shape.lineTo(Math.cos(a1) * rInner, Math.sin(a1) * rInner);
    shape.absarc(0, 0, rInner, a1, a0, true);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: depthSeg, bevelEnabled: true, bevelThickness: bevelT, bevelSize: 0.0035, bevelSegments: 2, curveSegments: 10, steps: 1 });
    geo.translate(0, 0, -depthSeg / 2);
    const wedge = new THREE.Mesh(geo, mats.flesh);
    group.add(wedge);
  }
  // Central pith star (tiny disc) covers inner tips
  for (const sgn of [1, -1]) {
    const dot = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.06, 24), mats.pith);
    dot.position.z = sgn * (depthSeg * 0.5 + bevelT + 0.0008);
    if (sgn < 0) dot.rotation.y = Math.PI;
    group.add(dot);
  }

  // Pulp vesicles — glistening radial streaks on both faces
  const vesGeo = new THREE.SphereGeometry(1, 10, 8);
  const perSide = segments * 3;
  const vesicles = new THREE.InstancedMesh(vesGeo, mats.juice, perSide * 2);
  const dummy = new THREE.Object3D();
  let vi = 0;
  for (const sgn of [1, -1]) {
    for (let i = 0; i < segments; i++) {
      const mid = (i + 0.5) * step;
      for (let k = 0; k < 3; k++) {
        const rr = radius * (0.28 + k * 0.17 + (rand() - 0.5) * 0.045);
        const aa = mid + (rand() - 0.5) * step * 0.42;
        dummy.position.set(Math.cos(aa) * rr, Math.sin(aa) * rr, sgn * (depthSeg * 0.5 + bevelT + 0.0004));
        dummy.rotation.set(0, 0, aa);
        dummy.scale.set(radius * (0.10 + rand() * 0.05), radius * (0.025 + rand() * 0.012), 0.0035);
        dummy.updateMatrix();
        vesicles.setMatrixAt(vi++, dummy.matrix);
      }
    }
  }
  vesicles.count = vi;
  group.add(vesicles);

  // Small calyx / stem nub on the rind edge (adds realism at macro distance)
  const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.035, 10), new THREE.MeshStandardMaterial({ color: new THREE.Color('#7D8A34'), roughness: 0.8 }));
  nub.rotation.z = Math.PI / 2; nub.position.set(radius + 0.005, 0.0, 0.0);
  group.add(nub);

  group.userData = { mats, radius };
  return group;
}

// Whole orange with dimpled peel (for table vignettes)
export function createWholeOrange({ radius = 0.36 } = {}) {
  const c = makeCanvas(512, 256);
  const g = c.getContext('2d');
  g.fillStyle = '#F2661B'; g.fillRect(0, 0, 512, 256);
  const rand = mulberry32(33);
  for (let i = 0; i < 9000; i++) {
    const x = rand() * 512, y = rand() * 256, rr = 0.6 + rand() * 1.6;
    const a = 0.15 + rand() * 0.25;
    g.fillStyle = rand() > 0.5 ? `rgba(255,170,80,${a})` : `rgba(140,40,5,${a})`;
    g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.fill();
  }
  const map = canvasTexture(c, { wrap: THREE.RepeatWrapping });
  const bumpC = makeCanvas(256, 256); const bg = bumpC.getContext('2d'); bg.fillStyle = '#808080'; bg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4500; i++) { const v = 80 + Math.floor(rand() * 110); bg.fillStyle = `rgb(${v},${v},${v})`; bg.beginPath(); bg.arc(rand() * 256, rand() * 256, 1 + rand() * 2, 0, 6.3); bg.fill(); }
  const bump = canvasTexture(bumpC, { srgb: false, wrap: THREE.RepeatWrapping });
  const geo = new THREE.SphereGeometry(radius, 64, 48);
  // slightly oblate / asymmetric
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setY(i, y * 0.93);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 2.4, roughness: 0.52, clearcoat: 0.35, clearcoatRoughness: 0.45, envMapIntensity: 1.0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

// ---------------------------------------------------------------------------
// Rising bubble column inside a glass (opaque pearl-like beads so they read
// through transmissive glass)
// ---------------------------------------------------------------------------
export function createBubbleColumn({ count = 64, radius = 0.36, material = null, seed = 7, minSize = 0.007, maxSize = 0.021 } = {}) {
  const rand = mulberry32(seed * 991 + 3);
  const data = [];
  for (let i = 0; i < count; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * radius * 0.88;
    data.push({
      x: Math.cos(ang) * rad, z: Math.sin(ang) * rad,
      r: Math.sin(ang) * rad * 0.25, // secondary drift
      phase: rand(), speed: 0.45 + rand() * 0.65, wob: 0.6 + rand() * 1.8, wobPhase: rand() * 6.28,
      size: minSize + Math.pow(rand(), 2.2) * (maxSize - minSize),
    });
  }
  const mat = material || new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#FFE4C4'), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, emissive: new THREE.Color('#FFB070'), emissiveIntensity: 0.32, envMapIntensity: 1.6 });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mat, count);
  mesh.frustumCulled = false;
  mesh.name = 'bubbles';
  const dummy = new THREE.Object3D();
  function update(t, fillLevel, { spawn = 1, speed = 1 } = {}) {
    for (let i = 0; i < count; i++) {
      const b = data[i];
      const life = ((b.phase + t * b.speed * speed * 0.28) % 1 + 1) % 1;
      const y = 0.12 + (0.86 * life) * Math.max(0.001, fillLevel - 0.12);
      const vis = spawn > 0.01 && y <= fillLevel - 0.015 && y > 0.115;
      const s = vis ? b.size * spawn : 0;
      const ang = t * b.wob * 0.9 + b.wobPhase;
      dummy.position.set(b.x + Math.sin(ang) * 0.014 + b.r * 0.2, y, b.z + Math.cos(ang) * 0.014);
      dummy.scale.set(s, s * (1.0 + 0.25 * Math.sin(life * 9.0 + i)), s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, update, data };
}

// ---------------------------------------------------------------------------
// Pour stream — tapered, glossy liquid rope following a cubic Bézier
// ---------------------------------------------------------------------------
function cubicBezier(p0, p1, p2, p3, s) {
  const u = 1 - s;
  const a = u * u * u, b = 3 * u * u * s, c = 3 * u * s * s, d = s * s * s;
  return new THREE.Vector3(
    a * p0.x + b * p1.x + c * p2.x + d * p3.x,
    a * p0.y + b * p1.y + c * p2.y + d * p3.y,
    a * p0.z + b * p1.z + c * p2.z + d * p3.z,
  );
}
function cubicTangent(p0, p1, p2, p3, s) {
  const u = 1 - s;
  return new THREE.Vector3(
    3 * u * u * (p1.x - p0.x) + 6 * u * s * (p2.x - p1.x) + 3 * s * s * (p3.x - p2.x),
    3 * u * u * (p1.y - p0.y) + 6 * u * s * (p2.y - p1.y) + 3 * s * s * (p3.y - p2.y),
    3 * u * u * (p1.z - p0.z) + 6 * u * s * (p2.z - p1.z) + 3 * s * s * (p3.z - p2.z),
  ).normalize();
}

export class PourStream {
  constructor(material = null, { tubular = 44, radial = 12 } = {}) {
    this.tubular = tubular; this.radial = radial;
    this.material = material || new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#E33A15'), roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.05,
      emissive: new THREE.Color('#C02408'), emissiveIntensity: 0.52, envMapIntensity: 1.45, sheen: 0.5, sheenColor: new THREE.Color('#FFB160'),
    });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.material);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.name = 'pourStream';
    this._geo = this.mesh.geometry;
    this._visible = false;
  }
  hide() { this.mesh.visible = false; }
  update(p0, dir, arcLen, p3, { head = 1, radius = 0.052, wobble = 1, time = 0, tail = 1 } = {}) {
    this.mesh.visible = true;
    head = clamp(head, 0.001, 1);
    const p1 = p0.clone().addScaledVector(dir, arcLen);
    const p2 = p3.clone().add(new THREE.Vector3(0, 0.46, 0));
    const N = this.tubular, R = this.radial;
    const positions = new Float32Array((N + 1) * (R + 1) * 3);
    const uvs = new Float32Array((N + 1) * (R + 1) * 2);
    const indices = [];
    const ref = Math.abs(dir.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const s = u * head;
      const c = cubicBezier(p0, p1, p2, p3, s);
      const tan = cubicTangent(p0, p1, p2, p3, s);
      // organic wobble (becomes zero at both ends so stream stays attached & lands cleanly)
      const wobEnv = Math.sin(Math.PI * u);
      const wob = wobble * 0.007 * wobEnv;
      c.x += Math.sin(s * 17.0 + time * 9.0) * wob;
      c.z += Math.cos(s * 13.0 - time * 7.0) * wob;
      const n = new THREE.Vector3().crossVectors(tan, ref).normalize();
      const b = new THREE.Vector3().crossVectors(tan, n).normalize();
      let rad = radius * (0.82 + 0.18 * Math.sin(Math.PI * Math.min(1, u * 1.05))); // gentle swell mid-stream
      if (head < 0.999) {
        // rounded leading bead
        rad *= 0.55 + 0.45 * Math.sin(Math.PI * 0.5 * Math.min(1, u * 1.6));
        if (u > 0.86) rad *= Math.sqrt(Math.max(0.0, 1 - Math.pow((u - 0.86) / 0.14, 2)));
      } else {
        if (u < 0.06) rad *= 0.72 + 0.28 * (u / 0.06);
        rad *= tail;
      }
      for (let j = 0; j <= R; j++) {
        const a = (j / R) * Math.PI * 2;
        const nx = Math.cos(a) * n.x + Math.sin(a) * b.x;
        const ny = Math.cos(a) * n.y + Math.sin(a) * b.y;
        const nz = Math.cos(a) * n.z + Math.sin(a) * b.z;
        // tiny elliptical flattening
        const k = (i * (R + 1) + j) * 3;
        positions[k] = c.x + nx * rad; positions[k + 1] = c.y + ny * rad; positions[k + 2] = c.z + nz * rad;
        const ku = (i * (R + 1) + j) * 2;
        uvs[ku] = u; uvs[ku + 1] = j / R;
      }
    }
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < R; j++) {
        const a = i * (R + 1) + j; const b2 = a + 1; const c2 = a + (R + 1); const d2 = c2 + 1;
        indices.push(a, c2, b2, b2, c2, d2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    this.mesh.geometry = geo;
    if (this._geo && this._geo !== geo) this._geo.dispose();
    this._geo = geo;
  }
}

// ---------------------------------------------------------------------------
// HDR sun disc + halo (camera-facing planes or fixed backdrop planes)
// ---------------------------------------------------------------------------
export function createSunDisc({ radius = 2.0, color = '#FF9A45', coreColor = '#FFF0C8', intensity = 1.6 } = {}) {
  const group = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: {
      uColor: { value: new THREE.Color(color) }, uCore: { value: new THREE.Color(coreColor) }, uIntensity: { value: intensity },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform vec3 uColor; uniform vec3 uCore; uniform float uIntensity;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float edge = smoothstep(1.0, 0.972, d);
        float inner = smoothstep(0.88, 0.05, d);
        vec3 col = mix(uColor * 1.35, uCore * 1.5, inner * 0.55);
        gl_FragColor = vec4(col * uIntensity * edge, edge);
      }`,
  });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  group.add(disc);

  const haloMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uColor: { value: new THREE.Color(color) }, uIntensity: { value: intensity } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform vec3 uColor; uniform float uIntensity;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float halo = pow(max(0.0, 1.0 - d), 3.2) * 0.42;
        gl_FragColor = vec4(uColor * halo * uIntensity, halo);
      }`,
  });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(radius * 5.2, radius * 5.2), haloMat);
  halo.position.z = -0.02;
  group.add(halo);
  group.userData = { disc, halo, mat, haloMat, uniforms: mat.uniforms };
  return group;
}

// ---------------------------------------------------------------------------
// Soft round catch-light card for subtle lens flare / bloom orb
// ---------------------------------------------------------------------------
export function createGlowSprite({ size = 1.0, color = '#FFD7A0', opacity = 0.6 } = {}) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec2 vUv; uniform vec3 uColor; uniform float uOpacity; void main(){ float d = length(vUv-0.5)*2.0; float g = pow(max(0.0,1.0-d), 2.5); gl_FragColor = vec4(uColor*g*uOpacity, g*uOpacity); }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.frustumCulled = false;
  return mesh;
}
