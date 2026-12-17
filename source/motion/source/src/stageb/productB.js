import * as THREE from 'three';
import { PALETTE, makeCanvas, canvasTexture, mulberry32, clamp, smoothstep, lerp } from '../core.js';
import { makeThickGlass, makeRefractiveLiquid } from './materials.js';

export const BOTTLE_B = {
  bodyRadius: 0.432, height: 2.19, labelY: 0.78, labelH: 0.84, labelRadius: 0.437, labelTheta: 2.62,
  capOriginY: 1.94, mouthY: 1.955, pivotY: 1.66,
};

const PROFILE = [
  [0.000, 0.000], [0.300, 0.000], [0.390, 0.012], [0.425, 0.045], [0.432, 0.120],
  [0.432, 1.300], [0.428, 1.350], [0.410, 1.420], [0.381, 1.492], [0.342, 1.566],
  [0.296, 1.640], [0.246, 1.706], [0.196, 1.760], [0.160, 1.810], [0.142, 1.860],
  [0.142, 1.896], [0.160, 1.910], [0.160, 1.934], [0.146, 1.948], [0.146, 1.968],
  [0.118, 1.972], [0.096, 1.962], [0.092, 1.935], [0.100, 1.860], [0.130, 1.790],
  [0.180, 1.720], [0.235, 1.650], [0.295, 1.570], [0.345, 1.490], [0.375, 1.410],
  [0.392, 1.340], [0.397, 1.270], [0.397, 0.160], [0.360, 0.095], [0.250, 0.078],
  [0.000, 0.072],
];
const FLUTE_JS = [6, 7, 8, 9, 10, 11];
const INNER_WALL = [[1.270, 0.397], [1.340, 0.392], [1.410, 0.375], [1.490, 0.345], [1.570, 0.295], [1.650, 0.235], [1.720, 0.180], [1.790, 0.130], [1.860, 0.100]];
function innerRadiusAt(y) {
  if (y <= 0.16) return 0.36 + (y - 0.095) / (0.16 - 0.095) * 0.03;
  if (y <= 1.27) return 0.397;
  for (let i = 0; i < INNER_WALL.length - 1; i++) {
    const [y0, r0] = INNER_WALL[i], [y1, r1] = INNER_WALL[i + 1];
    if (y <= y1) return lerp(r0, r1, (y - y0) / (y1 - y0));
  }
  return INNER_WALL[INNER_WALL.length - 1][1];
}
function outerRadiusAt(y) {
  const pts = [[0.0, 0.432], [1.30, 0.432], [1.35, 0.428], [1.42, 0.410], [1.492, 0.381], [1.566, 0.342], [1.64, 0.296], [1.706, 0.246], [1.76, 0.196], [1.81, 0.16], [1.86, 0.142]];
  for (let k = 0; k < pts.length - 1; k++) if (y <= pts[k + 1][0]) return lerp(pts[k][1], pts[k + 1][1], (y - pts[k][0]) / (pts[k + 1][0] - pts[k][0]));
  return 0.142;
}

