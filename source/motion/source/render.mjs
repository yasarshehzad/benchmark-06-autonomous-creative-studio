#!/usr/bin/env node
/**
 * ORLA Stage A — deterministic frame renderer + H.264 encoder.
 *
 * Usage:
 *   node source/render.mjs --scene proto-a --out prototypes/proto-a-sundown-service.mp4 \
 *        [--duration 7.0] [--fps 24] [--width 1280] [--height 720] \
 *        [--audio source/audio/proto-a.wav] [--force] [--crf 16]
 *
 * - Starts the shared static server (scripts/serve.mjs) on 127.0.0.1:8113 if not already up.
 * - Opens source/player.html?scene=<scene>&capture=1 in real Chrome (ANGLE Metal).
 * - Steps frames at exact 1/fps using window.__MOTION.renderAt(t) → JPEG data URL.
 * - Resumable: existing frames in source/work/frames/<scene>-<w>x<h>/ are skipped unless --force.
 * - Encodes H.264 yuv420p + optional AAC sound bed, then stops the server it started.
 */
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STAGE = path.resolve(HERE, '..');
const ROOT = path.resolve(STAGE, '..', '..', '..');
const PORT = 8113;

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  if (i >= 0) {
    const v = process.argv[i + 1];
    return v === undefined || v.startsWith('--') ? true : v;
  }
  return def;
}
const scene = String(arg('scene', 'proto-a'));
const outRel = String(arg('out', `source/work/${scene}.mp4`));
const outPath = path.resolve(STAGE, outRel);
const W = parseInt(arg('width', '1280'), 10), H = parseInt(arg('height', '720'), 10);
const force = !!arg('force', false);
const crf = String(arg('crf', '16'));
const audioRel = arg('audio', '');
const audioPath = audioRel ? path.resolve(STAGE, String(audioRel)) : '';
const tag = `${scene}-${W}x${H}`;
const framesDir = path.join(HERE, 'work', 'frames', tag);
const logsDir = path.join(HERE, 'work', 'logs');
fs.mkdirSync(framesDir, { recursive: true });
fs.mkdirSync(logsDir, { recursive: true });
fs.mkdirSync(path.dirname(outPath), { recursive: true });
const logPath = path.join(logsDir, `render-${tag}.log`);
const logStream = fs.createWriteStream(logPath, { flags: 'a' });
const t0 = Date.now();
function log(...a) {
  const line = `[${new Date().toISOString()}] ${a.join(' ')}`;
  console.log(line); logStream.write(line + '\n');
}

async function serverUp() {
  try { const r = await fetch(`http://127.0.0.1:${PORT}/source/player.html`, { method: 'HEAD' }); return r.ok; } catch { return false; }
}
async function waitForServer(ms = 15000) {
  const t = Date.now();
  while (Date.now() - t < ms) { if (await serverUp()) return true; await new Promise(r => setTimeout(r, 250)); }
  return false;
}

