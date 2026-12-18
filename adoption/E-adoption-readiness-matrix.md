# E · Adoption readiness matrix

**Scale:** Production-ready · Ready with constraints · Experimental · Rejected · Awaiting owner acceptance.
**Rule:** a technique enters "production-ready" only when reproduced in a real project with evidence and no unresolved blocking limitation. Visual/creative acceptance always remains with the owner; scores and technical passes are not acceptance. `B06` = this benchmark; prior evidence references `ai-development-playbook`, `game-development-framework`, `3d-asset-production`, `video-motion-production`, `design-system-library`.

> **Dated model-allocation update — 18 December 2026 (supersedes the model routing written on 17 December 2026).** This workflow was piloted in Benchmark 06 under the former experimental split (DeepSeek V4.1 Flash 1214 production; verified Claude Opus 5.5 direction). The owner's **permanent model allocation policy** now governs every project: the strongest suitable available **Claude or Gemini** primary agent leads important, urgent, flagship, commercial and customer-facing work, orchestration/architecture, creative direction, concept and visual design, complex implementation, critical decisions and final QA. **GPT/Astra** may be used selectively for independent review, critical assessment and specialist tasks when allowances permit. **DeepSeek V4.1 Flash is supplementary only** — low-priority/non-customer side projects, research and experimentation, bounded delegated work under established direction/architecture, additional 3D asset production/optimisation, testing/troubleshooting/regression, documentation/repetitive work, later-phase support under a stronger primary, and isolated low-priority experiments where its limits are acceptable. **No fixed percentage.** Never silently downgrade the primary model because of quota pressure: record the blocker, continue only safe supplementary work, and ask the owner if the quality-critical path stays blocked. Canonical policy: `ai-development-playbook/skills/model-allocation-policy/SKILL.md`; premium-directed workflow: `ai-development-playbook/skills/premium-directed-production/SKILL.md`. B06's Stage A/B/C mechanics, gates and measurements remain valid evidence; model names below are updated to the permanent policy.


## Shared creative production system

| Technique | Classification | Evidence | Known limitations / conditions |
|---|---|---|---|
| **Premium-directed Stage A/B/C protocol** (B06 pilot used verified Opus 5.5 direction; policy requires strongest Claude/Gemini primary lead) | **Production-ready** (workflow) / creative outcome awaiting owner | B06: 3 projects, frozen stages, verified `claude-opus-5-5` sessions, Stage C control edits, matched sheets, blind critics | Adds capture/freeze overhead; requires access to strongest primary; Claude cannot watch video natively — use frame sheets + motion notes; direction quality varies by brief |
| **Permanent model allocation: strongest Claude/Gemini primary + supplementary DeepSeek** | **Adopted owner policy (18 Dec 2026)** | Owner decision; B06 showed premium direction lifts blind means (+5.09 / +4.94 / +10.42) while DeepSeek-heavy production without direction filled space with microtext and weak realism; B02–B05 evidence | **No fixed percentage.** DeepSeek V4.1 Flash is supplementary only (low-priority side projects, research/experiments, bounded delegated work, additional 3D assets, tests/regression, docs, later-phase support). Never silently downgrade on quota; record blocker/ask owner. AI critic scores are not proof of exceptional quality |
| **Frozen stages + SHA-256 manifests (`freeze_stage.py`)** | **Production-ready** | B06 `FREEZE.json` for all stages; B05 preservation | Does not prevent edits by itself — enforce with prompt boundaries + review |
| **Session-ID resume + unique agent IDs + GPU FIFO queue** | **Production-ready** | B06 `run_agent.sh`, `gpu_queue.sh`; B05 resume of 3 builders | Manual port registry; no hard process-level filesystem sandbox; one heavy job at a time still needs discipline |
| **Counted text inventory gate** (`text_inventory.mjs`) | **Production-ready** | B05 MARGINE 128→38, HUD 63→11; B06 website/HUD/film gates | Automatic DOM count misses canvas/WebGL text and images; films need timeline text schedule + frame check |
| **Native-aspect matched comparison sheets** (`compare_sheet.py`) | **Production-ready** | B05 audit; B06 A/B/C, blind packs | Label placement must stay outside cells; different aspect ratios compare content, not sharpness |
| **Same-model fresh blind critics (2 per project, disclosed)** | **Ready with constraints** | B02–B05; B06 packs + spreads | Not independent human experts; stills cannot judge motion/audio/interaction; noisy on originality; never fish for scores |
| **Usage ledger separating subscription vs incremental spend** | **Production-ready** | B05, B06 `logs/usage/agent-usage.json` | Producer-session tokens excluded unless logged; Opus list cost ≠ cash spent; subscription fees not allocated per project |
| **Preservation baseline (remote heads + tree digests + HTTP checks)** | **Production-ready** | B05 12,822-file hashes; B06 head/tree/URL baselines | Proves git-tracked content unchanged, not local uncommitted workspace changes unless hashed separately |