// ---------------------------------------------------------------------------
// Label — cream uncoated paper: visible fibre, pressed-relief wordmark, 1.6x
// larger flavour line, upright ORLA / APERITIVO.
// ---------------------------------------------------------------------------
let _label = null;
export function getLabelB() {
  if (_label) return _label;
  const W = 2048, H = 1458;
  const c = makeCanvas(W, H); const g = c.getContext('2d');
  g.fillStyle = '#F2E5CF'; g.fillRect(0, 0, W, H);
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, 'rgba(255,248,234,0.55)'); bg.addColorStop(0.55, 'rgba(255,248,234,0)'); bg.addColorStop(1, 'rgba(120,74,36,0.12)');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const rand = mulberry32(4917);
  // visible paper fibre: short hairs + specks
  for (let i = 0; i < 900; i++) {
    const x = rand() * W, y = rand() * H, len = 8 + rand() * 34, a = rand() * Math.PI;
    g.strokeStyle = rand() > 0.45 ? `rgba(255,250,238,${0.10 + rand() * 0.12})` : `rgba(96,62,32,${0.06 + rand() * 0.09})`;
    g.lineWidth = 0.8 + rand() * 1.1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  for (let i = 0; i < 18000; i++) {
    const x = rand() * W, y = rand() * H, a = 0.025 + rand() * 0.06;
    g.fillStyle = rand() > 0.45 ? `rgba(255,250,238,${a})` : `rgba(86,54,28,${a})`;
    g.fillRect(x, y, 1 + rand() * 5, 1);
  }
  for (let i = 0; i < 10; i++) {
    const x = rand() * W, y = rand() * H, r = 160 + rand() * 380;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(150,100,50,0.045)'); rg.addColorStop(1, 'rgba(150,100,50,0)');
    g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.globalAlpha = 0.04; g.fillStyle = '#6a4a2a';
  for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 1);
  g.globalAlpha = 1;

  // Sun disc rising from bottom rim
  const sx = 1565, sy = 1270, sr = 380;
  g.lineWidth = 7; g.strokeStyle = '#13284A';
  for (const rr of [sr + 50, sr + 94]) { g.globalAlpha = rr === sr + 50 ? 0.9 : 0.35; g.beginPath(); g.arc(sx, sy, rr, Math.PI, Math.PI * 2, false); g.stroke(); }
  g.globalAlpha = 1;
  const sunGrad = g.createLinearGradient(sx, sy - sr, sx, sy + 50);
  sunGrad.addColorStop(0, '#FFB347'); sunGrad.addColorStop(0.38, '#FF7A29'); sunGrad.addColorStop(0.8, '#FF5A1F'); sunGrad.addColorStop(1, '#E6451A');
  g.fillStyle = sunGrad; g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#13284A'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(1030, sy); g.lineTo(2048 - 12, sy); g.stroke();

  // Wordmark ORLA
  g.fillStyle = '#13284A'; g.textBaseline = 'alphabetic';
  g.font = '600 350px "Fraunces Variable", "Fraunces", Georgia, serif';
  if ('letterSpacing' in g) g.letterSpacing = '8px';
  g.fillText('ORLA', 520, 618);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.fillRect(532, 686, 470, 6);
  g.font = '650 46px "Hanken Grotesk", "Helvetica Neue", Arial, sans-serif';
  if ('letterSpacing' in g) g.letterSpacing = '26px';
  g.fillText('APERITIVO', 534, 772);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  // Flavour line — 1.6x larger so it is readable in the packshot
  g.font = '600 44px "Hanken Grotesk", "Helvetica Neue", Arial, sans-serif';
  if ('letterSpacing' in g) g.letterSpacing = '6px';
  g.fillText('BITTER ORANGE  ·  RHUBARB  ·  SEA SALT', 534, 852);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  // ink mottling
  const mott = mulberry32(99);
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 1700; i++) { g.fillStyle = `rgba(242,229,207,${0.05 + mott() * 0.15})`; g.fillRect(mott() * W, mott() * H, 1 + mott() * 3, 1 + mott() * 2); }
  g.globalCompositeOperation = 'source-over';

  // Bump/relief canvas: wordmark + rule press into the paper
  const bc = makeCanvas(W, H); const bg2 = bc.getContext('2d');
  bg2.fillStyle = '#808080'; bg2.fillRect(0, 0, W, H);
  const br = mulberry32(888);
  for (let i = 0; i < 26000; i++) { const v = 104 + Math.floor(br() * 48); bg2.fillStyle = `rgba(${v},${v},${v},0.5)`; bg2.fillRect(br() * W, br() * H, 1 + br() * 2, 1); }
  bg2.fillStyle = '#B4B4B4'; bg2.textBaseline = 'alphabetic';
  bg2.font = '600 350px "Fraunces Variable", "Fraunces", Georgia, serif';
  if ('letterSpacing' in bg2) bg2.letterSpacing = '8px';
  bg2.fillText('ORLA', 520, 618);
  if ('letterSpacing' in bg2) bg2.letterSpacing = '0px';
  bg2.fillRect(532, 686, 470, 6);
  bg2.font = '650 46px "Hanken Grotesk", "Arial", sans-serif';
  if ('letterSpacing' in bg2) bg2.letterSpacing = '26px';
  bg2.fillText('APERITIVO', 534, 772);
  if ('letterSpacing' in bg2) bg2.letterSpacing = '0px';
  bg2.font = '600 44px "Hanken Grotesk", "Arial", sans-serif';
  if ('letterSpacing' in bg2) bg2.letterSpacing = '6px';
  bg2.fillText('BITTER ORANGE  ·  RHUBARB  ·  SEA SALT', 534, 852);
  if ('letterSpacing' in bg2) bg2.letterSpacing = '0px';

  const map = canvasTexture(c, { anisotropy: 16 });
  const bump = canvasTexture(bc, { srgb: false, anisotropy: 16 });
  _label = { map, bump };
  return _label;
}

