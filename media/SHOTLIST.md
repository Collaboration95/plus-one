# Plus-One · Media Shot Plan

**LOCKED by Opus 2026-12-09 03:35 SGT** against frozen build main@7c6b434 and final deck b3a8ede.

**Event:** Youth Impact Hack 2026 (Mental Health track, Singapore) · **Live build (code frozen):** `https://plus-one.54-251-104-130.sslip.io` · **Submission deadline:** Wed 9 Dec 2026, 12:00 SGT (final `media/deck.pdf` lands by 09:30 SGT).

---

## 1. Deliverables & Hard Rules

| ID | Output file(s) | Window | Planned | Owner | Source |
| --- | --- | --- | --- | --- | --- |
| **(a)** | `media/plus-one-demo.mp4` + `media/plus-one-demo-poster.png` | 30–60 s | ~37.5 s | Media thread | `/#/stage?autoplay=1&clean=1` (`record-stage.mjs` + `compose.mjs demo`) |
| **(b)** | `media/plus-one-walkthrough.mp4` + `media/plus-one-walkthrough-poster.png` | 45–90 s | ~64.0 s | Media thread | `/?demo=1&clean=1#/` → `#/friend` (`record-walkthrough.mjs` + `compose.mjs walkthrough`) |
| **(c)** | `media/deck.pdf` | ≤ 20 MB | 21 pp (pp. 1–11 used in (d); pp. 12–21 appendix/Q&A only) | **Slides thread (NOT ours)** | Read-only input for (d); final PDF by 09:30 SGT |
| **(d)** | `media/plus-one-presentation.mp4` + `media/plus-one-presentation-poster.png` | ≤ 5:00 (≤ 300 s) | ~4:27.5 (267.5 s @ 150 wpm; ~4:47 @ 136 wpm) | Media thread | `media/deck.pdf` pp. 1–11 + ElevenLabs VO + demo clip (a) Stage body |

### Non-Negotiable Production Rules

| Rule | Spec / Enforcement |
| --- | --- |
| **Resolution & codec** | `1920×1080`, `30 fps`, H.264 `yuv420p`, `setsar=1`, CRF 20, AAC `192k` `48 kHz` stereo, `-movflags +faststart`. |
| **File size** | Every output MP4 strictly **≤ 50 MB** (`compose.mjs` enforces for (a)/(b); verify via `stat`/`ffprobe` for (d)). |
| **No zoom at all** | Zero zoom-ins, Ken Burns, crop-ins, or pan/scan. Full 1920×1080 frame throughout; clean cuts or 0.25–0.30 s crossfades only. |
| **Persistent `"Dramatised demo"` label** | Single 26 px Fredoka SemiBold `#2B2350` label at `(24, 14)` overlaid post-fade across the full timeline of (a) and (b) (in-page `.stage-demo-label` hidden during Stage capture to prevent double labels); baked into the demo cut-in and Slide 5 phone frame in (d). |
| **Audio (royalty-free only)** | Synthesized iron-plate `media/tools/clang.wav` (original PCM via `make-clang.mjs`, 0.36 s) + ElevenLabs VO in (d). **No background music.** |
| **Exact safety numbers** | **`995`**, **`SOS 1767`**, **`SOS CareText WhatsApp 9151 1767`**, **`mindline 1771`** — never any other or legacy helpline number. |
| **Verified stats only** | Only figures in `README.md` / `media/deck.pdf`: `35.1%` (Pang et al. 2017, n=940 SG students 14–18), `94.1%` (Beyond the Label FY2025, as reported), `70%` (MOH 2026 / 2024 NYMHS), `86.9%` (NPHS 2025, residents 18–29), `≤ S$400/yr` hosting & `S$0.15` pocket card (planning estimates). `8 → 3` always labelled **`Fictional example`**. |
| **Zero real names or keys** | No real presenter/student names, API keys, `.env` output, browser chrome, or `localhost` URLs on screen (`clean=1`, headless Chromium). Note: `Mei` in the frozen Stage chat header is a fictional placeholder character. Run `bash scripts/check-secrets.sh` before every commit. |

---

## 2. Deliverable (a) — Product Demo (`media/plus-one-demo.mp4`)

**Setup:** Two-phone Stage view (`/#/stage?autoplay=1&clean=1`) at `1920×1080`, `deviceScaleFactor: 1`, `TITLE_HOLD=1.0 s`, `TITLE_FADE=0.25 s`, `END_FADE=0.30 s`, `END_HOLD=2.0 s`. Poster extracted at `endOffset - 0.5 s` (Beat 6 `8 → 3`).

