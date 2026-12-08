# Fact Cross-Check Audit — R0 (`pitch/BRIEF.md`)

- **Audited file:** `/Users/speedpowermac/Documents/projects/CODE_MAIN/personal/plus-one/pitch/BRIEF.md` (sections **Claims inventory** `C1–C18` and **Spine** Slides `1–10`, plus `Must say / Must not say` checks).
- **Source corpus checked:** `docs/brief/anchors-verified.md`, `docs/brief/research/stats-round2.md`, `docs/brief/research/organiser-refs.md`, `docs/brief/research/sol-claims.md`, `docs/brief/research/behaviour-evidence.md`, `docs/brief/SPEC.md`, `docs/brief/PACK.md`, `docs/brief/PROBLEM_STATEMENT.md`, `docs/LOOP.md`, plus read-only checks of `src/script.ts`, `src/safety.ts`, `index.html`, and `npm test`.
- **Audit date:** 8 December 2026 (R0).
- **Verdict legend:** `OK` · `WORDING RISK` · `WRONG` · `UNTRACEABLE`.

---

## 1. Primary-Page Spot-Check of the 4 Headline Numbers

| Number | Claimed source | Primary/fetched URL | Spot-check result | Key scope limits confirmed on page |
|---|---|---|---|---|
| **35.1%** | Pang et al. 2017, *BMJ Open* 7:e016432, Table 4 | `https://pmc.ncbi.nlm.nih.gov/articles/PMC5652546/` | **VERIFIED** | 940 school-recruited Singapore-resident youths **aged 14–18** (surveyed in **2016**). Table 4 item: *"Most of my friends would see me as being weak if they thought that I had a mental illness"* → **330 (35.1%)** agreed/strongly agreed. Hypothetical anticipated stigma, not friends' actual views or current prevalence. |
| **94.1%** | Beyond the Label FY2025 evaluation (secondary press: The Flux Media) | `https://www.thefluxmedia.com/post/mental-health-awareness-has-gone-mainstream-now-what` | **SECONDARY ONLY** (primary NCSS/BtL evaluation unavailable) | Flux Media reports: *"BTL's own FY2025 evaluation, based on **2,087 programme participants** ... Awareness of mental health support and resources rose to **94.1%** from 92.3% ... Positive attitudes ... fell to 64.3% from 68.6%, and willingness to seek help eased from 87.7% to 83.7%."* Page also reports FY2025 engagements spanned **42 schools, 40 corporate settings and 34 communities** — confirming the cohort is **not youth-only**. |
| **70%** | MOH public consultation press release, 11 November 2026 | `https://www.moh.gov.sg/newsroom/public-consultation-on-proposed-guidelines-to-support-young-persons--access-to-mental-health-services/` | **VERIFIED (as MOH statement)** | Paragraph 2 verbatim: *"However, **70% of young persons with mental health symptoms did not seek professional support** for their mental health needs [2]."* Footnote `[2]`: *National Youth Mental Health Study (2024)*. Exact age band (NYMHS sampled **15–35**), symptom threshold, and time window behind the 70% remain unspecified on the MOH page. Preceding sentence (`about one in three young persons aged 10 to 18`) cites a *different* study (`[1]` YEAR 2023). |
| **86.9%** | MOH/HPB NPHS 2025 Survey Report, Tables 8.4–8.5 | `https://isomer-user-content.by.gov.sg/3/6d240639-e156-403e-bb26-1bdddfe0af6f/NPHS%202025%20Survey%20Report_Final.pdf` (pp. 51, 55) | **VERIFIED** | Table 8.5 (p. 55): **86.9%** (95% CI 84.4–89.5) of **Singapore residents aged 18–29** were **willing** to seek help from **informal support networks** if **constantly unable to cope with stress**. Definition (p. 51): *"Informal support networks refer to **friends, family, relatives, colleagues, religious leaders and teachers in school**."* Stated willingness, not actual behaviour or exclusively "people close". |

Additional direct spot-checks:
- **MindSG addiction precedent:** `https://www.healthhub.sg/programmes/mindsg/caring-for-others/my-friend` — confirmed verbatim under *"Tips for supporting a friend with addiction"*: *"Offering to accompany them to the first consult can make a big difference."* (Not general mental-health guidance.)
- **Live app (`C18`):** `https://56-10-183-89.sslip.io` — HTTP `200`, `<title>+1 Pass · An invitation for you</title>`.
- **Safety test suite (`C12`):** `npm test` — `243` tests, `243` pass, `0` fail.
- **Obsolete number check (`6389 2222`):** Does **not** appear in any claim (`C1–C18`), spine slide (`0–10`, `A`), or app contact list (`src/script.ts`, `src/safety.ts`); appears only in `pitch/BRIEF.md:14` under `Must not say`.

---

## 2. Claims Inventory Audit (`C1–C18`)

