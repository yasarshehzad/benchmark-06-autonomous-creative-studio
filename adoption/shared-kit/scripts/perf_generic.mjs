// Generic controlled performance sample (rAF fps + p95 + runtime stats), M4 Pro Chrome ANGLE Metal.
// Usage: node scripts/perf_generic.mjs <url> <out.json> [waitExpr] [statsExpr] [seconds=6] [width=1440] [height=900]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
const [url, out, waitExpr = 'document.readyState==="complete"', statsExpr = 'null', secs = '6', w = '1440', h = '900'] = process.argv.slice(2);
const width = +w, height = +h, seconds = +secs;
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
const errs = [];
page.on('pageerror', e => errs.push(String(e.message).slice(0, 240)));
page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 240)); });
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
try { await page.waitForFunction(waitExpr, null, { timeout: 90000 }); } catch { errs.push('wait-timeout: ' + waitExpr); }
await page.waitForTimeout(2500);
const result = await page.evaluate(async ({ seconds, statsExpr }) => {
  const deltas = [];
  await new Promise(resolve => { let last = performance.now(); const t0 = last; function tick(now) { deltas.push(now - last); last = now; if (now - t0 < seconds * 1000) requestAnimationFrame(tick); else resolve(); } requestAnimationFrame(tick); });
  const sorted = [...deltas].sort((a, b) => a - b); const avg = deltas.reduce((a, b) => a + b, 0) / deltas.length;
  let stats = null; try { stats = (0, eval)(statsExpr); } catch (e) { stats = { error: String(e) }; }
  return { frames: deltas.length, seconds, fps: +(1000 / avg).toFixed(1), avgMs: +avg.toFixed(2), p95Ms: +sorted[Math.floor(sorted.length * 0.95)].toFixed(2), worstMs: +Math.max(...deltas).toFixed(2), stats };
}, { seconds, statsExpr });
const outObj = { url, measured_utc: new Date().toISOString(), viewport: `${width}x${height}`, headless: true, gpu: 'ANGLE Metal (M4 Pro, 20-core GPU)', errors: errs, ...result };
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, JSON.stringify(outObj, null, 2));
console.log(JSON.stringify({ fps: outObj.fps, avgMs: outObj.avgMs, p95Ms: outObj.p95Ms, frames: outObj.frames, stats: result.stats, errors: errs }, null, 2));
await browser.close();