| Out Time | Stage Time | Segment / Beat | Left Phone (Requester) | Right Phone (Friend) | Bottom Caption | Audio / Transition |
| --- | --- | --- | --- | --- | --- | --- |
| `0:00.0–0:01.0` | — | Title card | Full-frame `#FFF8EC`: `+1` badge · `Plus-One · want company for the first step?` | — | — | Silent · 0.25 s fade at `1.0 s` |
| `0:01.0–0:08.8` | `0.0–7.8 s` | Beat 1 · Send pass | `Your +1 Pass` (`Zero questions`, `Just walk me to the door`, neutral `+1 Pass` preview) held 3.5 s → taps `Open WhatsApp` → `Did you send it?` held ≥ 1.9 s → taps `I sent it` → `Pass sent` | Empty chat (`Mei`) → pass bubble + neutral `+1 Pass · An invitation for you` link tile lands | `Send one friend a +1 Pass` | Silent · clean in-app transitions |
| `0:08.8–0:15.5` | `7.8–14.5 s` | Beat 2 · Wingman card | `Pass sent` (`Waiting for a reply…`) | Opens Wingman card: `Need urgent help now?`, equal `I can come` / `I can't today`, 3 moves, `You're a friend, not their counsellor.` held ≥ 3.3 s → taps `I can come` → reply + guidance held ≥ 2.8 s → taps `Send in chat` | `They can say yes, or no, freely` | Silent |
| `0:15.5–0:19.3` | `14.5–18.3 s` | Beat 3 · Reply in chat | `Pass sent` shows `Friend: I can come. Where should we meet?` + `My friend is coming` held ≥ 3.5 s | Chat bubble `I can come. Where should we meet?` | `Her friend replies in chat.` | Silent |
| `0:19.3–0:24.8` | `18.3–23.8 s` | Beat 4 · Doorway | `Form teacher's door` (`Together`), Pango outside 4B, `"Cher, got a minute?"`, `Practise first line`, `I spoke to my teacher` (held 5.5 s) | Wingman illustration outside `4B` + `"I'll wait here."` bubble | `Her friend waits outside.` | Silent |
| `0:24.8–0:29.6` | `23.8–28.6 s` | Beat 5 · **CLANG!** | Taps `I spoke to my teacher` → plate drops + cracks + `CLANG!` owns first 700 ms; reflection card reveals at impact + 700 ms | At impact + 700 ms: `"Done. Thanks for coming."` + `Two iced Milos` card | `Drop the plate` | **`clang.wav` (~`0:25.5` out)** locked to exact first cracked-plate frame via `detectFirstCrackedPlateFrame` |
| `0:29.6–0:35.5` | `28.6–34.5 s` | Beat 6 · Reflection | Taps `3` → `Fictional example` + big **`8 → 3`** + `Replay clang` / `Choose another step` (held ~5.9 s; 4.7 s post-`beat-done="6"`) | `"Done. Thanks for coming."` + `Two iced Milos` | `Fictional example: 8 → 3` | Silent · 0.30 s fade at `endOffset` (~`35.2 s`) |
| `0:35.5–0:37.5` | — | End card | Full-frame `#FFF8EC`: `+1 Plus-One` · `Want company for the first step?` · URL pill `plus-one.54-251-104-130.sslip.io` | — | — | Silent |

---

## 3. Deliverable (b) — Walkthrough with Callouts (`media/plus-one-walkthrough.mp4`)

**Setup:** Single centered 390 px phone (`x: 765..1155`) at `1920×1080` (`/?demo=1&clean=1#/`, switching to `#/friend` for callouts 15–17). Ring (`4px #2B2350` + `#E0703A` halo) + arrow connector + `#E0703A` pill placed outside phone bounds (`right` ≥ `x=1210`, `left` ≤ `x=710` when `cx < 930`, or `below` routed down the `rating-3`/`rating-4` gutter below `.rating-grid`). Persistent 26 px `"Dramatised demo"` top-left across entire timeline. Poster extracted at `posterAt` (`8 → 3` result screen).

**Timing & structure:** `0:00.0–0:01.0` Title card (0.25 s fade) → `0:01.0–1:02.0` Main walkthrough (~61.0 s, 17 callouts, clang at ~`0:31.8` out) → `1:02.0–1:04.0` End card (0.30 s fade). **Total ≈ 64.0 s.**

### Complete Callout Table (all 17 pills verified ≤ 6 words)