### C1 — **WORDING RISK**
- **BRIEF (`pitch/BRIEF.md:32`):** `In a survey of 940 Singapore students aged 14–18, 35.1% expected most friends would see them as weak if they thought they had a mental illness.`
- **Exact source lines:**
  - `docs/brief/research/stats-round2.md:15–18`: `Cross-sectional online survey of 940 school-recruited Singapore residents aged 14–18; the sample is not necessarily representative of all Singapore youth. Table 4: 330 (35.1%) agreed or strongly agreed that most of their friends would see them as weak if they thought they had a mental illness. ... Do not claim: that the friends actually held those views, all Singapore youth share them, or these are current prevalence estimates.`
  - `docs/brief/PACK.md:80` & `docs/brief/SPEC.md:43`: `In a 2016 survey of 940 Singapore students aged 14–18, 35.1% anticipated that most friends would see them as weak if they thought they had a mental illness.`
  - `docs/brief/research/sol-claims.md:35`: `Corrected the Pang survey year.` (survey conducted 2016, published 2017).
- **Issue:** Omits the **2016** survey year (already flagged as a fix in `sol-claims.md:35` so it is not read as current prevalence). Keep `aged 14–18` explicit so it is not conflated with Plus-One's 16–25 target or NPHS's 18–29 sample.
- **Safer wording:** `In a 2016 survey of 940 Singapore students aged 14–18, 35.1% anticipated that most friends would see them as weak if they thought they had a mental illness (Pang et al., 2017).`

### C2 — **WORDING RISK**
- **BRIEF (`pitch/BRIEF.md:33`):** `94.1% of Beyond the Label programme participants were aware of mental-health support and resources, yet positive attitudes and willingness to seek help both fell (FY2025, as reported; n = 2,087, secondary press).`
- **Exact source lines:**
  - `docs/brief/PROBLEM_STATEMENT.md:6`: `Beyond the Label's FY2025 evaluation found that 94.1% of participants were aware of mental-health support and resources, yet positive attitudes towards persons with mental-health conditions and willingness to seek help both declined.`
  - `docs/brief/research/organiser-refs.md:7–10`: `The actual NCSS/BTL evaluation, exact survey questions, sampling, denominator, comparison year, uncertainty and original wording were not found/opened. ... Treat the figures and sample as unverified leads, not independently confirmed NCSS findings. ... Do not claim: 94.1% of Singapore youth or the population; a verified trend, statistical significance, causal impact of the campaign, or actual help-seeking behaviour. Do not present the secondary figures or 2,087 as verified primary data.`
  - `docs/brief/PACK.md:81`: `The problem statement cites awareness of support and resources alongside declines in positive attitudes and willingness to seek help. The reported awareness figure is 94.1% of 2,087 BtL programme participants (FY2025, secondary press). The primary evaluation was unavailable for independent verification.`
- **Issue:** Correctly scopes to *programme participants* (not youth) and flags *secondary press*, but states `"yet positive attitudes and willingness to seek help both fell"` as an established fact rather than attributing it to the hackathon problem statement and noting the primary evaluation was unavailable for independent verification. (See Slide 2 for the much larger risk where C2 is placed under `"Young people know help exists."`)
- **Safer wording:** `The hackathon problem statement cites Beyond the Label's FY2025 evaluation: 94.1% of BtL programme participants (n = 2,087, as reported in secondary press; primary evaluation unavailable) were aware of mental-health support and resources, while positive attitudes and willingness to seek help were reported to have declined.`

### C3 — **OK**
- **BRIEF (`pitch/BRIEF.md:34`):** `MOH (2026): 70% of young persons with mental-health symptoms did not seek professional support (National Youth Mental Health Study 2024).`
- **Exact source lines:**
  - `docs/brief/anchors-verified.md:138–142` (Round 2 §1): `Paragraph 2 states that 70% of young persons with mental health symptoms did not seek professional support for their mental health needs; its footnote attributes that figure to the National Youth Mental Health Study (NYMHS), 2024. ... Safe slide: "MOH reported in 2026 that 70% of young persons with mental health symptoms did not seek professional support, citing the 2024 National Youth Mental Health Study."`
  - `docs/brief/research/sol-claims.md:49`: `Keep the MOH figure in the exact 2026 attributed wording, since the age range, symptom threshold and time window behind that specific figure remain unresolved.`
- **Notes:** Claim text itself is accurate and keeps the required MOH 2026 attribution, `"with mental-health symptoms"`, and `"professional support"`. Minor citation pointer typo in `BRIEF.md:34`: cites `(anchors-verified.md §1)` (which is HAILEY); actual location is `anchors-verified.md` **Round 2 §1** (lines 136–142). (See Slide 2 for the severe headline mismatch when compressed into `"Most don't walk in."`)

### C4 — **OK**
- **BRIEF (`pitch/BRIEF.md:35`):** `NPHS 2025: 86.9% of residents aged 18–29 said they would seek informal support (friends, family, teachers, others) if unable to cope with stress.`
- **Exact source lines:**
  - `docs/brief/research/stats-round2.md:8–10`: `In 2025 the corresponding figures were 80.9% and 86.9%. The network category includes friends, family, relatives, colleagues, religious leaders and school teachers, not just friends/family. Safe slide: "In NPHS 2025, 86.9% of residents aged 18–29 said they would seek informal support if unable to cope with stress."`
  - Primary PDF `NPHS 2025 Survey Report_Final.pdf` p. 51 & Table 8.5 (p. 55): confirmed `86.9%` (95% CI 84.4–89.5) for Singapore residents aged 18–29 when *constantly* unable to cope with stress.
