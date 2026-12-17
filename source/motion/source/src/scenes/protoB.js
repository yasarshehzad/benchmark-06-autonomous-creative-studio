import * as THREE from 'three';
import {
  PALETTE, clamp, lerp, seg, ease, smoothstep, windowE, makeCanvas, canvasTexture, makeEnvironment,
  cameraTrack, setCamera, mulberry32, makeGradientCanvas,
} from '../core.js';
import { createBottle, BOTTLE, setCapPose } from '../product.js';
import {
  createContactShadow, createPlinth, createTumbler, TUMBLER, createOrangeSlice, createBubbleColumn, createGlowSprite,
} from '../props.js';
import { drawTracked, drawFlatDisc, apply2DGrade, drawLockup, FONT_SERIF, FONT_SANS, hexA } from '../overlay.js';

export const PROTO_B_META = { id: 'proto-b', title: 'Bitter Blue', duration: 6.5, fps: 24 };

const CUT_INTRO = 1.55, CUT_GLASS = 3.80, CUT_CARD = 5.15;

function makeBlueBackdrop(W, H, variant = 0) {
  const c = makeCanvas(W, H); const g = c.getContext('2d');
  // ultramarine field with a soft central lift, kept flat & saturated
  const bg = g.createLinearGradient(0, 0, 0, H);
  if (variant === 2) { bg.addColorStop(0, '#2246C4'); bg.addColorStop(0.58, '#1733A6'); bg.addColorStop(1, '#0B1A66'); }
  else { bg.addColorStop(0, '#1D3EBB'); bg.addColorStop(0.55, '#1733A6'); bg.addColorStop(1, '#0C1D6E'); }
  g.fillStyle = bg; g.fillRect(0, 0, W, H);

  if (variant === 0 || variant === 1) {
    // giant tangerine sun, right of frame, with a fine cream orbit ring
    const cx = (variant === 0 ? 0.705 : 0.735) * W, cy = 0.455 * H, r = 0.365 * H;
    g.strokeStyle = 'rgba(242,229,207,0.85)'; g.lineWidth = 4;
    g.beginPath(); g.arc(cx, cy, r + 34, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(242,229,207,0.35)'; g.lineWidth = 2;
    g.beginPath(); g.arc(cx, cy, r + 58, 0, Math.PI * 2); g.stroke();
    const sun = g.createLinearGradient(cx, cy - r, cx, cy + r);
    sun.addColorStop(0, '#FF7A2E'); sun.addColorStop(1, '#FF521A');
    g.fillStyle = sun; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    // little ink-blue eclipse dot on the sun
    g.fillStyle = '#13284A'; g.beginPath(); g.arc(cx + r * 0.32, cy - r * 0.30, r * 0.085, 0, Math.PI * 2); g.fill();
    // floor band / horizon
    const fy = 0.775 * H;
    g.fillStyle = '#0A1858'; g.fillRect(0, fy, W, H - fy);
    g.fillStyle = '#F2E5CF'; g.fillRect(0, fy - 2, W, 4);
    // faint floor pinstripes for a poster-print feel
    g.fillStyle = 'rgba(242,229,207,0.10)';
    for (let i = 0; i < 7; i++) g.fillRect(0, fy + 26 + i * 22, W, 2);
  } else {
    // variant 2: cream "spotlight" disc behind the glass, small sun upper-right
    const cx = 0.415 * W, cy = 0.50 * H, r = 0.40 * H;
    g.strokeStyle = 'rgba(255,90,31,0.95)'; g.lineWidth = 8;
    g.beginPath(); g.arc(cx + 16, cy + 10, r + 16, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#F2E5CF'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    // orange accent sun
    g.fillStyle = '#FF5A1F'; g.beginPath(); g.arc(0.845 * W, 0.285 * H, 0.145 * H, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(242,229,207,0.8)'; g.lineWidth = 3; g.beginPath(); g.arc(0.845 * W, 0.285 * H, 0.145 * H + 22, 0, Math.PI * 2); g.stroke();
    const fy = 0.805 * H;
    g.fillStyle = '#0A1858'; g.fillRect(0, fy, W, H - fy);
    g.fillStyle = '#F2E5CF'; g.fillRect(0, fy - 2, W, 4);
  }
  const tex = canvasTexture(c, { anisotropy: 4 });
  tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  return { canvas: c, texture: tex };
}

function makeLiquidRibbon() {
  const group = new THREE.Group();
  const pts = [];
  const turns = 1.08;
  for (let i = 0; i <= 130; i++) {
    const u = i / 130;
    const a = -0.9 + u * turns * Math.PI * 2;
    const rad = 0.93 + 0.06 * Math.sin(u * Math.PI * 2 + 0.4);
    const y = 1.36 + 0.17 * Math.sin(a * 0.55 + 0.25) + 0.05 * Math.sin(u * Math.PI * 3.0);
    pts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  const tube = new THREE.TubeGeometry(curve, 220, 0.064, 12, false);
  // taper both ends so the stream reads as a liquid ribbon, not a pipe
  const pos = tube.attributes.position; const uv = tube.attributes.uv;
  const c0 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    curve.getPointAt(clamp(u, 0, 1), c0);
    const taper = (0.25 + 0.75 * smoothstep(0, 0.10, u)) * (0.22 + 0.78 * smoothstep(0, 0.12, 1 - u));
    const p = new THREE.Vector3().fromBufferAttribute(pos, i);
    p.lerp(c0, 1 - taper);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  tube.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FF5A1F'), roughness: 0.075, metalness: 0, clearcoat: 1.0, clearcoatRoughness: 0.035,
    envMapIntensity: 1.9, emissive: new THREE.Color('#E23B08'), emissiveIntensity: 0.20, sheen: 0.7, sheenColor: new THREE.Color('#FFD08A'), sheenRoughness: 0.3,
  });
  const tubeMesh = new THREE.Mesh(tube, mat);
  tubeMesh.name = 'liquidRibbon';
  group.add(tubeMesh);
  // two liquid beads at the ribbon tips
  for (const u of [0.012, 0.988]) {
    const p = curve.getPointAt(u);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.068, 24, 16), mat);
    bead.position.copy(p); group.add(bead);
  }
  // droplets flung off the orbit
  const dropMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#FF6A26'), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, emissive: new THREE.Color('#F04A10'), emissiveIntensity: 0.3, envMapIntensity: 1.8 });
  const drops = [];
  const rand = mulberry32(77);
  for (let i = 0; i < 12; i++) {
    const u = 0.08 + rand() * 0.84;
    const p = curve.getPointAt(u);
    const out = new THREE.Vector3(p.x, 0, p.z).normalize();
    const s = 0.018 + rand() * 0.032;
    const m = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12), dropMat);
    m.position.copy(p).addScaledVector(out, 0.10 + rand() * 0.18).add(new THREE.Vector3(0, (rand() - 0.5) * 0.18, 0));
    m.scale.set(1, 1.15 + rand() * 0.6, 1);
    group.add(m); drops.push({ mesh: m, base: m.position.clone(), phase: rand() * 6.28, amp: 0.035 + rand() * 0.05 });
  }
  group.userData = { curve, tubeMesh, mat, drops };
  return group;
}

