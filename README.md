<img src="docs/art/pango-hero.png" width="160" alt="Pango the pangolin">

# Plus-One: want company for the first step?

**Youth Impact Hack 2026 · Mental Health · Singapore**

[**Live app ↗**](https://plus-one.54-251-104-130.sslip.io) · [**Stage demo ↗**](https://plus-one.54-251-104-130.sslip.io/#/stage) · **Slides** and **Video**: coming with the submission (`media/`)

![Plus-One requester and friend phones side by side with Pango the pangolin](docs/images/hero.png)

A student might be ready to tell a tutor they're struggling, or to open a counselling booking page, and still find it hard to ask for company. **Plus-One lets a Singapore student aged 16–25 send one trusted friend a +1 Pass**, choose what help would feel welcome, and take the step with or without them. The friend can agree or decline privately in their usual chat.

## How it works

1. **Pick a step.** Choose a rung on the help-seeking ladder—asking a friend for a proper talk, telling a tutor or form teacher, school counsellor, mindline 1771, CHAT or telling a parent—and rate how awkward asking feels (1–10).
2. **Build the +1 Pass.** Tap boundary chips (`Zero questions`, `Don't read my screen`, `Kopi after`, `Just walk me to the door`), preview the plain text and optional neutral card link, and send it yourself via WhatsApp or Telegram, or continue on your own.
3. **Open the Wingman card.** Your friend sees three concrete moves, the reminder "You're a friend, not their counsellor", and two equal choices—**I can come** or **I can't today**—replying through the existing chat with no explanation needed.
4. **Reach the door.** Walk in together or solo with your first line, booking link or WhatsApp shortcut, plus optional drawers for a two-turn rehearsal or a Mandarin, Malay or Tamil parent line after an "Is it safe to tell them?" check.
5. **Drop the plate.** Tap **I spoke to my teacher** (or your step) and Pango's iron "CAN TAHAN" plate clangs off, then optionally record how awkward asking really felt (lower, same, higher or skip).

## Safety and privacy

- **Talk to a person now, on every screen.** A persistent help sheet sits on both phones, and "Need urgent help now?" sits above sharing and on the friend's card: **995** first for an immediate medical emergency, **SOS 1767**, **SOS CareText** (WhatsApp `9151 1767`), and **mindline 1771** (WhatsApp `+65 6669 1771`).
- **Deterministic safety check before any AI.** Every line typed into rehearsal or the parent drawer runs through `src/safety.ts` (and its server mirror `server/safety.mjs`) before any model request; clear risk opens human help immediately, and ambiguous phrasing opens a check-in with help visible.
- **No accounts, no server database.** Plus-One stores nothing on a server. Optional awkwardness ratings stay in local browser storage and expire after 7 days; friend replies travel through WhatsApp or Telegram, never through our server.
- **Neutral pass, private details.** Every invitation links to the same `#/friend` card. Reason, symptoms, service, venue, time, names and tracking IDs stay out of the pass, URL and link preview.

## Inside

![Plus-One architecture: requester and friend phones exchange the pass over chat, with a zero-dependency Node server, deterministic safety check, optional OpenAI proxy and scripted fallback](docs/images/architecture.png)

**The phone app.** A 390 px Vite + React PWA (plus a desktop `/#/stage` split-screen demo view). The five-screen pass flow, Wingman card, safety sheet and scripted demo mode work with no API key and no server database.

**The AI step.** Optional two-turn first-line rehearsal and Mandarin, Malay or Tamil parent drafts go through a server-side OpenAI proxy (`POST /api/llm`, `gpt-5.4-mini`) after the deterministic safety check. The API key never reaches the browser, and `?demo=1`, a timeout or a missing key falls back to scripted lines.

**Hosting.** One zero-dependency Node server (`server/index.mjs`) serves the built static app, `/healthz` and `/api/llm` behind Caddy on AWS Lightsail in the Singapore region (`ap-southeast-1`).

## Run locally

Requires **Node.js 22+**.

```sh
npm install
npm run dev
```

Open **http://localhost:5183**. Add `?demo=1` to force scripted demo mode.

For live AI rehearsal and parent-language lines, copy the env file and add your `OPENAI_API_KEY`:

```sh
cp .env.example .env.local
```

Useful commands:

```sh
npm test                  # deterministic safety phrase and red-team tests
npm run shots             # capture app screenshots into shots/
npm run build && npm start # build dist/ and run the production Node server on port 8080
```

For AWS Lightsail setup and deployment, see [`deploy/README.md`](deploy/README.md).

## How the project is structured

| Path | What's there |
| --- | --- |
| [`src/screens/`](src/screens/) | The 5 app screens (`ChooseStep`, `BuildPass`, `WingmanCard`, `Doorway`, `Clang`) and `SafetySheet` |
| [`src/pango/`](src/pango/) | Pango the pangolin character poses (armoured, wingman, win, still) |
| [`src/stage/`](src/stage/) | Split-screen Stage view (`/#/stage`) pairing requester and friend phones for projector demos |
| [`src/safety.ts`](src/safety.ts) | Deterministic two-beat safety classifier (`none`, `ambiguous`, `clear`) and Singapore support contacts |
| [`src/llm.ts`](src/llm.ts) | Browser client for `/api/llm` with local safety gate and scripted fallbacks |
| [`server/`](server/) | Zero-dependency production server (`index.mjs`), OpenAI proxy (`llm.mjs`), safety mirror (`safety.mjs`) and Vite dev plugin |
| [`scripts/`](scripts/) | App screenshot capture (`shots.mjs`), architecture PNG renderer (`render-docs.mjs`) and secret check |
| [`deploy/`](deploy/) | AWS Lightsail create, provision, env push, deploy and status scripts |
| [`docs/brief/`](docs/brief/) | Product spec (`SPEC.md`), pitch pack (`PACK.md`) and verified evidence wording (`anchors-verified.md`) |
| [`docs/architecture.html`](docs/architecture.html) | Editable self-contained architecture diagram rendered to `docs/images/architecture.png` |
| [`docs/art/`](docs/art/) | Pango artwork and hero illustrations |
| [`media/`](media/) | Pitch slides (`deck.pdf`) and demo video assets |

---

Pango is a Sunda pangolin, [Singapore's native pangolin](https://www.nparks.gov.sg/florafaunaweb/fauna/2/1/212).
