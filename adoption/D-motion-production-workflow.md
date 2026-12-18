# D · Motion & commercial product film workflow (ORLA Aperitivo-tested)

**Use when:** a fictional or real physical product needs a premium campaign film, vertical social cut, short cutdown, key visuals and reusable source.
**Canonical homes:** `video-motion-production` (`code-based-motion`, `product-explainers`, `video-quality`, `research/code-motion.md`), `design-system-library` (design references / brand), `3d-asset-production` (product model, materials).
**Evidence:** Project C (**ORLA Aperitivo**) Stage A/B/C, `evidence/motion/`, `docs/reports/motion.md`.

> **Dated model-allocation update — 18 December 2026 (supersedes the model routing written on 17 December 2026).** This workflow was piloted in Benchmark 06 under the former experimental split (DeepSeek V4.1 Flash 1214 production; verified Claude Opus 5.5 direction). The owner's **permanent model allocation policy** now governs every project: the strongest suitable available **Claude or Gemini** primary agent leads important, urgent, flagship, commercial and customer-facing work, orchestration/architecture, creative direction, concept and visual design, complex implementation, critical decisions and final QA. **GPT/Astra** may be used selectively for independent review, critical assessment and specialist tasks when allowances permit. **DeepSeek V4.1 Flash is supplementary only** — low-priority/non-customer side projects, research and experimentation, bounded delegated work under established direction/architecture, additional 3D asset production/optimisation, testing/troubleshooting/regression, documentation/repetitive work, later-phase support under a stronger primary, and isolated low-priority experiments where its limits are acceptable. **No fixed percentage.** Never silently downgrade the primary model because of quota pressure: record the blocker, continue only safe supplementary work, and ask the owner if the quality-critical path stays blocked. Canonical policy: `ai-development-playbook/skills/model-allocation-policy/SKILL.md`; premium-directed workflow: `ai-development-playbook/skills/premium-directed-production/SKILL.md`. B06's Stage A/B/C mechanics, gates and measurements remain valid evidence; model names below are updated to the permanent policy.


## D1. Creative campaign development

1. **Product brief:** pick a physical product whose materials and behaviour can be modelled convincingly (glass, metal, wood, ceramic, liquid, ice, fruit, paper, fabric, mist/fizz) and which offers a visual transformation, ritual or kinetic move. Avoid prior categories (no AUBE lamp) and human-actor-dependent stories.
2. **Three campaign directions, actually animated:** do not choose from moodboards or stills. Produce a 4–8 s animated prototype per direction (720p/24 fps is enough) with distinct motion families, e.g.:
   - *Botanical / atmospheric* — macro textures, droplets, slow lateral drift, color saturated in light;
   - *Graphic / kinetic studio* — colour-blocked studio, levitation/spin, orbiting particles, bold type timing;
   - *Ritual / table narrative* — lived-in table, hand-like choreography of objects, pour/fizz/ice, warm sun.
   Evaluate each prototype in motion terms: what moves, camera path, easing, beat timing, transition, product legibility, text need, sound potential. Record a contact sheet and a written motion critique. Pick or fuse the strongest for Stage A.
3. **One-page campaign idea:** brand name, product, one-line promise, palette roles, type roles, material story, motion principles (e.g. “gravity is optional; liquid is the clock; light reveals material”), sound palette (non-musical foley/ambience only), text moments budget.

## D2. Canonical product model & materials

- **One canonical model** powers all cuts, key visuals, viewer/turntable and prototypes. Build it as a scripted Three.js factory (or Blender script → GLB) with real proportions, readable silhouette, crafted details (bevels, caps, seams, label band, base/top tooling), not stacked primitive cylinders. If a Blender `.glb` is canonical, the web player loads the same file; record tri counts, bounding box, materials and regeneratable source.
- **Material truth:** use physical materials (transmission/ior/thickness/roughness for glass; clearcoat/liquid tint; metalness + directional roughness for brushed metal; wood grain texture; ice/fruit/mint textures via procedural CanvasTexture or Blender textures). Use a purpose-built environment/PMREM (`RoomEnvironment` or authored softbox cards) plus motivated key/rim lights. Add grounded contact shadow (soft blob/shadow map) and gentle bloom/ACES grade; avoid over-bloom and crushed blacks.
- **Label/packaging:** draw label/typography with canvas text at high resolution or HTML/CSS overlay in poster; no garbled AI lettering. Keep real product facts consistent; invented product claims are allowed only as clearly fictional brand copy, and no fake lab specs/numbers.
- **Originality & licensing:** no real brand names/logos/trade dress; self-hosted OFL fonts; procedural textures or owned sources; keep a provenance/manifest.

## D3. Deterministic timeline, choreography and transitions