export function createProtoB({ renderer, width, height }) {
  const W = width, H = height;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, W / H, 0.08, 80);

  // backdrops (2D-painted, used as Three scene.background so transmission sees them)
  const bgA = makeBlueBackdrop(W, H, 0);
  const bgB = makeBlueBackdrop(W, H, 1);
  const bgC = makeBlueBackdrop(W, H, 2);
  scene.background = bgA.texture;

  const env = makeEnvironment(renderer, {
    top: '#1A3690', mid: '#2549C0', bottom: '#0A1850', horizon: 0.56,
    strips: [
      { az: -42, el: 28, w: 16, h: 58, color: '#F2F6FF', intensity: 1.35 },
      { az: 50, el: 22, w: 11, h: 52, color: '#FFB37C', intensity: 1.25 },
      { az: 0, el: 58, w: 24, h: 16, color: '#FFFFFF', intensity: 0.75 },
    ],
    sun: { az: 18, el: 12, size: 0.15, color: '#FF8A3C', intensity: 1.25 },
    ground: { color: '#122363', edge: '#08123E' },
  });
  scene.environment = env;

  // ---- lights (calibrated for NoToneMapping graphic pop)
  const hemi = new THREE.HemisphereLight('#DCE7FF', '#3A1E0E', 0.55);
  scene.add(hemi);
  const key = new THREE.DirectionalLight('#FFF3E2', 1.55);
  key.position.set(-3.6, 6.2, 5.6); key.target.position.set(0, 1.0, 0.1);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -5; key.shadow.camera.right = 5; key.shadow.camera.top = 5; key.shadow.camera.bottom = -3;
  key.shadow.camera.near = 1; key.shadow.camera.far = 20; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight('#FF8B40', 1.2);
  rim.position.set(4.2, 3.4, -3.8); rim.target.position.set(0, 1.2, 0);
  scene.add(rim); scene.add(rim.target);
  const frontFill = new THREE.DirectionalLight('#BFD0FF', 0.42);
  frontFill.position.set(2.5, 1.6, 5.5);
  scene.add(frontFill);

  // ---- Hero set: plinth + bottle + floating cap + liquid orbit + orange planet
  const plinth = createPlinth({ radius: 1.06, height: 0.16, color: '#F2E5CF', roughness: 0.5, clearcoat: 0.18 });
  scene.add(plinth);
  const plinthShadow = createContactShadow({ width: 3.5, depth: 2.15, opacity: 0.6, color: '#040D3A' });
  plinthShadow.position.set(0.14, 0.004, 0.08); scene.add(plinthShadow);
  const bottle = createBottle({ droplets: true });
  bottle.position.set(0, 0.16, 0);
  scene.add(bottle);
  const capGroup = bottle.userData.capGroup;
  const bottleShadow = createContactShadow({ width: 1.35, depth: 1.3, opacity: 0.55, color: '#0B1D5E' });
  bottleShadow.position.set(0.12, 0.166, 0.10); scene.add(bottleShadow);

  const ring = makeLiquidRibbon();
  ring.position.set(0, 0.12, 0);
  scene.add(ring);
  const ringGlow = createGlowSprite({ size: 5.2, color: '#FF7A2E', opacity: 0.0 });
  scene.add(ringGlow);

  // Orange slice "planet" in an orbiting pivot
  const orbit = new THREE.Group(); orbit.position.set(0, 0.16, 0); scene.add(orbit);
  const planetArm = new THREE.Group(); orbit.add(planetArm);
  planetArm.position.set(0, 1.78, 0); planetArm.rotation.x = 0.18;
  const planet = createOrangeSlice({ radius: 0.36, thickness: 0.07, seed: 4 });
  planet.position.set(1.62, 0, 0);
  planet.rotation.set(0.35, 0.35, 0.0);
  planetArm.add(planet);

  // ---- Glass beat set (shown only in shot 3)
  const glassSet = new THREE.Group(); glassSet.visible = false; scene.add(glassSet);
  const smallPlinth = createPlinth({ radius: 0.66, height: 0.11, color: '#F2E5CF', roughness: 0.5, clearcoat: 0.18 });
  smallPlinth.position.set(0, 0, 0.08); glassSet.add(smallPlinth);
  const glassShadow = createContactShadow({ width: 2.1, depth: 1.25, opacity: 0.6, color: '#040D3A' });
  glassShadow.position.set(0.1, 0.005, 0.14); glassSet.add(glassShadow);
  const tumbler = createTumbler({});
  tumbler.scale.setScalar(1.24);
  tumbler.position.set(0, 0.11, 0.08);
  glassSet.add(tumbler);
  const fillTumbler = tumbler.userData.setFill;
  const glassBlob = createContactShadow({ width: 1.02, depth: 1.0, opacity: 0.5, color: '#0B1D5E' });
  glassBlob.position.set(0.06, 0.116, 0.12); glassSet.add(glassBlob);
  const bubbles = createBubbleColumn({ count: 54, radius: 0.31, seed: 23, minSize: 0.007, maxSize: 0.021 });
  tumbler.add(bubbles.mesh); bubbles.mesh.visible = false;

  const glassSlice = createOrangeSlice({ radius: 0.365, thickness: 0.062, seed: 8 });
  glassSlice.visible = false; glassSet.add(glassSlice);

  // splash droplets
  const dropCount = 26;
  const splashMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#FF5A1F'), roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.03, emissive: new THREE.Color('#E23A08'), emissiveIntensity: 0.28, envMapIntensity: 1.9 });
  const splash = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), splashMat, dropCount);
  splash.frustumCulled = false; splash.visible = false; glassSet.add(splash);
  const splashData = [];
  { const rand = mulberry32(404); for (let i = 0; i < dropCount; i++) {
    const a = (i / dropCount) * Math.PI * 2 + (rand() - 0.5) * 0.3;
    const sp = 0.75 + rand() * 0.95;
    splashData.push({ vx: Math.cos(a) * sp * 0.78, vy: 1.55 + rand() * 1.3, vz: Math.sin(a) * sp * 0.78 + 0.15, size: 0.014 + rand() * 0.027, off: rand() * 0.035 });
  } }

  const mouseMouth = bottle.userData.mouthMarker;
  let lastSceneKey = '';

  function update(t) {
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.0;
    const shot = t < CUT_INTRO ? 0 : t < CUT_GLASS ? 1 : t < CUT_CARD ? 2 : 3;

    // ---- Background switch
    if (shot === 0) scene.background = bgA.texture;
    else if (shot === 1) scene.background = bgB.texture;
    else if (shot === 2) scene.background = bgC.texture;
    else scene.background = bgA.texture; // hidden by 2D end card

    // ---- Visibility
    const heroSet = shot <= 1;
    plinth.visible = heroSet; plinthShadow.visible = heroSet; bottle.visible = heroSet; bottleShadow.visible = heroSet;
    ring.visible = shot === 1; planetArm.visible = shot === 1;
    glassSet.visible = shot === 2;
    ringGlow.visible = false;

    if (shot === 0) {
      // ---------------- SHOT 1 — cap-top whip reveal + pop ----------------
      const k = cameraTrack([
        { t: 0, pos: [0.05, 5.35, 1.25], target: [0, 2.02, 0.0], fov: 27 },
        { t: 0.22, pos: [0.0, 5.05, 1.45], target: [0, 2.04, 0.0], fov: 27 },
        { t: 1.06, pos: [-0.12, 1.62, 5.35], target: [0, 1.30, 0.0], fov: 29 },
        { t: CUT_INTRO, pos: [0.02, 1.56, 5.05], target: [0, 1.32, 0.0], fov: 29 },
      ], t, true);
      // make the drop-out extra snappy by biasing the 0.22→1.06 segment
      setCamera(camera, k.pos, k.target, k.fov);
      const spin = ease.outExpo(seg(t, 0.16, 1.18));
      bottle.rotation.set(0, Math.PI * 2 * spin, 0);
      bottle.position.set(0, 0.16, 0);
      // cap pop at 0.42
      const pop = seg(t, 0.42, 0.86);
      const lift = 0.03 + 0.34 * ease.outBackSoft(pop) + 0.02 * Math.sin(t * 2.2);
      const popTiltX = 0.28 * ease.outCubic(pop);
      const popTiltZ = 0.20 * Math.sin(pop * Math.PI * 0.9) * (0.6 + 0.4 * Math.sin(t * 3.1));
      setCapPose(bottle, { lift, twist: 0.9 * ease.outCubic(pop) + 0.55 * t, tilt: [popTiltX, popTiltZ], offset: [0.04 * ease.outCubic(pop), 0, 0.03 * ease.outCubic(pop)] });
      capGroup.visible = t > 0.40;
    } else if (shot === 1) {
      // ---------------- SHOT 2 — liquid orbit, camera arcs ----------------
      const k = cameraTrack([
        { t: CUT_INTRO, pos: [-2.25, 1.62, 4.95], target: [0.0, 1.34, 0.0], fov: 30 },
        { t: CUT_GLASS, pos: [2.05, 1.32, 4.95], target: [0.0, 1.34, 0.0], fov: 30 },
      ], t, true);
      setCamera(camera, k.pos, k.target, k.fov);
      bottle.position.set(0, 0.16, 0); bottle.rotation.set(0, 0, 0);
      capGroup.visible = true;
      const float = Math.sin((t - CUT_INTRO) * 3.1) * 0.035;
      setCapPose(bottle, { lift: 0.34 + float, twist: 0.9 + (t - CUT_INTRO) * 0.9, tilt: [0.24, 0.22 * Math.sin((t - CUT_INTRO) * 1.6 + 0.5)], offset: [0.04, 0, 0.03] });
      // liquid ribbon reveal + continuous orbit
      const rv = ease.outBackSoft(seg(t, 1.58, 2.18));
      ring.rotation.set(0.12, -0.4 + (t - CUT_INTRO) * 1.26, 0.10);
      ring.scale.setScalar(lerp(0.45, 1.0, rv));
      ring.position.y = 0.12 - (1 - rv) * 0.25;
      const drops = ring.userData.drops;
      for (const d of drops) {
        d.mesh.position.copy(d.base);
        d.mesh.position.y += Math.sin(t * 2.6 + d.phase) * d.amp;
      }
      // orange planet orbit
      const orbA = -0.45 + (t - CUT_INTRO) * 0.86;
      orbit.rotation.set(0, orbA, 0);
      planet.rotation.x = 0.32 + (t - CUT_INTRO) * 0.5;
      planet.rotation.y = 0.28 + (t - CUT_INTRO) * 0.9;
    } else if (shot === 2) {
      // ---------------- SHOT 3 — slice drop into the glass ----------------
      const st = t - CUT_GLASS;
      const k = cameraTrack([
        { t: CUT_GLASS, pos: [0.72, 1.05, 3.25], target: [0.02, 0.68, 0.1], fov: 31 },
        { t: CUT_CARD, pos: [0.30, 0.98, 2.82], target: [0.0, 0.72, 0.1], fov: 30 },
      ], t, true);
      setCamera(camera, k.pos, k.target, k.fov);
      const dropStart = 4.00, land = 4.42;
      const d = seg(t, dropStart, land);
      const fill = lerp(0.50, 0.675, ease.outCubic(seg(t, land - 0.03, land + 0.32)));
      fillTumbler(fill);
      bubbles.mesh.visible = t > land - 0.04;
      if (bubbles.mesh.visible) bubbles.update(t, fill, { spawn: clamp((t - land + 0.04) / 0.22), speed: 1.15 });
      if (t > dropStart - 0.02) {
        glassSlice.visible = true;
        const fall = ease.inQuad(d);
        let y = lerp(2.75, 0.11 + 1.24 * 0.57, fall);
        if (t > land) { const dt = t - land; y = 0.11 + 1.24 * 0.57 + 0.06 * Math.exp(-dt * 10) * Math.abs(Math.sin(dt * 20)); }
        glassSlice.position.set(lerp(0.16, 0.0, ease.outCubic(d)), y, 0.08 + 0.035);
        glassSlice.rotation.set(lerp(-1.25, 0.16, ease.outCubic(d)), lerp(0.9, 0.05, ease.outCubic(d)), lerp(1.5, 0.22, ease.outCubic(d)));
      } else glassSlice.visible = false;
      // splash
      if (t > land && t < land + 0.62) {
        splash.visible = true;
        const dt = t - land, dummy = new THREE.Object3D();
        for (let i = 0; i < dropCount; i++) {
          const s = splashData[i]; const t0 = s.off;
          const tau = dt - t0;
          if (tau < 0) { dummy.scale.setScalar(0); dummy.position.set(0, -10, 0); dummy.updateMatrix(); splash.setMatrixAt(i, dummy.matrix); continue; }
          const x = Math.cos((i / dropCount) * Math.PI * 2) * 0.47 * 1.24 + s.vx * tau;
          const z = 0.08 + Math.sin((i / dropCount) * Math.PI * 2) * 0.47 * 1.24 * 0.75 + s.vz * tau * 0.5;
          const y = 1.20 + s.vy * tau - 4.6 * tau * tau;
          const sz = s.size * clamp(1 - tau / 0.5, 0, 1) * (0.6 + 0.4 * Math.sin(tau * 20 + i));
          dummy.position.set(x, y, z); dummy.rotation.set(i, i * 1.7, 0); dummy.scale.set(sz, sz * 1.35, sz); dummy.updateMatrix();
          splash.setMatrixAt(i, dummy.matrix);
        }
        splash.instanceMatrix.needsUpdate = true;
      } else splash.visible = false;
    } else {
      // shot 4 is pure 2D end card (3D hidden behind opaque card)
      bottle.visible = false; plinth.visible = false; glassSet.visible = false;
    }
    if (shot === 2) {
      // tiny camera shake follow-through on the landing
      const dt = t - 4.42;
      if (dt > 0) { camera.position.y += 0.018 * Math.exp(-dt * 14) * Math.sin(dt * 42); camera.lookAt(0.0, 0.72, 0.1); }
    }
  }

  function drawBackground() {} // background is painted inside WebGL via scene.background

  function drawGlassWhip(ctx, t, W, H) {
    // quick light-band wipe into the glass beat
    const a = windowE(t, CUT_GLASS - 0.07, CUT_GLASS - 0.01, CUT_GLASS + 0.015, CUT_GLASS + 0.075, ease.inCubic, ease.outCubic);
    if (a <= 0.001) return;
    ctx.save();
    const x = lerp(W * 1.05, -W * 0.15, ease.inOutCubic(seg(t, CUT_GLASS - 0.07, CUT_GLASS + 0.075)));
    const grad = ctx.createLinearGradient(x - 160, 0, x + 220, 0);
    grad.addColorStop(0, 'rgba(242,229,207,0)'); grad.addColorStop(0.45, `rgba(242,229,207,${0.95 * a})`); grad.addColorStop(0.6, `rgba(255,90,31,${0.9 * a})`); grad.addColorStop(1, 'rgba(255,90,31,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function drawWhipHorizontal(ctx, t, W, H) {
    // 3-frame smear across the intro→orbit cut
    const a = windowE(t, CUT_INTRO - 0.05, CUT_INTRO - 0.005, CUT_INTRO + 0.005, CUT_INTRO + 0.06, ease.inQuad, ease.outQuad);
    if (a <= 0.001) return;
    ctx.save();
    ctx.globalAlpha = a;
    for (let i = 0; i < 14; i++) {
      const y = (i / 14) * H + (i % 2) * 18;
      const col = i % 3 === 0 ? '255,90,31' : i % 3 === 1 ? '242,229,207' : '13,30,110';
      const x0 = (i * 173) % W; const len = W * (0.45 + ((i * 37) % 50) / 100);
      const g = ctx.createLinearGradient(x0, 0, x0 + len, 0);
      g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},0.6)`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g; ctx.fillRect(x0, y, len, 12 + (i % 4) * 7);
    }
    ctx.restore();
  }

  function drawEndCard(ctx, t, W, H) {
    const st = t - CUT_CARD;
    ctx.save();
    // full-bleed cream paper card
    ctx.fillStyle = '#F2E5CF'; ctx.fillRect(0, 0, W, H);
    // warm off-centre paper wash
    const wash = ctx.createLinearGradient(0, 0, W, H);
    wash.addColorStop(0, 'rgba(255,250,238,0.55)'); wash.addColorStop(0.6, 'rgba(255,250,238,0)'); wash.addColorStop(1, 'rgba(170,96,42,0.14)');
    ctx.fillStyle = wash; ctx.fillRect(0, 0, W, H);

    const px = v => v * (H / 720); // vertical design units → pixels
    // Orange sun disc sliding in from the right
    const sunP = ease.outExpo(seg(st, 0.0, 0.55));
    const sunX = lerp(W + px(320), W * 0.765, sunP);
    const sunY = H * 0.52, sunR = H * 0.405;
    // outer outline ring
    ctx.save();
    ctx.globalAlpha = ease.outCubic(seg(st, 0.10, 0.55));
    ctx.strokeStyle = '#13284A'; ctx.lineWidth = px(2.5);
    ctx.beginPath(); ctx.arc(sunX, sunY, sunR + px(30), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    const grad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
    grad.addColorStop(0, '#FF7B2E'); grad.addColorStop(1, '#FF521A');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();
    // ink eclipse dot (brand's recurring sun mark)
    ctx.fillStyle = '#13284A'; ctx.beginPath(); ctx.arc(sunX + sunR * 0.30, sunY - sunR * 0.30, sunR * 0.088, 0, Math.PI * 2); ctx.fill();

    // Giant ORLA mask-reveal, aligned left, overlapping the disc
    const baseY = 0.645 * H; // baseline
    const size = px(282);
    const x0 = px(88);
    const wp = ease.outExpo(seg(st, 0.07, 0.56));
    const reveal = ease.outCubic(seg(st, 0.05, 0.48));
    ctx.save();
    ctx.beginPath(); ctx.rect(0, px(110), W * 0.70, baseY - px(110) + 6); ctx.clip();
    ctx.fillStyle = '#13284A';
    ctx.font = `600 ${size}px ${FONT_SERIF}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${0.035 * size}px`;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillText('ORLA', x0, baseY + lerp(size * 0.62, 0, wp));
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.restore();

    // Orange rule + APERITIVO
    const ruleP = ease.outCubic(seg(st, 0.38, 0.68));
    ctx.fillStyle = '#FF5A1F';
    ctx.fillRect(x0 + 4, baseY + px(34), px(420) * ruleP, px(5));
    drawTracked(ctx, 'APERITIVO', x0 + 6, baseY + px(88), {
      size: px(27), weight: 650, family: FONT_SANS, color: '#13284A', tracking: 0.46, align: 'left',
      alpha: ease.outCubic(seg(st, 0.42, 0.70)),
    });
    // Campaign line
    const tagT = ease.outCubic(seg(st, 0.52, 0.86));
    drawTracked(ctx, 'Bitter, beautifully.', x0 + 2, baseY + px(160) + (1 - tagT) * px(16), {
      size: px(52), weight: 430, family: FONT_SERIF, color: '#13284A', tracking: -0.012, align: 'left', alpha: tagT, style: 'italic',
    });
    // tiny foundation line: brand category lockup repeated bottom right as a printed colophon, no numbers
    drawTracked(ctx, 'ORLA  ·  APERITIVO', W - px(70), H - px(46), {
      size: px(15), weight: 600, family: FONT_SANS, color: '#13284A', tracking: 0.32, align: 'right', alpha: 0.55 * ease.outCubic(seg(st, 0.6, 0.9)),
    });
    ctx.restore();
  }

  function drawOverlay(ctx, t, W, H) {
    if (t < CUT_CARD) {
      drawGlassWhip(ctx, t, W, H);
      drawWhipHorizontal(ctx, t, W, H);
    } else {
      drawEndCard(ctx, t, W, H);
    }
  }

  function drawPost2D(ctx, t, W, H) {
    const frame = Math.round(t * 24);
    if (t < CUT_CARD) apply2DGrade(ctx, W, H, frame, { grain: 0.095, vignette: 0.30, vignetteColor: '#050D45' });
    else apply2DGrade(ctx, W, H, frame, { grain: 0.085, vignette: 0.10, vignetteColor: '#6E3A1F' });
  }

  return {
    meta: PROTO_B_META, scene, camera, duration: PROTO_B_META.duration, fps: PROTO_B_META.fps,
    composer: null, update, drawBackground, drawOverlay, drawPost2D,
    _debug: { bottle, ring, tumbler },
  };
}
