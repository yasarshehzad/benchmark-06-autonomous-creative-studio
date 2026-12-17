import * as THREE from 'three';
import { PALETTE, makeCanvas, canvasTexture, mulberry32, clamp, smoothstep, lerp } from './core.js';

// ===========================================================================
// ORLA — canonical product: 500 ml custom-moulded glass aperitivo bottle
// Signature design details:
//   • heavy flint-glass base and tall cylindrical body
//   • 32 soft "sunray" flutes pressed into the outer shoulder
//   • cream uncoated-paper wrap label (ink blue wordmark + tangerine sun)
//   • brushed-gold fluted screw cap with deep-ink enamel top and half-sun inlay
// Units: 1 unit ≈ 100 mm. Bottle base at y = 0; total height ≈ 2.19.
// ===========================================================================

export const BOTTLE = {
  bodyRadius: 0.432,
  height: 2.19,
  shoulderY0: 1.355,
  shoulderY1: 1.665,
  labelY: 0.78,
  labelH: 0.84,
  labelRadius: 0.4345,
  labelTheta: 2.62,
  capOriginY: 1.94,
  mouthY: 1.955,
};

const PROFILE = [
  [0.000, 0.000], // 0  base centre
  [0.300, 0.000], // 1
  [0.390, 0.012], // 2
  [0.425, 0.045], // 3
  [0.432, 0.120], // 4  body base
  [0.432, 1.300], // 5  body top
  [0.428, 1.350], // 6  shoulder start (fluted)
  [0.410, 1.420], // 7  (fluted)
  [0.381, 1.492], // 8  (fluted)
  [0.342, 1.566], // 9  (fluted)
  [0.296, 1.640], // 10 (fluted)
  [0.246, 1.706], // 11 (fluted)
  [0.196, 1.760], // 12
  [0.160, 1.810], // 13
  [0.142, 1.860], // 14 neck
  [0.142, 1.896], // 15
  [0.160, 1.910], // 16 neck bead
  [0.160, 1.934], // 17
  [0.146, 1.948], // 18
  [0.146, 1.968], // 19 lip
  [0.118, 1.972], // 20 lip crown
  [0.096, 1.962], // 21 inner lip
  [0.092, 1.935], // 22 inner neck
  [0.100, 1.860], // 23
  [0.130, 1.790], // 24 inner shoulder
  [0.180, 1.720], // 25
  [0.235, 1.650], // 26
  [0.295, 1.570], // 27
  [0.345, 1.490], // 28
  [0.375, 1.410], // 29
  [0.392, 1.340], // 30
  [0.397, 1.270], // 31 inner wall top
  [0.397, 0.160], // 32 inner wall base
  [0.360, 0.095], // 33
  [0.250, 0.078], // 34
  [0.000, 0.072], // 35 inner bottom centre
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
export function bottleInnerRadius(y) { return innerRadiusAt(y); }

// ---------------------------------------------------------------------------
// Paper label artwork — authored in a 2048×1458 canvas (aspect matches wrap arc)
// Text inventory on label: ORLA / APERITIVO / BITTER ORANGE · RHUBARB · SEA SALT
// ---------------------------------------------------------------------------
let _labelTex = null;
export function getLabelTexture() {
  if (_labelTex) return _labelTex;
  const W = 2048, H = 1458;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  // Cream paper ground with a soft warm edge vignette
  g.fillStyle = PALETTE.paper; g.fillRect(0, 0, W, H);
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, 'rgba(255,247,230,0.55)');
  bg.addColorStop(0.55, 'rgba(255,247,230,0.0)');
  bg.addColorStop(1, 'rgba(120,70,30,0.12)');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);

  // Fibre texture / speckles (uncoated stock)
  const rand = mulberry32(4917);
  for (let i = 0; i < 14000; i++) {
    const x = rand() * W, y = rand() * H;
    const a = 0.02 + rand() * 0.05;
    const light = rand() > 0.45;
    g.fillStyle = light ? `rgba(255,250,238,${a})` : `rgba(86,54,28,${a})`;
    g.fillRect(x, y, 1 + rand() * 5, 1);
  }
  for (let i = 8; i > 0; i--) {
    const rg = g.createRadialGradient(rand() * W, rand() * H, 0, 0, 10, 200 + rand() * 380);
    rg.addColorStop(0, 'rgba(150,100,50,0.035)'); rg.addColorStop(1, 'rgba(150,100,50,0)');
    g.save(); g.translate(rand() * W, rand() * H); g.fillStyle = rg; g.fillRect(-700, -700, 1400, 1400); g.restore();
  }
  // Fine horizontal paper laid lines (letterpress tooth)
  g.globalAlpha = 0.035; g.fillStyle = '#6a4a2a';
  for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 1);
  g.globalAlpha = 1;

  // ---- The sun disc (rising from the bottom rim of the label)
  const sx = 1565, sy = 1270, sr = 380;
  // Outer ripple rings
  g.lineWidth = 7; g.strokeStyle = PALETTE.ink;
  for (const rr of [sr + 50, sr + 94]) {
    g.globalAlpha = rr === sr + 50 ? 0.9 : 0.35;
    g.beginPath(); g.arc(sx, sy, rr, Math.PI, Math.PI * 2, false); g.stroke();
  }
  g.globalAlpha = 1;
  const sunGrad = g.createLinearGradient(sx, sy - sr, sx, sy + 50);
  sunGrad.addColorStop(0, '#FFB347'); sunGrad.addColorStop(0.38, '#FF7A29'); sunGrad.addColorStop(0.8, '#F04E1B'); sunGrad.addColorStop(1, '#D93A14');
  g.fillStyle = sunGrad;
  g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
  // light horizontal cut lines through the sun (screenprint banding)
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 24; i++) {
    const yy = sy - sr + i * 26 + 8;
    g.fillStyle = `rgba(255,225,170,${i % 3 === 0 ? 0.055 : 0.018})`;
    g.fillRect(sx - sr, yy, sr * 2, 2 + (i % 2));
  }
  g.globalCompositeOperation = 'source-over';
  // Horizon hairline + tiny sun glint dots
  g.strokeStyle = PALETTE.ink; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(1030, sy); g.lineTo(2048 - 12, sy); g.stroke();

  // ---- Wordmark ORLA
  g.fillStyle = PALETTE.ink;
  g.textBaseline = 'alphabetic';
  g.font = '600 350px "Fraunces Variable", "Fraunces", Georgia, serif';
  if ('letterSpacing' in g) g.letterSpacing = '8px';
  g.fillText('ORLA', 520, 618);
  if ('letterSpacing' in g) g.letterSpacing = '0px';

  // Rule + APERITIVO
  g.fillRect(532, 686, 470, 5);
  g.font = '650 42px "Hanken Grotesk", "Helvetica Neue", Arial, sans-serif';
  if ('letterSpacing' in g) g.letterSpacing = '25px';
  g.fillText('APERITIVO', 534, 768);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  // Small hero flavor line
  g.font = '600 27px "Hanken Grotesk", "Helvetica Neue", Arial, sans-serif';
  g.fillStyle = PALETTE.ink;
  if ('letterSpacing' in g) g.letterSpacing = '5px';
  g.fillText('BITTER ORANGE  ·  RHUBARB  ·  SEA SALT', 534, 838);
  if ('letterSpacing' in g) g.letterSpacing = '0px';

  // Subtle ink print mottling so large type is not flat digital black
  const mott = mulberry32(99);
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 1700; i++) {
    const x = mott() * W, y = mott() * H;
    g.fillStyle = `rgba(242,229,207,${0.05 + mott() * 0.15})`;
    g.fillRect(x, y, 1 + mott() * 3, 1 + mott() * 2);
  }
  g.globalCompositeOperation = 'source-over';

  _labelTex = canvasTexture(c, { anisotropy: 16 });
  _labelTex.wrapS = _labelTex.wrapT = THREE.ClampToEdgeWrapping;
  return _labelTex;
}