- **Notes:** Accurate and properly scoped (`aged 18–29`, `informal support`, `said they would` = willingness). Minor pointer precision: `86.9%` is specifically in **Table 8.5** (Table 8.4 is healthcare professionals). Note that Slide 2 breaks C4's safe wording by paraphrasing it as `"would turn to people close"` (flagged under S2).

### C5 — **OK**
- **BRIEF (`pitch/BRIEF.md:36`):** `MOH's National Mental Health and Well-Being Strategy (2023): campaigns alone would not be effective in changing societal attitudes; it calls for early, stigma-free support, with peers as touchpoints.`
- **Exact source lines:**
  - `docs/brief/research/organiser-refs.md:22–23`: `It envisions early help without stigma... it recognises peers as important touchpoints (p. 5)... It explicitly says campaigns alone would not be effective in changing societal attitudes (p. 22).`
  - `docs/brief/PROBLEM_STATEMENT.md:21`: `Ministry of Health, National Mental Health and Well-Being Strategy.`
- **Notes:** Matches source verbatim on both pp. 5 and 22. ("Singapore's" is slightly more precise than "MOH's" since it is an Interagency Taskforce report hosted by MOH, though `PROBLEM_STATEMENT.md:21` uses MOH.)

### C6 — **WORDING RISK**
- **BRIEF (`pitch/BRIEF.md:37`):** `NUS FASS (Chua & Lee 2024): attitudes, stigma and self-reliance are relevant to young adults' help-seeking intentions in Singapore.`
- **Exact source lines:**
  - `docs/brief/research/organiser-refs.md:33–36`: `The publisher's indexed abstract states an online self-administered questionnaire with 110 Chinese young adults aged 21–30 residing in Singapore. The publisher page returned an access error when opened... Cite the NUS summary and paper DOI; disclose the limited sample if presenting the study. Do not claim: ... that all Singapore youth or all ethnic groups were represented.`
  - `docs/brief/SPEC.md:39` & `docs/brief/PACK.md:84`: `NUS's summary of Chua and Lee's 2024 study identifies attitudes, stigma and self-reliance as relevant to mental-health help-seeking intentions among the Chinese young adults surveyed in Singapore.`
- **Issue:** Drops both qualifiers that `SPEC.md:39` and `PACK.md:84` kept: (1) that the wording relies on **NUS's summary** (original journal paper inaccessible), and (2) that the surveyed sample was **Chinese young adults (aged 21–30)** rather than all young adults or all ethnic groups in Singapore.
- **Safer wording:** `NUS's summary of Chua & Lee (2024) identifies attitudes, stigma and self-reliance as relevant to mental-health help-seeking intentions among surveyed Chinese young adults in Singapore (indexed abstract: n = 110, ages 21–30; full text inaccessible).`

### C7 — **OK**
- **BRIEF (`pitch/BRIEF.md:38`):** `Gulliver et al. 2010 review of 22 studies: stigma, difficulty recognising symptoms and self-reliance are barriers; encouragement from others is a facilitator.`
- **Exact source lines:**
  - `docs/brief/anchors-verified.md:69–72`: `Review of 22 studies of adolescents/young adults... Stigma/embarrassment, poor recognition, and self-reliance were frequently cited barriers; positive experience and encouragement were facilitators. Safe slide: "A review of 22 studies identified stigma, difficulty recognizing symptoms, and self-reliance among youth help-seeking barriers."`
- **Notes:** Matches `anchors-verified.md:70–71` and `PACK.md:83`. Keep `"among youth help-seeking barriers"` so it is clear these are not the only barriers and reflect an international review rather than Singapore prevalence. (Note: Slide 2 misuses C7 to cite `"not knowing what to say"`, audited under S2.)

### C8 — **OK**
- **BRIEF (`pitch/BRIEF.md:39`):** `NCSS (2026) reports social-circle encouragement can influence young adults' help-seeking.`
- **Exact source lines:**
  - `docs/brief/research/organiser-refs.md:18`: `NCSS's April 2026 QOL research summary says young adults aged 18–29 and seniors aged 65+ were more influenced by encouragement from their social circles when seeking support... Safe slide: "NCSS reports that social-circle encouragement can influence young adults' help-seeking."`
- **Notes:** Matches the approved wording verbatim. Include `(aged 18–29)` in the appendix citation.

### C9 — **WORDING RISK**
- **BRIEF (`pitch/BRIEF.md:40`):** `NYP's counselling FAQ suggests offering to accompany a friend to a first session; MindSG suggests accompanying a friend to a first consult; NUS trains Peer Student Supporters.`
- **Exact source lines:**
  - `docs/brief/PACK.md:92–94`: `NYP, question 3: The booking FAQ suggests offering to accompany a friend to a first counselling session...` / `MindSG: In its guidance about supporting a friend with addiction, MindSG suggests offering to accompany them to their first consult.` / `NUS: Trained Peer Student Supporters listen to fellow students and help them find campus resources.`
  - `docs/brief/research/stats-round2.md:54–59`: `MindSG / HealthHub first-visit companion — NOT FOUND` (for general anxiety/child-teen guidance).
  - `docs/brief/research/sol-claims.md:37,39`: `The NYP FAQ, MindSG addiction guidance and NUS give the stated precedents.` / `The NYP FAQ also displays an obsolete crisis contact. Cite question 3 and keep that footer out of the deck and demo.`
