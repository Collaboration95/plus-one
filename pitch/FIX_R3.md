# Fix round R3 · pitch/final

Sources: `pitch/audits/neon-legibility-r2.md`, `pitch/audits/neon-copy-r2.md`, slides lead review. Work only in
`pitch/final/`. Script and FAQ were already updated by the slides lead: speaker notes must match
`pitch/script.txt` again afterwards (slide 0 opener and slides 1, 2, 6, 9 changed).

## Copy (RULE)
1. Slide 0 notes: "Hi, we're the team behind Plus-One." (no "[team]" anywhere).
2. Slide 1: line "expected most friends would see them as weak if they thought they had a mental illness"; caption "2016 survey · 940 SG students aged 14–18 · Pang et al. 2017".
3. Slide 2: the barrier caption cites the problem statement too: "YIH 2026 problem statement · NUS FASS 2024 · Gulliver et al. 2010" (uncertainty comes from the PS). Same on appendix card 1.
4. Appendix card 1 (Sources): BtL "n = 2,087 programme participants, secondary press; primary report unavailable"; add NYP counselling FAQ Q3, MindSG addiction guidance, NUS Peer Student Supporters.
5. Appendix card 6: "Our proposed pilot would test this against an ordinary private invite."
6. Use "pocket card" everywhere (not "pocket pass").

## Legibility (MUST, from neon-legibility-r2.md; verify each, fix, re-render)
7. Slide 2: card 3 dot grid overflows the card's right edge: rebalance widths or shrink dots.
8. Slides 3–6: `.phone > .screen.ins` clips ~20 px off the bottom of every screen (step dots, "talk to a person now" cut): fit the whole screenshot (contain, top-aligned) so nothing is sliced; home indicator must not cross "Back" (slide 6). Slide 6 screen background `--sbg:#F3F4F9` to match the safety sheet.
9. Slide 3: the wingman's three moves are unreadable inside the right phone: add a ≥ 28 px lavender paper with the three moves ("Sit beside or walk to the door · Don't peek or quiz · Mark the win, then kopi") beside the friend's phone, like the big bubble beside yours.
10. Slide 4: yellow verb tags collide with the phone bezels: separate them; pair phone 03 ("Pass sent") with a ≥ 26 px callout if it reads blank.
11. Slide 7: corner screws overlap the first/last letters of the door plates: more side padding; the credit line "Plus-One lets you ask." is low contrast on terrazzo: put the credit on an opaque paper/plate.
12. Slide 8: headline widow: break as "One pass, / built for all three outcomes." (or another balanced break); also avoid "moves" alone on the middle paper.
13. Slide 9: cream headline line 2 loses contrast on pale clouds: ink stroke/shadow or a darker sky band behind it.
14. Slide 10: QR dark matrix must be ≥ 420 px (currently ~376 px): enlarge the image/trim the double margin, keep a 4-module quiet zone; re-verify it decodes to https://plus-one.54-251-104-130.sslip.io/.

## Then
Export (lint clean) + `--motion`; read sheet and full-size 01–06, 07, 08, 09, 10; PDF ≤ 5 MB. Return a per-item done list
(1–14) with anything you could not do.