| # | Out Time (Dur) | Screen / State | Target Element / `data-testid` | Click? | Side | Pill Text (word count) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `0:02.5` (1.5 s) | Choose your first step | `data-testid="rung-teacher"` | Yes | Right | `Choose a first step` (4) |
| 2 | `0:05.4` (1.5 s) | Choose your first step | `data-testid="build-pass"` | Yes | Right | `Make a +1 Pass` (4) |
| 3 | `0:09.2` (1.5 s) | Your +1 Pass | `data-testid="send-whatsapp"` | Yes | Right | `Open WhatsApp` (2) |
| 4 | `0:12.6` (1.5 s) | Did you send it? | `data-testid="sent-confirm"` | Yes | Right | `Tap: I sent it` (4) |
| 5 | `0:16.4` (1.6 s) | Pass sent (BroadcastChannel reply) | `data-testid="requester-friend-reply"` | No | Right | `Friend replies in chat` (4) |
| 6 | `0:19.4` (1.5 s) | Pass sent | `data-testid="friend-coming"` | Yes | Right | `My friend is coming` (4) |
| 7 | `0:24.1` (1.5 s) | Doorway (`Form teacher's door`) | `.drawer-trigger` (`Practise first line`) | Yes | Right | `Optional practice drawer` (3) |
| 8 | `0:26.7` (1.8 s) | Doorway (drawer open; nothing typed) | `.drawer-note` | No | Right | `AI practice · not a real person` (6 excl. `·`) |
| 9 | `0:30.6` (1.5 s) | Doorway (drawer closed) | `data-testid="walked-in"` | Yes | Right | `I spoke to my teacher` (5) |
| — | `~0:31.8` | **CLANG!** impact beat | `[data-testid="clang-stage"][data-clang-phase="landed"]` | — | — | *(No pill; `clang.wav` frame-locked; reflection reveals + 1.8 s hold)* |
| 10 | `0:36.0` (1.6 s) | Drop the plate (1–10 grid) | `data-testid="rating-3"` | Yes | Below gutter | `Rate how awkward it felt` (5) |
| 11 | `0:39.2` (1.8 s) | Drop the plate (`8 → 3` result) | `[data-testid="fictional-bars"] .fictional-plain` | No | Right | `Fictional example` (2; 24 px) |
| 12 | `0:42.1` (1.5 s) | Footer (persistent on all screens) | `data-testid="safety-open"` | Yes | Right | `Talk to a person now` (5) |
| 13 | `0:45.1` (1.8 s) | Safety sheet (held ≥ 3.2 s total) | `[data-testid="safety-sheet"] .safety-row:first-child` | No | Right | `995 emergency first` (3) |
| 14 | `0:48.2` (1.5 s) | Safety sheet | `data-testid="safety-back"` | Yes | Right | `Close safety sheet` (3) |
| 15 | `0:53.2` (1.5 s) | Friend's Wingman card (`#/friend`) | `data-testid="friend-yes"` | Yes | **Left** | `Friend taps: I can come` (5) |
| 16 | `0:56.2` (1.8 s) | Friend's card (accepted state) | `data-testid="friend-reply-card"` | No | Right | `Friend's ready-to-send reply` (3) |
| 17 | `0:58.8` (2.0 s) | Friend's card (guidance note) | `data-testid="friend-guidance"` | No | Right | `Walk beside them · let them decide` (6 excl. `·`; 24 px) |

---

## 4. Deliverable (c) — Deck Usage Note (`media/deck.pdf`)

- **Ownership:** Owned exclusively by the slides thread (`pitch/` → `media/deck.pdf`, final due 09:30 SGT). Do **not** edit `pitch/` or `media/deck.pdf`.
- **Page mapping (current draft: 21 pp, `1440×810 pt`, exact 16:9):**
  - **PDF pages 1–11 (Slides 0–10):** Rasterized at 96 dpi (`1920×1080` exact, zero crop/zoom) and used as the slide track in deliverable **(d)**.
  - **PDF pages 12–21 (Appendix grid + 9 Q&A cards):** Excluded from video **(d)** (PDF submission & live Q&A only).

---

## 5. Deliverable (d) — Presentation Video (`media/plus-one-presentation.mp4`)

**Strategy:** Use `media/deck.pdf` pages 1–11 + ElevenLabs VO from `pitch/script.txt` (applying only the 3 pre-approved cuts from `pitch/script.txt`'s `IF YOU'RE RUNNING LONG` list + omitting the spoken word `"CLANG:"` where the real synthesized clang plays + adding `9151 1767` on Slide 6). **Splice Demo clip (a)'s Stage body (`media/plus-one-demo.mp4`, `1.25–35.75 s` = `34.5 s`, which already carries the persistent `"Dramatised demo"` label and frame-locked `clang.wav`) directly between Slide 4 and Slide 5**, moving Slide 4's Wingman-card sentences and Slide 5's action narration onto the matching Stage beats with a **2.0 s VO silence window around the CLANG**.

**Total spoken words:** 604 w (down from 632 w; −28 net words). **Planned runtime:** **4:27.5 (267.5 s)** at 150 wpm (**32.5 s headroom** under 5:00; still ≤ 4:50 even at 136 wpm).

### Slide-by-Slide & Demo Cut-In Table

