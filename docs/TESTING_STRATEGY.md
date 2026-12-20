# Testing Strategy — Echoes of Eternity

The game must be verifiable at the same pace it grows. The strategy: **content is
data, tests discover content automatically, and reports are generated from real
test execution** — never hand-written.

## 1. Principles

1. **Auto-discovery**: every suite that iterates cards/Sovereigns/domains reads the
   live registries (`ALL_CARDS`, `SOVEREIGNS`, `DOMAINS`). Adding content extends
   coverage without touching test files; removing content cannot leave stale tests.
2. **Determinism**: every test and simulation is seeded. The engine is deterministic
   by construction (single RNG stream in game state); failing seeds are preserved
   in test output.
3. **Behavior, not implementation**: tests assert observable state transitions
   (resources, zones, health, counters, battlefield), never private structures.
4. **No card left behind**: the per-card harness must produce a **pass/fail
   verdict per card ID**, aggregated into `docs/CARD_COVERAGE.md`. A card with a
   failing scenario blocks the suite.
5. **Bugs become regression tests**: every defect found during development is
   reproduced in `regression.test.ts` before it is fixed.

## 2. Suites

| Suite | File | Scope |
| --- | --- | --- |
| A. Content validation | `content.test.ts` + `validateContent()` | Registry integrity: unique IDs, known domains/expansions, type/field legality (creatures have atk/hp; rituals have ritual specs; equipment are relics; costs within bands), Sovereign definitions valid, effect target kinds known, token sizes resolvable. Runs at registry load (lazy, once) and in tests. |
| B. Individual card tests | `cards.auto.test.ts` | Auto-discovered per-card harness (§3). |
| C. Sovereign tests | `sovereigns.auto.test.ts` | Per-Sovereign passive timing/cost/once-per-turn/ownership + Ascendant Power cost/timing/resolution/stack interaction + all 25 matchups (5×5, both seats, seeded) terminating legally. |
| D. Interaction tests | `interactions.test.ts` | Pairwise and high-risk combinations: damage+death triggers, buff+combat math, tokens+statics, ward surcharge, counters on the stack, sacrifice+recursion, echo caps under multi-source generation, equipment reattach, ritual completion chains. |
| E. Engine tests | `engine.test.ts` | Rules regression: phases, Essence progression, Echo caps + universal rules, stack LIFO + fizzle, combat keywords (First Strike, Trample, Deathtouch, Flying/Reach, Guard, Lifelink), Ascendant Power timing/cost, defeat conditions, determinism. |
| F. Player-seat tests | `seats.test.ts` | Equivalent scenarios executed with each actor in both seats; outcomes must mirror. |
| G. AI tests | `ai.test.ts` | All five levels produce legal actions in scripted situations; levels measurably differ (fixed-state action divergence + head-to-head ladder with win-rate ordering L5>L3>L1). |
| H. Match simulations | `sims.test.ts` | Deterministic AI-vs-AI matches across the matchup matrix sample: every match terminates, no illegal states, reproducible from seed. |
| I. Balance tests | `balance.test.ts` | Sample-size-guarded aggregate checks: per-Sovereign overall win rate inside tolerance band; report data feeds BALANCE_REPORT.md. |
| J. Regression tests | `regression.test.ts` | One named test per discovered bug (growing list). |
| K. Property-based tests | `property.test.ts` | Seeded random legal games and random action sequences asserting invariants (§4). |
| L. Stress tests | `stress.test.ts` | Long sequences of games, adversarial states (full board, max resources, empty decks), unbounded loop guards, timing. |

## 3. Per-card harness contract (suite B)

For every card discovered in the registry, executed in isolation on a deterministic
board:

1. **Definition validity** — covered by suite A, re-checked here.
2. **Playability** — construct a state where the card is legally playable
   (resources granted, required targets created, correct phase/priority); play it;
   assert the stack resolves and the card reaches the correct zone.
