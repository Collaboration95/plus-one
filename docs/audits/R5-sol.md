# R5 audit · Sol (local :5190)

### R4 retest (3 Stage runs at 1920×1080 / 1440×900, second tab open; requester at 320×568, 375×667, 390×844)
1. Run isolation: fixed (friend chat empty every time; yes after the pass, held ~2.15 s).
2. Pass opening: fixed (~2 s). "Did you send it?" flashes ~0.75 s.
3. CLANG and payoff: partial. Thank-you + Milos arrive ~700 ms later, but the requester illustration already shows the cups during CLANG.
4. Doorway recap: fixed ("Your friend walked you to the door").
5. Everyday choices: fixed at 320×568 (slider below the action area there).
6. Friend decline: fixed at all three sizes.
7. Reflection wording: fixed; Stage requester pane jumps up when 3 is selected.
8. Stage doorway: fixed; reads without narration.

### Ranked fixes
1. [Stage start] Sound-start takes flash Choose ~0.2 s → trim to the first stable "Your +1 Pass" frame; park the pointer outside the capture.
2. [Stage audio] Preview recordings had no audio track → verify impact on the real recorder or mix the CLANG audio in the edit.
3. [Stage result] Selecting 3 scrolls the heading out of the phone → reserve space for the result; 200 px illustration in the Stage iframe (from 280 px).
4. [Stage CLANG] Cups give away the payoff → reveal them when the thank-you arrives.
5. [Requester · 320×568] WhatsApp starts 120 px below the fold; Doorway action shows 1 px → pin the primary action above the footer on each screen.
6. [Requester result] 8 → 3 needs scrolling at 320×568, clips at 375×667 → scroll into view on rating select.
7. [Friend accept] Repeated checklist clips in Stage and shorter phones → keep "Walk with them or sit beside them. Let them decide what to share" directly below the reply action.

Ready to record as-is: no. Story reads on its own; trim the startup flash and verify CLANG is audible in the exported clip.
