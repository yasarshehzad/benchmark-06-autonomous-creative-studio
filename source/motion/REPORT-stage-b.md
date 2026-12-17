# ORLA Aperitivo — Stage B Production Report

**Project:** Commercial Motion Studio — Project C · Stage B (implementation of the Premium Creative Director's direction by DeepSeek V4.1 Flash 1214)
**Direction implemented:** `docs/directions/motion-stage-b.md` — *“the sun goes down and the light stays in the glass.”*
**Scope:** one hero timeline (typography-free master + branded master), a recomposed 9:16 vertical, a 6 s cutdown, three key visuals, a non-musical local sound bed, and three live Stage C control files. Stage A (`projects/motion/stage-a/`) untouched.

Everything is procedural: Three.js r187 geometry/shaders rendered deterministically in headless Chrome (ANGLE Metal) via `source/player.html?scene=…&capture=1`, encoded with ffmpeg H.264/AAC, sound synthesized with Python stdlib (`source/sound.py`). No external assets, models, music or services.

---

## 1. Deliverables

### 1.1 Films (`out/` and `out/web/`)

| File | Res · fps | Frames · duration | Video | Audio | Bytes | LUFS-I (MP4) | True peak (MP4) |
|---|---|---|---|---|---|---|---|
| `out/orla-hero-typography-free-1080p.mp4` | 1920×1080 · 24 | 684 · 28.500 s | H.264 High, yuv420p, CRF 16, +faststart | AAC 189.8 kbps, 48 kHz stereo | 49,241,027 | −16.5 | −1.5 dBTP |
| `out/orla-hero-branded-1080p.mp4` | 1920×1080 · 24 | 684 · 28.500 s | H.264 High, yuv420p, CRF 16, +faststart | AAC 189.8 kbps, 48 kHz stereo | 49,328,674 | −16.5 | −1.5 dBTP |
| `out/orla-vertical-1080x1920.mp4` | 1080×1920 · 24 | 336 · 14.000 s | H.264 High, yuv420p, CRF 16, +faststart | AAC 186.5 kbps, 48 kHz stereo | 27,677,161 | −16.5 | −2.1 dBTP |
| `out/orla-cutdown-6s-1080p.mp4` | 1920×1080 · 24 | 144 · 6.000 s | H.264 High, yuv420p, CRF 16, +faststart | AAC 178.2 kbps, 48 kHz stereo | 12,035,395 | −16.7 | −1.9 dBTP |
| `out/web/orla-hero-typography-free-720p.mp4` | 1280×720 | 684 · 28.5 s | H.264 High, CRF 18 | AAC 189.8 kbps | 12,769,243 | −16.5 | −1.5 |
| `out/web/orla-hero-branded-720p.mp4` | 1280×720 | 684 · 28.5 s | H.264 High, CRF 18 | AAC 189.8 kbps | 12,934,047 | −16.5 | −1.5 |
| `out/web/orla-vertical-720x1280.mp4` | 720×1280 | 336 · 14.0 s | H.264 High, CRF 18 | AAC 186.5 kbps | 6,823,657 | −16.5 | −2.1 |
| `out/web/orla-cutdown-6s-720p.mp4` | 1280×720 | 144 · 6.0 s | H.264 High, CRF 18 | AAC 178.2 kbps | 3,019,752 | −16.7 | −1.9 |

Full ffprobe + EBU R128 JSON: `evidence/final/media-probe.json` (also `evidence/probes/media-probe.json`). `pix_fmt` prints as `yuvj420p` in ffprobe because the renderer writes full-range JPEG frames and the encoder keeps full-range flags; colour matrix/range pass through as yuv420p full range, profile High, level 4.0.

Both hero masters share the **same picture**: the typography-free master holds shot 8 (blue-hour packshot) from 23.0 s to 28.5 s with no overlay text. The branded master uses the identical GL/timeline and adds exactly two overlay text moments in `drawOverlay` (packshot line 23.6–25.8 s, ink end card 26.0–28.5 s).

### 1.2 Key visuals (`key-visuals/`, PNG, 3000 px long edge)

| File | Size | Content · copy (≤ 2 text elements) |
|---|---|---|
| `orla-kv-bluehour-16x9-3000x1688.png` | 3000×1688 | Glowing bottle + glass + cap on ink dusk, amber hairline horizon · ORLA (with tangerine dot) + *“The last light, poured.”* |
| `orla-kv-bluehour-4x5-2400x3000.png` | 2400×3000 | Same scene recomposed 4:5 · ORLA + *“The last light, poured.”* |
| `orla-kv-flutes-4x5-2400x3000.png` | 2400×3000 | Macro of the backlit fluted shoulder, gold cap edge, condensation beads + trail · small ORLA only |
| `orla-kv-eclipse-2x3-2000x3000.png` | 2000×3000 | Flat cream field, tangerine disc + ink orbit ring + ink eclipse dot, canonical 3D tumbler slice placed concentrically over the disc · ORLA + *“Bitter, beautifully.”* |

Rendered from the canonical scenes: Blue Hour / Flutes via `kv-bluehour-16x9`, `kv-bluehour-4x5`, `kv-flutes` scene modes on the same Stage B world; Eclipse composites the canonical 3D slice (rendered flat-tangerine via `kv-eclipse`) inside the disc circle. Preview sheet: `evidence/final/key-visuals-preview-sheet.jpg`.
**Eclipse alignment:** measured slice-pith centroid vs tangerine-disc centroid = **0.496 % of frame width** (3.3, −9.4 px on 2000 px; limit 2 %); the layout is also concentric by construction (0 px). JSON: `evidence/final/kv-eclipse-alignment.json`.

### 1.3 Sound (`sound/`, synthesized by `source/sound.py`, pure Python stdlib + ffmpeg loudness QC)

| WAV (48 kHz, 16-bit stereo) | Duration | Bytes | LUFS-I | True peak | AAC round-trip (MP4) |
|---|---|---|---|---|---|
| `orla-hero-28_5s.wav` | 28.5 s | 5,472,044 | −16.1 | −1.1 dBTP | −16.5 / −1.5 dBTP |
| `orla-vertical-14s.wav` | 14.0 s | 2,688,044 | −16.0 | −4.7 dBTP | −16.5 / −2.1 dBTP |
| `orla-cutdown-6s.wav` | 6.0 s | 1,152,044 | −16.2 | −2.1 dBTP | −16.7 / −1.9 dBTP |

`master()` in `sound.py` verifies loudness with ffmpeg `ebur128=peak=true`, soft-limits at the final gain, and round-trips a 192 kbps AAC encode so the muxed MP4 lands within −16 ±1 LUFS and ≤ −1 dBTP (the first pass overshot +0.5 dBTP on vertical/cutdown after AAC; the AAC guard lowered the limiter ceiling and the vertical/cutdown tracks were re-muxed without touching picture). Last 0.4 s of every master is digital silence.

**Hero cue sheet (as implemented):** evening-air + low-passed shore-wash bed (−≈34 dBFS, fades 26.9→28.1 s, crossfades to a closed low-pass “dusk” twin 19.5–23.0 s) · 0.30 wet tick · 2.5 air swell (no riser) · 6.2/6.4/6.6/6.8/7.0 five knurled-cap ratchet clicks · **7.40 seal hiss 0.5 s (loudest foley)** · 8.72–13.42 pour body with state-variable band-pass climbing **300 → 900 Hz** + gurgle + bubbles · 13.5–24.3 fizz bed, thinning to 20 % 19.5→23.3 with the dusk · 17.40 slice plop · 23.00 cap tink on stone · 26.00 soft paper/air breath · silence 28.1–28.5.
**Vertical (own retimed cue list, same synthesis recipes):** clicks 0.12/0.36/0.60 · hiss 0.86–1.36 · pour 1.74–4.86 (300→900 Hz) · fizz 2.1–10.8 thinning 7.0–10.0 · plop 5.70 · tink 10.00 · breath 12.60 · silence 13.6–14.0.
**Cutdown:** clicks 0.04–0.18 · hiss 0.20–0.70 · pour 0.94–2.54 · fizz thinning 3.6–4.4 · plop 3.20 · breath 4.42 · silence 5.6–6.0.
No music, no melody, no beat: noise beds, filtered noise foley and short damped inharmonic partials only.

**Sync report** (`evidence/final/sync-report.md`, `.json`): onset = first 5 ms RMS window in the cue band crossing 22–45 % of the window peak; all tested cues are within ±0.12 frames of target: hero wet tick 0.0 ms, **hiss 7.40 → 0.0 ms**, **plop 17.40 → −5.0 ms (−0.12 f)**, **tink 23.00 → −5.0 ms (−0.12 f)**; vertical hiss 0.0 ms, plop −5.0 ms, tink −5.0 ms; cutdown hiss 0.0 ms, plop −5.0 ms. Loudest RMS window = **hiss** in all three cuts. Tail silence verified (peak 0.000000).

---

## 2. Director's direction → implemented reality

### 2.1 Art direction, world, materials

| Direction | Implemented in Stage B |
|---|---|
| Dusk world, not orange wash | Sky dome shader (`stageb/materials.js`): ink `#0B1730` top → dusk `#2C4A7A` → thin amber `#F5A23A` horizon band + soft amber hairline that survives into blue hour; pushed to blue hour by `theme.duskCurve` (uDusk). |
| Clean cream-amber sun disc, no triangle | Opaque `CircleGeometry` shader (cream core → amber edge, soft edge) + small additive halo, radial gradient only; no internal shapes. Opaque so it lands in the liquid's refraction buffer. |
| Dark stone / ink-lacquered floor, soft reflection | Glossy dark navy stone circle with procedural mottling map, clearcoat 0.22, env sheen; cool reflection environment (PMREM) with two thin strips + low warm horizon glow. |
| Refractive liquid with `glow` uniform, ≥ 3 tonal steps | `makeRefractiveLiquid`: `MeshPhysicalMaterial` with `transmission 0.90`, `thickness 0.5`, `ior 1.34`, `attenuationColor #C8321A`, `attenuationDistance 0.42` (tumbler: 0.20/0.80 for a deeper glass), **plus injected `uGlow` uniform** (`onBeforeCompile`) adding core/edge colour separation and a Fresnel backlit rim `#FF7A3D`. Driven by `theme.liquid.glowCurve` (0.55 → 1.0 at 19.5 s → 1.95 at 23.0 s). Sun/sky refract through the liquid (sun is visible through the bottle and glass in macro frames). |
| Thick glass walls / edge / base | `makeThickGlass`: alpha-blended physical glass with injected Fresnel rim (bright edge where glass turns away, heavier base, slight cool-green tint reference) + env speculars. Bottle/tumbler keep the canonical heavy-base profiles. |
| Condensation | 46 larger beads (0.011–0.028, flattened, env-lit, kept off the label) + 4 run-down trails whose lead beads slide during shot 1 (optional polish item 10 implemented; trails themselves are static chains with a sliding lead bead). |
| Label | Cream uncoated paper with stronger fibre hairs/specks, pressed-relief wordmark via a generated bump map, ink mottling, upright Fraunces ORLA; flavour line enlarged 1.6× (27 → 44 px). Legible in the packshot. |
| Cap | Solid closed-top lathe + raised gold bezel ring + inlay disc 4.5 mm above the cap top (top texture: halo, half-sun, ORLA). No hollow; verified in preview `03_cap_top_inlay_7.2.jpg`. |
| Pour | Pivot group at shoulder (`y = 1.66`), bottle held in the air at upper-left, label turned to the back (never sideways, never touches the surface), tilt −2.25 rad; slightly translucent refractive wobbling stream (`PourStreamB`, transmissive, radius breathing + wobble, 0.23 s outCubic head / 0.15 s inCubic tail); 8 ballistic splash droplets; 3 additive impact ripple rings; 46 rising bubbles in the tumbler; level 0.18 → 0.70 with a 2.2 % damped settle overshoot. |
| Slice | New `createSliceB`: thick (0.075) extruded wedge slice with rind side-wall + rims, pith ring + pith membranes, **transmissive** flesh wedges (transmission 0.62, attenuation `#F4501A`), glistening pulp vesicles, additive wet highlight crescent. |
| Props | Tumbler, slice, removed cap only. No whole oranges, no striped runner. |
| Lighting / grade | Low amber sun-back key + cream rim + cool blue fill + two thin strip rims + neutral-warm front key; ACES via `OutputPass`; UnrealBloom threshold **1.10**, strength **0.15–0.17** (≤ 0.18), radius 0.42; grain 0.024, vignette 0.22, chroma 0. No 2D bloom or floating orbs; subtle additive floor caustic (opacity ≤ 0.2) under the glass during the hand-off/packshot (optional polish 11, simplified). |

### 2.2 Hero timeline (28.5 s · 24 fps · 684 frames) — all timings in `control/timeline.json`

| # | Time | Shot (as implemented) | Camera keys / motion | Text (branded) |
|---|---|---|---|---|
| 1 | 0.0–2.5 | Macro flutes + condensation: visible from frame 0 (mean luma of first frames ≈ 97/87, no fade); raking strip light sweeps left→right; 4 trail beads slide; bottle turned so label is out of frame | push-in `(0.82,1.60,1.52)→(0.64,1.52,1.06)` fov 30, inOutSine | — |
| 2 | 2.5–6.0 | Low-left arc reveal, capped bottle, sun behind shoulder, label readable | `(−2.35,0.80,4.25)→(−0.24,1.12,4.45)` fov 34 inOutCubic; bottle counter-turns −0.24 → +0.04 rad; 0.30 s hold | — |
| 3 | 6.0–8.5 | Cap macro, near top-down: 5 ratchet clicks 6.2–7.0 (0.12 rad each, 0.075 s outCubic), beat, then inCubic lift out of top of frame 7.6–8.12; vapour wisp from 7.48 s | slow push `(0.40,2.76,1.08)→(0.34,2.62,1.00)` fov 26 | — |
| 4 | 8.5–13.5 | Low glass-height backlit pour: bottle in the air from upper-left (enter 8.5–8.98), stream 8.98–12.92, level 0.18→0.70 (9.26–12.92), exit 12.98–13.45; label hidden (back of bottle) | `(0.46,0.50,4.10)→(0.54,0.54,3.90)` fov 36 | — |
| 5 | 13.5–16.5 | Macro inside/at the glass: liquid surface with expanding impact ripples, rim highlight, bubbles rising, sun glow behind | `(1.00,1.16,1.22)→(0.92,1.12,1.04)` fov 30 inOutSine | — |
| 6 | 16.5–19.5 | Slice falls (16.55 → lands 17.40, inQuad, damped bounce), lined up over the sun disc = eclipse; **0.5× slow-motion window 16.90–17.40** (ends on landing), then inOutCubic settle; 0.45 s hold | `(0.62,1.20,3.42)→(0.62,1.22,3.36)` fov 30; sun auto-aligned so the ray through the landing slice centre hits the sun plane | — |
| 7 | 19.5–23.0 | **The hand-off**: static lens. Sun sinks inOutSine to below horizon 19.5–23.0, sky goes to ink (dusk 0.10→1.0), liquid `uGlow` rises 1.0→1.95, floor caustic rises; nothing else moves | static `(0.62,1.22,3.36)` fov 30 | — |
| 8 | 23.0–26.0 (free: held to 28.5) | Blue-hour packshot: upright bottle (label frontal), removed cap standing beside it on the stone, tumbler with glowing liquid + slice on rim; 4 % push-in over 23.0–28.5 | `(0.30,1.02,5.20)→(0.28,1.00,4.99)` fov 30 inOutSine | *“The last light, poured.”* 23.6–25.8 s (italic Fraunces 430, cream, left at x 8.5 %, baseline y 20.5 %) |
| 9 | 26.0–28.5 | Ink end card (branded only): mark slides in from right (outExpo), ORLA mask-reveals, tangerine rule draws, APERITIVO tracks in; 2D grain + vignette. No colophon, no tableau lockup | — | ORLA / APERITIVO 26.0–28.5 |

Sun continuity: `theme.sky.sunYPath` sinks slowly across shots 2–5 (1.72 → 1.22), the eclipse/hand-off use the ray-aligned sun height and `theme.sky.sunSink` (19.5–23.0, inOutSine, to −3.4); glow and dusk are single curves across the whole film.

### 2.3 Vertical 14.0 s (1080×1920 · 336 frames, recomposed cameras)

0–1.5 cap-twist macro hook (3 clicks 0.12/0.36/0.60, lift 0.86–1.42, wisp) · 1.5–5.0 full-height pour (camera `(0.56,1.41,5.9)→(0.60,1.42,5.72)` fov 50; bottle in the air at upper-left, stream 1.98–4.46, glass at the bottom, level 0.16→0.70) · 5.0–7.0 slice eclipse, landing 5.70 with 0.5× window 5.20–5.70 · 7.0–10.0 hand-off, static lens, sun sinks 7.0→10.0 · 10.0–14.0 packshot (bottle, cap, glowing glass and slice) in the lower half with 4 % push `(0.10,2.20,10.3)→(0.10,2.16,9.95)` fov 36; *“Bitter, beautifully.”* 10.4–12.4 (baseline y 30.5 %, centred), ORLA / APERITIVO lockup 12.6–14.0 (transparent overlay, wordmark baseline y 36 %, mark above).
Safe-zone stills: `evidence/final/safe-zones/vertical-tagline_11.4-safe-zones.jpg`, `vertical-orla_13.5-safe-zones.jpg` (+ clean twins) — red bands = top 14 % (0–269 px) and bottom 20 % (1536–1920 px), green lines = y 300 / 1400 px type band. Product base sits ≈ 77 % (≈ 1480 px, above 1536); all type sits within y ≈ 350–860 px.

### 2.4 Cutdown 6.0 s (1920×1080 · 144 frames, own setups)

0–0.8 cap release (top-down macro, 3 clicks 0.04–0.18, lift 0.30–0.58, wisp) · 0.8–2.6 backlit stream (bottle from upper-left, glass lower, level 0.34→0.70) · 2.6–3.6 slice eclipse (lands 3.20, damped bounce, sun aligned behind slice) · 3.6–4.4 sun dips (`ALIGN.y → −3.3`, dusk 0.08→0.92, glow 1.0→1.88, caustic rises) · 4.4–6.0 hard cut to the cream poster card: tangerine disc + ink eclipse dot + orbit ring slide in from right (outExpo), ORLA mask-reveals (ink Fraunces 600), tangerine rule draws, *“Bitter, beautifully.”* (italic ink) — one text moment, no APERITIVO.

### 2.5 Text budgets (detected, not just declared) — `evidence/final/copy-timing-inventory.json`

| Cut | Budget | Declared in `control/copy.json` | Detected from frames | Verdict |
|---|---|---|---|---|
| Hero typography-free | 0 | none | 0 (identical picture to branded before overlays; label only) | pass |
| Hero branded | 2 | tagline 23.6–25.8; end card 26.0–28.5 | diff free vs branded: **[23.625, 25.833]**, **[26.0, 28.5]** | pass (2) |
| Vertical | 2 | 10.4–12.4; 12.6–14.0 | cream-pixel detector in y 14–47 %: **[10.542, 12.333]**, **[12.75, 14.0]** (heuristic also fires on the gold cap / sun at 0–5.5 s; type windows inside the packshot beat are the two listed) | pass (2) |
| Cutdown | 1 | 4.4–6.0 | mean-luma > 150: **[4.417, 6.0]** | pass (1) |
| Key visuals | ≤ 2 elements | — | Blue Hour: ORLA (+ dot) + tagline; Flutes: small ORLA only; Eclipse: ORLA + tagline | pass |

### 2.6 Probes — measured results vs acceptance tests (`evidence/probes/behaviour-probes.json`, `evidence/final/SUMMARY.md`)

| Test | Target | Measured | Status |
|---|---|---|---|
| Resolution / format / fps | 1920×1080 hero, 1080×1920 vertical, 1080p cut6, 24 fps, AAC stereo 48 kHz | as listed in §1.1 | pass |
| Durations | 27.5–29.0 s · 13.5–15.0 s · 6.0 s ±2 f | 28.500 s · 14.000 s · 6.000 s (144 f) | pass |
| Free master text-free | 0 overlay text | 0 overlay calls + stills review | pass |
| Branded text windows | ≤ 2 starting ≥ 23.0 s | [23.625, 25.833], [26.0, 28.5] | pass |
| Cut peaks vs table | ±1 frame | hero free/branded cut candidates at **2.5, 6.0, 8.5, 13.5, 16.5, 23.0 (+26.0 branded)** s; vertical 1.5, 5.0, 10.0; cutdown 0.833 (0.8), 2.625 (2.6), 4.417 (4.4) | pass (detector threshold 16 luma; soft cut 3.6 s in cut6 not detected as a cut by design) |
| Hand-off motion | mean < 1.5 (19.5–23.0) | **0.598** (free) / **0.597** (branded) | pass |
| Hero overall mean motion | 2.0–3.5 | **1.676** (free) / **1.772** (branded); vertical 2.000, cutdown 3.523 | **NOT met** — see §4 |
| Warm-pixel share ≤ 40 % per shot | ≤ 0.40 | see table below | **partly NOT met** — see §4 |
| Frame 22.5 s warm < 15 %, liquid brightest saturated region | < 0.15 | warm 0.396 (strict S>0.5: 0.221); brightest saturated pixel (0.567 W, 0.533 H, hue 26.5°, S 0.82, V 0.91) = tumbler liquid | liquid ✓ · share **NOT met** |
| Material stills | sun through liquid, solid cap top, readable wordmark | previews `05_pour_10.5`, `01/02`, `03_cap_top_inlay_7.2`, `10_packshot_24.4` | pass (visual) |
| Sound loudness / peak | −16 ±1 LUFS, ≤ −1 dBTP | MP4s −16.5 / −16.5 / −16.5 / −16.7 LUFS; TP −1.5 / −1.5 / −2.1 / −1.9 dBTP | pass |
| Loudest foley = hiss; last 0.4 s silent; sync ±1 frame | — | hiss loudest in all 3 cuts; tails silent; cue deltas 0.0 / −5.0 ms (≤ 0.12 f) | pass |
| Key visuals | 3 files, aspects, ≤ 2 text elements, eclipse ≤ 2 % | 16:9 3000×1688, 4:5 2400×3000, 4:5 2400×3000, 2:3 2000×3000; eclipse 0.496 % | pass |

**Warm-share per shot (hero, branded, approximate PIL/HSV method on 240×135 samples: warm = hue 0–48° or ≥ 345°, S > 0.25, V > 0.12, skipping near-black; strict = S > 0.50, V > 0.30):**

| Shot | warm mean | warm max | strict max |
|---|---|---|---|
| s1 flutes | 0.268 | 0.268 | 0.094 |
| s2 arc reveal | 0.303 | 0.311 | 0.080 |
| s3 cap macro | 0.421 | **0.447** | 0.150 |
| s4 pour | 0.228 | 0.235 | 0.094 |
| s5 inside glass | 0.601 | **0.644** | 0.394 |
| s6 eclipse | 0.411 | **0.436** | 0.253 |
| s7 hand-off | 0.378 | **0.405** | 0.238 |
| s8 packshot | 0.333 | 0.340 | 0.126 |

**Motion (mean |Δluma| per frame, 320×180, same metric as Stage A):**

| Cut | Mean | Peak (time) | Per-second means |
|---|---|---|---|
| Hero free | 1.676 | 78.65 @ 2.50 s | 2.51, 2.93, 4.12, 1.25, 2.61, 0.64, 2.74, 3.48, 3.79, 0.45, 0.55, 0.65, 0.49, 3.67, 2.35, 2.70, 4.30, 1.79, 0.58, 0.51, 0.67, 0.60, 0.52, 1.89, 0.45, 0.47, 0.47, 0.43, 0.39 |
| Hero branded | 1.772 | 78.65 @ 2.50 s | same as free; 23–26 s 1.96, 26–27 s 0.47→3.09 (end-card cut), 27–28 s 0.40, 0.40 |
| Vertical | 2.000 | 61.81 @ 1.50 s | 2.14, 9.52, 0.60, 0.74, 0.74, 7.53, 0.74, 0.70, 0.78, 0.68, 1.88, 0.37, 1.08, 0.51 |
| Cutdown | 3.523 | 140.38 @ 4.42 s (cream-card cut) | 6.64, 0.72, 2.57, 1.84, 9.04, 0.45 |

---

## 3. Pipeline, Stage C controls, re-render

### 3.1 Source map (`projects/motion/stage-b/source/`)

- `src/main.js` — registers Stage B scenes `hero-free`, `hero-branded`, `vertical`, `cut6`, `kv-bluehour-16x9`, `kv-bluehour-4x5`, `kv-flutes`, `kv-eclipse` (legacy proto scenes kept buildable); loads control JSON at boot.
- `src/stageb/config.js` — runtime `fetch('../control/theme.json|copy.json|timeline.json')` with bundled build-time snapshots as fallback (`console.warn` + `controlSource` in `__MOTION`); curve, camera-keyframe, shot-lookup and slow-motion clock helpers.
- `src/stageb/materials.js` — sky dome, sun disc, stone floor, dusk PMREM env, refractive liquid (`glow` uniform), thick glass (Fresnel rim).
- `src/stageb/productB.js` — Stage B bottle (label texture+bump, solid cap + raised inlay, condensation beads + trails, refractive liquid, thick glass), cap prop, tumbler, bubbles, slice, `PourStreamB` (+ splash), wisp.
- `src/stageb/world.js` — dusk world assembly, lights, composer, atmosphere application, sun ray alignment helper.
- `src/stageb/shots.js` — shared pour / eclipse-slice (slow-mo) / packshot / ripple setups.
- `src/stageb/hero.js`, `vertical.js`, `cut6.js`, `keyvisuals.js` — the timelines and KV scenes.
- `src/stageb/textB.js` — copy lines, ink end card, cream poster card.
- `player.html` — `?scene=…&capture=1&w=&h=` deterministic player (`window.__MOTION.renderAt(t)` / `renderStill(t)`).
- `render.mjs` (port **8113**, resumable frames in `source/work/frames/<scene>-<w>x<h>/`), `stills.mjs` (batch stills, used for key visuals), `render_finals.sh` (single resumable final batch), `sound.py`, `make_evidence.py`, `finalize_evidence.py`, `build.mjs`.

### 3.2 Stage C live controls (`projects/motion/stage-b/control/`)

The player fetches these at runtime from `../control/` (no code change, **no rebuild** needed):

| File | What it controls |
|---|---|
| `control/theme.json` | palette hexes; sky gradient stops + amber band/sky gain; sun colour/intensity/radius/position, `sunYPath` (shots 2–5) and `sunSink` curve+timing (19.5→23.0); `duskCurve` (sky → blue hour); `liquid.core/edge/rim`, absorption distance, thickness, IOR, transmission, roughness and `glowCurve`; bloom `threshold/strength/radius`; grain; vignette; exposure; warm budget note. |
| `control/copy.json` | every overlay line: text, `on`/`off`, fadeIn/fadeOut, family/style/weight/colour/tracking and `pos16x9` / `pos9x16` (x, y fractions; size = fraction of min(W,H); align); ink end card params (on/off, wordmark, descriptor, bg colours, wordSize, wordY) and vertical overlay lockup; 6 s cream card params; key-visual copy/positions. |
| `control/timeline.json` | hero shot table (in/out/ease/hold, `brandedOnly` flag on s9), camera keyframes per shot (absolute film time, pos/target/fov), `slowmo` (shot, factor 0.5, start 16.9, end 17.4), `freeMaster` hold; cap ratchet/lift, pour enter/stream/fill/exit, slice fall/land, bottle counter-turn, packshot layout; the same for vertical (beats, cameras, cap, pour, slice, packshot) and cut6 (beats, cameras, cap, pour, slice, sundip). |

Verified: the player logged `controlSource = {theme:'live', copy:'live', timeline:'live'}` during the final renders. After a Stage C edit, re-render (frames must be forced because existing frames are reused):

```bash
cd .
node projects/motion/stage-b/source/build.mjs            # ONLY if source code changed
FORCE=1 bash projects/motion/stage-b/source/render_finals.sh
#   or under the GPU queue:
#   ./infra/gpu_queue.sh orla-final-render env FORCE=1 bash projects/motion/stage-b/source/render_finals.sh
# key visuals (needs a static server on 8113; render.mjs starts one itself, stills.mjs does not):
node scripts/serve.mjs projects/motion/stage-b 8113 &
node projects/motion/stage-b/source/stills.mjs '[{"scene":"kv-bluehour-16x9","w":3000,"h":1688,"out":"key-visuals/orla-kv-bluehour-16x9-3000x1688","fmt":"png"},{"scene":"kv-bluehour-4x5","w":2400,"h":3000,"out":"key-visuals/orla-kv-bluehour-4x5-2400x3000","fmt":"png"},{"scene":"kv-flutes","w":2400,"h":3000,"out":"key-visuals/orla-kv-flutes-4x5-2400x3000","fmt":"png"},{"scene":"kv-eclipse","w":2000,"h":3000,"out":"key-visuals/orla-kv-eclipse-2x3-2000x3000","fmt":"png"}]'
python3 projects/motion/stage-b/source/finalize_evidence.py   # refresh probes/summary/sync/KV previews
```

Live preview: serve `projects/motion/stage-b` on 8113 and open `source/player.html?scene=hero-branded` (space pauses, → skips). Note: `render.mjs` frames are resumable — use `FORCE=1` (or delete `source/work/frames/<scene>-<w>x<h>/`) whenever theme/copy/timeline changes.

### 3.3 Render times (M4 Pro, ANGLE Metal, Chrome headless)

- 720p: hero-free 18.2 s, hero-branded 10.9 s, vertical 13.1 s, cut6 13.8 s (each includes x264 encode; frames ≈ 15–22 ms each at 720p).
- 1080p finals inside one `infra/gpu_queue.sh orla-final-render` job (18:21:34 → 18:27:38, **6 min 4 s total** for 4×720p + 4×1080p): hero-free 126.6 s (≈ 49 s frames + x264 preset slow), hero-branded 68.8 s, vertical 58.3 s, cut6 36 s.
- Key visuals (PNG 2400–3000 px): < 0.5 s capture each after context boot.
- Sound synthesis: ≈ 40–60 s for all three cuts (pure Python DSP + ffmpeg loudness/AAC QC passes).
- Evidence: `make_evidence.py` ≈ 2–3 min; `finalize_evidence.py` ≈ 40 s.

---

## 4. Honest gaps and limitations

1. **Warm-pixel budget (acceptance 7) is only partly met.** Under the stated approximate HSV method, shots s3 (cap macro 0.45), s5 (inside glass 0.64), s6 (eclipse 0.44) and s7 (hand-off 0.41) exceed the 40 % ceiling, and at 22.5 s the warm share is 0.40 (strict S>0.5: 0.22) versus the < 15 % target. Visually the world reads blue/ink with a warm horizon, gold cap and warm floor sheen, and the liquid is the brightest saturated region at 22.5 s, but the warm floor reflection + horizon hairline + amber sun/glass glow keep the measured warm area above target late in the hand-off and in the gold/top-down macros. If Stage C wants this tighter: lower `sky.sunYPath`/`sink` horizon hairline (`uHairline`) or `floor` env response, or shift hand-off timing earlier — all possible without touching picture code except the floor env, which is a one-line constants change.
2. **Hero overall mean motion is 1.68 (free) / 1.77 (branded), below the 2.0–3.5 target.** The film was deliberately built with held shots and a static hand-off (0.60, well under 1.5); the 5 front-loaded shots plus a long calm packshot/held shot 8 pull the mean down. No picture re-render was done at handoff.
3. **Glass is not built-in transmission.** Because Three's transmission pass excludes transmissive/transparent objects, the tumbler/bottle glass is a Fresnel-rimmed alpha-blended `MeshPhysicalMaterial` (speculars + env) while the liquid remains opaque-pass `transmission` so the sun refracts through it. Edge/base thickness reads via Fresnel rim and profile, not true spectral refraction; no caustic photon mapping (floor caustic is a small additive gradient).
4. **Shot 5 "macro inside the glass"** shows the liquid surface, ripple rings, rim highlight and rising bubbles mostly below the surface; in that macro the refractive liquid hides most bubble pearls, so the beat reads as surface ripples + rim + droplets rather than visible bubble streams (bubbles are clearly visible in the pour and packshot shots).
5. **Sun ray alignment for shots 6–7** is computed from the landing camera so the eclipse lines up; the sun's height therefore shifts slightly (≈ 0.2 world units) at the 16.5 s cut relative to the slow `sunYPath` descent. Within shots 2–7 the descent is monotonic and never resets; the timed sink is 19.5–23.0 s.
6. **Pour droplets/stream** are stylised geometry (wobbling transmissive rope + 8 cycling ballistic beads + additive ripple rings), not a fluid sim. The vapour wisp is three additive noise ribbons.
7. **Condensation trails** are static bead chains with one sliding lead bead per trail (optional polish 10 simplified).
8. **Sound:** synthesized and measured (LUFS, true peak, AAC round-trip, envelope onset sync, tail silence), but **no human listening test** was performed. It contains no music, melody or beat by construction (noise beds, band-passed noise, damped inharmonic partials); the plop/tink/breath do contain short damped sine partials as foley. Vertical and cutdown use their own retimed cue lists built from the same synthesis recipes (clicks, hiss, pour 300→900 Hz, fizz, plop, tink, breath) matched to their cuts, not literal copies of the hero stems. WAV true peaks are conservative on vertical (−4.7 dBTP) because the 192 kbps AAC encode overshoots on the hiss; MP4s land at −2.1 dBTP.
9. **`pix_fmt` reports `yuvj420p`** (full-range) in ffprobe for all MP4s, although encoded as yuv420p High profile with `-pix_fmt yuv420p`; the source frames are full-range JPEGs so ffmpeg tags the stream full-range. Players handle it, but strict colour pipelines should note it.
10. **Vertical text-window detector** is a heuristic (bright cream pixels) and also fires on the gold cap / sun in beats 1–2; the two type windows inside the packshot beat match `copy.json` within 1–5 frames. Hero windows were verified by free-vs-branded frame differencing.
11. **Packshot label** is legible at 1080p (ORLA, APERITIVO and 1.6× flavour line are readable in preview `10_packshot_24.4.jpg`), but the label stock reads slightly cool under the blue-hour fill; a small emissive term keeps it cream.
12. **Key visuals:** Blue Hour includes a small tangerine dot attached to the ORLA wordmark (part of the mark, counted within the ORLA element); Eclipse's slice-over-disc alignment was verified by pixel centroids of the tangerine disc ring and the slice pith ring (0.496 %), with the layout concentric by construction.
13. **Smoke/pipeline notes:** `source/work/frames/` (≈ 0.9 GB of resumable JPEG frames) is kept for resumability; `source/work/prev/` contains iteration stills. Legacy Stage A proto scenes remain in `src/scenes/` and build, untouched for compatibility. Stage A directory was not modified.

---

## 5. Evidence index (`projects/motion/stage-b/evidence/`)

- `final/SUMMARY.md` — one-page measured summary (finals, text windows, motion, warm share, key visuals).
- `final/media-probe.json` — ffprobe + EBU R128 for 4 finals, 4 web siblings, 3 WAVs.
- `final/copy-timing-inventory.json` (+ `text-inventory.json`) — declared vs detected text windows per cut.
- `final/warm-share.json` — per-shot warm/strict-warm share, frame 22.5 s, method.
- `final/kv-eclipse-alignment.json` — slice/disc alignment measurement.
- `final/sync-report.md` / `.json` — cue onset sync, loudest foley, tail silence.
- `final/*contact-sheet*.jpg` — hero branded 1 frame/s (29 frames), hero typography-free 12 evenly spaced, vertical 8 evenly spaced, cutdown 6 evenly spaced.
- `final/previews/` — 11 hero stills (flutes 0.8, reveal 5.2, cap top 7.2, cap lift 7.95, pour 10.5, inside glass 15.2, eclipse 17.4, hand-off 21.5 & 23.0, packshot 24.4, end card 27.2), 6 vertical stills, 5 cutdown stills (1080p-derived).
- `final/safe-zones/` — vertical overlay stills at both text moments (+ clean twins).
- `final/key-visuals/` + `final/key-visuals-preview-sheet.jpg` — KV previews and 4-panel sheet.
- `probes/` — `behaviour-probes.json`, `motion-*.json` (full per-frame luma-delta curves), `warm-share.json`, `kv-eclipse-alignment.json`, `media-probe.json`, `summary.json`.
- `final/SUMMARY.md` is regenerated by `source/finalize_evidence.py`; `probes/behaviour-probes.json` + contact sheets by `source/make_evidence.py`.

All Stage B work lives under `projects/motion/stage-b/`; static server on port 8113 was stopped at completion.
