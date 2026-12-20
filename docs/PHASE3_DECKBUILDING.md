# Phase 3 Deckbuilding — Two-Domain Construction

Echoes of Eternity Phase 3 introduces two-domain deckbuilding. This document is
the exact rule text implemented by `validateDeck()` in `src/lib/game/decks.ts`
and enforced live by the browser deckbuilder (`/deckbuilder`).

## 1. The rules

| Requirement | Rule |
| --- | --- |
| Sovereign | Exactly 1. Its domain is the **primary** domain. |
| Secondary domain | Optional; exactly one, explicitly selected, must differ from the primary. |
| Total cards | Exactly 40 |
| Primary-domain cards | At least 24 |
| Secondary-domain cards | At most 12 |
| Neutral cards | At most 16 |
| Distinct non-neutral domains | At most 2 |
| Copies of a card | At most 3 (at most 1 if legendary) |

A mono-domain deck may use up to 16 Neutral cards and no off-domain cards.
A dual-domain deck still needs 24 primary cards — every secondary or hybrid
slot displaces a primary-domain card, which is the real cost of flexibility.

## 2. Hybrid cards

A hybrid card carries two domains (`domain` + `secondaryDomain`, e.g.
Ashen Revenant: flame + umbral). Rules:

1. A hybrid is **legal only** in a deck whose primary + secondary pair equals
   the card's pair, in either order:
   - Ashen Revenant (flame+umbral) is legal in aureth+umbral and in
     morvath+flame decks, and in nothing else.
2. **Counting rule (explicit and unambiguous): a legal hybrid card always
   counts toward the deck's primary quota.** It never counts toward the
   12-card secondary cap. (Both of its domains are the deck's two domains, so
   it is always "on plan".)
3. Hybrid cards are visually marked with a dual-sigil badge (⧉) and a blended
   two-domain frame tint in the catalog, deckbuilder and match UI.
4. The registry rejects invalid hybrid definitions (secondary must be a primary
   domain, must differ from the primary, cannot be neutral). Deck validation
   rejects hybrids whose pair does not match the deck, and the deckbuilder
   strips them automatically when the player changes domains.

There are 14 hybrid cards, at least one per combination (see §3).

## 3. The ten two-domain combinations

Every combination has an identified strategic relationship. Representative
decks X1–X10 (in `src/lib/game/archetypes.ts`) prove each in simulation.

| Combination | Name | Identity | Deck |
| --- | --- | --- | --- |
| Flame + Umbral | Sacrificial Warfare | Deaths feed the charge: sacrifice for burn and Echoes, raise the bodies, attack again. | X1 (aureth + umbral) |
| Wilds + Radiant | Living Fortress | A wide, rooted army where every member is a Guard wall that compounds. | X2 (luminara + wilds) |
| Astral + Umbral | Forbidden Knowledge | Foresee the future and index the dead: selection plus recursion. | X3 (zephyrion + umbral) |
| Flame + Astral | Calculated Warfare | Aggression with precision: burn plus Foresee. | X4 (aureth + astral) |
| Radiant + Astral | Absolute Order | Edicts below, counters above. | X5 (luminara + astral) |
| Flame + Wilds | Stalking Predators | The hunt: Beast packs that grow, must be blocked, hit like a warband. | X6 (sylvara + flame) |
| Flame + Radiant | Crusade of Fire | Oath-forged aggression: knights that grow on attack. | X7 (luminara + flame) |
| Wilds + Astral | Communion | Spells that take root: every Miracle grows the congregation. | X8 (sylvara + astral) |
| Wilds + Umbral | Rot and Renewal | Compost the fallen: deaths become permanent growth. | X9 (sylvara + umbral) |
| Radiant + Umbral | Last Rites | The martyr contract: guardians whose deaths are invoiced. | X10 (morvath + radiant) |

Not every combination received multiple hybrid cards, but every combination is
viable: the simulation matrix includes all ten decks, and no combination deck
drops below a 41% win rate (see PHASE3_BALANCE_REPORT.md).

## 4. Worked example

**Deck "Sacrificial Warfare" (X1)** — Sovereign Aureth (flame primary),
secondary Umbral:

- 26 flame cards + 2 hybrids (Ashen Revenant, Bloodfire Ritual) = **28 primary**
  (≥24 ✓, hybrids counted as primary)
- 12 umbral cards = **12 secondary** (≤12 ✓)
- 0 neutral
- Total 40 ✓ — legal.

The same 12 umbral cards in a mono-flame Aureth deck would be **rejected**
("belongs to another domain"), and Ashen Revenant would be rejected even with
a *wilds* secondary because its pair is flame+umbral specifically.

## 5. Where the rules live

- `src/lib/game/constants.ts` — `CFG.minDomainCards` (24), `CFG.maxSecondaryCards`
  (12), `CFG.maxNeutralCards` (16), `CFG.maxCopiesPerCard` (3), `CFG.deckSize` (40).
- `src/lib/game/decks.ts` — `validateDeck(cardIds, sovereignId, secondaryDomain?)`
  and `cardLegalInDeck(card, primary, secondary)`.
- `src/lib/game/registry.ts` — hybrid definition validation.
- `src/app/deckbuilder/page.tsx` — live legality, counters and error messages.
- Tests: `src/lib/game/__tests__/engine.test.ts` ("validates all twenty-five
  test decks", "rejects third-domain cards, unselected hybrids and quota
  violations") and the per-card harness legality scenarios.
