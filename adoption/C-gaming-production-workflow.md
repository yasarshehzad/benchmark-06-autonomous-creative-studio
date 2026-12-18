# C · Game production workflow (Fenlight-tested)

**Use when:** a small original browser game / explorable world must be designed, built and finished from scratch with a complete loop, original characters and measured quality.
**Canonical homes:** `game-development-framework` (`WORKFLOW.md`, `game-dev-orchestration`, `graphics-rendering`, `locomotion-quality`, `modular-environment-kit`, `game-ui-ux`, `game-testing`, `mobile-performance`, `visual-quality-gate`), `3d-asset-production` (`forma`, `blender`, `character-generation`, `rigging`, `animation`, `asset-optimisation`), `ai-development-playbook` (`failure-transparency`, `environmental-qa`, `character-qa`).
**Evidence:** Project B (**Fenlight**) Stage A/B/C, `evidence/game/`, `evidence/critics/`, `docs/reports/game.md`.

> **Dated model-allocation update — 18 December 2026 (supersedes the model routing written on 17 December 2026).** This workflow was piloted in Benchmark 06 under the former experimental split (DeepSeek V4.1 Flash 1214 production; verified Claude Opus 5.5 direction). The owner's **permanent model allocation policy** now governs every project: the strongest suitable available **Claude or Gemini** primary agent leads important, urgent, flagship, commercial and customer-facing work, orchestration/architecture, creative direction, concept and visual design, complex implementation, critical decisions and final QA. **GPT/Astra** may be used selectively for independent review, critical assessment and specialist tasks when allowances permit. **DeepSeek V4.1 Flash is supplementary only** — low-priority/non-customer side projects, research and experimentation, bounded delegated work under established direction/architecture, additional 3D asset production/optimisation, testing/troubleshooting/regression, documentation/repetitive work, later-phase support under a stronger primary, and isolated low-priority experiments where its limits are acceptable. **No fixed percentage.** Never silently downgrade the primary model because of quota pressure: record the blocker, continue only safe supplementary work, and ask the owner if the quality-critical path stays blocked. Canonical policy: `ai-development-playbook/skills/model-allocation-policy/SKILL.md`; premium-directed workflow: `ai-development-playbook/skills/premium-directed-production/SKILL.md`. B06's Stage A/B/C mechanics, gates and measurements remain valid evidence; model names below are updated to the permanent policy.


## C1. Premise, scope and vertical slice (Stage A → B direction)

1. **Original premise first:** one sentence (who you are, where, what you must do before time/light changes), a visual identity that cannot be mistaken for prior work (palette, light, architecture, material language), a clear completion image. Explore 3 concepts before committing; avoid islands/pastel villages/lamps from prior benchmarks.
2. **Keep the world compact:** target a 5-minute loop in a 40–60 m authored space with 3–4 zones; polished ground-level composition beats a large map. Write explicit non-goals (no inventories, combat, procedural biomes, day-night sliders unless they directly serve the loop).
3. **Vertical slice first (Stage A):** one controllable character, one supporting character, 3 interactions, a progress state, completion; playable end-to-end before art polish. Freeze with captures, report, `.forma` sources and metrics.
4. **Premium direction (strongest Claude/Gemini primary; B06 used verified Claude Opus 5.5):** review actual Stage A overview + ground + gameplay captures; return keep/cut/add, one-sentence world/character direction, palette/lighting roles, composition fixes, character silhouette/colour notes, gameplay/HUD/camera feel instructions, prioritized testable steps. Do not let direction expand scope beyond the compact loop.

## C2. Forma environment asset pipeline (principal authoring tool)

