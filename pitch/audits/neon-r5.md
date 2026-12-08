# Neon R5 Audit — Plus-One Pitch Deck & Script

- **Scope:** Read-only audit of `pitch/final/out/deck.pdf` (21 pages, 3.32 MB, 1920×1080 raster + 2 PDF URI links on page 11), `pitch/final/out/00.png`–`20.png`, `pitch/final/out/sheet.png`, `pitch/final/src/slides/*.html`, `pitch/final/src/theme.css`, `pitch/final/src/base.css`, and `pitch/script.txt`.
- **References checked:** `pitch/BRIEF.md`, `pitch/script.txt`, `pitch/faq.txt`, `docs/brief/research/stats-round2.md`, `docs/brief/research/organiser-refs.md`, `docs/brief/anchors-verified.md`, `docs/brief/PACK.md`, `docs/brief/SPEC.md`, `docs/LOOP.md`.
- **Lint & PDF sanity:** `pitch/final/out/lint.txt` is `clean`; `deck.pdf` is **21 pages**, **3.32 MB** (≤ 5 MB), 1920×1080 per page; page 11 (`10.png`) has 2 valid `/URI` annotations to `https://plus-one.54-251-104-130.sslip.io/`; obsolete crisis number **`6389 2222` does not appear anywhere** (0 hits across all slides, appendix pages, notes, and phone screenshots).

---

## Check 1 · Visual, Typography, Spelling & Layout (Pages 1–21)

- **Typos & British/Singapore spelling:** Clean across all 21 pages (`programme`, `counsellor`, `Dramatised`, `enrolled`, `kopi`, `tahan`, `Milos`, `S$400`, `S$0.15`). Zero US-spelling slips.
- **Font sizes (< 22 px check):** All authored CSS text across slides and appendix pages is **≥ 22 px** (`22 px` floor on `.np .cap` and `#s2 .ccap`; appendix `.dg text.sm` renders at **26.8 px**, `.dg text` at **33.0 px**, appendix bullets at **36 px**, Slide 5 SVG `CAN TAHAN` text at **26.4 px**). The `< 22 px` rules in `base.css` (`13–20 px`) apply only to `.nav` and `#notes` (hidden in print). Note that raster text *inside* the embedded phone screenshots (`03.png`–`06.png`) is ~7–14 px; key lines are pulled out onto large callouts on Slides 3, 5, and 6, while Slide 4's ladder rungs and `"Fictional example 8/10"` remain inside phone 1 (`01-choose-step.png`).
- **Low contrast:**
  - **[MUST] Page 6 (Slide 5, `05.png`, `05-moment.html:50`):** Struck-through **`8`** (`#A7A3B8` on `#FFFFFF`) is **2.45:1** — below WCAG AA's 3.0:1 minimum even for large display text.
  - **[SHOULD] Pages 4, 5, 7, 9 (Slides 3, 4, 6, 8):** White `#FFFFFF` on `--terra` (`#E0703A`) — `"You"` badges and terracotta chips — is **3.21:1** (passes WCAG AA Large ≥ 3.0:1, fails 4.5:1; can wash out on bright projectors).
  - **[NICE] Page 7 (Slide 6, `06.png`):** `#FFF8EC` on the red `995 emergency` plate gradient averages **4.06:1** (passes AA Large ≥ 3.0:1).
- **Clipping / overlap:**
  - **[MUST] Page 2 (Slide 1, `01.png`, `01-problem.html:15`):** `#s1 .dplate` (`Form teacher`) sets `padding: 8px 18px`, while `.plate::before` draws 12 px screw dots at `10–22 px` from each edge — the screws touch/overlap the `"F"` and `"r"`.
  - **[MUST] Page 4 (Slide 3, `03.png`, `03-idea.html:16`):** Pango's `"CAN TAHAN"` plate (`--x: 440px`, `--pw: 420px`) overlaps the bottom-right corner of the `"You"` phone bezel (`left: 150px, width: 300px`, `-3deg`).
  - **[NICE] Page 5 (Slide 4, `04.png`, `04-flow.html:30`):** `"Sent. Their reply comes in your chat. ✓✓"` sits ~20 px from the right edge (no text cut off, slightly tight), and the decorative mynah bird at bottom-right is slightly clipped by the 1920 px edge.
  - **[NICE] Page 8 (Slide 7, `07.png`):** Panorama ceiling-fan blades peek behind the bottom-right edge of the `"School counsellor"` and `"Parent"` plates. Footprints sit cleanly clear of the bottom credit plate.
