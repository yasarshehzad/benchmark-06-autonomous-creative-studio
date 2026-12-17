# FENLIGHT: Stage C refinement pass

**Who:** Premium Creative Director (Claude Opus 5.5)
**Files edited:** `prototype/tuning.json`, `prototype/copy.json`, `prototype/theme.css`. No code, assets or other files were touched.
**Judged from:** the Stage B evidence images (`01`, `02`, `04`, `07`, `10`, `11`, `12`, `14`, `m01`, `m05`, `m08`), the four Blender previews, and the Stage A key-states sheet.

**Overall verdict:** the jump from Stage A to Stage B is large and on-brief:
- The water is dark with no tiling.
- There is no pink wash after a pickup.
- The completion embers rise; they don't fall like snow.
- The microlabels and the stats block are gone.

What remains are brightness-hierarchy leftovers, so the edits below make values darker, not add anything.

## Edits

### 1. Willow pods stop competing with the three lights
- **File:** `tuning.json`
- **Keys:** `glow.values.glow_willowpod` 0.55 → **0.35**; `glow.values.glow_willowteal` 0.5 → **0.32**
- **Why:** in `02_start_pell_speech` and `07_after_ember_outside_reedmere`, the lime and teal pods are still the largest saturated shapes in the frame, and they sit in the foreground right next to Wick. §1 and §3 of my direction asked that only the lights, the lanterns and Wick's coat be saturated.
- **Expected effect:** the pods read as dim olive and teal fruit rather than lamps. The ember/moth/moss beams and the lantern heads become the brightest accents. Pods still stay visible, because albedo and bloom are unchanged.

### 2. Lantern ground pools on the water toned down
- **File:** `tuning.json`
- **Key:** `lighting.water.poolStrength` 0.62 → **0.42**
- **Why:** in `04_ember_lift` and `07`, the additive warm pools make large cream-white patches on the water at the bottom of the frame, under the skiff and the islet rim. They are brighter than the lanterns that cast them and look like a spotlight or fog bank. This breaks the "water darker than horizon" rule in gameplay frames.
- **Expected effect:** the pools become a warm sheen that sits under its lantern. The foreground water returns to near-black mirror, and the frame bottom stops pulling the eye away from Wick.

### 3. Moon key and halo tightened
- **File:** `tuning.json`
- **Keys:** `lighting.moon.intensity` 1.95 → **1.75**; `lighting.sky.moonHaloAlpha` 0.25 → **0.18**
- **Why:**
  - The belfry roof edges show white specular streaks in `01`, `10` and `14`. They are the brightest pixels after the lantern room, so the belfry clips where §3 asked it not to.
  - On mobile (`m01`), the halo floods about 40% of the sky into grey-teal mist.
  - Exposure (1.5), hemi (0.85) and rim (1.15) stay as built, so the belfry facade keeps its readability. Only the cool key drops, by about 10%.
- **Expected effect:**
  - The roof glints drop below clipping.
  - The moon disc stays crisp, with a tighter halo, and the sky around it is darker.
  - The title gains contrast between the moon and the black sky.
  - The warm rim on the belfry reads more clearly against the cooler surround.

### 4. Pre-waking aurora is held back for the payoff
- **File:** `tuning.json`
- **Key:** `lighting.sky.auroraBase` 0.14 → **0.07**
- **Why:** in `01_title_hero`, a grey-teal aurora smear already crosses the whole title sky behind the moon. That spends the waking reward before play starts, and it is the "grey smear" §1 called out. The waking ribbons are driven by the waking ramp, so lowering the base widens the before/after delta.
- **Expected effect:**
  - The title and pre-bell skies become a cleaner zenith-to-horizon gradient with only a faint trace of aurora.
  - In `11` and `14`, the aurora arrives at the bell as a visibly new event.
- **Risk:** if `auroraBase` also scales the waking peak, the waking ribbons dim slightly. Check `11_bell_plus5` and revert to 0.1 if the bands lose definition.

### 5. Belfry lantern room no longer clips at waking
- **File:** `tuning.json`
- **Key:** `glow.lit.glow_beacon` 2.4 → **1.85**
- **Why:** in `10`, `11` and `14`, the lantern room is a flat, blown yellow-white square. It is multiplied again by `glow.waking` 1.4, giving about 3.4 effective. That loses the window bars and reads as a light-box. §3 required the lantern room to stop clipping.
- **Expected effect:** the room shows a gold glow with its mullions visible, and it is still the brightest object on the island at waking (about 2.6 effective, still above the bloom threshold). The three socket lights below it now read as separate colours rather than being swamped.

