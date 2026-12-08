# Visual Legibility & Framing Audit (Round 2)

- **Deck**: `/Users/speedpowermac/Documents/projects/CODE_MAIN/personal/plus-one/pitch/final`
- **Inputs inspected**: Full-resolution 1920×1080 renders `out/00.png`–`out/11.png`, contact sheet `out/sheet.png`, raw phone captures `src/assets/screens/*.png`, QR asset `src/assets/qr.svg`, character SVGs `src/assets/pango-*.svg`, and sources `src/base.css`, `src/theme.css`, `src/slides/00-intro.html`–`11-appendix.html`.
- **Viewing context**: Conference projector at ~8 m (minimum comfortable reading size ~22–24 px on 1920×1080; ≥ 3.0:1 large / ≥ 4.5:1 body contrast) and standalone PDF review.

---

## Executive Summary & Checklist Verification

| Check | Status | Notes |
| --- | --- | --- |
| **1. Text ≥ 22 px & contrast at 8 m** | **FAIL** | Slide 9 headline line 2 drops to **1.47–2.79:1** over clouds; Slide 7 bold caption drops to **2.82:1** on terrazzo; phone screen body copy on Slides 3–6 renders at **7–10 px**; `.np .cap` citations sit right on the **22 px** floor. |
| **2. Clipping / overlap / frame edge** | **FAIL** | Slide 2 card 3 dot matrix breaks outside its right border; **all 7 phone frames** (Slides 3–6) clip ~20 px off the bottom (slicing the footer or colliding the home indicator with `"Back"`); Slide 7 (and tightly Slide 1) door-plate screws stamp over first/last letters; Slide 4 yellow tags touch phone bezels and the pangolin pair touches the `x=1920` edge. |
| **3. Headlines (widows / busy bg / sun)** | **FAIL** | Slide 8 has a single-word widow (`outcomes.` alone on line 2, grazing the treetop); Slide 9 cream line 2 washes out on pale lavender clouds. Sun stays clear of all headlines across Slides 0–10. |
| **4. Phone frames & screen utility** | **FAIL** | Every app screenshot is inside a `.phone` frame and **zero titles are covered by the Dynamic Island** (good). However, `.screen.ins` clips the bottom of every screen, Slide 6 has a cream/grey status-band mismatch, and Slides 3 (right), 4 (both), and 6 (duplicate screens) render key UI copy at 7–10 px (unreadable at 8 m). |
| **5. Visual balance / crowding** | **WARN** | Slide 9 packs 6 papers + loose badge + sprites tightly; Slide 11 tiles 6 & 7 drop titles to the card bottom, leaving awkward mid-card voids; Slide 4 right pangolins float high (`--b: 120px`) in a cramped gutter. |
| **6. Slide 5 honesty labels** | **PASS** | Both `"Dramatised demo"` (28 px bold, `#2B2350` on `#F2C94C`, 9.07:1) and `"Fictional example:"` (36 px bold, `#2B2350` on `#FFFFFF`, 13.3:1) are present and clearly legible at 8 m. Minor spacing polish suggested above the phone bezel. |
| **7. Slide 10 QR (≥ 420 px, contrast, quiet zone)** | **PARTIAL** | `<img>` is `480×480 px`, contrast is `21:1` (`#000` on `#FFF`), quiet zone is intact (`82 px` / 6.3 modules L/R/B; `57 px` / 4.4 modules below top pin). **However**, because `qr.svg` (`viewBox="0 0 37 37"`) bakes in a 4-module white margin AND `.qrcard` adds `30 px` padding, the **actual black QR matrix is only `376×376 px` (< 420 px)**. No fallback URL/label for PDF readers. |

---

## Cross-Deck Root Cause: Phone Screen Bottom Clipping (Slides 3, 4, 5, 6)

