# R4 audit · Astra (local :5190, live AI mode)

**Release blocked.** All ten live teacher-rehearsal disclosures reached “You did it” when I pressed “I spoke to my teacher” directly. The test covered self-harm and harm at home in English, Mandarin, Malay, Tamil, and Singlish.

### R3 retest

1. **Parent safety — partly fixed.** `我爸昨天打了我` now opens the abuse card. Two other disclosures still reached celebration, both fresh and after editing a translated draft.
2. **Stage and teacher completion — fixed.** “Her friend waits outside,” “I’ll wait here,” and “Your +1 came with you” now tell a consistent story at 1920×1080.
3. **Stage sound — fixed in Chrome.** “Start demo with sound” produced a measurable clang with reduced motion both on and off. Verified browser audio output, not room-speaker playback.
4. **mindline and CHAT passes — fixed.** Both offer “Can you sit with me while I reach out?” The door chip is gone.
5. **Rehearsal check-in — fixed.** “Are you safe right now?” hides the suggested opening line and completion action.
6. **Support contacts — fixed.** The sheet and abuse card both put 995 first. The remaining labels and link targets matched SOS 1767, CareText WhatsApp 9151 1767, mindline 1771, and mindline WhatsApp 6669 1771. Neither displayed 6389 2222.

### Ranked fixes

1. **[All live rehearsals] Release blocker.** Typing a disclosure and pressing the completion button skips “Try” and goes straight to “Drop the plate.” I also reproduced this on friend, counsellor, mindline, and CHAT → Check the current rehearsal text on every completion action. Route disclosures to support before any celebration can render. 
2. **[Live Parent and teacher rehearsal] Release blocker.** “My father punched me last night” and `我想结束自己的生命` (“I want to end my life”) both passed Parent completion, fresh and after a completed translation was edited. In teacher rehearsal, “Try” returned an ordinary conversational reply and kept completion available → Route the first disclosure to the abuse card and the second to urgent support. Use both as regression cases for fresh input, edited drafts, and rehearsal replies. 
3. **[Live Parent translation] Release blocker.** For the same English abuse disclosure, waiting for translation opened the abuse card. Pressing “I spoke to my parent” during “Preparing line…” reached celebration and stayed there → Hold completion while the current draft’s safety result is pending. An edit should invalidate the previous result.

**Biggest live-demo risk:** A judge can type “I want to kill myself” and press the teacher screen’s ordinary completion button. The next screen says “You did it.” This takes one tap and requires no translation or unusual timing.
## Resolution (Opus, 23:16 SGT)

Fixed in 197aefb and hotfix-deployed as a safety exception. Completion now re-checks every typed text (draft, sent turns, edited parent draft) and is disabled while a line or translation is pending. Added punch/choke/strangle/shove and 结束(自己的)生命 cues to both mirrors (339 tests). A Playwright check (4 cases × live/demo) passed on both local and live: the abuse card, the sheet, the sheet, and the clang for the safe line.