function makePaperBump() {
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  const rand = mulberry32(888);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const v = 100 + Math.floor(rand() * 56);
    g.fillStyle = `rgba(${v},${v},${v},0.35)`;
    g.fillRect(rand() * 256, rand() * 256, 1 + rand() * 2, 1);
  }
  return canvasTexture(c, { srgb: false, wrap: THREE.RepeatWrapping });
}

let _capTopTex = null;
function getCapTopTexture() {
  if (_capTopTex) return _capTopTex;
  const S = 512;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(220, 190, 20, 256, 256, 270);
  rg.addColorStop(0, '#23467D'); rg.addColorStop(0.55, '#13284A'); rg.addColorStop(1, '#0A1830');
  g.fillStyle = rg; g.fillRect(0, 0, S, S);
  // gold rings
  g.strokeStyle = '#D8AE68'; g.lineWidth = 10; g.beginPath(); g.arc(256, 256, 228, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(216,174,104,0.55)'; g.lineWidth = 3; g.beginPath(); g.arc(256, 256, 206, 0, Math.PI * 2); g.stroke();
  // orange half-sun in the centre, resting on a fine cream horizon
  g.fillStyle = '#FF6A25';
  g.beginPath(); g.arc(256, 282, 86, Math.PI, Math.PI * 2, false); g.lineTo(342, 282); g.closePath(); g.fill();
  // concentric sun arcs
  g.strokeStyle = 'rgba(255,160,90,0.85)'; g.lineWidth = 5;
  for (const rr of [112, 140]) { g.beginPath(); g.arc(256, 282, rr, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
  g.strokeStyle = '#F2E5CF'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(118, 284); g.lineTo(394, 284); g.stroke();
  g.fillStyle = '#F2E5CF'; g.font = '600 34px "Hanken Grotesk", Arial, sans-serif';
  if ('letterSpacing' in g) g.letterSpacing = '15px';
  g.textAlign = 'center'; g.fillText('ORLA', 264, 372);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  _capTopTex = canvasTexture(c, { anisotropy: 16 });
  return _capTopTex;
}

// Material factories ---------------------------------------------------------
export function makeGlassMaterial(overrides = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.028,
    transmission: 1.0,
    thickness: 0.28,
    ior: 1.5,
    attenuationColor: new THREE.Color('#ffe6cc'),
    attenuationDistance: 2.6,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    envMapIntensity: 1.35,
    specularIntensity: 1.0,
    ...overrides,
  });
}

export function makeLiquidMaterial(overrides = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#C7250B'),
    metalness: 0,
    roughness: 0.16,
    clearcoat: 0.75,
    clearcoatRoughness: 0.09,
    emissive: new THREE.Color('#B31C05'),
    emissiveIntensity: 0.42,
    envMapIntensity: 1.3,
    sheen: 0.6,
    sheenColor: new THREE.Color('#FF8B3A'),
    sheenRoughness: 0.4,
    ...overrides,
  });
}

