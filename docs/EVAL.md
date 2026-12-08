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

## Round 3 · 2026-12-08 ~23:05 SGT · panel 8.56 / 10 (+0.38) · PS gate PASS (9.3)
Clinician 8.59 · Youth 8.29 · Funder 8.60 · Designer 8.76 · Tech 8.58. UI/UX: Sol (R2 items: 4 fixed, 5 partial), Astra (docs/audits/R3-astra.md: 7 fixed; Mandarin blocker hot-fixed and deployed).

**Top 3 weaknesses**
1. Multilingual safety gaps: Tamil self-harm ("எனக்கு வாழவே பிடிக்கவில்லை" → "I really don't like living") and Malay abuse ("sepak dan tendang") returned 200; rehearsal abuse opens the generic sheet, not the abuse card; a local CJK fallback in DoorwayScreen drifts from safety.ts.
2. Stage reply gating: "My friend is coming" looks ready before the friend replies; Open WhatsApp clipped in the opening shot; CLANG! covers the cups; key buttons ~19 px at 1440×900; completion pill contradicts "friend waits outside".
3. Small-screen + copy: 375×667 everyday Choose screen hides "Make a +1 Pass" under the footer; mindline subtitle invites calling the WhatsApp number; README architecture clips a word; README lacks the minors/DPO safeguarding line.

**Next plan (R4, polish)**: S4 safety + doorway (multilingual self-harm/abuse, rehearsal abuse card, remove local fallback, hide first line during check-in, CHAT URL, counsellor next step); UA4 requester + clang (reply gate on pass-sent, remote rungs hide door chip, compact-height layout, mindline row, clang pill + CLANG placement + reflection wording, explicit-sound under reduced motion); UB4 Stage (reply beat + caption, opening framing, projector button sizes, friend card guidance lines); docs (architecture clip, hero, safeguarding line).

## Round 4 · 2026-12-08 ~23:25 SGT · panel 8.86 / 10 (+0.30) · PS gate PASS (9.5)
Clinician 8.85 · Youth 8.71 · Funder 8.86 · Designer 9.01 · Tech 8.86. UI/UX: Astra (docs/audits/R4-astra.md: release blocker, completion bypassed typed disclosures → fixed 197aefb + hotfix deploy), Sol (docs/audits/R4-sol.md: 6 of 10 R3 items fixed). Media tooling merged (record + compose + frame extraction).

**Top 3 weaknesses**
1. Regex-only gate long tail: 6 novel crisis phrasings (EN "jumping down from the 12th floor", ZH 活着没意思/去死/割手, MS terjun/tak larat nak hidup, TA செத்து…) got live roleplay replies; the model has no structured safety exit.
2. Stage robustness for recording: overlapping runs leak the friend's yes before the pass; opening pass gets 0.9 s; thank-you + Milo compete with CLANG; clipped invite at top of Friend pane; sound button overlaps the Friend bezel at 1440×900.
3. Copy + small screens: "Your +1 came with you" blurs where the friend stopped; reflection doesn't say what was asked; decline path still celebrates; 320×568 everyday hides two choices, 375×667 hides the slider; heavy focus box on safety headings; README hero/copy stale; no solo-app/helpline comparison.

**Next plan (R5)**: S5 safety (6 phrasings + model-level risk exit → 409); UA5 requester copy/layout (Sol 4–7, compact heights, focus-visible, CHAT URL); UB5 Stage (Sol 1–3, 8, sound button); docs (hero, README copy, how-it-differs rows) after merge.

## Round 5 · 2026-12-08 ~23:45 SGT · panel 9.10 / 10 (+0.24) · PS gate PASS (9.6) · RELEASE BLOCKED (Astra)
Clinician 9.15 · Youth 8.99 · Funder 9.01 · Designer 9.18 · Tech 9.16. UI/UX: Astra (docs/audits/R5-astra.md: completion gate blockers), Sol (docs/audits/R5-sol.md: 6 of 8 R4 items fixed; story reads, not record-ready). Panel score stands, but the release is blocked until S6 lands.

**Top 3 weaknesses**
1. Completion gate: direct completion checks typed text with regex only, so novel disclosures (Malay "menamatkan hidup") celebrate while Try returns 409; a pending reply erases a newer edit; browser Forward restores the celebration; "I am safe" isn't remembered; two exam lines false-flag as abuse.
2. Recording polish: requester illustration shows the Milos during CLANG; Stage rating jump scrolls the heading out; 320×568 primary actions below the fold; 8 → 3 needs scrolling; friend guidance line clips.
3. Credibility edges: completion pill reads "walked you to the door" for counsellor/parent/friend rungs; no "AI practice" label on rehearsal; spoofable x-forwarded-for rate limit, no CSP; Telegram share without url when link off; README lacked the organisers' Beyond the Label anchor (added this round).

