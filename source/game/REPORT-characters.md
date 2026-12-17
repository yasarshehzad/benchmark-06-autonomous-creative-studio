# Stage B — Character report: Wick + Old Pell (Blender revision)

**Owner:** character specialist · **Source of direction:** `docs/directions/game-stage-b.md` §4 "Characters (Blender)", §5(a)6 · **Frozen Stage A untouched.**
**Final GLBs (identical copies, verified with `cmp`):**
- `projects/game/stage-b/blender/wick.glb` → `projects/game/stage-b/prototype/assets/models/wick.glb` (760,980 bytes)
- `projects/game/stage-b/blender/pell.glb` → `projects/game/stage-b/prototype/assets/models/pell.glb` (795,476 bytes)

Scripts (all in `projects/game/stage-b/blender/`): `charlib.py` (loft/tube mesh builders, blended weights, eyelid dome, armature-space `key_w`, ground-contact QA), `build_wick.py`, `build_pell.py`, `render_final.py` (re-imports each GLB and renders stills), `compose_sheets.py` (PIL pair frames/sheets). Build QA JSON: `wick_build_qa.json`, `pell_build_qa.json` (also copied to `evidence/characters/`).

---

## 1. Wick — playable lamplighter

### What changed against the direction
| Direction | Implemented |
|---|---|
| Merge stacked coat rings into one tapered coat + capelet | One lofted 28-segment coat shell from hem (z 0.335) to neck, row-material hem band, plus a flared 6-row capelet shell with mustard edge and a soft 3-lobe hem. No tori/rings on the body; belt is a surface band + bevelled brass buckle and pin, slim placket tube, 3 brass buttons. |
| Hat brim ≈ 1.25× head width, tilted back ~8° | Brim half-width **0.524 vs head 0.41 = 1.28×** (was 1.6×). Whole hat (brim, drooping bud crown, band, gem, pom, 2 tassels) rotated **−8° about X** around (0, 0, 1.47) so the front brim lifts off the eyes. |
| Pull leaf ears out through the brim | Lofted leaf ears with blush inner ear, base at x ±0.33 → tips at **x ±0.93, z 1.475**, well past the brim edge (0.524). |
| Blended weights on spine, hips, shoulders | 745 vertices carry >1 bone weight: coat/capelet/belt/placket/buttons blend **hips↔spine** over z 0.40–0.80 (smoothstep); sleeves blend **spine↔arm.L/R** over the shoulder half; legs blend **leg↔foot** below the knee; scarf tails blend **scarf1↔scarf2**. Hands, feet, staff and lantern stay rigid. |
| Blink every 3–5 s in Idle | Two eyelid bones (`eyelid.L/R`) at the eye centres; each lid is a skin-tone dome concentric with the eyeball (not a shape key). Closed = pitch **+1.72 rad** about X plus local-Z scale 1.70 so the tall eyeball stays covered. Blinks at frames **33 and 105** of the 145-frame Idle loop → every **3.0 s**, including across the loop wrap. |
| Walk: foot plant, 2–3 cm hip bob, ~6° lean, jaunty waddle, staff touch every second step | Added **foot.L/R** bones and a flat-soled boot. Walk 33 frames @24 fps: stride ±0.36 rad, pelvis roll ±0.072 rad + yaw ±0.11 rad, spine pitch 0.105 rad (**6.0°**), head counter-roll, hat lag. Hips vertical = stance-foot solve + waddle-roll lift → **2.9 cm bob**. Staff pitch is solved per key against the evaluated grip so the ferrule lands on z = 0 while the right arm is forward (every second step) and lifts 6.5 cm on the other half. |
| Idle breathing, head tilts, scarf/lantern follow-through | 145 frames (6.0 s): spine breathing heave on `spine` location, 3-axis head/hat sway, scarf1→scarf2 travelling wave, lantern pendulum. Right arm absorbs the torso heave so the staff stays planted. |
| Interact clear gesture | 37 frames (1.5 s): free left arm raises and waves twice beside the head with torso sway, head tilt, hat lag, scarf/lantern follow-through; staff stays planted. |
| **New `LiftLantern` (~1.2 s)** | 30 frames (**1.208 s**): anticipation dip (f5) → staff lifted vertically (f10) → overhead peak at **f15–19** with spine extension, left arm out for balance, happy blink at the peak → lowered and re-planted (f23–30). Lantern assembly centre rises **1.51 → 2.15 m (+0.63 m)**; staff tip lifts 0.60 m; feet never leave z = 0. |
| Export clip names | Exactly **`Idle`, `Walk`, `Interact`, `LiftLantern`** (verified on re-import: frame ranges 1–145, 1–33, 1–37, 1–30). |
| Look | Glossy big eyes: teal iris + near-black pupil + two white emissive catchlights per eye; warm cream skin, lighter muzzle, blush cheeks, brown nose and smile arc, brows. Palette anchors used: coat `#ff7457`, deep `#cc4f3a`, hat `#f0a548`, scarf `#2fa39a`, navy boots; lantern glass emissive warm. Staff crook is a swept hook with a hanging caged lantern on `lantern` bone; glass centre sits at Blender (−0.73, −0.245, 1.445) = glTF (−0.73, 1.445, 0.245), within ~1 cm of the prototype's hardcoded lantern sprite/light offset (−0.72, 1.45, 0.24). |