- Use `forma` 0.4.6 (check project pin; Salam City keeps its own 0.4.2 pin unless approved). Author `.forma` sources under `forma/`; compile each with `--scene --out <name>.glb --render <name>_preview.png --strict`; export a 4-view/preview image and asset list (name, purpose, parts, bbox, tris, material palette).
- **Model for the gameplay camera:** bevel major edges (`bevel("top_rim", …)` / `"vertical"` etc.), vary silhouette (roof pitches, arches, brackets, braces, steps, railings, brackets, lamps, pipes, signboards), group parts semantically, keep per-asset triangle budget sensible (a few k–30 k). Avoid giant single-mesh scenes; place multiple modular assets.
- **Kit composition for a zone:** landmark/hero (belfry/observatory/greenhouse), 2–3 building modules, connecting infrastructure (boardwalk/bridge/stairs/arcade), props (crates, benches, planters, posts, signs, boats/skiffs, banners), mechanisms (wheel/crank/gear/dial/bell) + authored ground/path geometry.
- **Material palette in Forma:** assign named materials with roughness/metallic/emissive values (Basic `mat("name", color=(r,g,b), roughness=…, metallic=…)`; emissive `emissive=(r,g,b)` on supported exports). For rich gradients/glow, add Three.js material overrides by material name after loading GLB.
- **Forma limits (documented):** polyhedral kernel for architecture/props, not organic sculpting/rigs; text3d works for signs if needed; water, fog, cloth, particles, sky and character skinning are code/Blender territory; test booleans keep compile fast; avoid adding heavy detail that only reads at 0.2 m.

## C3. Blender organic asset & character pipeline (justified exception)

1. **Character brief:** three silhouette hooks, proportions, palette, motion personality, gameplay readability at camera distance. Keep non-human/stylised designs where code/Blender can provide strong shape; avoid realistic human faces.
2. **Build scripted in Blender (`blender -b --python build_character.py`):** construct body/head/ears/muzzle/eyes/limbs/tail/clothing/props from subdivided, bevelled, shaped meshes (sculpt-like proportions, not plain primitives); use materials with clear colour separation; parent/skin to an armature; name bones/actions; create at least `Idle`, `Walk`, and an interaction/talk clip, plus optional `Run`/`Sit`/`Celebrate`.
3. **Animation clips:** procedural keyframes on bones (hip bob/sway, leg stride, arm swing, ear/tail follow-through, blink/breath, head turn, prop wave); make loops seamless and export actions as separate glTF animations. Keep root in place or document root motion; the game adds world translation.
4. **Ground contact:** foot geometry must touch the ground plane at the right phase; add soft contact shadow blob; test on ramps/stairs or keep movement on graded paths/terrain with foot height from ground function.
5. **Export & verify:** export `.glb` with skin + animations; re-import round-trip check (bones, clip names/durations, tri count, bounds, materials); record JSON report. Save source `.blend` or reproducible build script + previews (turnaround, face close-up, clip contact sheets).
6. **In-game state machine:** `Idle ↔ Walk/Run ↔ Interact/Talk` with crossfades (~0.18–0.3 s); scale movement speed to stride; face movement direction smoothly; supporting NPC turns head/body to player within radius, idles, plays talk gesture; doors/mechanisms animate around interactions.
7. **Other organic assets:** trees, vines, reeds, rocks or clouds may be Blender-scripted (or instanced low-poly code meshes) if Forma cannot express them; record the exception in the report.

## C4. Environment assembly, lighting and time-of-day

- **Analytic terrain + authored paths:** define a simple height function/terrace system; use authored path ribbons/boardwalk/stair meshes and flatten walkable zones; bound the play area with cliffs/water/railings; place Forma assets on designed terraces; collisions as circles/segments/AABBs for buildings/props + terrain height for player.
- **Ground quality:** avoid a single flat colour. Use procedural CanvasTextures / vertex colors / path strips (planks, flagstones, moss, wet sheen, sand) and contact darkening around buildings; scatter instanced grass/flowers/leaves/pebbles.
- **Motivated lighting:** a clear time-of-day identity (e.g. blue-hour dusk with warm practical windows, lanterns, emissive windows, cool sky/fog). Use hemisphere + directional key (shadows on hero zone) + a few local point lights; fog for depth; sky gradient shader; stars/moon; fireflies/pollen/leaves/birds/reeds/wind; water shader with sparkle/reflection. Keep local lights and shadow casters limited.
- **Composition first:** default spawn/hub camera must frame the hero landmark large in the first 2 seconds; main path leads the eye; ground-level compositions checked at gameplay camera; no lone flat ground planes. Place supporting character near the hub and a readable objective beacon/silhouette.
- **Performance:** merge static Forma geometry by material or use `BatchedMesh`/instancing; texture sizes ≤1024–2048; DPR cap; postprocessing only if headless desktop stays comfortably 60 fps and mobile coarse mode has a lighter profile (disable bloom/grade); measure fps/tris/calls at fixed views.

