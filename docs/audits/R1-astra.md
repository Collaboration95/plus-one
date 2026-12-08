# R1 UI/UX audit · Astra (gpt-6.2-astra, high)

1. **[Parent doorway]** "No" still leads to a celebration (No → "Sent / walked in" → "You did it solo"). After No / Not sure show "Who would you feel safer talking to?" with School counsellor, Message mindline, Back to my steps. No completion action on this branch until another step is chosen.
2. **[School counsellor]** "Open booking page" → DNS error (example.edu.sg). Without a verified school URL show "Copy booking request" with "Hi, how do I book a time with the school counsellor?".
3. **[Practice check-in + support sheet]** Focus stays behind the check-in/sheet. Focus "Are you safe right now?" on appear, seated grey Pango there, first link "Call 995". Full sheet: contain focus, Escape and Back close it, return focus to opener. Accessible names include the service.
4. **[Friend decline + solo]** "I can't today" leads straight to "Together". After a decline offer "Continue on my own" and "Ask another friend". Solo mode: one Pango at the door and one Pango beside the fallen plate (art and alt text).
5. **[Pass handoff]** A share tap immediately claims "Pass sent". Buttons "Open WhatsApp" / "Open Telegram"; on return ask "Did you send your pass?" → "I sent it" / "Back to my pass". Then "Their reply will come in your chat". Demo uses the same sequence.
6. **[Reflection]** The app answers before the student. Show "Your guess: 8/10", then "How awkward did asking feel?", ten unselected choices, Skip. "Fictional example: 8 → 3" separate, demo only. Hide the asking question if the student went solo before inviting anyone.
7. **[Phone controls]** 44×44 px hit areas for urgent help (20 px now), footer help (24), slider (24), solo/cancel (25), chips (34), rating (38), dots (10). Dots passive; add a labelled Back action (browser Back currently leaves the flow).
8. **[Parent language drawer]** Demo invites free text then returns a different sentence. In scripted mode remove free text: "Choose a sample opening line", e.g. the equivalent of "Could we talk for a minute?" in each language. "English check" directly above "Copy line".
9. **[Friend card]** Mint "I can come" vs plain decline. Two matching outlined 48 px buttons, checkmark on selected. Decline reply "I can't come today." (no apology written for them).
10. **[Doorway + rehearsal]** Step-specific completion: "I spoke to my friend", "I spoke to my teacher", "I requested a slot", "I messaged mindline", "I contacted CHAT", "I spoke to my parent". Teacher rehearsal: turn 1 "Of course. What would you like to talk about?", turn 2 "Thanks for telling me. Let's find a time today." Rename "Use my line" → "Use my opening line".
11. **[Contrast]** White on terracotta 3.21:1 → dark text (`#241C40` on `#E0703A` = 4.98:1). Checkmark on selected rung and chips. Demo badge on its own row.
12. **[Pango + clang]** Opening Pango 86 px; target ~112 px opening, ~168 px win. Keep 900 ms drop, hold landed plate + Milo, keep Replay clang; reduced motion shows the landed pose immediately.

Keep: "Cher, got a minute?"; the live invitation preview + optional neutral link; the quiet support sheet.
Biggest risk: the counsellor booking tap shows "This site can't be reached".
