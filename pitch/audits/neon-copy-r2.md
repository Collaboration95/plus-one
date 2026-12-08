# Copy, Typo & Fact-Consistency Audit — R2 (`pitch/final`)

- **Audit date:** 8 December 2026 (R2)
- **Scope audited (read-only):**
  - Deck sources: `pitch/final/src/slides/00-intro.html` … `11-appendix.html`, `pitch/final/src/deck.json`, `pitch/final/src/assets/qr.svg`, `pitch/final/src/assets/screens/*.png`, `pitch/final/src/lib/school.js`, built `pitch/final/index.html`
  - Rendered slides: `pitch/final/out/00.png` … `11.png`
  - Companion docs: `pitch/script.txt`, `pitch/faq.txt`
- **References checked:** `pitch/BRIEF.md`, `pitch/audits/factcheck-r0.md`, `docs/brief/anchors-verified.md`, `docs/brief/research/stats-round2.md`, `docs/brief/research/organiser-refs.md`
- **Severity legend:** **MUST** (factual/attribution error, missing required credit, placeholder, or proposed-as-confirmed slip) · **SHOULD** (scope tightening, terminology/script-slide alignment, visual overlap) · **NICE** (polish, completeness, accessibility)

---

## 1. Executive Scorecard (8 Audit Checks)

| # | Check | Status | Notes |
|---|---|---|---|
| 1 | Spelling, grammar, punctuation, capitalisation, UK/SG English, double spaces, dashes, quotes | **MOSTLY PASS** | UK/SG English clean (`programme`, `counsellor`, `dramatised`, `labelled`; 0 US spellings). 0 double spaces in rendered text nodes. Proper en dashes (`–`) for ranges. Consistently straight quotes (`'` / `"`) across all HTML, `script.txt`, and `faq.txt`. Remaining issues: unfilled `[team]` placeholder (`00-intro.html:19`, `script.txt:6`), `pocket card` vs `pocket pass` split, minor capitalisation drifts. |
| 2 | Every on-slide headline matches `pitch/BRIEF.md` spine exactly | **PASS (12/12)** | Every slide `00`–`11` matches the R0-updated spine in `pitch/BRIEF.md:57–68` word-for-word. |
| 3 | Numbers match BRIEF claims + right population/age/source; one-slide-only; proposed not confirmed | **ISSUES** | One-slide-only rule **PASSES** across slides `00`–`10`. Issues: Slide 1 C1 wording/caption omits `"they thought"`, `2016`, `Singapore`; Slide 2 & Appendix Card 1 misattribute `uncertainty` to Chua & Lee 2024 / Gulliver 2010 instead of also citing the Problem Statement; Appendix Card 1 omits `secondary press` on `n = 2,087`; Appendix Card 6 and `faq.txt:16` drop `proposed` on the pilot. |
| 4 | Safety numbers exact (`995` emergency, `SOS 1767`, `SOS CareText WhatsApp 9151 1767`, `mindline 1771` call or WhatsApp); NO `6389 2222` | **PASS** (minor script note) | Slide 6 (`06-safety.html:7–10`) and embedded `10-safety-sheet.png` match **exactly**. `6389 2222` has **0 occurrences** across all slides, built HTML, `script.txt`, `faq.txt`, and screenshots. Spoken script (`06-safety.html:20`, `script.txt:25`) omits `WhatsApp 9151 1767` aloud (SHOULD). |
| 5 | Speaker notes match `pitch/script.txt`; no typos/contradictions in `script.txt` or `faq.txt` | **NOTES EXACT; 4 SCRIPT/FAQ ISSUES** | `<aside class="notes">` `<b>Say</b>` text matches `pitch/script.txt` **100% verbatim** on all slides `00`–`10`. Issues in `script.txt`/`faq.txt`: `[team]` placeholder (`script.txt:6`), false cut-list note (`script.txt:42`: hosts are on Slide 9, not in the appendix), missing MindSG precedent (`script.txt:28`), `Our pilot compares` without `proposed` (`faq.txt:16`), `pocket pass` vs `pocket card`. |
| 6 | Required labels on Slide 5: `"Dramatised demo"` and `"Fictional example: 8 → 3"` | **PASS** | Both labels present and prominent on `05-moment.html:19–22` and rendered `05.png` (and inside `07-clang.png`). |
| 7 | QR / live link is `https://plus-one.54-251-104-130.sslip.io/` (old `56-10-183-89` absent) | **PASS** | Decoded QR on `10.png` = `https://plus-one.54-251-104-130.sslip.io/`. `faq.txt:76` matches verbatim. `11-appendix.html:60` displays `plus-one.54-251-104-130.sslip.io` (NICE: add `https://` and trailing `/`). Old host `56-10-183-89`: **0 occurrences**. |
| 8 | Appendix card text (`11-appendix.html`) accurate, sourced, no placeholders | **ISSUES** | 0 placeholders. Issues in Cards 1, 6, 8 (detailed below). |

