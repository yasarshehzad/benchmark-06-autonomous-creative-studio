import * as THREE from 'three';
import { clamp, lerp, seg, ease, smoothstep } from '../core.js';
import { createDuskWorld } from './world.js';
import { curveVal, cameraAt, findShot, slowmoClock, easeFn } from './config.js';
import { setupPour, setupEclipseSlice, setupPackshot, updateRipples, BOTTLE_X, GLASS_X, LAND_Y } from './shots.js';
import { drawCopyLine, drawEndCard, apply2DGrade } from './textB.js';

export function createHeroB({ renderer, width, height, theme, copy, timeline, mode = 'free' }) {
  const branded = mode === 'branded';
  const w = createDuskWorld({ renderer, width, height, theme });
  const hero = timeline.hero;
  const cams = hero.cameras;
  const shots = hero.shots;
  const dur = hero.duration;
  const sink = theme.sky.sunSink;
  const sl = hero.slice;
  const ocAtLand = slowmoClock(sl.land, hero.slowmo).obj;
  const camLand = cameraAt(cams.s6_eclipse, sl.land, 'inOutCubic');
  const SUN_ALIGN = w.sunForPoint(camLand.pos, [GLASS_X, LAND_Y, 0.02], 0.02);

  // expanding ripple rings on the tumbler surface
  const ripples = [];
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFD9A8'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 48), mat);
    m.rotation.x = -Math.PI / 2; m.renderOrder = 7; m.visible = false;
    w.scene.add(m); ripples.push(m);
  }

  const mouthW = new THREE.Vector3();
  const dirW = new THREE.Vector3();
  const qW = new THREE.Quaternion();

  function update(t) {
    t = clamp(t, 0, dur);
    const shot = findShot(shots, t);
    const w_ = w;

    // ---- atmosphere (continuous across shots; sun never resets)
    const dusk = curveVal(theme.duskCurve, t);
    const glow = curveVal(theme.liquid.glowCurve, t);
    let sunX = theme.sky.sunX ?? 0.62, sunY;
    let phase = 'pre';
    if (t < shots[5].in) {
      sunY = curveVal(theme.sky.sunYPath, t);
    } else if (t < sink.start) {
      sunX = SUN_ALIGN.x; sunY = SUN_ALIGN.y; phase = 'aligned';
    } else {
      sunX = SUN_ALIGN.x; phase = 'sink';
      const u = easeFn(sink.ease || 'inOutSine')(clamp((t - sink.start) / (sink.end - sink.start)));
      sunY = lerp(SUN_ALIGN.y, sink.toY, u);
    }

    w_.hideAll();
    w_.bubbles.mesh.visible = false;
    for (const r of ripples) r.visible = false;
    let causticOp = 0;

    // ======================= SHOT 1 — macro flutes + condensation =======================
    if (shot.id === 's1_flutes') {
      const cam = cameraAt(cams.s1_flutes, t, shot.ease);
      w_.setCam(cam.pos, cam.target, cam.fov);
      w_.bottlePivot.position.set(0, 0, 0); w_.bottlePivot.rotation.set(0, 0, 0);
      w_.bottle.position.set(0, 0, 0); w_.bottle.rotation.set(0, 0.62, 0);
      w_.setCapPoseB(w_.bottle, { lift: 0, twist: 0 });
      w_.bottle.userData.setTrailSlide(t, 0.06 + 0.86 * ease.inOutSine(seg(t, 0.05, 2.45)));
      const a = lerp(-1.0, 0.85, ease.inOutSine(seg(t, 0.0, 2.5)));
      const rake = w_.lights.rake;
      rake.intensity = 2.2;
      rake.position.set(Math.sin(a) * 3.4, 2.25, Math.cos(a) * 3.4 + 0.4);
      rake.target.position.set(0, 1.55, 0);
      w_.blobs.blobBottle.visible = false;
      w_.tumbler.visible = false;
    }
    // ======================= SHOT 2 — low-left arc reveal =======================
    else if (shot.id === 's2_reveal') {
      const cam = cameraAt(cams.s2_reveal, t, shot.ease);
      w_.setCam(cam.pos, cam.target, cam.fov);
      const u = seg(t, shot.in, shot.out - (shot.hold || 0));
      const [a, b] = hero.rotate.s2_turn;
      w_.bottlePivot.position.set(0, 0, 0); w_.bottlePivot.rotation.set(0, 0, 0);
      w_.bottle.position.set(0, 0, 0); w_.bottle.rotation.set(0, lerp(a, b, ease.inOutCubic(u)), 0);
      w_.setCapPoseB(w_.bottle, { lift: 0, twist: 0 });
      w_.bottle.userData.setTrailSlide(0, 0);
      w_.tumbler.visible = false;
      w_.blobs.blobBottle.position.set(0, 0.008, 0.06);
    }
    // ======================= SHOT 3 — cap macro: ratchet twist, beat, lift =======================
    else if (shot.id === 's3_cap') {
      const cam = cameraAt(cams.s3_cap, t, 'inOutSine');
      w_.setCam(cam.pos, cam.target, cam.fov);
      w_.bottlePivot.position.set(0, 0, 0); w_.bottlePivot.rotation.set(0, 0, 0);
      w_.bottle.position.set(0, 0, 0); w_.bottle.rotation.set(0, -0.16, 0);
      w_.bottle.userData.setTrailSlide(0, 0);
      const c = hero.cap;
      let twist = 0;
      for (let i = 0; i < c.ratchetClicks; i++) {
        twist += c.ratchetRad * ease.outCubic(clamp((t - (c.ratchetStart + i * c.ratchetStep)) / 0.075));
      }
      const lp = ease.inCubic(seg(t, c.liftStart, c.liftEnd));
      const lift = c.liftDist * lp;
      w_.setCapPoseB(w_.bottle, { lift, twist, tilt: [0.20 * lp, 0.12 * lp], offset: [0.06 * lp, 0, 0.03 * lp] });
      // vapour wisp
      const wp = seg(t, c.liftStart - 0.12, shot.out);
      if (wp > 0) {
        w_.wisp.group.visible = true;
        w_.wisp.group.position.set(0.0, 1.955 + 0.02, 0.0);
        w_.wisp.mat.uniforms.uProgress.value = wp;
        w_.wisp.mat.uniforms.uOpacity.value = smoothstep(0.0, 0.22, wp) * (1 - smoothstep(0.78, 1.0, wp)) * 0.9;
      }
      w_.tumbler.visible = false;
      w_.blobs.blobBottle.visible = false;
      w_.lights.frontFill.intensity = 1.8; w_.lights.frontFill.position.set(1.2, 3.4, 1.4);
    }
    // ======================= SHOT 4 — low glass-height pour =======================
    else if (shot.id === 's4_pour') {
      const cam = cameraAt(cams.s4_pour, t, shot.ease);
      w_.setCam(cam.pos, cam.target, cam.fov);
      const p = hero.pour;
      const pour = setupPour(w_, t, p, { hold: [-0.05, 2.10, 0.08], enterFrom: [-0.92, 2.78, 0.22], exitTo: [-1.08, 2.94, 0.26] });
      w_.tumbler.visible = true;
      w_.tumbler.position.set(GLASS_X, 0, 0);
      w_.tumbler.userData.setFill(pour.level);
      w_.bubbles.mesh.visible = true;
      w_.bubbles.update(t, pour.level, { spawn: clamp(seg(t, p.streamIn + 0.1, p.streamIn + 0.5)), speed: 1.1 });
      w_.blobs.blobGlass.visible = true; w_.blobs.blobGlass.position.set(GLASS_X, 0.008, 0.06);
      w_.blobs.blobBottle.visible = false;
      w_.capProp.visible = false;
      // stream
      if (t > p.streamIn && t < p.streamOut + p.streamTail + 0.02) {
        const head = ease.outCubic(seg(t, p.streamIn, p.streamIn + p.streamHead));
        const tail = 1 - ease.inCubic(seg(t, p.streamOut, p.streamOut + p.streamTail));
        w_.bottle.userData.mouthMarker.getWorldPosition(mouthW);
        w_.bottle.getWorldQuaternion(qW);
        dirW.set(0, 1, 0).applyQuaternion(qW).normalize();
        const end = new THREE.Vector3(GLASS_X - 0.07, pour.level - 0.012, 0.02);
        if (tail > 0.03) {
          w_.stream.update(mouthW, dirW, 0.20, end, { head, radius: 0.046, wobble: 1.0, time: t, tail });
          const active = head > 0.96 && tail > 0.35;
          w_.stream.updateSplash(end, active, t, pour.level, 8);
        } else { w_.stream.hide(); w_.stream.updateSplash(null, false, 0); }
        updateRipples(ripples, 1, GLASS_X - 0.07, pour.level, 0.02, t, 0.36);
      } else { w_.stream.hide(); w_.stream.updateSplash(null, false, 0); }
    }
    // ======================= SHOT 5 — macro inside the glass =======================
    else if (shot.id === 's5_inside') {
      const cam = cameraAt(cams.s5_inside, t, shot.ease);
      w_.setCam(cam.pos, cam.target, cam.fov);
      w_.bottlePivot.position.set(BOTTLE_X - 0.2, 0, 0); w_.bottlePivot.rotation.set(0, 0, 0);
      w_.bottle.position.set(0, 0, 0); w_.bottle.rotation.set(0, -0.35, 0);
      w_.bottle.userData.capGroup.visible = false;
      w_.tumbler.visible = true; w_.tumbler.position.set(GLASS_X, 0, 0);
      w_.tumbler.userData.setFill(0.70);
      w_.bubbles.mesh.visible = true; w_.bubbles.update(t, 0.70, { spawn: 1, speed: 1.25 });
      w_.blobs.blobGlass.visible = true; w_.blobs.blobGlass.position.set(GLASS_X, 0.008, 0.06);
      w_.blobs.blobBottle.visible = true; w_.blobs.blobBottle.position.set(BOTTLE_X - 0.2, 0.008, 0.05);
      updateRipples(ripples, 0.85, GLASS_X + 0.02, 0.70, 0.02, t, 0.34);
    }
    // ======================= SHOT 6 — slice eclipse (0.5x remap) =======================
    else if (shot.id === 's6_eclipse') {
      const cam = cameraAt(cams.s6_eclipse, t, shot.ease);
      w_.setCam(cam.pos, cam.target, cam.fov);
      w_.bottlePivot.position.set(BOTTLE_X, 0, 0); w_.bottlePivot.rotation.set(0, 0, 0);
      w_.bottle.position.set(0, 0, 0); w_.bottle.rotation.set(0, -0.10, 0);
      w_.bottle.userData.capGroup.visible = false;
      w_.tumbler.visible = true; w_.tumbler.position.set(GLASS_X, 0, 0);
      w_.tumbler.userData.setFill(0.70);
      w_.bubbles.mesh.visible = true; w_.bubbles.update(t, 0.70, { spawn: 0.9, speed: 0.8 });
      w_.blobs.blobGlass.visible = true; w_.blobs.blobGlass.position.set(GLASS_X, 0.008, 0.06);
      w_.blobs.blobBottle.visible = true; w_.blobs.blobBottle.position.set(BOTTLE_X, 0.008, 0.05);
      setupEclipseSlice(w_, t, sl, hero.slowmo, ocAtLand);
    }
    // ======================= SHOT 7 — the hand-off =======================
    else if (shot.id === 's7_handoff') {
      const cam = cameraAt(cams.s7_handoff, t, 'linear');
      w_.setCam(cam.pos, cam.target, cam.fov);
      w_.bottlePivot.position.set(BOTTLE_X, 0, 0); w_.bottlePivot.rotation.set(0, 0, 0);
      w_.bottle.position.set(0, 0, 0); w_.bottle.rotation.set(0, -0.10, 0);
      w_.bottle.userData.capGroup.visible = false;
      w_.tumbler.visible = true; w_.tumbler.position.set(GLASS_X, 0, 0);
      w_.tumbler.userData.setFill(0.70);
      w_.bubbles.mesh.visible = true; w_.bubbles.update(t, 0.70, { spawn: 0.85, speed: 0.5 });
      w_.blobs.blobGlass.visible = true; w_.blobs.blobGlass.position.set(GLASS_X, 0.008, 0.06);
      w_.blobs.blobBottle.visible = true; w_.blobs.blobBottle.position.set(BOTTLE_X, 0.008, 0.05);
      w_.slice.visible = true;
      w_.slice.position.set(GLASS_X, LAND_Y, 0.03);
      w_.slice.rotation.set(0, 0, 0.05);
      causticOp = 0.18 * smoothstep(19.7, 22.6, t);
    }
    // ======================= SHOT 8/9 — blue-hour packshot (+ end card) =======================
    else {
      const cam = cameraAt(cams.s8_packshot, t, 'inOutSine');
      w_.setCam(cam.pos, cam.target, cam.fov);
      setupPackshot(w_, hero.packshot, t);
      causticOp = 0.14;
    }

    // ---- atmosphere apply
    w_.applyAtmosphere({ sunX, sunY, dusk, glow });
    w_.causticMat.uniforms.uOpacity.value = causticOp;
    w_.caustic.position.set(GLASS_X, 0.012, 0.34);
    if (w_.cApi.grade.uFade) w_.cApi.grade.uFade.value = 0; // picture visible from frame 0
    w_.cApi.grade.uTime.value = t;
  }

  function drawOverlay(ctx, t, W, H) {
    if (!branded) return;
    const c = copy.hero;
    if (t >= c.endcard.on) { drawEndCard(ctx, W, H, t, c.endcard); return; }
    for (const line of c.lines) drawCopyLine(ctx, W, H, line, t, '16x9');
  }
  function drawPost2D(ctx, t, W, H) {
    if (branded && t >= copy.hero.endcard.on) {
      apply2DGrade(ctx, W, H, Math.round(t * 24), { grain: 0.065, vignette: 0.2, vignetteColor: '#030A18' });
    }
  }

  return { scene: w.scene, camera: w.camera, duration: dur, fps: 24, composer: w.composer, update, drawOverlay, drawPost2D };
}
