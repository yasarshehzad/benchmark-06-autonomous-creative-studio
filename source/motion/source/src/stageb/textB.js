import { PALETTE, clamp, lerp, seg, ease } from '../core.js';
import { drawTracked, apply2DGrade, FONT_SERIF, FONT_SANS, hexA } from '../overlay.js';

export function drawCopyLine(ctx, W, H, line, t, aspect = '16x9') {
  if (!line) return false;
  if (t < line.on || t > line.off) return false;
  const pos = aspect === '9x16' ? (line.pos9x16 || line.pos16x9) : (line.pos16x9 || line.pos9x16);
  const fi = line.fadeIn ?? 0.3, fo = line.fadeOut ?? 0.25;
  const aIn = ease.outCubic(clamp((t - line.on) / Math.max(1e-3, fi)));
  const aOut = 1 - ease.inCubic(clamp((t - (line.off - fo)) / Math.max(1e-3, fo)));
  const alpha = Math.min(aIn, aOut);
  if (alpha <= 0.001) return false;
  const size = pos.size * Math.min(W, H);
  ctx.save();
  drawTracked(ctx, line.text, pos.x * W, pos.y * H + (1 - aIn) * size * 0.22, {
    size, weight: line.weight ?? 430, family: line.family === 'sans' ? FONT_SANS : FONT_SERIF,
    color: line.color || PALETTE.cream, tracking: line.tracking ?? -0.01, align: pos.align || 'center',
    alpha, style: line.style || 'italic',
  });
  ctx.restore();
  return true;
}

