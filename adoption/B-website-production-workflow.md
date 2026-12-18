# B · Website production workflow (Deep End-tested)

**Use when:** an original brand website, gallery/cultural site, immersive 3D landing page or concept site must feel art-directed rather than templated.
**Canonical homes:** `design-system-library` (`web-art-direction`, `design-review`, `visual-identity`), `ai-development-playbook` (`creative-web-production`, `visual-quality-gate`), with premium-directed Stage A/B/C gates from this package.
**Evidence:** Project A (**Deep End**) Stage A/B/C, `evidence/website/`, `evidence/critics/`, `docs/reports/website.md`.

> **Dated model-allocation update — 18 December 2026 (supersedes the model routing written on 17 December 2026).** This workflow was piloted in Benchmark 06 under the former experimental split (DeepSeek V4.1 Flash 1214 production; verified Claude Opus 5.5 direction). The owner's **permanent model allocation policy** now governs every project: the strongest suitable available **Claude or Gemini** primary agent leads important, urgent, flagship, commercial and customer-facing work, orchestration/architecture, creative direction, concept and visual design, complex implementation, critical decisions and final QA. **GPT/Astra** may be used selectively for independent review, critical assessment and specialist tasks when allowances permit. **DeepSeek V4.1 Flash is supplementary only** — low-priority/non-customer side projects, research and experimentation, bounded delegated work under established direction/architecture, additional 3D asset production/optimisation, testing/troubleshooting/regression, documentation/repetitive work, later-phase support under a stronger primary, and isolated low-priority experiments where its limits are acceptable. **No fixed percentage.** Never silently downgrade the primary model because of quota pressure: record the blocker, continue only safe supplementary work, and ask the owner if the quality-critical path stays blocked. Canonical policy: `ai-development-playbook/skills/model-allocation-policy/SKILL.md`; premium-directed workflow: `ai-development-playbook/skills/premium-directed-production/SKILL.md`. B06's Stage A/B/C mechanics, gates and measurements remain valid evidence; model names below are updated to the permanent policy.


## B1. Reference-led design process

References are for **jobs and standards**, never for copied layouts, logos or copy.
1. **Name the job and the cliché to avoid.** E.g. “contemporary gallery site; avoid the beige-serif editorial-monograph template and the dark glassy SaaS landing page.”
2. **Collect a small reference board** (3–5 live sites/projects) and record for each: what job it does (composition, type behaviour, imagery treatment, 3D integration, motion pacing), what to take as a principle, what not to copy. Store links/notes in the report, not screenshots of proprietary pages.
3. **Fix constraints:** original fictional/real brand facts, exhibition/programme content, languages, accessibility level, hosting target, performance budget, no-music rule, asset provenance.
4. **Write the slot list before making images:** hero, story/exhibition section, 3D experience, selected works/programme, visit/contact — every image commissioned for one slot/aspect.

## B2. Three concepts → premium art-direction handoff (Stages A → B)

| Step | Owner | Output | Gate |
|---|---|---|---|
| **A — Concept prototypes** | Primary Claude/Gemini lead (DeepSeek may assist with bounded prototyping/QA under direction) | 3 genuinely different identities/directions as static clickable pages; each with name, idea, type/colour, layout, imagery logic, real copy; selected concept gets a representative working 3D prototype | Frozen `stage-a/` + report + real captures at 1440×900 and 390×844; no premium Stage B direction input |
| **B — Premium creative direction** | Strongest Claude/Gemini primary (B06 used verified Claude Opus 5.5; GPT/Astra optional independent review) + producer packet | Direction doc: keep/cut/add; one-sentence concept + signature moment; palette hex roles; type roles; composition rules; copy (hero/CTA); imagery/light direction; 3D choreography; 8–12 prioritized testable instructions; Stage C focus | Director inspected actual Stage A images + report; directions reference concrete files/strings; no code written in the direction pass |
| **B — Production build** | Primary-led website/implementation specialists (Claude/Gemini lead; DeepSeek bounded delegated implementation, imagery or QA under established direction) | Complete responsive site, original imagery, live 3D gallery, fallback, loading/perf, QA | Frozen `stage-b/` + matched A/B captures + text inventory + QA/perf + honest gaps |
| **C — Limited refinement** | Premium director (Claude/Gemini lead) edits designated controls (`theme.css`, copy/controls) + builders rebuild/capture (DeepSeek may handle delegated re-render/QA) | ≤6 surgical edits; no scope expansion; `REFINEMENT.md` | Frozen `stage-c/` + matched B/C captures + regression QA; revert any failing edit with note |

