# Stage C refinement: Deep End

**Pass:** Premium Creative Director (Claude Opus), final limited refinement.
**Files edited:** only `projects/website/stage-c/prototype/control/{copy.json, theme.css, scene.json}`. No HTML, JS, assets or images were touched.
**Not verified in a browser:** no server, capture or shell was used, as instructed. Every value was chosen conservatively. The JSON and CSS edits were single-value or single-string replacements inside the existing structure.

## Edits (6)

### 1. Hero lede: `copy.json` › `hero.lede`

- **Old:** "The afternoon is still here. Every winter the Jubilee Lido is drained. This winter, four artists have filled it with new work made for its tiles, its echo and its low light."
- **New:** "The afternoon is still here. The Jubilee Lido is drained for winter, and four artists have filled it with new work made for its tiles, its echo and its low light."
- **Why:** "Every winter … This winter" stuttered. The new version is one beat shorter and reads as a single movement.
- **Visible effect:** the desktop lede still wraps to three lines and the mobile lede is about one line shorter, so the CTAs sit higher in the first mobile viewport.

### 2. Intro paragraph: `copy.json` › `intro.paragraph`

- **Old:** "…Built in 1936 and closed to swimmers since the harbour wall moved, the lido has been drained, swept and handed to four artists. … the heat still held in a tiled wall at six in the evening."
- **New:** "…Built in 1936, the lido has been drained, swept and handed to four artists. … the warmth a tiled wall still holds at four o'clock."
- **Why:** these were two factual contradictions, not just style.
  - "Closed to swimmers" contradicted the lede's seasonal draining and the paragraph's own "For most of the year … salt water and noise".
  - "Six in the evening" is after dark in a British winter and after the 16:00 closing time. Four o'clock matches closing time and the 15:20 low-sun concept.
- **Kept verbatim:** the opening sentence, "This winter it holds something quieter." and the measuring idea. The curator attribution ("Ines Hartley, curator") and the pull line are untouched.
- **Visible effect:** the paragraph is about one line shorter on desktop.

### 3. Works strip and visit hours: `copy.json`

**`works.length.description`**
- **Old:** "…still dividing a pool that is no longer there."
- **New:** "…still dividing water that is no longer there."
- **Why:** the pool is plainly still there. It is the water that is gone, so the line is now accurate and sharper.

**`works.heat.description`**
- **Old:** "Six lenses hold the afternoon at different temperatures on the pavilion wall."
- **New:** "Six glass lenses on the east wall hold the low sun at six different temperatures."
- **Why:** in the scene the lenses are on the east wing wall, not the pavilion (see `view-heat-index.png`). The new line names the material and ties the work to the low-sun concept. It still fits in two lines.

**`visit.hoursText`**
- **Old:** "…Closed 24–26 December and 31 December–1 January. Late openings on Fridays 29 January and 26 February, until 19:00. Closed Mondays and Tuesdays."
- **New:** "Wednesday to Sunday, 10:00–16:00. Open late until 19:00 on Fridays 29 January and 26 February. Closed 24–26 December and 31 December–1 January."
- **Why:** "Closed Mondays and Tuesdays" repeated "Wednesday to Sunday", and "Closed" appeared twice. The new order is: regular hours, then the exception that adds time, then the exception that removes it. All fixed dates and hours are unchanged.

**Left unchanged:** Shallow Water's description (already good) and Towel Song's required line.

### 4. Hero sun disc: `theme.css` › `:root`

| Token | Old | New |
|---|---|---|
| `--hero-sun-size` | `clamp(210px, 21.5vw, 330px)` | `clamp(190px, 19vw, 292px)` |
| `--hero-sun-top` | `clamp(34px, 4.6vw, 70px)` | `clamp(18px, 2.4vw, 40px)` |
| `--hero-sun-right` | `clamp(340px, 36vw, 540px)` | `clamp(360px, 38vw, 566px)` |
| `--hero-sun-mobile-size` | `clamp(132px, 36vw, 168px)` | `clamp(112px, 30vw, 140px)` |

- **Why:** in `desktop-hero.png` the disc sits low and covers the left end of the DEEP END sign and the start of the garland. That compounds the sign crop already baked into the hero still. The direction asked for about 30% overlap with the arch, up in the sky.
- **Expected effect at 1440px:**
  - The disc is about 274px wide, spans roughly x 619–893 and y 111–385 (page coordinates), and overlaps the arch by about 27%.
  - The sign (about x 920+, y 290–320) and the garland's start are clear.
  - It reads more clearly as a sun in the sky, not a shape stuck over the building.