3. **Effect verification** — a generic effect oracle derives expected state changes
   from the card's data (damage dealt, buffs applied, draws, tokens created,
   Echo/Essence changes, counters, returns). Assertions are computed, not hardcoded.
4. **Type-specific suites**:
   - creatures: stats/keywords on the battlefield, summoning sickness, combat
     participation (attack/block), destruction path, trigger registration;
   - temples: temple limit enforcement, static/trigger/activated behavior;
   - relics: equipment auto-attachment, rearm ability, statics to the equipped
     creature only;
   - rituals: counters at entry, tick behavior at Dawn/Dusk, completion effect,
     sacrifice-on-completion;
   - miracles: cast timing (own Creation), resolution, discard;
   - interventions: response-window cast, counter targeting, defensive use.
5. **Adversarial checks** (applicable subset): insufficient Essence rejection,
   missing/invalid target rejection, targets destroyed before resolution
   (fizzle), full board, resource caps, repeated activations.
6. **Card-specific expectations**: `CARD_EXPECTATIONS` data table for cards whose
   behavior needs a stronger oracle than the generic derivation (e.g. ward
   surcharge, once-per-turn resets).

## 4. Property invariants (suite K)

- No player ever has negative Essence/Echoes or Essence above the cap;
  temp Essence never survives its own Dusk.
- Card instance UIDs are unique across all zones at all times.
- The stack resolves strictly LIFO; an empty stack never resolves.
- Ownership: every card instance always sits in exactly one zone of its owner or
  the shared battlefield; controller ∈ {0,1}.
- Health ≤ starting Health after any heal; a player at ≤0 Health ends the game
  within one SBA pass; no game continues after `winner` is set.
- Illegal actions never mutate the state (applyAction returns the same object).
- Turn/phase transitions remain within the legal phase graph.
- No runtime exception escapes an action.

## 5. Simulation integrity (suites H/I and balance runs)

- Deterministic given seed: re-simulation reproduces winner/turns/final health.
- Every match must terminate (turn cap 60, stall detector, iteration guard) and
  record the termination reason.
- Detected: infinite loops (no-state-change stall counter), illegal actions,
  unfinished matches, unexpected elimination, incorrect victory conditions.
- Card-level performance attribution: times included/drawn/played/resolved,
  damage contributed, echoes generated, win-when-played (with the explicit caveat
  that raw win-when-played is context-biased; used only alongside matchup data).

## 6. Reports

| Report | Source | Cadence |
| --- | --- | --- |
| `docs/CARD_COVERAGE.md` | coverage harness run over the live registry | `npm run report:coverage` |
| `docs/SOVEREIGN_COVERAGE.md` | sovereign suite data | `npm run report:coverage` |
| `docs/BALANCE_REPORT.md` | balance simulation matrix | `npm run simulate` |
| `docs/AI_LEVELS.md` | five-level ladder evaluation | `npm run report:ai` |
| `docs/BALANCE_CHANGELOG.md` | manual, every value change with evidence | per change |

## 7. CI

`.github/workflows/pages.yml` runs `npm test` (all suites above) and
`npm run build` on every push; deployment happens only if the whole suite passes.


## 2026 identity-rework additions

- The sovereign harness oracle now covers the Ascendant Power effect kinds added
  by the rework (damageSovereign, damageAllCreatures, returnFromDiscard to the
  battlefield) and fires both death causes (opponent-caused and sacrifice) for
  ownCreatureDied passives — the Toll only pays on self-caused deaths.
- The card harness seeds the opposing discard pile with two creature cards so
  `exileDiscard` cards (Void Catalogue, Funeral Light) have a real oracle:
  exactly N creature cards leave the pile and land in exile.
- Engine tests gained the toll's separation from the universal Fallen Presence
  rule, the Morning Watch's dual effect (heal + team buff), and the
  symmetric-Deathtouch regression (blocking Deathtouch marks the attacker).
