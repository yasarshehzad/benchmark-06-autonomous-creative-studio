# Stage B — Deep End · Implementation Report

**Implementer:** DeepSeek V4.1 Flash 1214 (Stage B production from Claude Opus direction)
**Scope:** `projects/website/stage-b/` only. Stage A, `repo/`, root `package.json`, logs and git were not touched. No npm install, no subagents, no concept 2/3 changes.
**Fiction notice:** Deep End, Jubilee Lido, Marchwater, *Dry Spell*, its artists and visitor details are invented. *Dry Spell* is presented as 21 November 2026 – 28 February 2027.

> **Server note:** the dev static server used for QA (`node scripts/serve.mjs projects/website/stage-b/prototype 8111`, PID **54001**) was still alive when the time-box ended; stop it with `kill 54001` if it is still running. Run locally with that same command and open `http://127.0.0.1:8111/`.

---

## 1. What was built, mapped to the direction

### §2 Keep
- Coral hero field with Bricolage 800 “The pool” over Instrument Serif italic *empty.*, arch image on the right, butter sun, and bottom line “Jubilee Lido, Marchwater / Wed–Sun, 10:00–16:00”.
- DeepEnd wordmark (grotesque + serif italic + coral dot); giant footer wordmark and “A fictional gallery for a very real afternoon.”
- “Dry Spell” display lockup on ink; the four works, artists, mediums and one-line texts (Towel Song line kept verbatim).
- Teal visit section, illustrated Marchwater map card, “Plan a slower afternoon.” and the four visit blocks.
- Scene architecture: three-arch pavilion, DEEP END sign, float garland, diving tower, colonnade, sea glimpse.
- Lazy init, off-screen/hidden pausing, `aria-pressed` tabs, live region, reduced-motion handling, `?fallback=1`.

### §3 Cut or simplify
- Removed the tracked marquee, hero image caption, intro facts table, wide band image + caption, separate Works section, repeated “The lido, up close.” scene title, “Explore Dry Spell” and the Works nav item.
- Removed the map microtext (“A small town…”, “Facing the sea…”), “LOWER PROMENADE” label, visit fiction/prototype paragraph, scene sun ball, stray teal sphere, and old slab/foam-bar works.
- The leaked overlay strip is gone: the canvas overlays are contained inside `.basin-viewer` (`overflow: hidden; isolation: isolate`), with no fixed/leaking UI.

### §4 Copy, palette, type, layout
- **Dates/hours/closures/lates/quiet hour** applied exactly: exhibition 21 Nov 2026 – 28 Feb 2027; Wed–Sun 10:00–16:00; closed 24–26 Dec and 31 Dec–1 Jan; lates Fri 29 Jan and 26 Feb until 19:00; quiet hour Sundays 10:00–11:00. No July/August lates.
- **Palette** tokens in `control/theme.css`: paper `#F7EBD3`, coral `#F45D41`, ink `#0A2629`, teal `#1C9A9B` (visit only), butter `#FFC24D` (sun disc, active underline, loader/progress only), lines at 20%/18%. Ink on coral throughout; cream italic on coral at display size only (switches to ink below 1120px).
- **Type:** Bricolage 700/800 display, Instrument Serif Italic accent, Instrument Sans body; no uppercase text-transform anywhere; minimum rendered font-size 14px (SVG map labels included). Words removed from site source and visible copy: spring / August / prototype / marquee (verified 0).
- **Copy:** exact Opus strings in `control/copy.json` (430+ lines, all visible text, aria-labels, alts, loader/hint text, meta). Curator attribution is “Ines Hartley, curator”. Intro paragraph keeps the original “For most of the year…” text with “This winter it holds something quieter.”
- **Five bands:** Hero → Intro (ink, no image) → Basin (paper heading row + full-bleed 3D viewer + four-card works strip on paper) → Visit → Footer. Desktop page height **4,499px** (target < 4,800; Stage A 6,621px).
- **Basin layout:** full-bleed canvas at `100svh − header` (1440×824). Under it, four work buttons (image, title, artist, medium, description). “Whole basin” text button sits in the heading row; together there are exactly **5 `[data-view]` buttons**, each with `aria-pressed`. Captions are in the strip, not on the canvas.
- **Overlay restraint:** canvas overlay is only three round icon buttons (zoom out, zoom in, reset; all aria-labelled) plus one helper line that fades (`is-dismissed`) on the first drag/pinch/zoom/key action. No persistent scene title, no captions on canvas.
- **Mobile:** hero stacks headline → lede → CTAs, then a 4:5 arch (`archAspect 0.8`), sun kept whole upper right; canvas `70svh` (390×591, viewer 64→654px inside 844 viewport); works strip is a horizontal `scroll-snap-type: x mandatory` row of 82%-width cards with description inside; `scrollWidth = 390` (no horizontal overflow).
- **Hero:** CSS `.hero-sun` is butter, whole, upper right, overlapping the arch by roughly 35% on desktop; hero still is re-rendered from the new scene with **no rendered sun**; no hero caption.
- **Visit:** butter circle removed (butter share kept small); teal section keeps h3 blocks (Opening hours, Tickets, Finding us, Access), CTA “Step into the basin”, and the cleaned map (labels: Marchwater, Marchwater station, 12 min walk, Jubilee Lido, the sea; caption “Jubilee Lido, Lower Promenade”).

