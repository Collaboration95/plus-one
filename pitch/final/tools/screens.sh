#!/bin/zsh
# Refresh deck screens from pitch/shared/screens (3x captures): 720 px wide, palette PNG if pngquant exists.
# Usage (from project root): zsh pitch/final/tools/screens.sh
set -e
for f in 01-choose-step 02-build-pass 03-pass-sent 04-friend-card 05-friend-yes 07-clang 10-safety-sheet; do
  sips -Z 1558 "pitch/shared/screens/$f.png" --out "pitch/final/src/assets/screens/$f.png" >/dev/null
  if command -v pngquant >/dev/null; then pngquant --force --skip-if-larger --output "pitch/final/src/assets/screens/$f.png" 256 "pitch/final/src/assets/screens/$f.png" || true; fi
done
echo "screens refreshed"
