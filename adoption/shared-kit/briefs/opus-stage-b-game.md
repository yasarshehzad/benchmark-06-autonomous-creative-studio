# STAGE B — PREMIUM CREATIVE DIRECTION · PROJECT B (FENLIGHT, autonomous game)

You are the **Premium Creative Director** (Claude Opus, existing subscription session). You did not work on Stage A. DeepSeek V4.1 Flash 1214 designed and built Stage A independently. Your job is a specific, visual, testable direction that DeepSeek will implement in Stage B. **Do not write code or files; return the direction as your final message only.**

## Inspect the actual work (use Read; look, don't guess)
Workspace root: `.`
Read these in order:
1. Stage A report: `projects/game/stage-a/REPORT.md` (also QA: `projects/game/stage-a/evidence/qa_results.json`).
2. Images (open with Read):
   - `evidence/game/stage-a/key-states.jpg` — labelled 12-state overview (title, characters, belfry ground, interactions, progress, completion, mobile).
   - `projects/game/stage-a/evidence/01_overview_hero_1440.png`
   - `projects/game/stage-a/evidence/03_characters_wick_pell_1440.png`
   - `projects/game/stage-a/evidence/05_belfry_ground_level_1440.png`
   - `projects/game/stage-a/evidence/13_completion_cinematic_1440.png`
   - `projects/game/stage-a/evidence/15_waking_fen_explore_1440.png`
   - `projects/game/stage-a/evidence/06_ember_shrine_prompt_1440.png`
   - `projects/game/stage-a/evidence/07_ember_collected_progress_1440.png`
   - `projects/game/stage-a/blender/wick_preview.png` and `pell_preview.png`
   - `projects/game/stage-a/evidence/m02_touch_controls_start_390.png` and `m07_completion_card_390.png`
   - Optional Forma previews: `projects/game/stage-a/forma/belfry_preview.png`, `lantern_willow_preview.png`
Do not read anything under `repo/` or other projects.

## Brief
Create an entirely original, polished, playable miniature world from scratch (not CALA LUME, not a reskin) with a distinct setting, identity, playable character + supporting character, and a complete 3–5 minute exploration/objective loop. Forma is the principal pipeline for environment assets; Blender is the justified tool for organic characters. Desktop + touch controls, collisions, environmental movement/storytelling, original non-musical audio, fallback, automated QA, performance. Five-minute polish beats scope. No decorative microtext, fake specs/coords/chips; HUD functional only.

## Stage A in brief
FENLIGHT — The Drowned Belfry: a starlit marsh of five moss islets around a half-sunken belfry-campanile; Wick (small lamplighter with lantern-bud hat, coral raincoat, staff) gathers three lost lights (Ember/Reedmere, Moth/Mothrise armillary, Moss/Moonwell) with Old Pell (stilt-legged heron ferryman) and rings the belfry bell; the fen wakes (aurora, sparks, lanterns). 17 Forma assets (53.6k tris total), Blender Wick 45k tris/12 joints (Idle/Walk/Interact) + Old Pell 65k tris/14 joints (Idle/Talk), Three.js, custom sky/water/fireflies, 60 fps headless desktop at ~507k rendered tris / 1,246 draw calls; 60 fps mobile emulation at ~492k tris / 1,097 calls. Known gaps: draw calls high; characters rigid-weights/toy-like (no blink, no blended joints, Pell jaw/beak static, Wick ears tucked); aurora/moon weak; ground-level belfry surfaces dark; completion still subtle; no gameplay video; supporting NPC mostly static talk.

## What I need from you (return in this exact structure, 1000–1500 words, specific and decisive)

### 1. Verdict
3–5 sentences: what is genuinely worth keeping, what currently limits it from feeling like a premium finished indie game, and the single strongest opportunity. Do not be polite at the expense of clarity.

### 2. Keep (do not lose)
Bullet list of Stage A assets/decisions to preserve untouched or enhance additively (named files/assets/states).

### 3. Cut or simplify
Specific strings, UI elements, effects, visual devices or scope to remove/tone down. Include any decorative text/micro-label you can see. No new zones/features beyond the compact loop.

### 4. Art direction
- **One-sentence world/game direction** and the signature moment (what a player remembers/screenshots).
- **Palette with hex roles** (sky, water, stone, timber, hero accent, character contrast, danger/none).
- **Lighting & atmosphere:** key/fill/rim, moon/aurora, warm lantern pools vs cool marsh, fog density, bloom discipline, how title/hero, ground gameplay, and waking/completion differ.
- **Hero composition:** exact framing priorities for title/overview and principal ground-level gameplay views; what must be large; what to foreground/background; where the moon/belfry/lantern beams sit; camera height/FOV/pitch range.
- **Environment craft priorities (Forma/code, within existing 17 assets + additive variants only):** e.g. material/palette overrides, ground/path detail, vegetation, props, water, sky, particles; name 3–5 highest-leverage upgrades (not a wish list).
- **Character direction (Blender):** specific fixes for Wick and Old Pell — shape/silhouette/contrast, eyes/blink, weights, clips/pose/transitions, staff/lantern, waddle vs stride/ground contact, scale on screen, how Pell participates in the loop/completion.
- **Motion & game feel:** player speed/camera follow/responsiveness, crossfades, pickup/bell/completion choreography beats, ambient movement (wind, water, fireflies, cloth).
- **HUD/text direction:** exact visible strings allowed, sentence case, touch layout, completion card copy/CTA. Anything to delete.
- **Audio direction:** non-musical ambience/foley priorities (no music), 5–8 cue moments.

### 5. Prioritized Stage B build instructions (8–12 numbered items)
Each item: **Action** (specific, tied to named files/assets/systems), **Why**, **Acceptance evidence** (capture/measurement). Order by impact on perceived quality and risk. Include a compact scope guard and where to stop. Explicitly separate:
(a) items that improve craft/readability without scope expansion,
(b) limited additive polish allowed only after (a) passes.

### 6. Stage C focus (2–3 things)
What you will personally refine or tune in a limited final pass once Stage B is built (e.g. specific colour/lighting values, copy, camera constants, title/completion timing). Name the control files/values DeepSeek must expose for you (e.g. `stage-c/tuning.json` and `stage-c/theme.css`/copy), without expanding scope.

### 7. Acceptance tests for your direction
6–10 concrete stills/measurements/behaviours that would prove Stage B followed this direction and is better than Stage A (include mobile + performance).
