# Phase 3 Baseline — Echoes of Eternity (as uploaded)

Date: 2026-12-21. This document records the state of the repository **exactly as
supplied** (`echoes-of-eternity-phase2.zip`), before any Phase 3 change. It was
produced by inspecting the live registry and running the real toolchain — not by
trusting the checked-in documentation. It will not be modified after this point;
all later measurements live in `docs/PHASE3_BALANCE_REPORT.md`,
`docs/PHASE3_BALANCE_CHANGELOG.md` and `docs/PHASE3_TEST_REPORT.md`.

Git checkpoint: `ef21f4f Phase 2 baseline checkpoint` (clean tree before changes).

## 1. Baseline toolchain results (all commands from the Phase 3 brief)

| Command | Result |
| --- | --- |
| `npm ci` | OK |
| `npm test` | **319/319 tests pass** (14 files: engine 27, interactions 21, regression 12, property 3, seats 6, ai 11, stress 4, content 8, balance 4, sovereigns 8, lore 6, sims 3, design tokens 6, cards.auto 200) |
| `npm run lint` | clean |
| `npx tsc --noEmit` | clean (verified **after deleting the checked-in `tsconfig.tsbuildinfo`**, see §7) |
| `npm run build` | OK — routes `/`, `/catalog`, `/lab` |
| `npm run simulate` | 1100 games (55 matchups × 20), draws 2, **stalls 0** |
| `npm run report:coverage` | OK (docs/CARD_COVERAGE.md regenerated, 200/200 cards passing) |
| `npm run report:ai` | OK (docs/AI_LEVELS.md regenerated) |

## 2. Actual content inventory (live registry, not headers)

**198 playable cards** + 4 token pseudo-cards (`TKN-SPIRIT`, `TKN-AMBUSH`,
`TKN-FORGED`, `TKN-TREANT`) + 5 Sovereigns.

| Domain | Cards | Creature | Temple | Relic | Miracle | Intervention | Ritual |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Dominion of Flame | 40 | 19 | 4 | 3 | 6 | 4 | 4 |
| Wilds of the Eternal | 36 | 18 | 3 | 3 | 5 | 4 | 3 |
| The Umbral Court | 40 | 20 | 4 | 3 | 6 | 4 | 3 |
| The Astral Conclave | 36 | 17 | 4 | 3 | 5 | 4 | 3 |
| The Radiant Order | 38 | 19 | 4 | 3 | 4 | 5 | 3 |
| Neutral | 8 | 3 | 1 | 2 | 1 | 1 | 0 |
| **Total** | **198** | 96 | 20 | 17 | 27 | 22 | 16 |

Rarity: 52 common / 91 uncommon / 55 rare. Legendary (max 1 copy): `WAR-C16`
Koreth, `NAT-C16` Ylva, `DEA-C16` Thane, `AST-C12` Echo of Eternity, `RAD-C16` Lumen.

### Existing mechanical vocabulary

- **24 Effect kinds**: damage, damageSovereign, damageAllCreatures, buff, buffOwn,
  grantKw, destroy, destroyPerm, bounce, exile, exileDiscard, sacrifice, draw,
  discardRandom, discardWorst, heal, token, echo, essence, counter,
  returnFromDiscard, selfToHand, attach, addCounter, removeCounter.
- **15 Trigger events**: summoned, died, attacked, blocked, combatKill,
  anyCombatKill, dealtDamageToSovereign, allyDied, enemyCreatureDied,
  allySummoned, echoGained, miracleCast, creation, dawn, attackDeclared2.
- **10 Keywords**: trample, flying, reach, vigilance, haste, firstStrike,
  lifelink, deathtouch, guard, ward (X).
- Equipment (auto-attach), 3 ritual models (countdown / condition / activation),
  activated abilities with essence/echo/exhaust/sacrifice/oncePerTurn costs,
  static anthem buffs (temple/relic/equipment).
- Effect-kind usage is heavily skewed: `buff` ×29, `draw` ×24, `echo` ×18 vs.
  `bounce` ×2, `exileDiscard` ×2, `damage` (targeted) ×4 — see §6.

## 3. Deckbuilding rules (current)

- Exactly 1 Sovereign; exactly 40 cards; max 3 copies of a card (1 if legendary).
- **Single domain only**: every card must be the Sovereign's domain or Neutral.
- At least 24 domain cards, at most 16 Neutral cards.
- No secondary domain, no hybrid cards, no archetype metadata.

## 4. Sovereigns and preconstructed decks

| Sovereign | Domain | Passive (once/turn) | Ascendant Power (4 Echoes) |
| --- | --- | --- | --- |
| Aureth, the Ashen Crown | flame | Bloodshed — first combat kill: killer +1 Atk permanently | Wrath: 2 dmg to opp Sovereign + 2 to each opp creature |
| Sylvara, the Evergrowing | wilds | Eternal Growth — first ≥5E summon: +1/+1 | Awakening: 1/1 Spirit + team +1/+1 & Trample until Dawn |
| Morvath, the Last Silence | umbral | Toll — first self-caused death/sacrifice: 1 Echo | Beyond the Veil: return best ≤6E creature from discard to battlefield |
| Zephyrion, the Starbound Sage | astral | Attunement — first Miracle cast: 1 Echo | Insight: draw 2 + 1 dmg to each opp creature |
| Luminara, the Dawnkeeper | radiant | Morning Watch — Creation with 3+ creatures: heal 2, team +1 Atk | Bastion: heal 3, team +0/+2 & Guard until Dawn |

