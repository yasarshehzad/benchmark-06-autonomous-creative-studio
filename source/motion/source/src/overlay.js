import { PALETTE, clamp, makeCanvas, mulberry32, ease } from './core.js';

export const FONT_SERIF = '"Fraunces Variable", "Fraunces", Georgia, serif';
export const FONT_SANS = '"Hanken Grotesk", "Helvetica Neue", Arial, sans-serif';

// Draw letter-spaced text with predictable centering (shaped via native letterSpacing where available)
export function drawTracked(ctx, text, x, y, { size = 24, weight = 600, family = FONT_SANS, color = '#fff', tracking = 0.2, align = 'left', alpha = 1, style = 'normal' } = {}) {
  ctx.save();
  ctx.font = `${style} ${weight} ${size}px ${family}`;
  const hasLS = 'letterSpacing' in ctx;
  if (hasLS) ctx.letterSpacing = `${tracking * size}px`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  let w;
  if (hasLS) {
    w = ctx.measureText(text).width - tracking * size; // trailing tracking isn't part of glyph ink
  } else {
    w = 0;
    for (const ch of text) w += ctx.measureText(ch).width + tracking * size;
    w -= tracking * size;
  }
  let sx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  if (hasLS) {
    // fillText with letterSpacing adds trailing space; compensate for centered/right alignment above via measured ink width
    ctx.fillText(text, sx, y);
  } else {
    for (const ch of text) { ctx.fillText(ch, sx, y); sx += ctx.measureText(ch).width + tracking * size; }
  }
  ctx.restore();
  return w;
}

// Rim-sun mark: solid disc + optional thin orbit ring (brand's "sun at the rim")
export function drawRimSun(ctx, cx, cy, r, { color = PALETTE.tangerine, alpha = 1, ring = true, ringColor = null, ringAlpha = 0.7 } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  if (ring) {
    ctx.strokeStyle = ringColor || color; ctx.lineWidth = Math.max(1.5, r * 0.07); ctx.globalAlpha *= ringAlpha;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.42, -Math.PI * 0.92, Math.PI * 0.12, false); ctx.stroke();
  }
  ctx.restore();
}

// ORLA lockup, fully parameterised for staggered reveals.
// baselineY = baseline of the wordmark.
// options: cx, baselineY, align, size, color, subColor, accent, mark, markScale, markAlpha, markYOffset,
//          wordAlpha, wordShiftY, ruleScale, ruleAlpha, ruleColor, subAlpha, subText, subShiftY,
//          tagline, tagAlpha, taglineShiftY, taglineColor, taglineSize, taglineWeight, taglineStyle, tracking
export function drawLockup(ctx, W, H, o = {}) {
  const {
    cx = W / 2, baselineY = H * 0.56, align = 'center', size = 150,
    color = PALETTE.cream, subColor = color, accent = PALETTE.tangerine, ruleColor = color,
    mark = true, markScale = 1, markAlpha = 1, markYOffset = 0,
    wordAlpha = 1, wordShiftY = 0,
    ruleScale = 1, ruleAlpha = 1,
    subAlpha = 1, subText = 'APERITIVO', subColorOverride = null, subShiftY = 0,
    tagline = null, tagAlpha = 1, taglineShiftY = 0, taglineColor = null, taglineSize = null, taglineWeight = 430, taglineStyle = 'italic',
    tracking = 0.045, weight = 600,
  } = o;
  const bold = { ...o, _skip: true };
  const metrics = {};
  const anchorX = align === 'center' ? cx : cx; // left/right uses cx as anchor too

  // --- Wordmark ORLA
  const drawWord = () => {
    ctx.save();
    ctx.font = `${weight} ${size}px ${FONT_SERIF}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${tracking * size}px`;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    const tw = ctx.measureText('ORLA').width;
    const totalW = tw - (('letterSpacing' in ctx) ? tracking * size : 0);
    const x0 = align === 'center' ? anchorX - totalW / 2 : align === 'right' ? anchorX - totalW : anchorX;
    ctx.globalAlpha *= wordAlpha;
    ctx.fillStyle = color;
    ctx.fillText('ORLA', x0, baselineY + wordShiftY);
    ctx.restore();
    return { x0, totalW };
  };
  const word = drawWord();
  metrics.word = word; metrics.size = size;

  // --- Mark above wordmark (or centred above lockup)
  if (mark) {
    const r = size * 0.135 * markScale;
    const mx = align === 'center' ? anchorX : word.x0 + size * 0.13;
    const my = baselineY - size * 0.88 + markYOffset;
    drawRimSun(ctx, mx, my, r, { color: accent, alpha: markAlpha, ring: true });
  }

  // --- Rule + APERITIVO
  const ruleW = size * 1.28;
  const ruleY = baselineY + size * 0.285 + (subShiftY || 0) * 0.3;
  const ruleX = align === 'center' ? anchorX - (ruleW * ruleScale) / 2 : word.x0;
  ctx.save();
  ctx.globalAlpha *= ruleAlpha;
  ctx.fillStyle = ruleColor;
  ctx.fillRect(align === 'center' ? ruleX : ruleX, ruleY, ruleW * ruleScale, Math.max(1.5, size * 0.014));
  ctx.restore();

  // --- APERITIVO (wide-tracked sans)
  const subSize = size * 0.225;
  const subTracking = 0.52;
  const subY = ruleY + size * 0.285 + (subShiftY || 0);
  const subCtxX = align === 'center' ? anchorX : word.x0 + 2;
  const subW = drawTracked(ctx, subText, subCtxX, subY, {
    size: subSize, weight: 620, family: FONT_SANS, color: subColorOverride || subColor, tracking: subTracking,
    align: align === 'center' ? 'center' : 'left', alpha: subAlpha,
  });
  metrics.subY = subY; metrics.subW = subW;

  // --- Campaign line (optional, italic serif)
  if (tagline) {
    const ts = taglineSize || size * 0.30;
    const ty = subY + ts * 1.55 + (taglineShiftY || 0);
    const tag = { size: ts, weight: taglineWeight, family: FONT_SERIF, color: taglineColor || color, tracking: 0.005, align: align === 'center' ? 'center' : 'left', alpha: tagAlpha, style: taglineStyle };
    drawTracked(ctx, tagline, align === 'center' ? anchorX : word.x0 + 2, ty, tag);
    metrics.tagY = ty;
  }
  return metrics;
}