let serverProc = null;
if (!(await serverUp())) {
  log('starting static server on', PORT);
  serverProc = spawn(process.execPath, [path.join(ROOT, 'scripts', 'serve.mjs'), path.join(STAGE), String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  if (!(await waitForServer())) { log('ERROR server did not come up'); process.exit(1); }
} else log('reusing server already listening on', PORT);

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb', '--autoplay-policy=no-user-gesture-required'],
});
let exitCode = 0;
try {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(180000);
  const browserLogs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) browserLogs.push(`[${m.type()}] ${m.text().slice(0, 400)}`); });
  page.on('pageerror', e => browserLogs.push(`[pageerror] ${e.message.slice(0, 800)}`));
  const url = `http://127.0.0.1:${PORT}/source/player.html?scene=${scene}&capture=1&w=${W}&h=${H}`;
  log('open', url);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__MOTION && (window.__MOTION.ready || window.__MOTION.error), null, { timeout: 120000 });
  const meta = await page.evaluate(() => {
    if (!window.__MOTION?.ready) return { error: window.__MOTION?.error || 'not ready' };
    return { duration: window.__MOTION.duration, fps: window.__MOTION.fps, meta: window.__MOTION.meta, width: window.__MOTION.width, height: window.__MOTION.height };
  });
  if (meta.error) throw new Error('Player boot error: ' + meta.error);
  const duration = parseFloat(arg('duration', String(meta.duration)));
  const fps = parseInt(arg('fps', String(meta.fps)), 10);
  let frames = Math.round(duration * fps);
  log(`scene=${scene} title="${meta.meta?.title}" duration=${duration}s fps=${fps} frames=${frames} ${W}x${H}`);
  // Warm-up render
  await page.evaluate(() => window.__MOTION.renderAt(0, { encode: false }));
  let rendered = 0, skipped = 0, totalMs = 0;
  for (let i = 0; i < frames; i++) {
    const fname = path.join(framesDir, `f_${String(i).padStart(5, '0')}.jpg`);
    if (!force && fs.existsSync(fname) && fs.statSync(fname).size > 1000) { skipped++; continue; }
    const t = i / fps;
    const res = await page.evaluate(({ t, q }) => {
      const data = window.__MOTION.renderAt(t, { format: 'image/jpeg', quality: q });
      return { data, ms: 0 };
    }, { t, q: 0.95 });
    const buf = Buffer.from(res.data.split(',')[1], 'base64');
    fs.writeFileSync(fname + '.tmp', buf); fs.renameSync(fname + '.tmp', fname);
    rendered++; totalMs += res.ms;
    if (i === 0 || i === frames - 1 || i % 12 === 0) log(`frame ${i + 1}/${frames} t=${t.toFixed(3)}s bytes=${buf.length} elapsed=${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  log(`frames done: rendered=${rendered} skipped=${skipped} wall=${((Date.now() - t0) / 1000).toFixed(1)}s`);
  if (browserLogs.length) log('browser console notes:\n' + browserLogs.slice(0, 20).join('\n'));
  // Encode
  const useAudio = audioPath && fs.existsSync(audioPath);
  if (audioPath && !useAudio) log('WARNING audio missing, encoding silent:', audioPath);
  const ffArgs = ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(fps), '-start_number', '0', '-i', path.join(framesDir, 'f_%05d.jpg')];
  if (useAudio) ffArgs.push('-i', audioPath);
  ffArgs.push('-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.0', '-r', String(fps), '-g', String(fps), '-movflags', '+faststart');
  if (useAudio) ffArgs.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest');
  ffArgs.push(outPath);
  log('ffmpeg', ffArgs.join(' '));
  await new Promise((resolve, reject) => {
    const p = spawn('/opt/homebrew/bin/ffmpeg', ffArgs, { stdio: ['ignore', 'inherit', 'inherit'] });
    p.on('exit', code => code === 0 ? resolve() : reject(new Error('ffmpeg exit ' + code)));
  });
  const st = fs.statSync(outPath);
  const summary = { scene, title: meta.meta?.title, duration, fps, frames, width: W, height: H, audio: useAudio ? path.relative(STAGE, audioPath) : null, out: outRel, bytes: st.size, elapsedWallSec: Math.round((Date.now() - t0) / 100) / 10, timestamp: new Date().toISOString(), browserNotes: browserLogs.length };
  log('DONE', JSON.stringify(summary));
  fs.writeFileSync(path.join(logsDir, `probe-${tag}.json`), JSON.stringify(summary, null, 2));
} catch (e) {
  exitCode = 1;
  log('ERROR', e?.stack || String(e));
} finally {
  await browser.close().catch(() => {});
  if (serverProc) { log('stopping server pid', serverProc.pid); try { serverProc.kill('SIGTERM'); } catch {} }
  logStream.end();
}
process.exit(exitCode);
