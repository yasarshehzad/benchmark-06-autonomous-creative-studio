# STAGE B — FENLIGHT characters: Wick + Old Pell Blender revision (DeepSeek specialist)

**You are:** Character modelling, rigging and animation specialist (DeepSeek V4.1 Flash 1214). **Workspace root:** `.`.
**Stage:** B — implement the Premium Creative Director's character direction on top of frozen Stage A.
**Read first:** (1) `docs/directions/game-stage-b.md` §4 "Characters (Blender)" and relevant Stage C/acceptance items; (2) `projects/game/stage-a/REPORT.md` §3/§9; (3) working copy scripts in `projects/game/stage-b/blender/` (`charlib.py`, `build_wick.py`, `build_pell.py`, `render_preview.py`), plus previews `projects/game/stage-b/blender/wick_preview.png`, `pell_preview.png`. Inspect Stage A GLBs/previews read-only as needed.

## Exclusive write scope
- `projects/game/stage-b/blender/` (scripts, source, previews, QA JSON)
- `projects/game/stage-b/prototype/assets/models/wick.glb` and `pell.glb` (replace in place; keep same filenames; do not edit other prototype files — a parallel environment/gameplay specialist owns the rest of `prototype/`)
- `projects/game/stage-b/evidence/characters/`
- `projects/game/stage-b/REPORT-characters.md`
Do NOT edit Stage A, other projects, `repo/`, package.json or git. No npm install. No subagents.

## Character direction to implement (from Opus, see file for exact context)
**Palette anchors:** Wick coat `#ff7457`, hat `#f0a548`, scarf `#2fa39a`, eyes glossy dark/cream; Pell neck/face `#ebe3cf`, plumage `#3d5a8c`, hat straw/coral band, mint lantern. Overall cool night marsh, so characters must read through warm high-contrast silhouettes.

### Wick (playable lamplighter; target ~18k–24k triangles, keep strong readability)
- Merge the stacked coat rings into **one tapered coat with a capelet** (smooth silhouette, still keeps belt/buckles); ensure body proportions feel like one creature, not stacked parts.
- Narrow the hat brim to ~1.25× head width and tilt it back ~8° so the eyes are visible from a 3/4-behind gameplay camera; **pull leaf ears out through the brim** so they silhouette clearly.
- Use **blended skin weights** on spine, hips and shoulders (at least smooth gradient weights, not rigid per-part only) while keeping deformation clean at feet/hands; test poses.
- **Blink** (eyelids closing briefly) every 3–5 s in Idle (bake into loop or add eyelid bones/shape).
- Walk: foot plant, 2–3 cm hip bob, ~6° lean into motion; keep jaunty waddle personality; staff/lantern moves naturally. Ensure feet contact the ground plane (no floating/sinking). Idle: breathing, head tilts, scarf/lantern follow-through. Interact: clear gesture.
- **New clip `LiftLantern` (~1.2 s one-shot):** raises the staff/lantern overhead as pickup gesture; wisp launches from lantern.
- Keep/export clips exactly named: `Idle`, `Walk`, `Interact`, `LiftLantern`.
- Look: glossy big eyes with catchlights (most important), cheeks/muzzle, coral coat, teal scarf; avoid crude visible cylinder rings/neck seams. Rig can be root/hips/spine/head/hat/arms/legs/scarf/lantern/eyelids (+hand/staff) with clean skinning.

### Old Pell (supporting heron ferryman; target ~20k–28k triangles)
- **Smooth the neck into one continuous S-curve** skinned across `neck1/neck2` (no stacked ball/ring segments); lighten neck/face to `#ebe3cf` for contrast.
- Add a **jaw/beak bone** so beak opens on `Talk`; add **blink** in `Idle`; head tracking is handled by gameplay code (keep head bone).
- Keep straw hat, coral sash, layered wing/poncho silhouette, stilt legs, pole + lantern.
- **New clip `Point` (~1.5 s one-shot):** points pole toward the nearest uncollected light (direction is gameplay-code driven via facing; clip itself raises pole/points); `Idle`, `Talk`, `Point` exported exactly named.
- Decimate/rebuild cleanly to target; remove visible stacked-ring "beads" look; keep character charming and clearly a heron.

## Blender workflow
- `/opt/homebrew/bin/blender` 5.2.5 LTS headless (`blender -b --python script.py`). Rebuild scripts from Stage A, keeping parametric helpers; save all scripts. Use Blender's glTF exporter; ensure armature+all actions export as separate animations and the main entry mesh is skinned. Re-import your own exported GLB in a QA script to verify: file loads, mesh count, triangle counts, armature/joint count, animation names & frame ranges, bounding box, materials.
- Render previews with your existing render setup (or EEVEE/Cycles as already proven in Stage A) into `projects/game/stage-b/blender/`: turnaround/preview for Wick & Pell (front 3/4, and 3/4-behind view showing Wick's eyes under the hat), a blink frame pair, Pell beak-open frame, and a contact sheet of each clip (Idle/Walk/Interact/LiftLantern; Idle/Talk/Point). Save as PNG/JPG.
- **Time-box ~20–25 min:** first deliver valid GLBs with the corrected shapes/eyes/hat/ears + blended weights + required clips (Idle/Walk/Interact/LiftLantern, Idle/Talk/Point) + previews + QA + report. If a refinement (e.g. eyelid blink rig) threatens time, implement blink/add shapes in the simplest robust way or document honestly.
- Copy final GLBs to `projects/game/stage-b/prototype/assets/models/wick.glb` and `pell.glb`; do not edit any other file in `prototype/`. The environment specialist's code will load/replace them in place after your run.
- Write `projects/game/stage-b/REPORT-characters.md`: changes per direction, triangle/joint/clip counts, QA results, preview paths, honest limitations. Finish cleanly, no stray processes.
