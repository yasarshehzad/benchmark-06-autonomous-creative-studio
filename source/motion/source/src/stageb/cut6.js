import * as THREE from 'three';
import { clamp, lerp, seg, ease, smoothstep } from '../core.js';
import { createDuskWorld } from './world.js';
import { cameraAt, slowmoClock } from './config.js';
import { setupPour, setupEclipseSlice, updateRipples, GLASS_X, LAND_Y } from './shots.js';
import { drawCreamCard, apply2DGrade } from './textB.js';

export function createCut6B({ renderer, width, height, theme, copy, timeline }) {
  const C = timeline.cut6, cams = C.cameras, dur = C.duration;
  const w = createDuskWorld({ renderer, width, height, theme });
  const ocAtLand = slowmoClock(C.slice.land, C.slowmo).obj;
  const camLand = cameraAt(cams.c3_eclipse, C.slice.land, 'inOutCubic');
  const ALIGN = w.sunForPoint(camLand.pos, [GLASS_X, LAND_Y, 0.02], 0.02);

  const ripples = [];
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFD9A8'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 48), mat);
    m.rotation.x = -Math.PI / 2; m.renderOrder = 7; m.visible = false;
    w.scene.add(m); ripples.push(m);
  }
  const mouthW = new THREE.Vector3(), dirW = new THREE.Vector3(), qW = new THREE.Quaternion();
  const cardOn = copy.cut6.card.on;
  let lastT = 0;

  function update(tIn) {
    const t = clamp(tIn, 0, dur);
    if (t >= cardOn) { lastT = cardOn - 0.001; /* GL picture frozen under the opaque cream card */ }
    const tg = Math.min(t, cardOn - 0.0001);
    lastT = tg;

    let dusk, glow, sunY, causticOp = 0;
    if (tg < 0.8) { dusk = 0.0; glow = 0.62; sunY = 1.70; }
    else if (tg < 2.6) { dusk = lerp(0.01, 0.05, seg(tg, 0.8, 2.6)); glow = lerp(0.72, 0.88, seg(tg, 0.8, 2.6)); sunY = lerp(1.12, 1.86, seg(tg, 0.8, 2.6)); }
    else if (tg < 3.6) { dusk = lerp(0.05, 0.08, seg(tg, 2.6, 3.6)); glow = lerp(0.88, 1.0, seg(tg, 2.6, 3.6)); sunY = ALIGN.y; }
    else {
      const u = ease.inOutSine(seg(tg, 3.6, 4.4));
      dusk = lerp(0.08, 0.92, u); glow = lerp(1.0, 1.88, u); sunY = lerp(ALIGN.y, -3.3, u);
      causticOp = 0.26 * smoothstep(3.65, 4.35, tg);
    }

    w.hideAll(); w.bubbles.mesh.visible = false;
    for (const r of ripples) r.visible = false;

    if (tg < 0.8) {
      // ---------- 0.0–0.8 cap release ----------
      const cam = cameraAt(cams.c1_cap, tg, 'inOutCubic');
      w.setCam(cam.pos, cam.target, cam.fov);
      w.bottlePivot.position.set(0, 0, 0); w.bottlePivot.rotation.set(0, 0, 0);
      w.bottle.position.set(0, 0, 0); w.bottle.rotation.set(0, -0.16, 0);
      w.bottle.userData.setTrailSlide(0, 0);
      const c = C.cap;
      let twist = 0;
      for (let i = 0; i < c.ratchetClicks; i++) twist += c.ratchetRad * ease.outCubic(clamp((tg - (c.ratchetStart + i * c.ratchetStep)) / 0.06));
      const lp = ease.inCubic(seg(tg, c.liftStart, c.liftEnd));
      w.setCapPoseB(w.bottle, { lift: c.liftDist * lp, twist, tilt: [0.20 * lp, 0.12 * lp], offset: [0.14 * lp, 0, 0.05 * lp] });
      const wp = seg(tg, c.liftStart - 0.04, 0.8);
      if (wp > 0) {
        w.wisp.group.visible = true; w.wisp.group.position.set(0.0, 1.96, 0.0);
        w.wisp.mat.uniforms.uProgress.value = wp; w.wisp.mat.uniforms.uOpacity.value = smoothstep(0, 0.25, wp) * 0.8;
      }
      w.tumbler.visible = false; w.blobs.blobBottle.visible = false;
      w.lights.frontFill.intensity = 2.0; w.lights.frontFill.position.set(1.2, 3.4, 1.4);
    } else if (tg < 2.6) {
      // ---------- 0.8–2.6 backlit stream into the glass ----------
      const cam = cameraAt(cams.c2_pour, tg, 'inOutCubic');
      w.setCam(cam.pos, cam.target, cam.fov);
      const p = C.pour;
      const pour = setupPour(w, tg, p, { hold: [-0.05, 2.42, 0.08], enterFrom: [-0.85, 3.02, 0.22], exitTo: [-1.0, 3.15, 0.26] });
      w.tumbler.visible = true; w.tumbler.position.set(GLASS_X, 0, 0);
      w.tumbler.userData.setFill(pour.level);
      w.bubbles.mesh.visible = true;
      w.bubbles.update(tg, pour.level, { spawn: clamp(seg(tg, p.streamIn + 0.06, p.streamIn + 0.35)), speed: 1.3 });
      w.blobs.blobGlass.visible = true; w.blobs.blobGlass.position.set(GLASS_X, 0.008, 0.06);
      w.blobs.blobBottle.visible = false;
      if (tg > p.streamIn && tg < p.streamOut + p.streamTail + 0.02) {
        const head = ease.outCubic(seg(tg, p.streamIn, p.streamIn + p.streamHead));
        const tail = 1 - ease.inCubic(seg(tg, p.streamOut, p.streamOut + p.streamTail));
        w.bottle.userData.mouthMarker.getWorldPosition(mouthW);
        w.bottle.getWorldQuaternion(qW); dirW.set(0, 1, 0).applyQuaternion(qW).normalize();
        const end = new THREE.Vector3(GLASS_X - 0.06, pour.level - 0.012, 0.02);
        if (tail > 0.03) {
          w.stream.update(mouthW, dirW, 0.17, end, { head, radius: 0.048, wobble: 1.1, time: tg, tail });
          w.stream.updateSplash(end, head > 0.96 && tail > 0.35, tg, pour.level, 8);
        } else { w.stream.hide(); w.stream.updateSplash(null, false, 0); }
        updateRipples(ripples, 1, GLASS_X - 0.06, pour.level, 0.02, tg, 0.3);
      } else { w.stream.hide(); w.stream.updateSplash(null, false, 0); }
    } else if (tg < 3.6) {
      // ---------- 2.6–3.6 slice eclipse ----------
      const cam = cameraAt(cams.c3_eclipse, tg, 'inOutCubic');
      w.setCam(cam.pos, cam.target, cam.fov);
      w.bottlePivot.position.set(-0.52, 0, 0); w.bottlePivot.rotation.set(0, 0, 0);
      w.bottle.position.set(0, 0, 0); w.bottle.rotation.set(0, 0.22, 0);
      w.bottle.userData.capGroup.visible = false;
      w.tumbler.visible = true; w.tumbler.position.set(GLASS_X, 0, 0); w.tumbler.userData.setFill(0.70);
      w.bubbles.mesh.visible = true; w.bubbles.update(tg, 0.70, { spawn: 0.9, speed: 0.8 });
      w.blobs.blobGlass.visible = true; w.blobs.blobGlass.position.set(GLASS_X, 0.008, 0.06);
      w.blobs.blobBottle.visible = false;
      setupEclipseSlice(w, tg, C.slice, C.slowmo, ocAtLand);
    } else {
      // ---------- 3.6–4.4 sun dips, glass glows ----------
      const cam = cameraAt(cams.c4_sundip, tg, 'inOutSine');
      w.setCam(cam.pos, cam.target, cam.fov);
      w.bottlePivot.position.set(-0.52, 0, 0); w.bottlePivot.rotation.set(0, 0, 0);
      w.bottle.position.set(0, 0, 0); w.bottle.rotation.set(0, 0.22, 0);
      w.bottle.userData.capGroup.visible = false;
      w.tumbler.visible = true; w.tumbler.position.set(GLASS_X, 0, 0); w.tumbler.userData.setFill(0.70);
      w.bubbles.mesh.visible = true; w.bubbles.update(tg, 0.70, { spawn: 0.85, speed: 0.55 });
      w.blobs.blobGlass.visible = true; w.blobs.blobGlass.position.set(GLASS_X, 0.008, 0.06);
      w.blobs.blobBottle.visible = true; w.blobs.blobBottle.position.set(-0.52, 0.008, 0.05);
      w.slice.visible = true; w.slice.position.set(GLASS_X, LAND_Y, 0.03); w.slice.rotation.set(0, 0, 0.05);
    }

    w.applyAtmosphere({ sunX: ALIGN.x, sunY, dusk, glow });
    w.causticMat.uniforms.uOpacity.value = causticOp;
    w.caustic.position.set(GLASS_X, 0.012, 0.34);
    w.cApi.grade.uTime.value = tg;
  }

  function drawOverlay(ctx, t, W, H) {
    if (t >= cardOn) drawCreamCard(ctx, W, H, t, copy.cut6.card, Math.round(t * 24));
  }
  function drawPost2D(ctx, t, W, H) {
    if (t >= cardOn) apply2DGrade(ctx, W, H, Math.round(t * 24), { grain: 0.07, vignette: 0.16, vignetteColor: '#7A5A34' });
  }

  return { scene: w.scene, camera: w.camera, duration: dur, fps: 24, composer: w.composer, update, drawOverlay, drawPost2D };
}