- **Issue:** Drops the required scope qualifier on MindSG (`in its guidance on supporting a friend with addiction`), which overstates MindSG's general guidance (`stats-round2.md:56` found no general first-visit companion instruction on MindSG). Also should specify NYP FAQ **question 3** and keep `"offering to accompany"`.
- **Safer wording:** `NYP's counselling FAQ (Q3) suggests offering to accompany a friend to a first counselling session; MindSG's guidance on supporting a friend with addiction suggests offering to accompany them to a first consult; NUS trains Peer Student Supporters.`

### C10 — **WORDING RISK**
- **BRIEF (`pitch/BRIEF.md:41`):** `Urgent help: 995 first (immediate danger) · SOS 1767 (24h) · SOS CareText WhatsApp 9151 1767 · mindline 1771 (24/7 call or WhatsApp).`
- **Exact source lines:**
  - `docs/brief/PACK.md:136`: `Show 995 first for an immediate medical emergency, then SOS 1767 · SOS CareText WhatsApp 9151 1767 · mindline 1771 (WhatsApp +65 6669 1771).`
  - `docs/brief/SPEC.md:51`: `995 first for immediate danger · SOS 1767 · SOS CareText WhatsApp 9151 1767 · mindline 1771 (WhatsApp +65 6669 1771).`
  - `docs/brief/research/sol-claims.md:50`: `Use the canonical urgent contact lists from the packs. Keep the immediate emergency action first and both WhatsApp routes legible.`
  - `docs/brief/anchors-verified.md:128–130`: `1771 available 24/7; WhatsApp +65 6669 1771 and online chat also available.`
- **Issue:** All listed numbers are accurate and `6389 2222` is absent, **but** C10 omits mindline's WhatsApp number **`+65 6669 1771`** (contravening `sol-claims.md:50`: `"keep ... both WhatsApp routes legible"`). Writing `mindline 1771 (24/7 call or WhatsApp)` without `+65 6669 1771` risks viewers thinking `1771` itself is the WhatsApp number. (Note: `src/script.ts:168` also hides `+65 6669 1771` behind a `"WhatsApp"` button label, whereas `src/safety.ts:127` displays it explicitly.)
- **Safer wording:** `Urgent help: 995 first (immediate medical emergency) · SOS 1767 (24h) · SOS CareText WhatsApp 9151 1767 (24h) · mindline 1771 (24/7 call; WhatsApp +65 6669 1771).`

### C11 — **WORDING RISK**
- **BRIEF (`pitch/BRIEF.md:42`):** `Core pass + Wingman card need no AI model, no accounts, no server database. Pass/URL/preview carry no venue, service, reason, names or time. Friends' messages never go to a model.`
- **Exact source lines:**
  - `docs/brief/SPEC.md:15,47,56–58`: `Keep the reason, symptoms, service, venue, names, time and tracking IDs out of the pass, URL and preview.` / `No accounts and no server database. ... Recipients can forward messages or guess the destination.` / `Keep friends' messages out of model inputs.`
  - `docs/brief/PACK.md:57,140`: `The recipient can still forward an invitation or guess the destination.` / `Check network requests, previews and logs before making privacy claims to pilot participants.`
  - `docs/brief/research/sol-claims.md:45`: `Check previews and forwarding on the actual chat clients. A friend can infer the destination or share the invitation.`
- **Issue:** Accurate as a description of the generated payload (confirmed in `src/script.ts:41–67` and `index.html:7–10`), but without the caveat that **a recipient can still forward the chat or infer the destination** (and that real chat-client previews/logs must be verified pre-pilot), it risks reading like an absolute privacy guarantee.
- **Safer wording:** `Core pass and Wingman card use no AI model, no accounts and no server database. The generated pass, generic URL and link preview omit venue, service, reason, names and time (a recipient can still forward chat messages or infer the destination). Friends' messages never go to a model.`

### C12 — **WORDING RISK**
- **BRIEF (`pitch/BRIEF.md:43`):** `Two-beat safety gate runs before any model call; 243/243 safety and red-team tests pass.`
- **Exact source lines:**
  - `docs/LOOP.md:5`: `243/243 safety tests`
  - `docs/brief/SPEC.md:50`: `Two-beat gate (safety.ts, before any model call).`
  - Verified directly: `npm test` → `243/243` pass (`src/safety.test.ts`, `src/redteam.test.ts`); `src/llm.ts` and `server/llm.mjs` both run `classify()` before model calls.
- **Issue:** Factually verified in code, but phrasing `"243/243 safety and red-team tests pass"` without specifying **internal automated test cases** may sound to non-technical judges like an independent clinical or external safety audit.
- **Safer wording:** `Two-beat rule-based safety gate runs before any optional AI call; 243/243 internal automated safety and red-team test cases pass (pre-pilot internal check, not an external clinical audit).`

