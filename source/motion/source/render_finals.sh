#!/bin/bash
# ORLA Stage B — final render batch (resumable: existing frames are reused; pass --force via FORCE=1).
set -u
cd "$(dirname "$0")/.." || exit 1
S=source/render.mjs
F=""; [ "${FORCE:-0}" = "1" ] && F="--force"
mkdir -p out/web key-visuals source/work/logs
FAIL=0
run() { echo "=== $(date +%H:%M:%S) $*"; node $S "$@" $F || { echo "FAILED: $*"; FAIL=1; }; }

# 720p web siblings (already-rendered frames are reused)
run --scene hero-free    --out out/web/orla-hero-typography-free-720p.mp4 --width 1280 --height 720 --crf 18 --audio sound/orla-hero-28_5s.wav
run --scene hero-branded --out out/web/orla-hero-branded-720p.mp4        --width 1280 --height 720 --crf 18 --audio sound/orla-hero-28_5s.wav
run --scene vertical     --out out/web/orla-vertical-720x1280.mp4       --width 720  --height 1280 --crf 18 --audio sound/orla-vertical-14s.wav
run --scene cut6         --out out/web/orla-cutdown-6s-720p.mp4         --width 1280 --height 720 --crf 18 --audio sound/orla-cutdown-6s.wav

# 1080p finals
run --scene hero-free    --out out/orla-hero-typography-free-1080p.mp4 --width 1920 --height 1080 --crf 16 --audio sound/orla-hero-28_5s.wav
run --scene hero-branded --out out/orla-hero-branded-1080p.mp4        --width 1920 --height 1080 --crf 16 --audio sound/orla-hero-28_5s.wav
run --scene vertical     --out out/orla-vertical-1080x1920.mp4        --width 1080 --height 1920 --crf 16 --audio sound/orla-vertical-14s.wav
run --scene cut6         --out out/orla-cutdown-6s-1080p.mp4          --width 1920 --height 1080 --crf 16 --audio sound/orla-cutdown-6s.wav

echo "=== render_finals done FAIL=$FAIL $(date +%H:%M:%S)"
exit $FAIL
