# Media

Demo videos, posters, and the deck PDF land here before submission (Wed 9 Dec, 12:00 SGT).

All recordings are 1920×1080, full-screen with **no zoom or crop**, simple fades only, a single persistent 26 px `"Dramatised demo"` label overlaid after fades across the entire composed timeline (title card, footage, and end card), and no audio except the synthesized clang aligned to the exact first cracked-plate frame (plus an optional voiceover mixed later). Target composed runtimes: 35–40 s for `plus-one-demo.mp4` (30–60 s window) and 55–65 s for `plus-one-walkthrough.mp4` (45–90 s window).

## Prerequisites

- Node.js + npm dependencies installed (`npm install`)
- Google Chrome at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` (override with `CHROME_PATH`)
- `ffmpeg` / `ffprobe` at `/opt/homebrew/bin/ffmpeg` (override with `FFMPEG_BIN` / `FFPROBE_BIN`)

## Commands (in order)

### 1. Build the production bundle and start the local server

```bash
npm install
npm run build
PORT=5199 node server/index.mjs
```

*(Keep the server running in one terminal, or skip starting it manually — the recording scripts will automatically start `server/index.mjs` on port `5199` if `dist/` is built and nothing is listening yet. Override the target URL with `BASE_URL=http://localhost:5199`.)*

### 2. Record raw footage + synthesize clang WAV

Record both the two-phone Stage demo and the single-phone walkthrough in one command:

```bash
npm run record
```

Or run them individually:

```bash
node media/tools/make-clang.mjs         # -> media/tools/clang.wav
node media/tools/record-stage.mjs       # -> media/raw/stage.webm + stage.json
node media/tools/record-walkthrough.mjs # -> media/raw/walkthrough.webm + walkthrough.json
```

### 3. Compose final MP4s and poster PNGs

Compose both `plus-one-demo.mp4` and `plus-one-walkthrough.mp4` (H.264, `yuv420p`, 30 fps, CRF 20, 1920×1080, `+faststart`, ≤50 MB each):

```bash
npm run compose
```

Or compose individually:

```bash
node media/tools/compose.mjs demo         # -> media/plus-one-demo.mp4 + plus-one-demo-poster.png
node media/tools/compose.mjs walkthrough  # -> media/plus-one-walkthrough.mp4 + plus-one-walkthrough-poster.png
```

### 3b. Compose presentation video (`media/plus-one-presentation.mp4`)

Rasterize `media/deck.pdf` pages 1–11 (Slides 0–10) at 1920×1080, synthesize the 16 ElevenLabs VO segments (reading `ELEVENLABS_API_KEY` from gitignored `.env.local`), splice the Stage demo body from `media/plus-one-demo.mp4` with frame-locked `clang.wav`, and output `media/plus-one-presentation.mp4` + poster PNG (no npm script required):

```bash
set -a && . ./.env.local && set +a && node media/tools/compose-presentation.mjs
```

*(Pass `--skip-tts` to re-compose without re-calling ElevenLabs, or `--only-tts vo-06` to re-synthesize specific segments.)*

Then bring the narration up for laptop playback (about −18 LUFS, true peak −1.5 dBTP; the limiter only touches the clang peak). The video stream is copied:

```bash
ffmpeg -y -i media/plus-one-presentation.mp4 -c:v copy \
  -af "volume=7.4dB,alimiter=limit=0.75:attack=3:release=60:level=disabled" \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart /tmp/pres-loud.mp4 \
  && mv /tmp/pres-loud.mp4 media/plus-one-presentation.mp4
```

### 4. Extract frames for visual audit

Extract scene-change frames (`scene > 0.02`) and 1 fps samples to inspect for cropping, cut-off text, callout alignment, or flashes:

```bash
bash media/tools/extract-frames.sh media/plus-one-demo.mp4 media/raw/frames-demo
bash media/tools/extract-frames.sh media/plus-one-walkthrough.mp4 media/raw/frames-walkthrough
bash media/tools/extract-frames.sh media/plus-one-presentation.mp4 media/raw/frames-presentation
```

## Outputs

- `media/plus-one-demo.mp4` & `media/plus-one-demo-poster.png`
- `media/plus-one-walkthrough.mp4` & `media/plus-one-walkthrough-poster.png`
- `media/plus-one-presentation.mp4` & `media/plus-one-presentation-poster.png`
- `media/tools/clang.wav` — synthesized metallic iron-plate clang (876 Hz triangle + 1328 Hz square + click)
- `media/raw/` — raw WebM recordings, timing JSON (`stage.json`, `walkthrough.json`, `presentation-timeline.json`), rasterized slides, VO MP3s, and audit frames (gitignored)