| Slide (PDF p.) | On-Screen Visual | VO Segment & Script from `pitch/script.txt` (trims marked `~~…~~`) | Words | Target Dur (Cumul.) | Demo Cut / Audio Cues |
| --- | --- | --- | --- | --- | --- |
| **Slide 0** (p. 1) | Door name plate `Plus-One` + Pango (`CAN TAHAN`) | **`vo-00`:** Hi, we're the team behind Plus-One. | 6 | **3.5 s** (`0:00.0–0:03.5`) | Clean cut to Slide 1 |
| **Slide 1** (p. 2) | `Walking in alone is hard. Asking a friend feels weak.` · `35.1%` (Pang et al. 2017) | **`vo-01`:** Picture the bell going after class. You've decided to tell your form teacher you're struggling. The door is right there, but walking up alone is hard. This is Pango. The plate on his back says "can tahan": I can cope on my own. In a 2016 survey of 940 Singapore students aged 14 to 18, 35.1% expected most friends would see them as weak if they thought they had a mental illness. So even asking a friend to come along can feel like a risk. Plus-One lets you invite one friend to your first step. | 95 | **39.5 s** (`0:03.5–0:43.0`) | No trim; 0.3 s lead-in, 1.2 s tail |
| **Slide 2** (p. 3) | `Awareness is high. Taking the step is the gap.` · `94.1%` / `70%` / `86.9%` + 3 barrier pills | **`vo-02`:** In Beyond the Label's FY2025 evaluation, 94.1% of programme participants knew about mental-health support, yet positive attitudes and willingness to seek help both fell. MOH reported this year that 70% of young persons with mental-health symptoms didn't seek professional support. And in the 2025 national survey, 86.9% of 18-to-29-year-olds said they would turn to informal support, like friends and family, if they couldn't cope with stress. ~~The barriers are stigma, self-reliance and uncertainty.~~ | 61 | **25.5 s** (`0:43.0–1:08.5`) | **Trim (−7 w):** barrier pills already on screen (`script.txt` cut list) |
| **Slide 3** (p. 4) | `Send one friend a +1 Pass.` · 2 phones + 3 wingman moves | **`vo-03`:** So we start with the people they already trust. You send one friend a +1 Pass, in your own chat. It says exactly what you need: "Can you come with me somewhere? Zero questions. Just walk me to the door." Your friend gets a Wingman card with three moves. | 49 | **21.0 s** (`1:08.5–1:29.5`) | No trim |
| **Slide 4** (p. 5) | `Pick a step. Set the boundary. Send it yourself.` · 6-rung ladder + 4 chips | **`vo-04`:** Here's the flow. Pick your step~~: a proper talk with a friend, your form teacher, the school counsellor, mindline, CHAT, or a parent~~. Rate how awkward asking feels. Pick your boundaries, like zero questions, and send it yourself in your usual chat. The pass never says where you're going or why. *(Friend-card lines move to Demo cut-in)* | 34 | **15.0 s** (`1:29.5–1:44.5`) | **Trim (−17 w):** ladder visible on slide (`script.txt` cut list). **Demo cuts IN at `1:44.5`.** |
| **DEMO CLIP (a)** *(Stage body)* | **CUT IN `media/plus-one-demo.mp4` (`1.25–35.75 s`)** · Two-phone Stage, persistent `Dramatised demo` top-left, Beats 1–6 | **`vo-demo-1` (`@+0.4 s`, Beat 1):** This is a dramatised demo. She sends the pass in her own chat, then confirms she sent it. *(18 w; final-check fix: fills send-beat silence)*<br>**`vo-demo-2` (`@+7.2 s`, Beats 2–3):** Your friend opens the card: sit beside you, don't peek or quiz, mark the win. They reply "I can come", or "I can't today", with no explanation needed. *(28 w, from Slide 4)*<br>**`vo-demo-3` (`@+18.6 s`, Beat 4):** They walk over together. The friend waits outside. You tap "I spoke to my teacher". *(15 w, from Slide 5)*<br>*(**`+23.4–25.4 s`: VO SILENT** — `clang.wav` fires at `~+24.3 s`)*<br>**`vo-demo-4` (`@+25.4 s`, Beat 5):** ~~and CLANG:~~ The plate drops. *(3 w)*<br>**`vo-demo-5` (`@+27.7 s`, Beat 6):** In this fictional example, she expected an 8 out of 10, and rated it a 3 afterwards. *(17 w; final-check fix: prediction vs rating, not measured change)* | 65 | **34.5 s** (`1:44.5–2:19.0`) | **Cut IN:** `1:44.5` · **Cut OUT:** `2:19.0`. Preserves Stage audio (`clang.wav`); **Trim (−2 w):** drops spoken `"and CLANG:"` so real clang owns the beat. |
| **Slide 5** (p. 6) | `Walk to the door together. Drop the plate.` · `Dramatised demo` · big `Fictional example: 8 → 3` | **`vo-05`:** You can enter any rating, or skip it. | 10 | **6.0 s** (`2:19.0–2:25.0`) | Demo cuts OUT into Slide 5 recap; 2.0 s visual hold on `8 → 3` card |
| **Slide 6** (p. 7) | `Urgent help comes first, on both phones.` · `995`, `SOS 1767`, `SOS CareText WhatsApp 9151 1767`, `mindline 1771` + Still Pango | **`vo-06`:** Plus-One is for a first step, not a crisis. A Talk to a person now button is on every screen, on both phones. 995 for a medical emergency, police 999 if someone is in danger, then SOS 1767, SOS CareText on WhatsApp **9151 1767**, and mindline 1771. ~~There are no accounts.~~ The pass carries no destination or reason, and your friend's messages never reach an AI. | 52 | **23.0 s** (`2:25.0–2:48.0`) | **Trim (−4 w):** `"no accounts"` on card (`script.txt` cut list). **Add (+2 w):** `9151 1767`. **Mandatory +2.0 s silent hold** on contacts after VO. |
| **Slide 7** (p. 8) | `Services are the door. Plus-One is the walk there.` · 5 doors + NYP/NUS note | **`vo-07`:** Singapore already has the doors: form teachers, school counsellors, mindline 1771, CHAT. Today, friends are told to offer to come along: NYP's counselling page suggests it, and NUS trains peer student supporters. Plus-One flips that. The person taking the step asks, and sets the terms. It doesn't replace any service. It is the walk there. | 55 | **23.5 s** (`2:48.0–3:11.5`) | No trim |
| **Slide 8** (p. 9) | `One pass, built for all three outcomes.` · ① Respectful action · ② Inclusive spaces · ③ Help-seeking as strength | **`vo-08`:** We built one pass for all three outcomes in the brief. Concrete, respectful action: your friend gets three clear moves. Inclusive spaces: no questions asked, no reason needed, and "I can't today" is a fine answer. Help-seeking as strength: asking is the strong move, and the plate drops. | 48 | **20.5 s** (`3:11.5–3:32.0`) | No trim |
| **Slide 9** (p. 10) | `Our proposed pilot counts steps taken, not downloads.` · Week 1 / Weeks 2–4 / Day 7 · `≤ S$400` / `S$0.15` | **`vo-09`:** This is our proposed next step. First, counsellors and young people with lived experience review the flow. In weeks two to four, an opt-in campus pilot for students 18 and over, where consent is simpler, compares Plus-One with an ordinary private invitation. At day seven we ask four things separately: did you make contact, go, have company, and have the talk you wanted? We also ask both people about pressure and unwanted sharing. We estimate hosting at up to 400 dollars a year for ten thousand sessions, and a printed pocket card at about 15 cents. | 96 | **40.0 s** (`3:32.0–4:12.0`) | No trim |
| **Slide 10** (p. 11) | `Want company for the first step?` · Milo clink + QR + `plus-one.54-251-104-130.sslip.io` | **`vo-10`:** Nobody should have to take the first step alone. The prototype is live: scan the code and try it. Want company for the first step? Send one friend a +1 Pass. Thank you. | 33 | **15.5 s** (`4:12.0–4:27.5`) | +2.3 s closing hold on QR + live URL |

