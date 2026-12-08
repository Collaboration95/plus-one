# Plus-One Wireframe Audit (`hack/v2/wireframes/plus-one/`)

## Spec & Brief Fixes Applied
- **Screen 1 (Ladder):** Replaced 2×2 grid with 6-rung help-seeking ladder (`Ask a friend for a proper talk` → `Tell my tutor / form teacher` → `School counsellor` → `mindline 1771` → `CHAT` → `Tell a parent`), low rungs first, header `"Want company for the first step?"`, `aria-pressed` states.
- **Screen 2 (+1 Pass):** Added top `"Need urgent help now?"` safety link; replaced venue-leaking card with `"What your friend will see"` generic preview (`"Can you come with me somewhere on Wed? Zero questions."`) + neutral place selector (`meet at canteen` / `MRT gantry`); added `"Continue on my own"` solo shortcut.
- **Screen 3 (Friend's phone):** Added top `"Need urgent help now?"`, removed `"Block T"` (now neutral `meet at canteen`), replaced single CTA with equal-weight `"I can come"` / `"I can't today"` + `"No explanation needed."`, kept 3 wingman moves + `"You're a friend, not their counsellor."`.
- **Screen 4 (Doorway):** Kept `School counsellor` as default shown path; added collapsed `Parent rung` drawer carrying the `"Is it safe to tell them?"` chip (auto-expands if Parent rung chosen, with counsellor/1771 redirect + Mandarin back-translation).
- **Screen 5 (Clang + reflection):** Reworded to `"How awkward was it, really?"`, badged 8→3 bars `"DEMO BARS"` (switches to `"YOURS"` on user input via 1–10 slider), preserved static CLANG plate-on-floor & Milo end state.
- **Copy, A11y & Safety:** Trimmed headings to ≤6 words/screen; AA contrast (ink 16.4:1, muted `#574F47` 7.7:1, `#A8441B`/white 6.0:1, `#7A2D0E`/`#FBECE4` 8.2:1); visible `:focus-visible`, `prefers-reduced-motion`, persistent `"talk to a person now"` on every screen; numbers `995` · `SOS 1767` · `CareText 9151 1767` · `mindline 1771` (zero `6389 2222`).

## Verification (Headless Chrome via `python3 -m http.server`)
- **Console errors:** `0` across all 6 static screens (`?screen=0..4,safety&static=1`) and interactive walkthrough.
- **Layout / overflow:** `0` overflow or clipping across all 6 screens in `390×780` frame (`scrollHeight === clientHeight`).
- **Artifacts updated:** `index.html`, `README.md`, `preview.png` (3×2 contact sheet, 1410×1776), `AUDIT.md`.
- Orchestrator post-panel fix (21:00): time and place removed from the pass and Wingman card ("Time & place: in your chat"), matching PACK/SPEC privacy; 'poly FYP & prelims' → 'FYP started'. Re-checked in headless Chrome.