// ---------------------------------------------------------------------------
// 2D finishing (used by graphic scenes rendered without post-composer)
// ---------------------------------------------------------------------------
let _grain = null;
export function getGrainTiles() {
  if (_grain) return _grain;
  _grain = [];
  const cw = 480, ch = 270;
  for (let k = 0; k < 4; k++) {
    const c = makeCanvas(cw, ch); const g = c.getContext('2d');
    const img = g.createImageData(cw, ch); const rand = mulberry32(1234 + k * 77);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + (rand() - 0.5) * 255 * 0.9;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    _grain.push(c);
  }
  return _grain;
}

export function apply2DGrade(ctx, W, H, frame, { grain = 0.11, vignette = 0.22, vignetteColor = '#061034', tint = null } = {}) {
  const tiles = getGrainTiles();
  const tile = tiles[((frame | 0) % tiles.length + tiles.length) % tiles.length];
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = grain;
  ctx.imageSmoothingEnabled = true;
  // vary sampling offset per frame for lively grain
  const ox = ((frame * 37) % 19) - 9, oy = ((frame * 13) % 11) - 5;
  ctx.drawImage(tile, ox * 4 - 8, oy * 4 - 8, W + 64, H + 64);
  ctx.restore();
  if (vignette > 0) {
    ctx.save();
    const g = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.25, W * 0.5, H * 0.5, W * 0.72);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.62, `${hexA(vignetteColor, 0.0)}`);
    g.addColorStop(1, hexA(vignetteColor, vignette));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

export function hexA(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// Helper to draw a huge cropped flat sun disc in 2D (graphic scenes)
export function drawFlatDisc(ctx, cx, cy, r, fill, opts = {}) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  if (opts.rim) {
    ctx.strokeStyle = opts.rim; ctx.lineWidth = opts.rimWidth || 6;
    ctx.beginPath(); ctx.arc(cx, cy, r + (opts.rimGap || 24), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

// Text drawing helper for end cards
export function drawSentence(ctx, text, x, y, { size = 28, weight = 500, family = FONT_SANS, color = '#fff', tracking = 0.02, align = 'center', alpha = 1, style = 'normal' } = {}) {
  return drawTracked(ctx, text, x, y, { size, weight, family, color, tracking, align, alpha, style });
}