### §4 3D scene rebuild (`prototype/src/lido.js`, `textures.js`)
- **Light/sky/sea:** ACESFilmic tone mapping, exposure 0.95 (Stage C token; direction said ~1.0), `PCFShadowMap` (per the note that PCFSoft was removed in three 0.187), 2048 shadow map desktop / 1024 mobile. Directional sun is low from the tower/deep-end side, warm 15:20 light. Pale gradient sky `#C9DFE2 → #E2E1D0 → #F4CDA0` with off-frame glow (no dark top, no sun ball). Sea `#3F7F86` with cold gradient, distance haze and a single animated glitter path.
- **Basin/plaster:** pale painted basin `#8CCBC6` with trowel/roller canvas paint, lane stripes + T bars `#1D5D69`, one 15cm teal glazed tile frieze at the old waterline, slim coral pin-line, faint 30cm tidemark band, faded DEEP END floor lettering, blown-leaf instances, shallow deep-end puddle with low roughness + painted pavilion/sign reflection texture. Lime plaster `#EAD9B8` has ~60% less noise, gentle bloom and soft vertical weathering streaks; extruded facade UVs normalized so texture maps once.
- **Shallow Water:** exactly **160** instanced irregular glazed shards (10-sided, bevelled, slightly dished, 2–4cm visual thickness) in three shared physical clearcoat families (celadon 54, cream 54, cobalt 52; per-instance colour/rotation/scale variation). Laid in a jittered 7-column grid across four treads (38/42/42/38), tapering from 6m wide at the top to ~1.7m at the bottom and ending at z = −11.15, ~0.35m (one 30cm tile) short of the deep-end line. Foam bars, droplets and sphere removed.
- **The Last Length:** 62 instanced floats along a catenary-like cable with slight sag droop, 0.88–1.12 scale jitter and oversized floats every 9th; steel collars/post anchor and wing bracket. An invisible cast-only proxy caster (`colorWrite:false`) throws the garland’s raking chain of shadows across the lane area under the same sun vector.
- **Heat Index:** six thicker glass cylinders (0.26m depth) using physical `transmission` 0.56, thickness 0.78, IOR 1.46, clearcoat + seeded lens maps, all in brass torus rims (plus slim dark inner ring) that catch the sun (seen clearly in the right-terrace three-quarter view).
- **Towel Song:** three woven stripe textures with twill/weft/warp detail and fold shading, built geometry with **26 fringe strips per towel** (real geometry, inherits hem motion), gravity sag, slower wind (frequencies 0.34–0.95 vs old 1.25–1.8).
- **Winter props:** five furled two-tone parasols (vertex-coloured panels, ties, brass finials), three neat stacks of 4–5 folded loungers with folded towel, four agaves; parasols and stacks replace the old open parasols/loose loungers.
- **Five views** (`scene.json`; desktop FOV 38°, mobile FOV 46°; straight verticals): Whole basin (deep-end corner, deck eye 4.75m), Shallow Water (standing on the top shallow step, eye 4.15m = 1.6m above the step, looking diagonally down the spill), The Last Length (basin floor 1.6m, looking up, garland/sign in top third, floor/lanes/shadow in foreground), Heat Index (three-quarter on the east wing from the right terrace, eye 4.8m), Towel Song (from the high board, eye 11.5m, across the colonnade). Mobile poses are separate and tuned for portrait.
- **Interaction/loading:** 1.2s `easeInOutCubic` camera moves with an arc lift so transitions never cut through the coping; snap under reduced motion; zoom clamps to a minimum distance (`minDistance 3.2m`, `maxZoomIn 0.55`, small dolly-out 0.16); collision solver clamps the camera inside the basin walls/floor/step height when low, above deck/coping when crossing, and pushes out of solid AABBs (pavilion, wings, colonnade wall/roof/columns, tower, high board, sea wall). Loader = existing hero still full-bleed + 2px butter progress line, no labels. Helper copy switches by pointer type; fades on first drag. Deep links `#basin/<view>` implemented (reload + back/forward).
- **Performance split:** `app.js` contains no Three import; `lido.js` is loaded with dynamic `import('./lido.js')` only when the basin nears the viewport. Static architecture/props are merged by shared material via `mergeGeometries`; repeated ropes/shards/leaves/floats are instanced; repeated geometries share materials. Rounded-box segment counts and float/proxy sphere tessellation were reduced to bring render triangles under budget.

