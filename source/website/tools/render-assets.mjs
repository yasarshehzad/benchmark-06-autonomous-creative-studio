// Re-render every editorial still from the current Stage B scene.
// Usage: node projects/website/stage-b/tools/render-assets.mjs   (server on :8111)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const BASE = process.env.STAGEB_URL || 'http://127.0.0.1:8111/';
const outRoot = 'projects/website/stage-b';
const RAW = path.join(outRoot, 'evidence/raw-assets');
const IMG = path.join(outRoot, 'prototype/assets/img');
fs.mkdirSync(RAW, { recursive: true });
fs.mkdirSync(IMG, { recursive: true });

const shots = [
  { name: 'hero-lido', w: 1200, h: 1500, q: 76, pose: { pos: [-8.9, 5.6, 24.2], target: [2.2, 4.0, -8.0], fov: 52 } },
  { name: 'basin-fallback', w: 1600, h: 900, q: 72, pose: { pos: [-8.4, 5.5, 23.4], target: [2.5, 3.2, -7.2], fov: 38 } },
  { name: 'work-shallow', w: 900, h: 675, q: 76, pose: { pos: [3.4, 6.5, -10.4], target: [-0.5, 1.8, -13.0], fov: 34 } },
  { name: 'work-length', w: 900, h: 675, q: 76, pose: { pos: [-2.6, 2.2, 4.4], target: [-3.2, 12.2, -13.2], fov: 40 } },
  { name: 'work-heat', w: 900, h: 675, q: 76, pose: { pos: [13.9, 8.1, -6.8], target: [20.1, 10.1, -20.0], fov: 30 } },
  { name: 'work-towels', w: 900, h: 675, q: 76, pose: { pos: [-5.0, 5.3, 2.2], target: [-9.05, 5.5, -3.2], fov: 34 } },
];

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb'],
});
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 300)));
await page.goto(BASE + '?capture=1&quality=high', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction('window.__lidoReady === true', null, { timeout: 60000 });
await page.addStyleTag({ content: `
  .site-header, .basin-intro, .works-strip, .basin-tools, .basin-hint, .basin-loader, .basin-fallback { display: none !important; }
  .basin-band, .basin-viewer { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; max-height: none !important; min-height: 0 !important; z-index: 99999 !important; }
` });
for (const s of shots) {
  await page.setViewportSize({ width: s.w, height: s.h });
  await page.waitForTimeout(200);
  await page.evaluate((pose) => window.__lido.setPose(pose, true), s.pose);
  await page.waitForTimeout(600);
  const raw = path.join(RAW, s.name + '.png');
  await page.screenshot({ path: raw });
  const out = path.join(IMG, s.name + '.webp');
  execFileSync('cwebp', ['-quiet', '-q', String(s.q), '-m', '6', '-metadata', 'none', '-af', raw, '-o', out]);
  console.log('wrote', out, fs.statSync(out).size, 'bytes');
}
// og image: 1200-wide JPEG crop of the fallback still
const ogTmp = path.join(RAW, 'og-lido.png');
execFileSync('sips', ['-Z', '1200', path.join(RAW, 'basin-fallback.png'), '--out', ogTmp]);
execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '72', ogTmp, '--out', path.join(IMG, 'og-lido.jpg')]);
console.log('og-lido.jpg', fs.statSync(path.join(IMG, 'og-lido.jpg')).size, 'bytes');
await browser.close();