---

## 2. Headline Match Verification (`BRIEF.md` Spine vs Slides)

| Slide | `BRIEF.md` Spine | Slide `<h2>` / Wordmark | Match |
|---|---|---|---|
| 0 | `Plus-One` wordmark | `Plus-One` (`00-intro.html:17`) | EXACT |
| 1 | `Walking in alone is hard. Asking a friend feels weak.` | `Walking in alone is hard. Asking a friend feels weak.` (`01-problem.html:5`) | EXACT |
| 2 | `Awareness is high. Taking the step is the gap.` | `Awareness is high. Taking the step is the gap.` (`02-need.html:5`) | EXACT |
| 3 | `Send one friend a +1 Pass.` | `Send one friend a +1 Pass.` (`03-idea.html:7`) | EXACT |
| 4 | `Pick a step. Set the boundary. Send it yourself.` | `Pick a step. Set the boundary. Send it yourself.` (`04-flow.html:6`) | EXACT |
| 5 | `Walk to the door together. Drop the plate.` | `Walk to the door together. Drop the plate.` (`05-moment.html:7`) | EXACT |
| 6 | `Urgent help comes first, on both phones.` | `Urgent help comes first, on both phones.` (`06-safety.html:5`) | EXACT |
| 7 | `Services are the door. Plus-One is the walk there.` | `Services are the door. Plus-One is the walk there.` (`07-doors.html:5`) | EXACT |
| 8 | `One pass, built for all three outcomes.` | `One pass, built for all three outcomes.` (`08-outcomes.html:6`) | EXACT |
| 9 | `Our proposed pilot counts steps taken, not downloads.` | `Our proposed pilot counts steps taken, not downloads.` (`09-pilot.html:6`) | EXACT |
| 10 | `Want company for the first step?` | `Want company for the first step?` (`10-close.html:5`) | EXACT |
| 11 | `Appendix` | `Appendix` (`11-appendix.html:4`) | EXACT |

---

## 3. Per-Slide Audit

### Slide 0 · `00-intro.html` (`00.png`)
- **On-slide copy:** `Plus-One` wordmark + Pango with `CAN TAHAN` plate. Clean.
- **Speaker notes vs `script.txt`:** Exact match.
- **[MUST]** `00-intro.html:19` & `pitch/script.txt:6` — Unfilled placeholder `Hi, we're [team], and this is Plus-One.` Replace `[team]` with the actual team name before presenting or recording.

### Slide 1 · `01-problem.html` (`01.png`)
- **Headline:** Exact match (`Walking in alone is hard. Asking a friend feels weak.`).
- **Numbers:** `35.1%`, `940`, `14–18`, `2017` (unique to Slide 1).
- **Speaker notes vs `script.txt`:** Exact match.
- **[MUST]** `01-problem.html:8,11` & `pitch/script.txt:9` — Pang et al. (C1) reads `expected most friends would see them as weak if they had a mental illness`, dropping `"they thought"` from `BRIEF.md:32` and Pang et al. Table 4 (`stats-round2.md:16`: *"if they thought they had a mental illness"*). Furthermore, the slide caption (`940 students aged 14–18 · Pang et al. 2017`) omits **`Singapore`** (`SG`) and the **`2016`** survey year flagged in `factcheck-r0.md:35,179`.
  - *Fix:* Change slide text to `expected most friends would see them as weak if they thought they had a mental illness`, caption to `2016 survey · 940 SG students aged 14–18 · Pang et al. 2017`, and add `thought` to `01-problem.html:11` / `script.txt:9`.

