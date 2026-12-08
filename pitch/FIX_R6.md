# Fix round R6 · pitch/final

Source: `pitch/audits/neon-r5.md` + slides lead. Work only in `pitch/final/`. Screens in `src/assets/screens/` are
already the app's R3 live captures (lead ran `tools/screens.sh`); build on the current files.
`pitch/script.txt` changed again (timing cues rebalanced; slide 4, 6, 9 trimmed): **re-sync notes for slides 4, 6, 9**
(and check all others still match word for word).

1. Appendix card 1 (Sources): add "NPHS 2025, tables 8.4–8.5" and "Chua & Lee 2024, doi:10.1080/29949769.2024.2442577". Keep it legible as a PDF page (wrap, no 3-line runs where avoidable; this is a dense proof card, 3–4 short bullets is fine).
2. Appendix card 2 (Safety gate): add the urgent-help numbers in order: "995 emergency · SOS 1767 · SOS CareText WhatsApp 9151 1767 · mindline 1771 (call or WhatsApp +65 6669 1771)", and label the beats: beat 1 "clear risk → human help now", beat 2 "unclear → calm check-in, help visible".
3. Slide 1: door name plate "Form teacher": more side padding so the screw dots clear the letters.
4. Slide 3: Pango's CAN TAHAN plate overlaps the "You" phone bezel: shift or resize the pair so it clears.
5. Slide 5: the struck "8" colour to ≥ 3.7:1 against its paper (e.g. #86819D or darker) while still reading as "before".
6. Optional (TASTE, your call, only if it reads better at 8 m): the app now has a real Stage beat, `pitch/shared/stage/stage-04.png` (1920×1080): the friend's phone shows the lavender friend waiting outside door 4B and the chat bubble "I'll wait here." A crop of the friend's phone from that frame, in a lavender `.phone` frame captioned "Your friend", could sit beside the clang phone on slide 5 to show "walk to the door together" on both phones. Keep "Dramatised demo" and the 8 → 3 paper; don't crowd the slide. Skip if it hurts legibility.
7. Re-run `tools/pdf-links.mjs` after the export (PDFLIB scratch dir:
   /private/tmp/claude-501/-Users-speedpowermac-Documents-projects-CODE-MAIN-personal-plus-one/0cd8f2a3-7057-4462-ad37-484a816e7c80/scratchpad/pdflib).

Then export (lint clean) + `--motion`; check full-size 01, 03, 05 and PDF pages 13–14. Return the done list, PDF size.
