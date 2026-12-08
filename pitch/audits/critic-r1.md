# Critic R1 · four variant decks (v1–v4)

Reviewed 8 Dec 2026. Read-only review: no deck was edited.

**What I looked at.** `taste.md`, `golden.md` and the golden sheets (tftf, Click, Prompt Fu, Common Grounds); `BRIEF.md` including Overrides and Fact-check R0; for each lane `out/sheet.png`, `DETAILS.md`, `lint.txt`, and full-size stills: v1 all of 00–10, v2 01/02/03/05/06/07/09, v3 01/02/05/06/07/08/09, v4 01–09. Motion pairs: v1 00-a and 05-a, v2 00-a, v3 05-a, v4 00-a.

**Not verified.**
- The closing QR target. The decoder on this machine is broken and the URL is not in any `src/` as text. Scan it before export: BRIEF says `https://plus-one.54-251-104-130.sslip.io/`, while fact-check R0 spot-checked a different host (`56-10-183-89.sslip.io`).
- Slides 10 and 11 of v2–v4 were read from the sheet only.
- `compare/compare.png` is clipped at five slides per lane, so the filmstrip judgement uses the four `sheet.png` files instead. Fix the compare tool before showing the user.

Rule tags: **RULE** = breaks `taste.md` or the BRIEF; **TASTE** = my suggestion.

---

## Ranking

| Rank | Lane | Score | Re-skin test |
|---|---|---|---|
| 1 | **v1 After the bell** | **8.5 / 10** | Pass, with one watch item (the sky) |
| 2 | **v4 Pango comic** | **7.5 / 10** | Pass, narrowly |
| 3 | **v3 Two dots** | **6.5 / 10** | Pass |
| 4 | **v2 The +1 Pass** | **5.5 / 10** | **Fail** |

**v1 (8.5).** It is the only lane where the picture is the pitch: a student stopped short of a form teacher's door at 3:30 pm, a draft message struck through, and a friend who only appears once asked. The warmth is right for a protective youth panel, and the world is unmistakably a Singapore school rather than a deck template. It loses points for drawn stand-in phones on slide 3, a crowded slide 4, a text-only slide 8, and a sky-through-the-afternoon journey that sits close to tftf's.

**v4 (7.5).** The plate-drop reveal and the coral-to-mint split on slide 5 are the boldest product-born moments in the set, and its slides 4, 6 and 8 are the clearest versions of those slides in any lane. Headlines are the most legible at distance. It ranks second because Pango is about 130 px tall on a floor strip while the "comic panels" are mostly outlined cards, and because the bottom third of slides 2, 8 and 9 is empty.

**v3 (6.5).** The two-dot idea is the purest statement of "plus one", and the 100-dot blocks on slide 2 are the best needs visual of the four. For this panel it is the wrong temperature: a dark starfield with thin dotted figures reads as a data or AI deck, and the student becomes a dot at a dotted arch. Slides 8 and 9 are mostly empty field, and the fine dot work will not survive 8 m or a PDF thumbnail.

**v2 (5.5).** The travelling pass that collects punches and stamps is the best carry concept on paper. In the stills it is a 250 px ticket whose stamps pile into an unreadable smudge, while everything else is a headline top-left over cream cards on a brown-to-plum gradient. Condensed white Anton on brick red is loud rather than kind, and the arched cream doors on slide 7 read as headstones.

### Why v2 fails the re-skin test

- **Against a golden deck.** Slides 2, 6, 8, 9 and 11 are "headline top-left, dotted rule, cream cards with soft shadows, gradient field". That is the tftf grammar the user already rejected as "slight remasking of the research agent slides". The ticket world survives only as perforated edges and a corner object.
- **Against another lane.** On slides 2, 6, 8 and 9 the layout skeleton is the same as v4's: three stat cards in a row; number tiles, three chips and one phone on the right; three outcome cards; a three-segment strip, two price cards and an invite line. Side by side they are the same deck in different paint. v4 keeps its own grammar elsewhere (split field, SFX, a walking character, opening doors); v2 does not.

### Watch items on the lanes that pass