### Slide 2 · `02-need.html` (`02.png`)
- **Headline:** Exact match (`Awareness is high. Taking the step is the gap.`).
- **Numbers:** `94.1%` (`FY2025`), `70%` (`2026`), `86.9%` (`18–29`, `2025`) — three separate pinned papers, no funnel arrow, unique to Slide 2.
- **Speaker notes vs `script.txt`:** Exact match.
- **[MUST]** `02-need.html:12` — Barrier chips are `stigma`, `self-reliance`, `uncertainty`, captioned solely `NUS FASS 2024 · Gulliver et al. 2010`. Neither Chua & Lee (2024) nor Gulliver et al. (2010) lists `uncertainty`; `BRIEF.md:59` explicitly attributes the trio to `(C6, C7, PS)` because `uncertainty` comes from the Youth Impact Hack **Problem Statement** (`factcheck-r0.md:188`).
  - *Fix:* Update caption to `NUS FASS 2024 · Gulliver et al. 2010 · YIH 2026 brief` (or `Problem Statement`).
- **[SHOULD]** `02-need.html:8` — Card 2 reads `of young people with symptoms didn't seek professional support`. `BRIEF.md:34,59` and MOH's verbatim phrasing use `young persons` (and C3 specifies `mental-health symptoms`). Change `young people` → `young persons` (or `young persons with mental-health symptoms` if space permits).
- **[SHOULD]** `02-need.html:16` & `pitch/script.txt:13` — Spoken text says `94.1% of participants` and `supportive attitudes`, whereas Slide 2 (`02-need.html:7`) and `BRIEF.md:33` say **`programme participants`** and **`positive attitudes`**. Align spoken copy to `programme participants` and `positive attitudes`.
- **[SHOULD]** *(Visual/layout note on `02.png`)* — On Card 3 (`86.9%`), the 10×10 purple dot grid (`#s2 .n3 .dots`) overflows the card's right border by ~10 px because `86.9%` + grid exceeds `width: 430px`. Widen `.n3` slightly or reduce `.big` / `.dots` gap.
- **[NICE]** `02-need.html:16` & `pitch/script.txt:13` — `MOH reported this year` → `MOH reported in 2026` (avoids date-fragile phrasing).

### Slide 3 · `03-idea.html` (`03.png`)
- **Headline:** Exact match (`Send one friend a +1 Pass.`).
- **On-slide copy:** Pass bubble (`Can you come with me somewhere? Zero questions. Just walk me to the door.`) matches `BRIEF.md:12,60` verbatim. Phone labels `You` and `Your friend` clear. Embedded screens (`02-build-pass.png`, `04-friend-card.png`) clean.
- **Speaker notes vs `script.txt`:** Exact match.
- **[NICE]** Embedded `02-build-pass.png` uses curly double quotes (`“Can you come…”`) inside the preview box alongside a straight apostrophe in `Don't read my screen` — minor app-UI typography detail, not a slide HTML error.

