// Quick raw-scene capture helper for Stage B iteration.
// Usage: node projects/website/stage-b/tools/dev-capture.mjs <out.png> <WxH> <view> [mobile]
import { chromium } from 'playwright-core';
const out = process.argv[2] || 'projects/website/stage-b/evidence/dev/scene.png';
const [w, h] = (process.argv[3] || '1440x900').split('x').map(Number);
const view = process.argv[4] || 'whole-basin';
const mobile = process.argv[5] === 'mobile';
const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb'],
});
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
const page = await ctx.newPage();
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log('[' + m.type() + ']', m.text().slice(0, 500)); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 700)));
await page.goto('http://127.0.0.1:8111/?capture=1&quality=high', { waitUntil: 'domcontentloaded', timeout: 60000 });
try {
  await page.waitForFunction('window.__lidoReady === true', null, { timeout: 60000 });
} catch (e) {
  console.log('not ready', await page.evaluate(() => ({ ready: window.__lidoReady, reason: window.__lidoFallbackReason })));
}
await page.addStyleTag({ content: `
  .site-header, .basin-intro, .works-strip, .basin-tools, .basin-hint, .basin-loader, .basin-fallback { display: none !important; }
  .basin-band, .basin-viewer { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; min-height: 0 !important; max-height: none !important; z-index: 99999 !important; }
` });
await page.evaluate((v) => { window.__lido?.setView(v, { instant: true }); }, view);
if (process.env.POSE) await page.evaluate((p) => window.__lido.setPose(p, true), JSON.parse(process.env.POSE));
await page.waitForTimeout(900);
if (process.env.STATS) console.log(JSON.stringify(await page.evaluate(() => ({ stats: window.__lido.stats, cam: window.__lido.cameraState }))));
await page.screenshot({ path: out });
console.log('saved', out);
await browser.close();
