# Plus-One — SPEC (v2 finalist D, canonical)

**Pitch:** Want company for the first step? Send one friend a +1 Pass.
**Deck hook:** In NPHS 2025, 86.9% of residents aged 18–29 said they would seek informal support if unable to cope with stress. Invite someone you already trust to walk with you.
**Repo:** reuse `parrot-first` (Collaboration95/parrot-first); rename at the build thread's discretion. v1 spec: hack/finalists/parrot-first/SPEC.md. Gen-2 detail: hack/v2/ideas/gen2/D-plus-one.md (variant `plus-one-pango`). Red team: hack/reviews/v2-gen1.md.

## The problem moment
The bell has gone. You want to tell your form teacher you're struggling. Walking up **alone** and finding the first words feel hard. On another day the step is contacting the school counsellor. Asking a friend for company feels like a burden.

## Who
A student aged 16–25 who wants company for a first step, from telling a parent or tutor to contacting a counsellor, mindline 1771 or CHAT. Offer a "spotter" skin as an option.

## The one flow (5 screens)
1. **Step + paiseh meter.** Pick a rung on the **help-seeking ladder**: `Ask a friend for a proper talk` · `Tell my tutor / form teacher` · `School counsellor` · `mindline 1771 (WhatsApp)` · `CHAT` · `Tell a parent`. In the demo, select the form teacher first. Show the school counsellor as a separate second example. Drag "how awkward will asking a friend be?" (1–10).
2. **Build the +1 Pass.** At the top: **"Need urgent help now?"** (995 first for immediate danger, then the support contacts below). Tap boundary chips: `Zero questions` · `Don't read my screen` · `Kopi after` · `Just walk me to the door`. **The output is a natural chat message you send yourself** to one friend through WhatsApp or Telegram, e.g. "eh can you come with me somewhere? zero questions, kopi after 🙏". Preview it with the optional generic "how to be my +1" card link. Keep the reason, symptoms, service, venue, names, time and tracking IDs out of the pass, URL and preview. Arrange details in a separate private chat reply, e.g. "meet at the canteen 3:30?". "Continue on my own" and "Cancel" are always available.
3. **Friend's Wingman card** (the friend's phone). Three moves: **1. Sit beside / walk to the door. 2. Don't peek or quiz. 3. Mark the win, then kopi.** Plus the line "You're a friend, not their counsellor." The friend gets two equally visible buttons, **"I can come"** and **"I can't today"**, with no explanation needed. The friend card also shows "Need urgent help now?" (995 first). The friend's answer goes back through the chat itself, since a tap on one phone can't notify the other.
4. **Doorway** (together or solo). In the main scene the friend waits outside while the requester speaks to their form teacher. In the school-counsellor example, open the booking page on the requester's phone. The mindline rung opens WhatsApp. Copy a first line only if requested. Optional: "practise your first line", a two-turn rehearsal (the v1 Parrot First mechanic, now a drawer). The optional Parent drawer opens with **"Is it safe to tell them?"** No or Not sure offers the school counsellor or mindline. Yes offers a Mandarin, Malay or Tamil first line with an English back-translation to check.
5. **Clang + reflection.** Tap "Sent / walked in". **CLANG**: the iron **"CAN TAHAN"** plate falls off Pango. An optional "How awkward was asking, really?" lets you enter your real number, even if it's the same or worse. The demo's 8 → 3 is labelled fictional. Pango clinks an iced Milo with the friend.

The safety screen is reachable from every screen.

## Wow moment (projector, split screen, 20 s)
The requester sends a zero-questions +1 Pass → the friend opens the Wingman card and replies in chat → the two walk to the form teacher’s door and the friend waits outside → **CLANG**, the plate drops → the student enters 3. Label the ratings **"Fictional example: 8 → 3"** on screen. After the clang and reflection, cut to the separate school-counsellor rung.

