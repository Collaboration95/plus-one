# Round 2 plan · design lead decisions (binding for all R2 slices)

Inputs: `docs/audits/R1-sol.md`, `docs/audits/R1-astra.md`, panel in `docs/EVAL.md`. Where they disagree, these calls win.

## Global (UI-A applies in `src/styles.css`; everyone follows)
- **Contrast:** text on terracotta buttons/selected rows/chips is ink `#2B2350` (not white). Terracotta stays `#E0703A`.
- **Hit areas:** every tappable ≥44×44 px (safety links, footer, chips, rating buttons, slider thumb area, solo/cancel links).
- **Selected state:** checkmark + terracotta fill on selected rung and chips (`aria-pressed` kept).
- **Spacing:** 20 px mobile gutter, 16 px gaps inside a group, headings/art within ~12 px of their card. Kill big empty bands; art fills them.
- **Pango sizes (mobile):** opening 140 px wide, friend pair / door scene ~260 px wide, win/clang scene ~280 px wide. Stage phones inherit.
- **Step dots:** display only (not buttons). A labelled **Back** (44 px) top-left on screens 2–5.
- **"Talk to a person now":** one persistent 44 px footer action on every screen, both roles.
- **Demo tag:** its own row/corner, never overlapping a heading.
- No gradients, glass, emoji, badges, filler. ≤6 words of UI text per screen besides content and buttons.

## Copy decisions
- Screen 1 title **"Choose your first step"**. Rungs (no numbers): Talk to a friend · Tell my form teacher · School counsellor · mindline 1771 · CHAT · Tell a parent. CHAT is labelled **"CHAT (youth check-in)"**. Slider label **"How awkward will asking feel?"**, everyday default blank-ish (show "–" until moved); demo shows 8 with plain "Fictional example". Button **"Make a +1 Pass"**.
- Screen 2 heading **"Your +1 Pass"**; label **"Message"**; switch **"Add card link"**. Buttons **"Open WhatsApp"** / **"Open Telegram"** → then **"Did you send it?"** with **"I sent it"** / **"Back to my pass"** (demo: same sequence, no navigation).
- After "I sent it": **"Their reply comes in your chat."** + two choices **"My friend is coming"** / **"Continue on my own"**; after a decline (Stage only knows this) also **"Ask another friend"**.
- Friend card: label "+1 Pass", title **"A friend asked for company"**; moves (keep spec): 1 **Sit beside them or walk them to the door** · 2 **Don't peek or quiz** · 3 **Mark the win, then kopi**; line **"You're a friend, not their counsellor."** Two equal outlined 48 px buttons **"I can come"** / **"I can't today"** + "No explanation needed." Replies: **"I can come. Where should we meet?"** / **"I can't come today."** Standalone card: **"Copy reply"** → "Copied. Paste it in your chat." plus Open WhatsApp / Open Telegram.
- Doorway titles + completion labels per step: friend "Talk to your friend" → **"I spoke to my friend"**; teacher **"Form teacher's door"** → **"I spoke to my teacher"**; counsellor **"School counsellor"** → **"I asked for a slot"**; mindline → **"I messaged mindline"**; CHAT → **"I contacted CHAT"**; parent → **"I spoke to my parent"** (only after Yes).
- Counsellor: no fake link. Card "Your message" → "Hi, can I book a time to talk this week?" + **"Copy message"**. Demo/Stage may show a labelled "Example booking page" preview card, never an external link.
- Parent: "Is it safe to tell them?" Yes / No / Not sure. No / Not sure → **"Who would you feel safer talking to?"** School counsellor · Message mindline · Back to my steps; **no completion button**. Yes → **"Choose a sample opening line"** (scripted chips) or type your own (live mode only), language chips 中文 / Melayu / தமிழ், full wrapping line + **"English check"** above **"Copy line"**. Abuse cue (`risk === 'abuse'`) → `ABUSE_COPY` card + School counsellor + support rows, no draft.
- Reflection: **"Your guess: 8/10"** (only if they rated), then **"How awkward did asking feel?"** (solo without inviting: **"How hard was the step?"**), ten unselected buttons, Skip. After a tap reveal **"8 → 3"** big (48 px mobile). Demo adds the plain line **"Fictional example"** right above it. Remove bars and Guessed/Actual labels. Final buttons **"Replay clang"** (secondary) / **"Choose another step"**.
- Safety sheet: title "Talk to a person now", Still Pango 56 px beside it; first row **"Call 995"** / "Immediate danger" within 120 px of the top; then SOS 1767 (24h call), SOS CareText (WhatsApp 9151 1767), mindline 1771 (call or WhatsApp). 48 px actions, focus trap, Escape/Back closes, focus returns to opener, accessible names include the service.

## Wow (UI-C + UI-B)
- **Door scene:** new illustration: a classroom door (frame, small window, "Form 4B"-style plain plate is fine) with Pango (armoured) at the threshold and the lavender friend waiting outside leaning on the wall. Solo variant: Pango alone.
- **Clang:** hold plate 180 ms, drop ~100 px in 300 ms, one big "CLANG!" (≥44 px) at impact, one short metallic hit sound (Web Audio synth, no files), screen does NOT shake/zoom. Hold cracked plate + Milo 700 ms, then fade in the rating card. Reduced motion: landed pose, no sound unless tapped Replay.
- **Stage:** phones bigger (fill ~88% of 1080 height), friend phone reacts at the clang (an incoming bubble from the requester: "Done. Thanks for coming." and the friend's Milo moment), captions 40 px.

## Test ids (keep all existing; add these)
`back`, `sent-confirm` ("I sent it"), `sent-back`, `friend-coming`, `go-solo`, `ask-another`, `copy-reply`, `copy-message`, `parent-yes`, `parent-no`, `parent-unsure`, `sample-line-0`, `lang-zh`, `big-result`.
`walked-in` stays the test id of the step-specific completion button. `send-whatsapp` stays on "Open WhatsApp".