### §5(a)–(b) build steps
1. Copy/date pass — done; see text audit.
2. Page restructure — done; five bands, 4,499px desktop, exactly 5 view buttons.
3. Light & sky — done (sun, sky, sea, ACES; see honest deviation on sun altitude).
4. Basin/plaster materials — done.
5. Shallow Water + floats/lenses/towels — done. Macro stills exist in `evidence/raw-assets/work-shallow.png` and rendered `work-shallow.webp`.
6. Cameras — done; five desktop + mobile poses, zoom clamp, collision.
7. Performance split — done; budgets hit (below).
8. Re-render all stills — done (`hero-lido`, `basin-fallback`, four `work-*`, `og-lido`), all from the rebuilt Stage B scene using `tools/render-assets.mjs`; strip images are detail crops different from the live views.
9. Fallback + mobile QA framing fixed — done (`qa-run.mjs` frames both at section top; fallback viewer is reduced in fallback mode so heading, still and works strip are all in the 1440×900 frame; mobile canvas is fully visible 64–654px).
10. Deep links — done (optional step).

---

## 2. Files changed / added

**Changed**
- `prototype/index.html` — rewritten around five bands, new copy defaults, control theme link, new basin UI/strip/fallback/loader markup.
- `prototype/assets/styles.css` — rewritten responsive design system (tokens fallback, layout, strip, overlay, mobile, reduced motion).
- `prototype/src/app.js` — rewritten: copy fetch/merge/apply, menu, reveals, sun parallax, lazy dynamic lido import, pending views, loader, fallback, hint dismissal, deep links/popstate, debug API.
- `prototype/src/lido.js` — rewritten scene builder, merged static geometry, new materials/works/lighting, five-view camera rig, collision/zoom, loader progress, API.
- `prototype/src/textures.js` — rewritten textures (paint, frieze, tidemark, plaster with streaks, deck, woven towel, sign, glass, puddle reflection, winter env).
- `prototype/assets/img/{hero-lido,work-shallow,work-length,work-heat,work-towels,basin-fallback}.webp` and `og-lido.jpg` — re-rendered from the new scene; `exhibition-band.webp` left in place but no longer referenced.
- `prototype/dist/app.js`, `prototype/dist/lido.js` — rebuilt ESM bundles.
- `tools/render-assets.mjs`, `tools/qa-run.mjs` — rewritten for Stage B; `tools/dev-scene.mjs` kept as historical helper.

