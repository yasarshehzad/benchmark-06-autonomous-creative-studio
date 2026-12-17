# FENLIGHT — prototype

Static playable build. From the workspace root:

```bash
node scripts/serve.mjs projects/game/stage-a/prototype 8102
# open http://127.0.0.1:8102/
```

- `index.html` — entry, HUD, overlays, touch controls, WebGL fallback
- `dist/main.js`, `dist/main.css` — esbuild bundle (three.js + game)
- `assets/models/*.glb` — 17 Forma environment GLBs + `wick.glb` + `pell.glb` from Blender
- `assets/fonts/*.woff2` — local Fraunces + Hanken Grotesk
- `src/main.js`, `src/style.css`, `src/audio.js` — source

Rebuild bundle (from this directory):

```bash
../../../../node_modules/.bin/esbuild src/main.js --bundle --minify --format=esm \
  --outfile=dist/main.js --log-level=warning --external:/assets/fonts/*
```

Controls: WASD/arrows + drag look (wheel zoom), `E`/Space/Enter interact, `M` mute. Touch: left joystick, drag anywhere to look, round interact button. QA hooks live on `window.__fen` for the evidence harness in `../qa/capture.cjs`.
