import * as THREE from 'three';
import { clamp, seg, lerp, ease } from '../core.js';
import { createProtoA } from './protoA.js';
import { drawTracked, drawLockup, apply2DGrade, FONT_SERIF, FONT_SANS } from '../overlay.js';

export const HERO_META = { id: 'hero', title: 'The Last Light — Stage A Hero', duration: 8.6, fps: 24 };
const CARD_AT = 7.0;

// Stage A hero: the full "Sundown Service" filmic movement (rim reveal → cap lift → pour →
// sundown tableau with end lockup), then a deep-ink brand card carrying the campaign line.
export function createHero({ renderer, width, height }) {
  const base = createProtoA({ renderer, width, height });
  const W = width, H = height;

  function update(t) {
    base.update(Math.min(t, base.duration));
  }

  function drawHeroCard(ctx, t) {
    const st = t - CARD_AT;
    const px = v => v * (H / 720);
    ctx.save();
    // deep ink-ultramarine stage
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#17305A'); bg.addColorStop(0.55, '#13284A'); bg.addColorStop(1, '#0A1832');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // faint horizon line (the "rim" of the day)
    ctx.fillStyle = 'rgba(242,229,207,0.14)'; ctx.fillRect(0, H * 0.735, W, px(1.5));

    const sunP = ease.outExpo(seg(st, 0.0, 0.6));
    const sunX = lerp(W + px(340), W * 0.775, sunP), sunY = H * 0.475, sunR = H * 0.385;
    // orbit rings
    ctx.save();
    ctx.globalAlpha = ease.outCubic(seg(st, 0.10, 0.6));
    ctx.strokeStyle = 'rgba(242,229,207,0.72)'; ctx.lineWidth = px(2.2);
    ctx.beginPath(); ctx.arc(sunX, sunY, sunR + px(30), 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(242,229,207,0.26)'; ctx.lineWidth = px(1.4);
    ctx.beginPath(); ctx.arc(sunX, sunY, sunR + px(52), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    const sg = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
    sg.addColorStop(0, '#FF8A3E'); sg.addColorStop(0.55, '#FF6426'); sg.addColorStop(1, '#F04A18');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#13284A'; ctx.beginPath(); ctx.arc(sunX + sunR * 0.30, sunY - sunR * 0.30, sunR * 0.085, 0, Math.PI * 2); ctx.fill();

    // ORLA wordmark reveal (masked rise)
    const baseY = H * 0.635, size = px(282), x0 = px(88);
    const wp = ease.outExpo(seg(st, 0.05, 0.55));
    ctx.save();
    ctx.beginPath(); ctx.rect(0, px(105), W * 0.70, baseY - px(105) + 6); ctx.clip();
    ctx.fillStyle = '#F2E5CF'; ctx.font = `600 ${size}px ${FONT_SERIF}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${0.035 * size}px`;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillText('ORLA', x0, baseY + lerp(size * 0.62, 0, wp));
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.restore();

    const ruleP = ease.outCubic(seg(st, 0.32, 0.62));
    ctx.fillStyle = '#FF6A2A'; ctx.fillRect(x0 + 4, baseY + px(34), px(410) * ruleP, px(5));
    drawTracked(ctx, 'APERITIVO', x0 + 6, baseY + px(88), { size: px(27), weight: 650, family: FONT_SANS, color: '#F2E5CF', tracking: 0.46, align: 'left', alpha: ease.outCubic(seg(st, 0.36, 0.64)) });
    const tagT = ease.outCubic(seg(st, 0.45, 0.82));
    drawTracked(ctx, 'The last light, poured.', x0 + 2, baseY + px(164) + (1 - tagT) * px(16), { size: px(52), weight: 430, family: FONT_SERIF, color: '#FFD9A8', tracking: -0.012, align: 'left', alpha: tagT, style: 'italic' });
    drawTracked(ctx, 'ORLA  ·  APERITIVO', W - px(70), H - px(46), { size: px(15), weight: 600, family: FONT_SANS, color: '#F2E5CF', tracking: 0.32, align: 'right', alpha: 0.55 * ease.outCubic(seg(st, 0.58, 0.9)) });
    ctx.restore();
  }

  function drawOverlay(ctx, t) {
    if (t < CARD_AT) { base.drawOverlay(ctx, t, W, H); return; }
    drawHeroCard(ctx, t);
  }

  function drawPost2D(ctx, t) {
    // Only the 2D brand card needs extra grain (the film section is graded in composer).
    if (t >= CARD_AT) apply2DGrade(ctx, W, H, Math.round(t * 24), { grain: 0.075, vignette: 0.22, vignetteColor: '#030A18' });
  }

  return {
    meta: HERO_META, scene: base.scene, camera: base.camera, duration: HERO_META.duration, fps: HERO_META.fps,
    composer: base.composer, update, drawOverlay, drawPost2D,
    _debug: base._debug,
  };
}