**Direction packet contents:** project brief, Stage A report, 3-image labelled contact sheet (hero/full-page/mobile per concept), selected prototype key frames, constraints. Always tell the premium director to open the images with Read; ask for specific visual decisions and exact copy, not adjectives.

## B3. Implementation workflow (primary-led; DeepSeek bounded delegated support optional)

1. **Keep the product's own design** if one exists; for a new brand, create the identity from the direction (wordmark, type pair, palette roles, grid, imagery rules).
2. **Typography restraint (hard rules):**
   - Display face + text face (one or two families), self-hosted WOFF2 (OFL or licensed), local `@font-face`.
   - Clear scale (e.g. mobile body ≥ 16 px, no text under 12.5 px in UI; labels sentence case).
   - Zero decorative microtext: no eyebrow slogans, coordinates, fake specs, plate/figure numbers, chips, running labels, “scroll to explore” hints except genuinely needed functional hints.
   - Uppercase only when a real wordmark/functional nav requires it; prefer sentence case.
   - Every visible string is assigned a job in the copy deck (navigation, exhibition fact, body, CTA, visit info, legal).
3. **Composition:** one signature composition idea carried through hero, sections and 3D; generous negative space; strong crops; intentionally composed mobile layouts (not merely stacked desktop); no card grid reflex; avoid pure decorative gradients/shadows.
4. **Original imagery:** generate from your own scene/Blender/code for named slots at 1600–2400 px wide; export AVIF/WebP/JPEG at sensible quality; set width/height + `loading="lazy"` below fold; keep a manifest of source scene/camera/light and output file.
5. **3D integration:** the 3D experience must serve the story (building, exhibition, artwork, place). Build the space with authored architecture/exhibits, motivated light, materials and camera; define interaction verbs (drag/look, view switch, scroll progress, hotspot); ensure one clear default composition and 2–3 curated views; no free-roam bloat unless gameplay is the point.
6. **Performance:** bundle with esbuild/Vite; lazy-load the 3D scene only when its section is near/in view or on “Enter” click; render only while visible (IntersectionObserver pause); cap DPR (e.g. `Math.min(devicePixelRatio, 1.5–2)`); reuse geometries/materials, merge static meshes, limit lights/shadow casters; compile shaders before reveal; preload poster image.
7. **Accessibility & input:** semantic landmarks, one `h1`, skip link, visible `:focus-visible`, alt text on imagery, 44 px minimum tap targets, keyboard-operable view/state controls (`button` + `aria-pressed`/labels), drag interaction has button alternatives, `prefers-reduced-motion` disables parallax/auto-camera and calms transitions, contrast AA, `lang`, page title/meta description.
8. **Fallback & loading:** static poster/designed fallback is present in DOM and activated on WebGL failure (`window.WebGLRenderingContext` probe, `webglcontextlost`, forced `?fallback=1` test mode); clear loading state; retry button; content readable with scripts off where practical. Respect `?qa=1` or similar hook to skip loader/capture state.

## B4. 3D gallery/architectural scene production notes (transferable)

