import { clamp, lerp, seg, ease } from '../core.js';
import { slowmoClock } from './config.js';

export const BOTTLE_X = -0.42;
export const GLASS_X = 0.62;
export const LAND_Y = 0.918 + 0.37 - 0.012; // slice centre when its bottom edge rests on the rim
export const PIVOT_Y = 1.66;                 // shoulder pivot in bottle-local space

const mix3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

// Air pour: bottle pivots near the shoulder, held in the air at upper-left, label turned away.
export function setupPour(w, t, p, { hold = [-0.05, 2.34, 0.08], enterFrom = [-0.98, 2.98, 0.22], exitTo = [-1.12, 3.12, 0.26], tiltHold = -2.25, tiltEnter = -2.60, tiltExit = -1.72 } = {}) {
  const enter = ease.outCubic(seg(t, p.enterStart, p.enterEnd));
  const exit = ease.inCubic(seg(t, p.exitStart, p.exitEnd));
  let pos = mix3(enterFrom, hold, enter);
  pos = mix3(pos, exitTo, exit);
  const rotZ = lerp(lerp(tiltEnter, tiltHold, enter), tiltExit, exit);
  const pivot = w.bottlePivot;
  pivot.position.set(pos[0], pos[1], pos[2]);
  pivot.rotation.set(0, 0, rotZ);
  w.bottle.position.set(0, -PIVOT_Y, 0);
  w.bottle.rotation.set(0, Math.PI + 0.12, 0); // label turned away — never sideways
  w.bottle.userData.capGroup.visible = false;
  pivot.updateMatrixWorld(true);

  // level rises with a damped settle overshoot under 3%
  const lin = seg(t, p.fillStart, p.fillEnd);
  let level = lerp(p.level0, p.level1, ease.inOutSine(lin));
  if (t > p.fillEnd) {
    const dt = t - p.fillEnd;
    level -= 0.022 * (p.level1 - p.level0) * Math.exp(-dt * 8.0) * Math.sin(dt * 16.0);
  }
  return { level, enter, exit, rotZ };
}

export function setupEclipseSlice(w, t, sl, slowmo, ocLand) {
  const ocNow = slowmoClock(t, slowmo).obj;
  const ocStart = slowmoClock(sl.fallStart, slowmo).obj;
  if (ocNow < ocStart - 1e-5) { w.slice.visible = false; return { p: 0 }; }
  w.slice.visible = true;
  const p = clamp((ocNow - ocStart) / Math.max(1e-4, ocLand - ocStart));
  const fall = ease.inQuad(p);
  let y = lerp(sl.dropFrom, LAND_Y, fall);
  if (t > sl.land) {
    const dt = t - sl.land;
    y = LAND_Y + (sl.bounceAmp ?? 0.035) * Math.exp(-dt * 9.0) * Math.abs(Math.sin(dt * 17.0));
  }
  const ey = ease.outCubic(p);
  w.slice.position.set(GLASS_X, y, 0.03);
  w.slice.rotation.set(lerp(0.18, 0.0, ey), lerp(0.95, 0.0, ey), lerp(-0.45, 0.05, ey));
  return { p };
}

export function setupPackshot(w, pk, t, { bubblesSpeed = 0.42 } = {}) {
  w.bottlePivot.position.set(pk.bottleX, 0, 0); w.bottlePivot.rotation.set(0, 0, 0);
  w.bottle.position.set(0, 0, 0); w.bottle.rotation.set(0, 0.02, 0);
  w.bottle.userData.capGroup.visible = false;
  w.capProp.visible = true;
  w.capProp.position.set(pk.capOnFloor[0], 0.027, pk.capOnFloor[2]);
  w.capProp.rotation.set(0, 0.55, 0);
  w.tumbler.visible = true; w.tumbler.position.set(pk.glassX, 0, 0);
  w.tumbler.userData.setFill(0.70);
  w.bubbles.mesh.visible = true; w.bubbles.update(t, 0.70, { spawn: 0.85, speed: bubblesSpeed });
  w.slice.visible = true; w.slice.position.set(pk.glassX, LAND_Y, 0.03); w.slice.rotation.set(0, 0, 0.05);
  w.blobs.blobBottle.visible = true; w.blobs.blobBottle.position.set(pk.bottleX, 0.008, 0.06);
  w.blobs.blobGlass.visible = true; w.blobs.blobGlass.position.set(pk.glassX, 0.008, 0.06);
  w.blobs.blobCap.visible = true; w.blobs.blobCap.position.set(pk.capOnFloor[0], 0.008, pk.capOnFloor[2]);
  w.stream.hide(); w.stream.updateSplash(null, false, 0);
  w.wisp.group.visible = false;
}

export function updateRipples(ripples, strength, cx, level, cz, t, period = 0.36) {
  for (let i = 0; i < ripples.length; i++) {
    const r = ripples[i];
    if (strength <= 0.01) { r.visible = false; continue; }
    const ph = ((t / period + i / ripples.length) % 1 + 1) % 1;
    const s = 0.045 + 0.24 * ph;
    r.visible = true;
    r.position.set(cx, level + 0.006, cz);
    r.scale.set(s, s, 1);
    r.material.opacity = strength * 0.5 * Math.pow(1 - ph, 1.6) * clamp(ph / 0.12, 0, 1);
  }
}
