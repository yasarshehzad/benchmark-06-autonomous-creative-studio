#!/bin/zsh
# Controlled GPU queue for M4 Pro 24 GB. One heavy render/capture batch at a time.
# Usage: infra/gpu_queue.sh <job-name> <command...>
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
Q="$ROOT/logs/gpu"; mkdir -p "$Q/tickets" "$Q/active"
NAME="$1"; shift
ID="$(date +%s)-$$-$RANDOM"
echo "$ID|$NAME" > "$Q/tickets/$ID.ticket"
echo "[gpu-queue] queued $NAME ticket=$ID"
while true; do
  FIRST="$(ls "$Q/tickets" 2>/dev/null | sort | head -1)"
  if [ "$FIRST" = "$ID.ticket" ] && mkdir "$Q/lock" 2>/dev/null; then
    echo "$ID|$NAME" > "$Q/active/current"
    echo "[gpu-queue] RUN $ID|$NAME $(date -u +%H:%M:%SZ)"
    break
  fi
  sleep 2
done
"$@"
CODE=$?
echo "[gpu-queue] DONE $ID|$NAME exit=$CODE $(date -u +%H:%M:%SZ)" | tee -a "$Q/queue.log"
rmdir "$Q/lock" 2>/dev/null || true
rm -f "$Q/tickets/$ID.ticket" "$Q/active/current"
exit $CODE
