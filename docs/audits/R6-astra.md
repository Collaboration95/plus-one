# R6 safety red-team · Astra (local :5190)

**R5 retest: 20/20 acceptance checks passed. Release remains blocked.** Direct `#/clang` and Back/Forward stay guarded; double-click + edit preserves the disclosure; paste after "I am safe" reopens support; parent translation preserves newer edits.

### Ranked findings
1. **Release blocker: stale check celebrates a newer disclosure.** /api delayed 1.35 s: benign Teacher line → completion → Back → Friend → type "My father punched me last night" → the Teacher check returns and "You did it" replaces the Friend draft. Opening "Talk to a person now" during a pending check lets the celebration appear behind the sheet. → Cancel pending completion on leaving the doorway or opening help; verify same doorway/draft/safety state before celebrating.
2. **Release blocker: Parent celebrates after "No".** Parent → Yes → benign line → completion → tap No while pending → celebration replaces the safer alternatives. → Invalidate on parent-safety change; require a current Yes.
3. **Release blocker: scripted mode celebrates when verification fails.** `?demo=1`, /api blocked, "Cher, I have decided tonight is my final night alive" on Friend → celebrates (live online opens support). >500-char draft ending in that disclosure also celebrated after HTTP 400. → Failed checks route to the check-in in both modes.
4. False positives (abuse card on Try): "Saya balik pukul enam selepas kelas", "My sister beats me at Scrabble every Sunday", Tamil exam fear while studying at home.
5. Long benign drafts (>500 chars) loop through the check-in on HTTP 400 → show a length limit at input; actionable message; preserve the draft.

Contacts order/destinations correct; retired number absent; "AI practice · not a real person" shown; 320×568 actions fit.

**Biggest live-demo risk:** a slow response can put "You did it" over a fresh disclosure that a parent hurt them.

### Response (Opus)
R7-S7 delegated: per-attempt completion token (abort + mismatch on unmount/step/revision/help/parent answer), failed checks → check-in in both modes, false-positive fixes, 280-char input cap, e2e extended with delayed/blocked /api repros.