- **Mobile:** the disc shrinks from about 140px to about 117px, so it hides less of the pavilion and lenses in the 4:5 arch.

### 5. Live-scene light: `scene.json`

| Key | Old | New |
|---|---|---|
| `sun.altitudeDeg` | 16.5 | 15 |
| `sun.color` | `#FFD2A1` | `#FFCD98` |
| `sun.intensity` | 2.9 | 3.3 |
| `environmentIntensity` | 0.34 | 0.28 |
| `lights.hemisphereIntensity` | 0.26 | 0.21 |
| `sky.zenith` | `#C9DFE2` | `#B9D5DB` |

- **Why:** the Stage B views read pale and flat. Plaster, deck and basin all sit in one high-key mid-tone band. The cause is ambient fill washing out the shadow side, not a wrong exposure.
  - More key light and less environment/hemisphere fill widens the light-to-shadow ratio. Sunlit plaster gets warmer and brighter, and shadows (garland, tower, colonnade) get deeper.
  - The 1.5° lower sun lengthens the raking shadows a little toward the garland-over-lanes shot, without the 9° failure the builder reported.
  - The slightly deeper zenith gives the sky gradient more top-to-horizon depth. It stays well above the `#9FBFC4` floor, so the sky never turns nocturnal.
- **Exposure:** deliberately left at 0.95, since the higher sun intensity already lifts the lit faces.
- **Baked stills:** the time of day is unchanged (warm 15:00–15:30 low sun), so the hero and strip stills stay consistent.

### 6. Whole-basin camera: `scene.json` › `views.whole-basin`

| Key | Old | New |
|---|---|---|
| `desktop.pos` | `[-7.9, 4.75, 22.4]` | `[-7.4, 4.75, 21.0]` |
| `mobile.pos` | `[-11.0, 5.2, 28.5]` | `[-8.6, 5.2, 24.6]` |

Targets, FOV and eye heights are unchanged.

- **Why:** the deep-end corner view spends its lower third (desktop) and lower 40% (mobile, `mobile-basin-section.png`) on empty deck.
- **Desktop:** moving 1.5m forward along the existing sightline tightens the frame by about 5%. The garland arc keeps a small top margin, since its apex was about 30px from the canvas top before.
- **Mobile:** moving about 4m forward, nudged slightly away from the colonnade, makes the pavilion, steps and sign larger in the portrait frame. Verticals stay straight because the target is unchanged. Both positions stay on the open deck, away from the colonnade, and the collision solver still applies.

## Deliberately left alone

- **The other four camera poses.** Shallow Water, The Last Length, Heat Index and Towel Song already frame their works well in the evidence, and changing blind risks collisions. The Last Length is the strongest image on the site.
- **Exposure, fog, sea, basin/lane/plaster colours.** The plaster and basin hexes match the direction. Changing albedo would make the live scene drift from the baked hero and strip stills more than a lighting change would.
- **Sun azimuth and target.** Moving the azimuth changes which way the shadows fall. The baked stills would then visibly disagree with the live scene.
- **Orbit limits, minimum zoom, collision radius and quality caps.** All QA-verified as safe; no reason to reopen them.
- **Palette tokens and type scale.** Contrast and hierarchy read well in the full-page capture. Ink on coral passes, and cream is only used at display size.
- **Title, eyebrow, H1, CTAs, nav, dates, ticket, access and map copy, Towel Song line, footer fiction lines.** These are required or already right.
- **Fallback copy.** It is clear and correct.

## Summary

This pass fixes things that were wrong before things that were merely loose. The intro had two factual contradictions: a lido "closed to swimmers" that is also drained every winter, and a wall warm "at six in the evening" in a gallery that shuts at 16:00. The Heat Index line put the lenses on the wrong wall. The lede, hours and Last Length lines are tightened so each says one thing once. Visually, the hero sun moves up and shrinks into the sky so it no longer hides the DEEP END sign. In the live basin, a stronger key light over lower ambient fill, plus a slightly lower sun and a deeper zenith, should turn the pale, flat stills into raking winter light without changing the time of day baked into the hero. The whole-basin view also loses some of its empty foreground deck. None of this has been captured yet, so the first check should be a re-capture of the hero and `view-whole-basin` at 1440×900 and 390×844.
