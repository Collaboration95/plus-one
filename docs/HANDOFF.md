# Plus-One · handoff

Youth Impact Hack 2026 · Mental Health (Singapore). *Want company for the first step? Send one friend a +1 Pass.*

## Where things are

| What | Where |
|---|---|
| Live app | https://plus-one.54-251-104-130.sslip.io (Stage view: `/#/stage`) |
| Live build | `main@7c6b434` (code frozen ~03:15 SGT, 9 Dec; later commits are docs and media only) |
| Repo | github.com/Collaboration95/plus-one (public) |
| Slides | `media/deck.pdf`, owned by the slides thread (`pitch/`, script `pitch/script.txt`, FAQ `pitch/faq.txt`) |
| Demo video | `media/plus-one-demo.mp4`: 37.2 s, 1.8 MB, two-phone Stage, "Dramatised demo" label, clang only |
| Walkthrough | `media/plus-one-walkthrough.mp4`: 64.0 s, 1.3 MB, 17 callouts |
| Presentation | `media/plus-one-presentation.mp4`: 4:53.6, 16.0 MB (v4, from deck R8 `944b961`), deck plus ElevenLabs VO (Rachel) plus a demo cut-in, −18.3 LUFS |
| Posters | `media/*-poster.png` |
| Shot list | `media/SHOTLIST.md` (locked; §5 is the VO text) |
| Loop log / scores | `docs/LOOP.md`, `docs/EVAL.md`, audits in `docs/audits/` |

## Run it

```bash
npm install
npm run build            # tsc --noEmit && vite build
npm test                 # 524 unit tests (node --test)
PORT=5190 node server/index.mjs   # serves dist/ + /api/llm; reads OPENAI_API_KEY from .env.local
npm run e2e:safety -- http://127.0.0.1:5190   # 84 browser safety checks (+4 with a no-key server as 2nd arg)
SHOTS_PORT=5193 npm run shots     # screenshots (also: npm run stage-shots)
bash scripts/check-secrets.sh && git push   # run the scan un-piped so a failure blocks the push
bash deploy/deploy.sh main        # the only deploy path (shared host; touches only yih-plus-one)
```

Without a key, the scripted demo and preset lines work. Typed practice text can't be checked, so it never reaches the celebration (fail-closed).

Media rebuilds are in `media/README.md`: `npm run record`, `npm run compose`, `node media/tools/compose-presentation.mjs [--skip-slides] [--only-tts ids]`, then the loudness pass, then `media/tools/extract-frames.sh` for audits. The ElevenLabs key comes from `.env.local` and is never printed.

## Score history (5-persona Neon judge panel, /10)

| R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 |
|---|---|---|---|---|---|---|---|
| 7.45 | 8.18 | 8.56 | 8.86 | 9.10 | 9.31 | 9.39 | 9.43 |

The PS gate passed every round (8.5 → 9.6). The safety e2e suite grew from 20 to 84 checks.

**Final checks (9 Dec):**
- Live UAT on phone 390×844 and desktop 1440×900: safety sheet with tel:995 first, live AI reply, completion to clang, the friend's equal decline, zero console errors.
- Live safety e2e: 84/84.

## Problem statement outcomes

1. **Concrete, respectful action:** the friend's Wingman card gives three moves (sit beside, don't peek or quiz, mark the win) and an equal "I can't today".
2. **Inclusive spaces:** zero questions and no reason needed. The pass never says where or why, and the friend's messages never reach an AI.
3. **Help-seeking as strength:** asking is framed as the strong move. The "CAN TAHAN" plate drops (clang) only after a checked step.

## Known issues

- README "Known limits":
  - no filter catches every phrasing;
  - AI needs a server key;
  - not yet tested with young people or counsellors;
  - Chinese and Tamil IME only simulated.
- Small copy edges:
  - the practice placeholder clips ("…latel") on narrow phones;
  - the scripted doorway says "Form teacher's door" while the Choose rung says "Tell my tutor / form teacher";
  - the walkthrough's safety screen shows the app's real Police 999 and mindline WhatsApp rows, beyond the four headline numbers. This is correct and kept.
- Astra's red-team rounds were time-boxed by the supervisor at ~05:00 with the fail-closed fix plus Known limits. See `docs/audits/R10-astra.md`.
- Presentation v3 includes all five of Astra's final accuracy fixes: the VO lines, plus the slides-thread deck FINAL-2 (`bf962da`), which changed slide 1 to "Some fear looking weak", added the stress condition to the 86.9% figure on slide 2, and split slide 6 into "995 medical emergency / Police 999" and "mindline call 1771 · WhatsApp 6669 1771". v4 re-renders from deck R8 (`944b961`): the deck is now 11 pages, the on-slide demo stamp is gone from slide 5 (the cut-in footage keeps its label, and slide 5 keeps "Fictional example"), and slides 3, 4, 7, 8 and 9 are trimmed. If the deck changes again, delete `media/raw/slides/*.png`, re-render with `--skip-tts`, then run the loudness pass.

## Safety contacts (exact)

- 995 (Police 999 if someone is in danger)
- SOS 1767
- SOS CareText (WhatsApp 9151 1767)
- mindline 1771 (WhatsApp 6669 1771)
- Never 6389 2222.
