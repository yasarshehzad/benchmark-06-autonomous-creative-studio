# A · Shared creative production system (v1.1 — policy updated 18 Dec 2026)

**Status:** adopted for pilot use after Benchmark 06; owner acceptance pending. This is a workflow package, not a new platform. It wires into the existing knowledge repositories (`ai-development-playbook`, `design-system-library`, `game-development-framework`, `3d-asset-production`, `video-motion-production`) and the scripts in `adoption/shared-kit/`.

> **Dated model-allocation update — 18 December 2026 (supersedes the model routing written on 17 December 2026).** This workflow was piloted in Benchmark 06 under the former experimental split (DeepSeek V4.1 Flash 1214 production; verified Claude Opus 5.5 direction). The owner's **permanent model allocation policy** now governs every project: the strongest suitable available **Claude or Gemini** primary agent leads important, urgent, flagship, commercial and customer-facing work, orchestration/architecture, creative direction, concept and visual design, complex implementation, critical decisions and final QA. **GPT/Astra** may be used selectively for independent review, critical assessment and specialist tasks when allowances permit. **DeepSeek V4.1 Flash is supplementary only** — low-priority/non-customer side projects, research and experimentation, bounded delegated work under established direction/architecture, additional 3D asset production/optimisation, testing/troubleshooting/regression, documentation/repetitive work, later-phase support under a stronger primary, and isolated low-priority experiments where its limits are acceptable. **No fixed percentage.** Never silently downgrade the primary model because of quota pressure: record the blocker, continue only safe supplementary work, and ask the owner if the quality-critical path stays blocked. Canonical policy: `ai-development-playbook/skills/model-allocation-policy/SKILL.md`; premium-directed workflow: `ai-development-playbook/skills/premium-directed-production/SKILL.md`. B06's Stage A/B/C mechanics, gates and measurements remain valid evidence; model names below are updated to the permanent policy.


## A1. Operating principles

1. **Premium-led creative core; supplementary support.** Under the permanent policy (18 Dec 2026) the strongest suitable Claude or Gemini primary leads concept, art direction, visual design, architecture, complex implementation, critical decisions and final QA; GPT/Astra may provide selective independent review. DeepSeek V4.1 Flash is supplementary (bounded delegated implementation/asset production/QA/docs under established direction, research, low-priority side projects) — not a fixed-percentage production default. The B06 pilot used DeepSeek-heavy production + Opus direction; that allocation is superseded, while the Stage A/B/C freeze-and-control mechanics remain.
2. **Freeze before review.** Every stage writes to its own directory and ends with a `FREEZE.json` hash manifest. Later stages copy; they never overwrite.
3. **Proof obligations.** Each agent leaves a written report, real captures/logs and an honest limitation list before polish. Claims without evidence are treated as unverified.
4. **Subtraction is a gate.** Public pages and films pass a counted text inventory (zero decorative microtext; no uppercase styling unless meaningful; no sub-12.5 px text).
5. **One heavy job at a time.** GPU-affecting renders, frame captures, Playwright performance samples and Blender renders go through `gpu_queue.sh`. Agents may write files concurrently; they do not render concurrently.
6. **$0 incremental spend by default.** Only existing subscriptions, local models, local tools and original assets. Subscription usage and list cost are reported separately; no silent paid API, cloud render, stock or asset purchase.
7. **No production changes by benchmark work.** Integration reaches active projects only through owner-approved isolated branches/PRs and project-specific gates.

## A2. Studio roles, ownership and routing

*The table states the adopted allocation under the 18 Dec 2026 policy. The 17 Dec B06 evidence runs were produced under the former split (DeepSeek production + verified Opus direction); see the report for what actually ran.*

