# F · Project-specific adoption plans

**Rule for every plan:** no production branch, database, deployment or active app is changed by this benchmark. Each plan enters through an isolated branch/PR in the owning repository or project, keeps existing requirements, and stops at the owner approval gate. `The First Time` competition submission remains untouched and restricted development does not resume before the competition permits it.

> **Dated model-allocation update — 18 December 2026 (supersedes the model routing written on 17 December 2026).** This workflow was piloted in Benchmark 06 under the former experimental split (DeepSeek V4.1 Flash 1214 production; verified Claude Opus 5.5 direction). The owner's **permanent model allocation policy** now governs every project: the strongest suitable available **Claude or Gemini** primary agent leads important, urgent, flagship, commercial and customer-facing work, orchestration/architecture, creative direction, concept and visual design, complex implementation, critical decisions and final QA. **GPT/Astra** may be used selectively for independent review, critical assessment and specialist tasks when allowances permit. **DeepSeek V4.1 Flash is supplementary only** — low-priority/non-customer side projects, research and experimentation, bounded delegated work under established direction/architecture, additional 3D asset production/optimisation, testing/troubleshooting/regression, documentation/repetitive work, later-phase support under a stronger primary, and isolated low-priority experiments where its limits are acceptable. **No fixed percentage.** Never silently downgrade the primary model because of quota pressure: record the blocker, continue only safe supplementary work, and ask the owner if the quality-critical path stays blocked. Canonical policy: `ai-development-playbook/skills/model-allocation-policy/SKILL.md`; premium-directed workflow: `ai-development-playbook/skills/premium-directed-production/SKILL.md`. B06's Stage A/B/C mechanics, gates and measurements remain valid evidence; model names below are updated to the permanent policy.


Existing infrastructure reviewed (shallow clones, 17 Dec 2026): `ai-development-playbook`, `design-system-library`, `game-development-framework`, `3d-asset-production`, `video-motion-production`; plus repository trees/READMEs for `salam-city-game`, `padel-coach-ai`, `my-portfolio`, `the-first-time`. Findings: those repositories are **knowledge/skill libraries**, not runtime engines — so B06 integrates as research records, skill updates and small generic scripts, not as a parallel framework.

## F1. I am Muslim — Salam City

**Existing state to respect**
- `game-development-framework/WORKFLOW.md` (10 stages), `skills/game-dev-orchestration`, `graphics-rendering`, `locomotion-quality`, `modular-environment-kit`, `game-ui-ux`, `game-testing`, `mobile-performance`.
- `3d-asset-production/skills/forma`: Forma pinned for Salam City new/redesigned assets (skill text names 0.4.2; do not silently upgrade the pin — B06 used 0.4.6 only in its isolated lab). Blender only for inspection/conversion unless owner-approved; organic character pipeline experiments tracked separately.
- `game-development-framework/briefs/salam-city.md` already queues low-risk work packages (asset optimisation, postprocessing presets, lighting, conditional BVH, QA) with Forma-first, no-music, no production edits.
- Active game: `salam-city-game` (Phaser/Three? source under `src/`, tests + `scripts/report-shots.mjs`, `tests/perf.test.mjs`, Astrocade packaging). Preserve approved art direction, gameplay, saves, Arabic/English legibility and `The First Time` freeze.

**What transfers from B06 (Fenlight)**
1. **Dual character pipeline:** scripted Blender sculpt → armature → Idle/Walk/Interact clips → GLB export + round-trip + rig/clip evidence. Pilot on one existing/new NPC or player skin in a lab branch before touching shipped characters; if the project's character rules require Forma, keep Forma geometry and use Blender only for rig/animation as permitted.
2. **Forma kit with close-range hero asset + authored ground:** one authored landmark/prop upgrade at a time, 4-view previews, in-game play-distance check; no scope expansion that lowers fps.
3. **Lighting/time-of-day + environment movement budget:** measured baseline captures at fixed cameras, uncapped frame time, draw calls/triangles before/after; adopt only if Enhanced ≤ baseline +10% and Mobile draws/frame time improve or stay flat.
4. **HUD subtraction & text inventory:** run the leaf-text inventory on the real HUD; remove decorative/duplicated labels; keep only functional controls, objective and diegetic text. This is a low-risk, high-clarity pilot.
5. **Recording + stage gates:** scripted gameplay recording, baseline/after contact sheets, blind fresh critic on neutral labels (same-model disclosed), owner acceptance.

**Proposed isolated work (after owner approval):** branch `studio/b06-salam-pipeline-pilot` in `salam-city-game`; 3 bounded PRs: (a) HUD text inventory + subtraction report/captures, (b) one Forma landmark/prop upgrade with perf evidence, (c) character pilot in lab only. No engine fork; add findings as a research note + skill links in `game-development-framework` and `3d-asset-production`. **Status:** ready with constraints; awaiting owner approval.

