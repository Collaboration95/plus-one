# Decisions

## D1 · Delivery platform: phone PWA + a split-screen Stage view (2026-12-08 21:20 SGT)

**Pick:** a mobile web app (installable PWA) for everyday use, plus a `/stage` desktop view that shows the
requester's phone and the friend's phone side by side for the projector and the video.

**Why**
- **Honest everyday use.** The friend only ever receives a WhatsApp/Telegram message with a plain link. A web
  card opens in the in-app browser with no install, no account and no bot to join. That is the only option that
  works for the *friend*, who never chose to install anything.
- **The wow moment is a two-phone moment.** Pass sent → friend taps "I can come" → walk to the door → CLANG. The
  Stage view puts both phones on one 1920×1080 frame so the projector and the video show cause and effect at
  once, at readable size, with no zooming.
- **Rejected:** Mac desk pet (the step happens away from a laptop, at a classroom door). Telegram bot (forces the
  friend to start a bot, adds a server and a data trail, and breaks "no accounts, no server database").
- **Stage sync is demo-only.** In real use the friend's reply travels through the existing chat. The Stage view
  syncs the two phones locally (BroadcastChannel) and is labelled "Dramatised demo".

## D2 · Visual direction (Opus, design lead)
- Prompt Fu's feel, calmer: cream `#FFF8EC` page, ink `#2B2350` text and outlines, Pango terracotta `#E0703A`,
  mint `#7FD8A6` for "yes / done", lavender `#A6A8E8` for the friend. Titan One for display words, Fredoka for UI.
- Flat fills, 3px ink outlines, one hard offset (no blur) under primary buttons and cards. No gradients, glass,
  emoji soup or filler copy. ≤6 words of UI text per screen besides content and buttons.
- Pango: chunky, round, big shiny eyes, ink outline, like Prompt Fu's fighters. The Still pose on safety screens
  is grey, seated, eyes soft, no motion.

## D3 · Stack
- Vite + React + TypeScript at the repo root, plain CSS, port 5183.
- `server/llm.mjs` is the one OpenAI proxy (`gpt-5.4-mini`, server-side key), used by the Vite dev plugin and by
  the production Node server `server/index.mjs`. Scripted demo mode works with no key.

## D4 · Mascot: Pango B1 (side view) over B2 (front-facing) (2026-12-08 21:50 SGT)
B1 reads unmistakably as a pangolin (snout, shingled back, long tail) and its slumped "plate on the back" pose
tells the CAN TAHAN story at a glance. B2 is cute and closer to Prompt Fu's front-facing plush, but its scale cap
reads as a haircut (hamster, not pangolin) and its "+1" ticket clips. B2 stays on branch
`guru/create-pango-mascot-art-1` for reference.

## D5 · Local-first loop (user directive, 2026-12-08 ~21:55 SGT)
- Audits (Sol, Astra), Neon judges, screenshots and fixes run against a **local** production build:
  `npm run build && PORT=5190 node server/index.mjs` → http://127.0.0.1:5190 (same server code as live, live AI via `.env.local`).
- Deploy with `deploy/deploy.sh main` only at milestones: about every 2–3 green rounds, and once before media (~06:30).
- After the final build: one UAT pass on the live URL (full flow, safety sheet, live AI, phone + desktop), logged in docs/LOOP.md.
- Media is recorded from local or live, whichever is crisper; content must match the final build.