## Website

| Technique | Classification | Evidence | Known limitations / conditions |
|---|---|---|---|
| **3-concept prototypes → select → premium art direction → production** | **Ready with constraints** (pilot on B06) | B06 Deep End 3 concepts, Opus direction, A/B/C matched evidence | Time cost of 3 concepts; concept quality still varies; needs decisive selection criteria |
| **Live Three.js architectural gallery with curated camera views + drag** | **Ready with constraints** | B06 Deep End; B05 CALA; desktop measured | Mobile physical-device testing pending; WebGL fallbacks required; scene build is project-specific |
| **Real scene captures as original site imagery** | **Production-ready** | B06 Deep End imagery from own Three.js scene; B03/B05 architectural renders | Need consistent camera/light manifest; still not photoreal unless Blender/Cycles-level work |
| **Stage C premium-director edits to designated CSS/copy controls** | **Experimental → Ready with constraints** | B06 website Stage C (verified Opus) | Depends on controls being clean; rebuild/capture + revert gate required; no routine coding by the director; under policy the strongest Claude/Gemini primary owns direction and QA |
| **Editorial-monograph default (beige paper + serif + small labels)** | **Rejected as default for new brands** | B05 MARGINE familiar-template critique | Can still be chosen deliberately if brand/brief demands it; do not let it be the unchallenged default |

## Games / 3D assets

| Technique | Classification | Evidence | Known limitations / conditions |
|---|---|---|---|
| **Forma 0.4.6 environment kit for stylised architecture/props** | **Production-ready** (in pipeline) | B06 12+ `.forma` assets with previews; B03 34 GLBs/8,409 parts; Lantern Lane 55 modules | Polyhedral look; needs lighting/materials/bevel discipline; not for organic characters; Salam City policy pin remains 0.4.2 unless owner approves |
| **Scripted Blender stylised character → rig → clips → GLB + round-trip** | **Ready with constraints** | B06 playable + supporting characters with Idle/Walk/talk clips; B02 Milo 24.3k tris/5 clips; 3d-asset-production M4–M6A | Procedural faces/hands still risk mannequin/clay look; foot slide/knee weighting needs QA; expressive acting limited vs hand animation |
| **Compact third-person loop with collectibles + central mechanism + supporting NPC** | **Ready with constraints** | B06 FENLIGHT Stage A/B/C; automated checks + recording | Must resist adding zones/features; collision analytic; physical phone performance untested |
| **Batched/merged static Forma geometry + limited lights + coarse-pointer lite profile** | **Production-ready** | B05 CALA 60.1 fps at 1.14M tris/359 calls vs V4 36.1; B06 perf evidence | Headless M4 Pro ≠ phone; measure each scene; heavy postprocessing off for coarse profile |
| **Procedural WebAudio non-musical ambience/foley** | **Ready with constraints** | B05/B06 AUBE sound; B06 FENLIGHT audio | No music policy; mix/loudness needs measurement; synthetic bells/creatures can read gamey |
| **Procedural terrain diorama + code-primitive props at distance** | **Rejected as substitute for authored ground/props** | B04 CALA regression (36 fps; flat paving, primitive props) | Use authored ground/path ribbons, textured materials, Forma props; keep hero close to camera |