## F2. Future immersive websites

**Existing state:** `design-system-library/skills/web-art-direction` + `design-review`; `ai-development-playbook/skills/creative-web-production` + `motionsites-first-concept-site` + `visual-quality-gate`; `design-system-library/research/website-concept-library-*` (TERCET, CLATTER approved for creative quality; device/performance tests outstanding). These cover 2D/motion concept sites; they lack a documented Stage A/B/C art-direction handoff for real-time 3D gallery experiences and a counted text gate.

**Adoption plan**
- Adopted integration (18 Dec 2026 branches/PRs, not merged): `design-system-library/skills/web-art-direction` links the [premium-directed production workflow](https://github.com/yasarshehzad/ai-development-playbook/blob/main/skills/premium-directed-production/SKILL.md) and the Deep End pilot record; `ai-development-playbook` holds the canonical premium-directed workflow and permanent model policy; `design-system-library/skills/design-review` adds the counted text/subtraction gate.
- Default route for an immersive 3D website: 3 distinct concepts as static prototypes first → select one → premium art-direction packet from the strongest Claude/Gemini primary (keep/cut/add, palette/type/copy, 3D choreography) → primary-led implementation (DeepSeek only for bounded delegated work under direction) → counted subtraction + real-browser QA + fallback + perf → premium-director limited final edits → blind fresh critic + owner gate.
- Reuse `adoption/shared-kit/` scripts (`text_inventory.mjs`, `shot.mjs`, `compare_sheet.py`, `freeze_stage.py`, `perf_generic.mjs`). Do not create a new design-system repo.

**Pilot:** next genuinely new immersive site brief (not a prior benchmark iteration); preserve existing project rules and no-music policy. **Status:** production-ready for workflow; 3D scene code is project-specific, not a reusable template.

## F3. Saffron Gallery exploratory project

**Relationship to Deep End:** Deep End (Project A) is a fictional contemporary gallery created only for Benchmark 06. It is **not** Saffron Gallery, is not presented as Saffron's official site, and its brand assets/copy/imagery must not be reused for Saffron. What transfers is the process: brand/art-direction exploration (3 concepts), original architectural/exhibition imagery, a purposeful real-time 3D experience, responsive/accessible build, fallback, subtraction gate and measured QA.

**Exploratory plan (owner approval first):**
1. **Brief & constraints:** confirm Saffron's real identity, audience, location/exhibition content, any existing brand guidelines, accessibility and hosting constraints. Do not invent claims about Saffron; use clearly labelled concept copy until approved.
2. **Three concepts (Stage A):** original directions rooted in Saffron's actual programme/space; for each, a one-sentence idea, signature moment, type/colour, original 3D-room or exhibition-visualisation test, and static prototype; no generic editorial template.
3. **Premium art direction:** the strongest Claude/Gemini primary reviews the three concepts and writes keep/cut/add direction focused on composition, type, copy, 3D integration and restraint (this is where B06 website art direction improved most); GPT/Astra may add selective independent review.
4. **Production:** the Claude/Gemini primary leads the build of the selected direction in an isolated branch of the gallery project, with original Three.js/Blender imagery, mobile recomposition, keyboard/touch, reduced motion, loading/fallback, self-hosted fonts, no external trackers unless approved. DeepSeek may execute bounded delegated asset/QA tasks under that direction; never hand flagship creative core to it by default.
5. **QA gate:** text inventory (zero decorative microtext), real-browser desktop/mobile QA, 3D fallback test, performance sample, matched before/after sheets, fresh critic + owner acceptance. Release only after owner sign-off and content verification.
**Status:** exploratory; awaiting owner brief. Do not touch until Saffron requirements are supplied.

## F4. Website Concept Library

**Existing state:** concept experiments live as research records in `design-system-library/research/` (`website-concept-library-pilot-01`, `…-motionsites-exp-01/02`) with owner approval status tracked separately from device/performance gaps; `ai-development-playbook/skills/creative-web-production` is the umbrella. B06's Deep End is a new concept family: **art-directed 3D gallery/cultural site**.

**Adoption plan:** `design-system-library` research record added on isolated branch `studio/b06-production-adoption` (PR #5 open, not merged): one entry summarising Deep End (fictional gallery; three concepts; Stage A/B/C evidence; counts, perf, limits), plus links to the premium-directed workflow skill, model-allocation policy and shared-kit scripts. Add a “3D gallery / cultural institution” row to the design-references skill if owner agrees. The published Deep End build can be linked as a case study, but no Deep End brand/imagery copied into other concept sites. Apply the same owner-approval and pending-device-test labels used for TERCET/CLATTER. **Status:** ready with constraints; patch prepared.

## F5. Personal portfolio (`my-portfolio`)

**Existing state:** static portfolio under `dev portfolio site/` (deployed via `.github/workflows/deploy.yml`; project case studies with images/videos; README absent from API). It is a working production site — no benchmark edits.

**Adoption plan:** isolated branch `studio/b06-case-study`:
- Add a concise case study for Benchmark 06 (or individual Deep End/Fenlight/ORLA Aperitivo pages) using **compressed, web-optimised** images and embedded films/recording (poster images, `preload="metadata"`), linking to the public showcase rather than duplicating heavy 3D.
- Apply B06 subtraction and typography discipline to new sections only: no chips, no fake specs, sentence-case labels, real outcomes/limits, 15–30 s reel or embedded film. Keep the existing site's design system and navigation; do not redesign the whole portfolio in this pass.
- If a live 3D embed is wanted, use a lightweight labelled poster + click-to-load iframe of Deep End (user-initiated WebGL) to protect LCP; measure load/perf before/after with the existing deploy workflow.
**Status:** ready with constraints; owner decides whether to add case study.

## F6. PADEL Coach and other app marketing

**Existing state:** PADEL Coach is an Expo/React Native app (`padel-coach-ai`; web via Expo; Firebase AI Logic video analysis; paywall, coaching, routines, learn). `video-motion-production/skills/product-explainers` + `code-based-motion` + `video-quality` govern app promos; existing tools `motion-director` (raw clip → 9:16 with captions) and `product-launch-video`/HyperFrames. No production app changes.

**What transfers from B06 (ORLA Aperitivo motion pipeline)**
1. **Canonical app + real UI proof:** capture actual app screens/flow (onboarding, analysis result, drill/routine) from a real build; never fabricate features or fake numbers. B06's product factory becomes an app-screen motion kit (crisp 2D/2.5D recreations only where pixel-faithful to the real UI).
2. **Three prototypes before committing:** (A) “See the shot” — pause/zoom/trace on a real analysis frame; (B) “From clip to plan” — disciplined UI choreography through result → drill; (C) “Six weeks” — progress/routine motion using real product states. Prototype 4–6 s each, evaluate motion not stills.
3. **Deliverable system:** 12–15 s vertical 1080×1920 (social), 6 s cutdown, 3 key visuals, typography-free picture master + captioned/branded cut; minimal purposeful text, captions only where muted viewers need them; safes zones; no decorative labels/charts. Non-musical foley/SFX; no music. Use truthful copy; privacy: no identifiable user footage without consent.
4. **Tooling:** keep HyperFrames/product-launch-video default for code/UI motion; reuse B06's deterministic frame capture + ffprobe/loudness/contact-sheet gates and templates only for 3D/product-style scenes (e.g. padel racket/ball materials if a brand film needs them).
**Other own-app marketing:** same kit (real proof → one outcome → brand end-card; ≤3 text moments beyond required captions). **Status:** production-ready workflow with product-specific constraints; app changes not required.

## F7. Freelance commercial production

**Offer:** fixed-scope “premium-directed creative sprint” — the strongest suitable Claude/Gemini primary leads concepts, art direction, architecture, complex implementation, critical decisions and final QA; GPT/Astra may give selective independent review; **DeepSeek V4.1 Flash is supplementary** (additional Forma/Blender asset production and optimisation, bounded delegated implementation under established direction, tests/regression, docs, later-phase support). No fixed percentage; never silently downgrade the primary model. Client/owner remains final approver and human reviewer. Measured B06 time/cost data goes into the proposal only as evidence of the former experiment, not a guarantee or current allocation.

**Standard scope (adapt per client):**
- Website: 3 concept prototypes → art direction → production build (hero/sections/3D if it earns its place) → responsive/accessibility QA, fallback, text inventory, perf, matched captures, source handover.
- Game/interactive: design brief → Forma environment kit + Blender characters (if needed) → playable vertical slice → touch/keyboard → audio → automated checks → recording → source and asset masters.
- Product film: 3 animated prototypes → canonical product model/shots → hero 20–30 s + vertical 10–15 s + 6 s cutdown, typography-free + branded masters, 3 key visuals, non-musical sound, frame sheets and probes.

**Commercial rules learned:** never grant exclusivity on unverified third-party assets; all fonts/tools must be OFL/licensed for client use; keep source files and canonical assets in the client handover; disclose AI model/human approval process honestly; budget owner review cycles and a physical-device test; no new paid API/asset spend without written approval; fixed client deliverables are frozen with manifests. **Status:** ready for pilot clients; pricing/turnaround to be set by owner from B06 measured time.

## F8. Explicit exclusions

- `The First Time` (submitted competition entry): untouched; no development, no reuse, no merge until competition rules permit.
- MARGINE, CALA LUME, AUBE and all previous benchmark repos/workspaces: unchanged (verified after publication).
- No automated merges, no production deploys, no paid services or subscriptions from benchmark work.