// Brand mark: tangerine disc + ink eclipse dot + thin orbit ring arc
export function drawMark(ctx, cx, cy, r, { accent = '#FF5A1F', ink = '#13284A', alpha = 1, ring = true } = {}) {
  if (alpha <= 0.001) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (ring) {
    ctx.strokeStyle = hexA(ink, 0.85); ctx.lineWidth = Math.max(2, r * 0.055);
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.46, -Math.PI * 0.86, Math.PI * 0.14, false); ctx.stroke();
  }
  ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(cx + r * 0.30, cy - r * 0.30, r * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Ink end card (hero shot 9): mark slides in, wordmark mask-reveals, rule draws, APERITIVO.
// Also draws the transparent ORLA lockup for the vertical final beat.
export function drawEndCard(ctx, W, H, t, card, { px = null } = {}) {
  const st = t - card.on;
  if (st < 0) return false;
  const isOverlay = !!card.overlay;
  const u = px || (H / 1080);
  ctx.save();
  if (!isOverlay) {
    const bg = ctx.createLinearGradient(0, 0, W * 0.35, H);
    bg.addColorStop(0, card.bgTop || '#17305A'); bg.addColorStop(0.55, card.bgMid || '#13284A'); bg.addColorStop(1, card.bgBottom || '#0A1628');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // faint horizon hairline (the rim of the day)
    ctx.fillStyle = 'rgba(242,229,207,0.10)'; ctx.fillRect(0, H * 0.79, W, Math.max(1, 1.5 * u));
  }
  const cx = W / 2;
  const baselineY = (card.wordY ?? 0.575) * H;
  const size = (card.wordSize ?? 0.30) * Math.min(W, H);
  const fg = card.fg || PALETTE.cream;
  const accent = card.accent || PALETTE.tangerine;
  const ink = isOverlay ? (card.bgBottom || '#0B1730') : (card.bgMid || '#13284A');

  // mark slides in from right, outExpo
  const mp = ease.outExpo(seg(st, 0.0, 0.55));
  const markR = size * 0.115;
  const markY = baselineY - size * 0.86;
  const markX = cx + lerp(W * 0.34, 0, mp);
  const markA = clamp(seg(st, 0.0, 0.12));
  drawMark(ctx, markX, markY, markR, { accent, ink, alpha: markA });

  // ORLA wordmark mask-reveal
  const wp = ease.outExpo(seg(st, 0.04, 0.62));
  ctx.save();
  ctx.font = `600 ${size}px ${FONT_SERIF}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${0.045 * size}px`;
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const tw = ctx.measureText(card.wordmark || 'ORLA').width - 0.045 * size;
  const x0 = cx - tw / 2;
  ctx.beginPath(); ctx.rect(x0 - size * 0.08, baselineY - size * 0.86, tw + size * 0.16, size * 1.06); ctx.clip();
  ctx.globalAlpha *= clamp(seg(st, 0.04, 0.16));
  ctx.fillStyle = fg;
  ctx.fillText(card.wordmark || 'ORLA', x0, baselineY + lerp(size * 0.62, 0, wp));
  ctx.restore();

  // rule draws from centre (tangerine accent)
  const rp = ease.outCubic(seg(st, 0.34, 0.68));
  const ruleW = size * 1.12 * rp, ruleY = baselineY + size * 0.26;
  ctx.fillStyle = accent; ctx.fillRect(cx - ruleW / 2, ruleY, ruleW, Math.max(2, size * 0.016));

  // APERITIVO — Hanken Grotesk Medium, tracked +300..460
  const sp = ease.outCubic(seg(st, 0.42, 0.74));
  drawTracked(ctx, card.descriptor || 'APERITIVO', cx, ruleY + size * 0.30 + (1 - sp) * size * 0.05, {
    size: size * 0.205, weight: 560, family: FONT_SANS, color: fg, tracking: 0.46, align: 'center', alpha: sp,
  });
  ctx.restore();
  return true;
}

// B's cream poster card for the 6 s cut: ORLA + "Bitter, beautifully." (one text moment)
export function drawCreamCard(ctx, W, H, t, card, frame = 0) {
  const st = t - card.on;
  if (st < 0) return false;
  const u = H / 1080;
  const bg = card.bg || PALETTE.cream, fg = card.fg || PALETTE.ink, accent = card.accent || PALETTE.tangerine;
  ctx.save();
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // paper tooth: warm cream gradient + soft edge
  const g = ctx.createRadialGradient(W * 0.42, H * 0.36, H * 0.1, W * 0.5, H * 0.5, W * 0.75);
  g.addColorStop(0, 'rgba(255,250,238,0.35)'); g.addColorStop(0.6, 'rgba(255,246,230,0.0)'); g.addColorStop(1, 'rgba(120,80,40,0.10)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // giant tangerine sun disc sliding in from right (outExpo), clipped at bottom-right like a rising sun
  const sp = ease.outExpo(seg(st, 0.0, 0.62));
  const sunR = H * 0.325, sunX = lerp(W + sunR * 1.2, W * 0.828, sp), sunY = H * 0.40;
  ctx.save();
  ctx.globalAlpha = clamp(seg(st, 0.0, 0.1));
  ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();
  // ink eclipse dot inside the disc (brand mark)
  ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(sunX + sunR * 0.30, sunY - sunR * 0.30, sunR * 0.055, 0, Math.PI * 2); ctx.fill();
  // thin orbit ring
  ctx.strokeStyle = hexA(fg, 0.9); ctx.lineWidth = Math.max(2, 3.2 * u);
  ctx.beginPath(); ctx.arc(sunX, sunY, sunR + 46 * u, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // ORLA wordmark, ink, mask-reveal rise (outExpo)
  const baseY = H * 0.66, size = H * 0.338, x0 = W * 0.078;
  const wp = ease.outExpo(seg(st, 0.06, 0.64));
  ctx.save();
  ctx.beginPath(); ctx.rect(0, baseY - size * 1.02, W * 0.62, size * 1.16); ctx.clip();
  ctx.fillStyle = fg; ctx.font = `600 ${size}px ${FONT_SERIF}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${0.035 * size}px`;
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.fillText(card.wordmark || 'ORLA', x0, baseY + lerp(size * 0.66, 0, wp));
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.restore();

  // tangerine rule + tagline
  const rp = ease.outCubic(seg(st, 0.26, 0.56));
  ctx.fillStyle = accent; ctx.fillRect(x0 + 6 * u, baseY + 44 * u, 420 * u * rp, 6 * u);
  const tp = ease.outCubic(seg(st, 0.34, 0.72));
  drawTracked(ctx, card.tagline || 'Bitter, beautifully.', x0 + 2 * u, baseY + 132 * u + (1 - tp) * 20 * u, {
    size: 78 * u, weight: 430, family: FONT_SERIF, color: fg, tracking: -0.012, align: 'left', alpha: tp, style: 'italic',
  });
  ctx.restore();
  return true;
}

export { apply2DGrade, drawTracked, FONT_SERIF, FONT_SANS };
