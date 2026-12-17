// Visible-text inventory of a page at a chosen viewport after full scroll-through.
// Usage: node scripts/text_inventory.mjs <url> <out.json> [width=1440] [height=900]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [url, out, w = '1440', h = '900'] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--hide-scrollbars', '--force-color-profile=srgb'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
await page.goto(url, { waitUntil: 'load', timeout: 60000 });
await page.waitForTimeout(1800);
const sh = await page.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < sh; y += Math.round(+h * 0.75)) { await page.evaluate(yy => window.scrollTo(0, yy), y); await page.waitForTimeout(140); }
await page.waitForTimeout(600);
const data = await page.evaluate(() => {
  const vis = el => {
    let n = el;
    while (n && n.nodeType === 1) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
      if (n.hasAttribute && n.hasAttribute('hidden')) return false;
      n = n.parentElement;
    }
    return true;
  };
  const leaves = [...document.querySelectorAll('body *')].filter(el => {
    if (!['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE'].includes(el.tagName) && el.children.length === 0 && el.textContent.trim().length > 0) return vis(el);
    return false;
  });
  const seen = new Set();
  const items = [];
  for (const el of leaves) {
    const t = el.textContent.trim().replace(/\s+/g, ' ');
    const key = t + '|' + (el.className || '') + '|' + el.tagName;
    if (seen.has(key)) continue; seen.add(key);
    const cs = getComputedStyle(el);
    items.push({ text: t.slice(0, 160), tag: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 60), size: parseFloat(cs.fontSize).toFixed(1), family: cs.fontFamily.split(',')[0].replace(/["']/g, ''), uppercase: cs.textTransform === 'uppercase', color: cs.color });
  }
  const words = items.reduce((a, b) => a + b.text.split(/\s+/).length, 0);
  const chars = items.reduce((a, b) => a + b.text.length, 0);
  return { title: document.title, lang: document.documentElement.lang, h1: [...document.querySelectorAll('h1')].map(e => e.textContent.trim().replace(/\s+/g, ' ')), items, count: items.length, words, chars,
    uppercaseStyled: items.filter(i => i.uppercase).length, tinyUnder12_5: items.filter(i => parseFloat(i.size) < 12.5).length,
    scrollHeight: document.documentElement.scrollHeight, scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth };
});
fs.writeFileSync(out, JSON.stringify(data, null, 2));
console.log(JSON.stringify({ title: data.title, lang: data.lang, textElements: data.count, words: data.words, chars: data.chars, uppercaseStyled: data.uppercaseStyled, tiny: data.tinyUnder12_5, h1: data.h1, overflowX: data.scrollWidth > data.innerWidth + 1 }));
await browser.close();