let _capTopTex = null;
function getCapTopTexture() {
  if (_capTopTex) return _capTopTex;
  const S = 512; const c = makeCanvas(S, S); const g = c.getContext('2d');
  const rg = g.createRadialGradient(220, 190, 20, 256, 256, 270);
  rg.addColorStop(0, '#23467D'); rg.addColorStop(0.55, '#13284A'); rg.addColorStop(1, '#0A1830');
  g.fillStyle = rg; g.fillRect(0, 0, S, S);
  g.strokeStyle = '#D8AE68'; g.lineWidth = 10; g.beginPath(); g.arc(256, 256, 228, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(216,174,104,0.55)'; g.lineWidth = 3; g.beginPath(); g.arc(256, 256, 206, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#FF5A1F';
  g.beginPath(); g.arc(256, 286, 90, Math.PI, Math.PI * 2, false); g.lineTo(346, 286); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,170,100,0.9)'; g.lineWidth = 5;
  for (const rr of [116, 146]) { g.beginPath(); g.arc(256, 286, rr, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
  g.strokeStyle = '#F2E5CF'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(112, 288); g.lineTo(400, 288); g.stroke();
  g.fillStyle = '#F2E5CF'; g.font = '600 36px "Hanken Grotesk", Arial, sans-serif';
  if ('letterSpacing' in g) g.letterSpacing = '15px';
  g.textAlign = 'center'; g.fillText('ORLA', 266, 386);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  _capTopTex = canvasTexture(c, { anisotropy: 16 });
  return _capTopTex;
}

export function makeGold(overrides = {}) {
  return new THREE.MeshStandardMaterial({ color: new THREE.Color('#D2A45C'), metalness: 1.0, roughness: 0.24, envMapIntensity: 1.05, ...overrides });
}

function applyFlutes(geo, profileLen, segments, fluteJs, { count = 32, amp = 0.0145, yMin = 1.335, yMax = 1.72 } = {}) {
  const pos = geo.attributes.position; const set = new Set(fluteJs);
  for (let i = 0; i <= segments; i++) {
    for (let j = 0; j < profileLen; j++) {
      if (!set.has(j)) continue;
      const idx = i * profileLen + j;
      const x = pos.getX(idx), y = pos.getY(idx), z = pos.getZ(idx);
      const r = Math.hypot(x, z); if (r < 0.05) continue;
      const theta = Math.atan2(x, z);
      const env = smoothstep(yMin, yMin + 0.07, y) * (1 - smoothstep(yMax - 0.10, yMax, y));
      const wave = Math.pow(0.5 - 0.5 * Math.cos(theta * count), 0.8);
      const k = (r + amp * env * wave) / r;
      pos.setX(idx, x * k); pos.setZ(idx, z * k);
    }
  }
  pos.needsUpdate = true; geo.computeVertexNormals();
}

// ---------------------------------------------------------------------------
// Bottle B — thick glass, refractive liquid, paper-relief label, solid cap top
// with raised inlay, larger condensation beads + run-down trails.
// ---------------------------------------------------------------------------
export function createBottleB(theme, opts = {}) {
  const { fillY = 1.44, label = true, cap = true, droplets = true, segments = 256 } = opts;
  const group = new THREE.Group(); group.name = 'ORLA_BottleB';

  const glassGeo = new THREE.LatheGeometry(PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  applyFlutes(glassGeo, PROFILE.length, segments, FLUTE_JS);
  const glassMat = makeThickGlass({ baseAlpha: 0.04, rimAlpha: 0.30, rimStrength: 0.20, env: 1.1, tint: '#E6FFF3', roughness: 0.085 });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.renderOrder = 6; glass.name = 'glassB';
  group.add(glass);

  // liquid (refractive, opaque pass)
  const liquidPts = [[0.0, 0.085], [0.345, 0.088], [0.378, 0.135]];
  for (const yy of [0.24, 0.4, 0.6, 0.8, 1.0, 1.2, 1.32, 1.39]) if (yy < fillY - 0.03) liquidPts.push([innerRadiusAt(yy) - 0.004, yy]);
  liquidPts.push([innerRadiusAt(fillY) - 0.005, fillY - 0.006]);
  liquidPts.push([innerRadiusAt(fillY) - 0.022, fillY]);
  liquidPts.push([0.0, fillY - 0.002]);
  const liquidGeo = new THREE.LatheGeometry(liquidPts.map(([r, y]) => new THREE.Vector2(r, y)), 96);
  const liquidMat = makeRefractiveLiquid(theme);
  const liquid = new THREE.Mesh(liquidGeo, liquidMat);
  liquid.name = 'liquidB'; liquid.renderOrder = 1;
  group.add(liquid);

  let labelMesh = null;
  if (label) {
    const { map, bump } = getLabelB();
    const thetaLength = BOTTLE_B.labelTheta, thetaStart = -thetaLength / 2;
    const labelGeo = new THREE.CylinderGeometry(BOTTLE_B.labelRadius, BOTTLE_B.labelRadius, BOTTLE_B.labelH, 160, 1, true, thetaStart, thetaLength);
    const labelMat = new THREE.MeshPhysicalMaterial({
      map, bumpMap: bump, bumpScale: 2.2, roughness: 0.92, metalness: 0, clearcoat: 0.02, clearcoatRoughness: 0.6,
      envMapIntensity: 0.35, sheen: 0.4, sheenColor: new THREE.Color('#FFF6E8'), sheenRoughness: 0.7,
      emissive: new THREE.Color('#F2E5CF'), emissiveIntensity: 0.27,
    });
    labelMesh = new THREE.Mesh(labelGeo, labelMat);
    labelMesh.position.y = BOTTLE_B.labelY; labelMesh.name = 'labelB';
    labelMesh.renderOrder = 2;
    group.add(labelMesh);
  }

  // Cap group
  const capGroup = new THREE.Group(); capGroup.name = 'capGroupB';
  capGroup.position.set(0, BOTTLE_B.capOriginY, 0);
  let capMesh = null, capRibs = null, capTop = null;
  if (cap) {
    // solid closed top (no hollow)
    const capProfile = [
      [0.000, -0.025], [0.200, -0.025], [0.213, -0.012], [0.216, 0.010], [0.216, 0.222],
      [0.212, 0.240], [0.196, 0.251], [0.168, 0.253], [0.140, 0.253], [0.000, 0.252],
    ];
    const capGeo = new THREE.LatheGeometry(capProfile.map(([r, y]) => new THREE.Vector2(r, y)), 128);
    const gold = makeGold();
    capMesh = new THREE.Mesh(capGeo, gold); capMesh.name = 'capB';
    capGroup.add(capMesh);
    const ribGeo = new THREE.BoxGeometry(0.018, 0.192, 0.013);
    const ribMat = makeGold({ color: new THREE.Color('#C59650'), roughness: 0.3 });
    const ribCount = 46;
    capRibs = new THREE.InstancedMesh(ribGeo, ribMat, ribCount);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    for (let i = 0; i < ribCount; i++) {
      const th = (i / ribCount) * Math.PI * 2;
      p.set(Math.sin(th) * 0.2165, 0.118, Math.cos(th) * 0.2165);
      q.setFromEuler(new THREE.Euler(0, th, 0)); m4.compose(p, q, s); capRibs.setMatrixAt(i, m4);
    }
    capGroup.add(capRibs);
    const bandMat = makeGold({ color: new THREE.Color('#E2BA75'), roughness: 0.18 });
    for (const yy of [0.014, 0.228]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.2125, 0.0075, 12, 96), bandMat);
      band.rotation.x = Math.PI / 2; band.position.y = yy; capGroup.add(band);
    }
    // raised inlay disc: gold bezel ring + enamel top floating 4.5 mm above the solid cap top
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.0085, 12, 96), makeGold({ color: new THREE.Color('#E8C27E'), roughness: 0.16 }));
    bezel.rotation.x = Math.PI / 2; bezel.position.y = 0.2555; capGroup.add(bezel);
    const inlayMat = new THREE.MeshPhysicalMaterial({
      map: getCapTopTexture(), roughness: 0.16, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.2,
      emissive: new THREE.Color('#13284A'), emissiveIntensity: 0.25,
    });
    capTop = new THREE.Mesh(new THREE.CircleGeometry(0.134, 96), inlayMat);
    capTop.rotation.x = -Math.PI / 2; capTop.position.y = 0.2568; capGroup.add(capTop);
    const inlayBase = new THREE.Mesh(new THREE.CylinderGeometry(0.134, 0.138, 0.006, 96), makeGold({ color: new THREE.Color('#B88A45'), roughness: 0.3 }));
    inlayBase.position.y = 0.2535; capGroup.add(inlayBase);
  }
  group.add(capGroup);

  if (cap) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.173, 0.176, 0.042, 96, 1, false), makeGold({ color: new THREE.Color('#C99B55'), roughness: 0.26 }));
    collar.position.y = 1.894; group.add(collar);
    const collarBevel = new THREE.Mesh(new THREE.TorusGeometry(0.174, 0.006, 10, 96), makeGold({ color: new THREE.Color('#E2BA75'), roughness: 0.18 }));
    collarBevel.rotation.x = Math.PI / 2; collarBevel.position.y = 1.915; group.add(collarBevel);
  }

  // Condensation: fewer, larger beads (46) + 4 run-down trails
  let dropletMesh = null, trailLead = null;
  const trailData = [];
  if (droplets) {
    const rand = mulberry32(20261);
    const count = 46;
    const geo = new THREE.SphereGeometry(1, 14, 10);
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#EAF6FF'), roughness: 0.015, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02,
      envMapIntensity: 0.9, transparent: true, opacity: 0.42, depthWrite: false, emissive: new THREE.Color('#9FC4FF'), emissiveIntensity: 0.04,
    });
    dropletMesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    let placed = 0, guard = 0;
    while (placed < count && guard < 6000) {
      guard++;
      const th = (rand() * 2 - 1) * Math.PI;
      const y = 0.16 + Math.pow(rand(), 0.7) * 1.56;
      if (Math.abs(th) < 1.38 && y > 0.33 && y < 1.25) continue; // keep label dry
      if (y > 1.82) continue;
      const rr = outerRadiusAt(y);
      const size = (0.011 + Math.pow(rand(), 1.9) * 0.017) * (y > 1.3 ? 0.72 : 1);
      dummy.position.set(Math.sin(th) * (rr + size * 0.22), y, Math.cos(th) * (rr + size * 0.22));
      dummy.rotation.set(0, th, 0);
      dummy.scale.set(size * (0.85 + rand() * 0.3), size * (1.15 + rand() * 0.95), size * 0.5);
      dummy.updateMatrix(); dropletMesh.setMatrixAt(placed++, dummy.matrix);
    }
    dropletMesh.count = placed; dropletMesh.renderOrder = 8; dropletMesh.name = 'dropletsB';
    group.add(dropletMesh);

    // 4 run-down trails: chain of beads + a lead bead that can slide in shot 1
    const leadGeo = new THREE.SphereGeometry(1, 14, 10);
    const leadMat = mat.clone(); leadMat.opacity = 0.8;
    trailLead = new THREE.InstancedMesh(leadGeo, leadMat, 4);
    trailLead.renderOrder = 9; trailLead.frustumCulled = false;
    const trailStarts = [
      { th: 1.62, y: 1.72, len: 0.46 }, { th: 1.98, y: 1.54, len: 0.38 }, { th: -1.66, y: 1.70, len: 0.44 }, { th: 1.44, y: 1.36, len: 0.34 },
    ];
    for (let k = 0; k < 4; k++) {
      trailData.push(trailStarts[k]);
    }
    trailLead.userData = { starts: trailStarts };
    group.add(trailLead);
  }

  const mouthMarker = new THREE.Object3D(); mouthMarker.position.set(0, BOTTLE_B.mouthY, 0.02); group.add(mouthMarker);

  function setTrailSlide(t, amount) {
    if (!trailLead) return;
    const dummy = new THREE.Object3D();
    for (let k = 0; k < 4; k++) {
      const s = trailLead.userData.starts[k];
      const prog = clamp(amount * (1.0 + k * 0.06) - k * 0.12, 0, 1);
      const y = s.y - prog * s.len;
      const wob = Math.sin(y * 19.0 + k * 2.1) * 0.09;
      const th = s.th + wob;
      const rr = outerRadiusAt(y);
      const size = 0.022 - prog * 0.006;
      dummy.position.set(Math.sin(th) * (rr + size * 0.25), y, Math.cos(th) * (rr + size * 0.25));
      dummy.rotation.set(0, th, 0);
      dummy.scale.set(size * 0.8, size * (1.25 + prog * 0.9), size * 0.5);
      dummy.updateMatrix(); trailLead.setMatrixAt(k, dummy.matrix);
    }
    trailLead.instanceMatrix.needsUpdate = true;
  }
  setTrailSlide(0, 0);

  group.userData = {
    glass, liquid, labelMesh, capGroup, capMesh, capRibs, capTop, dropletMesh, trailLead, mouthMarker,
    capHomeY: BOTTLE_B.capOriginY, mats: { glass: glassMat, liquid: liquidMat }, setTrailSlide,
  };
  return group;
}