**Added**
- `control/theme.css`, `control/copy.json`, `control/scene.json` — canonical Stage C controls.
- `prototype/control/{theme.css,copy.json,scene.json}` — runtime copies (synced by build script).
- `prototype/src/copy-defaults.js` — generated from `control/copy.json` at build (baked defaults).
- `tools/build.mjs` — npm-free build/sync/metrics script.
- `tools/dev-capture.mjs` — raw-scene iteration helper.
- `evidence/*` (final set listed below), `REPORT-stage-b.md`.

**Stage A** under `projects/website/stage-a/` was not modified; old Stage A evidence files still sit alongside the new evidence files (names differ: `proto-*`/`prototype-*` are Stage A; `desktop-*`, `basin-*`, `view-*`, `mobile-*`, `fallback.png`, `max-zoom-shallow-water.png` are Stage B).

---

## 3. Measured results (real Chrome headless, ANGLE Metal, M4 Pro; local server :8111)

Full structured output: `evidence/qa-metrics.json`, `evidence/build-metrics.json`.

| Metric | Stage A | Stage B | Budget / target |
|---|---|---|---|
| Initial JS (raw / gzip) | single bundle 633.5 KB / 164.2 KB gz | **13.7 KB raw / 5.8 KB gzip** (`app.js`) | ≤ 60 KB gzip ✅ |
| Lido chunk (raw / gzip) | (same bundle) | **626.9 KB raw / 164.3 KB gzip** (`lido.js`; build-metrics 168.2 KB gz at 18:40 run) | ≤ 190 KB gzip ✅ |
| Draw calls (whole basin) | 619 | **128** desktop / **126** mobile | ≤ 260 ✅ |
| Triangles (renderer info, incl. shadow/transmission passes) | 142,711 | **147,816** desktop / **147,808** mobile | ≤ 200,000 ✅ |
| Desktop fps (1440×824, 3s) | 60.2 | **60.3 fps** (181 frames, p50 16.7ms, p95 16.8ms) | ≥ 58 fps ✅ |
| Mobile fps (390×591, CDP 4× CPU throttle, 3s) | not measured | **60.2 fps** (p50 16.7ms, p95 16.8ms) | ≥ 40 fps ✅ |
| Hero image | 185,128 bytes | **56,768 bytes (56.8 KB webp)** | ≤ 140 KB ✅ |
| Fallback image | 231,910 bytes | **58,670 bytes** | – |
| Strip detail images | 34–106 KB | **19.2 / 24.6 / 28.6 / 16.9 KB** | – |
| Desktop page height | 6,621 px | **4,499 px** (40.3% shorter) | < 4,800 px ✅ |
| Text inventory (desktop, visible leaves) | uppercase ticker, 13.5–14px micro-labels | **62 leaf nodes, 409 words, 0 uppercase-styled, 0 under 14px, min 14px** | 0 / 0 / 0 ✅ |
| Cut words (`spring`, `August`, `prototype`, `marquee`) | present | **0 visible, 0 in HTML source** | 0 ✅ |
| Console/page/request errors+warnings — desktop, mobile, fallback, deep-link | 0 | **0 in all four contexts** | 0 ✅ |
| LCP (desktop, local unthrottled) | 172 ms | **124 ms** (element `EM.` — cream italic hero word); DOMContentLoaded 79ms | informational / target <1.2s under throttle not measured |

