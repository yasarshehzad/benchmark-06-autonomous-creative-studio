import * as THREE from 'three';
import { clamp, lerp, seg, ease, smoothstep } from '../core.js';
import { createDuskWorld } from './world.js';
import { cameraAt, slowmoClock, easeFn } from './config.js';
import { setupPour, setupEclipseSlice, setupPackshot, updateRipples, GLASS_X, LAND_Y } from './shots.js';
import { drawCopyLine, drawEndCard } from './textB.js';

const vDusk = [{ t: 0, v: 0.0 }, { t: 1.5, v: 0.0 }, { t: 5.0, v: 0.05 }, { t: 7.0, v: 0.08 }, { t: 10.0, v: 1.0 }, { t: 14.0, v: 1.0 }];
const vGlow = [{ t: 0, v: 0.55 }, { t: 1.5, v: 0.72 }, { t: 5.0, v: 0.85 }, { t: 7.0, v: 1.0 }, { t: 8.5, v: 1.42 }, { t: 10.0, v: 1.78 }, { t: 14.0, v: 1.66 }];
function cv(arr, t) {
  if (t <= arr[0].t) return arr[0].v;
  for (let i = 0; i < arr.length - 1; i++) { const a = arr[i], b = arr[i + 1]; if (t <= b.t) return lerp(a.v, b.v, clamp((t - a.t) / (b.t - a.t))); }
  return arr[arr.length - 1].v;
}

