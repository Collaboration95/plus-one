#!/bin/sh
# Re-make the deck's phone screens from the shared captures (same names, downscaled to ~2x display size).
# Run from the project root after `node pitch/tools/capture.mjs`.
D=pitch/v2/src/assets/screens; S=pitch/shared/screens
for f in 01-choose-step 02-build-pass 04-friend-card 05-friend-yes 07-clang 10-safety-sheet; do
  magick "$S/$f.png" -resize 780x -quality 82 "$D/$f.jpg"
done
# Pango: plain copy (B1 now; swap to B2 by copying pitch/shared/pango-b2/*.svg here)
for f in armoured still win; do cp pitch/shared/pango-b1/pango-$f.svg pitch/v2/src/assets/pango/; done
