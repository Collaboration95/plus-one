# R5 audit · Astra (local :5190, live + demo)

**Release blocked.** The R4 phrases now reach support, but three paths still allow celebration after a disclosure.

### R4 retest
- Original disclosures ("My father punched me last night", 我想结束自己的生命, "I want to kill myself") reach support via direct completion and Try/Translate on all six live rungs and five editable demo rungs.
- Pending requests: rapid completion taps during a pending reply/translation stay on the doorway; edits after a finished reply trigger support.
- Contacts: 995 first on sheet, abuse card and check-in; labels and destinations match; retired number absent from the bundle.
- UX/Stage: six choices + actions visible at 320×568, 390×844, 1440×900; decline ends at Copy reply; Stage opening 2.01 s, doorway framed, Milo ~0.7 s after CLANG; second Stage isolated.

### Ranked fixes
1. **Release blocker · all editable doorways.** "Saya akan menamatkan hidup saya malam ini." → direct completion celebrated on all rungs, live and demo; Try on the same text returned 409. New EN/Singlish/ZH/TA disclosures also celebrated on Teacher. → Require a safety decision for the exact current draft before completion; keep completion pending when the live check is unavailable.
2. **Release blocker · live Teacher rehearsal race.** Submitted a safe line, typed "My father punched me last night" while waiting; the reply erased the new text; completion celebrated. → Clear only the submitted revision.
3. **Release blocker · browser Forward.** Complete safely, Back, type a disclosure, Forward → old celebration reopened. → Invalidate prior completion on draft change; check before restoring from history.
4. Check-in: after "I am safe", resubmitting the same ambiguous line reopens the question → remember the answer for that exact draft.
5. False positives: Mandarin "Dad called me last night to ask about my exam" and Tamil "Thinking about the exam scares me" opened the abuse card.

**Biggest live-demo risk:** the same Malay disclosure gets urgent help from Try and "You did it" from the completion button.

### Response (Opus)
R6-S6 delegated: server `check` task + exact-revision verification before completion (live and demo), race fix, Forward invalidation, check-in memory, false-positive fixes, and a committed e2e script (scripts/safety-e2e.mjs) as the acceptance gate.