| Role | Lead under permanent policy | Owns | Core outputs / gate | Must not |
|---|---|---|---|---|
| **Executive producer / orchestrator** | Primary Claude/Gemini (DeepSeek may maintain logs, docs and QA evidence under direction) | Workspace, repo, briefs, logs, preservation, stage freezes, integration review, final verification, usage ledger, publication | Run plan, prompt files, ownership map, QA evidence, final report, published artifact | Quietly take over specialist work; alter prior work; claim unverified tools; downgrade the primary model silently |
| **Premium creative director** | Strongest suitable Claude/Gemini primary (B06 used verified Claude Opus 5.5; GPT/Astra optional independent review) | Concept selection, Stage B critique + art direction; Stage C limited refinement edits | Written direction with keep/cut/add, visual decisions, copy, typography, timing, priority order; minimal direct Stage C edits to designated config files | Write routine code; silently expand scope; act as a blind critic |
| **Website designer + implementation specialist** | Primary Claude/Gemini; DeepSeek bounded delegated tasks under established direction | Brand/site HTML/CSS/JS, responsive composition, accessibility, copy, 3D integration | 3 concepts + selected build; desktop/mobile captures; text inventory; QA; fallback; perf | Add decorative labels/chips; ship without real-browser checks |
| **Architectural visualisation specialist** | Primary Claude/Gemini for art direction and high-stakes imagery; DeepSeek may execute delegated scene/asset/QA support | Gallery/exhibition imagery, lighting, camera stills from the real-time scene or Blender | Original hero/section renders; matched before/after captures; art-direction notes | Reuse third-party/stock imagery; present CGI as photography if asked |
| **Environment artist (Forma)** | Primary art direction; DeepSeek may handle additional/delegated Forma asset production and optimisation | `.forma` sources, `.glb` exports, 4-view previews, kit manifest, layout support | Authored architecture/ground/props; tri counts; preview contact sheet; known Forma limits | Use primitives as a substitute for authored assets; author characters in Forma; bypass project pin |
| **Character modelling + rigging specialist (Blender)** | Primary Claude/Gemini design/rig lead; DeepSeek may handle delegated scripting, variants and re-import QA | Scripted Blender model/rig/clips; GLB export; turnaround and clip sheets | Skinned characters with Idle/Walk/interaction clips, verified GLB round-trip, deformation/ground-contact evidence | Edit only-source `.blend`; import third-party meshes; treat stylised rigs as high-fidelity acting |
| **Gameplay + animation engineer** | Primary Claude/Gemini; DeepSeek bounded delegated implementation and tests under direction | Three.js game loop, controller, camera, collisions, interactions, NPC state, touch controls, fallback, audio, runtime transition blending | Playable loop, automated checks, fps/tri/draw stats, desktop + coarse-pointer captures, recording | Expand map mid-production; hide failed interactions |
| **Motion designer + 3D product artist** | Primary Claude/Gemini; DeepSeek bounded delegated scene/material/prototype support under direction | Brand/product concept, canonical model, timeline, prototypes, typography, render scripts, templates | 3 prototypes, typography-free + branded masters, vertical + cutdown, key visuals, frame sheets | Animate with linear default slides; add corner labels/specs; exceed agreed brand text budget |
| **Cinematic rendering specialist** | Primary lead; DeepSeek may execute delegated frame rendering, encoding and probes | Deterministic frame renderer, lighting/grade, H.264/AAC encode, web siblings, media probes | `renderAt(t)` frame capture, ffprobe/loudness, resumable render logs, contact sheets | Call a still-critic score a motion/audio verdict |
| **Independent-context critics** | Primary Claude/Gemini or GPT/Astra independent session where allowance permits; disclosed same-model DeepSeek session only as supplementary regression check | Read-only neutral-label blind packs, JSON/MD critique | Scored rubric, confidence, top fixes; spread reported across critics; limits stated | Read mappings/reports; see non-neutral labels; judge motion/audio from stills; present AI scores as proof of exceptional quality |
| **QA + performance specialist** | Primary owns acceptance recommendation; DeepSeek may execute delegated automated QA, probes and docs | Browser checks, interaction tests, fallback test, text inventory, perf sampling, image/media probes, sensitive-data audit | Scripted pass/fail logs, screenshots, perf JSON, media probe JSON, publication audit | Fabricate passes; call emulation physical-device acceptance |

**Model routing guideline**
- **Primary (important, urgent, flagship, commercial, customer-facing; orchestration/architecture; creative direction/design; complex implementation; final QA):** strongest suitable available Claude or Gemini model. Record actual provider/model ID and harness in logs. No silent substitution.
- **Selective independent review:** GPT/Astra when available and allowance permits.
- **Supplementary:** DeepSeek V4.1 Flash (`opencode-go/deepseek-v4.1-flash`) for bounded tasks with crisp briefs, acceptance tests and primary/human review — additional 3D assets, delegated implementation, research/experiments, tests/regression, docs/repetitive work, later-phase support, low-priority side projects. **No fixed percentage.**
- **Quota pressure:** never silently downgrade the primary model. Record the limitation, continue only safe supplementary work, and ask the owner if quality-critical work is blocked.

## A3. Premium-directed handoff protocol (Stage A → B → C)