### 6a. Pell's progress lines match the mechanic
- **File:** `copy.json`
- **Changes:**
  - `speech.one`: "One light hums in your lantern…" → **"One light is home in the belfry. Two still wander the marsh — look for the coloured beams beyond the boardwalks."**
  - `speech.two`: "Two lights carried, one still out there. You are nearly home, little wick." → **"Two lights home, one still out there. You are nearly done, little wick."**
  - `speech.all`: "All three! Now carry them to the belfry steps and wake the old bell…" → **"All three are home! Climb the belfry steps and wake the old bell. Ring it true, little wick."**
- **Why:** the wisps fly to the belfry sockets on their own. §3 cut "Carry the lights home" as misleading, but Pell's lines still said "carry" and "in your lantern". The `welcome` line ("Bring them home") is left as it is: it states the goal and doesn't describe the mechanic.
- **Expected effect:** the dialogue matches what the player just saw (the wisp arriving at the socket), and the 3/3 line points at the next action: climb the steps and ring.

### 6b. Completion title sits on one line on desktop
- **File:** `theme.css`
- **Keys:** `--complete-title-size` `clamp(40px, 4.8vw, 60px)` → **`clamp(40px, 4.2vw, 54px)`**; `--card-width` 520px → **580px**
- **Why:** in `12_completion_card`, "The fen is awake." breaks into "The fen is / awake.", which leaves a heavy, unbalanced headline.
- **Mobile is unaffected:**
  - `style.css` uses `width: min(var(--card-width), calc(100vw - 32px))`, so the card still fits the 390 px screen.
  - At 390 px the clamp still resolves to 40 px, so `m08` stays as captured, already on one line.
- **Expected effect:** at 1440 the card is 580 px wide, with 500 px inner after 40 px padding each side. The title at 54 px Fraunces 650 fits on one line, which gives a calmer card that sits better under the belfry finial.

The edits come to six refinements. Edit 6 is one copy/typography fix to the completion and dialogue text, split into a and b because it touches two files.

## Deliberately left alone
- **`exposure` 1.5, `hemi` 0.85, `rim` 1.15:** the belfry and cottages read well in `10`, `11` and `14` with no crushed wood. Lowering them toward the literal §4 numbers would bring back the Stage A near-black belfry. The darkening is done by cutting the specific hot spots (pods, pools, beacon, moon specular) instead.
- **Bloom (0.85 / 0.30 / 0.45):** this is correct once the emitters are lowered. Changing bloom as well would double-count the fix.
- **Camera `distance` 15.4, `pitchDefault` 18 and the vista values:** Wick measures 12–16% of frame height, and the vista keeps the finial and sockets in frame (`14`). Nothing in the images calls for a change.
- **Title camera pose:**
  - Desktop (`01`) meets every §7.1 test.
  - On mobile (`m01`) the belfry is almost off-frame to the right. It is one shared pose, and any move would break the desktop composition. Fixing it needs a coarse-pointer title pose in code, which is out of scope for this pass. It is flagged for a future pass.
- **Timings (pickup 1.2 / 0.08 / 1.6, bell 1.5 / 2 / 2.5 / 3 / 6.5):** these were measured within spec by the builder and read well in the video marks.
- **Title copy, objectives, prompts, completion strings:** these are exactly the strings from my direction.
- **Characters:** these are GLB/Blender work and out of scope. Wick's eyes are visible from the 3/4-behind view, and Pell's neck is now one smooth curve with a light neck.

## Checks for the producer's Stage C capture
1. `01`: no white streaks on the belfry roof, a tighter moon halo, only a faint aurora trace.
2. `02` / `07`: the pods are no longer the brightest foreground shapes, and the foreground water has no cream patches.
3. `11` / `14`: the lantern room shows its mullions and no flat white square, and the aurora bands are still defined (if not, set `auroraBase` to 0.1).
4. `12`: "The fen is awake." on one line. `m08` unchanged.
5. Talk to Pell after each pickup: the new lines render, with no "carry" or "lantern" wording.
