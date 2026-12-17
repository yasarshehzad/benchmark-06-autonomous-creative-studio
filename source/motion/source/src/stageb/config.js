// ORLA Stage B — runtime control loader (Stage C live controls).
// The player fetches ../control/theme.json, copy.json and timeline.json at boot, so
// Stage C can edit those files and re-render without touching code. Bundled snapshots
// (imported at build time) are only the fallback if a fetch fails.
import THEME_FALLBACK from '../../../control/theme.json';
import COPY_FALLBACK from '../../../control/copy.json';
import TIMELINE_FALLBACK from '../../../control/timeline.json';
import { clamp, lerp, ease } from '../core.js';

export async function loadControl() {
  const load = async (name) => {
    try {
      const r = await fetch(`../control/${name}?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      return j;
    } catch (e) {
      console.warn('[control] fetch failed for ' + name + ', using bundled snapshot', e?.message || e);
      return null;
    }
  };
  const [theme, copy, timeline] = await Promise.all([load('theme.json'), load('copy.json'), load('timeline.json')]);
  return {
    theme: theme || THEME_FALLBACK,
    copy: copy || COPY_FALLBACK,
    timeline: timeline || TIMELINE_FALLBACK,
    source: { theme: theme ? 'live' : 'fallback', copy: copy ? 'live' : 'fallback', timeline: timeline ? 'live' : 'fallback' },
  };
}

export function easeFn(name) {
  if (!name) return ease.inOutCubic;
  if (typeof name === 'function') return name;
  if (ease[name]) return ease[name];
  if (name === 'linear') return t => t;
  return ease.inOutCubic;
}

// Piecewise (smoothstep-eased) curve evaluation: [{t, v}, ...]
export function curveVal(curve, t) {
  if (!curve || !curve.length) return 0;
  if (t <= curve[0].t) return curve[0].v;
  const n = curve.length;
  if (t >= curve[n - 1].t) return curve[n - 1].v;
  for (let i = 0; i < n - 1; i++) {
    const a = curve[i], b = curve[i + 1];
    if (t <= b.t) {
      const u = clamp((t - a.t) / Math.max(1e-6, b.t - a.t));
      return lerp(a.v, b.v, u); // linear between control points (curves already dense)
    }
  }
  return curve[n - 1].v;
}

// Camera keyframes: [{t, pos, target, fov}] with the shot's easing between each pair.
export function cameraAt(keys, t, easeName = 'inOutCubic', local = null) {
  if (!keys || !keys.length) return { pos: [0, 1, 5], target: [0, 1, 0], fov: 35 };
  if (t <= keys[0].t) return { pos: [...keys[0].pos], target: [...keys[0].target], fov: keys[0].fov ?? 35 };
  const last = keys[keys.length - 1];
  if (t >= last.t) return { pos: [...last.pos], target: [...last.target], fov: last.fov ?? 35 };
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1];
  const u = clamp((t - a.t) / (b.t - a.t));
  const e = (local && typeof local === 'function') ? local(u) : easeFn(easeName)(u);
  return {
    pos: [lerp(a.pos[0], b.pos[0], e), lerp(a.pos[1], b.pos[1], e), lerp(a.pos[2], b.pos[2], e)],
    target: [lerp(a.target[0], b.target[0], e), lerp(a.target[1], b.target[1], e), lerp(a.target[2], b.target[2], e)],
    fov: lerp(a.fov ?? 35, b.fov ?? a.fov ?? 35, e),
  };
}

export function findShot(shots, t) {
  if (!shots || !shots.length) return null;
  for (const s of shots) if (t >= s.in && t < s.out) return s;
  return t < shots[0].in ? shots[0] : shots[shots.length - 1];
}

// Slow-motion clock: remap wall time -> object clock with a 0.5x window [start, end], 0.5 s lag accumulating.
export function slowmoClock(t, sm) {
  if (!sm || !sm.factor) return { obj: t, lag: 0 };
  const { start, end, factor } = sm;
  const lag = (1 - factor) * clamp(t - start, 0, end - start);
  return { obj: t - lag, lag };
}
