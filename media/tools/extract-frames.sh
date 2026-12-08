#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "Usage: $0 <video> <outdir>" >&2
  exit 1
fi

VIDEO="$1"
OUTDIR="$2"

if [[ ! -f "$VIDEO" ]]; then
  echo "Error: video not found: $VIDEO" >&2
  exit 1
fi

if [[ -n "${FFMPEG_BIN:-}" ]]; then
  FFMPEG="$FFMPEG_BIN"
elif [[ -x "/opt/homebrew/bin/ffmpeg" ]]; then
  FFMPEG="/opt/homebrew/bin/ffmpeg"
else
  FFMPEG="ffmpeg"
fi

SCENE_DIR="$OUTDIR/scene"
FPS_DIR="$OUTDIR/1fps"
rm -rf "$SCENE_DIR" "$FPS_DIR"
mkdir -p "$SCENE_DIR" "$FPS_DIR"

# ffmpeg 8/9 replaced -vsync with -fps_mode; detect cleanly without SIGPIPE under pipefail
if "$FFMPEG" -h full 2>/dev/null | grep -F -- '-fps_mode' >/dev/null 2>&1; then
  VFR_FLAG=(-fps_mode vfr)
else
  VFR_FLAG=(-vsync vfr)
fi

echo "Extracting scene-change frames (>0.02) from $VIDEO ..."
"$FFMPEG" -hide_banner -loglevel warning -y \
  -i "$VIDEO" \
  -vf "select='gt(scene,0.02)'" \
  "${VFR_FLAG[@]}" \
  "$SCENE_DIR/scene_%03d.png"

echo "Extracting 1 fps samples from $VIDEO ..."
"$FFMPEG" -hide_banner -loglevel warning -y \
  -i "$VIDEO" \
  -vf "fps=1" \
  "$FPS_DIR/sec_%03d.png"

SCENE_COUNT=$(find "$SCENE_DIR" -maxdepth 1 -name '*.png' | wc -l | tr -d ' ')
FPS_COUNT=$(find "$FPS_DIR" -maxdepth 1 -name '*.png' | wc -l | tr -d ' ')
echo "Done: $SCENE_COUNT scene frames in $SCENE_DIR, $FPS_COUNT 1fps frames in $FPS_DIR"
