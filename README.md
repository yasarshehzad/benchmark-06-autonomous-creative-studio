# Benchmark 06 — The Autonomous Creative Studio

**Three original works. One production system.**
DeepSeek V4.1 Flash 1214 production × verified Claude Opus 5.5 creative direction.

> **Dated model-allocation supersession — 18 Dec 2026.** This repository records Benchmark 06 as run on 17 December 2026 under the former experimental split (DeepSeek production + verified Claude Opus 5.5 direction). The owner's **permanent model allocation policy** now governs all new work: strongest suitable available **Claude or Gemini** primary leads important, flagship, commercial and customer-facing projects, orchestration, creative direction, complex implementation and final QA; GPT/Astra may selectively review; **DeepSeek V4.1 Flash is supplementary only** (bounded/delegated tasks, research, additional 3D assets, tests, docs, later-phase support, low-priority side projects). No fixed percentage; never silently downgrade on quota. Canonical policy lives in `ai-development-playbook/skills/model-allocation-policy/SKILL.md`; premium-directed workflow in `skills/premium-directed-production/SKILL.md`. Report answer 13 is superseded; scores and B06 evidence are unchanged.

**Showcase:** https://yasarshehzad.github.io/benchmark-06-autonomous-creative-studio/

## What is here

| Path | What it is |
|---|---|
| [`index.html`](index.html) | Restrained studio showcase: method, three projects, evidence hub links, adoption package |
| [`website/`](website/index.html) | **Deep End** — fictional contemporary gallery inside a drained lido; live Three.js exhibition basin, 5 views, works strip, fallback, mobile (Stage C final) |
| [`website/stage-a/`](website/stage-a/prototype/index.html) | Deep End Stage A prototype + 3 concept pages (DeepSeek independent) |
| [`game/`](game/index.html) | **Fenlight** — original playable marsh fable (Stage C final; desktop + touch, 17 Forma assets, two Blender characters, complete loop) |
| [`game/stage-a/`](game/stage-a/prototype/index.html) | Fenlight Stage A playable prototype (DeepSeek independent) |
| [`motion/`](motion/index.html) | **ORLA Aperitivo** campaign page: 28.5 s branded + typography-free hero, 14 s vertical, 6 s cutdown, 4 key visuals, Stage A prototypes (all films in `motion/films/`) |
| [`evidence/`](evidence/index.html) | Matched comparison sheets, raw QA JSON, media probes, blind critic outputs, freeze manifests |
| [`reports/`](reports/index.html) | Final report with 13 answers, project/comparison/critic/performance/QA/subtraction/usage/preservation reports, Opus directions, adoption package, stage C refinements |
| [`adoption/`](adoption/) | Shared studio kit (scripts + prompt templates), regenerated patches and the five open, unmerged knowledge-repository PRs |
| [`source/`](source/) | Website/Game/Motion production sources, Forma `.forma`+`.glb`, Blender scripts, stage builder reports |

## Headline results

| Project | Stage A → B → C blind weighted mean* | Measured proof |
|---|---:|---|
| Deep End (website) | 83.50 → 88.59 → 88.67 | 60.2 fps · 126 draw calls · 5.9 KB + 168 KB gzip JS · 5 bands / 4,446 px · 0 errors · 0 micro-labels / 0 text <14 px |
| Fenlight (game) | 80.62 → 85.56 → 86.53 | 1,246 → 275 draw calls · 60 fps desktop · 59–60 fps mobile explore (DPR 2 emulation) · 17 Forma assets · 2 characters · 47.2 s recording |
| ORLA Aperitivo (motion) | 73.85 → 84.27 → 84.61 | 28.5 s / 14 s / 6 s at 1080p 24 fps · −16.5 to −16.7 LUFS · text 0/2/2/1 · 4 key visuals · 4 min 24 s re-render |

\*Two fresh same-model (DeepSeek V4.1 Flash 1214) blind critics per project, neutral shuffled labels, 85% rubric weight coverage (motion/interaction and technical performance unassessed from stills). Not human experts; owner acceptance remains the final gate.

## How it was made (historical record — former allocation)

- **Stage A — DeepSeek independent:** 3 concepts/directions + representative prototype/films per project, frozen.
- **Stage B — Opus direction + DeepSeek production:** verified `claude-opus-5-5` read real captures and wrote a specific keep/cut/add direction; DeepSeek specialists built; frozen.
- **Stage C — Opus control-only refinement:** Opus edited only 3 runtime control files per project (theme/copy/scene|timeline|tuning); DeepSeek re-rendered/re-captured and ran QA; frozen.

*Under the permanent policy (18 Dec 2026), this Stage A/B/C freeze-and-control mechanics transfers to a strongest Claude/Gemini primary with DeepSeek supplementary; the DeepSeek-primary split above is historical evidence only.*

**Costs:** incremental $0.00. Existing OpenCode Go subscription reported $0 per step; existing Claude Code team subscription list-price equivalent $9.05 across 8 calls (2 probes, 3 directions, 3 refinements). See [`reports/usage.html`](reports/usage.html).

## Honest limits

- Same-model blind critics on stills only; no human has yet viewed ORLA with sound or played Fenlight for a natural five-minute session.
- Headless M4 Pro Chrome only; no physical phone, Safari/Firefox or thermal test.
- Deep End's live 3D is still stylised/pale; baked hero/work stills were not re-rendered after Stage C live-scene edits.
- Fenlight missed its 300k / 220k triangle targets (≈383k desktop / 359k mobile), mobile cinematic ≈50 fps in QA, and the gameplay camera is farther/higher than ideal; roof specular streak persists.
- ORLA missed strict warm-pixel and mean-motion targets; synthetic ripple rings, a flat hovering slice and Flutes key-visual seams remain.
- Evidence incidents (blank auto-preview sheet, initial motion critic pair archived, two stale Stage C preview stills in the final motion critic board) are disclosed in [`reports/critics.html`](reports/critics.html) and [`reports/motion.html`](reports/motion.html). No score was changed after results.

## Local preview

```bash
# from a workspace containing the original source projects (or just this repo for static viewing)
node scripts/serve.mjs repo 8806   # serves static files with Range support
# http://127.0.0.1:8806/
```

The static repo can be served by any Range-capable static server / GitHub Pages. `website/`, `game/` and `motion/` are browser-ready (bundled; no npm install).

## Provenance

All three projects are **fictional** originals created for Benchmark 06. Nothing here represents Saffron Gallery, *I Am Muslim*, PADEL Coach, The First Time or any real product/business. Fonts are OFL via Fontsource; libraries three.js (MIT), Playwright (Apache-2.0), esbuild (MIT), ffmpeg, Forma 0.4.6 and Blender 5.2.5. No stock, music, paid APIs or external image generators were used. Previous benchmarks (02–05) were not modified; see [`reports/preservation.html`](reports/preservation.html).