- **Single timeline function `renderAt(t)`** per scene/cut (Three.js + optional GSAP math in JS). No wall-clock randomness: seed all particle positions; derive every state from `t`.
- **Timing first:** write a beat/shot table (start–end, shot, camera move, product action, light change, transition, text cue, sound cue). Typical 24 s hero: 5–7 shots, 2.5–4.5 s each; vertical 12 s: 4–5 beats with faster hook; cutdown 6 s: hook → product hero → brand.
- **Easing:** cubic/quintic in-out, custom overshoots/detents (`detent(x)` with slight overshoot), no default linear slides; stagger offsets for secondary motion; long settles, short holds.
- **Purposeful camera:** dolly-in, lateral track, orbit arc, macro rack focus (fade/blur), crane-up, overhead top-down; one motivated camera idea per shot; smooth spline or eased keyframe positions and FOV; never jitter.
- **Physical transitions:** liquid ripple/wave wipe, light bloom bridge, bottle spin match-cut, droplet refraction wipe, cap drop/land; avoid plain crossfades between every shot; one transition can be a clean hard cut for rhythm.
- **Particles/fluids:** bubbles rising with seeded size/speed, droplets orbiting on splines with ease, splash crown using instanced spheres/ellipsoids, liquid surface as shader plane mesh with vertex waves; cap/ice/herb motion tied to beats.
- **Text rules:** typography-free master has **0 text during picture construction**. Branded master adds **≤3 purposeful moments**: product name, campaign line, brand end-card; readable ≥1.2 s at phone size; high contrast; no corner labels, charts, specs, captions or material stamps.
- **Aspect ratios:** write layouts from normalized coordinates/aspect params; re-compose (not crop) for 9:16 vertical (product larger, safe areas top ~12% / bottom ~18%, text within central safe zone), 1:1 optional; 6 s cutdown is its own edit (not a trim of the last 6 s).

## D4. Render, sound and finishing pipeline

1. **Player/capture:** `player.html?scene=<cut>&capture=1` with fixed canvas size per cut (1920×1080 / 1080×1920), `window.__MOTION.renderAt(t)` returns JPEG data URL (quality ~0.95) after composer render + text layer draw. Warm up shaders at several times before capturing.
2. **Frame capture:** Playwright-core + system Chrome ANGLE Metal; per-frame files `f0000.jpg…` under external SSD; skip existing frames for resume; `gpu_queue.sh` serialises; meta JSON stores scene, duration, frames, fps, text moments, capture time.
3. **Encode:** ffmpeg `-framerate 24 -i f%04d.jpg` → libx264 high yuv420p bt709, CRF 17–19 master + AAC 192k 48 kHz stereo, `+faststart`; 720p/vertical web siblings CRF ~23 AAC 128k. Keep masters under hosting file limits or provide web sibling links.
4. **Non-musical sound design:** local DSP/nodes or procedural synthesis only, no music. Build separate stem functions (ambience, fizz/bubbles, cap/glass clicks, pour, ice, leaf/herb swish, low “body” hits without melody) and mix per cue sheet; normalize to about −16 LUFS integrated / true peak ≤ −1 dBFS (measure with EBU R128); no clipping; branded and typography-free masters share identical audio. Record cue sheet and audio hash.
5. **Frame/QA gates:** contact sheet ≥8 equally spaced frames per cut; full-res key frames; ffprobe every master & sibling; loudness/peak; text-moment timings verified against frames; check start frame and final brand frame; inspect for artifacts/console errors; record capture & encode times.
6. **Key visuals:** 3 original posters/stills (e.g. hero packshot, ingredient/material macro, graphic colour-block) rendered from the canonical model/scene at 2K/3K or composed via code; art-directed titles, campaign line, brand; export web JPG/WebP + full-size; no stock, no fake specs.
7. **Viewer & campaign page:** lightweight static campaign page with hero film (web 720p), timed text inventory, typography-free cut, vertical, 6 s cutdown, key visuals, product turntable/interactive viewer and downloadable source/prototypes. No decorative microcopy.

## D5. Reusable templates & source handover

- `source/src/{product,timeline,core,audio}.js` (or `.mjs`), `player.html`, `build.mjs`, `render.mjs`, `sound.mjs`, `fonts/`, `prototypes/`, `scripts/`.
- `templates/` or config block for new product: brand palettes, text moments, cut durations, product factory registration. A new product needs only a new factory + beat table + copy config.
- Document regenerate commands (build → serve → render → encode → probe) and keep canonical GLB if one exists.

## D6. Acceptance checklist

- [ ] Original fictional brand/product identity; 3 distinct directions with animated prototypes + contact sheets; selection justified from motion.
- [ ] Canonical 3D product model with source; one model used across all cuts/key visuals.
- [ ] Hero 20–30 s (16:9 1080p), vertical 10–15 s (9:16 1080p), 6 s cutdown; typography-free + branded hero; 3 key visuals.
- [ ] Typography-free = 0 text frames; branded ≤3 purposeful moments; zero decorative labels/specs/numbers; copy truthful for fictional brand.
- [ ] Non-musical sound design, measured loudness/peak; audio sync to picture beats; 0 music.
- [ ] Media probes + dense frame sheets + real render logs; motion principles documented; blind still critics mark motion unassessed; owner viewing remains decisive.
- [ ] Reusable source/templates, provenance/licences, source handover manifest.