### Functional QA results
- **Hero (1440×900):** exactly 1 `.hero-sun`, 1 hero image (no rendered sun), no caption, no marquee, eyebrow “Dry Spell · 21 November 2026 – 28 February 2027”, H1 “The pool is empty.”, CTAs “Step into the basin” + “Plan a visit”, nav “Dry Spell / The Basin / Plan a visit”. `ticker=0, heroCaption=0, exBand=0, worksGrid=0, viewButtons=5, workCards=4`.
- **Intro:** 621px tall, no images, quote “A pool is a machine for holding a single afternoon.”, attribution “Ines Hartley, curator”.
- **Views (button click):** Whole basin → Shallow Water → The Last Length → Heat Index → Towel Song; after each, `lido.view`, `aria-pressed` arrays (one true), live region (“Viewing …”) and `#basin/<view>` hash all match. Viewer is aligned under the sticky header after click (`basinTop = headerH`).
- **Works strip buttons:** the four cards are the work buttons; clicking any drives the camera and active card style; verified desktop and mobile (`tapCard`: view `shallow-water`, pressed array correct, live region “Viewing Shallow Water by Odile Marchetti.”, hash `#basin/shallow-water`, viewer top 64 = header).
- **Keyboard:** scene focused, `ArrowLeft` from Towel Song moved to `heat-index` (wraps), `Home` resets orbit, `2` jumps to `shallow-water`; `ArrowLeft/Right`, `1–5`, `+`/`-`/arrows, `Home`/`0` implemented and hint dismissed. Wheel zoom only when stage focused; double-click resets.
- **Pointer drag:** hint class `basin-hint` → `basin-hint is-dismissed`; drag of 160px changed orbit yaw `0 → 0.495`.
- **Zoom clamp + collision:** each of five views set to max zoom (`zoom = 1`) and sampled after 1.1s. All `safe: true` — distances 14.05 / 3.77 / 10.84 / 9.28 / 6.70m, none below `minDistance 3.2`; floor/coping/solid checks pass. Max-zoom still `max-zoom-shallow-water.png` shows no near-plane or geometry slicing; the other four views were verified numerically, not each photographed.
- **Mobile 390×844:** `scrollWidth=390`, `innerWidth=390`; hero title 67.86px, hero height 1011px, first viewport includes headline, lede and CTAs; arch aspect 0.8; menu opens with `aria-expanded=true` and 3 links (no Works/Exhibition); strip computed `scrollSnapType: x mandatory`, card `flex-basis: 82%` (287px, strip scrollWidth 1230 vs client 390); canvas 390×591 fully visible from 64 to 654px inside 844; no horizontal overflow.
- **Fallback `?fallback=1`:** band class `basin-band is-fallback`; fallback block display block, stage display none, image loaded 1600px wide; fallback viewer 504px; heading, image and strip all visible in the 1440×900 frame (`stripTop=738`).
- **JS disabled:** fallback display block, stage display none, heading “Four works for an empty pool.”, 4 work cards, fallback image visible (via CSS/noscript rules).
- **Deep link:** loading `?capture=1#basin/towel-song` lands with hash `#basin/towel-song`, view `towel-song`, only that button pressed. `popstate` listener handles back/forward; verified on load, not through a full multi-step browser back test.
- **Performance notes:** desktop `60.3 fps`; mobile emulation used `Emulation.setCPUThrottlingRate(4)` with DPR 1 / 390×591 canvas and still measured 60.2 fps — in headless Chrome the rAF loop is GPU-bound so CPU throttling did not lower the frame rate; this is not a real-phone thermal test. LCP 124ms is unthrottled local only; no throttled-network LCP measurement was made.

---

## 4. Stage C controls — exact paths and runtime behaviour

Canonical files (what Opus edits in `stage-c`):

| Control | Canonical path | Served/runtime copy |
|---|---|---|
| Theme | `projects/website/stage-b/control/theme.css` | `projects/website/stage-b/prototype/control/theme.css` |
| Copy | `projects/website/stage-b/control/copy.json` | `projects/website/stage-b/prototype/control/copy.json` |
| Scene | `projects/website/stage-b/control/scene.json` | `projects/website/stage-b/prototype/control/scene.json` |