export function setCapPoseB(bottle, { lift = 0, twist = 0, offset = null, tilt = [0, 0] } = {}) {
  const { capGroup, capHomeY } = bottle.userData;
  capGroup.position.set(offset ? offset[0] : 0, capHomeY + lift, offset ? offset[2] : 0);
  capGroup.rotation.set(tilt[0], twist, tilt[1]);
}

// Detached cap prop (clone of the cap group) for packshots
export function createCapPropB(bottle) {
  const cap = bottle.userData.capGroup.clone(true);
  cap.position.set(0, 0.025, 0);
  cap.rotation.set(0, 0, 0);
  return cap;
}

// ---------------------------------------------------------------------------
// Tumbler B — thick-walled glass, refractive liquid, rising bubbles
// ---------------------------------------------------------------------------
const TUMBLER_PROFILE = [
  [0.000, 0.000], [0.240, 0.000], [0.308, 0.012], [0.333, 0.036], [0.344, 0.082],
  [0.366, 0.185], [0.400, 0.340], [0.438, 0.540], [0.462, 0.720], [0.474, 0.840],
  [0.473, 0.888], [0.463, 0.916], [0.449, 0.920],
  [0.442, 0.905], [0.432, 0.790], [0.410, 0.560], [0.376, 0.365],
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
export const TUMBLER_B = { rimY: 0.918, rimR: 0.458, innerBottomY: 0.104, maxFill: 0.80 };

export function createTumblerB(theme, opts = {}) {
  const { segments = 192 } = opts;
  const group = new THREE.Group(); group.name = 'ORLA_TumblerB';
  const glassGeo = new THREE.LatheGeometry(TUMBLER_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  glassGeo.computeVertexNormals();
  const glassMat = makeThickGlass({ baseAlpha: 0.045, rimAlpha: 0.36, rimStrength: 0.26, env: 1.25, tint: '#E4FFF2', roughness: 0.085 });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.renderOrder = 6; group.add(glass);

  const liquidMat = makeRefractiveLiquid(theme, { attenuationDistance: 0.20, thickness: 0.80, transmission: 0.87, color: new THREE.Color('#FFD2B4') });
  let liquidMesh = new THREE.Mesh(new THREE.BufferGeometry(), liquidMat);
  liquidMesh.name = 'tumblerLiquidB'; liquidMesh.renderOrder = 1; liquidMesh.visible = false;
  group.add(liquidMesh);
  let currentLevel = 0;
  function setFill(level) {
    level = clamp(level, 0, 0.86);
    if (Math.abs(level - currentLevel) < 0.0008 && liquidMesh.visible) return;
    currentLevel = level;
    if (level <= 0.112) { liquidMesh.visible = false; return; }
    liquidMesh.visible = true;
    const pts = [[0.0, 0.098], [0.27, 0.098], [0.30, 0.112]];
    for (let y = 0.14; y < level - 0.012; y += 0.04) pts.push([tumblerInnerRadius(y) - 0.006, y]);
    const topR = tumblerInnerRadius(level) - 0.006;
    pts.push([topR, level - 0.006]);
    pts.push([Math.max(0.02, topR - 0.022), level]);
    pts.push([0.0, level - 0.002]);
    const geo = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 80);
    geo.computeVertexNormals();
    liquidMesh.geometry.dispose(); liquidMesh.geometry = geo;
  }
  group.userData = { glass, glassMat, liquidMesh, liquidMat, setFill, getFill: () => currentLevel, innerRadius: tumblerInnerRadius };
  return group;
}

// ---------------------------------------------------------------------------
// Rising bubbles inside the tumbler
// ---------------------------------------------------------------------------
export function createBubblesB({ count = 46, radius = 0.30, seed = 13, minSize = 0.007, maxSize = 0.020 } = {}) {
  const rand = mulberry32(seed * 991 + 3);
  const data = [];
  for (let i = 0; i < count; i++) {
    const ang = rand() * Math.PI * 2, rad = Math.sqrt(rand()) * radius * 0.86;
    data.push({
      x: Math.cos(ang) * rad, z: Math.sin(ang) * rad, phase: rand(), speed: 0.5 + rand() * 0.7,
      wob: 0.6 + rand() * 1.8, wobPhase: rand() * 6.28, size: minSize + Math.pow(rand(), 2.2) * (maxSize - minSize),
    });
  }
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFE2BC'), roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.04,
    emissive: new THREE.Color('#FFB469'), emissiveIntensity: 0.35, envMapIntensity: 0.9,
  });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mat, count);
  mesh.frustumCulled = false; mesh.name = 'bubblesB';
  const dummy = new THREE.Object3D();
  function update(t, fillLevel, { spawn = 1, speed = 1 } = {}) {
    for (let i = 0; i < count; i++) {
      const b = data[i];
      const life = ((b.phase + t * b.speed * speed * 0.24) % 1 + 1) % 1;
      const y = 0.125 + (0.86 * life) * Math.max(0.001, fillLevel - 0.125);
      const vis = spawn > 0.01 && y <= fillLevel - 0.02 && y > 0.118;
      const s = vis ? b.size * spawn : 0; // geometry radius 1 → world radius = b.size
      const ang = t * b.wob * 0.9 + b.wobPhase;
      dummy.position.set(b.x + Math.sin(ang) * 0.016, y, b.z + Math.cos(ang) * 0.016);
      dummy.scale.set(s, s * (1.0 + 0.22 * Math.sin(life * 9.0 + i)), s);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, update };
}