10 preconstructed decks (2 per Sovereign): A Cinder Vanguard (aggro), B Ashen
Warhost (equipment midrange), C Verdant Swarm, D Titanwood (ramp/titans), E Umbral
Mound (sacrifice), F Veil of Silence (attrition control), G Conclave Scribes
(spell tempo), H Starbound Wardens (tempo control), I Dawn Bastion (defense),
J Radiant Crusade (knights). The `archetype` field is a free-text label; the
engine and AI do not consume it.

## 5. Balance baseline (`npm run simulate`, level-3 AI, recorded 2026-12-21)

- Sovereign win rates: Aureth 48.2% · Sylvara 53.2% · Morvath 48.4% · Zephyrion
  48.4% · Luminara 51.4% — all inside 48–53%.
- Deck win rates: 45.5% (E) … 55.0% (J) — all inside the 45–55% band.
- First-player advantage: 51.3%.
- **Average match length 17.8 turns** (repo target: 8–14 typical) — games run long.
- **Early victories (< turn 8): 0.0%** — no archetype currently closes early;
  the Flame aggro plan does not execute (see §6).
- Late victories (turn 14+): 85.1%. Deck-outs: 0. Turn-cap games: 2. Stalls: 0.
- Matchup spread: worst 28.8% (Aureth vs Luminara) to 65.0% (Sylvara vs Luminara).

## 6. Existing engine and design limitations (verified in code)

1. **No multi-domain deckbuilding.** `validateDeck()` rejects every card whose
   `domain` is neither the Sovereign's domain nor `neutral`. There is no
   secondary-domain slot, no hybrid representation, no data field a hybrid card
   could use. This is the largest single gap against the Phase 3 objectives.
2. **No archetype system.** `TestDeck.archetype` is display text only. Nothing
   validates that an archetype's support cards exist; the AI cannot condition
   behavior on archetype; the catalog cannot filter by archetype.
3. **Effect-vocabulary gaps** for the Phase 3 mechanic concepts: no scry/foresee,
   no copy/reflect, no scheduled (delayed) effects outside the 16 rituals, no
   opponent-action punishment triggers (e.g. "when opponent casts a Miracle"),
   no attack-restriction statics (edicts), no damage prevention (aegis), no
   3+-attacker momentum event, no health-paying costs.
4. **AI is archetype-blind.** `bot.ts` plays one generic plan (curve → biggest
   creature → equipment → ritual → removal → combat tricks). It never preserves
   grown creatures, never values sacrifice outlets by their payoffs, and its
   response-window logic is removal-only. Levels 1–2 degrade the same plan;
   levels 4–5 only search around it.
5. **Card-pool skew (diversity problem).** 96 creatures are mostly
   stat-bodies; `buff`/`draw`/`echo` dominate the effect pool. Radiant has ~10
   pure heal effects (identity audit already flagged this). Neutral has only 8
   cards, so every deck is ~90% on-domain by force, not by choice.
6. **UI has no deckbuilder.** The home page offers 10 fixed decks. The catalog
   has 6 filters. There is no way to build, save, or validate a custom deck in
   the browser, and no dual-domain selection anywhere.
7. **Technical debt.** (a) A checked-in `tsconfig.tsbuildinfo` can mask type
   errors behind incremental caching — verified the tree is currently clean after
   deleting it, and it is now git-ignored. (b) `cache/` directory is empty and
   unused. (c) Card-file header comments contain stale counts (flame "36" vs
   actual 40; neutral "9" vs actual 8). (d) `AGENTS.md` contains only Next.js
   framework rules, no project engineering conventions.

## 7. Documentation vs implementation discrepancies

| Source | Claim | Reality |
| --- | --- | --- |
| `cards/flame.ts` header | "36 cards" | 40 cards |
| `cards/umbral.ts` header | "36 cards" | 40 cards |
| `cards/radiant.ts` header | "36 cards" | 38 cards |
| `cards/neutral.ts` header | "9 cards" | 8 cards |
| `docs/BALANCE_REPORT.md` | regenerated during this audit | current (numbers in §5) |
| `docs/IDENTITY_AUDIT.md` | "36 cards each, 9 neutral" | 40/36/40/36/38 + 8 |
| `README.md` card count | (checked) 198 | matches |

## 8. What Phase 3 must add (gap summary)

1. Two-domain deckbuilding with explicit secondary-domain selection and all
   composition rules (≥24 primary, ≤12 secondary, ≤16 neutral, ≤2 non-neutral
   domains).
2. A data-driven hybrid-card representation (requires both domains; unambiguous
   domain counting) + registry validation + legality + AI understanding.
3. New reusable mechanics: Foresee (scry), Reflection (copy), Delay/Debt
   (scheduled effects), Momentum (attackDeclared3), Judgment (oppCastSpell /
   oppAttacked triggers), Edict (attack-restriction static), Aegis (damage
   prevention), health-paying costs.
4. Archetype metadata + 15 archetype decks (3 per domain), each gameplay-distinct.
5. Card audit verdicts for all 198 cards; rework/retire redundant designs; add
   cards where an archetype lacks support; add hybrid cards with strategic
   reasons; expand Neutral.
6. AI archetype awareness + new-mechanic evaluation in all five levels.
7. A real browser deckbuilder (Sovereign, secondary domain, live legality,
   composition counters) + catalog filters (hybrid combo, archetype, rarity…).
8. Balance matrix over Sovereigns, 15 archetypes, and dual-domain decks,
   including single- vs dual-domain and mirror matches, with documented
   evidence-based iterations.
