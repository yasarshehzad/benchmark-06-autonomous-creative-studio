import * as THREE from 'three';
import { PALETTE, clamp, lerp, seg, ease, makeCanvas, canvasTexture, mulberry32 } from '../core.js';
import { createDuskWorld } from './world.js';
import { setupPackshot, GLASS_X } from './shots.js';
import { drawTracked, FONT_SERIF, FONT_SANS, hexA } from '../overlay.js';
import { drawMark } from './textB.js';
import { createSliceB } from './productB.js';
import { makeDuskEnvironment } from './materials.js';

// ---------------------------------------------------------------------------
// KV 1 — "Blue Hour" (16:9 and 4:5): glowing bottle + glass on ink dusk with an
// amber hairline horizon. Copy: ORLA + "The last light, poured."
// ---------------------------------------------------------------------------
export function createKvBlueHour({ renderer, width, height, theme, copy }) {
  const w = createDuskWorld({ renderer, width, height, theme });
  const kv = copy.keyvisuals.bluehour;
  const aspect = width / height;
  const isTall = aspect < 1.2;
  const pk = { bottleX: -0.42, glassX: 0.62, capOnFloor: isTall ? [0.02, 0.0, 0.48] : [-0.04, 0.0, 0.38] };

  function update(t = 0) {
    w.hideAll();
    const cam = isTall
      ? { pos: [0.34, 1.18, 8.3], target: [0.26, 1.16, 0.0], fov: 32 }
      : { pos: [0.28, 1.02, 5.55], target: [0.30, 1.05, 0.0], fov: 30 };
    w.setCam(cam.pos, cam.target, cam.fov);
    setupPackshot(w, pk, 24.5, { bubblesSpeed: 0.4 });
    w.applyAtmosphere({ sunX: 0.62, sunY: -3.4, dusk: 1.0, glow: 1.78 });
    w.causticMat.uniforms.uOpacity.value = 0.22;
    w.caustic.position.set(GLASS_X, 0.012, 0.34);
    w.blobs.blobGlass.position.set(pk.glassX, 0.008, 0.06);
    w.blobs.blobBottle.position.set(pk.bottleX, 0.008, 0.06);
    w.cApi.grade.uTime.value = 0.0;
  }

  function drawOverlay(ctx, t, W, H) {
    const m = Math.min(W, H);
    const wp = isTall ? kv.wordmarkPos4x5 : kv.wordmarkPos16x9;
    const tp = isTall ? kv.taglinePos4x5 : kv.taglinePos16x9;
    const ws = wp.size * m;
    const ww = drawTracked(ctx, kv.wordmark, wp.x * W, wp.y * H, { size: ws, weight: 600, family: FONT_SERIF, color: PALETTE.cream, tracking: 0.05, align: wp.align || 'left' });
    // small tangerine mark dot on the wordmark baseline, right of the A
    const dotX = (wp.align === 'center' ? wp.x * W - ww / 2 : wp.x * W) + ww + ws * 0.10;
    ctx.save(); ctx.fillStyle = PALETTE.tangerine; ctx.beginPath(); ctx.arc(dotX, wp.y * H - ws * 0.66, ws * 0.072, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    const ts = tp.size * m;
    drawTracked(ctx, kv.tagline, tp.x * W, tp.y * H, { size: ts, weight: 430, family: FONT_SERIF, color: '#FFE3C2', tracking: -0.012, align: tp.align || 'left', style: 'italic' });
  }
  return { duration: 1, fps: 24, scene: w.scene, camera: w.camera, composer: w.composer, update, drawOverlay };
}

// ---------------------------------------------------------------------------
// KV 2 — "Flutes" (4:5): macro on the backlit shoulder, condensation trails,
// gold cap edge. Copy: small ORLA only.
// ---------------------------------------------------------------------------
export function createKvFlutes({ renderer, width, height, theme, copy }) {
  const w = createDuskWorld({ renderer, width, height, theme });
  const kv = copy.keyvisuals.flutes;

  function update(t = 0) {
    w.hideAll();
    w.setCam([0.80, 1.70, 1.34], [0.10, 1.73, 0.0], 34);
    w.bottlePivot.position.set(0, 0.0, 0); w.bottlePivot.rotation.set(0, 0, 0);
    w.bottle.position.set(0, 0, 0); w.bottle.rotation.set(0, 0.62, 0);
    w.setCapPoseB(w.bottle, { lift: 0, twist: 0 });
    w.bottle.userData.setTrailSlide(0, 0.8);
    w.tumbler.visible = false; w.blobs.blobBottle.visible = false;
    const rake = w.lights.rake; rake.intensity = 2.4; rake.position.set(-1.6, 2.5, 2.6); rake.target.position.set(0, 1.55, 0);
    w.applyAtmosphere({ sunX: 0.80, sunY: 1.72, dusk: 0.04, glow: 0.86 });
    w.sun.position.z = -4.2; w.sun.scale.setScalar(1.15); // large backlight disc behind the shoulder
    w.cApi.grade.uTime.value = 0.0;
  }
  function drawOverlay(ctx, t, W, H) {
    const m = Math.min(W, H), p = kv.pos4x5, s = p.size * m;
    drawTracked(ctx, kv.wordmark, p.x * W, p.y * H, { size: s, weight: 600, family: FONT_SERIF, color: PALETTE.cream, tracking: 0.06, align: p.align || 'left' });
  }
  return { duration: 1, fps: 24, scene: w.scene, camera: w.camera, composer: w.composer, update, drawOverlay };
}

// ---------------------------------------------------------------------------
// KV 3 — "Eclipse" (2:3 poster): flat cream field; the canonical 3D tumbler
// slice (rendered on flat tangerine and clipped to a circle) sits concentrically
// over the tangerine disc to form the mark. Copy: ORLA + "Bitter, beautifully."
// ---------------------------------------------------------------------------
export const ECLIPSE_LAYOUT = { discY: 0.455, discR: 0.325, sliceR: 0.855, ringR: 1.115, tileFill: 0.635 };
export function createKvEclipse({ renderer, width, height, theme, copy }) {
  const kv = copy.keyvisuals.eclipse;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.tangerine);
  scene.environment = makeDuskEnvironment(renderer, theme);
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 50);
  camera.position.set(0, 0, 3.0); camera.lookAt(0, 0, 0);
  const slice = createSliceB({ radius: 0.37, thickness: 0.085 });
  slice.rotation.set(0.05, -0.10, 0.0);
  scene.add(slice);
  scene.add(new THREE.AmbientLight('#FFF1E0', 1.1));
  const key = new THREE.DirectionalLight('#FFF6EA', 3.0); key.position.set(-2.5, 3.0, 4.0); scene.add(key);
  const warm = new THREE.DirectionalLight('#FFB37A', 2.2); warm.position.set(2.8, -1.5, 3.0); scene.add(warm);
  const rim = new THREE.DirectionalLight('#FFE2B8', 2.4); rim.position.set(0.5, 1.5, -4.0); scene.add(rim);

  function update(t = 0) {
    const prevTM = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setClearColor(new THREE.Color(PALETTE.tangerine), 1);
    renderer.render(scene, camera);
    renderer.toneMapping = prevTM;
  }

  let _tile = null, _tileSize = 0;
  function drawOverlay(ctx, t, W, H, glCanvas) {
    const L = ECLIPSE_LAYOUT;
    const u = W / 1000;
    // cream field with paper tooth
    ctx.fillStyle = '#F2E5CF'; ctx.fillRect(0, 0, W, H);
    const rand = mulberry32(4242);
    ctx.save();
    for (let i = 0; i < 2600; i++) {
      const x = rand() * W, y = rand() * H, s = 1 + rand() * 3;
      ctx.fillStyle = rand() > 0.5 ? `rgba(255,250,238,${0.05 + rand() * 0.08})` : `rgba(120,84,48,${0.03 + rand() * 0.05})`;
      ctx.fillRect(x, y, s * 1.8, s);
    }
    for (let i = 0; i < 160; i++) {
      const x = rand() * W, y = rand() * H, len = 10 + rand() * 46, a = rand() * Math.PI;
      ctx.strokeStyle = `rgba(140,100,58,${0.05 + rand() * 0.05})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
    }
    ctx.restore();

    const cx = W / 2, cy = L.discY * H, R = L.discR * W, sr = R * L.sliceR;
    // orbit hairline ring in ink
    ctx.save();
    ctx.strokeStyle = '#13284A'; ctx.lineWidth = Math.max(2, 0.0045 * W);
    ctx.beginPath(); ctx.arc(cx, cy, R * L.ringR, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    // tangerine disc
    ctx.fillStyle = PALETTE.tangerine; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    // ink eclipse dot set on the tangerine ring (upper-right, 45°)
    ctx.fillStyle = '#13284A'; ctx.beginPath(); ctx.arc(cx + R * 0.930 * Math.SQRT1_2, cy - R * 0.930 * Math.SQRT1_2, R * 0.042, 0, Math.PI * 2); ctx.fill();
    // canonical render of the 3D slice, clipped to a circle concentric with the disc
    const tileSide = (2 * sr) / L.tileFill;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, sr * 1.008, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(glCanvas, cx - tileSide / 2, cy - tileSide / 2, tileSide, tileSide);
    ctx.restore();

    // ORLA wordmark + tagline (2 text elements)
    const ws = 0.245 * W;
    drawTracked(ctx, kv.wordmark, W / 2, 0.128 * H, { size: ws, weight: 600, family: FONT_SERIF, color: '#13284A', tracking: 0.04, align: 'center' });
    drawTracked(ctx, kv.tagline, W / 2, 0.212 * H, { size: 0.088 * W, weight: 430, family: FONT_SERIF, color: '#13284A', tracking: -0.012, align: 'center', style: 'italic' });
  }
  return { duration: 1, fps: 24, scene, camera, composer: null, update, drawOverlay, needsGl: true };
}