### C13 — **WORDING RISK**
- **BRIEF (`pitch/BRIEF.md:44`):** `Cost: budget ≤ S$400/year core hosting + domain for a 10,000-session scenario; S$0.15 per printed pocket card (placeholder, pending quotes). Optional model use budgeted separately.`
- **Exact source lines:**
  - `docs/brief/SPEC.md:80`: `budget up to S$400 per year for core static hosting and domain costs in a 10,000-session scenario. Allow S$0.15 per printed card as a budgeting placeholder. Hosting and printer quotes are to verify. Budget separately for optional model use and pilot staff time.`
  - `docs/brief/PACK.md:119`: `These figures are pending hosting and printer quotes. Budget separately for optional model use, practitioner review, safeguarding, follow-up and keeping service details current.`
  - `docs/brief/research/sol-claims.md:35,45,51`: `Kept the annual budget and pocket-card rate as planning allowances.` / `Budget quotes ... are pending.`
- **Issue:** Two gaps: (1) placing `(placeholder, pending quotes)` only after `S$0.15` implies `≤ S$400/year` is already quoted, when **both** hosting and printer quotes are pending; (2) omits **pilot staff time, practitioner review, safeguarding and follow-up** from the "budgeted separately" clause, risking understating total operating cost.
- **Safer wording:** `Estimated core budget (pending hosting and printer quotes): up to S$400/year for static hosting and domain (10,000-session scenario) and S$0.15/card printing placeholder. Optional AI use, practitioner review, safeguarding, follow-up and staff time are budgeted separately.`

### C14 — **OK**
- **BRIEF (`pitch/BRIEF.md:45`):** `Proposed pilot: week 1 co-review with counsellors + 5–8 youths with lived experience; weeks 2–4 opt-in campus feasibility pilot, adults 18+, Plus-One vs an ordinary private invite with the same advice and booking link.`
- **Exact source lines:**
  - `docs/brief/PACK.md:104–106`: `In week one, seek copy and safety review from counsellors and a target of 5–8 youths with lived experience. In weeks two to four, propose an opt-in campus feasibility comparison with adult requesters and friends aged 18+. Randomly assign consenting requesters to Plus-One or an ordinary private invitation with the same accompaniment advice and booking link.`
  - `docs/brief/SPEC.md:79`: matches.
- **Notes:** Accurate and clearly marked `Proposed pilot`. Minor polish: keep `target 5–8` and `requesters and friends aged 18+` so both roles' adult age floor and target sample size remain explicit (`sol-claims.md:51`).

### C15 — **OK**
- **BRIEF (`pitch/BRIEF.md:46`):** `Day-seven measures, each asked separately of all enrolled requesters: formal contact · attended a visit · had company · had the conversation they wanted; plus pressure, unwanted disclosure, boundary respected. Optional GHSQ.`
- **Exact source lines:**
  - `docs/brief/PACK.md:108–117`: `Ask all enrolled requesters in each group... Did you make formal contact? / Did you attend a visit? / Did anyone accompany you? / Did you have the conversation you wanted? ... Ask both roles about unwanted pressure, unwanted disclosure and respected boundaries. Optional General Help-Seeking Questionnaire (GHSQ) items measure intentions.`
- **Notes:** Accurate. Minor precision: note that pressure, unwanted disclosure, and respected boundaries are asked privately of **both roles** (requester and friend), not requesters alone.

### C16 — **WORDING RISK**
- **BRIEF (`pitch/BRIEF.md:47`):** `Proposed hosts (unconfirmed): CCSS CareCounselling & CareYouth, one poly/ITE wellness office, PAYM Sengkang East Youth Network (pocket cards).`
- **Exact source lines:**
  - `docs/brief/PACK.md:102`: `Proposed hosts. Invite CCSS's CareCounselling & Training and CareYouth teams and one polytechnic or ITE wellness office... Invite PAYM Sengkang East Youth Network... Partnerships and funding are unconfirmed.`
  - `docs/brief/research/sol-claims.md:35`: `Named the proposed CCSS teams using their published names.`
- **Issue:** Correctly marks `Proposed hosts (unconfirmed)`, but truncates CCSS's published team name `CareCounselling & Training` to `CareCounselling` (previously fixed in `sol-claims.md:35`).
- **Safer wording:** `Proposed hosts (unconfirmed): CCSS CareCounselling & Training and CareYouth teams, one polytechnic/ITE wellness office, and PAYM Sengkang East Youth Network (pocket cards).`

### C17 — **OK**
- **BRIEF (`pitch/BRIEF.md:48`):** `Fictional example: awkwardness 8 → 3.`
- **Exact source lines:**
  - `docs/brief/SPEC.md:18,23` & `docs/brief/PACK.md:15,67` & `docs/brief/research/sol-claims.md:45`: `Label the ratings "Fictional example: 8 → 3" on screen.` / `Leave "Fictional example" beside the ratings, including crops.`
- **Notes:** Properly labelled. Ensure the label also appears beside the starting `8/10` on Slide 4 (not just Slide 5).

