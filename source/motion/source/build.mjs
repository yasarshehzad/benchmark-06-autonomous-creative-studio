#!/usr/bin/env node
// Bundle the ORLA motion player. Usage: node source/build.mjs
import { build } from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, 'dist', 'bundle.js');
fs.mkdirSync(path.dirname(out), { recursive: true });
const t0 = Date.now();
await build({
  entryPoints: [path.join(here, 'src', 'main.js')],
  bundle: true,
  format: 'iife',
  target: ['chrome120'],
  outfile: out,
  minify: false,
  sourcemap: false,
  legalComments: 'none',
  logLevel: 'info',
});
console.log(`[build] wrote ${out} (${(fs.statSync(out).size / 1024).toFixed(0)} KB) in ${Date.now() - t0} ms`);
