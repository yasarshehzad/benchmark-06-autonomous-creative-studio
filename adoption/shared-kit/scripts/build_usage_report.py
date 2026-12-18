#!/usr/bin/env python3
"""Render docs/reports/usage.md from logs/usage/agent-usage.json (run infra/summarize_usage.py first)."""
import json, os, datetime
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
L = json.load(open(os.path.join(ROOT, 'logs/usage/agent-usage.json')))
rows = L['agents']; t = L['totals']
def dt(s):
    try: return datetime.datetime.strptime(s, '%Y-%m-%dT%H:%M:%SZ')
    except Exception: return None
ds = [r for r in rows if r['runner'] == 'opencode-cli']; op = [r for r in rows if r['runner'] == 'claude-cli']
starts = [dt(r['started']) for r in rows if r.get('started')]; ends = [dt(r['ended']) for r in rows if r.get('ended')]
wall = (max(ends) - min(starts)).total_seconds() / 60 if starts and ends else 0
ds_min = sum(max(0, (dt(r['ended']) - dt(r['started'])).total_seconds() / 60) for r in ds if r.get('started') and r.get('ended'))
op_min = sum(max(0, (dt(r['ended']) - dt(r['started'])).total_seconds() / 60) for r in op if r.get('started') and r.get('ended'))
op_api_min = sum((r.get('duration_api_ms') or 0) / 60000 for r in op)
try:
    start_all = open(os.path.join(ROOT, 'logs/run-start.txt')).read().strip()
except Exception: start_all = min(starts).strftime('%Y-%m-%dT%H:%M:%SZ') if starts else ''
def esc(x): return str(x or '').replace('|', '/').replace('\n', ' ')
out = []
out.append('# Model usage, time and cost audit — Benchmark 06\n')
out.append(f"**B06 production model (historical, 17 Dec 2026):** `{L['primary_model']}` — DeepSeek V4.1 Flash 1214 via OpenCode Go. This records the former experimental split only: under the permanent model allocation policy (18 Dec 2026) DeepSeek is supplementary and the strongest suitable Claude/Gemini primary leads important, flagship, commercial and customer-facing work (canonical: `ai-development-playbook/skills/model-allocation-policy/SKILL.md`).  ")
out.append(f"**Premium director (verified):** `{L['premium_model_verified']}`  ")
out.append(f"**Run start (producer):** {start_all} UTC · **Ledger generated:** {L['generated_utc']}  ")
out.append(f"**Incremental spend:** **$0.00** (existing OpenCode Go + existing Claude Code team subscription only; no API key, cloud render, stock, music, asset or new subscription was purchased).\n")
out.append('**Session labels retain B06 working names:** HALDE = Deep End (website), SUNKEEPER = Fenlight (game), SORREL = ORLA Aperitivo (motion).\n')
out.append('## 1. What is counted and what is not\n')
out.append('- **DeepSeek specialist/critic/producer-delegated sessions** are counted from `logs/agents/*.jsonl` (`opencode run --format json`, `step_finish` token usage). OpenCode Go reports per-step cost as **$0.00** under the existing subscription; subscription fees are not incremental and are not allocated here.\n- **Opus sessions** are counted from Claude Code `--output-format json` results (`logs/agents/*.opus.raw.json`): canonical model, session id, turns, tokens, duration and **list cost** (`total_cost_usd`, cost basis "list"). They ran through the existing authorised Claude Code subscription session (no API key); list cost is shown for transparency and is **not** incremental cash spend.\n- **Not counted:** the producer/orchestrator conversation tokens (this session; OpenCode CLI does not expose its own JSONL ledger), subscription fees, local compute/electricity, storage, and the human owner’s time. No estimate is substituted for unexposed tokens.\n')
out.append('## 2. Totals\n')
out.append('| Metric | DeepSeek V4.1 Flash 1214 (OpenCode Go) | Claude Opus / claude-opus-5-5 (existing Claude Code subscription) |')
out.append('|---|---:|---:|')
out.append(f"| Sessions / calls | {len(ds)} | {len(op)} |")
out.append(f"| Steps / turns | {t['deepseek']['steps']} steps | {t['opus']['turns']} turns |")
out.append(f"| Input tokens | {t['deepseek']['input']:,} | {t['opus']['input']:,} |")
out.append(f"| Output tokens | {t['deepseek']['output']:,} | {t['opus']['output']:,} |")
out.append(f"| Reasoning tokens | {t['deepseek']['reasoning']:,} | — |")
out.append(f"| Cache read / write tokens | {t['deepseek']['cache_read']:,} / {t['deepseek']['cache_write']:,} | {t['opus']['cache_read']:,} / {t['opus']['cache_create']:,} |")
out.append(f"| Reported incremental cost | ${t['deepseek']['reported_cost']:.2f} | $0.00 (subscription) |")
out.append(f"| List-price equivalent (not charged incrementally) | — | ${t['opus']['cost_usd_list']:.2f} |")
out.append(f"| Active wall-clock in sessions | {ds_min:.1f} min (sum, parallel sessions overlap) | {op_min:.1f} min wall / {op_api_min:.1f} min API |")
out.append('')
out.append(f"**Production split (active session wall-clock, measured):** DeepSeek sessions {ds_min:.1f} min vs Opus calls {op_min:.1f} min → DeepSeek **{(100*ds_min/(ds_min+op_min) if ds_min+op_min else 0):.1f}%**, Opus **{(100*op_min/(ds_min+op_min) if ds_min+op_min else 0):.1f}%**. The producer’s own orchestration/coding time is excluded from both columns. This was the B06 former experimental split (target ~80–90% DeepSeek / 10–20% Opus); the permanent policy (18 Dec 2026) uses no fixed percentage and makes DeepSeek supplementary only. All DeepSeek specialist and critic sessions ran in parallel where dependencies allowed; OpenCode child sessions are charged against the existing subscription.\n")
out.append('## 3. DeepSeek session ledger\n')
out.append('| Session | Role / title | Session ID | Status | Start–end (UTC) | Steps | Input | Output | Reasoning | Cache read | Cost |')
out.append('|---|---|---|---|---|---:|---:|---:|---:|---:|---:|')
for r in ds:
    out.append(f"| `{r['id']}` | {esc(r['role'])} — {esc(r['title'])} | `{r['session_id']}` | {r['exit_code']} | {str(r['started'])[11:16]}–{str(r['ended'])[11:16]} | {r.get('steps',0)} | {r['input_tokens']:,} | {r['output_tokens']:,} | {r.get('reasoning_tokens',0):,} | {r.get('cache_read',0):,} | ${r.get('reported_cost_usd',0):.2f} |")