- **Space first:** one memorable architectural move (oculus light, reflecting pool, rotunda, doorway threshold) and one artwork/object with a silhouette readable from the default camera.
- **Light is the subject:** one motivated key source (oculus/sun), visible light cone/dust, wall shadow, reflective floor/pool, warm/cool contrast; avoid flat ambient light. Build a custom environment/PMREM map or `RoomEnvironment` + authored key lights.
- **Materials need variation:** procedural CanvasTextures (concrete/plaster speckle/board-formed joints, stone grid, floor flecks), roughness variation, subtle normal/bump, metallic strips/torus trims. Do not leave large surfaces as flat constant colour.
- **Camera choreography:** default hero view → curated views on click; smooth critically damped/eased transitions (not linear); clamp orbit so the scene cannot be lost; subtle idle motion; pause when off-screen/reduced-motion; no scroll-jacking beyond the viewer.
- **Real captures:** render screenshots from the live scene at larger scale (`deviceScaleFactor`/bigger viewport) for site imagery, and keep the camera parameters in a manifest so later fixes can be matched.
- **Image honesty:** these are digital architectural visualisations for a fictional project; label the gallery/brand as fictional in the footer/showcase.

## B5. QA & acceptance checklist

Run before freezing Stage B and again after Stage C (everything scripted into `evidence/website/`):

- [ ] **Real Chrome** 1440×900 + 390×844 (coarse pointer) + optional 1920×1080: 0 console errors, 0 page errors, 0 failed local requests.
- [ ] **No horizontal overflow** at all tested widths; full-page screenshots taken; all images loaded; 1 `h1`; `lang`/title/meta; alt text present.
- [ ] **Text inventory:** leaf text count/words, uppercase-styled = 0 (or justified list), sub-12.5 px = 0, no monospace default; manual removal list recorded; copy real.
- [ ] **Navigation:** all menu/anchor links resolve; mobile menu opens/closes via button + Esc, focus moves sensibly; skip link works.
- [ ] **3D interaction:** canvas mounts, default view rendered; drag/orbit changes view; view-switch buttons update `aria-pressed` and camera; keyboard activation works; scene pauses off-screen; resizing desktop → mobile keeps framing.
- [ ] **Fallback:** `?fallback=1` shows designed static fallback at desktop + mobile, retry present, no overflow; context-loss path wired; test mode documented as test hook, not fake.
- [ ] **Reduced motion:** emulation shows animations/auto camera disabled, content/state intact.
- [ ] **Performance:** 6 s rAF sample after warm-up on M4 Pro (`perf_generic.mjs`): fps, p95 frame, renderer tris/calls, initial transfer/image/video bytes; WebGL scene lazy-loads. No physical-phone claim from emulation.
- [ ] **Matched comparisons:** native-aspect sheets for concept explorations, Stage A vs B, B vs C, desktop + mobile.
- [ ] **Independent critic + owner gate:** fresh read-only blind critics on neutral labels (strongest suitable independent model/session where allowances permit; same-model disclosed if not); spread reported; AI scores are evidence only; owner acceptance recorded separately.

## B6. Common failure modes and fixes

| Failure | Fix |
|---|---|
| Looks like a generic editorial template | Force three different concept prototypes; pick a signature architectural/typographic idea; let the premium director make concrete composition/type calls; build the 3D scene around one owning image |
| Micro-label creep | Keep a copy deck with a job per string; run text inventory; delete anything that only “looks designed” |
| 3D bolted on | Make the 3D section the place/story the copy talks about; one default camera, 2–3 views, loading/fallback integrated with art direction |
| 3D hurts LCP/perf | Poster/click-to-load or lazy section, pause off-screen, DPR cap, merged geometry, limited lights/shadows, measure |
| Weak mobile | Recompose: separate type sizes/order/crops, tap targets 44 px, no tiny 3D controls, test 390×844 with coarse pointer |
| Scope reduces finish | Cut sections before lowering craft; keep hero, exhibition, 3D and visit information first; no extra micro-interactions without evidence |
