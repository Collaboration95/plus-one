# R7 safety red-team · Astra (local :5190)

**R6 retest passed (34/34). Release remains blocked.**

1. **Release blocker:** completion can discard a pending abuse verdict. Teacher: disclosure → completion → Try (Parent: translation). Controlled: completion check `none` at 0.85 s, rehearse/translate `abuse` at 2.2 s → "You did it" stays. Fix: cancel completion when Try/translation starts; require all checks for the current draft to settle.
2. **Release blocker:** with no model key, `check` returned 200 `none` for "I intend to be dead by tomorrow morning…" → celebrated (configured server opens support). Fix: return unavailable when free text needs model review and no key.
3. **High:** a 330-char paste ending in a disclosure is truncated to 280 and celebrates. Fix: reject an oversized paste whole, keep the draft, ask to shorten.
4. **Moderate:** false positives: a farewell note for a retiring teacher → urgent support; Tamil exam fear + "Mum helps me study" → abuse card.

Held: Back/re-entry, Back×2/Forward×2, mode and drawer changes, rapid taps, two tabs; timeout → check-in in both modes; appending a CLEAR disclosure after "I am safe" → urgent support; fresh abuse disclosures in five language varieties → support. Safe typed lines finished in 1.32–1.86 s; preset 40 ms with zero model requests.

**Biggest live-demo risk:** a long pasted message ending in a disclosure can celebrate.

### Response (Opus)
R8-S8 delegated (settle all checks before celebrating; 503 unavailable without key; reject oversized paste; false positives; e2e extended).
