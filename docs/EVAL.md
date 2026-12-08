# Eval log

Rounds are scored by a 5-persona Neon judge panel against docs/brief/RUBRIC.md and the PS gate.

## Round 1 · 2026-12-08 ~21:55 SGT · panel 7.45 / 10 · PS gate PASS (8.5)
Clinician 7.48 · Youth 6.95 · Funder 7.53 · Designer 7.78 · Tech 7.53. UI/UX: Sol (docs/audits/R1-sol.md), Astra pending.

**Top 3 weaknesses**
1. Safety/logic bugs live: `hasAbuseCue` never wired (parent line translated "My dad hits me at home"); rehearsal turn off-by-one repeats reply.
2. The wow doesn't land yet: Pango tiny (76–124 px) in empty bands; no door scene (friend waiting outside invisible); clang small, silent, and 8 → 3 shown before the tap; friend's moment invisible at the clang.
3. Rough real-use edges: decline button weaker than "I can come"; dead example.edu.sg link; solo route still shows two pangolins; README links to files that don't exist yet; "works offline" claim without a service worker.

**Next plan (R2)**: safety slice (abuse cue → counsellor + support, turn fix, server parity); 3 UI slices by screen ownership
(Choose/Build/Safety/shell · Friend card + Stage · Doorway/Clang + door scene + clang sound) from Sol + Astra + panel; README fixes.

## Round 2 · 2026-12-08 ~22:20 SGT · panel 8.18 / 10 (+0.73) · PS gate PASS (9.0)
Clinician 8.21 · Youth 7.92 · Funder 8.14 · Designer 8.41 · Tech 8.24. UI/UX: Sol (docs/audits/R2-sol.md: 7 of 14 R1 items fixed, rest partial), Astra pending.

**Top 3 weaknesses**
1. Safety edges: no "Need urgent help now?" above sharing on the pass builder; check-in buttons clip under the footer at 390×844; abuse gate misses Chinese/Malay/Tamil input and never checks the English back-translation; rehearsal abuse shows the generic sheet instead of the abuse card.
2. Stage timing: "My friend is coming" enabled before the reply; friend's celebration before impact; "8 → 3" caption 500 ms before the tap; art and key text too small on a projector; friend phone idle during the walk.
3. Repo front door: README lacks evidence / how-it-differs / pilot+cost sections; hero and architecture were stale (hero + "offline" wording fixed by lead this round).

**Next plan (R3)**: safety slice (multilingual abuse cues + back-translation check + rehearsal abuse card); requester UI slice (urgent link on pass builder, check-in layout, pass-sent spacing, solo reflection, contrast #29214E, plain-type pills); Stage + friend slice (Sol R2 1–5, 9); README content slice.