---

## 6. ElevenLabs Voiceover Inputs (for Deliverable d)

> **Never hardcode or print `ELEVENLABS_API_KEY`.** Load from gitignored `.env.local` (`chmod 600`) at runtime only.

| Parameter | Value |
| --- | --- |
| **Endpoint** | `POST https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128` |
| **Model** | `eleven_multilingual_v2` (handles Singapore terms cleanly: `can tahan`, `mindline 1771`, `kopi`, `Cher`) |
| **Voice** | `21m00Tcm4TlvDq8ikWAM` (**Rachel** — warm, calm, clear English; fallback: `XB0fDUnXU5powFXDhCwa` **Charlotte** or `nPczCjzI2devNBz1zQrb` **Brian**) |
| **Voice settings** | `{"stability": 0.55, "similarity_boost": 0.75, "style": 0.10, "use_speaker_boost": true}` |
| **Segments (16 files)** | `media/raw/vo/{vo-00,vo-01,vo-02,vo-03,vo-04,vo-demo-1,vo-demo-2,vo-demo-3,vo-demo-4,vo-demo-5,vo-05,vo-06,vo-07,vo-08,vo-09,vo-10}.mp3` using the exact non-struck text in §5 |
| **Pronunciation check** | Spot-listen `vo-01` (`"can tahan"`), `vo-06` (`"995"`, `"1767"`, `"9151 1767"`, `"1771"`), and `vo-07` (`"NYP"`, `"NUS"`, `"CHAT"`). If ElevenLabs misreads a number, spell spaced digits (`"nine nine five"`, `"one seven six seven"`) in that segment only. |

---

## 7. Production Commands