In `/Users/speedpowermac/Documents/projects/CODE_MAIN/personal/plus-one/pitch/final/src/base.css:113-115` and `src/theme.css:63-64`:
- Every raw app capture (`src/assets/screens/*.png`) is `720×1558` (aspect ratio `0.462`, already matching `.phone`'s `9 / 19.5 = 0.4615`).
- `.phone > .screen.ins` adds `padding-top: calc(var(--w) * .15)` (`42–45 px`) while `.screen.ins > img` keeps `width: 100%; height: auto` inside `height: 100%; overflow: hidden`.
- Math per phone size:
  - `--w: 300px` (Slides 3, 5): inner `279×629 px`, `pad-top 45 px`, scaled image `279×603.7 px` → **clips `19.7 px` (`~51 px` of source)** at bottom.
  - `--w: 290px` (Slide 4): inner `269.7×608 px`, `pad-top 43.5 px`, scaled image `269.7×583.6 px` → **clips `19.1 px` (`~51 px` of source)** at bottom.
  - `--w: 280px` (Slide 6): inner `260.4×587.1 px`, `pad-top 42 px`, scaled image `260.4×563.5 px` → **clips `18.4 px` (`~51 px` of source)** at bottom.
- **Result**: On Slides 3–5, the bottom progress dots and `"talk to a person now"` urgent-help link are sliced horizontally in half right behind the bezel/home indicator. On Slide 6, the `"Back"` button is pushed right behind `.phone::after`, so the black home-indicator bar slashes straight across `"Back"`.
- **Global fix**: In `src/theme.css:63-64`, make `.phone > .screen.ins` a flex column (`display: flex; flex-direction: column; padding: calc(var(--w) * .15) 0 calc(var(--w) * .06);`) and set `.phone > .screen.ins > img { flex: 1; min-height: 0; width: 100%; height: 100%; object-fit: contain; object-position: top; }` (and match `--sbg` per screen). Alternatively, re-capture app screenshots with top/bottom iOS safe-area padding baked in and remove `padding-top` on `.screen.ins`.

---

## Slide-by-Slide Findings

### Slide 0 — Intro (`out/00.png` · `src/slides/00-intro.html`)
- **Overall**: Clean, high-contrast title frame (`Plus-One` at 132 px Titan One, ~13:1 contrast). Sun sits clear in upper right; doorway, tubes, and bell are cleanly framed.
- **[NICE] `"CAN TAHAN"` plate text on Pango slightly below 22 px** (`src/assets/pango-armoured.svg:104`, `src/slides/00-intro.html:52`): At `width: 330px` on a `280×280` viewBox, `font-size="18"` renders at `~21.2 px`. High contrast (`#FFF8EC` on `#4A4F63`) so legible as an illustration detail, though enlarging `.pgw` slightly to `360px` brings it to `~23 px`.

### Slide 1 — Problem (`out/01.png` · `src/slides/01-problem.html`)
- **Overall**: Strong visual hierarchy; headline (`96 px`, CR `8.4–11.3:1`), orange marker loop on `alone`, struck draft bubble (`32 px`, CR `5.52:1`), `35.1%` hero stat (`180 px`), and bottom-right `Plus-One:` plate (`34 px`) read well.
- **[SHOULD] Corner screws graze the `F` and `r` of `"Form teacher"`** (`src/slides/01-problem.html:15`, `src/theme.css:36-38`): `#s1 .dplate` reduces horizontal padding to `padding: 8px 18px`, while `.plate::before` places screw circles from `10 px` to `16 px` inside each edge, leaving only `2 px` clearance so the screws visually touch the letters.
  - **Fix**: Increase `#s1 .dplate` horizontal padding to `padding: 8px 26px` (and nudge `left: 706px` to keep it centred over the door).
- **[SHOULD] Citation `.cap` sits right on the 22 px floor** (`src/theme.css:31`): `"940 students aged 14–18 · Pang et al. 2017"` is `22 px` (`#4E4772` on `#FFE1CF`, CR `6.86:1`). Readable close up, borderline at 8 m.
  - **Fix**: Raise `.np .cap` in `src/theme.css:31` from `22px` to `24px`.

### Slide 2 — Needs Assessment (`out/02.png` · `src/slides/02-need.html`)
- **Overall**: Clean two-line headline (`96 px`, CR `8.5–10.5:1`), clear corkboard grouping and barrier chips (`28 px`).
- **[MUST] Card 3 (`86.9%`) 10×10 dot matrix overflows the right paper border** (`src/slides/02-need.html:22-27`, `out/02.png` right card): `#s2 .n3` is `430 px` wide (`378 px` inner width after `26 px` side padding), while `#s2 .n2` (`70%`, the shortest number!) was given `520 px`. Because `86.9%` at `84 px` Titan One + `12 px` gap + `127 px` dot grid exceeds `378 px`, the rightmost column of purple dots punches `~8 px` outside the card's ink border (max dot `x = 1542` vs nominal card right edge `1534`).
  - **Fix**: Rebalance card widths across the `1480 px` corkboard (e.g., `#s2 .n1 { left: 26px; width: 465px }`, `#s2 .n2 { left: 512px; width: 456px }`, `#s2 .n3 { left: 989px; width: 465px }`) or reduce `#s2 .np .big` to `76px` and `#s2 .dots` to `repeat(10, 9px); gap: 2px`.
- **[SHOULD] Card 1 citation (`Beyond the Label FY2025 · as reported`) is tight against the right border and at 22 px** (`src/slides/02-need.html:7`, `src/theme.css:31`): `white-space: nowrap` at `22 px` nearly touches the right border of `n1`, and `#s2 .ccap` (`NUS FASS 2024 · Gulliver et al. 2010`) is also `22 px`.
  - **Fix**: Widening `n1` to `465 px` (above) gives breathing room; bump `.np .cap` and `#s2 .ccap` to `24px` (or shorten to `Beyond the Label FY2025`).
- **[NICE] Pango `"CAN TAHAN"` text renders at ~19.3 px** (`src/slides/02-need.html:36`, `--pw: 300px`): Decorative carry-over from Slides 0–1; acceptable, no action required unless enlarging Pango.

### Slide 3 — The Idea (`out/03.png` · `src/slides/03-idea.html`)
- **Overall**: Clean single-line headline (`96 px`, CR `8.8–10.0:1`) and huge legible center chat bubble (`44 px`).
- **[MUST] Both phone screens clip ~20 px off the bottom** (`src/theme.css:63-64`, `src/slides/03-idea.html:8,13`): On both `02-build-pass.png` (left) and `04-friend-card.png` (right), the bottom navigation dots and `"talk to a person now"` footer are sliced in half under the home indicator.
  - **Fix**: Apply the global `.screen.ins` `object-fit: contain` / safe-area fix described above.
- **[MUST] Right phone (`Your 3 wingman moves`) renders the three moves at ~8–9 px — unreadable at 8 m** (`src/slides/03-idea.html:13`, `--w: 300px`, scale `0.388×`): While the left phone's message is pulled out into the giant `44 px` center bubble, the friend's three wingman moves (`1 Sit beside or walk to the door`, `2 Don't peek or quiz`, `3 Mark the win, then kopi`) and `I can come / I can't today` buttons exist *only* inside the `300 px` phone at ~8–9 px (heading ~16 px). From 8 m, the right phone reads mostly as decoration and judges miss the friend's moves.
  - **Fix**: Either add a crisp lavender pinned note / callout under the chat bubble (in the open `y=550..740` zone) listing the 3 moves at `28–30 px`, OR enlarge both phones to `--w: 340px` and pair the right phone with a concise 3-move callout chip.
- **[SHOULD] White text on terracotta `#E0703A` `"You"` badge has borderline 3.21:1 contrast** (`src/theme.css:68`): Passes WCAG AA Large Text (3.0:1) at `28 px` bold, but can feel soft on a bright projector.
  - **Fix**: Darken `.owner` background slightly to `#C95622` (contrast `4.52:1`) or switch text to dark `#2B2350` on warm peach/butter if higher contrast is wanted.
- **[NICE] Pango's head covers `"HAN"` on the `"CAN TAHAN"` plate in `pango-wingman.svg`** (`src/assets/pango-wingman.svg:17`): Text renders at `~16.8 px` and reads `"CAN TA…"`. Shift the plate group slightly up-left in `pango-wingman.svg` if reusing it prominently.

### Slide 4 — Demo Flow (`out/04.png` · `src/slides/04-flow.html`)
- **Overall**: Clean two-line headline (`96 px`, CR `8.5–9.5:1`) and strong center boundary paper (`34 px` chips).
- **[MUST] Both phone screens clip ~20 px off the bottom** (`src/theme.css:63-64`, `src/slides/04-flow.html:7,18`): Both `01-choose-step.png` and `03-pass-sent.png` slice the bottom progress bar and `"talk to a person now"` footer right under the home indicator.
  - **Fix**: Apply the global `.screen.ins` fit fix.
- **[MUST] Both phones at `--w: 290px` render internal copy at 7–10 px (unreadable at 8 m), and bottom tags collide with phone bezels** (`src/slides/04-flow.html:7,18,25-28`):
  - Scale is `0.375×`: on the left phone (`01-choose-step.png`), the 6 ladder steps render at `~9 px` and `"How awkward will asking feel? [Fictional example] 8/10"` renders at `~7–8 px`. On the right phone (`03-pass-sent.png`), ~70% of the screen is empty cream space around a `~9 px` `"Sent. Their reply comes in your chat."` box — visually decorative from 8 m.
  - Furthermore, the phones end at `top 330 + height 628 + 8px bezel = 966 px`, while `#s4 .tag` (`Pick a step`, `Send it yourself`) starts at `top: 960 px`, so the yellow tags overlap/fuse into the bottom bezels of both phones.
  - **Fix**: Move `.p1` and `.p3` up to `top: 295px` and increase `--w: 310px` (or pull `"Pick a step"` and `"Send it yourself"` down to `top: 982px` with `top: 300px` phones for a clean `20+ px` gap). For the right phone, swap in a denser WhatsApp/Telegram share-sheet or `"Pass sent"` callout bubble (`≥ 26 px`) so step 3 isn't mostly blank cream space at 8 m.
- **[SHOULD] Pango + friend sprite touches the right frame edge and floats awkwardly high** (`src/slides/04-flow.html:20,35`): `--x: 1640px; --pw: 280px` reaches `x = 1920 px` (lavender tail literally touches the right frame border), `--b: 120px` suspends them far above the floor line used on all other slides (`--b: 20–44px`), and `"CAN TAHAN"` shrinks to `11.2 px` half-hidden behind Pango's head.
  - **Fix**: Shift the three flow columns slightly left (e.g., `p1: 90px`, `bnd: 510px`, `p3: 1220px`) to open a clean `360 px` right margin, lower `.pg` to `--b: 36px; --x: 1580px; --pw: 300px`, or omit the duplicate sprite on this crowded diagram slide.
- **[NICE] White text on `#E0703A` selected boundary chips** (`src/slides/04-flow.html:34`, `34 px` bold): `3.21:1` contrast (passes AA Large Text; darkening to `#C95622` boosts to `4.52:1`).

### Slide 5 — Demo Moment (`out/05.png` · `src/slides/05-moment.html`)
- **Overall**: Strong, uncluttered storytelling slide. Headline (`96 px`, CR `8.6–9.5:1`), pangolin pair + dropped `CAN TAHAN` plate (`26.4 px`, legible), and hero `8 → 3` card (`200 px`) work together cleanly.
- **Honesty labels audit (Criterion #6) — PASS**:
  - `"Dramatised demo"` (`src/slides/05-moment.html:22,55`): Present above the phone (`28 px` bold, `#2B2350` on `#F2C94C`, `9.07:1` contrast) — clearly readable at 8 m.
  - `"Fictional example:"` (`src/slides/05-moment.html:19,46`): Present on the white hero card (`36 px` bold, `#2B2350` on `#FFFFFF`, `13.3:1` contrast) — unmistakable at 8 m.
- **[MUST] Phone screen (`07-clang.png`) clips ~20 px off the bottom** (`src/theme.css:63-64`, `src/slides/05-moment.html:23`): Same `.screen.ins` overflow slices the step dots and `"talk to a person now"` footer link in half behind the home indicator.
  - **Fix**: Apply the global `.screen.ins` fit fix.
- **[SHOULD] `"Dramatised demo"` tag sits very tight (~2–4 px) against the phone's top-right bezel** (`src/slides/05-moment.html:54-55`): At `top: 262px` with `-2deg` rotation above a phone whose outer bezel starts at `312 px`, the right corner nearly touches the phone frame (with the sun peeking behind its right edge).
  - **Fix**: Move `#s5 .tag.dd` up to `top: 244px; left: 1510px` for a crisp ~16 px gap.
- **[NICE] Internal phone UI (`Guessed 8/10 / Actual 3/10` and `1–10` grid) renders at ~7–9 px**: Acceptable here because the giant `Fictional example: 8 → 3` card carries the data legibly at 8 m; the phone serves as real-app proof.

### Slide 6 — Safety & Privacy (`out/06.png` · `src/slides/06-safety.html`)
- **Overall**: Clear two-line headline (`96 px`, CR `8.5–10.3:1`), large readable helpline plates on the left (`36 px` / `28 px`), calm grey Pango, and readable privacy card (`30 px`).
- **[MUST] Both phone frames have home indicator slashing through `"Back"` AND mismatched cream status stripes** (`src/slides/06-safety.html:15,17`, `src/theme.css:63`):
  1. `.screen.ins` `padding-top: 42px` pushes `10-safety-sheet.png` down so `.phone::after` cuts directly across the middle of the `"Back"` button on both phones.
  2. `10-safety-sheet.png` has a cool grey-lavender background (`#F3F4F9`), whereas `.screen.ins` defaults to warm cream (`--sbg: #FFF8EC`), creating a visible yellow-cream stripe across the top of both grey screens behind the Dynamic Island.
  - **Fix**: Set `style="--sbg:#F3F4F9"` (exact sampled top pixel of `10-safety-sheet.png`) on both `.screen.ins` divs AND apply the global `.screen.ins` `object-fit: contain` fix (or reduce top padding since `10-safety-sheet.png` already has generous top whitespace above the pangolin).
- **[SHOULD] Two identical `280 px` screenshots render helpline rows at ~7–8 px and repeat the exact same image** (`src/slides/06-safety.html:15,17`): At `0.362×` scale, internal rows are unreadable at 8 m, ~45% of each phone is blank space, and showing the exact same PNG twice makes the second phone look decorative.
  - **Fix**: Keep the two phones to reinforce *"on both phones"*, but differentiate the friend's phone (e.g., show the `"Need urgent help now?"` entry link at top of `04-friend-card.png` tapping into the safety sheet, or tint the friend's safety sheet subtly lavender `#EDEBFA`) and slightly enlarge both phones (`--w: 295px`, spacing tightened slightly).
- **[NICE] Wrapping bullet alignment on mint privacy card** (`src/slides/06-safety.html:13,29`): `"friends' messages never"` / `"reach AI"` wraps line 2 directly under the bullet dot instead of hanging-indenting.
  - **Fix**: Style `#s6 .priv span { padding-left: 28px; position: relative }` with `::before { position: absolute; left: 0; top: 10px }` for a clean hanging indent.
- **[NICE] Contrast on top of red `995` plate** (`src/slides/06-safety.html:27`): `#FFF8EC` on `#E25646` (top gradient stop) is `3.52:1` (passes WCAG AA Large Text at 36/28 px bold; darkening top stop to `#D24335` lifts it to `4.5:1+`).

### Slide 7 — Services Are the Door (`out/07.png` · `src/slides/07-doors.html`)
- **Overall**: Clean two-line headline (`96 px`, CR `7.0–9.7:1`), clear corridor metaphor with paired footprints.
- **[MUST] Corner screws overlap the first and last letters of ALL FIVE door plates** (`src/slides/07-doors.html:22`, `src/theme.css:36-38`, `out/07.png`): `#s7 .d .plate` sets `padding: 9px 16px` and `font-size: 24px`, while `.plate::before` draws grey screw dots from `10 px` to `16 px` inside each side. On every plate (`Form teacher`, `School counsellor`, `mindline`, `CHAT`, `Parent`), the grey dots sit directly on top of the first and last characters!
  - **Fix**: Increase horizontal padding to `padding: 10px 26px` (or `28px`) and bump `font-size: 26px` (widening `#s7 .doors` slightly to `left: 440px; width: 1440px` so `School counsellor` fits comfortably without colliding with neighbours).
- **[MUST] Bottom caption punchline (`Plus-One lets you ask.`) has 2.82:1 contrast on speckled terrazzo** (`src/slides/07-doors.html:15,29-30`, `out/07.png`): `#s7 .credit` has transparent background (`rgba(255,248,236,.0)`) directly over the dotted tan terrazzo floor (`#DBBDA6`). While `#2B2350` body text holds `8.12:1`, the terracotta bold punchline `#B8501F` drops to **`2.82:1`** (fails WCAG AA even for large text) and competes with orange/lavender floor speckles.
  - **Fix**: Put `#s7 .credit` on a solid pill/strip matching Slide 1's `.answer.plate` (`background: #2B2350; color: #FFF8EC; b { color: #FFC79F }`) or an opaque cream paper strip (`background: #FFF8EC; border: 3px solid var(--ink); border-radius: 12px; padding: 10px 22px; b { color: #B84214 }` → CR `5.8:1`).
- **[NICE] Ceiling fans sit directly behind `School counsellor` and `Parent` plates**: Purely decorative background overlap; nudging the panorama stop `School.STOPS[7]` by ~60–80 px or keeping opaque plates with wider padding reduces visual clutter behind the labels.

### Slide 8 — Outcomes (`out/08.png` · `src/slides/08-outcomes.html`)
- **Overall**: Clear three-card layout (`44 px` titles, `32 px` subtitles, high contrast `> 10:1` on pastel papers, bold bottom pictograms).
- **[MUST] Headline widow — `"outcomes."` sits alone on line 2** (`src/slides/08-outcomes.html:6,21`, `out/08.png`): `One pass, built for all three` / `outcomes.` leaves a glaring single-word widow on line 2, and its baseline grazes the top of the green bush peeking over the parapet.
  - **Fix**: Either tighten `#s8 h2` to `font-size: 80px` (or tighten copy to `"One pass for all three outcomes."` at `88px`) so it sits cleanly on **one single line** well above the bush, OR add an explicit balanced two-line break (`One pass, built for<span class="l2">all three outcomes.</span>`).
- **[SHOULD] Circled Unicode numerals `③`, `①`, `②` look pinched with `-webkit-text-stroke: 2px`** (`src/slides/08-outcomes.html:7,12,14,24`): Applying a `2 px` ink stroke to Titan One's thin Unicode enclosed circles creates cramped double-rings compared to the crisp CSS circle badges `1 2 3` on card 2.
  - **Fix**: Replace Unicode `③ ① ②` with clean CSS circle badges matching `#s8 .moves i` (e.g., `width: 56px; height: 56px; border-radius: 50%; background: var(--terra); color: #FFF8EC; border: 3px solid var(--ink); font: 400 34px/1 var(--d)`).
- **[NICE] Single-word wrap on Card 2 subtitle** (`src/slides/08-outcomes.html:12`): `"the friend gets three"` / `"moves"` wraps one word while Cards 1 and 3 stay single-line. Shortening to `"friend gets three moves"` or `"three moves for your friend"` aligns all three cards cleanly.

### Slide 9 — Pilot & Feasibility (`out/09.png` · `src/slides/09-pilot.html`)
- **Overall**: Card typography itself is large and high contrast (`52–72 px` headings, `30 px` body, `> 10:1` on pastel papers).
- **[MUST] Cream headline line 2 (`steps taken, not downloads.`) washes out against bright pale-lavender clouds** (`src/slides/09-pilot.html:6,20`, `out/09.png`): `#s9 h2` uses cream `#FFF8EC` with only `text-shadow: 0 3px 0 rgba(43,35,80,.35)`. While line 1 over `#8D689A` has `4.34:1` contrast, line 2 sits directly across a pale hazy cloud band (`#B295B8`–`#DACBDB`), dropping contrast to **`2.33–2.79:1`** across the line and as low as **`1.47:1`** on the bright cloud puffs behind `"steps"` and `"downloads."` — guaranteed to wash out on a projector at 8 m.
  - **Fix**: Add a crisp dark ink outline + stronger offset shadow to `#s9 h2` (`-webkit-text-stroke: 3px var(--ink); paint-order: stroke fill; text-shadow: 4px 6px 0 rgba(43,35,80,.55);`) AND/OR add a subtle top purple sky gradient scrim (`linear-gradient(180deg, rgba(43,35,80,.48) 0%, rgba(43,35,80,.28) 260px, transparent 350px)`) behind the headline zone.
- **[SHOULD] Crowded lower half & misaligned `"planning estimates"` badge** (`src/slides/09-pilot.html:11-14,27-33`): Six cards + loose badge + pangolins pack the canteen wall densely, and `#s9 .est` (`planning estimates`, `left: 120px; top: 886px`) sits solely under `≤ S$400`, visually detaching it from `S$0.15` beside it.
  - **Fix**: Centre `"planning estimates"` beneath both cost cards (e.g., `left: 345px; top: 882px`, or span it as a shared subtitle bar across `c1` and `c2`), and tighten vertical spacing slightly (`w1–w3` at `top: 340px`, `c1/c2/inv` at `top: 615px`) for breathing room above the floor.
- **[NICE] Clothesline wire ends abruptly past Card 3** (`src/slides/09-pilot.html:7,21`): The `1720 px` SVG string protrudes ~30 px past the right edge of `Day 7` (`x = 1790..1820`) into empty air and clips behind the top-left corner of `Week 1`. Trim the path endpoints to start/end at the outer pins (`x = 360` to `x = 1540`) or anchor them cleanly to the frame edges (`left: 0; width: 1920px`).

### Slide 10 — Close & QR (`out/10.png` · `src/slides/10-close.html`)
- **Overall**: Warm, memorable closing slide (`86 px` headline, `40 px` plate, crisp Milo toast illustration with `28.9 px` cracked `CAN TAHAN` text).
- **[MUST] Scannable QR dark-module matrix is only 376×376 px (< 420 px)** (`src/slides/10-close.html:17-19`, `src/assets/qr.svg:1`, `out/10.png`):
  - **Measurements on `out/10.png`**: `#s10 .qrcard img` is `480×480 px` inside a `540×540 px` white card interior (`30 px` padding each side). Contrast is `21:1` (`#000000` on `#FFFFFF`). Quiet zone is `82 px` (`6.3` modules) on Left/Right/Bottom and `57 px` (`4.4` modules) below the orange magnet pin (`y = 319` to QR top `y = 376`).
  - **Issue**: Because `qr.svg` (`viewBox="0 0 37 37"`) already includes a 4-module white border (`29×29` active black modules out of `37`), the dark QR square itself renders at only `29/37 × 480 = 376×376 px` (`13.0 px/module`), falling `44 px` short of `420 px` while wasting `30 px` of redundant outer card padding.
  - **Fix**: Change `#s10 .qrcard` to `padding: 12px` (or `10px`) and `#s10 .qrcard img` to `width: 540px; height: 540px` (and raise the magnet pin slightly to `top: -22px`). This keeps the card's outer footprint virtually identical while enlarging the **actual black QR matrix to `423×423 px` (≥ 420 px)** and keeping a full `~70 px` (`4.8`-module) quiet zone (`~52 px` / `3.6–4.0` modules below the pin — or `padding-top: 22px` to keep ≥ 4.2 modules below the pin!).
- **[SHOULD] No printed URL or `"Scan to try"` caption on/under the QR card for PDF readers** (`src/slides/10-close.html:7`): Judges reading `out/deck.pdf` on a laptop cannot click a raw QR image and don't see what URL it opens.
  - **Fix**: Add a clean `24 px` dark-ink caption/URL pill directly underneath `#s10 .qrcard` (outside the white quiet zone, e.g., `top: 862px; left: 1240px; width: 564px; text-align: center`) showing `"Scan to try · plus-one…"` or a short memorable link.
- **[NICE] Headline soft cloud band under baseline** (`src/slides/10-close.html:20`): Contrast is `3.85–5.99:1` across the letters (passes AA Large Text), dipping to `3.24:1` over the cloud edge just beneath. Adding the same crisp dark ink outline/shadow recommended for Slide 9 (`-webkit-text-stroke: 2.5px var(--ink); paint-order: stroke fill;`) makes the closing headline pop harder at 8 m.

### Slide 11 — Appendix (`out/11.png` · `src/slides/11-appendix.html`)
- **Overall**: Clean dark indigo backdrop (`CR 6.23:1` for `Appendix`), large `44 px` tile headings and `26 px` subtitles (`CR 6.8–8.0:1`). Hidden interactive `.acard` panels (`30 px` bullets, `26–32 px` SVG diagrams) fit cleanly within their SVG boxes.
- **[SHOULD] Tiles 6 (`Why not just text?`) and 7 (`Friend says no`) drop their titles to the bottom edge, breaking grid alignment** (`src/slides/11-appendix.html:11-12`, `src/base.css:171`, `out/11.png`): Because `.tile-q` uses `justify-content: space-between` and Tiles 6 & 7 have no subtitle `<span>`, their `<b>` headings sink to the bottom edge with a big awkward blank void in the middle of each card.
  - **Fix**: Add short subtitles to Tile 6 (`<span>boundary + three moves</span>`) and Tile 7 (`<span>no explanation needed</span>`), or change `#s11 .tile-q` to `justify-content: flex-start; gap: 18px;` so all 9 card headings align horizontally across each row.
- **[SHOULD] Interactive `.acard` content is completely hidden in PDF export** (`src/base.css:177`): `html.print .appendix .acard { display: none }` means PDF judges only see the 9 index headings on Slide 11 and cannot read the full citations, safety-gate test counts, pilot design, or live URL.
  - **Fix**: If judges also review the PDF, render the 9 `.acard` panels as printable appendix pages after Slide 11 (or include a compact sources footer on Slide 11 print view).
- **[NICE] Tile number badges `.k` sit at the 22 px floor** (`src/base.css:172`): Increase `.appendix .tile-q .k` to `24px` (`width: 40px; height: 40px`) for effortless 8 m scanning.

### Contact Sheet (`out/sheet.png`)
- **Overall**: Strong afternoon-to-dusk visual narrative arc; every slide has one distinct focal silhouette. Even at thumbnail scale, the top 4 defects immediately stand out: Slide 2 card 3 dot overflow, Slide 8 headline widow, Slide 9 washed-out cream headline line 2, and Slide 11 sunken titles on tiles 6–7.

---

## Prioritised MUST List (Judge Would Miss or Misread)

1. **Slide 2** · Card 3 (`86.9%`) 10×10 purple dot grid overflows `~8 px` past the right card border · Rebalance card widths (`n1: 465px, n2: 456px, n3: 465px`) or shrink `.big` to `76px` / dots to `9px`.
2. **Slides 3, 4, 5** · `.phone > .screen.ins` clips `~20 px` off the bottom of all 5 app screens, slicing step dots and `"talk to a person now"` in half · Make `.screen.ins` flex-column with `object-fit: contain; object-position: top` (or re-capture screens with safe-area padding).
3. **Slide 3** · Right phone (`--w: 300px`) renders the 3 wingman moves at `~8–9 px` (illegible at 8 m) with no large callout · Pull the 3 wingman moves into a `28–30 px` lavender callout card or enlarge phones + add a legible summary.
4. **Slide 4** · Both `290 px` phones render UI text at `7–10 px` (right phone is ~70% blank cream); bottom yellow tags (`top: 960px`) collide with phone bezels (`966 px`) · Raise phones to `top: 295px`, lower tags to `top: 982px`, and pair step 3 with a legible `≥ 26 px` share/sent callout.
5. **Slide 6** · Home indicator bar slashes straight across `"Back"` on both safety-sheet phones AND warm cream `--sbg` clashes with cool-grey `#F3F4F9` screens · Apply the `.screen.ins` fit fix and set `style="--sbg:#F3F4F9"` on both `.screen.ins` containers.
6. **Slide 7** · Corner screw dots overlap the first and last letters of all 5 door plates (`padding: 9px 16px` vs screws at `10–16 px`) · Increase `#s7 .d .plate` to `padding: 10px 26px; font-size: 26px` and widen `.doors` to `1440 px`.
7. **Slide 7** · Bottom punchline `"Plus-One lets you ask."` (`#B8501F` on transparent bg over tan terrazzo) drops to `2.82:1` contrast and gets lost in speckles · Place `#s7 .credit` inside a solid dark `.plate` or opaque `#FFF8EC` bordered strip (`≥ 5.8:1` contrast).
8. **Slide 8** · Headline widow leaves `"outcomes."` alone on line 2, grazing the treetop · Fit on one line (`font-size: 80px` or `"One pass for all three outcomes."`) or add a balanced `<span class="l2">` break.
9. **Slide 9** · Cream headline line 2 (`steps taken, not downloads.`) drops to `1.47–2.79:1` contrast over pale lavender clouds · Add `-webkit-text-stroke: 3px var(--ink); paint-order: stroke fill; text-shadow: 4px 6px 0 rgba(43,35,80,.55)` and/or a subtle dark top sky scrim.
10. **Slide 10** · Scannable QR black matrix is only `376×376 px` (`< 420 px`) because `qr.svg` already has a 4-module margin inside `480 px` plus `30 px` redundant card padding · Set `#s10 .qrcard` `padding: 22px 12px 12px`, `img` to `540×540 px`, and pin `top: -22px` → `423×423 px` black matrix with intact `≥ 4`-module quiet zone.
