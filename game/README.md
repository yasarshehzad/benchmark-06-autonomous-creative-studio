# Fenlight — prototype (Stage B)

Static playable build. From the workspace root:

```bash
node scripts/serve.mjs projects/game/stage-b/prototype 8112
# open http://127.0.0.1:8112/            (add ?tune=1 to hot-reload copy/tuning/theme, ?fallback=1 to preview the fallback panel)
```

- `index.html` — entry, HUD, overlays, touch controls, WebGL fallback
- `dist/main.js`, `dist/main.css` — esbuild bundle (three.js + game); rebuild from this directory:
  ```bash
  ../../../../node_modules/.bin/esbuild src/main.js --bundle --minify --format=esm \
    --outfile=dist/main.js --log-level=warning --external:/assets/fonts/*
  ```
- `copy.json` — every visible string (read at runtime)
- `tuning.json` — lighting, camera, player, timings, particle counts, glow + material overrides (read at runtime)
- `theme.css` — UI colour/type/spacing tokens (read at runtime; loaded before `dist/main.css`)
- `assets/models/*.glb` — 17 Forma environment GLBs + `wick.glb` / `pell.glb` (character specialist)
- `assets/fonts/*.woff2` — local Fraunces + Hanken Grotesk
- `src/main.js`, `src/style.css`, `src/audio.js` — source

Controls: WASD/arrows + drag look (wheel zoom 6–20 m), `E`/Space/Enter interact, `M` mute. Touch: left joystick, drag anywhere to look, round interact button labelled with the prompt verb. QA hooks live on `window.__fen` (see `../REPORT-env.md`).