- **v1.** A teal afternoon turning gold then starry dusk, with a rooftop silhouette and the headline top-left on open sky, is tftf's device. It passes because the pitch really is one afternoon and the school scene carries the look. Keep it that way with v1 fix 14.
- **v4.** It shares the skeleton above with v2. If v4 slides are transplanted, take the content idea, not the card layout.
- **v3.** The starfield is the point-field pack's default look. The two coloured dots are Plus-One's; the 1,700 background stars are not.

---

## Fixes that apply to all four decks

Every deck was built before the fact-check rewrite. These are all **RULE**.

| # | Slide | Problem | Fix |
|---|---|---|---|
| A1 | 2 | Headline "Young people know help exists. Most don't walk in." over-generalises the 70% | "Awareness is high. Taking the step is the gap." |
| A2 | 2 | An arrow joins 94.1% to 70%: a funnel across different populations | Remove the arrow. Three separate cards |
| A3 | 2 | Stat wording drifts from the safe wording | 94.1% "of programme participants aware of support", caption "Beyond the Label FY2025 · as reported". 70% "of young persons with symptoms didn't seek professional support", caption "MOH 2026". 86.9% "of 18–29s would seek informal support", caption "NPHS 2025" |
| A4 | 2 | Chip "not knowing what to say" is untraceable | "stigma · self-reliance · uncertainty" |
| A5 | 6 | 9151 1767 has no channel in v1, v2, v3; 995 has no "emergency" in v3 | "995 emergency" · "SOS 1767" · "SOS CareText WhatsApp 9151 1767" · "mindline 1771 call or WhatsApp". v4 already has this right |
| A6 | 7 | "NYP and MindSG already suggest bringing a friend." MindSG's advice is addiction-specific | "NYP already suggests bringing a friend to a first session. Plus-One lets you ask." |
| A7 | 8 | "One pass moves all three outcomes." | "One pass, built for all three outcomes." |
| A8 | 9 | "A one-month campus pilot, counted in steps taken." | "Our proposed pilot counts steps taken, not downloads." |
| A9 | 9 | Missing "18+", "opt-in campus pilot", "planning estimates"; "CCSS" is shortened | Weeks 2–4: "opt-in campus pilot, 18+, vs an ordinary invite". Caption the cost cards "planning estimates". "We'll invite: CCSS CareCounselling & Training · a poly/ITE wellness office · PAYM Sengkang East" |
| A10 | 1 | 35.1% line drops "most" (v1) or the condition (v1, v2) | "expected most friends would see them as weak if they had a mental illness" · "940 students aged 14–18 · Pang et al. 2017" |
| A11 | 3–6 | App screens still show the placeholder circle ("armoured", "wingman", "win · CLANG", "still") where Pango belongs | Re-capture `shared/screens` once the art is merged; same file names |
| A12 | 3–6 | The screen title sits under the Dynamic Island ("Want c▮▮ for the first step?") | Inset the screenshot below the island in `.phone`, or capture with a status-bar safe area |
| A13 | 4–6 | Text inside the phones is 10–14 px on the stage: unreadable at 8 m | Crop each phone to the one region that carries the claim, or pull that region out as a big card (v4 slide 4 does this) |
| A14 | 11 | Tile 9 should be "What we built". v1 has 8 tiles; v2 and v4 have "Team" with placeholder text ("[team names and roles]") that would ship in the PDF | Nine tiles in BRIEF order; delete the placeholder |
| A15 | 10 | QR target not verified (see top) | Scan and confirm before export |

---

## v1 After the bell · fixes