### C18 — **OK**
- **BRIEF (`pitch/BRIEF.md:49`):** `Live app: https://56-10-183-89.sslip.io`
- **Exact source lines:** `docs/LOOP.md:5` (`LIVE https://56-10-183-89.sslip.io`); verified HTTP `200` on 8 Dec 2026.
- **Notes:** Verified live. Re-check availability right before PDF export and judging.

---

## 3. Spine Audit (Slides `1–10`: Headlines & Visuals)

### Slide 1 — **WORDING RISK**
- **Headline (`pitch/BRIEF.md:58`):** `Walking in alone is hard. Asking a friend feels weak.`
- **Visual:** `one student at a closed door after the bell; 35.1% (C1); marker on "alone"; answer line: "Plus-One: invite one friend to your first step."`
- **Exact source lines:**
  - `docs/brief/research/stats-round2.md:16–18`: `330 (35.1%) agreed or strongly agreed that most of their friends would see them as weak if they thought they had a mental illness.`
  - `docs/brief/SPEC.md:8`: `Walking up alone and finding the first words feel hard. ... Asking a friend for company feels like a burden.`
- **Issue:** Pairing `"Asking a friend feels weak."` directly with **`35.1% (C1)`** implies 35.1% said *asking a friend* feels weak, whereas Pang et al. asked whether students expected friends to see them as weak *if they thought they had a mental illness*. Also needs the explicit source/age/year caption (`2016 survey · 940 SG students aged 14–18 · Pang et al., 2017`).
- **Safer wording:**
  - Headline: `Walking in alone is hard. Reaching out can feel like looking weak.`
  - Stat caption: `35.1% expected most friends would see them as weak if they thought they had a mental illness (Pang et al., 2017 · 2016 survey · 940 SG students aged 14–18).`

### Slide 2 — **WRONG** *(multiple must-fix factual errors)*
- **Headline (`pitch/BRIEF.md:59`):** `Young people know help exists. Most don't walk in.`
- **Visual:** `a 3-number row: 94.1% aware (C2) → 70% didn't seek professional support (C3) · 86.9% would turn to people close (C4); barrier chips: stigma · self-reliance · not knowing what to say (C6, C7); short source captions`
- **Exact source lines & conflicts:**
  1. **`Young people know help exists.` + `94.1% aware (C2)` — WRONG:** `docs/brief/research/organiser-refs.md:8,10` (`based on 2,087 programme participants`; Flux Media shows 42 schools, 40 corporate settings, 34 communities; `Do not claim: 94.1% of Singapore youth or the population`); `pitch/BRIEF.md:14` (`Must not say: 94.1% as "of Singapore youth"`). Putting `"94.1% aware"` under `"Young people know help exists"` misattributes a mixed-cohort (schools + corporate + community) BtL programme-participant figure to youth at large.
  2. **`Most don't walk in.` + `70% didn't seek professional support (C3)` — WRONG:** `docs/brief/anchors-verified.md:138–142` (`MOH reported in 2026 that 70% of young persons with mental health symptoms did not seek professional support, citing the 2024 National Youth Mental Health Study ... Do not claim: the 70% applies ... to all youth ... or that they received no help of any kind`). The headline shifts the denominator from *young persons with mental-health symptoms* to all *young people*, and equates not seeking *professional* support with not "walking in" (ignoring informal support and non-walk-in channels). Furthermore, the `→` arrow between `94.1%` and `70%` falsely implies a funnel from the same population across two unrelated surveys.
  3. **`86.9% would turn to people close` (C4) — WRONG:** `docs/brief/research/stats-round2.md:8,11` (`The network category includes friends, family, relatives, colleagues, religious leaders and school teachers, not just friends/family. Do not claim: actual help-seeking ... all ages, friends and family alone`); primary PDF `NPHS 2025 Survey Report_Final.pdf` p. 51 verbatim definition confirms colleagues, teachers, and religious leaders are included. `"would turn to people close"` distorts the NPHS informal-network category, drops `aged 18–29`, and drops stated willingness (`if unable to cope with stress`).
  4. **Barrier chip `not knowing what to say (C6, C7)` — UNTRACEABLE to C6/C7:** `docs/brief/anchors-verified.md:70` (Gulliver 2010: *stigma/embarrassment, poor symptom recognition, self-reliance*) and `docs/brief/research/organiser-refs.md:34` (Chua & Lee 2024 NUS summary: *independent problem-solving/self-reliance, stigma, perceived weakness*). Neither C6 nor C7 lists *"not knowing what to say"*. (The official problem statement `PROBLEM_STATEMENT.md:14` lists *stigma, uncertainty, and social norms*.)
- **Safer wording:**
  - Headline: `Awareness is high. Seeking professional help still lags.`
  - 3 distinct stat cards (**remove the `→` funnel arrow**):
    - **`94.1%`** `of BtL programme participants aware of support & resources` *(BtL FY2025, as reported; n = 2,087, secondary press; primary report unavailable)*
    - **`70%`** `of young persons with mental-health symptoms did not seek professional support` *(MOH 2026, citing NYMHS 2024)*
    - **`86.9%`** `of residents aged 18–29 willing to seek informal support when unable to cope with stress` *(NPHS 2025 · friends, family, teachers, colleagues, others)*
  - Barrier chips: `*stigma · self-reliance · difficulty recognising symptoms*` (Gulliver 2010; NUS summary of Chua & Lee 2024) — or `*stigma · uncertainty · social norms*` (citing the Hackathon Problem Statement alongside Gulliver 2010 / NUS summary for stigma & self-reliance).

