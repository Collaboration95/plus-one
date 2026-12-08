# Merge R2: v1 → pitch/final

Pick: **v1 After the bell** (critic R1 8.5/10, agrees with the slides lead). `pitch/final/` is a copy of `pitch/v1/src`
(no `out/`). Work only in `pitch/final/`. v1–v4 stay untouched as references.

Read: `pitch/BRIEF.md` (current spine + "Fact-check R0"), `pitch/audits/critic-r1.md` (A1–A15, "v1 fixes",
transplant table, merge plan), `pitch/audits/factcheck-r0.md`, `pitch/script.txt` (current spoken copy; notes must match it).

## Do, in this order
1. **Copy sync (RULE, A1–A10, A14).** Every on-slide string and every `<aside class="notes">` matches the CURRENT
   BRIEF spine and script.txt:
   - S1: 35.1% line "expected most friends would see them as weak if they had a mental illness" · "940 students aged 14–18 · Pang et al. 2017". Enlarge the 35.1% paper (number ~180 px).
   - S2: headline **"Awareness is high. Taking the step is the gap."**; three separate papers, NO arrow between them; 94.1% "of programme participants aware of support" · "Beyond the Label FY2025 · as reported"; 70% "of young people with symptoms didn't seek professional support" · "MOH 2026"; 86.9% "of 18–29s would seek informal support" · "NPHS 2025"; chips **stigma · self-reliance · uncertainty**; take v3's 10 × 10 dot blocks idea as magnet-dot grids on each paper if it fits cleanly.
   - S6: "995 emergency · SOS 1767 · SOS CareText WhatsApp 9151 1767 · mindline 1771 call or WhatsApp" (v4's wording); 995 the single red item; phones captioned You / Your friend.
   - S7: credit line "NYP already suggests bringing a friend to a first session. Plus-One lets you ask." (no MindSG on the slide).
   - S8: headline **"One pass, built for all three outcomes."**; add v4's three pictograms (cracked plate · 1-2-3 moves · "I can't today" chip) on the three papers.
   - S9: headline **"Our proposed pilot counts steps taken, not downloads."**; week 1 "co-review: counsellors + youths with lived experience"; weeks 2–4 "opt-in campus pilot, 18+, vs an ordinary invite"; day 7 "contact · visit · company · conversation"; cost papers "≤ S$400 a year, hosting" and "S$0.15 per pocket card" with one small caption "planning estimates"; invite line "We'll invite: CCSS CareCounselling & Training · a poly/ITE wellness office · PAYM Sengkang East".
   - Appendix: 9 tiles in BRIEF order; tile 9 "What we built" (the app, Stage view, safety sheet, live link). No placeholder text anywhere.
2. **Real screens (A11–A13).** `pitch/shared/screens/*` were re-captured with the real Pango art from the new live app;
   copy them in (same names, downscale for size). Inset screenshots below the Dynamic Island. Where phone text is
   unreadable at 8 m, crop to the one region that carries the claim or pull that region out as a big paper.
   `pitch/shared/stage/stage-*.png` are 1920×1080 frames of the app's two-phone Stage view (real chat on the friend's
   phone: "I can come. Meet where?"); use a crop on slide 5 if it beats separate phones.
3. **Slide 3:** real framed screens (02 build pass → 04 friend card), captioned "You" and "Your friend" correctly.
4. **Slide 4:** v4's structure: phone 01 → one big notice-board paper with the four boundary chips → phone 03 "Pass sent"; tags = the three headline verbs (Pick a step · Set the boundary · Send it yourself). Drop the six door plates.
5. **Slide 5:** "Fictional example: 8 → 3" as a hero-size pinned paper (8 greyed and struck, 3 mint); keep "Dramatised demo".
6. **Move away from tftf (critic watch item, v1 fix 14):** less open sky, sun never behind a headline word, the close ends in a lit canteen at dusk (no star field), cream headline where dusk contrast is weak (slides 9–10).
7. **QR (A15):** regenerate `src/assets/qr.svg` for `https://plus-one.54-251-104-130.sslip.io/` and verify it decodes (e.g. render the slide PNG and decode with a JS QR decoder such as `jsqr` installed `--no-save` in a scratch dir, or zbarimg if present). Report the decoded string.
8. Apply the remaining "v1 After the bell · fixes" in critic-r1.md that are not covered above.

## Then
- `node /Users/speedpowermac/personal/agent-skills/pitch-deck/scripts/export.mjs pitch/final` (lint clean) and `--motion`;
  read `out/sheet.png` and the full-size slides 01, 02, 04, 05, 06, 08, 09; fix and re-export until clean.
- PDF ≤ 5 MB. Update `pitch/final/DETAILS.md`.
- Return: sheet path, PDF path and size, decoded QR string, a list of what changed per slide, anything you could not do.