### A. Deliverables (a) and (b) — Existing Tools

```bash
# 1. Build production bundle (or skip local server by setting BASE_URL=https://plus-one.54-251-104-130.sslip.io)
npm install
npm run build

# 2. Synthesize clang.wav + record raw 1920x1080 WebM captures + timing JSON
node media/tools/make-clang.mjs
node media/tools/record-stage.mjs        # -> media/raw/stage.webm + stage.json
node media/tools/record-walkthrough.mjs  # -> media/raw/walkthrough.webm + walkthrough.json + walkthrough-meta.json

# 3. Compose final MP4s (<=50 MB, 1920x1080, 30 fps, +faststart) + poster PNGs
node media/tools/compose.mjs demo        # -> media/plus-one-demo.mp4 + media/plus-one-demo-poster.png
node media/tools/compose.mjs walkthrough # -> media/plus-one-walkthrough.mp4 + media/plus-one-walkthrough-poster.png

# 4. Extract audit frames (scene > 0.02 + 1 fps)
bash media/tools/extract-frames.sh media/plus-one-demo.mp4 media/raw/frames-demo
bash media/tools/extract-frames.sh media/plus-one-walkthrough.mp4 media/raw/frames-walkthrough
```

### B. Deliverable (d) — Presentation Video (`pdftoppm` + ElevenLabs + `ffmpeg`)

Run after final `media/deck.pdf` lands (09:30 SGT) and `media/plus-one-demo.mp4` passes frame audit.