// ---------------------------------------------------------------------------
// Orange slice B — thick cut slice, translucent flesh, pith ring, wet highlight
// Built in the XY plane, thickness along Z, facing +Z.
// ---------------------------------------------------------------------------
export function createSliceB({ radius = 0.37, thickness = 0.075, segments = 10, seed = 5 } = {}) {
  const group = new THREE.Group(); group.name = 'OrangeSliceB';
  const rand = mulberry32(seed * 1337 + 7);
  const rindMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F26A1B'), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.45, envMapIntensity: 1.0,
    emissive: new THREE.Color('#B8320A'), emissiveIntensity: 0.12,
  });
  const pithMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#FFEBD2'), roughness: 0.8, metalness: 0, emissive: new THREE.Color('#FFD9A8'), emissiveIntensity: 0.12 });
  // translucent flesh: refractive/transmissive physical material so the sun behind glows through it
  const fleshMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFB066'), roughness: 0.24, metalness: 0,
    transmission: 0.62, thickness: 0.16, ior: 1.36,
    attenuationColor: new THREE.Color('#F4501A'), attenuationDistance: 0.085,
    clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1.4,
    emissive: new THREE.Color('#FF5A1F'), emissiveIntensity: 0.22, specularIntensity: 1.0,
  });
  const juiceMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FF9A3D'), roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.05,
    emissive: new THREE.Color('#FF7A2A'), emissiveIntensity: 0.65, envMapIntensity: 1.6,
  });

  const rind = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness, 112, 1, true), rindMat);
  rind.rotation.x = Math.PI / 2; group.add(rind);
  for (const sgn of [1, -1]) {
    const rim = new THREE.Mesh(new THREE.RingGeometry(radius * 0.855, radius * 1.001, 112), rindMat);
    rim.position.z = sgn * thickness * 0.499; if (sgn < 0) rim.rotation.y = Math.PI; group.add(rim);
    const pithRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.795, radius * 0.862, 112), pithMat);
    pithRing.position.z = sgn * thickness * 0.503; if (sgn < 0) pithRing.rotation.y = Math.PI; group.add(pithRing);
  }
  // pith backing discs
  const memGeo = new THREE.CircleGeometry(radius * 0.80, 96);
  for (const sgn of [1, -1]) {
    const mem = new THREE.Mesh(memGeo, pithMat);
    mem.position.z = sgn * thickness * 0.36; if (sgn < 0) mem.rotation.y = Math.PI; group.add(mem);
  }
  // translucent flesh wedges
  const step = (Math.PI * 2) / segments, gap = 0.075;
  const rOuter = radius * 0.785, rInner = radius * 0.05;
  const depthSeg = thickness * 0.62, bevelT = thickness * 0.06;
  for (let i = 0; i < segments; i++) {
    const a0 = i * step + gap / 2, a1 = (i + 1) * step - gap / 2;
    const shape = new THREE.Shape();
    shape.moveTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
    shape.lineTo(Math.cos(a0) * rOuter, Math.sin(a0) * rOuter);
    shape.absarc(0, 0, rOuter, a0, a1, false);
    shape.lineTo(Math.cos(a1) * rInner, Math.sin(a1) * rInner);
    shape.absarc(0, 0, rInner, a1, a0, true);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: depthSeg, bevelEnabled: true, bevelThickness: bevelT, bevelSize: 0.004, bevelSegments: 2, curveSegments: 10, steps: 1 });
    geo.translate(0, 0, -depthSeg / 2);
    const wedge = new THREE.Mesh(geo, fleshMat);
    group.add(wedge);
  }
  for (const sgn of [1, -1]) {
    const dot = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.075, 24), pithMat);
    dot.position.z = sgn * (depthSeg * 0.5 + bevelT + 0.001); if (sgn < 0) dot.rotation.y = Math.PI; group.add(dot);
  }
  // glistening pulp vesicles (both faces)
  const vesGeo = new THREE.SphereGeometry(1, 10, 8);
  const perSide = segments * 3;
  const vesicles = new THREE.InstancedMesh(vesGeo, juiceMat, perSide * 2);
  const dummy = new THREE.Object3D(); let vi = 0;
  for (const sgn of [1, -1]) {
    for (let i = 0; i < segments; i++) {
      const mid = (i + 0.5) * step;
      for (let k = 0; k < 3; k++) {
        const rr = radius * (0.28 + k * 0.17 + (rand() - 0.5) * 0.045), aa = mid + (rand() - 0.5) * step * 0.4;
        dummy.position.set(Math.cos(aa) * rr, Math.sin(aa) * rr, sgn * (depthSeg * 0.5 + bevelT + 0.004));
        dummy.rotation.set(0, 0, aa);
        dummy.scale.set(radius * (0.10 + rand() * 0.05), radius * (0.022 + rand() * 0.012), 0.006);
        dummy.updateMatrix(); vesicles.setMatrixAt(vi++, dummy.matrix);
      }
    }
  }
  vesicles.count = vi; group.add(vesicles);
  // wet highlight: thin glossy crescent on the upper-left face (clearcoat catch)
  const hlMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFF4E2').multiplyScalar(1.6), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const hl = new THREE.Mesh(new THREE.RingGeometry(radius * 0.55, radius * 0.585, 48, 1, Math.PI * 0.72, Math.PI * 0.42), hlMat);
  hl.position.z = radius * 0.055 + 0.006; hl.renderOrder = 4; group.add(hl);

  group.userData = { radius, thickness, mats: { rindMat, pithMat, fleshMat, juiceMat } };
  return group;
}

