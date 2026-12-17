#!/usr/bin/env node
// Batch stills for ORLA Stage B. Assumes static server on 127.0.0.1:8113 serving stage-b/.
// Usage: node source/stills.mjs <jobs.json | inline JSON>
// job: { scene, w, h, out, times: [t...], fmt: 'jpg'|'png' }
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const arg = process.argv.slice(2);
let jobs;
if (arg[0] && fs.existsSync(arg[0])) jobs = JSON.parse(fs.readFileSync(arg[0], 'utf8'));
else jobs = JSON.parse(arg[0]);
if (!Array.isArray(jobs)) jobs = [jobs];

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb', '--autoplay-policy=no-user-gesture-required'],
});
let failed = false;
try {
  for (const job of jobs) {
    const W = job.w || 1280, H = job.h || 720, fmt = job.fmt || 'jpg';
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.setDefaultTimeout(180000);
    const logs = [];
    page.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text().slice(0, 600)}`); });
    page.on('pageerror', e => logs.push(`[pageerror] ${e.message.slice(0, 1200)}`));
    await page.goto(`http://127.0.0.1:8113/source/player.html?scene=${job.scene}&capture=1&w=${W}&h=${H}${job.q ? '&' + job.q : ''}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__MOTION && (window.__MOTION.ready || window.__MOTION.error), null, { timeout: 120000 });
    const boot = await page.evaluate(() => ({ ready: window.__MOTION?.ready, err: window.__MOTION?.error || null, src: window.__MOTION?.controlSource }));
    if (!boot.ready) { console.error('BOOT ERROR', job.scene, boot.err, logs.join('\n')); failed = true; await ctx.close(); continue; }
    fs.mkdirSync(path.dirname(job.out), { recursive: true });
    for (const t of job.times || [0]) {
      const t1 = Date.now();
      const res = await page.evaluate(({ t, fmt }) => {
        const data = window.__MOTION.renderAt(t, { format: fmt === 'png' ? 'image/png' : 'image/jpeg', quality: 0.95 });
        return { data, ms: 0 };
      }, { t, fmt });
      const buf = Buffer.from(res.data.split(',')[1], 'base64');
      const name = ((job.times && job.times.length > 1) || job.suffix) ? `${job.out}-t${String(t).replace('.', '_')}.${fmt}` : `${job.out}.${fmt}`;
      fs.writeFileSync(name, buf);
      console.log(`saved ${name} ${W}x${H} t=${t} ${Date.now() - t1}ms`);
    }
    if (logs.length) console.log('LOGS', job.scene, logs.filter(l => !l.includes('404')).slice(0, 8).join('\n'));
    await ctx.close();
  }
} finally { await browser.close(); }
process.exit(failed ? 1 : 0);