How they are read:
- **theme.css** is linked from `prototype/index.html` **after** `assets/styles.css` (`<link rel="stylesheet" href="control/theme.css" />`); it defines every colour token, the type scale, spacing/header heights and hero sun disc tokens (`--hero-sun-size/top/right` desktop, `--hero-sun-mobile-size/top/right`). `styles.css` keeps matching fallback tokens, so the page still works if the file is absent. Runtime reload picks up edits immediately.
- **copy.json** is fetched at startup by `app.js` (`fetch('control/copy.json', {cache:'no-store'})`), deep-merged over the baked `DEFAULT_COPY` in `src/copy-defaults.js` (generated from canonical copy.json by `tools/build.mjs`), then every `[data-copy]`, `[data-copy-html]`, `[data-copy-attr]` element and the meta/title are updated. If the fetch fails (static/offline), baked defaults render exactly the same strings. No code changes are needed to rewrite any visible text, alt, aria-label, hint or live-region copy.
- **scene.json** is fetched by `app.js` (`fetch('control/scene.json', {cache:'no-store'})`) before the dynamic lido import and passed as `sceneConfig` to `createLido`, deep-merged over `DEFAULT_SCENE` in `lido.js`. It drives: sun azimuth/altitude/colour/intensity/target/distance, exposure, sky zenith/mid/horizon/glow, fog colour/near/far, sea near/far/glint, environment/hemisphere/fill intensities, basin/lane/plaster/trim/coral/frieze/grout/deck colours, all five views' desktop+mobile `pos`/`target`/`fov`, orbit yaw/pitch limits, minDistance, maxZoomIn, maxDollyOut, collisionRadius, transitionMs, driftDelayMs, and shadow/DPR quality caps.
- Sun convention in `scene.json`: `azimuthDeg` measured clockwise from the +Z (deep-end) axis toward +X (tower side); `altitudeDeg` above horizon; world light position = target + direction × distance.
- **Build/sync:** `node projects/website/stage-b/tools/build.mjs` (from workspace root) copies `control/*` → `prototype/control/*`, regenerates `copy-defaults.js`, rebuilds split `dist/app.js` + `dist/lido.js`, and rewrites `evidence/build-metrics.json`. If Stage C copies `stage-b` → `stage-c` and edits only `prototype/control/*`, the runtime still serves those edits without rebuilding; if editing canonical `control/*`, run the build script (or copy files into `prototype/control/`) before capture. `theme.css` edits need no rebuild at all.

---

## 5. Evidence index (`projects/website/stage-b/evidence/`)

Stage B final captures (1440×900 unless noted; real Chrome, ANGLE Metal):
- `desktop-hero.png` — hero, new winter still, single butter sun, no caption.
- `desktop-intro.png` — ink intro band.
- `basin-section.png` — full basin band: heading + “Whole basin” + canvas with overlay + four-column works strip.
- `basin-heading.png` — basin section framed at top under the header.
- `view-whole-basin.png`, `view-shallow-water.png`, `view-last-length.png`, `view-heat-index.png`, `view-towel-song.png` — each of five views via strip/whole button (with UI and hint).
- `desktop-full-page.png` — full 1440×4499 page after reveals + 3D ready.
- `max-zoom-shallow-water.png` — max zoom/collision visual.
- `fallback.png` — `?fallback=1` at basin band: heading + still + fallback copy + strip.
- `mobile-hero.png` — 390×844 hero (stacked copy, CTAs, 4:5 arch, whole butter sun).
- `mobile-menu.png` — mobile sheet open.
- `mobile-basin-section.png` — basin band framed at section top on mobile.
- `mobile-works-strip.png` — horizontal 82% cards with snap.
- `mobile-basin-shallow-water.png` — canvas + tools + hint after tapping the Shallow Water card (view driven, card state visible below).
- `mobile-view-last-length.png`, `mobile-view-heat-index.png`, `mobile-view-towel-song.png` — additional mobile views via card taps.
- `mobile-full.png` — full mobile page.
- `raw-assets/*.png` — lossless raw captures before WebP encoding (hero, fallback, four detail crops, og crop).
- `qa-metrics.json` — full structured QA metrics and logs.
- `build-metrics.json` — bundle raw/gzip breakdown.
- Older Stage A iterations remain in `evidence/dev/` and the `proto-*` / `prototype-*` files; Stage B working iterations are in `evidence/dev2/`.

---

## 6. Honest gaps and limitations