1. **Slide 2 · RULE** · A1–A4. The curved arrow from the green paper to the peach paper is the funnel arrow: remove it.
2. **Slide 2 · TASTE** · The sun disc sits directly behind "exists". Move the sun clear of the headline on every slide.
3. **Slide 3 · RULE** · The two phones are drawn stand-ins with no real frame: the header bar is square and wider than the body, there is no bezel at the top, and the left phone is 60% blank. Use `.phone` with real screens (02 build pass, 04 friend card).
4. **Slide 3 · RULE** · Labels read backwards. The phone headed "Friend" is the requester's and the one headed "You" is the friend's. A non-technical judge will read the header as the owner. Caption the phones "You" and "Your friend" underneath.
5. **Slide 3 · TASTE** · The pass text appears twice (big bubble plus chips in the left phone). Keep the big bubble, which Pango is visibly saying.
6. **Slide 4 · RULE** · Too much on one slide: six door plates, three phones, three yellow tags, the pair and a stray student between phones 1 and 2. The six plates repeat phone 1's list. Rebuild on v4's structure: phone 01 → big boundary chips → phone 03 "Pass sent", with arrows.
7. **Slide 4 · RULE** · The yellow tags ("6 steps", "Zero questions", "3 wingman moves") cover the bottom of each screen and do not match the headline. If tags stay, they are the three verbs: "Pick a step", "Set the boundary", "Send it yourself".
8. **Slide 5 · TASTE** · The hero number is a 30 px tag under the right phone. Give "Fictional example: 8 → 3" its own pinned paper at number size, 8 greyed and struck, 3 in mint (v4 and v2 both do this).
9. **Slide 5 · TASTE** · The phones cover the right half of the walkway. Shrink them or drop to one phone (the clang screen) so the dropped plate and the pair own the picture.
10. **Slide 6 · RULE** · A5. Add "WhatsApp" to the CareText plate.
11. **Slide 6 · TASTE** · The two phones are identical, so "on both phones" reads as a duplicate. Caption them "you" and "your friend", or tint the bezels terracotta and lavender.
12. **Slide 7 · RULE** · A6. Also "mindline 1771" repeats a number that belongs to slide 6 only: the door plate says "mindline" (as v4).
13. **Slide 8 · RULE** · A7. Three papers of text with nothing drawn is the "three identical feature cards" tell, and the lower third of each paper is empty. Add v4's pictograms: the cracked plate, the 1-2-3 moves, the "I can't today" bubble.
14. **Slides 0–10 · TASTE** · Keep distance from tftf. Cap open sky at the top third, end at lavender dusk with the canteen lights on rather than a starry night, and let the school carry the colour.
15. **Slides 9–10 · TASTE** · Dark ink on the dusk purple is about 3.8:1 on slide 10. Let `--ink-auto` flip the headline to cream once the sky goes below mid-tone.
16. **Slide 9 · RULE** · A8, A9. The right half of the cost row is empty: put the "planning estimates" caption and the invite line there, or widen the two cards.
17. **Slide 1 · RULE** · A10.
18. **Slide 1 · TASTE** · The struck-through draft bubble carries half the headline ("asking a friend feels weak") and is almost invisible: grey on translucent, over a door. Give it a solid fill and darker text.
19. **Slide 1 · TASTE** · The marker loop's lower edge cuts through the ascenders of "friend" on line 2. Tighten the loop or open the line spacing. Same on slide 10 if the headline wraps.
20. **Slide 11 · RULE** · A14: add tile 9 "What we built".

## v4 Pango comic · fixes

1. **Slide 1 · RULE** · The panel is an empty room with a door, five footprints and a "?", while the character who makes it felt stands 130 px tall outside it. Put Pango inside the panel, stopped short of the door, at roughly half the panel height.
2. **Slides 1, 5 · RULE** · Cream headline text over a yellow starburst ("alone", "plate.") is the weakest contrast in the deck; only the ink outline saves it. Set the burst word in ink, or move the burst behind the word's baseline.
3. **Slide 2 · RULE** · A1–A4. Its 86.9% line ("friends, family, teachers") is the closest to the source; align it to the BRIEF wording.
4. **Slide 2 · TASTE** · Each card is 40% empty, then a 250 px empty band sits above the floor. Make the cards shorter and the numbers larger, and raise the iron-plate chips to sit directly under the cards.
5. **Slide 3 · TASTE** · Clean. The three moves appear twice (centre card and right phone); crop the right phone to its "I can come / I can't today" buttons.
6. **Slide 5 · RULE** · The "Dramatised demo" label covers the top of the left phone, including the Dynamic Island, so the phone reads as unframed. Move the label below the phone.
7. **Slide 5 · TASTE** · The starburst behind "plate." collides with the top of the second phone, and the dropped plate itself is about 130 px wide. The plate is the emotional beat: make it at least three times larger.
8. **Slide 6 · RULE** · The headline says "on both phones" and the slide shows one phone. Show two.
9. **Slide 6 · TASTE** · This slide has the best number copy of the four. Keep it.
10. **Slide 7 · RULE** · A6. Otherwise the strongest doors slide of the set.
11. **Slide 8 · RULE** · A7. Pictograms are good; the bottom third of the slide is empty. Grow the cards downward.
12. **Slide 9 · RULE** · A8, A9. The area right of the cost cards (about 600 × 250 px) is empty. Fill it with the "planning estimates" caption and the invite line, or stretch the cost cards across the full width.
13. **Slide 11 · RULE** · A14.
14. **Deck · TASTE** · Orange → coral → mint → teal → blue → lavender is a rainbow with no story behind it. Tie each colour to the pass changing hands, or shorten the range.
15. **Deck · TASTE** · "CLANG!" and starbursts are right once, on slide 5. Drop the burst on slide 1: "alone" should feel quiet.

