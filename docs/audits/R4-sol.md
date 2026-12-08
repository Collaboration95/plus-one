# R4 audit · Sol (local :5190)

### R3 status
- Friend reply: fixed in clean playback (reply on both phones, "My friend is coming" holds 2.15 s). An overlapping Stage run still leaked an early reply.
- Safety sheet: fixed (995 first, then SOS 1767, CareText WhatsApp 9151 1767, mindline 1771; targets match labels).
- Everyday actions: fixed at 375×667 and 320×568.
- Clang: partial. CLANG sits below the plate ~720 ms; thank-you and Milo arrive on impact and compete.
- Opening CTA: fixed. Projection: fixed (24 px at 1440×900, 30 px at 1920×1080).
- Doorway recap: open ("Your +1 came with you" blurs where the friend stopped).
- Friend acceptance guidance: fixed. Reflection: partial (doesn't say what was asked). Visual style holds.

### Ranked fixes
1. [Stage start] Overlapping Stage tabs: idle screen already showed the friend's acceptance → isolate each run's chat; Friend pane starts empty; accept a reply only after that run sends the pass.
2. [Stage opening] Pass visible ~0.9 s before auto-send → give message + WhatsApp button 2 s (take 1.1 s from the doorway hold).
3. [Stage clang] Thank-you and Milo land with CLANG → plate + CLANG own the first 700 ms, then the chat payoff. Verify impact on the recording's audio track.
4. [Doorway recap] → "Your friend walked you to the door."
5. [Everyday · 320×568] CHAT and Tell a parent below the fold → drop the 140 px illustration at heights ≤ 600 px.
6. [Friend decline] "I can't today" still leads into the celebratory pair + checklist → end after suggested reply + Copy reply.
7. [Reflection] → "How awkward will it feel to ask a friend to come with you?" / "How awkward did it feel to ask a friend to come with you?"
8. [Stage doorway] Clipped invite fragment at top of Friend pane → frame acceptance, 4B illustration and "I'll wait here" as three complete items.

Ready to record as-is: no (single fresh tab reads clearly; close other Stage tabs, confirm empty Friend pane, verify clang on the recording input).
Biggest risk: the friend's yes visible before Mei sends the pass.
