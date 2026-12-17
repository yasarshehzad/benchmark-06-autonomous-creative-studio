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

/** Parse a CSS hex colour to 0–255 sRGB values (canvas works in sRGB, not linear). */
export function hexToRgb(hex) {
  let h = String(hex || '#000000').replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba([r, g, b], a = 1) {
  return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;
}

function mixRgb(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function clamp255(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function tex(c, { srgb = true, repeat = null, aniso = 8, wrap = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

/** Pale painted pool render: roller mottling, trowel marks, faint worn patches. */
export function paintTexture(base = '#8CCBC6', seed = 5) {
  const size = 512;
  const [c, ctx] = canvas(size, size);
  const rand = mulberry32(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // broad, soft roller bloom
  for (let i = 0; i < 70; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 24 + rand() * 88;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const light = rand() > 0.48;
    g.addColorStop(0, light ? 'rgba(255,255,255,0.07)' : 'rgba(12,72,78,0.05)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // short trowel/roller strokes
  for (let i = 0; i < 620; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 8 + rand() * 34;
    const vertical = rand() > 0.5;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.055)' : 'rgba(10,66,72,0.045)';
    ctx.lineWidth = 1 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (vertical ? (rand() - 0.5) * 3 : len), y + (vertical ? len : (rand() - 0.5) * 3));
    ctx.stroke();
  }
  // faint worn patches showing the cream base coat
  for (let i = 0; i < 14; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 10 + rand() * 32;
    const ry = 5 + rand() * 16;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI);
    ctx.fillStyle = 'rgba(238,224,198,0.075)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // fine grain
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(8,52,58,0.04)';
    ctx.fillRect(rand() * size, rand() * size, 1.2, 1.2);
  }
  return tex(c, { repeat: [1, 1], aniso: 8 });
}

/** One 15cm glazed teal tile frieze for the old waterline. One row, 8 tiles across. */
export function friezeTexture(base = '#1E8C92', grout = '#D9CDB2', seed = 7) {
  const [c, ctx] = canvas(512, 64);
  const rand = mulberry32(seed);
  const [br, bg, bb] = hexToRgb(base);
  const [gr, gg, gb] = hexToRgb(grout);
  ctx.fillStyle = rgba([gr, gg, gb]);
  ctx.fillRect(0, 0, 512, 64);
  const cols = 8;
  const tw = 512 / cols;
  const gap = 4;
  for (let i = 0; i < cols; i++) {
    const px = i * tw + gap / 2;
    const py = gap / 2;
    const pw = tw - gap;
    const ph = 64 - gap;
    const v = (rand() - 0.5) * 26;
    const r = clamp255(br + v + (rand() - 0.5) * 8);
    const g = clamp255(bg + v * 0.9 + (rand() - 0.5) * 8);
    const b = clamp255(bb + v * 0.8 + (rand() - 0.5) * 8);
    const grad = ctx.createLinearGradient(px, py, px + pw, py + ph);
    grad.addColorStop(0, rgba([clamp255(r + 28), clamp255(g + 30), clamp255(b + 26)]));
    grad.addColorStop(0.45, rgba([r, g, b]));
    grad.addColorStop(1, rgba([clamp255(r - 22), clamp255(g - 20), clamp255(b - 16)]));
    ctx.fillStyle = grad;
    ctx.fillRect(px, py, pw, ph);
    // glaze gleam
    const gl = ctx.createLinearGradient(px, py, px + pw * 0.8, py + ph * 0.8);
    gl.addColorStop(0, 'rgba(255,255,255,0.26)');
    gl.addColorStop(0.45, 'rgba(255,255,255,0.03)');
    gl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(px, py, pw * 0.86, ph * 0.86);
    // occasional hairline crackle
    if (rand() > 0.6) {
      ctx.strokeStyle = 'rgba(10,60,62,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const x0 = px + 8 + rand() * (pw - 16);
      ctx.moveTo(x0, py + 4);
      ctx.lineTo(x0 + (rand() - 0.5) * 14, py + ph * 0.5);
      ctx.lineTo(x0 + (rand() - 0.5) * 18, py + ph - 4);
      ctx.stroke();
    }
  }
  return tex(c, { repeat: [1, 1], aniso: 8 });
}

/** Faint horizontal mineral tidemark (30cm below the coping), alpha-mapped. */
export function tidemarkTexture(seed = 19) {
  const [c, ctx] = canvas(512, 48);
  const rand = mulberry32(seed);
  ctx.clearRect(0, 0, 512, 48);
  // soft dirty band below the line
  const band = ctx.createLinearGradient(0, 12, 0, 44);
  band.addColorStop(0, 'rgba(42,72,68,0.0)');
  band.addColorStop(0.25, 'rgba(42,72,68,0.16)');
  band.addColorStop(1, 'rgba(42,72,68,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 12, 512, 32);
  // irregular wavy mineral line (tileable: integer sine frequencies)
  for (let pass = 0; pass < 3; pass++) {
    ctx.strokeStyle = pass === 0 ? 'rgba(26,58,58,0.52)' : pass === 1 ? 'rgba(66,96,88,0.26)' : 'rgba(232,224,204,0.22)';
    ctx.lineWidth = pass === 0 ? 2.6 : 1.4;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 4) {
      const u = (x / 512) * Math.PI * 2;
      const y = 15 + Math.sin(u * 2 + 0.6) * 2.2 + Math.sin(u * 5 + 1.3) * 1.3 + Math.sin(u * 11 + pass) * 0.6 + pass * 2.4;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // drip streaks
  for (let i = 0; i < 26; i++) {
    const x = rand() * 512;
    const h = 6 + rand() * 22;
    const g = ctx.createLinearGradient(0, 16, 0, 16 + h);
    g.addColorStop(0, 'rgba(40,70,66,0.16)');
    g.addColorStop(1, 'rgba(40,70,66,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 16, 1 + rand() * 2, h);
  }
  const t = tex(c, { repeat: [1, 1], aniso: 8 });
  return t;
}

/** Lime plaster: quiet tonal bloom (far less noise than v1) + soft vertical weathering streaks. */
export function plasterTexture(base = '#EAD9B8', seed = 13) {
  const size = 512;
  const [c, ctx] = canvas(size, size);
  const rand = mulberry32(seed);
  const [br, bg, bb] = hexToRgb(base);
  ctx.fillStyle = rgba([br, bg, bb]);
  ctx.fillRect(0, 0, size, size);

  // very soft lime bloom
  for (let i = 0; i < 34; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 36 + rand() * 110;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const warm = rand() > 0.5;
    g.addColorStop(0, warm ? 'rgba(255,247,228,0.065)' : 'rgba(128,100,74,0.055)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // vertical weathering streaks, running down from sills and cornices
  for (let i = 0; i < 22; i++) {
    const fromTop = i < 15;
    const x = rand() * size;
    const y0 = fromTop ? rand() * 40 : 90 + rand() * 280;
    const len = 60 + rand() * 210;
    const w = 1.2 + rand() * 3.2;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
    const dark = rand() > 0.3;
    g.addColorStop(0, dark ? 'rgba(104,92,72,0.115)' : 'rgba(255,250,234,0.11)');
    g.addColorStop(0.35, dark ? 'rgba(104,92,72,0.06)' : 'rgba(255,250,234,0.06)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y0, w, len);
  }
  // faint horizontal float marks
  for (let i = 0; i < 26; i++) {
    const y = rand() * size;
    const x = rand() * size;
    const len = 40 + rand() * 130;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,248,232,0.05)' : 'rgba(120,98,76,0.045)';
    ctx.lineWidth = 1.2 + rand() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y + (rand() - 0.5) * 5, x + len, y);
    ctx.stroke();
  }
  // fine grain, deliberately light
  for (let i = 0; i < 1100; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,250,236,0.045)' : 'rgba(96,80,62,0.035)';
    ctx.fillRect(rand() * size, rand() * size, 1.2, 1.2);
  }
  return tex(c, { repeat: [1, 1], aniso: 8 });
}

/** Winter terrazzo deck with subtle chips and expansion joints. 1 texture = 4m. */
export function deckTexture(repeat = [0.25, 0.25], base = '#E7D3B0') {
  const size = 512;
  const [c, ctx] = canvas(size, size);
  const rand = mulberry32(119);
  const [br, bg, bb] = hexToRgb(base);
  ctx.fillStyle = rgba([br, bg, bb]);
  ctx.fillRect(0, 0, size, size);
  // soft clouding
  for (let i = 0; i < 30; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 30 + rand() * 80;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(255,248,230,0.08)' : 'rgba(120,96,70,0.055)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const chips = ['#F9EED7', '#D6BD97', '#EFC4A6', '#75A8A3', '#F0CE94', '#C7D6C8', '#FFF6E5'];
  for (let i = 0; i < 340; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1.5 + rand() * 5;
    const h = 1.5 + rand() * 4;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI);
    ctx.globalAlpha = 0.14 + rand() * 0.22;
    ctx.fillStyle = chips[Math.floor(rand() * chips.length)];
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(110,86,60,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 1.5);
  ctx.lineTo(size, 1.5);
  ctx.moveTo(1.5, 0);
  ctx.lineTo(1.5, size);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,250,238,0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.lineTo(size, 5);
  ctx.moveTo(5, 0);
  ctx.lineTo(5, size);
  ctx.stroke();
  return tex(c, { repeat, aniso: 8 });
}

/** Woven cotton with wide stripes, twill texture, slubs and gentle cylindrical shading. */
export function towelTexture(stops, seed = 1) {
  const W = 512;
  const H = 1024;
  const [c, ctx] = canvas(W, H);
  const rand = mulberry32(seed);
  const total = stops.reduce((s, [, w]) => s + w, 0);
  let y = 0;
  for (const [color, w] of stops) {
    const h = (w / total) * H;
    const [r, g, b] = hexToRgb(color);
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, rgba([clamp255(r + 6), clamp255(g + 6), clamp255(b + 5)]));
    grad.addColorStop(0.5, rgba([r, g, b]));
    grad.addColorStop(1, rgba([clamp255(r - 7), clamp255(g - 7), clamp255(b - 6)]));
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, W, h + 0.6);
    // woven weft lines
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, W, h);
    ctx.clip();
    for (let yy = y + 2; yy < y + h; yy += 5) {
      ctx.fillStyle = 'rgba(255,246,230,0.055)';
      ctx.fillRect(0, yy, W, 1.4);
      ctx.fillStyle = 'rgba(8,32,34,0.055)';
      ctx.fillRect(0, yy + 2.2, W, 1.2);
    }
    // twill / warp threads
    for (let x = 0; x < W; x += 4) {
      ctx.fillStyle = (x / 4) % 2 === 0 ? 'rgba(255,246,230,0.04)' : 'rgba(8,32,34,0.04)';
      ctx.fillRect(x, y, 1.3, h);
    }
    // chevron twill dashes
    ctx.fillStyle = 'rgba(255,245,225,0.065)';
    for (let yy = y + 4; yy < y + h; yy += 10) {
      for (let x = ((Math.floor(yy / 10) % 2) * 4); x < W; x += 8) {
        ctx.fillRect(x, yy, 4, 2.2);
      }
    }
    // slubs
    for (let i = 0; i < 16; i++) {
      const sy = y + rand() * h;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,247,232,0.08)' : 'rgba(10,36,38,0.06)';
      ctx.fillRect(rand() * W * 0.7, sy, 20 + rand() * 90, 1.2 + rand() * 0.9);
    }
    ctx.restore();
    y += h;
  }
  // soft vertical fold shading (cloth is never flat)
  const side = ctx.createLinearGradient(0, 0, W, 0);
  side.addColorStop(0, 'rgba(8,28,30,0.16)');
  side.addColorStop(0.14, 'rgba(8,28,30,0.02)');
  side.addColorStop(0.42, 'rgba(255,248,232,0.07)');
  side.addColorStop(0.62, 'rgba(255,248,232,0)');
  side.addColorStop(0.86, 'rgba(8,28,30,0.06)');
  side.addColorStop(1, 'rgba(8,28,30,0.18)');
  ctx.fillStyle = side;
  ctx.fillRect(0, 0, W, H);
  const topShade = ctx.createLinearGradient(0, 0, 0, H);
  topShade.addColorStop(0, 'rgba(8,28,30,0.14)');
  topShade.addColorStop(0.08, 'rgba(8,28,30,0)');
  topShade.addColorStop(0.94, 'rgba(8,28,30,0)');
  topShade.addColorStop(1, 'rgba(8,28,30,0.12)');
  ctx.fillStyle = topShade;
  ctx.fillRect(0, 0, W, H);
  return tex(c, { repeat: [1, 1], aniso: 4 });
}

/** Painted DEEP END sign board. Call after fonts are ready. */
export function signTexture(coral = '#F45D41') {
  const [c, ctx] = canvas(1024, 192);
  ctx.fillStyle = coral;
  ctx.fillRect(0, 0, 1024, 192);
  // subtle brushed paint density
  const rand = mulberry32(41);
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,243,221,0.035)' : 'rgba(60,20,12,0.04)';
    ctx.fillRect(0, rand() * 192, 1024, 1 + rand() * 2);
  }
  ctx.strokeStyle = 'rgba(255,243,221,0.52)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, 1000, 168);
  ctx.fillStyle = '#FFF3DD';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 122px "Bricolage Grotesque", "Helvetica Neue", Arial, sans-serif';
  const text = 'DEEP END';
  const tracking = 7;
  let total = 0;
  for (const ch of text) total += ctx.measureText(ch).width + tracking;
  total -= tracking;
  let x = (1024 - total) / 2;
  for (const ch of text) {
    const w = ctx.measureText(ch).width;
    ctx.fillText(ch, x + w / 2, 104);
    x += w + tracking;
  }
  // light weather wear
  ctx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = 'rgba(255,243,221,0.35)';
    ctx.fillRect(rand() * 1024, rand() * 192, 2 + rand() * 9, 1.2);
  }
  return tex(c, { repeat: [1, 1], aniso: 8 });
}

/** Cold blown-glass tint maps for the Heat Index lenses. */
export function glassTexture(seed = 1) {
  const size = 256;
  const [c, ctx] = canvas(size, size);
  const palettes = [
    ['#1D6B82', '#4FA6B5', '#C9E0D8', '#FFD08A', '#8C4B2B'],
    ['#1F7A8A', '#8BCFC9', '#FFF0D0', '#2A9AA3', '#123F5F'],
    ['#D9774F', '#FFC78A', '#FFF2D8', '#3A9DA4', '#154F62'],
    ['#25537A', '#6DB6C0', '#E8D8B2', '#E68C5A', '#1C3C52'],
  ];
  const pal = palettes[seed % palettes.length];
  const g = ctx.createLinearGradient(0, size, size, 0);
  g.addColorStop(0, pal[0]);
  g.addColorStop(0.3, pal[1]);
  g.addColorStop(0.56, pal[2]);
  g.addColorStop(0.8, pal[3]);
  g.addColorStop(1, pal[4]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // warm solar smear
  const h = ctx.createRadialGradient(172, 84, 2, 172, 84, 94);
  h.addColorStop(0, 'rgba(255,250,232,0.95)');
  h.addColorStop(0.28, 'rgba(255,226,166,0.5)');
  h.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = h;
  ctx.fillRect(0, 0, size, size);
  // cool rim
  const d = ctx.createRadialGradient(size * 0.48, size * 0.5, size * 0.3, size * 0.5, size * 0.5, size * 0.56);
  d.addColorStop(0, 'rgba(0,24,36,0)');
  d.addColorStop(1, 'rgba(0,24,36,0.46)');
  ctx.fillStyle = d;
  ctx.fillRect(0, 0, size, size);
  // seeded swirl
  const rand = mulberry32(seed * 17 + 3);
  for (let i = 0; i < 7; i++) {
    const x = 40 + rand() * 176;
    const y = 40 + rand() * 176;
    const r = 18 + rand() * 42;
    const s = ctx.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, pal[1 + (i % 3)] + '55');
    s.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = s;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return tex(c, { repeat: [1, 1], aniso: 4, wrap: false });
}

/** A painterly reflection for the shallow deep-end puddle: pale sky, pavilion bays, sign and drips. */
export function puddleTexture(seed = 23) {
  const W = 512;
  const H = 256;
  const [c, ctx] = canvas(W, H);
  const rand = mulberry32(seed);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#F1D2A8');
  sky.addColorStop(0.28, '#C3D5CB');
  sky.addColorStop(0.55, '#7AA8A6');
  sky.addColorStop(1, '#3F7781');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // reflected pavilion block (toward the far edge of the puddle)
  ctx.fillStyle = 'rgba(234,217,184,0.78)';
  ctx.fillRect(54, 44, 404, 78);
  ctx.fillStyle = 'rgba(246,236,214,0.7)';
  ctx.fillRect(42, 34, 30, 96);
  ctx.fillRect(466, 34, 30, 96);
  // three reflected arches
  const arch = (cx, w, h, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, 122);
    ctx.lineTo(cx - w / 2, 122 - h + w / 2);
    ctx.arc(cx, 122 - h + w / 2, w / 2, Math.PI, 0);
    ctx.lineTo(cx + w / 2, 122);
    ctx.closePath();
    ctx.fill();
  };
  arch(142, 50, 62, 'rgba(20,74,86,0.82)');
  arch(258, 54, 66, 'rgba(216,112,78,0.82)');
  arch(374, 50, 62, 'rgba(20,74,86,0.82)');
  // mullion glints
  ctx.fillStyle = 'rgba(247,237,214,0.72)';
  for (const cx of [142, 258, 374]) {
    ctx.fillRect(cx - 2, 62, 4, 60);
    ctx.fillRect(cx - 24, 92, 48, 3);
  }
  // coral sign smear
  ctx.fillStyle = 'rgba(244,93,65,0.85)';
  ctx.fillRect(206, 26, 110, 22);
  ctx.fillStyle = 'rgba(255,243,221,0.8)';
  ctx.fillRect(224, 34, 74, 6);
  // dissolve into reflected sky below
  const fade = ctx.createLinearGradient(0, 110, 0, H);
  fade.addColorStop(0, 'rgba(63,119,129,0)');
  fade.addColorStop(0.55, 'rgba(63,119,129,0.62)');
  fade.addColorStop(1, 'rgba(63,119,129,0.94)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 100, W, H - 100);
  // vertical reflected streaks
  for (let i = 0; i < 46; i++) {
    const x = rand() * W;
    const y = 104 + rand() * 40;
    const len = 30 + rand() * 86;
    const warm = rand() > 0.5;
    const g = ctx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, warm ? 'rgba(240,222,190,0.34)' : 'rgba(30,84,96,0.28)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, 2 + rand() * 5, len);
  }
  // little horizontal ripples
  ctx.strokeStyle = 'rgba(255,244,222,0.28)';
  for (let i = 0; i < 22; i++) {
    ctx.lineWidth = 0.8 + rand() * 1.2;
    const y = 34 + rand() * 200;
    const x = rand() * W;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 18 + rand() * 70, y);
    ctx.stroke();
  }
  return tex(c, { repeat: [1, 1], aniso: 8, wrap: false });
}

/** Equirectangular winter afternoon environment for PBR reflections. */
export function envTexture() {
  const [c, ctx] = canvas(1024, 512);
  const sky = ctx.createLinearGradient(0, 0, 0, 306);
  sky.addColorStop(0, '#C9DFE2');
  sky.addColorStop(0.55, '#DCE2D4');
  sky.addColorStop(0.86, '#F4CDA0');
  sky.addColorStop(1, '#FFE0B0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 306);
  const ground = ctx.createLinearGradient(0, 306, 0, 512);
  ground.addColorStop(0, '#E5D4B6');
  ground.addColorStop(1, '#BFA987');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 306, 1024, 206);
  // low warm sun glow
  const sx = 748;
  const sy = 252;
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 128);
  sg.addColorStop(0, 'rgba(255,250,228,1)');
  sg.addColorStop(0.14, 'rgba(255,218,150,0.95)');
  sg.addColorStop(0.46, 'rgba(255,168,110,0.42)');
  sg.addColorStop(1, 'rgba(255,150,100,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(sx - 136, sy - 136, 272, 272);
  // cool sky fill on the opposite side
  const cg = ctx.createRadialGradient(220, 90, 0, 220, 90, 200);
  cg.addColorStop(0, 'rgba(170,230,232,0.62)');
  cg.addColorStop(1, 'rgba(170,230,232,0)');
  ctx.fillStyle = cg;
  ctx.fillRect(20, 0, 420, 306);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