## v3 Two dots · fixes

1. **Deck · RULE** · Half the deck sits on near-black indigo (slides 0–3). "Fields stay clearly coloured." Start at the violet of slide 5 and move to the warm magenta earlier.
2. **Deck · TASTE** · A two-dot mark sits in the bottom-right corner of every still (the ambient walking pair, caught at the same clock time). In the PDF it reads as a corner logo. Freeze it out of the export.
3. **Slide 1 · RULE** · The felt tension is a 30 px dot at a dotted arch. A protective panel needs to see a young person. Put armoured Pango at the door and keep the dots for the mechanism.
4. **Slide 1 · TASTE** · The unsent line of dots fading toward the friend is a good idea that nobody will see at 8 m. Triple the dot size.
5. **Slide 2 · RULE** · A1–A4; remove the dotted funnel arrow. Keep the 100-dot blocks.
6. **Slide 5 · RULE** · "Dramatised demo" is faint lavender text under the left phone. It is a required honesty label: raise the contrast and attach it to the phones.
7. **Slide 5 · TASTE** · The plate half-covers the lavender dot and the dotted ring around it is unclear. Move the plate left of the pair.
8. **Slide 6 · RULE** · A5: "995 first" needs "emergency", and CareText needs "WhatsApp".
9. **Slide 6 · TASTE** · The best layout of the four for this slide: two phones, each glowing in its owner's colour, and numbers large enough to read at distance.
10. **Slide 7 · RULE** · A6.
11. **Slide 7 · TASTE** · Pale arches on a dark field lean toward headstones (less than v2, but present). Add a door leaf and handle, or the warm glow at the foot of every arch.
12. **Slide 8 · RULE** · A7. The three pictograms are about 150 px on a 1920 px slide and the "plate" is an unreadable dot cluster. Half the slide is empty field. Scale the figures to 3×.
13. **Slide 9 · RULE** · A8, A9. The timeline is a hairline of dots with text below; there is no card or object, so it reads as body text on a dark page.
14. **Deck · TASTE** · Pango appears only at 0, 6 and 10. For this panel the mascot is the warmth: let the pair stand beside the figure on 3, 5 and 7.

## v2 The +1 Pass · fixes

1. **Deck · RULE** · Fails the re-skin test (see above). To pass, the ticket has to be the layout, not the trim: one large pass per slide, or a desk of real objects at angles, with no dotted header rule and no rows of cream cards.
2. **Deck · RULE** · The traveller pass is illegible once stamped: "WALKED IN" prints over "PASS", and the DAY 7 stamp and punches land on a 250 px object. Either make the pass the hero at 3× the size or stop adding marks after slide 5.
3. **Deck · TASTE** · The brick and rust field on slides 0–2 is muddy rather than saturated, and white condensed Anton reads as a fight poster. For this topic use the brand's Titan One or Fredoka, and BRIEF terracotta `#E0703A`.
4. **Deck · TASTE** · Four type families on stage (Anton, Fredoka, Titan One, mono). Two at most.
5. **Slide 1 · TASTE** · The door is a flat purple rectangle with a nameplate; the lower-left quarter is empty. The 35.1% ticket is the best-sized hero number of the four lanes.
6. **Slide 2 · RULE** · A1–A4. The 70% is greyed out, so the one number that states the gap is the quietest thing on the slide. The bottom quarter is empty.
7. **Slide 3 · RULE** · Both phones run off the bottom of the slide: no home bar, no bottom bezel. Phones sit fully inside the stage.
8. **Slide 5 · RULE** · The "Dramatised demo" tag covers the left phone's buttons.
9. **Slide 5 · TASTE** · The right-hand stack (8 → 3 card, stamped pass, big plate) is the lane's best composition.
10. **Slide 6 · RULE** · A5. One phone under "on both phones". Still Pango sits on top of the phone's Back button. A 300 px empty area sits lower-left.
11. **Slide 7 · RULE** · A6. The five cream arched slabs with name labels read as headstones. On a mental-health slide this is the most serious tone problem in the four decks. Redraw as coloured doors with a lit gap (v4 or v1).
12. **Slide 7 · TASTE** · The footstep path runs underneath the credit strip and one footprint is half hidden.
13. **Slide 9 · RULE** · A8, A9. The bottom third is empty apart from the pass.
14. **Slide 11 · RULE** · A14.

