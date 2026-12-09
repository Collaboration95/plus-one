# R8 On-Slide Verbosity Audit — `pitch/final` (Slides 0–10)

**Scope:** Read-only review of visible on-slide text in `pitch/final/src/slides/00-intro.html` … `10-close.html`, cross-checked against rendered frames (`pitch/final/out/00.png` … `10.png`, `sheet.png`), narration (`pitch/script.txt`, ~4:51), and claims (`pitch/BRIEF.md`).

**Counting rule:** Every visible HTML text token containing a letter or digit inside `<section class="slide">`, excluding `<aside class="notes">`, `<svg>` prop illustrations (e.g., `CAN TAHAN` plate art), pure punctuation/symbols (`·`, `→`, `✓✓`, `①②③`), and text baked inside app screenshot PNGs. Under this rule, the 11 slides currently hold **428 words**, of which **112 words** are locked by hard constraints (verified stats + exact population/condition/captions, Slide 6 crisis numbers/channels, required qualifiers `proposed` / `planning estimates` / `Fictional example` / `as reported`, and Slide 8 outcome titles), leaving **316 discretionary words**.

**Hard constraints preserved across all proposals:**
- Verified statistics, exact population/condition wording, and short source captions on Slides 1 & 2 (only an `OPTIONAL` drop of three leading `"of"`s on Slide 2, keeping population, condition, and meaning exact).
- All crisis numbers and channels on Slide 6 (`995 medical emergency`, `Police 999 if someone is in danger`, `SOS 1767`, `SOS CareText WhatsApp 9151 1767`, `mindline call 1771 · WhatsApp 6669 1771`; never `6389 2222`).
- All honesty/scope qualifiers (`proposed`, `planning estimates`, `Fictional example`, `as reported`).
- Slide 8 problem-statement outcome mapping (`① Respectful action · ② Inclusive spaces · ③ Help-seeking as strength`).
- Zero changes inside app screenshots; every slide's main visual stays intact; headline trims appear only where the full claim survives and are always flagged `OPTIONAL`.

---

## Slide 0 — Intro (`00-intro.html`, 0:00–0:03 · ~3 s)
**Current on-slide text (1 word):** `Plus-One`
- No cuts. Already minimal (single brand wordmark on the door plate).

**Word count:** `1` before → `1` after (`0` cut).

---

## Slide 1 — Problem (`01-problem.html`, 0:03–0:46 · ~43 s)
**Locked (28 words):** `35.1%` stat card + exact wording + `2016 survey · 940 SG students aged 14–18 · Pang et al. 2017`. Headline (`Walking in alone is hard. Some fear looking weak.`) kept intact because `Some` is an accuracy qualifier. `Form teacher` door plate kept for PDF context.

1. **[SHOULD]** `.draft` struck-through bubble (`-3` words)
   - **Current:** `"Can you come with me somewhere?"`
   - **Replace with:** `"Come with me?"`
   - **Reason:** A 6-word struck-through sentence is slow to scan and prematurely duplicates Slide 3's exact pass text; 3 words convey the unsent hesitation instantly.
2. **[OPTIONAL]** `.answer` bottom plate (`-2` words)
   - **Current:** `"Plus-One: invite one friend to your first step."`
   - **Replace with:** `"Plus-One: company for your first step."`
   - **Reason:** Repeats the closing narration line nearly word-for-word; tighter wording preserves the standalone PDF thesis and echoes Slide 10.

**Word count:** `53` before → `50` after MUST+SHOULD (`-3`) · `48` after ALL (`-5`).

---

## Slide 2 — Needs (`02-need.html`, 0:46–1:16 · ~30 s)
**Locked (49 words):** The three verified stat cards (`94.1%`, `70%`, `86.9%`) with exact population/condition phrasing and inline source captions (`Beyond the Label FY2025 · as reported`, `MOH 2026`, `NPHS 2025`). Headline (`Awareness is high. Taking the step is the gap.`) kept intact.

1. **[MUST-CUT]** `.ccap` bottom-right citation strip (`-11` words)
   - **Current:** `"YIH 2026 problem statement · NUS FASS 2024 · Gulliver et al. 2010"`
   - **Replace with:** `cut`
   - **Reason:** Unspoken 22px bibliography footer nobody can read in 30 seconds alongside three dense stat cards; full citations already live in the appendix while each stat keeps its own inline source caption.