### Stage A — Primary-led concept / independent draft
- Input: project brief + historical lessons + tool constraints. **No Stage B direction input.** The strongest Claude/Gemini primary leads concept and art direction; DeepSeek may be delegated bounded prototyping/assets/QA under a crisp brief. (The 17 Dec B06 pilot ran Stage A with DeepSeek independently, recorded as historical evidence.)
- Work in `projects/<project>/stage-a/`; produce multiple concepts where required plus a representative working prototype.
- **Freeze:** copy/finalise `stage-a/`, write `stage-a/REPORT.md`, captures in `stage-a/evidence/`, record `FREEZE.json` (sha256 of all files, UTC timestamp, stage, model) and cost/time from logs. Directory becomes read-only to later stages.

### Stage B — Premium-directed production
- Executive producer builds a **direction packet** for the premium director (strongest Claude/Gemini primary; B06 used verified Claude Opus 5.5): crisp project brief, Stage A report, current constraints, neutrally labelled contact sheet(s) of actual Stage A files, and the paths to inspect. The director uses `Read` on images and text; never rely on filenames alone.
- The director returns a compact direction document saved as `docs/directions/<project>-stage-b.md`:
  1. What works / what must be kept (assets preserved);
  2. What must be cut or simplified (specific strings, sections, shots, geometry);
  3. Art direction: one-sentence concept, palette roles, type roles, composition/layout, imagery, material/light direction;
  4. 5–10 prioritized, testable improvement instructions with acceptance evidence;
  5. Stage C focus: the two or three details it will refine after seeing Stage B.
- Primary-led specialist builders implement in `projects/<project>/stage-b/` (copy from Stage A if continuing); DeepSeek may handle bounded delegated pieces under that direction. Stop only when all direction items are addressed or a written blocker exists. Stage B must expose the Stage C controls the director will edit (e.g. `stage-c/theme.css`, `copy`, `campaign.json`, `tuning`).
- **Freeze:** `stage-b/`, report + matched Stage A/B captures in `evidence/compare/`, `FREEZE.json`, cost/time ledger.

### Stage C — Premium final refinement
- Executive producer sends the premium director the Stage B final captures (matched views/frames) + `stage-c` control paths + a tight brief: limited refinement, no scope expansion.
- The director **performs** targeted edits by directly editing designated Stage C control files (allowed tools `Read,Edit,Write,Glob,Grep`; only files inside `projects/<project>/stage-c/`), then writes `stage-c/REFINEMENT.md` (what changed and why, 1–2 lines per edit). If a file edit is risky, the director writes exact replacement strings; the producer applies them verbatim and records the attribution.
- Builders (DeepSeek may handle delegated re-render/QA under direction) rebuild from the Stage C controls, re-capture matched views, run regression/QA, and record pre/post evidence. If an edit regresses a gate, revert that item and record why.
- **Freeze:** `stage-c/`, matched B/C comparisons, `FREEZE.json`, final report.

**Attribution rule:** never attribute an improvement solely to model choice when extra time, scope or iteration also changed. Report separately: (a) premium-director changes vs Stage A; (b) implementation iterations and fixes by specialist builders in Stage B; (c) premium-director direct edits in Stage C.

## A4. Orchestration scripts (reusable kit)

| Script | Purpose | Notes |
|---|---|---|
| `run_agent.sh <id> <title> <prompt> [timeout] [resume-session]` | Run a **bounded DeepSeek supplementary** specialist in an isolated OpenCode session pinned to `opencode-go/deepseek-v4.1-flash`; log JSONL + meta | Historical B06 runner. Under the 18 Dec policy, important work uses the strongest Claude/Gemini primary via its own harness; use this only for supplementary delegated tasks. Resume with the same session ID on timeout; never silently substitute |
| `opus_run.sh <id> <title> <prompt> [timeout] [tools]` | Run a Claude premium director through the existing Claude Code subscription session; capture canonical model, tokens, list cost, session id | No API key; allowed tools constrained per stage; B06 verified `claude-opus-5-5`; Gemini/Claude primaries may use their normal harness with same logging |
| `gpu_queue.sh <name> <cmd...>` | FIFO one-at-a-time lock for renders/captures/perf/blender | Keep tickets; inspect `logs/gpu/queue.log` |
| `freeze_stage.py <dir> <label>` | SHA-256 manifest + timestamp + sizes | Run before review; any post-freeze edit is a process defect |
| `text_inventory.mjs <url> <out> [w] [h]` | Visible leaf text, words, uppercase-styled, <14 px (B06 gate; 12.5 px older floor), overflow | Gate every web surface |
| `shot.mjs` / `fullshot` | Real Chrome ANGLE Metal screenshot with console/network error log | Use file URLs or local static server |
| `compare_sheet.py` | Native-aspect uncropped comparison/contact sheets with margin labels | Labels outside image cells only |
| `media_probe.py <files...>` | ffprobe streams/fps/frames + EBU R128 loudness/true peak | Gate every film/audio deliverable |
| `summarize_usage.py` | Merge DeepSeek JSONL + Opus JSON meta into one ledger | Separate subscription vs list cost; excludes producer session unless logged |
| `preservation_baseline.sh` | GitHub HEAD + tree digest + HTTP 200 checks before/after | Proves previous benchmarks untouched |
| `audit_publish.py` | Scan built repo for tokens, secrets, personal absolute paths, accidental files, per-file size > 95 MB | Run before push |