```bash
# 1. Rasterize deck pages 1–11 (Slides 0–10) to exact 1920x1080 PNGs (1440x810 pt @ 96 dpi; zero crop/zoom)
rm -rf media/raw/slides media/raw/vo media/raw/pres-segs
mkdir -p media/raw/slides media/raw/vo media/raw/pres-segs
pdftoppm -png -r 96 -f 1 -l 11 media/deck.pdf media/raw/slides/slide
file media/raw/slides/slide-01.png   # Expect: 1920 x 1080

# 2. Synthesize 16 VO MP3s via ElevenLabs (reads ELEVENLABS_API_KEY from gitignored .env.local; never echoed)
#    Create media/raw/vo/segments.json mapping each segment ID (vo-00..vo-10, vo-demo-1..5) to its exact §5 text, then:
set -a && source .env.local && set +a
export VOICE_ID="${ELEVENLABS_VOICE_ID:-21m00Tcm4TlvDq8ikWAM}"
node -e '
  const fs = require("fs");
  const segs = JSON.parse(fs.readFileSync("media/raw/vo/segments.json", "utf8"));
  (async () => {
    for (const [id, text] of Object.entries(segs)) {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${process.env.VOICE_ID || "21m00Tcm4TlvDq8ikWAM"}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ model_id: "eleven_multilingual_v2", text, voice_settings: { stability: 0.55, similarity_boost: 0.75, style: 0.10, use_speaker_boost: true } })
      });
      if (!res.ok) throw new Error(`${id}: HTTP ${res.status}`);
      fs.writeFileSync(`media/raw/vo/${id}.mp3`, Buffer.from(await res.arrayBuffer()));
      console.log(`Saved media/raw/vo/${id}.mp3`);
    }
  })().catch((e) => { console.error(e.message); process.exit(1); });
'

# 3. Render static slide segments (00..04, 05..10) using actual ffprobe VO durations + pads (no zoom/crop)
FFMPEG=/opt/homebrew/bin/ffmpeg
FFPROBE=/opt/homebrew/bin/ffprobe
render_slide() {
  local idx="$1" png="$2" vo="$3" pad_after="$4" out="$5"
  local vo_dur total_dur
  vo_dur=$("$FFPROBE" -v error -show_entries format=duration -of csv=p=0 "$vo")
  total_dur=$(python3 -c "print(round(0.30 + float('$vo_dur') + float('$pad_after'), 3))")
  "$FFMPEG" -hide_banner -loglevel warning -y \
    -loop 1 -t "$total_dur" -i "$png" \
    -i "$vo" \
    -filter_complex "\
      [0:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#FFF8EC,fps=30,format=yuv420p,setsar=1[v];\
      anullsrc=r=48000:cl=stereo:d=${total_dur}[sil];\
      [1:a]aresample=48000,aformat=channel_layouts=stereo,adelay=300|300[vo];\
      [sil][vo]amix=inputs=2:duration=first:normalize=0[a]" \
    -map "[v]" -map "[a]" \
    -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -r 30 \
    -c:a aac -b:a 192k -ar 48000 -ac 2 -t "$total_dur" "$out"
}

render_slide 00 media/raw/slides/slide-01.png media/raw/vo/vo-00.mp3 0.8 media/raw/pres-segs/00.mp4
render_slide 01 media/raw/slides/slide-02.png media/raw/vo/vo-01.mp3 1.0 media/raw/pres-segs/01.mp4
render_slide 02 media/raw/slides/slide-03.png media/raw/vo/vo-02.mp3 1.0 media/raw/pres-segs/02.mp4
render_slide 03 media/raw/slides/slide-04.png media/raw/vo/vo-03.mp3 1.0 media/raw/pres-segs/03.mp4
render_slide 04 media/raw/slides/slide-05.png media/raw/vo/vo-04.mp3 1.0 media/raw/pres-segs/04.mp4
render_slide 05 media/raw/slides/slide-06.png media/raw/vo/vo-05.mp3 1.8 media/raw/pres-segs/05.mp4
render_slide 06 media/raw/slides/slide-07.png media/raw/vo/vo-06.mp3 2.0 media/raw/pres-segs/06.mp4
render_slide 07 media/raw/slides/slide-08.png media/raw/vo/vo-07.mp3 1.0 media/raw/pres-segs/07.mp4
render_slide 08 media/raw/slides/slide-09.png media/raw/vo/vo-08.mp3 1.0 media/raw/pres-segs/08.mp4
render_slide 09 media/raw/slides/slide-10.png media/raw/vo/vo-09.mp3 1.0 media/raw/pres-segs/09.mp4
render_slide 10 media/raw/slides/slide-11.png media/raw/vo/vo-10.mp3 2.3 media/raw/pres-segs/10.mp4

# 4. Build Demo cut-in segment (Stage body 1.25–35.75 s of plus-one-demo.mp4 + synced VO around CLANG)
"$FFMPEG" -hide_banner -loglevel warning -y \
  -ss 1.25 -to 35.75 -i media/plus-one-demo.mp4 \
  -i media/raw/vo/vo-demo-1.mp3 \
  -i media/raw/vo/vo-demo-2.mp3 \
  -i media/raw/vo/vo-demo-3.mp3 \
  -i media/raw/vo/vo-demo-4.mp3 \
  -i media/raw/vo/vo-demo-5.mp3 \
  -filter_complex "\
    [0:v]fps=30,format=yuv420p,setsar=1[v];\
    [0:a]aresample=48000,aformat=channel_layouts=stereo[aclang];\
    [1:a]aresample=48000,aformat=channel_layouts=stereo,adelay=400|400[v1];\
    [2:a]aresample=48000,aformat=channel_layouts=stereo,adelay=7200|7200[v2];\
    [3:a]aresample=48000,aformat=channel_layouts=stereo,adelay=18600|18600[v3];\
    [4:a]aresample=48000,aformat=channel_layouts=stereo,adelay=25400|25400[v4];\
    [5:a]aresample=48000,aformat=channel_layouts=stereo,adelay=27700|27700[v5];\
    [aclang][v1][v2][v3][v4][v5]amix=inputs=6:duration=first:normalize=0[a]" \
  -map "[v]" -map "[a]" \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 192k -ar 48000 -ac 2 -t 34.5 media/raw/pres-segs/04b-demo.mp4

# 5. Concat all 12 segments cleanly -> media/plus-one-presentation.mp4 + poster PNG
cat <<'EOF' > media/raw/pres-concat.txt
file 'pres-segs/00.mp4'
file 'pres-segs/01.mp4'
file 'pres-segs/02.mp4'
file 'pres-segs/03.mp4'
file 'pres-segs/04.mp4'
file 'pres-segs/04b-demo.mp4'
file 'pres-segs/05.mp4'
file 'pres-segs/06.mp4'
file 'pres-segs/07.mp4'
file 'pres-segs/08.mp4'
file 'pres-segs/09.mp4'
file 'pres-segs/10.mp4'
EOF

"$FFMPEG" -hide_banner -loglevel warning -y \
  -f concat -safe 0 -i media/raw/pres-concat.txt \
  -c copy -movflags +faststart media/plus-one-presentation.mp4

"$FFMPEG" -hide_banner -loglevel warning -y \
  -ss 1.0 -i media/plus-one-presentation.mp4 -frames:v 1 -update 1 \
  media/plus-one-presentation-poster.png

# 6. Verify 1920x1080, <=300 s, <=50 MB, extract audit frames, and run secret scan
"$FFPROBE" -v error -show_entries format=duration,size -show_entries stream=width,height,codec_name \
  -of default=noprint_wrappers=1 media/plus-one-presentation.mp4
bash media/tools/extract-frames.sh media/plus-one-presentation.mp4 media/raw/frames-presentation
bash scripts/check-secrets.sh
```

---

## 8. Frame-Audit Checklists (10–20 Frames per Neon Agent)

Extract `scene > 0.02` + `1 fps` for every final MP4 via `media/tools/extract-frames.sh`. Split extracted PNGs into batches of **10–20 frames per Neon audit agent**; fix any defect, re-render, and re-audit until zero defects remain.

