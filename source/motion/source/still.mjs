#!/usr/bin/env node
// Capture a single still from the ORLA player. Assumes static server on 127.0.0.1:8113 serving stage-a/
// Usage: node source/still.mjs <scene> <t> <out.png|jpg> [width=1280] [height=720] [format=png]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const [scene = 'proto-a', tArg = '0', outFile = 'still.png', wArg = '1280', hArg = '720', fmt = ''] = process.argv.slice(2);
const W = parseInt(wArg, 10), H = parseInt(hArg, 10), t = parseFloat(tArg);
const format = fmt || (outFile.endsWith('.png') ? 'image/png' : 'image/jpeg');
fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb', '--autoplay-policy=no-user-gesture-required'],
});
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const logs = [];
page.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text().slice(0, 500)}`); });
page.on('pageerror', e => logs.push(`[pageerror] ${e.message.slice(0, 1000)}`));
const t0 = Date.now();
await page.goto(`http://127.0.0.1:8113/source/player.html?scene=${scene}&capture=1&w=${W}&h=${H}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
try {
  await page.waitForFunction(() => window.__MOTION && (window.__MOTION.ready || window.__MOTION.error), null, { timeout: 120000 });
} catch (e) { logs.push('[timeout waiting for __MOTION]'); }
const res = await page.evaluate(async ({ t, format }) => {
  if (!window.__MOTION || !window.__MOTION.ready) return { error: window.__MOTION?.error || 'not ready' };
  const t1 = performance.now();
  const data = window.__MOTION.renderAt(t, { format, quality: 0.95 });
  return { data, ms: Math.round(performance.now() - t1), info: window.__MOTION.info?.() };
}, { t, format });
if (res.error) { console.error('ERROR:', res.error, '\n', logs.join('\n')); await browser.close(); process.exit(1); }
const buf = Buffer.from(res.data.split(',')[1], 'base64');
fs.writeFileSync(outFile, buf);
console.log(`saved ${outFile} ${W}x${H} t=${t} render=${res.ms}ms total=${Date.now() - t0}ms info=${JSON.stringify(res.info)}`);
if (logs.length) console.log(logs.join('\n'));
await browser.close();
