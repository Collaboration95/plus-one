# Plus-One pitch · handoff

Status: **FINAL** (03:20 SGT Wed 9 Dec), built on the app's code freeze (main@7c6b434). `media/deck.pdf` is the submission PDF. Submission closes 12:00.

## Paths
- Deck (self-contained, double-click): `pitch/final/index.html`
- PDF: `pitch/final/out/deck.pdf` → copied to `media/deck.pdf` (submitted PDF, ≤ 20 MB; 11 pages, one per slide; appendix retired to `pitch/final/retired/`)
- PDF links (QR + URL on slide 10): after every export run `PDFLIB=<dir with node_modules/pdf-lib> node pitch/final/tools/pdf-links.mjs pitch/final/out/deck.pdf` (`npm i --no-save pdf-lib` in a scratch dir)
- Speaker script: `pitch/script.txt` (637 words, ≈ 4:51 at 136 wpm, per-slide time cues, cut list, keys)
- FAQ for the 3-min Q&A: `pitch/faq.txt` (12 questions)
- Hub doc (ethos, claims with sources, spine, world bible, feedback tracker): `pitch/BRIEF.md`
- Audits: `pitch/audits/` (factcheck-r0, critic-r1, neon-copy-r2, neon-legibility-r2, …)
- Rebuild: `node /Users/speedpowermac/personal/agent-skills/pitch-deck/scripts/export.mjs pitch/final` (needs local Chrome; playwright-core from the project's node_modules)
- Refresh app screens: `node pitch/tools/capture.mjs` (live URL, 3x → `pitch/shared/screens/`), then `zsh pitch/final/tools/screens.sh`, then export. Regenerate `capture.mjs` from `scripts/shots.mjs` if the app flow changes.
- QR target (slide 10): https://plus-one.54-251-104-130.sslip.io/ (decode-verified)

## Keys
Click / → / Space next · ← back · 1–9 jump · 0 empty intro · n notes · f fullscreen.

## The deck (v1 "After the bell", merged)
One Singapore school afternoon painted as a single panorama; the camera glides along it each slide (corridor → walkway → student services → canteen), sky from humid teal to golden to dusk. Pango walks alone on slides 1–2, the lavender friend joins when the pass lands (3), the CAN TAHAN plate drops on 5, and they end with iced Milos in the lit canteen (10).

| # | Headline |
|---|---|
| 0 | (bell rings; the door name plate lights up "Plus-One") |
| 1 | Walking in alone is hard. Some fear looking weak. |
| 2 | Awareness is high. Taking the step is the gap. |
| 3 | Send one friend a +1 Pass. |
| 4 | Pick a step. Set the boundary. Send it yourself. |
| 5 | Walk to the door together. Drop the plate. (Fictional example: 8 → 3; "dramatised demo" is said in the notes, not on the slide) |
| 6 | Urgent help comes first, on both phones. |
| 7 | Services are the door. Plus-One is the walk there. |
| 8 | One pass, built for all three outcomes. (① respectful action · ② inclusive spaces · ③ help-seeking as strength) |
| 9 | Our proposed pilot counts steps taken, not downloads. |
| 10 | Want company for the first step? (QR) |

## What changed per round
- **R0** (21:35): brief read; ethos picked ("Nobody should have to take the first step alone."); 18-claim inventory; spine; world bible; 4-lane diversity matrix; screens captured from live. Neon fact check: slide 2 headline was wrong ("Most don't walk in" over-generalised the 70%) → rewritten; captions scoped; NYP-only credit; "built for"; "proposed".
- **R1** (21:55): four Opus lanes in parallel: v1 After the bell (school panorama), v2 +1 Pass (ticket desk), v3 Two dots (point field), v4 Pango comic. Fable critic: v1 8.5 > v4 7.5 > v3 6.5 > v2 5.5 (v2 failed the re-skin test).
- **R2** (22:05): v1 → `pitch/final`; fact-check copy synced; real app screens with Pango; v4's slide 4/5/8 ideas and v3's dot grids transplanted; less tftf sky, lit canteen close; QR moved to the new host.
- **R3** (22:25): Neon copy + legibility audits → 14 fixes (phone screens no longer clipped, wingman moves as a big paper, door-plate screws, slide 8 widow, slide 9 contrast, QR matrix ≥ 420 px, sources card); script/FAQ fixed (no "[team]" placeholder, Pang wording, "proposed", "pocket card"); app R2 screens swapped in.
- **R5** (22:45): fresh Fable critic (7.0/10, "strong on stage, weaker as a PDF") → appendix cards added as PDF pages 13–21; 8 → 3 unit; slide 7 states the contrast (friends are told to offer → you ask and set the terms); live-prototype URL + clickable PDF links; slide 2/8/9 copy; script rewritten (Pango and the plate explained on slide 1); CCSS unit names dropped (unverified).
- **R5b/R6** (23:05): app R3 screens captured from live; Neon R5 fixes (sources card tables/DOI, safety numbers on the gate card, overlaps, contrast); script cues rebalanced.
- **R7** (23:20): app-thread judge notes: NPHS informal support = "friends, family and others"; slide 5 gains the friend's "I'll wait here." bubble (bridges Pass sent → clang).
- **FINAL** (03:20): app frozen early (03:15); screens re-captured from the frozen live build ("Tell my tutor / form teacher", new clang pills, new rating wording); safety card: "524 automated unit tests and 84 live browser safety checks pass" + "No celebration without a fresh safety check of the whole conversation"; PDF links re-added; copied to media/deck.pdf.
- **FINAL-2** (03:45): Astra video-accuracy fixes: slide 1 "Some fear looking weak.", slide 2 stress condition on 86.9%, slide 6 995 medical emergency + Police 999 + mindline call 1771 · WhatsApp 6669 1771; script lines aligned with the app ("Talk to a person now" button, expected 8 → rated 3, any rating or skip); same page order.
- **R8** (user request via Care Label thread): appendix slide retired (`pitch/final/retired/11-appendix.html`), PDF now 11 pages; on-slide "Dramatised demo" stamp removed (notes still say it); Neon verbosity audit `pitch/audits/R8-verbosity.md` → slides 3, 4, 7, 8, 9 trimmed; FAQ appendix-card refs and script KEYS appendix lines removed; script/Say notes unchanged (≈ 4:51).

## Open items for the team
- If any screen changes after the freeze: `node pitch/tools/capture.mjs` → `zsh pitch/final/tools/screens.sh` → export → `pdf-links.mjs` → copy to `media/deck.pdf`.
- Presenter names are not in the deck (by design). Say them in the opener if you like: "Hi, we're …, the team behind Plus-One."
- The 94.1% (Beyond the Label FY2025) is from secondary press; the slide says "as reported". Don't call it "of Singapore youth".
- Pilot, hosts and costs are proposals; say "proposed" and "planning estimates" if asked.