export function createVerticalB({ renderer, width, height, theme, copy, timeline }) {
  const V = timeline.vertical, cams = V.cameras, dur = V.duration;
  const w = createDuskWorld({ renderer, width, height, theme });
  const ocAtLand = slowmoClock(V.slice.land, V.slowmo).obj;
  const camLand = cameraAt(cams.v3_eclipse, V.slice.land, 'inOutCubic');
  const ALIGN = w.sunForPoint(camLand.pos, [GLASS_X, LAND_Y, 0.02], 0.02);

  const ripples = [];
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFD9A8'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 48), mat);
    m.rotation.x = -Math.PI / 2; m.renderOrder = 7; m.visible = false;
    w.scene.add(m); ripples.push(m);
  }
  const mouthW = new THREE.Vector3(), dirW = new THREE.Vector3(), qW = new THREE.Quaternion();

  function update(t) {
    t = clamp(t, 0, dur);
    const dusk = cv(vDusk, t), glow = cv(vGlow, t);
    let sunY, sunX = ALIGN.x, causticOp = 0;
    if (t < 1.5) sunY = lerp(1.72, 1.62, t / 1.5);
    else if (t < 5.0) sunY = lerp(1.62, ALIGN.y, ease.inOutSine(seg(t, 1.5, 5.0)));
    else if (t < 7.0) sunY = ALIGN.y;
    else { const u = ease.inOutSine(clamp((t - 7.0) / 3.0)); sunY = lerp(ALIGN.y, -3.4, u); }

    w.hideAll();
    w.bubbles.mesh.visible = false;
    for (const r of ripples) r.visible = false;

    if (t < 1.5) {
      // ---------- HOOK: cap twist macro ----------
      const cam = cameraAt(cams.v1_cap, t, 'inOutSine');
      w.setCam(cam.pos, cam.target, cam.fov);
      w.bottlePivot.position.set(0, 0, 0); w.bottlePivot.rotation.set(0, 0, 0);
      w.bottle.position.set(0, 0, 0); w.bottle.rotation.set(0, -0.18, 0);
      w.bottle.userData.setTrailSlide(0, 0);
      const c = V.cap;
      let twist = 0;
      for (let i = 0; i < c.ratchetClicks; i++) twist += c.ratchetRad * ease.outCubic(clamp((t - (c.ratchetStart + i * c.ratchetStep)) / 0.08));
      const lp = ease.inCubic(seg(t, c.liftStart, c.liftEnd));
      w.setCapPoseB(w.bottle, { lift: c.liftDist * lp, twist, tilt: [0.16 * lp, 0.1 * lp], offset: [0.10 * lp, 0, 0.04 * lp] });
      const wp = seg(t, c.liftStart - 0.06, 1.5);
      if (wp > 0) {
        w.wisp.group.visible = true; w.wisp.group.position.set(0.0, 1.96, 0.0);
        w.wisp.mat.uniforms.uProgress.value = wp; w.wisp.mat.uniforms.uOpacity.value = smoothstep(0, 0.25, wp) * 1.3;
      }
      w.tumbler.visible = false; w.blobs.blobBottle.visible = false;
      w.lights.frontFill.intensity = 1.8; w.lights.frontFill.position.set(1.2, 3.4, 1.4);
    } else if (t < 5.0) {
      // ---------- FULL-HEIGHT POUR ----------
      const cam = cameraAt(cams.v2_pour, t, 'inOutCubic');
      w.setCam(cam.pos, cam.target, cam.fov);
      const p = V.pour;
      const pour = setupPour(w, t, p, { hold: [-0.05, 3.10, 0.08], enterFrom: [-0.92, 3.78, 0.22], exitTo: [-1.08, 3.92, 0.26] });
      w.tumbler.visible = true; w.tumbler.position.set(GLASS_X, 0, 0);
      w.tumbler.userData.setFill(pour.level);
      w.bubbles.mesh.visible = true;
      w.bubbles.update(t, pour.level, { spawn: clamp(seg(t, p.streamIn + 0.1, p.streamIn + 0.5)), speed: 1.15 });
      w.blobs.blobGlass.visible = true; w.blobs.blobGlass.position.set(GLASS_X, 0.008, 0.06);
      w.blobs.blobBottle.visible = false;
      if (t > p.streamIn && t < p.streamOut + p.streamTail + 0.02) {
        const head = ease.outCubic(seg(t, p.streamIn, p.streamIn + p.streamHead));
        const tail = 1 - ease.inCubic(seg(t, p.streamOut, p.streamOut + p.streamTail));
        w.bottle.userData.mouthMarker.getWorldPosition(mouthW);
        w.bottle.getWorldQuaternion(qW); dirW.set(0, 1, 0).applyQuaternion(qW).normalize();
        const end = new THREE.Vector3(GLASS_X - 0.06, pour.level - 0.012, 0.02);
        if (tail > 0.03) {
          w.stream.update(mouthW, dirW, 0.16, end, { head, radius: 0.05, wobble: 1.1, time: t, tail });
          w.stream.updateSplash(end, head > 0.96 && tail > 0.35, t, pour.level, 8);
        } else { w.stream.hide(); w.stream.updateSplash(null, false, 0); }
        updateRipples(ripples, 1, GLASS_X - 0.06, pour.level, 0.02, t, 0.34);
      } else { w.stream.hide(); w.stream.updateSplash(null, false, 0); }
    } else if (t < 7.0) {
      // ---------- SLICE ECLIPSE ----------
      const cam = cameraAt(cams.v3_eclipse, t, 'inOutCubic');
      w.setCam(cam.pos, cam.target, cam.fov);
      w.tumbler.visible = true; w.tumbler.position.set(GLASS_X, 0, 0); w.tumbler.userData.setFill(0.70);
      w.bubbles.mesh.visible = true; w.bubbles.update(t, 0.70, { spawn: 0.9, speed: 0.8 });
      w.blobs.blobGlass.visible = true; w.blobs.blobGlass.position.set(GLASS_X, 0.008, 0.06);
      w.blobs.blobBottle.visible = false;
      setupEclipseSlice(w, t, V.slice, V.slowmo, ocAtLand);
    } else if (t < 10.0) {
      // ---------- THE HAND-OFF (static lens, sun sinks) ----------
      const cam = cameraAt(cams.v4_handoff, t, 'linear');
      w.setCam(cam.pos, cam.target, cam.fov);
      w.tumbler.visible = true; w.tumbler.position.set(GLASS_X, 0, 0); w.tumbler.userData.setFill(0.70);
      w.bubbles.mesh.visible = true; w.bubbles.update(t, 0.70, { spawn: 0.85, speed: 0.5 });
      w.blobs.blobGlass.visible = true; w.blobs.blobGlass.position.set(GLASS_X, 0.008, 0.06);
      w.slice.visible = true; w.slice.position.set(GLASS_X, LAND_Y, 0.03); w.slice.rotation.set(0, 0, 0.05);
      causticOp = 0.18 * smoothstep(7.6, 9.8, t);
    } else {
      // ---------- PACKSHOT (lower half) + ORLA lockup above ----------
      const cam = cameraAt(cams.v5_pack, t, 'inOutSine');
      w.setCam(cam.pos, cam.target, cam.fov);
      setupPackshot(w, V.packshot, t);
      causticOp = 0.14;
    }

    w.applyAtmosphere({ sunX, sunY, dusk, glow });
    w.causticMat.uniforms.uOpacity.value = causticOp;
    w.caustic.position.set(GLASS_X, 0.012, 0.34);
    w.cApi.grade.uTime.value = t;
  }

  function drawOverlay(ctx, t, W, H) {
    const c = copy.vertical;
    if (t >= c.endcard.on) { drawEndCard(ctx, W, H, t, c.endcard); return; }
    for (const line of c.lines) drawCopyLine(ctx, W, H, line, t, '9x16');
  }

  return { scene: w.scene, camera: w.camera, duration: dur, fps: 24, composer: w.composer, update, drawOverlay };
}
