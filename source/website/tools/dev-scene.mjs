import { chromium } from 'playwright-core';
const out = process.argv[2] || 'projects/website/stage-a/evidence/dev/basin-raw.png';
const [w, h] = (process.argv[3] || '1440x900').split('x').map(Number);
const view = process.argv[4] || 'basin';
const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb'],
});
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
page.on('console', m => { if (['error','warning'].includes(m.type())) console.log('['+m.type()+']', m.text().slice(0, 400)); });
page.on('pageerror', e => console.log('[pageerror]', e.message.slice(0, 500)));
await page.goto('http://127.0.0.1:8101/prototype/?capture=1&quality=high', { waitUntil: 'domcontentloaded', timeout: 60000 });
try { await page.waitForFunction('window.__lidoReady === true', null, { timeout: 60000 }); } catch(e) { console.log('not ready', await page.evaluate(() => ({ready: window.__lidoReady, err: window.__lidoFallbackReason}))); }
await page.evaluate((view) => {
  const l = window.__lido; if (l) l.setView(view, {instant:true});
  document.querySelector('.site-header').style.display='none';
  document.querySelector('.basin-ui').style.display='none';
  document.querySelector('.basin-fallback').style.display='none';
  const b = document.querySelector('.basin'); b.style.position='fixed'; b.style.inset='0'; b.style.height='100vh'; b.style.width='100vw'; b.style.zIndex=9999; b.style.maxHeight='none';
}, view);
if (process.env.POSE) {
  await page.evaluate((p) => window.__lido.setPose(p, true), JSON.parse(process.env.POSE));
}
if (process.env.EVAL) {
  await page.evaluate(process.env.EVAL);
}
await page.waitForTimeout(1200);
await page.screenshot({ path: out });
console.log('saved', out);
await browser.close();
