#!/bin/zsh
# Benchmark 06 premium creative director runner — Claude Opus via the authorised Claude Code subscription session.
# Usage: infra/opus_run.sh <id> <title> <prompt-file> [timeout-seconds] [allowed-tools]
# Model: `opus` (resolved and recorded by Claude Code; probe verified claude-opus-5-5).
# Records list-price usage separately from subscription fees; no API key is used.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ID="$1"; TITLE="$2"; PROMPT_FILE="$3"; TMO="${4:-900}"; TOOLS="${5:-Read,Glob,Grep}"
mkdir -p "$ROOT/logs/agents" "$ROOT/logs/usage"
MODEL="opus"
OUTRAW="$ROOT/logs/agents/${ID}.opus.raw.json"
META="$ROOT/logs/agents/${ID}.meta.json"
cd "$ROOT" || exit 1
PROMPT="$(cat "$PROMPT_FILE")"
START=$(date -u +%Y-%m-%dT%H:%M:%SZ)
python3 - "$ROOT" "$ID" "$TITLE" "$MODEL" "$START" "$PROMPT_FILE" <<'PY'
import sys, os, json
root, aid, title, model, start, pf = sys.argv[1:7]
json.dump({'id':aid,'title':title,'model_requested':'opus','runner':'claude-cli','started':start,'prompt_file':pf,'status':'running','role':'premium_creative_director'}, open(os.path.join(root,'logs/agents',aid+'.meta.json'),'w'), indent=2)
PY
timeout "$TMO" claude -p --model "$MODEL" --max-turns 40 --permission-mode bypassPermissions --add-dir "$ROOT" --allowedTools "$TOOLS" --output-format json -- "$PROMPT" > "$OUTRAW" 2> "$ROOT/logs/agents/${ID}.stderr.log"
CODE=$?
END=$(date -u +%Y-%m-%dT%H:%M:%SZ)
python3 - "$ROOT" "$ID" "$CODE" "$END" "$OUTRAW" <<'PY'
import sys, os, json
root, aid, code, end, rawp = sys.argv[1:6]
mp = os.path.join(root,'logs/agents',aid+'.meta.json'); meta = json.load(open(mp))
raw = None
try:
    raw = json.load(open(rawp))
except Exception as e:
    meta['parse_error'] = str(e)
if isinstance(raw, dict):
    mu = raw.get('modelUsage') or {}
    models = [k for k in mu.keys()]
    usage = raw.get('usage') or {}
    meta.update({
        'canonical_model': models[0] if models else raw.get('model'),
        'models_used': mu,
        'session_id': raw.get('session_id'),
        'is_error': raw.get('is_error'),
        'num_turns': raw.get('num_turns'),
        'duration_ms': raw.get('duration_ms'),
        'duration_api_ms': raw.get('duration_api_ms'),
        'total_cost_usd_list': raw.get('total_cost_usd'),
        'usage_tokens': {'input': usage.get('input_tokens'), 'output': usage.get('output_tokens'), 'cache_create': usage.get('cache_creation_input_tokens'), 'cache_read': usage.get('cache_read_input_tokens')},
        'subtype': raw.get('subtype'),
        'result_file': rawp.replace('.raw.json', '.result.txt'),
    })
    try:
        open(meta['result_file'],'w').write(raw.get('result',''))
    except Exception: pass
meta.update({'exit_code': int(code), 'ended': end, 'status': 'done' if int(code) == 0 and not meta.get('is_error') else ('timeout' if int(code) == 124 else 'error')})
json.dump(meta, open(mp,'w'), indent=2)
print(f"[{aid}] exit={code} model={meta.get('canonical_model')} cost_list=${meta.get('total_cost_usd_list')} turns={meta.get('num_turns')} session={meta.get('session_id')}")
PY
exit $CODE
