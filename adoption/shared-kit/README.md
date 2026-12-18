# Benchmark 06 shared kit

Reusable orchestration, evidence and QA scripts recovered from Benchmark 06. All paths are relative to the job root; they assume `opencode` (DeepSeek pin, supplementary use), `claude` (Claude subscription session for a Claude premium director/primary), `node`/`npx`, `python3`+Pillow, Playwright-core + system Chrome, ffmpeg, Blender and Forma already exist. No script installs software or spends money.

> **Model allocation (permanent policy, 18 Dec 2026).** The kit and its `briefs/` are historical B06 examples showing verified Opus direction + DeepSeek specialist execution under the former split. Before reuse, assign the strongest suitable **Claude/Gemini primary** to important/flagship/commercial/customer-facing work, direction, complex implementation and QA; use GPT/Astra selectively for independent review; use **DeepSeek V4.1 Flash only as supplementary** (bounded/delegated tasks, research, extra 3D assets, tests, docs, later-phase support, low-priority side projects). No fixed percentage; never silently downgrade on quota. Use another harness for Gemini/Claude primaries with equivalent model/session logging. Canonical: `ai-development-playbook/skills/model-allocation-policy/SKILL.md`.

| File | Use |
|---|---|
| `scripts/run_agent.sh` | Run/resume a pinned **supplementary** DeepSeek session (bounded delegated work under the policy); writes JSONL + meta (`logs/agents/<id>{.jsonl,.meta.json}`) |
| `scripts/opus_run.sh` | Run a verified Claude premium-director call with constrained tools; captures canonical model, tokens, list cost, session id |
| `scripts/gpu_queue.sh` | FIFO single-lock queue for renders/captures/Blender/perf jobs |
| `scripts/summarize_usage.py` → `scripts/build_usage_report.py` | Merge DeepSeek JSONL + Opus JSON meta into ledger + markdown report |
| `scripts/freeze_stage.py` | SHA-256 manifest + tree hash for a frozen stage directory |
| `scripts/text_inventory.mjs` | DOM leaf text counts, uppercase, sizes, overflow at a viewport |
| `scripts/shot.mjs`, `scripts/perf_generic.mjs` | Real Chrome screenshots / 6 s rAF performance sample |
| `scripts/compare_sheet.py` | Native-aspect labelled comparison/contact sheets |
| `scripts/media_probe.py` | ffprobe + EBU R128 loudness/true peak for videos/audio |
| `scripts/audit_publish.py` | Pre-push scan for secrets, personal paths, >95 MB files |
| `scripts/build_blind_packs.py`, `scripts/build_motion_pack.py`, `scripts/compile_critics.py` | Neutral-label blind pack builders + score compiler |
| `briefs/*.md` | Prompt templates for blind critics and Stage B/C packets (adapt project facts each run) |

Rules: unique agent/critic IDs; resume a timed-out agent on its own session id rather than launching a duplicate; one writer per file; expose three control files before Stage C (`theme`/`copy`/`scene|timeline|tuning`); never edit frozen stages; never describe same-model critics as human experts or treat AI critic scores as proof of exceptional creative quality. Prefer independent critic models/sessions where allowances permit.
