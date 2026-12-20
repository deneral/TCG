# Phase 3 Test Report — final verification

Date: 2026-12-21. Environment: Node 24, deterministic seeds, vitest 2.x.
Every command below was run against the final Phase 3 tree (git tag of this
commit) with a clean `tsconfig.tsbuildinfo`.

## Toolchain results

| Command | Result |
| --- | --- |
| `npx tsc --noEmit` | **clean** (0 errors, no stale build info) |
| `npm run lint` | **clean** (0 errors, 0 warnings) |
| `npm test` (full suite) | **377/377 tests pass, 15 files** |
| `npm run build` | **OK** — routes `/`, `/catalog`, `/deckbuilder`, `/lab` |
| `npm run simulate` | 6,500 games (325 pairs × 20), **0 stalls**, 14 draws (0.2%) |
| `npm run report:coverage` | **240/240 cards passing** the auto harness, 5/5 Sovereigns |
| `npm run report:ai` | five-level ladder evaluated (see below) |
| `npm run quick` | 1,950 games, avg 17.7 turns, first-player advantage 48.8%, 0 non-defeats |
| Browser verification | home / catalog / deckbuilder / match session verified (see §3) |

## Test suites (362 tests)

| Suite | File | Tests | Covers |
| --- | --- | --- | --- |
| A content | content.test.ts | 8 | registry validation incl. hybrids, retired ids, domain pools |
| A2 phase3 rules | phase3.test.ts | 15 | independent rule tests for every new mechanic: scry ordering, copySpell resolution, schedule timing (nextDawn/oppNextDawn), shield absorption (combat + spells), edict attack restriction, Challenge block enforcement + AI repair, costHealth lethal refusal, notSelf targeting, attackDeclared3/oppCastSpell triggers, hybrid counting in both domain-pair orders |
| B cards | cards.auto.test.ts | 241 | every card: play-and-resolve oracle (incl. scry/copySpell/schedule/shield), trigger scenarios (incl. attackDeclared3/oppCastSpell/oppAttacked), activated abilities (incl. costHealth, notSelf), rituals |
| C engine | engine.test.ts | 28 | phases, stack, targeting, **two-domain deckbuilding rules** (third-domain rejection, hybrid pair matching, secondary quota 12, ≥24 primary, 25-deck legality) |
| D sovereigns | sovereigns.auto.test.ts | 8 | every passive and Ascendant Power, incl. updated Zephyrion/Sylvara |
| E interactions | interactions.test.ts | 21 | stack resolution, simultaneous triggers, death/sacrifice ordering |
| F regression | regression.test.ts | 12 | BUG-2026-01…11 fixes still hold |
| G AI | ai.test.ts | 11 | all five levels legal, ladder separation, determinism |
| H property | property.test.ts | 3 | state invariants, resource caps, termination |
| I balance | balance.test.ts | 4 | 6,500-game matrix bands (Sovereign 30–70%, FPA <65%, all archetypes present) |
| J seats | seats.test.ts | 6 | seat symmetry |
| K stress | stress.test.ts | 4 | 20 consecutive AI matches, 200-game batches, no stalls/invalid states |
| L sims | sims.test.ts | 3 | simulation integrity |
| M lore | lore.test.ts | 6 | lore references (hybrid cross-domain allowed), art briefs |
| N design | tokens.test.ts | 6 | design tokens incl. challenge keyword |

## AI skill-level ladder (regenerated, `npm run report:ai`)

| Matchup | Games | A win rate |
| --- | --- | --- |
| Level 5 vs Level 1 | 10 | 100.0% |
| Level 5 vs Level 3 | 10 | 90.0% |
| Level 4 vs Level 3 | 10 | 50.0% |
| Level 4 vs Level 2 | 10 | 60.0% |
| Level 3 vs Level 1 | 10 | 88.9% |

All five levels play the same rules; strength differences are decision quality
only. The ladder is monotone within the sample size.

## Browser verification (performed with headless Chrome against the static export)

1. **Home**: renders hero, five domain cards with all 15 archetype names,
   240-card catalog link, deckbuilder link, domain/dual filter chips, 25-deck
   selection. No console errors.
2. **Deckbuilder**: Sovereign selection (5), secondary domain selection
   (legal pool 58 cards mono-flame → 104 with Umbral secondary — the 14 hybrid
   Flame/Umbral-compatible cards appear, e.g. Ashen Revenant); adding a hybrid
   increments **Primary** and **Hybrid** counters (not Secondary) exactly per
   the counting rule; quota errors render inline.
3. **Match**: a game starts from deck selection, cards are played, turns end
   and the AI responds, no page errors.
4. **Catalog**: hybrid filter shows exactly 14 cards; archetype filter shows
   the selected archetype's deck cards; rarity filter works.
5. **Visual**: hybrid cards render with the dual-sigil ⧉ badge and blended
   two-domain frame tint; no unreadable frames.

## Coverage detail

- Writing the independent Phase 3 rule tests found and fixed one real engine
  bug: combat lethal-damage assignment subtracted the defender's Aegis shield
  from the lethal requirement instead of adding it (an attacker would assign
  less damage than needed to break the shield). Fixed in `combat.ts`; the
  test now asserts a 5-power attacker marks 2 damage through a 3-shield on a
  5-health blocker.
- 240/240 cards pass the per-card harness (definition validity, legal play,
  effect oracle, type-specific behavior, trigger/ability/ritual scenarios).
- 5/5 Sovereigns pass the profile harness (passive firing conditions, power
  resolution, cost rules).
- Every new Phase 3 mechanic has dedicated coverage:
  - scry: oracle asserts deck-size preservation + logged reorder;
  - copySpell: harness injects a dummy stack spell and asserts the reflected
    copy resolves;
  - schedule: oracle asserts the scheduled queue; engine tests cover
    nextCreation/nextDawn/oppNextDawn resolution timing;
  - shield: oracle asserts shield counters; combat math tests cover
    absorption and deathtouch-through-shield;
  - edict: canAttack respects the most restrictive opposing edict;
  - challenge: block declarations rejecting a legal Challenge block are
    refused; `ensureChallengeBlocks` repairs AI declarations;
  - costHealth: abilities refuse lethal payments;
  - two-domain rules: §Suite C above.

## Known limitations

1. Match pacing averages ~18 turns with no pre-turn-8 wins (documented in
   PHASE3_BALANCE_CHANGELOG.md; the next lever is attack-side engine work).
2. Three decks sit above the 45–55% band under the level-3 pilot
   (Titanwood 65%, Rot and Renewal 64%, Radiant Crusade 64%); their
   counterplay exists and functions but the level-3 AI deploys it sparsely.
3. Browser verification was performed on the static export with headless
   Chrome (no full Playwright suite in-repo); the simulation infrastructure
   substitutes for UI-automation depth.