// ---------------------------------------------------------------------------
// Pour stream B — slightly translucent, wobbling, tapered rope with exposing
// head / collapsing tail. Material is refractive/transmissive (sun glows through).
// ---------------------------------------------------------------------------
function cubicBezier(p0, p1, p2, p3, s) {
  const u = 1 - s, a = u * u * u, b = 3 * u * u * s, c = 3 * u * s * s, d = s * s * s;
  return new THREE.Vector3(
    a * p0.x + b * p1.x + c * p2.x + d * p3.x, a * p0.y + b * p1.y + c * p2.y + d * p3.y, a * p0.z + b * p1.z + c * p2.z + d * p3.z);
}
function cubicTangent(p0, p1, p2, p3, s) {
  const u = 1 - s;
  return new THREE.Vector3(
    3 * u * u * (p1.x - p0.x) + 6 * u * s * (p2.x - p1.x) + 3 * s * s * (p3.x - p2.x),
    3 * u * u * (p1.y - p0.y) + 6 * u * s * (p2.y - p1.y) + 3 * s * s * (p3.y - p2.y),
    3 * u * u * (p1.z - p0.z) + 6 * u * s * (p2.z - p1.z) + 3 * s * s * (p3.z - p2.z)).normalize();
}
export class PourStreamB {
  constructor(theme, { tubular = 48, radial = 12 } = {}) {
    this.tubular = tubular; this.radial = radial;
    const L = theme.liquid;
    this.material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFC9A8'), roughness: 0.06, metalness: 0,
      transmission: 0.72, thickness: 0.16, ior: 1.33,
      attenuationColor: new THREE.Color('#E8431A'), attenuationDistance: 0.085,
      clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.5,
      emissive: new THREE.Color(L.rim), emissiveIntensity: 0.22,
    });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.material);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.name = 'pourStreamB';
    this._geo = this.mesh.geometry; this._visible = false;
    this.splashMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#F2501C'), roughness: 0.08, clearcoat: 1, emissive: new THREE.Color('#FF7A3D'), emissiveIntensity: 0.6, envMapIntensity: 1.6 });
  }
  hide() { this.mesh.visible = false; }
  update(p0, dir, arcLen, p3, { head = 1, radius = 0.040, wobble = 1, time = 0, tail = 1 } = {}) {
    this.mesh.visible = true;
    head = clamp(head, 0.001, 1);
    const p1 = p0.clone().addScaledVector(dir, arcLen);
    const p2 = p3.clone().add(new THREE.Vector3(0, 0.40, 0));
    const N = this.tubular, R = this.radial;
    const positions = new Float32Array((N + 1) * (R + 1) * 3);
    const uvs = new Float32Array((N + 1) * (R + 1) * 2);
    const indices = [];
    const ref = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i <= N; i++) {
      const u = i / N, s = u * head;
      const c = cubicBezier(p0, p1, p2, p3, s);
      const tan = cubicTangent(p0, p1, p2, p3, s);
      const wobEnv = Math.sin(Math.PI * u);
      const wob = wobble * 0.012 * wobEnv;
      c.x += Math.sin(s * 21.0 + time * 9.0) * wob;
      c.z += Math.cos(s * 15.0 - time * 7.0) * wob;
      const n = new THREE.Vector3().crossVectors(tan, ref).normalize();
      const b = new THREE.Vector3().crossVectors(tan, n).normalize();
      // rope wobble: radius breathes along the stream
      let rad = radius * (0.84 + 0.16 * Math.sin(Math.PI * Math.min(1, u * 1.05)) + 0.07 * Math.sin(s * 38.0 - time * 17.0));
      if (head < 0.999) {
        rad *= 0.5 + 0.5 * Math.sin(Math.PI * 0.5 * Math.min(1, u * 1.7));
        if (u > 0.86) rad *= Math.sqrt(Math.max(0.0, 1 - Math.pow((u - 0.86) / 0.14, 2)));
      } else {
        if (u < 0.07) rad *= 0.72 + 0.28 * (u / 0.07);
        rad *= tail;
        if (u > 0.9) rad *= 0.86 + 0.14 * Math.cos(((u - 0.9) / 0.1) * Math.PI * 0.5);
      }
      for (let j = 0; j <= R; j++) {
        const a = (j / R) * Math.PI * 2;
        const nx = Math.cos(a) * n.x + Math.sin(a) * b.x, ny = Math.cos(a) * n.y + Math.sin(a) * b.y, nz = Math.cos(a) * n.z + Math.sin(a) * b.z;
        const k = (i * (R + 1) + j) * 3;
        positions[k] = c.x + nx * rad; positions[k + 1] = c.y + ny * rad; positions[k + 2] = c.z + nz * rad;
        const ku = (i * (R + 1) + j) * 2; uvs[ku] = u; uvs[ku + 1] = j / R;
      }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) {
      const a = i * (R + 1) + j, b2 = a + 1, c2 = a + (R + 1), d2 = c2 + 1;
      indices.push(a, c2, b2, b2, c2, d2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices); geo.computeVertexNormals();
    this.mesh.geometry = geo;
    if (this._geo && this._geo !== geo) this._geo.dispose();
    this._geo = geo;
  }
  // splash droplets: 8 ballistic beads cycling from the impact point
  updateSplash(origin, active, time, level = 0.7, count = 8) {
    if (!this._splash) {
      this._splash = [];
      const parent = this.splashGroup || new THREE.Group();
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), this.splashMat);
        m.visible = false; m.renderOrder = 5;
        parent.add(m); this._splash.push(m);
      }
    }
    if (!active || !origin) { for (const m of this._splash) m.visible = false; return; }
    for (let i = 0; i < count; i++) {
      const m = this._splash[i];
      const period = 0.34, ph = ((time / period + i / count) % 1 + 1) % 1;
      const ang = (i / count) * Math.PI * 2 + 0.7, up = 0.55 + 0.35 * ((i * 37) % 7) / 7;
      const vh = 0.16 + 0.10 * (((i * 53) % 5) / 5);
      const life = 0.30, tt = ph * period;
      if (tt > life) { m.visible = false; continue; }
      const x = origin.x + Math.cos(ang) * vh * tt * 2.2;
      const z = origin.z + Math.sin(ang) * vh * tt * 2.2;
      const y = origin.y + up * tt - 4.2 * tt * tt;
      const below = y < level - 0.02;
      m.visible = !below;
      m.position.set(x, y, z);
      const size = 0.012 + 0.008 * ((i * 29) % 5) / 5;
      m.scale.setScalar(size * (1 - 0.5 * tt / life));
    }
  }
}