---

## Slides from other lanes that beat the winner's and transplant cleanly

| From | Slide | Why it is better than v1's | How it lands in v1's world |
|---|---|---|---|
| v4 | 4 | phone → big boundary chips → "Pass sent", with arrows: three objects for three verbs. v1 has thirteen objects | Two framed phones on the walkway; the chips become one paper on the notice board. Drop the six door plates |
| v4 | 6 | Copy is already fact-check-correct and "995" is the single red item | Keep v1's door plates; take v4's wording line for line |
| v3 | 6 | Two phones each marked as its owner's | Terracotta and lavender bezel or caption on v1's two phones |
| v4 | 8 | A picture per outcome (cracked plate, 1-2-3, "I can't today") | Draw the three pictograms on v1's three pinned papers |
| v4 / v2 | 5 | "Fictional example: 8 → 3" at hero size, 8 greyed and struck, 3 mint | One pinned paper replacing v1's small tag |
| v3 | 2 | 100-dot blocks show each percentage as a share, with no arrow needed | A 10 × 10 grid of magnet dots on each of v1's three papers |
| v2 | 1 | 35.1% at about 180 px; v1's is about 90 px | Enlarge v1's paper. No ticket needed |
| v2 | 5, 9 (idea only) | The pass gets a "WALKED IN" stamp | One stamp on the ticket the pair already holds, from slide 5 on |

Not worth transplanting: v4's reveal. It is excellent, but v1's bell and name-plate door is equally product-born and fits its world.

---

## Recommended merge plan

- **Base on v1.** Keep its world, its reveal, the panorama carry, and slides 0, 1, 7 and 10 as they are, plus the copy fixes.
- **Apply A1–A15 first.** The copy sync and the re-captured screens are the only changes that can cost marks on Needs and Feasibility.
- **Rebuild v1 slides 3 and 4 on v4's structure**, with real framed screens, phones captioned "You" and "Your friend", and tags that match the headline verbs.
- **Bring in the hero number and pictures.** Use v4's 8 → 3 paper on slide 5, v4's three pictograms on slide 8, v3's dot blocks on slide 2 and v4's number wording on slide 6.
- **Move v1 away from tftf.** Less open sky, a lit canteen instead of a star field at the close, cream headlines at dusk, and the sun never behind a word.
- **Retire v2 and v3 as lanes.** Keep v4 as the fallback if the user prefers the comic. Its to-do is short: Pango inside the panels, two phones on slide 6, and the empty bottom bands on 2, 8 and 9.

---

**Ranking: v1 8.5 > v4 7.5 > v3 6.5 > v2 5.5 (v2 fails the re-skin test).**

Top 5 fixes for v1:
1. Sync slides 1, 2, 6, 7, 8, 9 and the appendix to the current BRIEF (A1–A10, A14); remove the funnel arrow on slide 2.
2. Slide 3: replace the drawn phones with real framed screens and fix the You / Friend labelling. Re-capture all screens with real Pango art and clear the Dynamic Island (A11, A12).
3. Slide 4: cut to phone → boundary chips → "Pass sent" (v4's structure) and make any tags the three headline verbs.
4. Slides 5 and 8: give 8 → 3 a hero-size paper, and add a pictogram to each outcome paper.
5. Pull the look away from tftf and fix dusk contrast: less sky, no star-night close, cream headline on slides 9–10, sun clear of the headline.