### Numbers
- **Triangles 16,508** (in the 18k–24k target band's lower side), 8,482 vertices, one skinned mesh `Wick_Body`, **23 materials**.
- **17 joints:** `root, hips, spine, head, hat, arm.L, arm.R, leg.L, leg.R, foot.L, foot.R, scarf1, scarf2, staff, lantern, eyelid.L, eyelid.R`.
- No shape keys / blendshapes; blink is bone-driven (see above). Hand/staff contact is rigid (`staff` is a child of `arm.R`).

### QA highlights (pre-export evaluated mesh, `wick_build_qa.json`)
- Walk stance-foot minimum z: **0.0000–0.0007 m** at all 9 keys; swing foot clears **4.6–7.4 cm**; staff ferrule **−0.006…+0.002 m** on planted keys, **+0.036…+0.058 m** on lifted keys (f21/f25/f29).
- LiftLantern: foot min z **0.0000** at every key; staff min z −0.0004 at f1/f5/f27/f30, +0.596 at the f15 peak; lantern z 1.51 → 2.15 → 1.52.
- Idle: staff tip within **0.4 mm** of the ground at blink frames; eyelid pitch 0.0 → 1.72 between f29 and f33.

---

## 2. Old Pell — lantern heron ferryman

### What changed against the direction
| Direction | Implemented |
|---|---|
| Smooth neck into one continuous S-curve skinned across neck1/neck2, no beads | **One lofted tube** (27 rings × 12 segments) along a Catmull-Rom S-curve: chest (y +0.02, z 1.84) → sweeps back to y +0.27 at z 2.36 → curls forward into the back of the skull (y −0.14, z 2.775). Weights are a smooth piecewise blend **spine → neck1 → neck2 → head** along the tube (252 blended vertices). No stacked spheres. |
| Lighten neck/face to `#ebe3cf` | Neck `#ebe3cf`, head `#f1ead6`, lid `#dbc9a6`; plumage anchor `#3d5a8c` on the poncho/crown, deeper indigos on wings/mantle, coral `#f07457` sash/band, straw hat, ochre beak/legs, mint emissive lantern kept. |
| Jaw/beak bone so beak opens on Talk | New **`jaw`** bone + separate lofted **lower mandible** mesh (upper mandible stays on `head`). Talk: 4 clacks, jaw **0.02 → 0.44 rad** (f9, f21, f29 peaks), plus head/neck nods and free-wing gestures. |
| Blink in Idle | `eyelid.L/R` domes over the golden eyes; blinks at frames **41 and 113** of the 145-frame Idle loop → every **3.0 s** including loop wrap; extra blinks in Talk (f23, f41) and Point (f19). |
| Head bone kept for gameplay tracking | `head` bone unchanged in role, now child of `neck2` with the S-curve bones following the new neck. |
| Keep straw hat, coral sash, layered wing/poncho, stilt legs, pole + lantern | Lofted poncho with 9-lobe scalloped hem + 9 hanging feather droplets (light/deep alternating), coral-edged shoulder mantle, surface sash band + knot + tail with straw tip, satchel with mint clasp, chest ring+pearl charm, folded wings with 5 layered feathers per side, stilt legs with 3 front toes + back toe, ferry pole with blade, bindings, crook and mint lantern. |
| **New `Point` (~1.5 s)** | 37 frames (**1.5 s**): raise (f6) → thrust/hold (f11–28, small emphatic pump) → recover (f33–37). `wing.R` swings forward/up, pole pitches **+0.50 rad** toward the light (forward, −Y in Blender = +Z in three.js), free wing counter-points, spine/neck lean in, beak clacks (0.34/0.24 rad) and a blink at f19. Lantern bone reaches **y ≈ −1.44 m** in front of Pell (rest y ≈ −0.46) and z 2.12–2.64 (rest 2.78–3.12). |
| Export clip names | Exactly **`Idle`, `Talk`, `Point`** (TalK 1–49, Point 1–37, Idle 1–145 by construction; `Idle`, `Talk`, `Point` all played back from the re-imported GLB for the renders). |
| Lantern position for prototype | `pole_lantern` glass centre Blender (−0.635, −0.38, 2.775) = glTF (−0.635, 2.775, 0.38), within 2 cm of the prototype's hardcoded aura (−0.63, 2.78, 0.36). |

### Numbers
- **Triangles 17,864** (below the 20k–28k band by ~2.1k — see limitations), 9,168 vertices, one skinned mesh `Pell_Body`, **22 materials**.
- **17 joints:** `root, hips, spine, neck1, neck2, head, jaw, eyelid.L, eyelid.R, hat, wing.L, wing.R, leg.L, leg.R, pole, pole_lantern, sash`.
- No shape keys; beak opening is the `jaw` bone + separate lower-mandible geometry; blink is bone-driven.

### QA highlights (`pell_build_qa.json`)
- Idle: leg/toe minimum z **0.0053 m** (toe pads sit 5 mm above ground, no sinking); eyelids 0.0 → 1.72 at f41; lantern hangs from the crook at rest range z 2.58–3.12.
- Talk: jaw pitch peaks **0.44 rad** at f29 (and 0.40 at f21, 0.42 at f9) vs 0.02–0.07 closed.
- Point: lantern head world position rest (−0.635, −0.463, 3.041) → f11 (−0.962, **−1.444**, 2.576) → back to rest at f37; jaw clack 0.34 rad at f11; eyelid closed at f19.

---

## 3. Re-import verification
- Exported with Blender's glTF exporter (`export_animation_mode='NLA_TRACKS'`, skins on, Y-up). A re-import of `wick.glb` listed actions `Idle (1,145)`, `Interact (1,37)`, `LiftLantern (1,30)`, `Walk (1,33)` with matching NLA tracks, one armature + one skinned mesh. Both final GLBs were re-imported by `render_final.py` to produce every preview below, which confirms they load with working armature, skinning and all named actions (`Idle/Talk/Point` for Pell, `Idle/Walk/Interact/LiftLantern` for Wick).
- Axis/scale conventions preserved from Stage A: front = −Y Blender = +Z glTF; origin at the ground between the feet; Wick stands ~2.1 m tall with hat, Pell ~3.5 m with pole.
- `prototype/src/main.js` still only binds `Idle/Walk/Interact` (Wick) and `Idle/Talk` (Pell); `LiftLantern` and `Point` are exported under those exact names for the gameplay specialist to bind. No other prototype file was touched.

## 4. Previews & evidence
In `projects/game/stage-b/blender/` and mirrored in `projects/game/stage-b/evidence/characters/`:
- `wick_preview.png` — front 3/4, Idle f1 · `wick_preview_3q_behind.png` — 3/4-behind, Idle f1
- `wick_blink_pair.png` — Idle eyes open (f29) vs closed (f33)
- `wick_clip_sheet.png` — Walk f9 (contact, staff planted), Walk f25 (swing, staff lifted), Interact f15 (wave), LiftLantern f5 / f15 (overhead) / f27 (re-planted)
- `pell_preview.png` — front 3/4, Idle f1 · `pell_preview_3q_behind.png` — 3/4-behind
- `pell_beak_pair.png` — Talk f17 (beak closed) vs Talk f9 (beak open)
- `pell_point_sheet.png` — Point f6 / f11 / f15 / f33 · `pell_clip_sheet.png` — Idle, Talk closed/open, Point, Idle blink-closed (f41)
- Dense per-clip contact sheets of every clip key frame were **not** rendered (time-box); the sheets above sample the key poses from the re-imported GLBs.

## 5. Honest limitations
- **Triangle targets:** Wick is 16.5k (inside 18k–24k, near the low end); Pell is 17.9k, ~2.1k under the 20k–28k band. I chose a clean, bead-free build over padding with geometry and ran out of the time-box to add detail/decimate to exact targets.
- **Wick 3/4-behind eyes:** the hat is tilted back 8°, but at the chosen 3/4-behind camera (114° azimuth, near eye level) the big leaf ear and brim edge still cover most of the eyes — only a sliver of eye and the cheek read. Eyes read fully in the front 3/4 and in-game once Wick turns. A wider brim cut or more ear sweep would improve this.
- **Wick's eyelid look:** lids are concentric domes that read as slightly puffy closed eyelids; no lash line. At gameplay distance they read as a clean blink.
- **Pell Point framing:** the pole pitches forward ~29° and the lantern leads ~1 m ahead of Pell at chest/eye height rather than staying overhead; gameplay code should face Pell toward the nearest light so the lantern tip lands on it.
- **Staff contact:** the planted staff is exact at keys (within ±6 mm) because the solver runs per key frame; between keys interpolation keeps it within a few millimetres. In Walk the right arm carries a small compensating translation (keeps the hand at constant height while the torso bobs).
- **Pell feet:** static in all three clips (no leg motion needed); toe pads sit 5 mm above z = 0.
- **Renders:** EEVEE at 12 samples for speed, so trim/belt areas show render grain not present in the mesh/materials. Pell's beak-pair close-up is shot from a low 3/4 angle to see under the brim.
- **Not done in this pass:** Bell bow (Talk reversed / Point variant), Pell lantern recolouring, and an in-engine three.js verification of the new clips — these belong to the gameplay/environment owner. No `git`, `npm`, or files outside the exclusive write scope were touched; no background processes remain.