out.append('')
out.append('## 4. Opus creative director ledger\n')
out.append('| Call | Title | Canonical model | Session ID | Status | Start–end (UTC) | Turns | API ms | Input / output | Cache read / create | List cost (USD) | Incremental |')
out.append('|---|---|---|---|---|---|---:|---:|---|---|---:|---:|')
for r in op:
    out.append(f"| `{r['id']}` | {esc(r['title'])} | `{r['model']}` | `{str(r['session_id'])[:12]}…` | {r['exit_code']} | {str(r['started'])[11:16]}–{str(r['ended'])[11:16]} | {r.get('turns')} | {r.get('duration_api_ms')} | {r.get('input_tokens'):,} / {r.get('output_tokens'):,} | {r.get('cache_read'):,} / {r.get('cache_create'):,} | ${float(r.get('reported_cost_usd_list') or 0):.2f} | $0.00 |")
out.append('')
out.append('**Notes on Opus calls.** `opus_run.sh` requests `--model opus`; Claude Code resolved it to `claude-opus-5-5` (firstParty) on every call, recorded in each `logs/agents/<id>.meta.json`. Probes (`OPUS-PROBE`, `OPUS-VISION`) verify availability and image reading before production. Stage B calls produce direction documents (read-only tools); Stage C calls edit only designated control files inside the Stage C copy and write `REFINEMENT.md`. Direction docs and refinement notes are preserved under `docs/directions/` and `projects/<project>/stage-c/`. List costs are subscription usage, not additional cash spend.\n')
out.append('## 5. Tools (all local / existing)\n')
out.append('| Tool | Version | Use | Cost |')
out.append('|---|---|---|---|')
out.append('| OpenCode CLI + OpenCode Go | 2.6.1 | DeepSeek specialist/critic sessions (B06 ran production/orchestration on DeepSeek under the former split; now supplementary) | existing subscription |')
out.append('| Claude Code CLI | 2.1.351 | Verified Opus creative-director sessions | existing team subscription |')
out.append('| Three.js | 0.187.0 | Gallery 3D, game engine, product film timeline | $0 |')
out.append('| esbuild / Vite | 0.28.2 / 8.4.4 | Bundles/builds | $0 |')
out.append('| Playwright-core + system Chrome | 1.66 / installed Chrome | Real-browser QA, captures, frame capture, recordings | $0 |')
out.append('| FFmpeg | 9.0.2 | H.264/AAC encode, loudness, probes, frame sheets | $0 |')
out.append('| Blender | 5.2.5 LTS | Character models/rigs/clips, organic assets | $0 |')
out.append('| Forma | 0.4.6 (existing cached package) | Environment `.forma` → `.glb` assets | $0 |')
out.append('| Fontsource OFL fonts | existing npm packages | Self-hosted fonts | $0 |')
out.append('| Better Design MCP | quota exhausted (free quota used up; Pro trial **not** purchased) | Not used; replaced with own rules + real-browser captures | $0 |')
out.append('')
out.append('## 6. Limitations of this accounting\n')
out.append('- Producer-session tokens are not exposed to this script and are excluded rather than guessed; the producer is also DeepSeek V4.1 Flash 1214.\n- Opus list cost is computed by Claude Code at list prices against the subscription account and overstates incremental cash spend (which is $0 beyond existing subscriptions).\n- Parallel sessions overlap in wall-clock time; "active wall-clock in sessions" is a sum, not elapsed run time.\n- Subscription fees, local compute/storage, SSD use, electricity and owner review time are real costs not itemized here.\n')
open(os.path.join(ROOT, 'docs/reports/usage.md'), 'w').write('\n'.join(out))
print('docs/reports/usage.md written:', len(ds), 'DeepSeek sessions,', len(op), 'Opus calls; ds_min', round(ds_min,1), 'op_min', round(op_min,1))
