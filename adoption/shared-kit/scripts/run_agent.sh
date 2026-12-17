#!/bin/zsh
# Benchmark 06 specialist agent runner (DeepSeek V4.1 Flash 1214 via OpenCode Go).
# Usage: infra/run_agent.sh <agent-id> <title> <prompt-file> [timeout-seconds] [resume-session-id]
# Pins every child to opencode-go/deepseek-v4.1-flash and records JSONL + session metadata.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ID="$1"; TITLE="$2"; PROMPT_FILE="$3"; TMO="${4:-1500}"; RESUME="${5:-}"
MODEL="opencode-go/deepseek-v4.1-flash"
mkdir -p "$ROOT/logs/agents" "$ROOT/logs/usage"
OUT="$ROOT/logs/agents/${ID}.jsonl"
ERR="$ROOT/logs/agents/${ID}.stderr.log"
PROMPT="$(cat "$PROMPT_FILE")"
cd "$ROOT" || exit 1
START=$(date -u +%Y-%m-%dT%H:%M:%SZ)
python3 - "$ROOT" "$ID" "$TITLE" "$MODEL" "$START" "$PROMPT_FILE" <<'PY'
import sys, os, json
root, aid, title, model, start, pf = sys.argv[1:7]
json.dump({'id':aid,'title':title,'model':model,'started':start,'prompt_file':pf,'status':'running'}, open(os.path.join(root,'logs/agents',aid+'.meta.json'),'w'), indent=2)
PY
if [ -n "$RESUME" ]; then
  timeout "$TMO" opencode run -m "$MODEL" --format json --auto --session "$RESUME" --title "$TITLE" "$PROMPT" > "$OUT" 2> "$ERR"
else
  timeout "$TMO" opencode run -m "$MODEL" --format json --auto --title "$TITLE" "$PROMPT" > "$OUT" 2> "$ERR"
fi
CODE=$?
END=$(date -u +%Y-%m-%dT%H:%M:%SZ)
SESSION=$(grep -o '"sessionID":"[^"]*"' "$OUT" 2>/dev/null | head -1 | cut -d'"' -f4)
[ -z "$SESSION" ] && SESSION="$RESUME"
python3 - "$ROOT" "$ID" "$CODE" "$END" "$SESSION" <<'PY'
import sys, os, json
root, aid, code, end, session = sys.argv[1:6]
meta_path = os.path.join(root,'logs/agents',aid+'.meta.json')
meta = json.load(open(meta_path))
meta.update({'exit_code': int(code), 'ended': end, 'session_id': session, 'status': 'done' if int(code) == 0 else ('timeout' if int(code) == 124 else 'error')})
json.dump(meta, open(meta_path,'w'), indent=2)
print(f"[{aid}] exit={code} end={end} session={session}")
PY
exit $CODE