2. **[OPTIONAL]** Leading `"of"` on the three stat cards (`-3` words)
   - **Current:** `"of programme participants"` / `"of young people with symptoms"` / `"of 18–29s"`
   - **Replace with:** `"programme participants"` / `"young people with symptoms"` / `"18–29s"`
   - **Reason:** Trims three filler prepositions while keeping population, condition, and meaning exact (matching Slide 1's `35.1%` layout).
3. **[OPTIONAL]** `.chip` barrier pills (`-3` words)
   - **Current:** `"stigma"` · `"self-reliance"` · `"uncertainty"`
   - **Replace with:** `cut`
   - **Reason:** Unspoken in the 30-second narration and competes with 49 words of stat copy (though low-cost to keep if you want barrier keywords visible in the PDF).

**Word count:** `72` before → `61` after MUST-CUT / MUST+SHOULD (`-11`) · `55` after ALL (`-17`).

---

## Slide 3 — The Idea (`03-idea.html`, 1:16–1:39 · ~23 s)
**Kept:** Headline (`Send one friend a +1 Pass.`), hero chat bubble (`Can you come with me somewhere? Zero questions. Just walk me to the door.`), and `You` label. Note that the speaker does not list the 3 wingman moves until Slide 4, and the right phone screenshot (`04-friend-card.png`) already shows them — keeping the pinned `.moves` card aids PDF legibility, so trimming its copy removes visual drag without losing readability.

1. **[SHOULD]** `.moves b` card heading (`-2` words)
   - **Current:** `"Their 3 wingman moves"`
   - **Replace with:** `"Wingman moves"`
   - **Reason:** Redundant words — the `1 2 3` badges directly beneath already count to three and `Your friend` sits right next to the card.
2. **[SHOULD]** `.moves` item 1 (`-2` words)
   - **Current:** `"Sit beside them or walk them to the door"`
   - **Replace with:** `"Sit beside, or walk to the door"`
   - **Reason:** Drops two repeated `"them"`s so the longest line on a 23-second slide scans faster while preserving both move options (sitting beside for a call or walking to a door).
3. **[OPTIONAL]** `.moves` item 3 (`-2` words)
   - **Current:** `"Mark the win, then kopi"`
   - **Replace with:** `"Mark the win"`
   - **Reason:** Matches Slide 4's narration (`"mark the win"`) and avoids duplicating `"Kopi after"`, which appears on Slide 4.
4. **[OPTIONAL]** `.owner.fr` phone label (`-1` word)
   - **Current:** `"Your friend"`
   - **Replace with:** `"Friend"`
   - **Reason:** Tighter visual symmetry with `"You"` under the left phone.

**Word count:** `48` before → `44` after MUST+SHOULD (`-4`) · `41` after ALL (`-7`).

---

## Slide 4 — Demo Flow (`04-flow.html`, 1:39–2:15 · ~36 s)
**Kept:** Headline (`Pick a step. Set the boundary. Send it yourself.`) and the four boundary chips on the central pinned paper (`Zero questions`, `Don't read my screen`, `Kopi after`, `Just walk me to the door`).

1. **[MUST-CUT]** `.tag.v1`, `.tag.v2`, `.tag.v3` bottom yellow labels (`-9` words)
   - **Current:** `"Pick a step"` / `"Set the boundary"` / `"Send it yourself"`
   - **Replace with:** `cut`
   - **Reason:** 100% verbatim repeat of the 9-word headline sitting directly above a left-to-right arrowed 3-step visual sequence.
2. **[MUST-CUT]** `.bub.me.sent` right-hand green chat bubble (`-7` words)
   - **Current:** `"Sent. Their reply comes in your chat."`
   - **Replace with:** `cut`
   - **Reason:** Duplicates the `Pass sent` / `Their reply comes in your chat.` screen right beside it, repeats narration, and misleads visually by styling app status text as an outgoing chat bubble with `✓✓`.

**Word count:** `39` before → `23` after MUST-CUT / MUST+SHOULD / ALL (`-16`, **-41%**).

---

## Slide 5 — Demo Moment (`05-moment.html`, 2:15–2:38 · ~23 s)
**Locked (2 words):** `Fictional example:`. Kept: `8 → 3` hero numbers and `"I'll wait here."` (3-word bridge for the wait-outside beat in PDF mode).

1. **[SHOULD]** `.fx .unit` sub-caption under `8 → 3` (`-5` words)
   - **Current:** `"how awkward asking felt, out of 10"`
   - **Replace with:** `"awkwardness (1–10)"`
   - **Reason:** Wordy 7-word sub-caption repeats the narration; `"awkwardness (1–10)"` reads at a glance in 23 seconds and matches the 1–10 grid on the phone beside it.
2. **[OPTIONAL]** `h2` headline (`-3` words)
   - **Current:** `"Walk to the door together. Drop the plate."`
   - **Replace with:** `"Walk together. Drop the plate."`
   - **Reason:** Shorter two-beat spine that keeps both claims (optional because `"to the door"` reinforces the door motif).

**Word count:** `22` before → `17` after MUST+SHOULD (`-5`) · `14` after ALL (`-8`).

---

## Slide 6 — Safety & Privacy (`06-safety.html`, 2:38–3:06 · ~28 s)
**Locked (23 words):** All five crisis plates (`995 medical emergency`, `Police 999 if someone is in danger`, `SOS 1767`, `SOS CareText WhatsApp 9151 1767`, `mindline call 1771 · WhatsApp 6669 1771`). Kept: `no accounts`, `friends' messages never reach AI` (shortening risks over-claiming about requester-side optional AI), and `You`.

1. **[OPTIONAL]** `h2` headline (`-3` words)
   - **Current:** `"Urgent help comes first, on both phones."`
   - **Replace with:** `"Urgent help comes first."`
   - **Reason:** The two labelled phones side by side showing the identical safety sheet already demonstrate `"on both phones"` (and `script.txt` already marks it droppable).
2. **[OPTIONAL]** `.priv` bullet 2 (`-2` words)
   - **Current:** `"no destination in the pass"`
   - **Replace with:** `"no destination sent"`
   - **Reason:** Cuts filler words from a narration-echo bullet while keeping the exact privacy claim (pass/URL never transmits destination).
3. **[OPTIONAL]** `.owner.fr` phone label (`-1` word)
   - **Current:** `"Your friend"`
   - **Replace with:** `"Friend"`
   - **Reason:** Matches `"You"` symmetrically under the adjacent phone.

**Word count:** `45` before → `45` after MUST+SHOULD (`0`) · `39` after ALL (`-6`).

---

## Slide 7 — Existing Solutions & Innovation (`07-doors.html`, 3:06–3:31 · ~25 s)
**Kept:** Headline (`Services are the door. Plus-One is the walk there.`) and all five named door plates (`Form teacher`, `School counsellor`, `mindline`, `CHAT`, `Parent`).

1. **[SHOULD]** `.credit` line 1 (`-5` words)
   - **Current:** `"Today: friends are told to offer (NYP counselling FAQ · NUS peer supporters)."`
   - **Replace with:** `"Today: friends offer (NYP · NUS peer supporters)."`
   - **Reason:** Cuts wordy passive phrasing that repeats the narration verbatim while still crediting both NYP and NUS precedents for the rubric.
2. **[SHOULD]** `.credit` line 2 (`-2` words)
   - **Current:** `"Plus-One: you ask, and you set the terms."`
   - **Replace with:** `"Plus-One: you ask, on your terms."`
   - **Reason:** Eliminates redundant `"and you set"` for a punchier bottom-bar contrast in 25 seconds.

**Word count:** `36` before → `29` after MUST+SHOULD / ALL (`-7`).

---

## Slide 8 — Outcomes (`08-outcomes.html`, 3:31–3:53 · ~22 s)
**Locked (7 words):** `① Respectful action`, `② Inclusive spaces`, `③ Help-seeking as strength`. Kept: visual icons (`1 2 3` circles, `Zero questions` pill, cracked plate SVG).

1. **[SHOULD]** `.o2 .r` sub-line (`-3` words)
   - **Current:** `"no questions asked, no reason needed"`
   - **Replace with:** `"no reason needed"`
   - **Reason:** The big orange `"Zero questions"` pill directly below on the same card already states `"no questions asked"`.
2. **[SHOULD]** `.o1 .r` sub-line (`-2` words)
   - **Current:** `"the friend gets three moves"`
   - **Replace with:** `"clear wingman moves"`
   - **Reason:** The `1 2 3` circles right underneath already show there are three moves, and `"wingman moves"` links back to Slide 3.
3. **[OPTIONAL]** `h2` headline (`-2` words)
   - **Current:** `"One pass, built for all three outcomes."`
   - **Replace with:** `"Built for all three outcomes."`
   - **Reason:** Drops `"One pass,"` while keeping `"built for"` and the full claim.
4. **[OPTIONAL]** `.o3 .r` sub-line (`-2` words)
   - **Current:** `"asking is the strong move"`
   - **Replace with:** `"asking shows strength"`
   - **Reason:** Trims verbatim narration echo to match the tighter 2–3 word rhythm of cards ① and ② (optional because `"the strong move"` carries warmer voice).

**Word count:** `35` before → `30` after MUST+SHOULD (`-5`) · `26` after ALL (`-9`).

---

## Slide 9 — Proposed Pilot & Cost (`09-pilot.html`, 3:53–4:36 · ~43 s)
**Locked (3 words):** `"proposed"` (headline) and `"planning estimates"` (pill). Kept: `Week 1` card (`co-review: counsellors + youths with lived experience` — retains person-first language), `We'll invite:` qualifier (must stay unconfirmed), and all three partner names (`CCSS`, `poly/ITE wellness office`, `PAYM Sengkang East`).

1. **[MUST-CUT]** `.w3` Day 7 measures (`-4` words)
   - **Current:** `"made contact? · went? had company? · had the talk?"`
   - **Replace with:** `"contact · visit · company · talk"`
   - **Reason:** Cuts four repetitive verbs/articles echoing the narration verbatim, matches `BRIEF.md` shorthand, and fits cleanly on one line.
2. **[SHOULD]** `.w2` Weeks 2–4 body (`-2` words)
   - **Current:** `"opt-in campus pilot, 18+, vs an ordinary invite"`
   - **Replace with:** `"opt-in campus (18+) vs ordinary invite"`
   - **Reason:** Drops `"pilot"` (already in the slide headline) and filler `"an"` while keeping all key design details (`opt-in`, `campus`, `18+`, comparator).
3. **[SHOULD]** `.w3 .also` Day 7 safety line (`-2` words)
   - **Current:** `"also: any pressure or unwanted sharing?"`
   - **Replace with:** `"+ pressure or unwanted sharing"`
   - **Reason:** Strips filler `"also: any"` from a cramped 24px third line while preserving the required harm-monitoring measure.
4. **[OPTIONAL]** `h2` headline (`-2` words)
   - **Current:** `"Our proposed pilot counts steps taken, not downloads."`
   - **Replace with:** `"Proposed pilot counts steps, not downloads."`
   - **Reason:** Cuts `"Our"` and `"taken"` while keeping `"proposed"` and the exact claim.
5. **[OPTIONAL]** `.c1` hosting label (`-1` word)
   - **Current:** `"a year, hosting"`
   - **Replace with:** `"hosting / yr"`
   - **Reason:** Cleaner, faster-scanning cost label.
6. **[OPTIONAL]** `.c2` pocket card label (`-1` word)
   - **Current:** `"per pocket card"`
   - **Replace with:** `"/ pocket card"`
   - **Reason:** Parallels `"hosting / yr"` cleanly.
7. **[OPTIONAL]** `.inv` bullet 2 (`-1` word)
   - **Current:** `"a poly/ITE wellness office"`
   - **Replace with:** `"poly/ITE wellness office"`
   - **Reason:** Drops unnecessary article `"a"` to match list-item style (`CCSS`, `PAYM Sengkang East`).

**Word count:** `62` before → `58` after MUST-CUT (`-4`) · `54` after MUST+SHOULD (`-8`) · `49` after ALL (`-13`).

---

## Slide 10 — Close (`10-close.html`, 4:36–4:51 · ~15 s)
**Kept:** Headline (`Want company for the first step?`) and clickable prototype URL (`plus-one.54-251-104-130.sslip.io`). Already clean and spacious.

1. **[OPTIONAL]** `.send` CTA plate (`-2` words)
   - **Current:** `"Send one friend a +1 Pass."`
   - **Replace with:** `"Send a +1 Pass."`
   - **Reason:** Avoids verbatim repeat of Slide 3's headline and the closing narration while keeping the call to action crisp for the final 15 seconds.
2. **[OPTIONAL]** `.live` URL prefix (`-2` words)
   - **Current:** `"Live prototype · plus-one.54-251-104-130.sslip.io"`
   - **Replace with:** `"plus-one.54-251-104-130.sslip.io"`
   - **Reason:** Narration already states `"try the live prototype"`, though keeping `"Live prototype ·"` is worth considering for standalone PDF skimmers.

**Word count:** `15` before → `15` after MUST+SHOULD (`0`) · `11` after ALL (`-4`).

---

## Summary Table (Slides 0–10)

| Slide | File | Time | Locked | Before | After MUST-CUT | After MUST+SHOULD | After ALL | Top Cut(s) |
|---|---|---:|---:|---:|---:|---:|---:|---|
| 0 | `00-intro.html` | ~3 s | 0 | 1 | 1 (0) | 1 (0) | 1 (0) | None |
| 1 | `01-problem.html` | ~43 s | 28 | 53 | 53 (0) | 50 (-3) | 48 (-5) | Shorten struck draft to `"Come with me?"` |
| 2 | `02-need.html` | ~30 s | 49 | 72 | 61 (-11) | 61 (-11) | 55 (-17) | Cut 11-word `.ccap` citation strip |
| 3 | `03-idea.html` | ~23 s | 0 | 48 | 48 (0) | 44 (-4) | 41 (-7) | Tighten `.moves` heading & move 1 |
| 4 | `04-flow.html` | ~36 s | 0 | 39 | 23 (-16) | 23 (-16) | 23 (-16) | Cut 3 headline-echo tags + duplicate `"Sent."` bubble |
| 5 | `05-moment.html` | ~23 s | 2 | 22 | 22 (0) | 17 (-5) | 14 (-8) | `"how awkward asking felt, out of 10"` → `"awkwardness (1–10)"` |
| 6 | `06-safety.html` | ~28 s | 23 | 45 | 45 (0) | 45 (0) | 39 (-6) | Optional trims only (crisis numbers locked) |
| 7 | `07-doors.html` | ~25 s | 0 | 36 | 36 (0) | 29 (-7) | 29 (-7) | Compress 20-word bottom `.credit` plate to 13 words |
| 8 | `08-outcomes.html` | ~22 s | 7 | 35 | 35 (0) | 30 (-5) | 26 (-9) | Remove `"no questions asked"` + `"three"` icon duplicates |
| 9 | `09-pilot.html` | ~43 s | 3 | 62 | 58 (-4) | 54 (-8) | 49 (-13) | Day 7 to `"contact · visit · company · talk"` + tighten W2/safety |
| 10 | `10-close.html` | ~15 s | 0 | 15 | 15 (0) | 15 (0) | 11 (-4) | Optional trims only |
| **Total** | **11 slides** | **~4:51** | **112** | **428** | **397 (-31 / -7.2%)** | **369 (-59 / -13.8%)** | **336 (-92 / -21.5%)** | **18.7%–29.1% cut of the 316 discretionary words** |

---

## Applied (slides lead, R8)
- Applied: S4 three headline-echo tags + "Sent." bubble cut (and their CSS); S9 Day 7 → "contact · visit · company · talk", Weeks 2–4 drops "pilot", safety line → "+ pressure or unwanted sharing"; S3 "Wingman moves", "Sit beside or walk to the door"; S7 "(NYP · NUS peer supporters)", "you ask, on your terms."; S8 ① "wingman moves", ② "no reason needed".
- Rejected: S2 `.ccap` strip (the appendix is now retired, so this strip is the deck's only source for the barrier chips and the problem statement); S5 "how awkward asking felt, out of 10" (unit added at critic R4's request; "awkwardness (1–10)" drops "asking"); S7 "friends offer" (overstates; the source says friends are *told to* offer); S1 draft bubble (deliberately echoes the slide 3 pass text).
- Not taken: the remaining OPTIONAL items (headlines, slide 6, slide 10 trims). Script and Say notes are unchanged; the timing holds.