- **Widows & punctuation:**
  - **[SHOULD] Page 13 (Appendix card 1, `12.png`, `11-appendix.html:20`):** Single-word widow **`"Supporters"`** on bullet 3 line 2; all 3 bullets omit trailing full stops (Cards 2–8 end every bullet with a full stop).
  - **[SHOULD] Page 17 (Appendix card 5, `16.png`, `11-appendix.html:40`):** `Plus-One` breaks across the hyphen at line 1 end (`Plus-` / `One`); use `Plus&#8209;One`.
  - Page 7 (Slide 6, `06.png`): Third bullet hanging indent is clean and wraps evenly (`friends' messages never` / `reach AI`).

---

## Check 2 · Appendix Pages 13–21 (`12.png`–`20.png`) vs `BRIEF.md` & Sources

| PDF Page | Card | Verdict | Findings vs `BRIEF.md` & research corpus |
|---|---|---|---|
| **13** (`12.png`) | 1 · Sources | **MUST** | `35.1%` (Pang et al. 2017, BMJ Open 7:e016432, Table 4, 2016 survey, n = 940 SG students, ages 14–18), `94.1%` (BtL FY2025, n = 2,087 programme participants, **secondary press**; primary report unavailable), `70%` (MOH 2026, NYMHS 2024), `Gulliver et al. 2010, BMC Psychiatry 10:113`, and `NYP counselling FAQ Q3; MindSG addiction guidance; NUS Peer Student Supporters` all match. **Missing:** `tables 8.4–8.5` (Table 8.5) and `residents` for `86.9%` NPHS 2025 (BRIEF C4); **missing `DOI 10.1080/29949769.2024.2442577`** for Chua & Lee 2024 (BRIEF C6; `organiser-refs.md:35` explicitly requires citing the DOI). |
| **14** (`13.png`) | 2 · Two-beat safety gate | **MUST** | Matches BRIEF C12 (`before any model call`; **`243 of 243`** safety and red-team tests pass; `6389 2222` absent). **Gap:** None of appendix pages 13–21 list the canonical **safety numbers (`995 / SOS 1767 / SOS CareText WhatsApp 9151 1767 / mindline 1771`, WhatsApp `+65 6669 1771`)**, nor explain what beat 1 (clear risk → human help) and beat 2 (ambiguous → calm check-in) do. Diagram draws a straight line `message — beat 1 — beat 2 — model` with no exit branch to human help. *(Info: `docs/LOOP.md:16` R3 now has 289 tests, while BRIEF C12 still says 243/243.)* |
| **15** (`14.png`) | 3 · What the pass carries | **OK / NICE** | Matches BRIEF C11 exactly (`no venue · no service · no reason · no names · no time`; no AI model, no accounts, no server database; friends' messages never go to a model). Could add the honest caveat that a friend can still forward chat or infer the destination (`PACK.md:57`). |
| **16** (`15.png`) | 4 · Where AI helps | **SHOULD** | Accurate against BRIEF C11–C13, nothing overstated. However, despite the title `Where AI helps`, it never states *what* optional AI helps with (two-turn first-line rehearsal, optional Mandarin/Malay/Tamil parent draft with English back-translation per `faq.txt:23`). |
| **17** (`16.png`) | 5 · Proposed pilot | **SHOULD** | Clearly marked **`Proposed pilot`**; matches BRIEF C14–C15 accurately. `Plus-One` breaks across line 1; `GHSQ` is unexpanded; proposed/unconfirmed hosts (`CCSS, poly/ITE wellness office, PAYM Sengkang East`, BRIEF C16) are absent from the appendix (present only on Slide 9). |
| **18** (`17.png`) | 6 · Why not just text? | **OK** | Matches `faq.txt` Q2; pilot clearly marked `proposed`. |
| **19** (`18.png`) | 7 · If the friend says no | **OK** | Matches `faq.txt` Q6 & `SPEC.md`; accurate and concise. |
| **20** (`19.png`) | 8 · Cost | **OK** | Clearly marked **`Planning estimates`** and **`quotes are pending`**; matches BRIEF C13 (`≤ S$400/year` core hosting + domain, 10,000-session scenario; `S$0.15` pocket card; optional model use & staff time budgeted separately). |
| **21** (`20.png`) | 9 · What we built | **OK / NICE** | Matches BRIEF C18 (`plus-one.54-251-104-130.sslip.io`) and `faq.txt` Q12. No PDF `/URI` link annotation on Page 21 (only on Page 11). |

---

## Check 3 · R5 Copy Changes on Slides 2, 5, 7, 8, 9, 10 vs `pitch/script.txt` & `BRIEF.md`

- **Slide 2 (`02-need.html` / `02.png`):** Matches `script.txt` and `BRIEF.md` C2–C4, C6–C7 with nothing overstated. Properly drops the funnel arrow and scopes all 3 populations (`programme participants`, `young people with symptoms` / `professional support`, `18–29s` / `informal support`). *Minor polish (NICE):* Card 2 `"young people with symptoms"` → `"young persons with mental-health symptoms"` (MOH 2026 / BRIEF C3); Card 3 `"friends, family, teachers"` → `"friends, family, teachers, others"` (NPHS 2025 / BRIEF C4).
- **Slide 5 (`05-moment.html` / `05.png`):** Matches `script.txt` and `BRIEF.md` C17 cleanly. Adding `"how awkward asking felt, out of 10"` directly under `8 → 3` on the `"Fictional example:"` paper resolves ambiguity; `"Dramatised demo"` tag sits above the phone. Nothing overstated. *(Note: `BRIEF.md:62` still lists two phones on Slide 5 because `FIX_R5.md` moved the friend-card lines to Slide 4 and left BRIEF updates to the lead.)*
- **Slide 7 (`07-doors.html` / `07.png`):** Matches `script.txt` cleanly with nothing overstated about Plus-One. *Two small gaps (SHOULD):* (1) Door plate says `mindline` instead of **`mindline 1771`** (`BRIEF.md:64`, `script.txt:28`); (2) Credit plate `"Today: friends are told to offer (NYP counselling FAQ · NUS peer supporters)."` slightly conflates NUS's peer-supporter training with NYP's "offer to accompany" FAQ advice (`script.txt` keeps them distinct), and omits **MindSG** (listed in `BRIEF.md:13,19` Must-say, though MindSG remains credited on Appendix Card 1).
- **Slide 8 (`08-outcomes.html` / `08.png`):** Matches `script.txt` order (`①` → `②` → `③`) and meaning cleanly. Changing the headline to **`One pass, built for all three outcomes.`** removes the earlier overclaim (`moves`). Nothing overstated.
- **Slide 9 (`09-pilot.html` / `09.png`):** Matches `script.txt` and `BRIEF.md` C13–C16 accurately. Clearly marked **`Our proposed pilot`**, **`planning estimates`**, and **`We'll invite:`** (unverified CCSS unit name dropped). Nothing overstated. *(Note: `script.txt` does not voice the three invited hosts; the slide displays them visually.)*
- **Slide 10 (`10-close.html` / `10.png`):** Matches `script.txt` and `BRIEF.md` C18 verbatim. `Live prototype · plus-one.54-251-104-130.sslip.io` sits cleanly under the QR at `28 px`, with clickable PDF link annotations on both QR and URL. Nothing overstated.

---

## Check 4 · Speaker Notes (`src/slides/*.html`) vs `pitch/script.txt`

- **Result: 0 diffs across all 11 spoken slides (`00-intro.html` through `10-close.html`).** Every `<aside class="notes"><b>Say</b>…` block is a byte-for-byte exact match to its section in `pitch/script.txt`.
- Non-spoken `<b>Do</b>` stage cues present in HTML notes (consistent with `script.txt`):
  - `04-flow.html`: `Presenting live: the Stage view can replace slides 4 and 5.`
  - `10-close.html`: `Leave this up for Q&A; the appendix is one key away (→).`
  - `11-appendix.html`: `Q&A only. Number keys open the papers; Esc closes.` (appendix, no spoken section).

---

## Check 5 · Script Timing (`pitch/script.txt` at ≤ 150 wpm)

Total spoken script: **648 words in 280 s (4:40) = 138.9 wpm overall** — fits inside 4:40–4:45 **only if cues are rebalanced**. Currently **2 slides exceed 150 wpm**, keeping cumulative pace **> 150 wpm from Slide 1 through Slide 7**:

| Slide | Window | Duration | Words | Max @ 150 wpm | Delta | Interval WPM | Cum. WPM | Status |
|---:|---|---:|---:|---:|---:|---:|---:|---|
| 0 | 0:00–0:08 | 8 s | 6 | 20.0 | −14.0 | 45.0 | 45.0 | OK *(note 2.3 s bell/door intro)* |
| **1** | **0:08–0:35** | **27 s** | **95** | **67.5** | **+27.5** | **211.1** | **173.1** | **FAIL (> 150 wpm)** *(even 0:00–0:35 combined = 173.1 wpm)* |
| 2 | 0:35–1:05 | 30 s | 68 | 75.0 | −7.0 | 136.0 | 156.0 | OK by whitespace *(80 spoken tokens w/ numbers & hyphens ≈ 160 wpm)* |
| 3 | 1:05–1:25 | 20 s | 49 | 50.0 | −1.0 | 147.0 | 153.9 | TIGHT (no pause margin) |
| **4** | **1:25–1:55** | **30 s** | **82** | **75.0** | **+7.0** | **164.0** | **156.5** | **FAIL (> 150 wpm)** |
| 5 | 1:55–2:15 | 20 s | 49 | 50.0 | −1.0 | 147.0 | 155.1 | TIGHT *(leaves < 1 s for CLANG beat)* |
| 6 | 2:15–2:40 | 25 s | 62 | 62.5 | −0.5 | 148.8 | 154.1 | TIGHT *(multi-digit numbers `995/1767/1771` + silence beat)* |
| 7 | 2:40–3:05 | 25 s | 55 | 62.5 | −7.5 | 132.0 | 151.1 | OK *(cumulative still > 150)* |
| 8 | 3:05–3:30 | 25 s | 48 | 62.5 | −14.5 | 115.2 | 146.9 | OK |
| 9 | 3:30–4:15 | 45 s | 101 | 112.5 | −11.5 | 134.7 | 144.7 | OK |
| 10 | 4:15–4:40 | 25 s | 33 | 62.5 | −29.5 | 79.2 | 138.9 | OK *(+29.5 w slack)* |

**Cause:** R5 added Pango/plate lines to Slide 1 (+27.5 w over) and moved friend-card lines from Slide 5 to Slide 4 (+7 w over) without shifting the "done by" cues. Re-allocating ~12–15 s from Slide 10 / Slide 8 into Slides 1 and 4 (and optionally trimming ~15 words from Slide 1) brings every slide safely ≤ 140 wpm.

---

## Ranked Findings (MUST / SHOULD / NICE)

### MUST
1. **Script timing > 150 wpm on Slide 1 (211.1 wpm, 95 w / 27 s) and Slide 4 (164.0 wpm, 82 w / 30 s)** (`pitch/script.txt`): rebalance "done by" cues across Slides 1–10 and/or trim ~15–20 words on Slide 1 and ~7 words on Slide 4 (then re-sync slide speaker notes).
2. **Appendix Card 1 missing required table number & DOI** (`11-appendix.html:20`, PDF p. 13): add `tables 8.4–8.5` (Table 8.5) and `residents` for NPHS 2025 `86.9%` (BRIEF C4), and add `DOI 10.1080/29949769.2024.2442577` for Chua & Lee 2024 (BRIEF C6; `organiser-refs.md:35`).
3. **Appendix Card 2 missing canonical safety numbers** (`11-appendix.html:22–25`, PDF p. 14): add a third bullet listing `995 (emergency) · SOS 1767 · SOS CareText WhatsApp 9151 1767 · mindline 1771 (WhatsApp +65 6669 1771)` and stating what beat 1 (clear risk → human help) and beat 2 (ambiguous → calm check-in) do.
4. **Slide 1 screw-dot overlap on `"Form teacher"` plate** (`01-problem.html:15`, PDF p. 2): increase `#s1 .dplate` horizontal padding from `18px` to `26–28px` so the corner screws clear `"F"` and `"r"`.
5. **Slide 3 Pango plate overlaps `"You"` phone bezel** (`03-idea.html:16`, PDF p. 4): shift `.pg` right (`--x: 475px`) or shrink `--pw` (`385px`) so Pango's `"CAN TAHAN"` plate does not cover the bottom-right corner of phone A.
6. **Slide 5 struck-through `"8"` contrast is 2.45:1 (< 3.0:1 WCAG AA large)** (`05-moment.html:50`, PDF p. 6): darken `#A7A3B8` to ~`#86819D` (≥ 3.7:1) so it stays legible on bright projectors.

### SHOULD
1. **Tight script windows on Slides 2, 3, 5, 6** (`pitch/script.txt`): 147–148.8 wpm on Slides 3/5/6 (and 80 spoken tokens on Slide 2) leave no room for Slide 5's CLANG beat or Slide 6's spoken helpline digits; solve alongside MUST #1 cue rebalance.
2. **Appendix Card 1 widow & punctuation** (`11-appendix.html:20`, PDF p. 13): eliminate the 1-word widow `"Supporters"` on bullet 3 and add trailing full stops to match Cards 2–8.
3. **Slide 6 mindline WhatsApp number** (`06-safety.html:10`, PDF p. 7): add `+65 6669 1771` (`anchors-verified.md:129`, `PACK.md:136`) so viewers do not assume `1771` itself is the WhatsApp number.
4. **Slide 7 door label & credit plate precision** (`07-doors.html:9,15`, PDF p. 8): change `mindline` door plate to `mindline 1771` (`BRIEF.md:64`, `script.txt:28`); clarify NUS peer supporters vs NYP's offer-to-accompany FAQ (and decide whether to restore MindSG from `BRIEF.md:13` Must-say).
5. **Appendix Card 4 & Card 2 clarity** (`11-appendix.html:23–25,32–35`, PDF pp. 14, 16): state on Card 4 *what* optional AI helps with (two-turn first-line rehearsal, optional Mandarin/Malay/Tamil parent draft); add a risk-exit branch on Card 2's diagram so it does not imply every message passes through to `model`.
6. **Appendix Card 5 wrap, acronym & hosts** (`11-appendix.html:40`, PDF p. 17): use `Plus&#8209;One` to stop line-1 hyphen breaking, expand `GHSQ`, and optionally list proposed/unconfirmed hosts (BRIEF C16).
7. **Terracotta white-text contrast (`3.21:1`)** (`theme.css`, Slides 3/4/6/8): darken chip/badge fill slightly (e.g. `#C85624`, 4.6:1) for stronger projector contrast.

### NICE
1. Add a PDF `/URI` link annotation for the URL bullet on Page 21 (Appendix Card 9) in `pitch/final/tools/pdf-links.mjs`.
2. Slide 2 Card 2 `"young people with symptoms"` → `"young persons with mental-health symptoms"`; Card 3 `"friends, family, teachers"` → `"friends, family, teachers, others"`.
3. Slide 3 `"Their 3 wingman moves"` → align `Wingman` capitalisation and `three` word style with Slide 8 / Cards 3 & 6.
4. Appendix Card 3 (`14.png`): add brief honest caveat that recipients can still forward chat or infer the destination (`PACK.md:57`).
5. Slide 4 (`04.png`): give the right-hand `"Sent."` bubble ~10–15 px more right margin and nudge the bottom-right mynah inside frame.
6. Slide 7 (`07.png`): trim or shift panorama fan blades peeking behind `"School counsellor"` and `"Parent"` plates.
7. Sync `BRIEF.md` C12 & Card 2 (`243/243`) if the team chooses to cite R3's updated `289` test count from `docs/LOOP.md:16`.

---

## MUST List (max 12 lines)
1. **Slide 1 timing (`pitch/script.txt`):** 95 words in 27 s (**211.1 wpm**, +27.5 w over) — rebalance cues / trim copy, then re-sync `01-problem.html` notes.
2. **Slide 4 timing (`pitch/script.txt`):** 82 words in 30 s (**164.0 wpm**, +7 w over; pushes cumulative pace > 150 wpm through Slide 7) — rebalance cues / trim copy and re-sync notes.
3. **Appendix Card 1 (`11-appendix.html:20`, p. 13):** Add NPHS 2025 `tables 8.4–8.5` (Table 8.5, residents) and Chua & Lee 2024 `DOI 10.1080/29949769.2024.2442577`.
4. **Appendix Card 2 (`11-appendix.html:22–25`, p. 14):** Add canonical urgent-help numbers (`995 / SOS 1767 / SOS CareText WhatsApp 9151 1767 / mindline 1771, WhatsApp +65 6669 1771`) and beat 1/2 roles.
5. **Slide 1 overlap (`01-problem.html:15`, p. 2):** Increase `#s1 .dplate` horizontal padding (`18px` → `26–28px`) so screw dots clear `"Form teacher"`.
6. **Slide 3 overlap (`03-idea.html:16`, p. 4):** Shift/resize `.pg` (`--x: 475px` or `--pw: 385px`) so Pango's `"CAN TAHAN"` plate clears the `"You"` phone bezel.
7. **Slide 5 contrast (`05-moment.html:50`, p. 6):** Darken struck `"8"` from `#A7A3B8` (**2.45:1**) to ≥ `#86819D` (≥ 3.7:1) to clear WCAG AA large text.