Operational rules: each prompt file names the exclusive write directory, what may be read, tools, port, required evidence and freeze instruction. One writer per file; read-only shared deps. If an agent hits a time-box, resume its session with a short "finish report + evidence first" instruction instead of launching a new agent.

## A5. Session recovery and duplicate prevention

- **Ids are unique and listed in `logs/agents/`.** Before launching, check `logs/agents/<id>.meta.json`; if a session exists, resume it (`--session <id>`) rather than creating a duplicate.
- **Status field:** `running` → `done` / `timeout` / `error`. A timeout is not failure; inspect files, resume for report/captures.
- **Station lock (manual):** only one session owns a project directory for a stage; ownership is written in the brief and `docs/OWNERSHIP.md`. Later stages copy into a new directory, never edit frozen output.
- **Port registry:** website 8101, game 8102, motion 8103, showcase 8806; QA runs use documented ports. Kill your own server when done; no cross-session kill.
- **Freeze manifests** catch accidental edits after handoff. If a frozen dir changes, restore from the Stage copy or re-freeze with an explicit incident note.
- **No auto-merge/auto-deploy to production repos.** Benchmark publication repo is isolated (`benchmark-06-autonomous-creative-studio`), audited, then pushed.

## A6. GPU resource management (M4 Pro 24 GB)

- Use external SSD (`/Volumes/Micron Crucial X8 SSD Media/B06-raw-2026-12-17/`) for raw frame sequences, temporary captures, cloned reference repos and scratch renders; publish only compressed finals.
- One heavy GPU job at a time via `gpu_queue.sh` (Chromium frame capture, headless perf sample, Blender render, video encode). CPU-only tasks (writing, probes, markdown) run freely.
- Chromium flags: `--use-angle=metal --ignore-gpu-blocklist --enable-webgl --disable-dev-shm-usage --hide-scrollbars --force-color-profile=srgb --autoplay-policy=no-user-gesture-required`.
- Render resumability: write per-frame files with zero-padded indices; skip existing frames when resuming; keep `meta.json`; encode only after frame count check.
- Memory guard: close browsers after captures; avoid multiple 1080p WebGL pages simultaneously; keep proxy renders (720p/540p) for iteration and render 1080p masters once.
- Time-box long agent sessions 1.5× expected; require report/evidence before polish.

## A7. Usage accounting

- DeepSeek: `logs/agents/<id>.jsonl` (`step_finish` token counts, cost reported by OpenCode Go = $0 incremental), meta JSON; summarize with `summarize_usage.py`.
- Opus: `logs/agents/<id>.opus.raw.json` / meta JSON: canonical model, session id, turns, input/output/cache tokens, duration, list cost (`total_cost_usd`) — reported separately as **existing Claude Code subscription usage**, not incremental spend.
- Producer session tokens are excluded unless logged; say so. Subscription fees, local compute, storage and electricity are not claimed as free.
- Time ledger: start/end UTC per stage from meta files; wall-clock vs agent-active time distinguished. Report the Stage A vs B vs C time split and any parallel overlap.

## A8. Definition of done for a studio job

- [ ] Frozen Stage A (if applicable) + Stage B + Stage C, with hashes and ownership trace.
- [ ] Written reports and honest limitations; every model claim verified in logs.
- [ ] Real-browser QA at desktop + mobile; 0 console/page errors, no overflow, keyboard/touch checks, fallback tested.
- [ ] Counted subtraction evidence; no decorative microtext.
- [ ] Performance + media probes; matched native-aspect before/after evidence; gameplay recording; film frame sheets; loudness.
- [ ] Originals preserved (uncompressed sources, `.forma`, Blender scripts, timeline sources, templates).
- [ ] Previous benchmarks untouched (head/tree/HTTP baseline repeated after publication).
- [ ] Publication repo audited for secrets, tokens and personal paths; README links valid.
- [ ] Final report answers the questions with evidence, not adjectives. Owner acceptance is the last gate.