### Slide 4 · `04-flow.html` (`04.png`)
- **Headline:** Exact match (`Pick a step. Set the boundary. Send it yourself.`).
- **On-slide copy:** Tags (`Pick a step`, `Set the boundary`, `Send it yourself`) and 4 boundary chips (`Zero questions`, `Don't read my screen`, `Kopi after`, `Just walk me to the door`) match the app verbatim.
- **Speaker notes vs `script.txt`:** Exact match (`Say` text); includes `<b>Do</b>Presenting live: the Stage view can replace slides 4 and 5.`
- **[SHOULD]** `04-flow.html:21` & `pitch/script.txt:19` — Narration says `Preview exactly what your friend will see, and send it yourself on WhatsApp or Telegram`, which describes screen `02-build-pass.png` (shown on **Slide 3**), whereas Slide 4 displays `01-choose-step.png` → boundary chips → `03-pass-sent.png`. Slightly adjust spoken phrasing so the speaker does not gesture at a preview box that appeared on the prior slide.
- **[SHOULD]** `04-flow.html` (`04.png`) — Phone 1 (`01-choose-step.png`) displays the pre-set `8/10` awkwardness slider. While `01-choose-step.png` does contain a tiny `Fictional example` pill inside the phone frame, it is small at room distance, and Slide 4 has no on-slide `Dramatised demo` tag (`factcheck-r0.md:207–208`). Consider adding a small `Dramatised demo` tag if judges scrutinise Slide 4 standalone (Slide 5 already satisfies Criterion #6).

### Slide 5 · `05-moment.html` (`05.png`)
- **Headline:** Exact match (`Walk to the door together. Drop the plate.`).
- **Required honesty labels (Criterion #6):**
  - `Dramatised demo` (`05-moment.html:22`) — **PRESENT & EXACT**.
  - `Fictional example: 8 → 3` (`05-moment.html:19–20`, and inside `07-clang.png`) — **PRESENT & EXACT**.
- **Speaker notes vs `script.txt`:** Exact match.
- **[NICE]** `05-moment.html:24` & `pitch/script.txt:22` — Uses `"Can Tahan"` (title case) while every SVG and `BRIEF.md` uses `CAN TAHAN` (all caps). Also narrates the friend tapping `"I can come"` / `"I can't today"`, though the friend phone (`04-friend-card.png`) was shown on Slide 3 rather than Slide 5.

### Slide 6 · `06-safety.html` (`06.png`)
- **Headline:** Exact match (`Urgent help comes first, on both phones.`).
- **Safety numbers (Criterion #4):**
  - `995 emergency` (`06-safety.html:7`) — **EXACT**.
  - `SOS 1767` (`06-safety.html:8`) — **EXACT**.
  - `SOS CareText WhatsApp 9151 1767` (`06-safety.html:9`) — **EXACT**.
  - `mindline 1771 call or WhatsApp` (`06-safety.html:10`) — **EXACT**.
  - Embedded `10-safety-sheet.png` on both phones matches cleanly. **`6389 2222` absent everywhere.**
- **Privacy chips (`06-safety.html:13`):** `no accounts` · `no destination in the pass` · `friends' messages never reach AI` — matches `BRIEF.md:63` verbatim.
- **Speaker notes vs `script.txt`:** Exact match.
- **[SHOULD]** `06-safety.html:20` & `pitch/script.txt:25` — Spoken line says `995 first for immediate danger, then SOS 1767, SOS CareText and mindline 1771`, omitting `WhatsApp 9151 1767` aloud (listed in `BRIEF.md:13` `Must say`). Read `SOS CareText WhatsApp 9151 1767` aloud to match the slide and `BRIEF.md:13`.
- **[NICE]** `06-safety.html:7,9,10` — No space character in HTML source between `</b>` and following text (`<b>995</b>emergency`, `<b>SOS CareText</b>WhatsApp 9151 1767`, `<b>mindline 1771</b>call or WhatsApp`). Visually fine via CSS `gap: 18px`, but screen readers / HTML text selection concatenate them; insert a space after `</b>`.
- **[NICE]** Mindline's WhatsApp number (`+65 6669 1771`) is already in `faq.txt:7`; keep Slide 6 aligned to `BRIEF.md:63` / Criterion #4, and optionally add `+65 6669 1771` to Appendix Card 2.

### Slide 7 · `07-doors.html` (`07.png`)
- **Headline:** Exact match (`Services are the door. Plus-One is the walk there.`).
- **Door plates:** `Form teacher`, `School counsellor`, `mindline`, `CHAT`, `Parent`. (Omitting `1771` from the `mindline` door keeps `1771` on Slide 6 only — good discipline.)
- **Credit line (`07-doors.html:15`):** `NYP already suggests bringing a friend to a first session. Plus-One lets you ask.` — matches `BRIEF.md:64` verbatim.
- **Speaker notes vs `script.txt`:** Exact match.
- **[MUST]** `07-doors.html:16`, `pitch/script.txt:28` & `11-appendix.html` — `BRIEF.md:13` (`Must say: ... credit NYP, MindSG, NUS precedents`) and `BRIEF.md:64` (`MindSG's advice is in its addiction guidance only: notes/appendix, not the slide`) direct MindSG to the notes or appendix, yet **MindSG appears in neither Slide 7 notes/`script.txt:28` nor `11-appendix.html`** (only in `faq.txt:39`), and NYP/NUS are also absent from `11-appendix.html`.
  - *Fix:* Add the three precedents (NYP FAQ Q3, MindSG addiction guidance, NUS Peer Student Supporters) to Appendix Card 1 (or a Sources bullet), and optionally mention MindSG's addiction guide in Slide 7 notes/`script.txt:28`.
- **[SHOULD]** `07-doors.html:15` — Although `bringing a friend` matches `BRIEF.md:64`, NYP's FAQ Q3 specifically addresses the *helper* (`suggests offering to accompany a friend to a first counselling session`, as `BRIEF.md:40`, `script.txt:28`, and `faq.txt:39` state). Consider `NYP already suggests offering to accompany a friend to a first session. Plus-One lets you ask.` if it fits on one line.
- **[NICE]** `07-doors.html:16` & `pitch/script.txt:28` — Capitalise `Peer Student Supporters` (NUS programme name, matching `BRIEF.md:40`).

### Slide 8 · `08-outcomes.html` (`08.png`)
- **Headline:** Exact match (`One pass, built for all three outcomes.`).
- **Cards:** `③ Help-seeking as strength` (`you ask, the plate drops`) · `① Respectful action` (`the friend gets three moves`) · `② Inclusive spaces` (`no reason needed` + `I can't today` pill). Matches `BRIEF.md:65` cleanly; consistent capitalisation and punctuation.
- **Speaker notes vs `script.txt`:** Exact match.
- **No issues found.**

### Slide 9 · `09-pilot.html` (`09.png`)
- **Headline:** Exact match (`Our proposed pilot counts steps taken, not downloads.`).
- **Timeline, costs, hosts:** `Week 1`, `Weeks 2–4` (`18+`), `Day 7`, `≤ S$400 a year, hosting`, `S$0.15 per pocket card`, `planning estimates`, `We'll invite: CCSS CareCounselling & Training · a poly/ITE wellness office · PAYM Sengkang East`. All match `BRIEF.md:66` cleanly and keep pilot, hosts, and costs clearly framed as proposed/estimates.
- **Speaker notes vs `script.txt`:** Exact match.
- **[SHOULD]** `09-pilot.html:16`, `pitch/script.txt:34`, `pitch/faq.txt:52,63` — Terminology split: Slide 9 (`09-pilot.html:12`), Appendix Card 8 (`11-appendix.html:54–55`), and `BRIEF.md` say **`pocket card`**, while Slide 9 notes, `script.txt:34`, and `faq.txt:52,63` say **`pocket pass`**. Standardise on `pocket card` everywhere.
- **[NICE]** `09.png` — The `planning estimates` badge (`left: 120px`) sits directly under `≤ S$400` rather than centred across both cost cards (`≤ S$400` and `S$0.15`); centring it visually clarifies that both figures are planning estimates.

### Slide 10 · `10-close.html` (`10.png`)
- **Headline:** Exact match (`Want company for the first step?`).
- **Callout:** `Send one friend a +1 Pass.` — matches `BRIEF.md:67` verbatim.
- **QR code (`assets/qr.svg` / `10.png`):** Decoded payload verified as **`https://plus-one.54-251-104-130.sslip.io/`** (old host absent).
- **Speaker notes vs `script.txt`:** Exact match (`Say` text); includes `<b>Do</b>Leave this up for Q&A; the appendix is one key away (→).`
- **No issues found.**

### Slide 11 · `11-appendix.html` (`11.png`) — Appendix Tiles & Cards 1–9
- **Headline:** Exact match (`Appendix`).
- **Placeholders:** None found.
- **Card 1 (`Sources`, lines 17–20):**
  - **[MUST]** Line 20 — `barriers: NUS FASS (Chua & Lee 2024), Gulliver et al. 2010, BMC Psychiatry 10:113` omits the Hackathon Problem Statement / YIH 2026 brief (the actual source of Slide 2's `uncertainty` chip). Add `YIH 2026 Problem Statement`.
  - **[MUST]** Line 20 — `94.1%: Beyond the Label FY2025 participants, as reported (n = 2,087)` omits **`secondary press`** (`organiser-refs.md:10`: *"Do not present the secondary figures or 2,087 as verified primary data"*; `BRIEF.md:33` includes `secondary press`). Change to `(n = 2,087, secondary press; primary report unavailable)`.
  - **[MUST]** Line 20 — Omits C9 precedents (NYP counselling FAQ Q3, MindSG addiction guidance, NUS Peer Student Supporters), despite Slide 7 citing NYP and `BRIEF.md:64` explicitly assigning MindSG's addiction guidance to the notes/appendix. Add a precedents line.
  - **[NICE]** Line 20 — Add `2016 survey, SG students` to the Pang et al. citation and note Chua & Lee 2024 is via NUS summary (`n = 110 Chinese young adults 21–30`).
- **Card 2 (`Two-beat safety gate`, lines 22–25):**
  - Accurate (`BRIEF.md:43`). **[NICE]** Clarify `243 of 243` are internal automated tests (not an external clinical audit) and optionally add Mindline's WhatsApp number `+65 6669 1771`.
- **Card 3 (`What the pass carries`, lines 27–30):**
  - Accurate (`BRIEF.md:42`). **[NICE]** Add the honest limit already in `faq.txt:31` (`a friend can still forward the chat or infer the destination`).
- **Card 4 (`Where AI helps`, lines 32–35):**
  - Accurate. **[NICE]** Briefly name the two optional AI helpers (2-turn first-line rehearsal; parent language draft with English back-translation, per `faq.txt:23`) so the card explicitly answers "Where AI helps".
- **Card 5 (`Proposed pilot`, lines 37–40):**
  - Accurate (`BRIEF.md:45–46`). **[NICE]** Specify `target 5–8` and that pressure/unwanted disclosure/boundary checks are asked privately of both roles (`faq.txt:57`).
- **Card 6 (`Why not just text?`, lines 42–45):**
  - **[MUST]** Line 45 — `The pilot tests exactly this against an ordinary private invite.` drops **`proposed`**, presenting an unconfirmed pilot as active. Change to `Our proposed pilot would test this against an ordinary private invite.`
- **Card 7 (`If the friend says no`, lines 47–50):**
  - Clean and accurate.
- **Card 8 (`Cost`, lines 52–55):**
  - **[SHOULD]** Line 55 — Bullet 2 says `Pocket card price pending print quotes` (implying hosting is already quoted; both hosting and print quotes are pending per `faq.txt:63` & `factcheck-r0.md:131`), and Bullet 3 (`Optional model use is budgeted separately.`) omits **staff time / practitioner review** (which `faq.txt:64` includes). Align to: `Hosting and print quotes are pending.` and `Optional model use and staff time are budgeted separately.`
- **Card 9 (`What we built`, lines 57–60):**
  - Accurate; uses new host `plus-one.54-251-104-130.sslip.io` (old host absent). **[NICE]** Line 60: write full URL `https://plus-one.54-251-104-130.sslip.io/` verbatim to match Criterion #7 and `faq.txt:76`.
- **Tiles 6 & 7 (`11-appendix.html:11–12`):**
  - **[NICE]** Tiles 6 (`Why not just text?`) and 7 (`Friend says no`) have no subtitle `<span>`, while the other 7 tiles do (slight visual asymmetry on `11.png`).

---

## 4. Companion Files (`deck.json`, `script.txt`, `faq.txt`)

- **`pitch/final/src/deck.json`:** Clean (`title: "Plus-One"`, `lintAllow: ["Sources"]`). No issues.
- **`pitch/script.txt`:**
  - **[MUST]** Line 6: Unfilled `[team]` placeholder (same as `00-intro.html:19`).
  - **[MUST]** Line 9: Drops `"they thought"` from Pang et al. C1 (same as `01-problem.html:11`).
  - **[MUST]** Line 28: Omits MindSG precedent (same as `07-doors.html:16`; add MindSG to Appendix Card 1 and/or here).
  - **[MUST]** Line 42: `- Slide 9: drop the hosts sentence (it is in the appendix).` — **Factually false**: proposed hosts (`CCSS`, `poly/ITE`, `PAYM Sengkang East`) do **not** appear in `11-appendix.html` (they are on Slide 9 itself and in `faq.txt:65`). Change `(it is in the appendix)` → `(it is on the slide)` (or add hosts to Appendix Card 5).
  - **[SHOULD]** Line 13: `participants` → `programme participants`; `supportive attitudes` → `positive attitudes`.
  - **[SHOULD]** Line 19: `Preview exactly what your friend will see…` refers to `02-build-pass.png` on Slide 3 rather than Slide 4's screens.
  - **[SHOULD]** Line 25: Add `WhatsApp 9151 1767` after `SOS CareText` to match Slide 6 and `BRIEF.md:13`.
  - **[SHOULD]** Line 34: `pocket pass` → `pocket card` (match Slide 9 & Appendix Card 8).
  - **[NICE]** Line 3: Header says `About 640 spoken words`; actual spoken word count is **673**.
  - **[NICE]** Line 13 (`this year` → `in 2026`), Line 22 (`"Can Tahan"` → `"CAN TAHAN"`), Line 28 (`peer student supporters` → `Peer Student Supporters`).
- **`pitch/faq.txt`:**
  - **[MUST]** Line 16: `Our pilot compares this against an ordinary private invitation…` omits **`proposed`**. Change to `Our proposed pilot compares this…`.
  - **[SHOULD]** Line 36: `35.1% of 940 Singapore students aged 14 to 18 expected friends to see them as weak (Pang et al. 2017).` — drops `2016 survey`, `most`, and `if they thought they had a mental illness`. Restore full safe wording.
  - **[SHOULD]** Lines 52, 63: `pocket pass` → `pocket card` (match Slide 9 & Appendix Card 8).
  - **[NICE]** Line 69: `The first pilot is adults 18 and over` → `Our first proposed pilot is adults 18 and over`.

---

## 5. Ranked MUST List

1. `pitch/final/src/slides/00-intro.html:19` & `pitch/script.txt:6` · Slide 0 · Unfilled `[team]` placeholder in spoken opener · Replace `[team]` with the actual team name.
2. `pitch/final/src/slides/01-problem.html:8,11` & `pitch/script.txt:9` · Slide 1 · Pang et al. (C1) drops `"they thought"` (`if they had a mental illness`), and slide caption omits `2016` and `Singapore` · Restore `if they thought they had a mental illness` and change caption to `2016 survey · 940 SG students aged 14–18 · Pang et al. 2017`.
3. `pitch/final/src/slides/02-need.html:12` & `pitch/final/src/slides/11-appendix.html:20` · Slide 2 & Appendix Card 1 · Barrier chip `uncertainty` is attributed only to `NUS FASS 2024 · Gulliver et al. 2010`, neither of which lists it (`BRIEF.md:59` cites `PS`) · Add `YIH 2026 brief` / `Problem Statement` to both barrier citations.
4. `pitch/final/src/slides/11-appendix.html:20` · Appendix Card 1 · `n = 2,087` omits `secondary press` caveat (`organiser-refs.md:10`, `BRIEF.md:33`) · Change to `(n = 2,087, secondary press; primary report unavailable)`.
5. `pitch/final/src/slides/07-doors.html:16`, `pitch/script.txt:28` & `pitch/final/src/slides/11-appendix.html:20` · Slide 7 & Appendix Card 1 · MindSG precedent (`BRIEF.md:13,64`) is absent from both Slide 7 notes/script and Appendix, and NYP/NUS are missing from Appendix Sources · Add NYP FAQ Q3, MindSG addiction guidance, and NUS Peer Student Supporters to Appendix Card 1 (and optionally mention MindSG's addiction guide in Slide 7 notes/script).
6. `pitch/final/src/slides/11-appendix.html:45` · Appendix Card 6 · `The pilot tests exactly this…` presents an unconfirmed pilot without `proposed` · Change to `Our proposed pilot would test this against an ordinary private invite.`
7. `pitch/faq.txt:16` · FAQ Q2 · `Our pilot compares this…` presents the pilot without `proposed` · Change to `Our proposed pilot compares this…` (and add `proposed` at `pitch/faq.txt:69`).
8. `pitch/script.txt:42` · Script cut-list · Claims Slide 9's hosts sentence `is in the appendix`, which is false (`11-appendix.html` has no hosts) · Change `(it is in the appendix)` to `(it is on the slide)` (or add hosts to Appendix Card 5).