## Character
**Pango**, a Sunda pangolin slumped under a clunky iron plate stamped "CAN TAHAN". [NParks on Singapore's native pangolin](https://www.nparks.gov.sg/florafaunaweb/fauna/2/1/212)
- **Poses:** Armoured (slumped) · Wingman walk (standing tall beside a mate) · Unarmoured win (plate on the floor, Milo) · **Still** (safety: seated, grey, no props).
- **Voice:** "Even pros bring a spotter." · "Zero questions. Just sit beside." · "Drop the plate." · "Your words. Your send."

## PS mapping
| Outcome | Screen | Behaviour metric | Barrier |
|---|---|---|---|
| ③ Help-seeking as strength (hero) | 1, 4, 5 | Seven-day self-report from all enrolled requesters, with separate counts for formal contact, visit attendance, accompaniment and conversations with family, a tutor or a friend. Include solo contacts and missing follow-ups. Optional GHSQ items measure intentions. | Self-reliance stigma ("help = weak"), uncertainty |
| ① Concrete, respectful action | 3 | Track invitation sent, accepted, declined or unanswered separately from whether the friend came. | Uncertainty for the friend ("what do I do?") |
| ② Inclusive spaces | 2–3 | Ask each person privately about pressure and unwanted disclosure, and whether the friend respected the requester's boundary. | Stigma (gossip), norms (solo is "normal") |

## Evidence (safe wording only)
- **Gulliver 2010 (verified):** "A review of 22 studies identified stigma, difficulty recognizing symptoms, and self-reliance among youth help-seeking barriers." Encouragement from others was a facilitator.
- **NUS (organiser reference):** NUS's summary of Chua and Lee's 2024 study identifies attitudes, stigma and self-reliance as relevant to mental-health help-seeking intentions among the Chinese young adults surveyed in Singapore. [NUS summary](https://fass.nus.edu.sg/swk/news/) · [Paper](https://doi.org/10.1080/29949769.2024.2442577)
- **NCSS 2026:** "NCSS reports that social-circle encouragement can influence young adults' help-seeking."
- **SG:** the hackathon brief cites a Beyond the Label evaluation suggesting a gap between awareness and supportive attitudes. Resource awareness was reported as **94.1% of 2,087 BtL programme participants (FY2025, secondary press)**. The original evaluation could not be independently verified. MOH reported in 2026 that 70% of young persons with mental health symptoms did not seek professional support, citing the 2024 National Youth Mental Health Study.
- **NPHS (verified, hack/v2/research/stats-round2.md):** "In NPHS 2025, 86.9% of residents aged 18–29 said they would seek informal support if unable to cope with stress. Among residents aged 18–74, willingness to seek help from healthcare professionals was 53.6%, down from 64.0% in 2024." Informal support includes friends, family and others. These figures measure stated willingness.
- **Pang et al. (2017):** "In a 2016 survey of 940 Singapore students aged 14–18, 35.1% anticipated that most friends would see them as weak if they thought they had a mental illness."
- **Asking for help:** Studies of general requests suggest people can underestimate others' willingness to help and how positively helpers feel. The fictional rating is separate from these findings. [Flynn and Lake (2008)](https://doi.org/10.1037/0022-3514.95.1.128) · [Zhao and Epley (2022)](https://doi.org/10.1177/09567976221097615)
- **Precedent:** NYP's counselling FAQ suggests offering to accompany a friend to a first session. MindSG suggests accompanying a friend to a first consult in its addiction guidance. NUS has trained Peer Student Supporters. Plus-One lets the person seeking help ask for company and choose the friend's role. [NYP FAQ, question 3](https://mynypportal.nyp.edu.sg/en/se-counselling-prelogin/scg-appointment-booking.html) · [MindSG](https://www.healthhub.sg/programmes/mindsg/caring-for-others/my-friend) · [NUS](https://fass.nus.edu.sg/philo/support-services/)

The core pass and Wingman card work without a model. Rehearsal and multilingual first lines are optional and can use reviewed fixed phrases.

## Safety
- Two-beat gate (`safety.ts`, before any model call). Clear risk shows Still Pango and help now. Ambiguous input gets a check-in with help visible.
- Persistent "talk to a person now": **995 first** for immediate danger · **SOS 1767** · **SOS CareText WhatsApp 9151 1767** · **mindline 1771** (WhatsApp +65 6669 1771).
- Plus-One is for a *first step*, not a crisis. "Need urgent help now?" sits before sharing and on the friend's card, so either person can bypass the pass. The first pilot tests uptake, unwanted pressure and disclosure risk.
- The Wingman card protects the friend: "You're a friend, not their counsellor."

## Privacy
- No accounts and no server database. Use the same neutral friend-card link for everyone. Show selected boundaries in the invitation text. Recipients can forward messages or guess the destination.
- Keep real rehearsal and Parent text on-device or use reviewed fixed phrases. Copy the first line at the requester's choice and explain that the clipboard or receiving app may retain it. Local ratings expire after seven days.
- Keep friends' messages out of model inputs. Use fictional text for cloud demonstrations.

## What we added to fit the PS (vs v1 Parrot First)
- Kept: the 390px PWA shell, `/api/llm` + demo mode, `safety.ts`, the local-copy handoff, and the 2-turn rehearsal (now optional).
- Added:
  - the **+1 Pass** and **Wingman card**, which make a solo help-seeking tool a two-person behaviour (outcome ① + ②)
  - boundary chips, so no disclosure is needed
  - Pango's **CAN TAHAN** clang as "help-seeking is strength" (outcome ③) + the spotter/NS skin
  - the optional before-and-after awkwardness reflection
  - the optional multilingual Parent option

## Distinctness
| | A Hi-Lite v2 | B Care Label | **D Plus-One** |
|---|---|---|---|
| Who's struggling | the friend | anyone | **me** |
| When | the 1 am text | calm day → read on rough days | **before the scary step** |
| Hero | ① support | ② inclusion | **③ help-seeking** |
| Wow | highlighter | stitched tag | **+1 Pass + clang** |

## Pilot + cost
- **Proposed outreach:** CCSS's CareCounselling & Training and CareYouth teams, one polytechnic or ITE wellness office to consider a booking-page link, and PAYM Sengkang East Youth Network to try printable pocket cards.
- **Month 1:** in week one, seek co-review with counsellors and a target of 5–8 young people with lived experience. In weeks two to four, propose a feasibility pilot with requesters and friends aged 18+. Compare the pass with an ordinary private invitation. Both groups get the same accompaniment advice and booking link on the requester's own screen. Ask all enrolled requesters the separate day-seven questions and assess uptake, pressure and unwanted disclosure.
- **Cost:** budget up to S$400 per year for core static hosting and domain costs in a 10,000-session scenario. Allow S$0.15 per printed card as a budgeting placeholder. Hosting and printer quotes are to verify. Budget separately for optional model use and pilot staff time.