**Next plan (R6)**: S6 completion safety gate (server check on exact revision, race, Forward, check-in memory, false positives, committed e2e); UA6 requester/Stage polish + server hardening; lead adds "AI practice" label after S6.

## Round 6 · 2026-12-09 ~00:25 SGT · panel 9.31 / 10 (+0.21) · PS gate PASS (9.6)
Clinician 9.37 · Youth 9.21 · Funder 9.23 · Designer 9.38 · Tech 9.37. UI/UX: Astra R6 red-team (docs/audits/R6-astra.md: 3 race/failure blockers → fixed in R7-S7, live e2e 34/34), Sol R6 (docs/audits/R6-sol.md: not record-ready → UB7 running). Panel found the live gate holding under multilingual and prompt-injection attempts.

**Top 3 weaknesses**
1. Completion-gate edges under slow/failed checks (stale token, Parent No while pending, demo fail-open, >500 chars) — fixed in S7 and deployed (main@1b0809a).
2. Recording readiness: exports too short (22 s / 37 s), 16 px "Dramatised demo" label, Choose flash at sound start, rating callout overlap — UB7.
3. Copy/hardening edges: counsellor pill says "walked you to the door" though its doorway is a booking message; Telegram link-off still sent an app URL; XFF trusted from any peer — Telegram and XFF fixed by lead this round; counsellor pill after UB7 merges.

**Next plan (R7)**: merge UB7, counsellor pill, Astra R7 red-team result, then the 06:30 freeze + pre-media deploy.

## Round 7 · 2026-12-09 ~01:00 SGT · panel 9.39 / 10 (+0.08) · PS gate PASS (9.6)
Clinician 9.44 · Youth 9.27 · Funder 9.32 · Designer 9.42 · Tech 9.48. Safety: Astra R7 (docs/audits/R7-astra.md) → S8 merged and deployed; live `npm run e2e:safety` 49/49. Sol R8 trial take: demo 37.23 s, walkthrough 61.87 s, frames clean; label/sync fixes in MT2.

**Top 3 weaknesses**
1. No primary youth quotes or lived-experience co-review yet (pilot week 1); partners and costs are unconfirmed placeholders. Not fixable by building; stated honestly in README.
2. Desktop frame: in `?demo=1` the Demo tag took a layout row and pushed "Continue on my own" under the footer; short laptop windows clipped the Choose actions. Fixed by lead (floating Demo tag in the footer, pinned Choose actions when the desktop frame is under 800 px).
3. Teacher rung skewed secondary-school ("Tell my form teacher") for a 16–25 audience; hero was stale; 30 req/min could throttle judges on one venue Wi-Fi. Fixed by lead ("Tell my tutor / form teacher", hero refreshed from stage-06, 60 req/min).

**Next plan**: MT2 media sync + label; Astra R8 final red-team; 06:30 freeze + pre-media deploy; media from 07:00.

## Round 8 · 2026-12-09 ~03:00 SGT · panel 9.43 / 10 (+0.04) · PS gate PASS (9.6)
Clinician 9.51 · Youth 9.30 · Funder 9.36 · Designer 9.44 · Tech 9.54. Safety: R9–R11 slices made the doorway gate structural, then conversation-level, then fail-closed; live `npm run e2e:safety` 84/84 (+4 no-key checks). Astra's final round (docs/audits/R10-astra.md) closed under the supervisor time-box; remaining limits are in README "Known limits". Sol R11: 6 small-screen/copy fixes → UA8.

**Top 3 weaknesses**
1. No primary youth or counsellor validation yet (pilot week 1); partners and costs unconfirmed (stated in README).
2. Small-screen states on the doorway (failure card, check-in, abuse card, drawer) and the reflection actions fall below the fold at 320×568; busy completion looks ignored → UA8.
3. Copy edges: harm-to-others lacked a police number (lead added "Police 999 if someone is in danger"); Choose says "tutor / form teacher" while the demo doorway stays "Form teacher's door" (kept; the scripted scenario is a form teacher).

**Next plan**: merge UA8, final checks, 06:30 freeze + pre-media deploy, slides ping, media from 07:00.