### Slide 3 — **OK**
- **Headline (`pitch/BRIEF.md:60`):** `Send one friend a +1 Pass.`
- **Visual:** `the pass as a chat bubble going from phone A to phone B: "Can you come with me somewhere? Zero questions. Just walk me to the door." + Wingman card's 3 moves`
- **Exact source lines:** `docs/brief/SPEC.md:3,15–16`; `docs/brief/PACK.md:53,57`; `src/script.ts:49,69–73`.
- **Notes:** Matches the app and spec accurately.

### Slide 4 — **WORDING RISK**
- **Headline (`pitch/BRIEF.md:61`):** `Pick a step. Set the boundary. Send it yourself.`
- **Visual:** `3 framed phones: 01 choose step · 02 build pass · 04 friend card; the ladder rungs as keywords`
- **Exact source lines:** `docs/brief/PACK.md:15,22` (`Keep "Dramatised demo" on phone shots. Put "Fictional example" directly beside the ratings.` / `Keep Fictional example beside the first rating.`); `docs/brief/research/sol-claims.md:45` (`Leave "Fictional example" beside the ratings, including crops.`); `src/script.ts:37` (`DEMO_DEFAULT_AWKWARD = 8`).
- **Issue:** Screen `01 choose step` displays the pre-set `8/10` awkwardness rating, yet Slide 4 omits both the `"Dramatised demo"` tag and `"Fictional example"` beside that rating (only Slide 5 lists them).
- **Safer wording / visual fix:** Keep headline; add **`Dramatised demo`** on Slide 4's phone shots and **`Fictional example`** beside the `8/10` rating on screen `01`.

### Slide 5 — **OK**
- **Headline (`pitch/BRIEF.md:62`):** `Walk to the door together. Drop the plate.`
- **Visual:** `two phones (friend "I can come" 05 → clang 07) + the CAN TAHAN plate falling; "Dramatised demo" tag; "Fictional example: 8 → 3" beside the ratings`
- **Exact source lines:** `docs/brief/SPEC.md:16–18,23`; `docs/brief/PACK.md:15,23,53–55,67`.
- **Notes:** Includes both required honesty tags (`Dramatised demo` and `Fictional example: 8 → 3`). Keep narration clear that the friend replies via chat (not an automatic server push) and that real users may enter any number (same, higher, or lower) or skip.

### Slide 6 — **WORDING RISK**
- **Headline (`pitch/BRIEF.md:63`):** `Urgent help comes first, on both phones.`
- **Visual:** `the safety sheet (10) in a phone + 995 · SOS 1767 · CareText 9151 1767 · mindline 1771; Still Pango; privacy keywords: no accounts · no destination in the pass · friends' messages never reach AI`
- **Exact source lines:**
  - `docs/brief/PACK.md:136`: `Show 995 first for an immediate medical emergency, then SOS 1767 · SOS CareText WhatsApp 9151 1767 · mindline 1771 (WhatsApp +65 6669 1771).`
  - `docs/brief/research/sol-claims.md:50`: `Keep the immediate emergency action first and both WhatsApp routes legible.`
  - `docs/brief/research/sol-claims.md:45`: `A friend can infer the destination or share the invitation.`
- **Issue:** Drops `(immediate emergency)` on `995`, drops `WhatsApp` on CareText, and **omits mindline's WhatsApp number `+65 6669 1771`** entirely (`sol-claims.md:50`). Also `"no destination in the pass"` is clearer as `"no venue/service in the pass"` (so it doesn't overpromise zero inference once they walk together). Confirmed `6389 2222` is absent.
- **Safer wording:**
  - Contacts: `995 (immediate emergency) · SOS 1767 (24h) · SOS CareText WhatsApp 9151 1767 · mindline 1771 (24/7 call · WhatsApp +65 6669 1771)`
  - Privacy chips: `no accounts or database · no venue/service in the pass · friends' messages never reach AI`

### Slide 7 — **WORDING RISK**
- **Headline (`pitch/BRIEF.md:64`):** `Services are the door. Plus-One is the walk there.`
- **Visual:** `a row of doors (form teacher · school counsellor · mindline 1771 · CHAT · parent) with the two-pangolin path leading to them; credit line: NYP and MindSG already suggest bringing a friend. Plus-One lets you ask.`
- **Exact source lines:**
  - `docs/brief/PACK.md:26,92–94`: `Credit NYP, MindSG and NUS.` / `NYP ... suggests offering to accompany a friend to a first counselling session` / `In its guidance about supporting a friend with addiction, MindSG suggests offering to accompany them to their first consult.` / `NUS: Trained Peer Student Supporters...`
  - `docs/brief/research/stats-round2.md:54–59`: General MindSG first-visit companion guidance `NOT FOUND`.
  - `pitch/BRIEF.md:13,19`: `Must say: ... credit NYP, MindSG, NUS precedents`.
