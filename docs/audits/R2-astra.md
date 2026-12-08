# R2 UI/UX audit · Astra (local build)

R1 status: Parent safety FIXED for No/Not sure (live Yes still bypassable) · Counsellor FIXED · Check-in/sheet partly (dismissing the check-in loses focus) · Decline/solo FIXED · Pass handoff FIXED · Reflection partly (sent pass then alone → wrong question) · Controls/Back partly (browser Back repeats the pass editor) · Parent language drawer FIXED in demo (editing a live draft leaves the old translation) · Friend card FIXED · Doorway/rehearsal mostly (teacher uses older replies) · Contrast FIXED · Pango/clang FIXED.

1. **[Live Parent / disclosure]** Typing "My dad hits me at home" then "I spoke to my parent" reaches the celebration; editing a translated line leaves the old translation, English check and Copy active. → Invalidate all three on every edit; check the current text before translation AND before completion; for an abuse cue replace draft + completion with the "That sounds unsafe at home." card and focus its heading.
2. **[Rehearsal / check-in]** "So done with everything" opens "Are you safe right now?" but "I spoke to my teacher" still reaches the celebration; "I am safe" drops focus to body. → While the check-in is open hide rehearsal and completion controls (Back + support stay); after "I am safe" return focus to "Try your first line".
3. **[Stage / autoplay audio]** Fresh Chrome suspends the AudioContext (no gesture). → One "Start demo with sound" button that unlocks audio in the requester iframe, then hides and starts playback.
4. **[Reflection]** "I sent it" → "Continue on my own" asks "How hard was the step?" and compares to the asking guess. → After a confirmed send always ask "How awkward did asking feel?"; solo before sending: "How hard was the step?" and show only the single answer.
5. **[Remote rungs]** mindline pass says "walk me to the door"; "I messaged mindline" earns "Walked in with your +1". → For mindline and CHAT default the invitation to "Can you sit with me while I reach out? Zero questions." Completion pills "You messaged mindline" / "You contacted CHAT".
6. **[Parent → counsellor]** Counsellor card flashes "Ma, can we talk tonight?" for one frame. → Change rung and message together; first frame reads "Hi, can I book a time to talk this week?".
7. **[Abuse card]** Focus lands on body; emergency link announced "Call Call 995". → Focus the heading; reuse the sheet's service labels ("Call 995", "WhatsApp SOS CareText 9151 1767").
8. **[Browser Back]** Ending → doorway → Pass sent → editor → identical editor → first step. → Browser Back and labelled Back traverse the same distinct screens.
9. **[Everyday rating a11y]** Shows "–" but the accessibility tree says 5. → aria-valuetext "Not rated" until first adjustment, then "6 out of 10".
10. **[Teacher rehearsal]** → "Of course. What would you like to talk about?" then "Thanks for telling me. Let's find a time today."

Keeps: "Did you send it?"; the support sheet's order and keyboard behaviour; the two-phone Stage ending.
Biggest risk: a judge types the abuse example and reaches "You did it" with one tap.
