# Design lane brief (shared by v1–v4)

You are building ONE complete variant of the Plus-One pitch deck. Three other lanes build other directions from
the same spine at the same time. Work only in your folder `pitch/vN/`. Do not touch app code, other lanes'
folders, `pitch/BRIEF.md` or `pitch/shared/` (read-only). Do not commit. Do not open windows on the user's
machine; render headlessly.

Skill folder (call it `<skill>`): `/Users/speedpowermac/.claude/skills/pitch-deck`
Project (call it `<project>`): `/Users/speedpowermac/Documents/projects/CODE_MAIN/personal/plus-one`

## Read first (in this order)
1. `<skill>/references/taste.md`: the rules. They are not suggestions; each one cost the user a feedback round.
2. `<skill>/references/golden.md` and every image in `<skill>/references/golden/`: the bar for craft. Do not
   copy their look: a deck that looks like tftf with new colours has failed.
3. `<skill>/references/look.md`: absorbing the product, the families, packs, tiny details, effects menu.
4. `<project>/pitch/BRIEF.md`: optimisation target, ethos, claims, spine, world bible, your row of the
   diversity matrix, the taste overrides from the event brief, assets. **Copy comes from here only.** Do not add
   claims or numbers. Each number on one slide only.
5. `<skill>/assets/packs/CONTRACT.md` and the pack folders: parts you may install and then make your own.
6. Look at the real product: `<project>/pitch/shared/screens/*.png` (live app at 3x) and the Pango art in
   `<project>/pitch/shared/pango-b1/` (use B1, the side view, for now; copy files into your `src/assets/`
   with the SAME file names so a later swap to B2 or to re-captured screens is a plain copy).

## What your deck must have
- Slides 0–10 + appendix exactly per the spine in BRIEF.md (headlines verbatim unless a rule forces a change;
  if you change one, say so in your return).
- Its own reveal on slide 0, born from your world and the product (never the stock `tile-draw`).
- An arrival micro-story on every spoken slide that shows its claim (≤ 1.5 s, then rest; readable at 0.3 s).
- Ambient life on one clock: actors at the edge of attention (`Deck.clock`, `scenes/` pack).
- Your carry device, continuing across slides.
- Your own type, components and layout from your row; the content rules in taste.md stay fixed.
- Every phone screen in a real `.phone` frame. Never a white or cream field (the app's cream `#FFF8EC` is
  banned as a slide background). Nothing under 22 px. No 3-line runs of text. Marker (or your world's
  equivalent) 1–3 times.
- The required honesty labels: "Dramatised demo" and "Fictional example: 8 → 3" on slide 5 only.
- Safety numbers exactly: 995 · SOS 1767 · SOS CareText 9151 1767 · mindline 1771. Never 6389 2222.
- A big QR (≥ 420 px) to https://plus-one.54-251-104-130.sslip.io/ on slide 10. Generate it offline (e.g. `npx qrcode`
  into an SVG in `src/assets/`), no network request at runtime.
- `<aside class="notes">` with `<b>Say</b>` lines on every spoken slide. Total spoken words across slides
  1–10 ≈ 600–680 (5-minute slot). Plain spoken sentences, "we", no analogies.
- Appendix tiles per the spine, each: one small diagram, ≤ 3 short lines, the source.
- `DETAILS.md` in your folder: at least 15 tiny considered details (slide · detail · why it fits Plus-One).

## Build
- Scaffold: `node <skill>/scripts/new-deck.mjs <project>/pitch/vN --title "Plus-One" --bare`, then replace
  slide 0 with your reveal (`use-pack.mjs` or your own).
- Write `src/theme.css` and one `src/slides/NN-name.html` per spine slide (examples of patterns in
  `<skill>/assets/engine/src/slides/`). Assets in `src/assets/`. Fonts: OFL from npm `@fontsource/<name>`
  (install with `npm i --no-save` in a scratch dir or copy from `<project>/node_modules` if present), woff2
  copied into `src/assets/fonts/`, no network links. Titan One and Fredoka are the product's fonts.
- `playwright-core` resolves from `<project>/node_modules`. Run scripts from `<project>`.
- Iterate with `node <skill>/scripts/build.mjs pitch/vN` and `node <skill>/scripts/export.mjs pitch/vN`.
- Keep the built deck and PDF small (PDF ≤ 5 MB): downscale screens to ~2x of their displayed size.

## Before you return
1. `export.mjs` passes. Fix every lint line or justify it in one sentence (domain strings go in
   `src/deck.json` `"lintAllow"`; do not reword real claims to dodge the lint).
2. Read `out/sheet.png`. Check against taste.md: headline-only story makes sense; no labels or chrome beyond the
   two allowed honesty labels and short source captions; no white/cream fields; one continuous colour journey;
   every phone framed; nothing under 22 px; no 3-line runs; marker 1–3 times; each slide has one dominant
   visual that shows the idea; slide 1's tension is felt and two-sided.
3. Run `export.mjs pitch/vN --motion` and read a few `out/motion/NN-a.png` / `NN-b.png` pairs.
4. If you invented a reveal, scene, story or carry device another product could use, save a copy in
   `<skill>/assets/packs/<kind>/<name>/` in the pack format (CONTRACT.md).
5. Return: the folder path, `out/sheet.png` path, one paragraph on the direction, the five details you are
   proudest of, and any copy you could not fit within the rules (never silently invent copy or numbers).

Time box: aim to return within ~35 minutes. A finished, lint-clean deck beats a half-finished ambitious one.