1. **Sun altitude is 16.5°, not “about 9°”.** A true 9° sun put the garland’s shadow well outside the 30m basin. The scene uses an art-directed 16.5° low sun from the tower/deep-end side to get raking tower/pavilion/board/garland shadows across the basin; `sun.altitudeDeg`/`azimuthDeg` are Stage C editable. To keep the garland’s own chain of shadows over the lanes while the visible garland stays above the sign, a colour-less proxy caster sits in the light path (`colorWrite:false`, cast-shadow only). In the final stills the combined raking shadows read clearly across the lanes, but the individual garland-float shadow chain is subtle rather than a crisp unmistakable chain; this is the weakest acceptance point (§7.6).
2. **Shallow Water reading.** With 160 instanced, clearcoat-glazed irregular shards the spill now clearly reads as ceramic pieces descending the steps (not pool noodles), and stops one 30cm tile short of the deep-end line. At macro scale the shard tops are fairly flat polygons; glaze variation is achieved by three roughness families + env reflections rather than normal maps. It is stylised rather than photoreal. The model has three shard silhouettes (one per family), not 160 unique meshes.
3. **Transmission cost vs look.** Heat Index uses six transmissive cylinders + textures; they read as thick tinted glass with brass rims, but transmission does not refract the environment strongly, and the big lens highlight is soft. Draw calls stay 128 including transmission/shadow passes.
4. **Puddle reflection is painted, not planar.** Low-roughness physical material + a pavilion-reflection canvas texture + env map; it reads as a reflective puddle with reflected arches/sign but is not a real screen-space/planar reflection.
5. **Triangle budget was met by reducing rounded-box segments to 1** and lowering float/proxy sphere tessellation. Corners on coping/cushions are slightly simpler than the first pass; visually negligible at site scale. The reported triangle count is `renderer.info.render.triangles` after shadow and transmission passes (worst-case frame), not unique mesh triangles.
6. **Performance measurement limits.** Mobile “4× CPU throttle” fps remained 60.2 (headless GPU-bound); no real iOS/Android device, thermal, Safari or Firefox test. LCP was only measured locally unthrottled (124ms); no Fast-4G + 4× CPU LCP figure, no Lighthouse/axe score, no real VoiceOver/NVDA pass. Touch pinch-zoom and wheel-zoom were not automated; drag orbit, taps, keys and button zoom were.
7. **Loader not captured as a standalone frame.** Loader markup/behaviour exists (hero still full-bleed + 2px butter line + real progress; `.is-ready` fades it and removes the element from hit-testing), and no leaked overlay was observed, but a dedicated mid-load screenshot was skipped under the time-box. Hint fade after drag is verified.
8. **Deep-link back/forward** was verified for initial load and the popstate handler exists and replaces hashes on view changes; a full multi-entry browser Back/Forward automation was not run.
9. **Max-zoom still exists only for Shallow Water**; all five views pass numeric distance/floor/coping/solid collision checks at zoom=1. Every-view 1440×900 stills exist (and mobile for four work views; Whole basin mobile is in `mobile-basin-section.png`), but not every mobile max-zoom frame was photographed.
10. **Editorial review of imagery.** The hero still (raw-assets/hero-lido.png) cropped the left edge of the DEEP END sign slightly behind the garland from the chosen portrait pose; the site stills are pastel/high-key winter light rather than deep contrast. With more time, a slightly wider hero pose, stronger sky/sun glow, and more macro glaze detail would be the first refinements. No copy besides the directed edits was changed after capture.
11. **Unused asset.** `assets/img/exhibition-band.webp` (Stage A band image) remains on disk but is not referenced by HTML/CSS/JS; it is not counted in the hero/budget numbers.
12. **Server state.** The QA server PID 54001 may still be running on :8111; it was not stopped before the forced handoff.

**Bottom line:** the five-band site, winter scene rebuild, five-view camera/strip tour, dynamic split, Stage C controls and real-Chrome evidence are on disk and working; the JS, draw-call, triangle, hero-image, page-height, text-audit and error budgets are met. The main craft caveats are the art-directed sun altitude/proxy shadow, stylised shard macro detail, and the unmeasured real-device/throttled-network performance.
