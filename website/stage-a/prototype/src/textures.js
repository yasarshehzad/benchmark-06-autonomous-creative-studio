import * as THREE from 'three';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function hexToRgb(hex) {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function rgba([r, g, b], a = 1) {
  return `rgba(${r},${g},${b},${a})`;
}

function tex(c, { srgb = true, repeat = null, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

/** Small glazed ceramic tiles with per-tile tonal variation and warm grout. */
export function makeTileTexture({
  size = 512,
  cols = 8,
  rows = 8,
  base = '#2EA7AC',
  alt = '#1B9098',
  grout = '#EEDFC7',
  seed = 3,
  variation = 0.06,
  groutPx = 5,
} = {}) {
  const [c, ctx] = canvas(size, size);
  const rand = mulberry32(seed);
  const [br, bg, bb] = hexToRgb(base);
  const [ar, ag, ab] = hexToRgb(alt);
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, size, size);
  const tw = size / cols;
  const th = size / rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const m = rand();
      const mix = rand() * 0.55 + (m > 0.82 ? 0.35 : 0);
      const r = Math.round(br + (ar - br) * mix + (rand() - 0.5) * 26);
      const g = Math.round(bg + (ag - bg) * mix + (rand() - 0.5) * 22);
      const b = Math.round(bb + (ab - bb) * mix + (rand() - 0.5) * 22);
      const px = x * tw + groutPx / 2;
      const py = y * th + groutPx / 2;
      const pw = tw - groutPx;
      const ph = th - groutPx;
      const grad = ctx.createLinearGradient(px, py, px + pw, py + ph);
      grad.addColorStop(0, `rgb(${Math.min(255, r + 14)},${Math.min(255, g + 14)},${Math.min(255, b + 12)})`);
      grad.addColorStop(0.55, `rgb(${r},${g},${b})`);
      grad.addColorStop(1, `rgb(${Math.max(0, r - 16)},${Math.max(0, g - 14)},${Math.max(0, b - 12)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(px, py, pw, ph);
      // a soft glaze gleam in the top-left of some tiles
      if (rand() > 0.45) {
        const gl = ctx.createLinearGradient(px, py, px + pw * 0.7, py + ph * 0.55);
        gl.addColorStop(0, 'rgba(255,255,255,0.18)');
        gl.addColorStop(0.5, 'rgba(255,255,255,0)');
        ctx.fillStyle = gl;
        ctx.fillRect(px, py, pw * 0.8, ph * 0.8);
      }
      if (rand() < 0.13 * variation * 20) {
        ctx.fillStyle = 'rgba(255,235,205,0.12)';
        ctx.fillRect(px, py, pw, ph);
      }
    }
  }
  // soften grout slightly with an overall grain
  const g2 = ctx.createLinearGradient(0, 0, size, size);
  g2.addColorStop(0, 'rgba(255,255,255,0.03)');
  g2.addColorStop(1, 'rgba(0,40,40,0.05)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, size, size);
  return c;
}

export function tileTexture(opts = {}) {
  const c = makeTileTexture(opts);
  return tex(c, { repeat: opts.repeat || null, aniso: 8 });
}

/** Warm terrazzo deck with expansion joints. 1 tile = 4m. */
export function deckTexture(repeat = [14, 14]) {
  const size = 512;
  const [c, ctx] = canvas(size, size);
  const rand = mulberry32(119);
  ctx.fillStyle = '#E9D4B0';
  ctx.fillRect(0, 0, size, size);
  const chips = ['#F7E9D0', '#D9BD96', '#F4B79D', '#2E9FA3', '#F6C78A', '#B8D3CB', '#FFF4E2'];
  for (let i = 0; i < 480; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 2 + rand() * 8;
    const h = 2 + rand() * 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI);
    ctx.globalAlpha = 0.18 + rand() * 0.32;
    ctx.fillStyle = chips[Math.floor(rand() * chips.length)];
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
  // expansion joints at 4m intervals
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(112,86,58,0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 1.5);
  ctx.lineTo(size, 1.5);
  ctx.moveTo(1.5, 0);
  ctx.lineTo(1.5, size);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,250,238,0.26)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.lineTo(size, 5);
  ctx.moveTo(5, 0);
  ctx.lineTo(5, size);
  ctx.stroke();
  return tex(c, { repeat, aniso: 8 });
}

/** Plaster with gentle tonal bloom for the pavilion. */
export function plasterTexture(base = '#F3E3C6', repeat = [2, 1]) {
  const size = 256;
  const [c, ctx] = canvas(size, size);
  const rand = mulberry32(77);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 20 + rand() * 70;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const warm = rand() > 0.5;
    g.addColorStop(0, warm ? 'rgba(255,247,230,0.12)' : 'rgba(150,104,66,0.08)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return tex(c, { repeat, aniso: 4 });
}

/** Woven stripe pattern for the Towel Song banners. */
export function towelTexture(stops, seed = 1, repeat = [1, 1]) {
  const [c, ctx] = canvas(256, 1024);
  const rand = mulberry32(seed);
  const total = stops.reduce((s, [, w]) => s + w, 0);
  let y = 0;
  for (const [color, w] of stops) {
    const h = (w / total) * 1024;
    const [r, g, b] = hexToRgb(color);
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, rgba([Math.min(255, r + 8), Math.min(255, g + 8), Math.min(255, b + 6)]));
    grad.addColorStop(0.5, rgba([r, g, b]));
    grad.addColorStop(1, rgba([Math.max(0, r - 10), Math.max(0, g - 10), Math.max(0, b - 8)]));
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, 256, h + 0.5);
    // woven cross-lines
    ctx.globalAlpha = 0.09;
    ctx.strokeStyle = '#fff7e6';
    ctx.lineWidth = 1;
    for (let x = 4; x < 256; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + h);
      ctx.stroke();
    }
    ctx.strokeStyle = '#0a2f32';
    for (let yy = y + 3; yy < y + h; yy += 6) {
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.lineTo(256, yy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    y += h;
  }
  // tiny thread flecks
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,246,230,0.08)' : 'rgba(10,40,40,0.07)';
    ctx.fillRect(rand() * 256, rand() * 1024, 2 + rand() * 10, 1.5);
  }
  // fringe zone
  ctx.fillStyle = 'rgba(255,243,224,0.18)';
  for (let x = 0; x < 256; x += 6) ctx.fillRect(x + 2, 1010, 2, 14);
  return tex(c, { repeat, aniso: 4 });
}

/** Sign board on the pavilion. Call after the Bricolage font has loaded. */
export function signTexture() {
  const [c, ctx] = canvas(2048, 384);
  ctx.fillStyle = '#FF5A3C';
  ctx.fillRect(0, 0, 2048, 384);
  // painted border
  ctx.strokeStyle = 'rgba(255,241,214,0.55)';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 2000, 336);
  ctx.fillStyle = '#FFF1D6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 252px "Bricolage Grotesque", "Helvetica Neue", Arial, sans-serif';
  // letter-spaced wordmark
  const text = 'DEEP END';
  const tracking = 14;
  let total = 0;
  for (const ch of text) total += ctx.measureText(ch).width + tracking;
  total -= tracking;
  let x = (2048 - total) / 2;
  for (const ch of text) {
    const w = ctx.measureText(ch).width;
    ctx.fillText(ch, x + w / 2, 208);
    x += w + tracking;
  }
  return tex(c, { aniso: 8 });
}

/** Iridescent glass for the Heat Index lenses. */
export function glassTexture(seed = 1) {
  const size = 256;
  const [c, ctx] = canvas(size, size);
  const palettes = [
    ['#125A78', '#28B7BE', '#FFD3A1', '#FF7A55', '#FFE8B8'],
    ['#0E7C8C', '#7BD8CE', '#FFF0CB', '#2AA6AD', '#154D6C'],
    ['#FF7B5C', '#FFC28C', '#FFF4D8', '#2AB3B7', '#0B6178'],
    ['#1B6C86', '#58C8C7', '#FFE4B5', '#FF8A65', '#FFE9C7'],
  ];
  const pal = palettes[seed % palettes.length];
  const g = ctx.createLinearGradient(0, size, size, 0);
  g.addColorStop(0, pal[0]);
  g.addColorStop(0.32, pal[1]);
  g.addColorStop(0.58, pal[2]);
  g.addColorStop(0.82, pal[3]);
  g.addColorStop(1, pal[4]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const h = ctx.createRadialGradient(86, 78, 2, 86, 78, 74);
  h.addColorStop(0, 'rgba(255,255,255,0.95)');
  h.addColorStop(0.3, 'rgba(255,248,225,0.45)');
  h.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = h;
  ctx.fillRect(0, 0, size, size);
  const d = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.26, size * 0.5, size * 0.5, size * 0.55);
  d.addColorStop(0, 'rgba(0,30,40,0)');
  d.addColorStop(1, 'rgba(0,30,40,0.35)');
  ctx.fillStyle = d;
  ctx.fillRect(0, 0, size, size);
  return tex(c, { aniso: 4 });
}

/** Equirectangular afternoon used for the PBR environment. */
export function envTexture() {
  const [c, ctx] = canvas(1024, 512);
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, '#0D657A');
  sky.addColorStop(0.55, '#3FB4B6');
  sky.addColorStop(0.85, '#FFB685');
  sky.addColorStop(1, '#FF8460');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 304);
  const ground = ctx.createLinearGradient(0, 300, 0, 512);
  ground.addColorStop(0, '#F4D7B0');
  ground.addColorStop(1, '#C28F6F');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 304, 1024, 208);
  // sun
  const sx = 760;
  const sy = 238;
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 110);
  sg.addColorStop(0, 'rgba(255,247,215,1)');
  sg.addColorStop(0.18, 'rgba(255,210,140,0.95)');
  sg.addColorStop(0.5, 'rgba(255,140,90,0.4)');
  sg.addColorStop(1, 'rgba(255,120,80,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(sx - 120, sy - 120, 240, 240);
  // a cool fill from the opposite side
  const cg = ctx.createRadialGradient(250, 110, 0, 250, 110, 180);
  cg.addColorStop(0, 'rgba(140,230,225,0.7)');
  cg.addColorStop(1, 'rgba(140,230,225,0)');
  ctx.fillStyle = cg;
  ctx.fillRect(40, 0, 460, 300);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
