import * as THREE from 'three';
import { makeCanvas, canvasTexture, clamp, setCamera, createComposer } from '../core.js';
import {
  makeSkyDome, skyStopsDay, skyStopsDusk, setSkyDusk, makeSunDisc, makeStoneFloor, makeDuskEnvironment, setSkyDusk as _sd,
} from './materials.js';
import {
  createBottleB, createCapPropB, createTumblerB, createBubblesB, createSliceB, PourStreamB, createWisp, setCapPoseB, TUMBLER_B,
} from './productB.js';

function makeBlobTex() {
  const c = makeCanvas(256, 256); const g = c.getContext('2d');
  const rg = g.createRadialGradient(128, 128, 4, 128, 128, 126);
  rg.addColorStop(0, 'rgba(0,0,0,0.92)'); rg.addColorStop(0.4, 'rgba(0,0,0,0.55)'); rg.addColorStop(0.75, 'rgba(0,0,0,0.14)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
  return canvasTexture(c, { srgb: false });
}
function makeBlobShadow(w, d) {
  const mat = new THREE.MeshBasicMaterial({ map: makeBlobTex(), transparent: true, opacity: 0.62, depthWrite: false, color: new THREE.Color('#02040A') });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2; m.position.y = 0.008; m.renderOrder = 1;
  // since map alpha comes from luminance? CanvasTexture has alpha in RGBA; MeshBasicMaterial uses map.rgb * color with map alpha.
  return m;
}

export function createDuskWorld({ renderer, width, height, theme }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 260);

  // ---- Sky + sun + environment
  const dbg = new URLSearchParams(location.search).get('debug') || '';
  const sky = makeSkyDome(theme);
  if (!dbg.includes('nosky')) scene.add(sky.mesh);
  const dayStops = skyStopsDay(theme);
  const duskStops = skyStopsDusk(theme);
  const sunZ = theme.sky.sunZ ?? -16;
  const sunX = theme.sky.sunX ?? 0.62;
  const sun = makeSunDisc(theme, theme.sky.sunRadius ?? 1.75);
  sun.position.set(sunX, 1.4, sunZ);
  scene.add(sun);

  const env = makeDuskEnvironment(renderer, theme);
  scene.environment = env;
  scene.background = new THREE.Color('#070D18');

  // ---- Floor
  const floor = makeStoneFloor(theme);
  scene.add(floor);

  // ---- Lights: low amber sun-back key, cool sky fill, two thin rim strips
  const hemi = new THREE.HemisphereLight(new THREE.Color('#3A5E9C'), new THREE.Color('#06090F'), 0.4);
  scene.add(hemi);
  const sunKey = new THREE.DirectionalLight(new THREE.Color('#F5A23A'), 0.8);
  sunKey.position.set(0.62, 2.4, -10); sunKey.target.position.set(0, 1.0, 0);
  scene.add(sunKey); scene.add(sunKey.target);
  const sunRim = new THREE.DirectionalLight(new THREE.Color('#FFE7C2'), 0.35);
  sunRim.position.set(0.2, 3.2, -8); sunRim.target.position.set(0, 1.1, 0);
  scene.add(sunRim); scene.add(sunRim.target);
  const coolFill = new THREE.DirectionalLight(new THREE.Color('#5A82CC'), 0.45);
  coolFill.position.set(-4.2, 3.4, 5.2); coolFill.target.position.set(0, 1.0, 0);
  scene.add(coolFill); scene.add(coolFill.target);
  const stripL = new THREE.DirectionalLight(new THREE.Color('#FFF1DC'), 0.34);
  stripL.position.set(-3.6, 2.8, -1.6); stripL.target.position.set(0, 1.2, 0);
  scene.add(stripL); scene.add(stripL.target);
  const stripR = new THREE.DirectionalLight(new THREE.Color('#FFD9AE'), 0.24);
  stripR.position.set(3.8, 2.6, -2.2); stripR.target.position.set(0, 1.1, 0);
  scene.add(stripR); scene.add(stripR.target);
  // Raking strip light (animated in macro flutes shot)
  const rake = new THREE.DirectionalLight(new THREE.Color('#FFF4E2'), 0.0);
  rake.position.set(-3, 2.2, 2.2); rake.target.position.set(0, 1.55, 0);
  scene.add(rake); scene.add(rake.target);
  const frontKey = new THREE.DirectionalLight(new THREE.Color('#FFE9D4'), 0.45);
  frontKey.position.set(-3.0, 3.2, 6.2); frontKey.target.position.set(0, 1.2, 0);
  scene.add(frontKey); scene.add(frontKey.target);
  const frontFill = new THREE.PointLight(new THREE.Color('#FFE0BC'), 0, 12, 2);
  scene.add(frontFill);

  // ---- Products
  const bottlePivot = new THREE.Group(); bottlePivot.name = 'bottlePivot';
  scene.add(bottlePivot);
  const bottle = createBottleB(theme);
  bottlePivot.add(bottle);
  const capProp = createCapPropB(bottle);
  capProp.visible = false; scene.add(capProp);

  const tumbler = createTumblerB(theme);
  scene.add(tumbler);
  const bubbles = createBubblesB({});
  tumbler.add(bubbles.mesh);

  const slice = createSliceB({ radius: 0.37, thickness: 0.075 });
  scene.add(slice);

  const stream = new PourStreamB(theme);
  scene.add(stream.mesh);
  const splashGroup = new THREE.Group(); scene.add(splashGroup);
  stream.splashGroup = splashGroup;

  const wisp = createWisp();
  wisp.group.visible = false;
  scene.add(wisp.group);

  // soft contact shadows + floor caustic
  const blobBottle = makeBlobShadow(1.5, 1.35);
  const blobGlass = makeBlobShadow(1.3, 1.2);
  const blobCap = makeBlobShadow(0.62, 0.58);
  scene.add(blobBottle, blobGlass, blobCap);
  const causticMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uOpacity: { value: 0.0 }, uColor: { value: new THREE.Color('#FF8A3A') } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec2 vUv; uniform float uOpacity; uniform vec3 uColor;
      void main(){ vec2 p = (vUv - 0.5) * 2.0; float d = length(p * vec2(1.0, 1.35)); float g = pow(max(0.0, 1.0 - d), 2.4);
        float streak = 0.72 + 0.28 * sin(p.x * 9.0 + 1.2); gl_FragColor = vec4(uColor * g * streak * uOpacity, g * streak * uOpacity); }`,
  });
  const caustic = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.1), causticMat);
  caustic.rotation.x = -Math.PI / 2; caustic.position.set(0.62, 0.012, 0.30); caustic.renderOrder = 2;
  scene.add(caustic);

  // ---- Composer (ACES via OutputPass; bloom above threshold 1.1; grain/vignette; no chroma)
  const cApi = createComposer(renderer, scene, camera, width, height, {
    bloom: { strength: theme.bloom.strength, radius: theme.bloom.radius, threshold: theme.bloom.threshold },
    grade: {
      uGrain: theme.grain ?? 0.024, uVignette: theme.vignette ?? 0.22, uVignetteStart: 0.52, uChroma: 0.0,
      uSaturation: 1.05, uContrast: 1.03, uTemp: 0.0, uFade: 0, uFlash: 0,
    },
  });

  if (dbg.includes('nobloom') && cApi.bloomPass) cApi.bloomPass.enabled = false;
  const state = { dusk: 0, glow: 1, sunY: 1.4 };

  function applyAtmosphere({ sunX: sx, sunY, dusk, glow, sunIntensity, sunScale, bloomBoost = 1 }) {
    if (sx !== undefined) sun.position.x = sx;
    if (sunY !== undefined) { sun.position.y = sunY; state.sunY = sunY; }
    sun.position.z = sunZ;
    if (dusk !== undefined) {
      state.dusk = dusk;
      setSkyDusk(sky.mat, dayStops, duskStops, dusk);
      if (dbg.includes('printsky')) { console.log('SKYSTOPS', JSON.stringify(sky.mat.uniforms.uStops.value.map(v => [v.x, +v.y.toFixed(3), +v.z.toFixed(3), +v.w.toFixed(3)])), 'dusk', dusk); }
      // sun dims slightly into blue hour, halo cools
      const si = (sunIntensity ?? theme.sky.sunIntensity ?? 2.4) * (1 - 0.18 * dusk);
      sun.userData.mat.uniforms.uIntensity.value = si;
      sun.userData.haloMat.uniforms.uIntensity.value = 0.10 * (1 - 0.5 * dusk);
      // cool fill strengthens slightly as dusk rises so shadows stay cool & legible
      coolFill.intensity = 0.45 + 0.16 * dusk;
      hemi.intensity = 0.4 - 0.05 * dusk;
      const dir = new THREE.Vector3((sx ?? sunX) - 0.0, state.sunY * 0.12 + 0.05, sunZ).normalize();
      sky.mat.uniforms.uSunDir.value.copy(dir);
    }
    if (glow !== undefined) {
      state.glow = glow;
      bottle.userData.mats.liquid.userData.u.uGlow.value = glow;
      tumbler.userData.liquidMat.userData.u.uGlow.value = glow;
      stream.material.emissiveIntensity = 0.16 + 0.12 * glow;
    }
    if (sunScale !== undefined) sun.scale.setScalar(sunScale);
    if (cApi.bloomPass) cApi.bloomPass.strength = theme.bloom.strength * bloomBoost;
  }

  function setCam(pos, target, fov) {
    setCamera(camera, pos, target, fov);
    camera.updateMatrixWorld(true);
  }

  // Ray-cast a point at z=0 (slice centre) to the sun plane z=sunZ → sun world x,y
  function sunForPoint(camPos, point, pz = 0.0) {
    const s = (sunZ - camPos[2]) / (pz - camPos[2]);
    return { x: camPos[0] + (point[0] - camPos[0]) * s, y: camPos[1] + (point[1] - camPos[1]) * s };
  }

  // Reset transient props before configuring a shot
  function hideAll() {
    capProp.visible = false; slice.visible = false; stream.hide(); stream.updateSplash(null, false, 0);
    wisp.group.visible = false; causticMat.uniforms.uOpacity.value = 0;
    blobCap.visible = false; blobGlass.visible = false; blobBottle.visible = true;
    rake.intensity = 0; frontFill.intensity = 0;
    bottle.userData.capGroup.visible = true;
  }

  return {
    scene, camera, composer: cApi.composer, cApi, sky, sun, floor, sunZ, sunX, env, lights: { hemi, sunKey, sunRim, coolFill, stripL, stripR, rake, frontFill, frontKey },
    bottlePivot, bottle, capProp, tumbler, bubbles, slice, stream, splashGroup, wisp, blobs: { blobBottle, blobGlass, blobCap }, caustic, causticMat,
    state, applyAtmosphere, setCam, sunForPoint, hideAll, TUMBLER_B, setCapPoseB,
  };
}