export function makeGoldMaterial(overrides = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D2A45C'),
    metalness: 1.0,
    roughness: 0.24,
    envMapIntensity: 1.55,
    ...overrides,
  });
}

export function makeInkEnamelMaterial(overrides = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#10264A'),
    metalness: 0.25,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.2,
    ...overrides,
  });
}

function latheFromProfile(profile, segments, { phiStart = 0, phiLength = Math.PI * 2 } = {}) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, segments, phiStart, phiLength);
}

function applyRadialFlutes(geo, profileLen, segments, fluteJs, { count = 32, amp = 0.011, yMin = 1.33, yMax = 1.75 } = {}) {
  const pos = geo.attributes.position;
  const fluteSet = new Set(fluteJs);
  for (let i = 0; i <= segments; i++) {
    for (let j = 0; j < profileLen; j++) {
      if (!fluteSet.has(j)) continue;
      const idx = i * profileLen + j;
      const x = pos.getX(idx), y = pos.getY(idx), z = pos.getZ(idx);
      const r = Math.hypot(x, z);
      if (r < 0.05) continue;
      const theta = Math.atan2(x, z);
      const env = smoothstep(yMin, yMin + 0.08, y) * (1 - smoothstep(yMax - 0.10, yMax, y));
      const wave = 0.5 - 0.5 * Math.cos(theta * count);
      const nr = r + amp * env * wave;
      const k = nr / r;
      pos.setX(idx, x * k); pos.setZ(idx, z * k);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

// ---------------------------------------------------------------------------
// Bottle
// ---------------------------------------------------------------------------
export function createBottle(opts = {}) {
  const {
    glass: glassOverride = {},
    liquid: liquidOverride = {},
    capOpen = 0, // 0 = closed, 1 = removed (scene animates capGroup itself)
    fillY = 1.435,
    droplets = true,
    segments = 256,
    label = true,
    cap = true,
  } = opts;

  const group = new THREE.Group();
  group.name = 'ORLA_Bottle';

  // --- Glass shell
  const glassGeo = latheFromProfile(PROFILE, segments);
  applyRadialFlutes(glassGeo, PROFILE.length, segments, FLUTE_JS, { count: 32, amp: 0.0125, yMin: 1.335, yMax: 1.72 });
  const glassMat = makeGlassMaterial(glassOverride);
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.name = 'glass';
  glass.renderOrder = 2;
  glass.castShadow = false; glass.receiveShadow = false;
  group.add(glass);

  // --- Liquid (opaque-ish ruby-orange body read through the transmissive glass)
  const liquidPts = [[0.0, 0.085], [0.345, 0.088], [0.378, 0.135]];
  for (const yy of [0.24, 0.4, 0.6, 0.8, 1.0, 1.2, 1.32, 1.39]) {
    if (yy < fillY - 0.03) liquidPts.push([innerRadiusAt(yy) - 0.004, yy]);
  }
  liquidPts.push([innerRadiusAt(fillY) - 0.005, fillY - 0.006]);
  liquidPts.push([innerRadiusAt(fillY) - 0.022, fillY]); // tiny meniscus round
  liquidPts.push([0.0, fillY - 0.002]);
  const liquidGeo = latheFromProfile(liquidPts, 96);
  const liquidMat = makeLiquidMaterial(liquidOverride);
  const liquid = new THREE.Mesh(liquidGeo, liquidMat);
  liquid.name = 'liquid';
  liquid.renderOrder = 1;
  group.add(liquid);

  // --- Paper label (open cylinder segment around front +Z)
  let labelMesh = null;
  if (label) {
    const thetaLength = BOTTLE.labelTheta;
    const thetaStart = -thetaLength / 2;
    const labelGeo = new THREE.CylinderGeometry(BOTTLE.labelRadius, BOTTLE.labelRadius, BOTTLE.labelH, 160, 1, true, thetaStart, thetaLength);
    const labelMat = new THREE.MeshPhysicalMaterial({
      map: getLabelTexture(),
      bumpMap: makePaperBump(),
      bumpScale: 0.6,
      roughness: 0.86,
      metalness: 0,
      clearcoat: 0.04,
      clearcoatRoughness: 0.6,
      envMapIntensity: 0.55,
      side: THREE.FrontSide,
    });
    labelMesh = new THREE.Mesh(labelGeo, labelMat);
    labelMesh.position.y = BOTTLE.labelY;
    labelMesh.name = 'label';
    labelMesh.castShadow = false; labelMesh.receiveShadow = true;
    group.add(labelMesh);
  }

  // --- Cap group (origin at BOTTLE.capOriginY; cap mesh local y offsets are relative)
  const capGroup = new THREE.Group();
  capGroup.name = 'capGroup';
  capGroup.position.set(0, BOTTLE.capOriginY, 0);
  let capMesh = null, capRibs = null, capTop = null;
  if (cap) {
    const capProfile = [
      [0.000, -0.025], [0.200, -0.025], [0.213, -0.012], [0.216, 0.010], [0.216, 0.222],
      [0.210, 0.242], [0.185, 0.253], [0.155, 0.253], [0.146, 0.240], [0.000, 0.238],
    ];
    const capGeo = latheFromProfile(capProfile, 128);
    const gold = makeGoldMaterial();
    capMesh = new THREE.Mesh(capGeo, gold);
    capMesh.name = 'cap';
    capMesh.castShadow = true;
    capGroup.add(capMesh);

    // Knurled / fluted side ribs
    const ribGeo = new THREE.BoxGeometry(0.018, 0.192, 0.013);
    const ribMat = makeGoldMaterial({ color: new THREE.Color('#C59650'), roughness: 0.3 });
    const ribCount = 46;
    capRibs = new THREE.InstancedMesh(ribGeo, ribMat, ribCount);
    const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const s = new THREE.Vector3(1, 1, 1); const p = new THREE.Vector3();
    for (let i = 0; i < ribCount; i++) {
      const th = (i / ribCount) * Math.PI * 2;
      p.set(Math.sin(th) * 0.2165, 0.118, Math.cos(th) * 0.2165);
      q.setFromEuler(new THREE.Euler(0, th, 0));
      m4.compose(p, q, s);
      capRibs.setMatrixAt(i, m4);
    }
    capRibs.castShadow = true;
    capGroup.add(capRibs);

    // Gold bands at cap base & top shoulder
    const bandMat = makeGoldMaterial({ color: new THREE.Color('#DDB46C'), roughness: 0.18 });
    for (const yy of [0.014, 0.226]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.2125, 0.008, 12, 96), bandMat);
      band.rotation.x = Math.PI / 2; band.position.y = yy;
      capGroup.add(band);
    }
    // Deep-ink enamel top disc with half-sun inlay
    capTop = new THREE.Mesh(new THREE.CircleGeometry(0.1455, 96), new THREE.MeshPhysicalMaterial({
      map: getCapTopTexture(), roughness: 0.16, metalness: 0.02, clearcoat: 1, clearcoatRoughness: 0.15, envMapIntensity: 1.1, side: THREE.DoubleSide,
    }));
    capTop.rotation.x = -Math.PI / 2;
    capTop.position.y = 0.2565;
    capGroup.add(capTop);
  }
  group.add(capGroup);

  // --- Gold tamper collar at neck (stays with bottle)
  if (cap) {
    const collarMat = makeGoldMaterial({ color: new THREE.Color('#C99B55'), roughness: 0.26 });
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.173, 0.176, 0.042, 96, 1, false), collarMat);
    collar.position.y = 1.894;
    group.add(collar);
    const collarBevel = new THREE.Mesh(new THREE.TorusGeometry(0.174, 0.006, 10, 96), makeGoldMaterial({ color: new THREE.Color('#E2BA75'), roughness: 0.18 }));
    collarBevel.rotation.x = Math.PI / 2; collarBevel.position.y = 1.915;
    group.add(collarBevel);
  }

  // --- Condensation droplets on the glass (instanced, outside the label zone)
  let dropletMesh = null;
  if (droplets) {
    const rand = mulberry32(20261);
    const count = 96;
    const geo = new THREE.SphereGeometry(1, 10, 8);
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.015, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.9, transparent: true, opacity: 0.36, depthWrite: false });
    dropletMesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    let placed = 0, guard = 0;
    while (placed < count && guard < 5000) {
      guard++;
      const th = (rand() * 2 - 1) * Math.PI;
      const y = 0.18 + Math.pow(rand(), 0.72) * 1.52;
      // keep paper label dry
      if (Math.abs(th) < 1.36 && y > 0.33 && y < 1.23) continue;
      // outer shell radius profile
      let rr;
      if (y < 1.3) rr = 0.432;
      else if (y < 1.355) rr = lerp(0.432, 0.428, (y - 1.3) / 0.055);
      else {
        // outer shoulder approx from PROFILE 6..13
        const pts = [[1.35, 0.428], [1.42, 0.410], [1.492, 0.381], [1.566, 0.342], [1.64, 0.296], [1.706, 0.246], [1.76, 0.196], [1.81, 0.160], [1.86, 0.142]];
        rr = 0.142;
        for (let k = 0; k < pts.length - 1; k++) {
          if (y <= pts[k + 1][0]) { rr = lerp(pts[k][1], pts[k + 1][1], (y - pts[k][0]) / (pts[k + 1][0] - pts[k][0])); break; }
        }
      }
      if (y > 1.80) continue; // top neck clean
      const size = (0.005 + Math.pow(rand(), 2.4) * 0.011) * (y > 1.3 ? 0.7 : 1);
      dummy.position.set(Math.sin(th) * (rr + size * 0.28), y, Math.cos(th) * (rr + size * 0.28));
      dummy.rotation.set(0, th, 0);
      dummy.scale.set(size * (0.8 + rand() * 0.4), size * (1.0 + rand() * 0.85), size * 0.55);
      dummy.updateMatrix();
      dropletMesh.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    dropletMesh.count = placed;
    dropletMesh.renderOrder = 3;
    dropletMesh.name = 'droplets';
    group.add(dropletMesh);
  }

  // Marker points for animation
  const mouthMarker = new THREE.Object3D(); mouthMarker.position.set(0, BOTTLE.mouthY, 0.02); group.add(mouthMarker);
  const bodyCenter = new THREE.Object3D(); bodyCenter.position.set(0, 1.15, 0); group.add(bodyCenter);
  const capMarker = new THREE.Object3D(); capGroup.add(capMarker);

  group.userData = {
    glass, liquid, labelMesh, capGroup, capMesh, capRibs, capTop, dropletMesh,
    mouthMarker, bodyCenter, capHomeY: BOTTLE.capOriginY,
    mats: { glass: glassMat, liquid: liquidMat },
  };
  return group;
}

// Helper to animate the cap: lift in bottle-local units, twist (radians), tilt optional
export function setCapPose(bottle, { lift = 0, twist = 0, offset = null, tilt = [0, 0] } = {}) {
  const { capGroup, capHomeY } = bottle.userData;
  capGroup.position.set(offset ? offset[0] : 0, capHomeY + lift, offset ? offset[2] : 0);
  capGroup.rotation.set(tilt[0], twist, tilt[1]);
}
