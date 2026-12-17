import * as THREE from 'three';
import {
  PALETTE, clamp, lerp, seg, segE, ease, smoothstep, windowE, bump, makeCanvas, canvasTexture,
  makeEnvironment, createComposer, cameraTrack, setCamera, makeGradientCanvas, mulberry32,
} from '../core.js';
import { createBottle, BOTTLE, setCapPose } from '../product.js';
import {
  createContactShadow, createTumbler, TUMBLER, createIceCube, createOrangeSlice, createWholeOrange,
  createBubbleColumn, PourStream, createSunDisc, createGlowSprite,
} from '../props.js';
import { drawLockup, drawRimSun, drawTracked } from '../overlay.js';

export const PROTO_A_META = { id: 'proto-a', title: 'Sundown Service', duration: 7.0, fps: 24 };

function makeRunnerTexture() {
  const W = 1024, H = 512;
  const c = makeCanvas(W, H); const g = c.getContext('2d');
  g.fillStyle = '#EBD9BC'; g.fillRect(0, 0, W, H);
  // woven linen: irregular warp + weft
  const rand = mulberry32(401);
  for (let x = 0; x < W; x += 3) {
    g.fillStyle = `rgba(${rand() > 0.5 ? '255,250,238' : '120,88,55'},${0.025 + rand() * 0.04})`;
    g.fillRect(x + (rand() - 0.5), 0, 1, H);
  }
  for (let y = 0; y < H; y += 3) {
    g.fillStyle = `rgba(${rand() > 0.5 ? '255,250,238' : '120,88,55'},${0.03 + rand() * 0.045})`;
    g.fillRect(0, y + (rand() - 0.5), W, 1);
  }
  // warm slub streaks
  for (let i = 0; i < 36; i++) {
    g.fillStyle = 'rgba(150,100,60,0.05)'; g.fillRect(rand() * W, 0, 2 + rand() * 5, H);
  }
  // burnt-orange border stripes near each short end
  for (const x of [72, 86, W - 86, W - 72]) {
    g.fillStyle = 'rgba(210,74,32,0.72)'; g.fillRect(x - 3, 0, 6, H);
  }
  g.fillStyle = 'rgba(35,22,14,0.12)';
  g.fillRect(0, 0, W, 5); g.fillRect(0, H - 5, W, 5);
  const t = canvasTexture(c, { anisotropy: 8 });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function makeTableTexture() {
  const S = 1024;
  const c = makeCanvas(S, S); const g = c.getContext('2d');
  g.fillStyle = '#8C3B22'; g.fillRect(0, 0, S, S);
  const rand = mulberry32(733);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(${rand() > 0.45 ? '240,150,95' : '70,25,10'},${0.035 + rand() * 0.05})`;
    g.lineWidth = 3 + rand() * 34;
    g.beginPath();
    const y = rand() * S;
    g.moveTo(-40, y);
    g.bezierCurveTo(S * 0.3, y + (rand() - 0.5) * 80, S * 0.7, y + (rand() - 0.5) * 80, S + 40, y + (rand() - 0.5) * 50);
    g.stroke();
  }
  const img = g.getImageData(0, 0, S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rand() - 0.5) * 16;
    img.data[i] += n; img.data[i + 1] += n * 0.8; img.data[i + 2] += n * 0.6;
  }
  g.putImageData(img, 0, 0);
  const t = canvasTexture(c, { anisotropy: 8 });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 5);
  return t;
}

export function createProtoA({ renderer, width, height }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, width / height, 0.08, 100);
  const env = makeEnvironment(renderer, {
    top: '#3A1A16', mid: '#8E3A20', bottom: '#170705', horizon: 0.55,
    strips: [
      { az: -48, el: 26, w: 20, h: 58, color: '#FFD8A4', intensity: 0.8 },
      { az: 56, el: 16, w: 9, h: 50, color: '#FF9B54', intensity: 0.85 },
      { az: 4, el: 56, w: 24, h: 14, color: '#FFE7CB', intensity: 0.42 },
    ],
    orbs: [{ az: 20, el: 35, size: 0.06, color: '#FFD7AA', intensity: 0.5 }],
    sun: { az: 8, el: 10, size: 0.16, color: '#FF8E42', intensity: 0.9 },
    ground: { color: '#3B170D', edge: '#0C0302' },
  });
  scene.environment = env;
  scene.background = new THREE.Color('#2A0C08');
  scene.fog = new THREE.FogExp2('#A53C1C', 0.036);

  // ---- Backdrop wall with sunset gradient (unlit, graphic)
  const wallC = makeGradientCanvas(768, 768, [
    [0.0, '#170616'], [0.30, '#4A1220'], [0.52, '#A62B1D'], [0.66, '#F0672B'], [0.72, '#FFB05B'], [0.78, '#8A2A15'], [1.0, '#3A1009'],
  ], { noise: 6, seed: 3 });
  const wallTex = canvasTexture(wallC, { anisotropy: 4 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(46, 22), new THREE.MeshBasicMaterial({ map: wallTex, fog: false, toneMapped: true }));
  wall.position.set(0, 6.0, -11.5);
  scene.add(wall);

  // ---- Sun disc planted low behind the set
  const sun = createSunDisc({ radius: 3.05, color: '#FF7A30', coreColor: '#FFD08A', intensity: 0.86 });
  sun.position.set(0.72, 2.62, -10.8);
  scene.add(sun);
  const sunGlow = createGlowSprite({ size: 10, color: '#FF7A30', opacity: 0.08 });
  sunGlow.position.set(0.72, 2.52, -10.9);
  scene.add(sunGlow);

  // ---- Table (large plaster/terracotta plane)
  const tableMat = new THREE.MeshStandardMaterial({ map: makeTableTexture(), color: new THREE.Color('#B36645'), roughness: 0.62, metalness: 0, envMapIntensity: 0.55 });
  const table = new THREE.Mesh(new THREE.PlaneGeometry(46, 30), tableMat);
  table.rotation.x = -Math.PI / 2; table.position.set(0, 0, -9.8);
  table.receiveShadow = true;
  scene.add(table);

  // ---- Linen runner slab
  const runnerGeo = new THREE.BoxGeometry(4.9, 0.018, 1.72, 1, 1, 1);
  const runnerMat = new THREE.MeshStandardMaterial({ map: makeRunnerTexture(), color: new THREE.Color('#D9C5A4'), roughness: 0.94, metalness: 0, envMapIntensity: 0.35 });
  const runner = new THREE.Mesh(runnerGeo, runnerMat);
  runner.position.set(0.12, 0.009, 0.22);
  runner.rotation.y = -0.045;
  runner.receiveShadow = true; runner.castShadow = true;
  scene.add(runner);

  // ---- Lights
  const hemi = new THREE.HemisphereLight('#FFD2A6', '#5C1A10', 0.30);
  scene.add(hemi);
  const key = new THREE.SpotLight('#FFD3A6', 135, 32, 0.62, 0.85, 2);
  key.position.set(-3.9, 6.7, 5.2);
  key.target.position.set(0.1, 0.85, 0.25);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1.5; key.shadow.camera.far = 22;
  key.shadow.bias = -0.00015; key.shadow.normalBias = 0.012; key.shadow.radius = 3;
  scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight('#FF8A3C', 1.35);
  rim.position.set(3.8, 3.4, -4.2); rim.target.position.set(0, 1.1, 0.1);
  scene.add(rim); scene.add(rim.target);
  const frontFill = new THREE.DirectionalLight('#FFE4C8', 0.32);
  frontFill.position.set(0.5, 3.4, 6.5);
  scene.add(frontFill);
  const warmBounce = new THREE.PointLight('#FF6A2C', 4.5, 9, 2);
  warmBounce.position.set(2.7, 0.6, -1.2);
  scene.add(warmBounce);
  const coolRim = new THREE.DirectionalLight('#7182FF', 0.36);
  coolRim.position.set(4.4, 2.4, -1.0); coolRim.target.position.set(0, 1.0, 0.2);
  scene.add(coolRim); scene.add(coolRim.target);

  // ---- Objects -------------------------------------------------------------
  const bottle = createBottle({});
  bottle.position.set(0, 0.018, 0.15);
  scene.add(bottle);
  const capGroup = bottle.userData.capGroup;

  // detached cap prop for the tabletop hero shot
  const capProp = capGroup.clone(true);
  capProp.visible = false;
  capProp.position.set(-1.49, 0.018 + 0.025, 0.48);
  capProp.rotation.set(0, 0.72, 0);
  scene.add(capProp);

  const tumbler = createTumbler({});
  tumbler.position.set(0.95, 0.018, 0.52);
  scene.add(tumbler);
  const fillTumbler = tumbler.userData.setFill;

  // Ice cubes inside the tumbler
  const ice1 = createIceCube({ size: 0.25, seed: 2 });
  const ice2 = createIceCube({ size: 0.225, seed: 5 });
  ice1.visible = false; ice2.visible = false;
  scene.add(ice1); scene.add(ice2);

  // Orange slice that drops into the glass
  const sliceDrop = createOrangeSlice({ radius: 0.37, thickness: 0.06, seed: 6 });
  sliceDrop.visible = false;
  scene.add(sliceDrop);
  // Prop slice lying flat on the runner, right foreground
  const sliceProp = createOrangeSlice({ radius: 0.405, thickness: 0.064, seed: 9 });
  sliceProp.position.set(1.86, 0.06, 0.24);
  sliceProp.rotation.set(-Math.PI / 2, 0, 0.32);
  scene.add(sliceProp);
  // Whole orange prop behind-left
  const orange = createWholeOrange({ radius: 0.335 });
  orange.position.set(-1.62, 0.33, -0.38);
  orange.rotation.set(0.25, 0.5, 0.12);
  orange.visible = false;
  scene.add(orange);

  // Bubbles
  const bubbles = createBubbleColumn({ count: 72, radius: 0.30, seed: 11, minSize: 0.006, maxSize: 0.019 });
  tumbler.add(bubbles.mesh);
  bubbles.mesh.visible = false;

  // Stream
  const stream = new PourStream(null, { tubular: 46, radial: 12 });
  stream.hide();
  scene.add(stream.mesh);

  // Contact shadow blobs
  const blobBottle = createContactShadow({ width: 1.55, depth: 1.45, opacity: 0.62, color: '#2A0A03' });
  const blobGlass = createContactShadow({ width: 1.35, depth: 1.25, opacity: 0.55, color: '#2A0A03' });
  const blobPropSlice = createContactShadow({ width: 1.12, depth: 0.62, opacity: 0.5, color: '#2A0A03' });
  const blobOrange = createContactShadow({ width: 1.05, depth: 0.85, opacity: 0.55, color: '#2A0A03' });
  const blobCap = createContactShadow({ width: 0.68, depth: 0.62, opacity: 0.5, color: '#2A0A03' });
  for (const b of [blobBottle, blobGlass, blobPropSlice, blobOrange, blobCap]) { b.position.y = 0.023; scene.add(b); }
  blobOrange.visible = false; blobCap.visible = false;

  // ---- Composer ------------------------------------------------------------
  const cApi = createComposer(renderer, scene, camera, width, height, {
    dof: { focus: 4.0, aperture: 0.0042, maxblur: 0.0055 },
    bloom: { strength: 0.24, radius: 0.55, threshold: 1.02 },
    grade: { uGrain: 0.036, uVignette: 0.34, uChroma: 0.0022, uSaturation: 1.07, uContrast: 1.05, uTemp: 0.35, uVignetteStart: 0.36 },
  });

  const CUT1 = 2.15, CUT2 = 5.25;
  const mouthW = new THREE.Vector3();
  const dirW = new THREE.Vector3();
  const CUP_X = 0.95, CUP_Z = 0.52;

  function setCameraFromPose(p) {
    setCamera(camera, p.pos, p.target, p.fov, p.roll || 0);
    const dx = camera.position.x - p.target[0], dy = camera.position.y - p.target[1], dz = camera.position.z - p.target[2];
    cApi.setFocus(Math.hypot(dx, dy, dz));
  }

  function update(t) {
    renderer.toneMappingExposure = 0.95;
    const grade = cApi.grade;
    grade.uTime.value = t; grade.uFlash.value = 0;
    grade.uFade.value = 1 - ease.outCubic(seg(t, 0, 0.30));
    grade.uFadeColor.value.set(0.035, 0.008, 0.004);

    if (t < CUT1) {
      // ================= SHOT 1 — Rim-light product reveal =================
      const u = seg(t, 0, CUT1);
      const keys = [
        { t: 0, pos: [-2.02, 0.86, 3.98], target: [0.02, 1.06, 0.14], fov: 35 },
        { t: CUT1, pos: [-0.34, 1.28, 4.66], target: [-0.04, 1.10, 0.14], fov: 34 },
      ];
      const k = { ...keys[0], ...keys[1] };
      const ue = ease.inOutCubic(seg(t, 0, CUT1 - 0.04));
      k.pos = keys[0].pos.map((v, i) => lerp(v, keys[1].pos[i], ue));
      k.target = keys[0].target.map((v, i) => lerp(v, keys[1].target[i], ue));
      k.fov = lerp(keys[0].fov, keys[1].fov, ue);
      // tiny breathing drift
      k.pos[0] += Math.sin(t * 1.7) * 0.012; k.pos[1] += Math.sin(t * 1.3 + 1) * 0.008;
      setCameraFromPose(k);
      cApi.setAperture(0.0046); cApi.setMaxBlur(0.0065);

      // bottle upright, gentle reveal turn
      bottle.position.set(-0.10, 0.018, 0.15);
      bottle.rotation.set(0, lerp(-0.30, 0.07, ease.inOutCubic(u)), 0);
      capGroup.visible = true;
      const liftT = seg(t, 1.55, CUT1 - 0.02);
      setCapPose(bottle, {
        lift: 0.045 * ease.outCubic(seg(t, 0.4, 1.1)) + 0.42 * ease.inCubic(liftT),
        twist: 0.55 * ease.inOutCubic(seg(t, 0.85, 1.75)) + 1.4 * ease.inCubic(liftT),
        tilt: [0.25 * ease.inCubic(liftT), 0.16 * ease.inCubic(liftT)],
      });
      capGroup.position.x = 0.08 * ease.inCubic(liftT);

      tumbler.visible = false; fillTumbler(0);
      ice1.visible = ice2.visible = false;
      sliceDrop.visible = false; sliceProp.visible = false; orange.visible = false; bubbles.mesh.visible = false;
      capProp.visible = false; stream.hide();
      blobBottle.visible = true; blobBottle.position.set(-0.10, 0.023, 0.18); blobBottle.scale.setScalar(1);
      blobGlass.visible = blobPropSlice.visible = blobOrange.visible = blobCap.visible = false;
    } else if (t < CUT2) {
      // ================= SHOT 2 — The pour =================
      const st = t - CUT1;
      const keys = [
        { t: CUT1, pos: [2.72, 1.74, 4.62], target: [0.04, 0.92, 0.42], fov: 34 },
        { t: 3.50, pos: [2.08, 1.56, 4.70], target: [0.10, 0.90, 0.46], fov: 33 },
        { t: CUT2, pos: [0.72, 1.16, 4.28], target: [0.28, 0.86, 0.52], fov: 33 },
      ];
      const k = cameraTrack(keys, t, true);
      k.pos[0] += Math.sin(t * 2.1) * 0.012; k.pos[1] += Math.sin(t * 1.6 + 0.4) * 0.01;
      setCameraFromPose(k);
      cApi.setAperture(0.0040); cApi.setMaxBlur(0.0055);

      // Bottle tilt choreography
      const tilt = 1.02 * ease.inOutCubic(seg(t, 2.28, 2.86)) - 0.20 * ease.inOutCubic(seg(t, 4.84, CUT2));
      bottle.position.set(-0.98, 0.018, 0.28);
      bottle.rotation.set(0, 0.34, -tilt);
      capGroup.visible = false;
      bottle.updateMatrixWorld(true);

      // Tumbler state + fill level
      tumbler.visible = true;
      const level = lerp(0.17, 0.738, ease.inOutSine(seg(t, 2.88, 4.88)));
      fillTumbler(level);
      ice1.visible = ice2.visible = false;
      const bob = Math.sin(t * 2.3) * 0.008;
      ice1.position.set(CUP_X - 0.10, 0.385 + 0.27 * level + bob, CUP_Z + 0.015);
      ice1.rotation.set(0.55 + 0.03 * Math.sin(t * 1.3), 0.5, 0.28 + 0.02 * Math.sin(t * 1.7));
      ice2.position.set(CUP_X + 0.115, 0.33 + 0.25 * level - bob * 0.7, CUP_Z - 0.055);
      ice2.rotation.set(0.9 + 0.02 * Math.sin(t * 1.1 + 2), 0.95, 0.42 + 0.02 * Math.sin(t * 1.4 + 1));
      bubbles.mesh.visible = true;
      bubbles.update(t, level, { spawn: 1 });

      // Orange slice drops in
      const dropStart = 3.62, land = 4.36;
      if (t > dropStart) {
        sliceDrop.visible = true;
        const d = seg(t, dropStart, land);
        const fall = ease.inQuad(d);
        let y = lerp(2.55, 0.735, fall);
        if (t > land) {
          const dt = t - land;
          y = 0.735 + 0.055 * Math.exp(-dt * 9.0) * Math.abs(Math.sin(dt * 17.0));
        }
        sliceDrop.position.set(lerp(CUP_X + 0.10, CUP_X - 0.015, ease.outCubic(d)), y, CUP_Z + 0.035);
        sliceDrop.rotation.set(lerp(-0.85, 0.17, ease.outCubic(d)), lerp(0.5, 0.06, d), lerp(1.0, 0.22, ease.outCubic(d)));
        sliceDrop.scale.setScalar(1.0);
      } else sliceDrop.visible = false;

      sliceProp.visible = false; orange.visible = false; capProp.visible = false;

      // Contact shadows + props
      blobBottle.visible = true; blobGlass.visible = true;
      blobBottle.position.set(-1.02, 0.023, 0.38); blobBottle.scale.set(1.0, 1.0, 1.0);
      blobGlass.position.set(CUP_X, 0.023, CUP_Z + 0.02); blobGlass.scale.setScalar(1.0);
      blobPropSlice.visible = blobOrange.visible = blobCap.visible = false;

      // Pour stream
      const streamIn = 2.66, streamOut = 4.80;
      if (t > streamIn && t < streamOut + 0.14) {
        const head = ease.outCubic(seg(t, streamIn, streamIn + 0.23));
        const tail = 1 - ease.inCubic(seg(t, streamOut, streamOut + 0.13));
        bottle.userData.mouthMarker.getWorldPosition(mouthW);
        dirW.set(0, 1, 0).applyQuaternion(bottle.quaternion).normalize();
        const end = new THREE.Vector3(CUP_X - 0.115, level - 0.03, CUP_Z + 0.02);
        const wob = 1 - seg(t, streamOut - 0.05, streamOut + 0.1);
        if (tail > 0.02) stream.update(mouthW, dirW, 0.17, end, { head, radius: 0.041 * tail, wobble: wob, time: t });
        else stream.hide();
      } else stream.hide();
    } else {
      // ================= SHOT 3 — Sundown table + brand =================
      const st = t - CUT2;
      const keys = [
        { t: CUT2, pos: [0.44, 1.43, 5.55], target: [0.20, 0.97, 0.20], fov: 35.2 },
        { t: PROTO_A_META.duration, pos: [0.10, 1.56, 6.12], target: [0.20, 0.98, 0.20], fov: 34.2 },
      ];
      const k = cameraTrack(keys, t, true);
      setCameraFromPose(k);
      cApi.setAperture(0.0038); cApi.setMaxBlur(0.005);
      // ease object settle from cut: crucial continuity is a fresh tableau
      bottle.position.set(-0.90, 0.018, 0.12);
      bottle.rotation.set(0, -0.055, 0.0);
      capGroup.visible = false;
      capProp.visible = true;
      // cap "settles" with tiny overshoot
      const capDrop = ease.outBackSoft(seg(st, 0.02, 0.45));
      capProp.position.set(-1.50, 0.018 + 0.025 + 0.09 * (1 - capDrop), 0.50);
      capProp.rotation.set(0, 0.72 + 0.35 * (1 - capDrop), 0);

      tumbler.visible = true; fillTumbler(0.742);
      ice1.visible = ice2.visible = false;
      ice1.position.set(CUP_X - 0.10, 0.578, CUP_Z + 0.015); ice1.rotation.set(0.55, 0.5, 0.28);
      ice2.position.set(CUP_X + 0.115, 0.512, CUP_Z - 0.055); ice2.rotation.set(0.9, 0.95, 0.42);
      bubbles.mesh.visible = true; bubbles.update(t, 0.742, { spawn: 1, speed: 0.8 });
      sliceDrop.visible = true;
      sliceDrop.position.set(CUP_X - 0.015, 0.755 + 0.004 * Math.sin(t * 2.0), CUP_Z + 0.035);
      sliceDrop.rotation.set(0.17, 0.06, 0.22 + 0.02 * Math.sin(t * 1.6));
      sliceProp.visible = true; orange.visible = true; stream.hide();
      // sliced orange in glass gets a tiny settle
      sliceProp.position.y = 0.06 + 0.035 * Math.exp(-st * 7) * Math.abs(Math.sin(st * 12));
      orange.position.y = 0.33 + 0.02 * Math.exp(-st * 8) * Math.abs(Math.sin(st * 13 + 0.6));

      blobBottle.visible = true; blobGlass.visible = true; blobPropSlice.visible = true; blobOrange.visible = true; blobCap.visible = true;
      blobBottle.position.set(-0.90, 0.023, 0.16);
      blobGlass.position.set(CUP_X, 0.023, CUP_Z + 0.02);
      blobPropSlice.position.set(1.86, 0.088, 0.26);
      blobOrange.position.set(-1.62, 0.023, -0.34);
      blobCap.position.set(-1.50, 0.023, 0.52);
      // sun sinks almost imperceptibly (long-duration life)
      sun.position.y = 2.62 - 0.06 * st;
    }
  }

  function drawOverlay(ctx, t, W, H) {
    if (t < 5.62) return;
    const s = seg(t, 5.62, 6.35);
    if (s <= 0) return;
    // Staggered, quiet left-side lockup over the dark foreground table
    const wordA = ease.outCubic(seg(t, 5.66, 6.06));
    const markA = ease.outCubic(seg(t, 5.62, 5.98));
    const markS = lerp(0.72, 1, ease.outBackSoft(seg(t, 5.62, 6.02)));
    const ruleS = ease.outCubic(seg(t, 5.86, 6.22));
    const subA = ease.outCubic(seg(t, 5.98, 6.38));
    ctx.save();
    drawLockup(ctx, W, H, {
      cx: 68 * (W / 1280) + 4, baselineY: 554 * (H / 720), align: 'left', size: 84 * (H / 720),
      color: PALETTE.cream, accent: PALETTE.apricot, ruleColor: PALETTE.cream,
      mark: true, markAlpha: markA, markScale: markS,
      wordAlpha: wordA, wordShiftY: (1 - wordA) * 14,
      ruleScale: ruleS, ruleAlpha: 1, subAlpha: subA, subShiftY: (1 - subA) * 8,
      tracking: 0.05,
    });
    ctx.restore();
  }

  return {
    meta: PROTO_A_META, scene, camera, duration: PROTO_A_META.duration, fps: PROTO_A_META.fps,
    composer: cApi.composer, update, drawOverlay,
    // expose internals for key still helpers if needed
    _debug: { bottle, tumbler, sun },
  };
}
