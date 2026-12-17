import * as THREE from 'three';
import {
  PALETTE, clamp, lerp, seg, ease, smoothstep, windowE, makeCanvas, canvasTexture, makeEnvironment, createComposer,
  cameraTrack, setCamera, mulberry32, makeGradientCanvas,
} from '../core.js';
import { createBottle } from '../product.js';
import { createContactShadow, createGlowSprite } from '../props.js';
import { drawLockup, apply2DGrade, hexA } from '../overlay.js';

export const PROTO_C_META = { id: 'proto-c', title: 'Slow Bloom', duration: 6.5, fps: 24 };

export function createProtoC({ renderer, width, height }) {
  const W = width, H = height;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, W / H, 0.04, 80);
  scene.background = new THREE.Color('#03120E');
  scene.fog = new THREE.FogExp2('#041712', 0.055);

  const env = makeEnvironment(renderer, {
    top: '#03140F', mid: '#0B3B2C', bottom: '#010605', horizon: 0.56,
    strips: [
      { az: -62, el: 26, w: 8, h: 54, color: '#FFD39A', intensity: 1.35 },
      { az: 66, el: 20, w: 12, h: 50, color: '#FF9B4D', intensity: 1.05 },
      { az: 10, el: 58, w: 18, h: 14, color: '#CDEBDD', intensity: 0.4 },
    ],
    sun: { az: -30, el: 8, size: 0.10, color: '#FF8C3A', intensity: 1.0 },
    ground: { color: '#051510', edge: '#010403' },
  });
  scene.environment = env;

  // dark wet-stone slab / water plane
  const floorC = makeGradientCanvas(512, 512, [[0, '#0C2B21'], [0.5, '#06150F'], [1, '#020806']], { noise: 9, seed: 12 });
  const floorTex = canvasTexture(floorC, { anisotropy: 8 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshPhysicalMaterial({
    map: floorTex, color: new THREE.Color('#1B4A3A'), roughness: 0.16, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.08, envMapIntensity: 1.2,
  }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0; floor.receiveShadow = true; scene.add(floor);

  // faint horizon haze wall
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(40, 18), new THREE.MeshBasicMaterial({
    map: canvasTexture(makeGradientCanvas(512, 512, [[0, '#020B08'], [0.55, '#08251C'], [0.72, '#1B4A33'], [0.78, '#0A1F17'], [1, '#020806']], { noise: 5, seed: 4 })),
    fog: false,
  }));
  haze.position.set(0, 4.5, -10); scene.add(haze);

  // Lights — jewel-like amber rims against wet emerald shadow
  scene.add(new THREE.HemisphereLight('#3C7C68', '#04100B', 0.28));
  const key = new THREE.SpotLight('#FFD0A0', 62, 30, 0.55, 0.9, 2);
  key.position.set(-4.2, 6.2, 3.6); key.target.position.set(0, 1.0, 0.1); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = 1.5; key.shadow.camera.far = 20; key.shadow.bias = -0.0002; key.shadow.normalBias = 0.012;
  scene.add(key); scene.add(key.target);
  const rimR = new THREE.DirectionalLight('#FF8A3C', 0.85); rimR.position.set(4.4, 2.2, -3.4); rimR.target.position.set(0, 1.2, 0.1); scene.add(rimR); scene.add(rimR.target);
  const rimL = new THREE.DirectionalLight('#FFB56E', 0.6); rimL.position.set(-4.6, 1.8, -1.6); rimL.target.position.set(0, 1.2, 0.1); scene.add(rimL); scene.add(rimL.target);
  const frontFill = new THREE.DirectionalLight('#BFE0D2', 0.28); frontFill.position.set(0.8, 2.4, 6.0); scene.add(frontFill);
  const underGlow = new THREE.PointLight('#FF6A2A', 1.0, 7, 2); underGlow.position.set(0.9, 0.35, 0.9); scene.add(underGlow);

  const bottle = createBottle({ droplets: true });
  bottle.position.set(0, 0.0, 0.1);
  scene.add(bottle);
  const blob = createContactShadow({ width: 1.8, depth: 1.55, opacity: 0.75, color: '#010604' });
  blob.position.set(0.08, 0.004, 0.15); scene.add(blob);

  // floating bokeh orbs (slow rising "bloom")
  const orbCount = 46;
  const orbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FF9A45'), transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const orbs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), orbMat, orbCount);
  orbs.frustumCulled = false; scene.add(orbs);
  const orbData = [];
  { const rand = mulberry32(915);
    for (let i = 0; i < orbCount; i++) {
      const a = rand() * Math.PI * 2, rad = 0.45 + rand() * 1.9;
      orbData.push({ x: Math.cos(a) * rad, z: Math.sin(a) * rad * 0.75, y0: rand(), speed: 0.045 + rand() * 0.08, size: 0.012 + Math.pow(rand(), 2.2) * 0.045, ph: rand() * 6.28, color: rand() });
    } }
  const dummy = new THREE.Object3D();
  const cA = new THREE.Color('#FFB24F'), cB = new THREE.Color('#FF5A1F'), cTmp = new THREE.Color();

  const cApi = createComposer(renderer, scene, camera, W, H, {
    dof: { focus: 3.8, aperture: 0.011, maxblur: 0.011 },
    bloom: { strength: 0.22, radius: 0.58, threshold: 1.05 },
    grade: { uGrain: 0.044, uVignette: 0.46, uChroma: 0.003, uSaturation: 1.1, uContrast: 1.07, uTemp: 0.06, uVignetteStart: 0.30 },
  });

  const CUT_BLOOM = 2.2, CUT_HERO = 4.65, DUR = PROTO_C_META.duration;
  function setCam(pos, target, fov) {
    setCamera(camera, pos, target, fov);
    const dx = camera.position.x - target[0], dy = camera.position.y - target[1], dz = camera.position.z - target[2];
    cApi.setFocus(Math.hypot(dx, dy, dz));
  }

  function update(t) {
    renderer.toneMappingExposure = 0.92;
    const g = cApi.grade;
    g.uTime.value = t; g.uFade.value = 1 - ease.outCubic(seg(t, 0, 0.35)); g.uFadeColor.value.set(0.004, 0.012, 0.008);
    g.uFlash.value = 0;
    // rising orbs
    for (let i = 0; i < orbCount; i++) {
      const o = orbData[i];
      const y = 0.15 + ((o.y0 + t * o.speed) % 1) * 3.2;
      dummy.position.set(o.x + Math.sin(t * 0.55 + o.ph) * 0.10, y, o.z + Math.cos(t * 0.45 + o.ph) * 0.08);
      const s = o.size * (o.y0 > 0.92 ? 1 : 1);
      dummy.scale.set(s, s, s); dummy.updateMatrix(); orbs.setMatrixAt(i, dummy.matrix);
      cTmp.copy(cA).lerp(cB, o.color); orbs.setColorAt(i, cTmp);
    }
    orbs.instanceMatrix.needsUpdate = true; if (orbs.instanceColor) orbs.instanceColor.needsUpdate = true;

    if (t < CUT_BLOOM) {
      // SHOT 1 — macro rack along fluted glass, pulling back to reveal the bottle
      const u = ease.inOutCubic(seg(t, 0, CUT_BLOOM));
      const pos = [lerp(0.92, -0.34, u), lerp(1.62, 1.22, u), lerp(1.62, 4.55, u)];
      pos[0] += Math.sin(t * 1.4) * 0.01; pos[1] += Math.sin(t * 1.1 + 1) * 0.008;
      const target = [lerp(0.08, 0.0, u), lerp(1.45, 1.16, u), lerp(0.08, 0.1, u)];
      setCam(pos, target, lerp(27.5, 31.5, u));
      cApi.setAperture(0.013); cApi.setMaxBlur(0.011);
      bottle.position.set(0, 0, 0.1);
      bottle.rotation.set(0, lerp(0.72, 0.06, ease.inOutCubic(seg(t, 0.15, 1.9))), 0);
    } else if (t < CUT_HERO) {
      // SHOT 2 — low macro on the bottle foot while a golden aperitivo bloom opens in the wet stone
      const st = t - CUT_BLOOM;
      const pos = [lerp(0.55, 0.16, ease.inOutSine(seg(st, 0, CUT_HERO - CUT_BLOOM))), lerp(0.52, 0.66, ease.inOutSine(seg(st, 0, CUT_HERO - CUT_BLOOM))), lerp(3.32, 2.92, ease.inOutSine(seg(st, 0, CUT_HERO - CUT_BLOOM)))];
      setCam(pos, [0.0, 1.02, 0.1], 28.5);
      cApi.setAperture(0.010); cApi.setMaxBlur(0.011);
      bottle.position.set(0, 0, 0.1); bottle.rotation.set(0, -0.04, 0);
    } else {
      // SHOT 3 — wide low-angle brand still with drifting bokeh
      const st = t - CUT_HERO;
      const u = ease.inOutSine(seg(st, 0, DUR - CUT_HERO));
      setCam([lerp(-2.85, -2.15, u), 1.22, lerp(4.95, 4.65, u)], [0.02, 1.24, 0.1], 31.5);
      cApi.setAperture(0.0085); cApi.setMaxBlur(0.010);
      bottle.position.set(0, 0, 0.1); bottle.rotation.set(0, lerp(-0.14, -0.02, u), 0);
    }
  }

  // 2D golden bloom layered in front of the wet stone (screen blend) during shot 2
  function drawBloom(ctx, t, W, H) {
    const a = windowE(t, CUT_BLOOM - 0.04, CUT_BLOOM + 0.08, CUT_HERO - 0.10, CUT_HERO + 0.02, ease.outCubic, ease.inCubic);
    if (a <= 0.001) return;
    const st = t - CUT_BLOOM;
    const p = ease.outCubic(seg(t, CUT_BLOOM + 0.03, CUT_BLOOM + 1.55));
    const cx = W * 0.565, cy = H * 0.705;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const baseR = H * (0.035 + 0.33 * p);
    const rand = mulberry32(311);
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + st * 0.45 + (rand() - 0.5) * 0.35;
      const rr = baseR * (0.20 + 0.52 * ((i * 7) % 13) / 13);
      const ox = Math.cos(ang) * rr * (1 + 0.25 * Math.sin(st * 0.9 + i));
      const oy = Math.sin(ang) * rr * 0.42;
      const rad = baseR * (0.50 + 0.34 * Math.sin(i * 2.3 + 0.5));
      const grad = ctx.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, Math.max(1, rad));
      const warm = i % 3 === 0 ? '255,205,120' : i % 3 === 1 ? '255,132,48' : '255,86,24';
      grad.addColorStop(0, `rgba(${warm},${0.115 * a})`);
      grad.addColorStop(0.45, `rgba(${warm},${0.055 * a})`);
      grad.addColorStop(1, `rgba(${warm},0)`);
      ctx.fillStyle = grad; ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, rad, rad * 0.56, ang, 0, Math.PI * 2); ctx.fill();
    }
    // bright heart
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, H * 0.16 * p + 1);
    core.addColorStop(0, `rgba(255,236,190,${0.40 * a})`); core.addColorStop(0.35, `rgba(255,160,70,${0.22 * a})`); core.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = core; ctx.beginPath(); ctx.ellipse(cx, cy, H * 0.16 * p + 1, H * 0.09 * p + 1, 0, 0, Math.PI * 2); ctx.fill();
    // expanding ripple rings on the wet stone
    ctx.globalCompositeOperation = 'screen';
    for (let k = 0; k < 3; k++) {
      const rt = ((st * 0.42 + k * 0.33) % 1);
      const rr = H * (0.06 + 0.38 * rt);
      ctx.strokeStyle = `rgba(255,185,105,${0.30 * a * (1 - rt)})`; ctx.lineWidth = Math.max(1.2, H * 0.004 * (1 - rt * 0.6));
      ctx.beginPath(); ctx.ellipse(cx, cy + H * 0.02, rr, rr * 0.30, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function drawOverlay(ctx, t, W, H) {
    drawBloom(ctx, t, W, H);
    if (t < 5.05) return;
    const wordA = ease.outCubic(seg(t, 5.08, 5.52));
    const markA = ease.outCubic(seg(t, 5.04, 5.42));
    const markS = lerp(0.7, 1, ease.outBackSoft(seg(t, 5.04, 5.46)));
    const ruleS = ease.outCubic(seg(t, 5.28, 5.66));
    const subA = ease.outCubic(seg(t, 5.34, 5.72));
    ctx.save();
    drawLockup(ctx, W, H, {
      cx: W * 0.065, baselineY: H * 0.845, align: 'left', size: H * 0.105,
      color: '#F4E9D6', accent: '#FF9A45', ruleColor: '#F4E9D6',
      mark: true, markAlpha: markA, markScale: markS,
      wordAlpha: wordA, wordShiftY: (1 - wordA) * 14,
      ruleScale: ruleS, ruleAlpha: 0.9, subAlpha: subA, subShiftY: (1 - subA) * 8, subColorOverride: '#EADFCB',
      tracking: 0.06,
    });
    ctx.restore();
  }

  return {
    meta: PROTO_C_META, scene, camera, duration: PROTO_C_META.duration, fps: PROTO_C_META.fps,
    composer: cApi.composer, update, drawOverlay,
    _debug: { bottle, cApi },
  };
}
