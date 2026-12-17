# STAGE C — PREMIUM FINAL REFINEMENT · PROJECT B (FENLIGHT, autonomous game)

You are the **Premium Creative Director** (Claude Opus, verified session). You wrote the Stage B direction; DeepSeek built it. Now perform the **limited final refinement pass yourself** by directly editing only the runtime control files in `projects/game/stage-c/`. No new features, no code edits, no scope expansion.

Workspace root: `.`.

## Read / look first
1. Your Stage B direction: `docs/directions/game-stage-b.md` (especially §6 Stage C focus and §7 acceptance tests).
2. Builder reports: `projects/game/stage-b/REPORT-env.md` (what was implemented, measured deltas, tuning values the builder raised: exposure 1.5, moon 1.95, hemi 0.85, rim 1.15, plus honest gaps) and `projects/game/stage-b/REPORT-characters.md`.
3. **Open these Stage B images with Read** (actual built state):
   - `projects/game/stage-b/evidence/env/01_title_hero_1440.png`
   - `projects/game/stage-b/evidence/env/02_start_pell_speech_1440.png`
   - `projects/game/stage-b/evidence/env/04_ember_lift_1440.png`
   - `projects/game/stage-b/evidence/env/07_after_ember_outside_reedmere_1440.png`
   - `projects/game/stage-b/evidence/env/10_bell_plus2_1440.png`
   - `projects/game/stage-b/evidence/env/11_bell_plus5_1440.png`
   - `projects/game/stage-b/evidence/env/12_completion_card_1440.png`
   - `projects/game/stage-b/evidence/env/14_ground_belfry_vista_1440.png`
   - `projects/game/stage-b/evidence/env/m01_title_390.png`, `m05_pell_speech_390.png`, `m08_completion_card_390.png`
   - `projects/game/stage-b/blender/wick_preview.png`, `wick_preview_3q_behind.png`, `pell_preview.png`, `pell_preview_3q_behind.png`
   - For the Stage A→B jump: `evidence/game/stage-a/key-states.jpg` (Stage A) vs current images above.
4. Inspect the control files you may edit in `projects/game/stage-c/prototype/`:
   - `tuning.json` (all runtime lighting/camera/timings/particles/glow/materials)
   - `theme.css` (UI colour/type/panel tokens)
   - `copy.json` (all visible strings)
   (These are loaded at runtime; no rebuild needed. `?tune=1` hot reloads, and the producer will capture fresh Stage C evidence.)

## What to deliver
- **Edit ONLY** `projects/game/stage-c/prototype/tuning.json`, `theme.css`, `copy.json` (and write `projects/game/stage-c/REFINEMENT.md`). Do not touch any other file, script, asset or folder. JSON must stay valid; CSS must stay valid.
- Make **≤6 targeted refinements** (small, surgical, decisive) that improve the built game against your Stage B direction and what you see:
  - Lighting/colour: e.g. check title vs gameplay luminance balance; the title moon is pale/cool; warm belfry pools maybe too hot/cool; night water/sky values; bloom; exposure; waking deltas; keep belfry readable and the three lights dominant.
  - Camera/composition: title framing, gameplay camera distance/FOV/pitch, vista trigger, if the images call for an adjustment.
  - Theme/copy/timing: exact UI/copy tweaks (title, lede, Pell speech lines, objective, completion card, durations) and any timing values that would sharpen pickup/bell beats.
- Write `projects/game/stage-c/REFINEMENT.md`: a numbered list of each edit (file, exact key/old→new, why, expected visible effect), plus anything you deliberately left alone and why. No vague statements.
- Finish with a short chat summary of your edits. Do not run long tools; use Read/Edit/Write only (Edit requires exact matches; read the relevant sections of tuning.json/copy.json first). No subagents, no git, no npm, no captures.

If a change is risky (could break readability or JSON), prefer a safe smaller value. When done, stop.