- **Issue:** (1) Drops **NUS** despite `BRIEF.md:13,19` requiring all three precedents; (2) omits that MindSG's companion suggestion is specifically **in its addiction guidance**; (3) says `"bringing a friend"` instead of `"offering to accompany a friend"` (both NYP Q3 and MindSG address the *helper*, not the requester).
- **Safer wording:**
  - Credit line: `NYP's counselling FAQ and MindSG's addiction guide already suggest offering to accompany a friend; NUS trains Peer Student Supporters. Plus-One lets the person taking the step ask.`

### Slide 8 — **WORDING RISK**
- **Headline (`pitch/BRIEF.md:65`):** `One pass moves all three outcomes.`
- **Visual:** `three columns: ③ Help-seeking as strength → you ask, the plate drops · ① Respectful action → the friend gets three moves · ② Inclusive spaces → no reason needed, "I can't today" is fine`
- **Exact source lines:**
  - `docs/brief/PACK.md:86,131`: `The impact of Plus-One remains untested.` / `We have no pilot result to report.`
  - `docs/brief/research/sol-claims.md:51`: `Each proposed product still needs outcome data.`
- **Issue:** Present-tense `"moves all three outcomes"` reads like an achieved effectiveness claim for an untested prototype.
- **Safer wording:** `One pass, designed for all three outcomes.` (or `How one pass maps to all three outcomes.`)

### Slide 9 — **WORDING RISK**
- **Headline (`pitch/BRIEF.md:66`):** `A one-month campus pilot, counted in steps taken.`
- **Visual:** `a timeline: week 1 co-review → weeks 2–4 pilot vs ordinary invite → day 7: contact · visit · company · conversation; cost cards ≤ S$400 / year and S$0.15 / pocket card; "We'll invite: CCSS · a poly/ITE wellness office · PAYM Sengkang East"`
- **Exact source lines:**
  - `docs/brief/PACK.md:3,102,104,119`: `The pilot, partnerships and costs below are proposals.` / `Partnerships and funding are unconfirmed.` / `adult requesters and friends aged 18+` / `These figures are pending hosting and printer quotes. Budget separately for optional model use, practitioner review, safeguarding, follow-up...`
  - `pitch/BRIEF.md:13–14`: `Must say: ... pilot is proposed` / `Must not say: ... any partner as confirmed`.
  - `docs/brief/research/sol-claims.md:35,45,51`: `Name organisations as proposed hosts or reviewers. ... Describe pilot sizes, costs and feature timings as targets or assumptions.`
- **Issue:** (1) Headline drops **`Proposed`** (`BRIEF.md:13`) and timeline omits **`18+`**; (2) bare cost cards `≤ S$400 / year` and `S$0.15 / pocket card` omit **`est. / pending quotes`**, **`core static hosting only (10k sessions)`**, and **`AI & staff separate`**; (3) `"We'll invite:"` should explicitly tag **`(proposed, unconfirmed)`** and use CCSS's published team names (`CareCounselling & Training` & `CareYouth`) and `PAYM Sengkang East Youth Network`; (4) Day-7 timeline omits the private **pressure / disclosure / boundary** safety checks.
- **Safer wording:**
  - Headline: `A proposed one-month campus pilot (18+), counted in steps taken.`
  - Timeline: `Week 1 co-review (counsellors + target 5–8 lived-experience youths) → Weeks 2–4 opt-in adult (18+) feasibility pilot vs ordinary private invite → Day 7 (separate counts): contact · visit · company · conversation (+ pressure, disclosure & boundary checks)`
  - Cost cards: `Est. ≤ S$400 / year (core static hosting + domain, 10k sessions; pending quotes; AI & staff separate)` · `Est. S$0.15 / pocket card (print placeholder, pending quotes)`
  - Outreach line: `Proposed hosts (unconfirmed — who we'll invite): CCSS CareCounselling & Training & CareYouth · a poly/ITE wellness office · PAYM Sengkang East Youth Network`

### Slide 10 — **OK**
- **Headline (`pitch/BRIEF.md:67`):** `Want company for the first step?`
- **Visual:** `Pango win (two iced Milos, plate on the floor) + big QR to the live app + "Send one friend a +1 Pass."`
- **Exact source lines:** `docs/brief/SPEC.md:3`; `docs/brief/PACK.md:7,29,45`; `docs/LOOP.md:5`.
- **Notes:** Clean bookend; live app QR verified HTTP 200.

---

## 4. Summary Tally

- **Claims (`C1–C18`):** `9 OK` (`C3, C4, C5, C7, C8, C14, C15, C17, C18`) · `9 WORDING RISK` (`C1, C2, C6, C9, C10, C11, C12, C13, C16`) · `0 WRONG` · `0 UNTRACEABLE`.
- **Spine (`Slides 1–10`):** `3 OK` (`S3, S5, S10`) · `6 WORDING RISK` (`S1, S4, S6, S7, S8, S9`) · `1 WRONG` (`S2`, containing 4 separate factual/attribution errors, including 1 untraceable barrier chip).