## C5. Gameplay loop, controls and HUD

- **Minimal complete loop:** explore (collect N distinct interactables or visit zones) → optional supporting-character hint/talk → operate the central mechanism → satisfying completion sequence (environment transforms: light blooms, mechanism turns, particles, bell/chime, clear end card with replay/continue). Each pickup/interaction should visibly change world/state.
- **Desktop:** WASD/arrows move, Shift hurry optional, E/Space interact, mouse/touch drag orbit/look, Esc closes overlays, buttons keyboard-focusable. **Touch:** virtual joystick (left) + drag look on right scene + large Interact/objective button; 44 px targets; tested at 390×844 with coarse pointer.
- **Collision & bounds:** blockers for buildings/water/edges; smooth sliding along circles; keep player out of geometry; ground snapping on slopes; clamp within play radius.
- **HUD subtraction:** keep only functional elements: small wordmark, objective line (updates with progress, e.g. “Find the three sun-seeds · 1/3”), interaction prompt near target, touch joystick/interact, audio/settings if needed, completion card. Sentence case, no uppercase micro-labels, no stats/coords/engine credits/default text under 12.5 px; stats panel only via `?stats=1`. No paragraphs of instructions; teach with one short hint line that retires.
- **Fallback & loading:** short atmospheric loading state with progress; static designed fallback if WebGL unavailable or context lost (title, reason, retry, representative image/poster); `?fallback=1` hook for QA; game data exposed via `window.__GAME`/`__dbg` for automated tests.
- **Audio:** original non-musical environmental/foley bed via WebAudio: ambience (wind/water/marsh), randomized creature/bird chirps, footsteps, interaction clicks/whooshes, chimes/bell at completion (foley-like, no song/melody bed); start after user gesture; mute toggle.

## C6. Automated QA, recording and acceptance

- **Scripted checks real Chrome (1440×900 + 390×844 coarse):** 0 console/page errors, failed requests; canvas mounts, fallback works (`?fallback=1`); movement changes player position; collisions block route; interaction increments progress; all required collectables/mechanisms reachable; completion state reached; dialogue opens/closes; touch joystick + interact works; desktop keys work; objective text matches state; text inventory has no decorative microtext; no overflow.
- **Performance:** 6 s rAF after warm-up at hub/gameplay and completion view; report fps/p95, tris, draw calls, texture/asset bytes; check mobile coarse-pointer profile (no heavy post).
- **Recording:** start a local server; drive a scripted real playthrough (keyboard + teleports only for camera pacing where noted; no fake state) and capture frames or Playwright video → ffmpeg H.264 1440×900 24/30 fps with UI visible; sample frames to confirm the recording shows movement, interaction, progress and completion. Note any capture-only camera choices.
- **Visual evidence:** native-aspect sheets for overview/hub, ground views, characters (turnaround + in-game), each interaction, completion, mobile; Stage A/B/C matched captures; optional recording.
- **Critics/owner:** keep the strongest prior assets; fresh read-only blind critics on neutral stage labels (strongest suitable independent model/session where allowances permit; same-model disclosed if not); report scores + spread + unassessed motion. AI critic scores are evidence, not proof of exceptional quality; owner plays the game, reviews animation/audio and gives final acceptance.

## C7. Common failure modes and fixes

| Failure | Fix |
|---|---|
| Hero asset tiny from far camera | Move spawn/hub camera close; frame landmark large; ground-level captures |
| Flat empty ground / box buildings | Authored Forma kit with trims/bevels/braces/roofs/railings; textured path ribbons, vegetation scatter, contact darkening |
| Primitive cast | Scripted Blender sculpt + rig + clips; strong silhouette/colour; supporting character behaviour |
| Scope kills fps/craft | Cut zones/features; batch/merge; keep one hero zone, one supporting character, one mechanism; measure |
| HUD clutter | Functional-only HUD; text inventory; default stats hidden behind `?stats=1` |
| Unclear objective or dead loop | Objective line updates; visible interaction prompts; world state transforms on each step; completion card with replay |