### Universal Checks (every batch, all 3 videos)

- Frame is exact `1920×1080`, zero zoom/crop/letterbox distortion, zero clipped text or buttons.
- Zero white/black flashes, stale DOM flickers, unloaded fallback fonts, cursor artifacts, or console overlays.
- Zero real names, zero API keys, zero `localhost` URLs, zero unapproved or legacy helpline numbers (only `995`, `SOS 1767`, `SOS CareText WhatsApp 9151 1767`, `mindline 1771`).
- Contrast, alignment, and "eye test" legibility hold at projector distance.

### Per-Video Audit Matrix

| Video | Est. Audit Frames | Neon Batching (10–20 frames/agent) | Specific Frame Checks |
| --- | --- | --- | --- |
| **(a) `plus-one-demo.mp4`** (~37.5 s) | ~15 scene + 38 `1fps` ≈ **53 frames** | **3–4 batches** (~14–18 frames each) | 1. Single top-left `"Dramatised demo"` (26 px) on title, every Stage beat, and end card — **no double label**.<br>2. Beat 1: `Zero questions` + `Just walk me to the door` + neutral `+1 Pass` preview fully visible; no destination/reason in pass.<br>3. Beat 2: `I can come` and `I can't today` equal width/emphasis; `Need urgent help now?` visible at top; all 3 moves readable.<br>4. Beat 3: `"I can come. Where should we meet?"` visible on **both** phones simultaneously.<br>5. Beat 4: `"Cher, got a minute?"` left; `4B` waiting scene + `"I'll wait here."` right.<br>6. Beat 5: Cracked plate + chip + `CLANG!` own frame before Milo reveal; verify `compose.mjs` visual-lock frame matches audio waveform.<br>7. Beat 6: `Fictional example` directly beside `8 → 3`; bottom caption reads `Fictional example: 8 → 3`; end card URL exact (`plus-one.54-251-104-130.sslip.io`). |
| **(b) `plus-one-walkthrough.mp4`** (~64.0 s) | ~40 scene + 64 `1fps` ≈ **104 frames** | **6–7 batches** (~15–18 frames each) | 1. Single top-left `"Dramatised demo"` across full timeline; centered 390 px phone never clipped top/bottom.<br>2. Every one of the **17 callout rings** tightly frames its target (`±6 px`), with connector arrow pointing cleanly and pill never overlapping phone UI.<br>3. Callout #8: `.drawer-note` visible (`AI practice · not a real person`); nothing typed in input; drawer cleanly closed before #9.<br>4. Callout #10 (`rating-3`): connector routes down the `3`/`4` gutter and **below** `.rating-grid` — buttons `1–10` completely unobstructed.<br>5. Callout #11: `Fictional example` directly visible beside `8 → 3`.<br>6. Callouts #12–14 (Safety sheet): `995` **first**, then `SOS 1767`, `SOS CareText` (`9151 1767`), `mindline 1771`; Still Pango seated and quiet; sheet held ≥ 3 consecutive `1fps` frames.<br>7. Callout #15 (`friend-yes`): pill placed on **LEFT** side so connector never crosses `I can't today`; #16–17 pills crisp and unclipped. |
| **(d) `plus-one-presentation.mp4`** (~4:27.5) | ~30 scene + 268 `1fps` (all 30 scene + 35 demo `1fps` + 2–3 `1fps` per static slide ≈ **100 key frames**, or full 298 frames) | **6–7 key-frame batches** (or **16 batches** for exhaustive `1fps` sweep, 15–19 frames each) | 1. Every slide (`0–10`, PDF pp. 1–11) fills `1920×1080` cleanly with zero cropping, zero zoom, and zero appendix bleed (pp. 12–21 excluded).<br>2. Verified numbers match deck/README verbatim: `35.1%`, `94.1%` (`as reported`), `70%`, `86.9%`, `≤ S$400`, `S$0.15` (`planning estimates`).<br>3. Cut-in (`1:44.5`) and cut-out (`2:19.0`) of demo clip (a): zero stray title/end frames from standalone demo; `"Dramatised demo"` visible on every frame of demo cut-in and on Slide 5.<br>4. Audio spot-check on demo cut-in: `vo-demo-3` ends before `clang.wav`, `vo-demo-4` starts after `clang.wav`, zero VO clipping at `2:19.0`.<br>5. Slide 6 (`2:25.0–2:48.0`): `995` first, `SOS 1767`, `SOS CareText WhatsApp 9151 1767`, `mindline 1771` crisp on both mockups + badges; ≥ 2 `1fps` frames of post-VO silence hold.<br>6. Slide 10 (`4:12.0–4:27.5`): QR code uncropped and scan-tested; URL `plus-one.54-251-104-130.sslip.io` exact; final runtime ≤ `5:00.0` and file size ≤ `50 MB`. |