// ---------------------------------------------------------------------------
// Vapour wisp — soft additive ribbons rising from the open neck
// ---------------------------------------------------------------------------
export function createWisp() {
  const group = new THREE.Group(); group.name = 'wisp';
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uProgress: { value: 0 }, uOpacity: { value: 0 }, uColor: { value: new THREE.Color('#DCE9FF') } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv; uniform float uProgress, uOpacity; uniform vec3 uColor;
      void main(){
        float x = (vUv.x - 0.5) * 2.0;
        float sway = sin(vUv.y * 7.0 + uProgress * 6.0) * 0.28 * vUv.y;
        float dx = x + sway;
        float width = mix(0.16, 0.62, vUv.y) * (0.55 + 0.45 * sin(vUv.y * 11.0 + 1.7 + uProgress * 4.0));
        float a = smoothstep(width, 0.0, abs(dx));
        a *= smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.45, vUv.y);
        a *= 0.55 + 0.45 * sin(vUv.y * 23.0 - uProgress * 12.0 + uPhaseSeed);
        gl_FragColor = vec4(uColor * a * uOpacity, a * uOpacity * 0.6);
      }`.replace('uPhaseSeed', '0.0'),
  });
  for (let k = 0; k < 3; k++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42 + k * 0.1, 0.55 + k * 0.12), mat);
    m.position.set((k - 1) * 0.05, 0.30 + k * 0.08, (k - 1) * 0.03);
    m.rotation.y = (k - 1) * 0.5; m.renderOrder = 5;
    group.add(m);
  }
  return { group, mat };
}