## Motion / commercial

| Technique | Classification | Evidence | Known limitations / conditions |
|---|---|---|---|
| **Deterministic Three.js timeline + Playwright Metal frame capture + ffmpeg H.264/AAC** | **Production-ready** | B05 AUBE (4.7–18.7 s capture for 168–468 frames 1080p); B06 ORLA Aperitivo multiple cuts/prototypes | Needs warm-up, per-frame resume, art direction; no native motion blur unless post; 1080p masters can be large |
| **3 animated campaign prototypes before final direction** | **Ready with constraints** | B06 ORLA Aperitivo prototypes + motion critique | Adds render/time cost; still evaluation by frames/kinematics without a human viewer; keep prototypes short |
| **Canonical scripted product factory shared across cuts/key visuals** | **Production-ready** | B06 ORLA Aperitivo canonical bottle model; B04/V4–V5 AUBE `createMinuit()` | No true fluid simulation; complex organic packaging/label warping limited; GLB interop only if authored in Blender |
| **Typography-free master + ≤3 branded text moments** | **Production-ready** | B05 AUBE 0 vs 3; B06 ORLA Aperitivo | Text must still be checked per frame (canvas/HTML); low text cannot rescue weak material/story; brand readability at phone size needs check |
| **Local procedural non-musical sound design + EBU R128 probe** | **Ready with constraints** | B05 AUBE −16.6 LUFS; B06 ORLA Aperitivo cue-based sound | No human listener yet; synthetic foley quality depends on craft; no music policy |
| **Vertical 10–15 s + 6 s cutdowns from same canonical product/timeline** | **Ready with constraints** | B06 ORLA Aperitivo vertical + cutdown | Vertical must be recomposed (not cropped); cutdown is a separate edit; webpage wrapper still needed |
| **Blender EEVEE/Cycles for hero product stills/film** | **Experimental** (for our pipeline) | Prior Physika EEVEE pilot + B06 optional product GLB; not a B06 primary dependency unless evidenced | Renderer/material export caveats; Cycles Metal kernel warm-up; avoided for final B06 film if Three.js proves sufficient |
| **HyperFrames / Remotion for 3D product film with live WebGL product** | **Ready with constraints** — keep for 2D/UI/caption films; not forced into 3D product film | video-motion-production `code-based-motion`: HyperFrames default; B06 used single Three.js timeline because product lighting/camera needed direct control | Don't run two engines for one effect; use HyperFrames for app/UI promos/captions; integrate WebGL as captured layer if needed |
| **AI image/video generation for hero product/person footage** | **Awaiting paid/tool approval** | Existing video repo keeps paid generation approval-gated | No spend in B06; rights/provenance and product consistency risks |

## Rejected / not adopted in B06

| Item | Decision | Reason |
|---|---|---|
| More benchmark iterations of MARGINE / CALA LUME / AUBE | **Rejected** | Experimental phase closed; owner wants production adoption; previous works preserved untouched |
| Better Design Pro trial purchase | **Not adopted** | Quota exhausted; tool error offered a Pro trial link; no purchase/subscription made; used own real-browser captures + design rules |
| Large island/world expansion for game | **Rejected** | B04 regression showed scope reduces craft/fps; FENLIGHT kept compact |
| Decorative micro-labels, fake specs/coords, corner captions | **Rejected** | Owner feedback B02–B05; text counts enforce removal |
| Forcing every tool (Blender + Remotion + HyperFrames + GSAP + OpenMotion) into one project | **Rejected** | Use tools by strength; B06 used Three.js, Playwright, ffmpeg, Forma, Blender where justified |
| Paid stock/music/assets/cloud render/API | **Not used** | $0 incremental policy; subscriptions only |
| Modifying production apps, previous benchmarks, or `The First Time` | **Prohibited / untouched** | Owner rules and competition freeze |
