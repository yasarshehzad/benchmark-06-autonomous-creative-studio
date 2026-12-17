// B06 screenshot helper. Usage: node scripts/shot.mjs <url> <out.png> [width] [height] [waitExpr] [postEval] [fullPage=0]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
const [url, out, w = '1440', h = '900', waitExpr = '', postEval = '', full = '0'] = process.argv.slice(2);
if (!url || !out) { console.error('usage: shot.mjs <url> <out.png> [w] [h] [waitExpr] [postEval] [full=0]'); process.exit(1); }
const width = parseInt(w, 10), height = parseInt(h, 10);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb', '--autoplay-policy=no-user-gesture-required'],
});
const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const logs = [];
page.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text().slice(0, 240)}`); });
page.on('pageerror', e => logs.push(`[pageerror] ${e.message.slice(0, 300)}`));
page.on('requestfailed', r => logs.push(`[reqfail] ${r.url().slice(0, 160)} ${r.failure()?.errorText || ''}`));
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
if (waitExpr) {
  try { await page.waitForFunction(waitExpr, null, { timeout: 90000 }); }
  catch (e) { logs.push('[wait-timeout] ' + waitExpr); }
}
if (postEval) {
  try { const r = await page.evaluate(postEval); if (r !== undefined) console.log('eval →', typeof r === 'string' ? r : JSON.stringify(r).slice(0, 2000)); }
  catch (e) { logs.push('[eval-error] ' + e.message.slice(0, 300)); }
}
await page.waitForTimeout(700);
await page.screenshot({ path: out, fullPage: full === '1' });
console.log('saved', out, `${width}x${height}`, logs.length ? '\n' + logs.join('\n') : '(no console errors)');
await browser.close();
