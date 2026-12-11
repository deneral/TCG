# Rework Audit — Echoes of Divinity → Echoes of Eternity

Date: 2026-12-12. This document records the state of the repository **before** the rework,
the baseline verification results, the problems found, and the decisions taken for the
migration to *Echoes of Eternity* (five domains, Sovereigns, Essence, Ascendant Powers).

## 1. Repository inventory (before rework)

```
src/lib/game/types.ts        Core type system (GameState, CardDef, GodDef, Effect vocabulary)
src/lib/game/constants.ts    CFG playtest parameters + vanilla stat baseline
src/lib/game/rng.ts          Deterministic mulberry32 RNG
src/lib/game/core.ts         Shared helpers (eff, resources, triggers, destroy, defeat, tokens)
src/lib/game/effects.ts      Effect interpreter, perm creation, Manifestation resolution
src/lib/game/combat.ts      Attack/block validation, damage steps, keywords
src/lib/game/sba.ts          State-based actions (lethal damage, legendary rule, rituals)
src/lib/game/engine.ts       Phases, priority, stack, card play, activations, combat flow
src/lib/game/registry.ts     Card/god registries + domain labels
src/lib/game/legality.ts     Legal-action enumeration for UI and AI
src/lib/game/decks.ts        Six test decks + deck construction validation
src/lib/game/cards/aureth.ts 36 War cards
src/lib/game/cards/sylvara.ts 36 Nature cards
src/lib/game/cards/morvath.ts 36 Death cards
src/lib/game/cards/neutral.ts  9 Neutral cards
src/lib/game/cards/gods.ts    3 God definitions (Aureth, Sylvara, Morvath)
src/lib/ai/bot.ts            Heuristic bot ("Divine Echo")
src/lib/ai/expert.ts         Monte-Carlo search AI
src/lib/ai/styles.ts         Style variants (balanced/rush/turtle/planner/random)
src/lib/sim/simulate.ts      Match/series/round-robin simulation
src/lib/game/__tests__/engine.test.ts  24 engine tests
src/lib/game/__tests__/simcheck.test.ts 1 balance smoke test
scripts/balance.sim.ts       Balance run writer (BALANCE_TABLES.md)
scripts/expert.sim.ts        Monte-Carlo AI evaluation writer (EXPERT.md, expert.jsonl)
scripts/rand.ts, tally.py    Helpers
src/app/page.tsx, catalog/, lab/   UI (table, catalog, balance lab)
src/components/GameTable.tsx, CardView.tsx, MatchReport.tsx
docs/REPORT.md, BALANCE_TABLES.md, EXPERT.md, expert.jsonl
```

## 2. Baseline verification (recorded before any change)

| Check | Result |
| --- | --- |
| `npm ci` | OK |
| `npm test` (vitest) | 2 files, **25/25 passed** |
| `npx tsc --noEmit` | **OK, no errors** |
| `npm run build` (next, static export) | **OK** — 4 static routes |
| `npm run lint` | **7 errors, 12 warnings** (see §4) |

Baseline simulation snapshot (simcheck, 6 pairings × 6 games) ran without failures;
games averaged 13.8–21.8 turns and always terminated within the 60-turn cap.

## 3. Architecture assessment (what is kept)

The existing engine is fundamentally sound and **is retained as the foundation**:

- **Deterministic core**: every random decision flows through `rng.ts`; same
  (state, actions, seed) → same game. Kept unchanged.
- **Phases**: Dawn → Creation → Conflict → Dusk with response windows, a LIFO stack,
  and pending decisions. Kept unchanged (terminology preserved).
- **Resource economy**: Faith 1→10 refill at Dawn, temporary Faith fading at Dusk,
  Echo generation with 2/turn and 6-storage caps, universal Echo rules
  (Fallen Presence on own creature death by an opponent; combat damage to a
  Sovereign grants an Echo). Kept — renamed Faith → **Essence** with identical behavior.
- **Card types**: creature, temple, relic, miracle, intervention, ritual — all kept.
- **Effect vocabulary**: cards are already data-driven through a shared Effect
  interpreter (`effects.ts`) with trigger specs, activated abilities, statics and
  ritual models. This is extended, not replaced.
- **Combat**: attacker/blocker declaration, Guard forcing, Flying/Reach, First
  Strike steps, Trample lethal-first assignment, Deathtouch, Lifelink. Kept.
- **State-based actions**: lethal damage, legendary uniqueness, illegal
  attachments, ritual completion, defeat checks. Kept.
- **Simulation harness**: in-place silent mode, stall detection, turn cap.

## 4. Problems found (audit findings)

### 4.1 Terminology debt (everywhere)

`God`, `Faith`, `Divine Health`, `Divine Manifestation`, `Divine Avatar`, `God Zone`
appear in: types, engine logs, keyword texts, card rules texts, UI strings, package
name, layout metadata, docs. Locations enumerated and migrated (see §6).

### 4.2 Sovereign system is not data-driven

- God passives are hardcoded inside engine code: Aureth's Bloodshed in
  `core.ts:destroyPerm`, Morvath's Endless Remembrance in `core.ts:destroyPerm`,
  Sylvara's Eternal Growth in `effects.ts:fireSummonedTriggers`.
- `resolveManifestation` is a `switch (godId)` in `effects.ts`.
- Adding a Sovereign today requires editing engine internals — violates the
  expansion directive.

### 4.3 Only three domains

`DomainId = 'war' | 'nature' | 'death' | 'neutral'`. The directive requires five
primary domains (Flame, Wilds, Umbral, Astral, Radiant) with genuinely playable,
mechanically distinct identities. Two domains and their Sovereigns, cards and decks
do not exist and must be authored.

### 4.4 Testing gaps (most serious)

- 25 tests total. No per-card coverage: of 117 playable cards, most have **zero**
  dedicated tests; nothing fails when a new card is added without tests.
- No Sovereign passive/Ascendant Power tests. No interaction, property-based,
  stress, player-seat-symmetry, or AI-level suites. No coverage reports.
- Existing tests assert the *old* card-pool shape (exactly 117 cards, 3 gods).

### 4.5 AI has one skill level

The heuristic bot plays at one level; `styles.ts` provides *personality variants*
(rush/turtle) and `expert.ts` a Monte-Carlo search, but there is no coherent
five-level skill ladder, and no test proving the levels differ measurably.

### 4.6 Bugs found and fixed during the rework

Found by inspection (pre-implementation) and by the new per-card harness
(each is reproduced in `regression.test.ts` before being declared fixed):

| ID | Bug | Fix |
| --- | --- | --- |
| BUG-2026-01 | DEA-C06 Carrion Scavenger never grew — `allyDied` + `self` target resolved to the dying creature instead of the ability source | `self` targets resolve to `sourceUid`; `event` targets resolve to the captured uid |
| BUG-2026-02 | WAR-RS04 Blood Pact Sigil sacrificed the attacking creature instead of itself | same fix as BUG-2026-01 |
| BUG-2026-03 | `canPlayCardNow` marked targeted cards playable with no legal target (UI showed unplayable casts as playable) | target availability check added to legality |
| BUG-2026-04 | `rng.ts` used `let` where `const` applies (lint error) | fixed |
| BUG-2026-05 | token identity silently fell back to Spirit 1/1 for unknown stat pairs | token effects carry an explicit token id; legacy stat-mapping kept as fallback only |
| BUG-2026-06 | `targetPerms` did not handle `chosen-creature-or-sovereign` **or** `chosen-permanent` — Shadow Bolt never damaged creature targets and Purge the Profane never destroyed anything (latent in the original engine) | both kinds added to the resolution switch |
| BUG-2026-07 | `fireSummonedTriggers` fired `allySummoned` including the entering permanent itself (Wildseed Nurturer self-buffed; Heart of the Ancient Forest paid its cost on its own entry — contradicts "another creature" card text) | the new permanent is excluded from its own `allySummoned` event (documented design decision) |
| BUG-2026-08 | `CHOSEN_FAMILY` was missing the plain `chosen` kind — Smite the Weak could be cast targetless and did nothing | `chosen` added; targeted cast is now required |
| BUG-2026-09 | The bot ignored Ward surcharges when choosing creature plays and removal → forever-rejected proposals stalled simulations | Ward cost included in all bot affordability checks |

### 4.6b Pre-existing debt (found by inspection)

1. `rng.ts`: `let t` should be `const` (lint error).
2. `scripts/expert.sim.ts`: uses `any` clones (3 lint errors) and monkey-patches
   `globalThis.structuredClone`.
3. `GameTable.tsx`: `Math.random()` inside render (React purity lint error);
   inner component `GodPanel` defined during render (lint error); unused vars.
4. `effects.ts buffOwn`: dead condition `item.kind === 'manifestation' || true`
   — always true; leftover.
5. `legality.ts guardTargetUids`: `kwVal(eff(s, p), 'ward') >= 0` is always true;
   function is effectively unused dead code with a misleading filter.
6. `CardView.tsx PermView`: "Relig" typo for "Relic".
7. `effects.ts tokenCardId`: token identity derived from atk/hp pairs — a new
   token size silently becomes a Spirit 1/1.
8. `simulate.ts` stall counter is module-global mutable state shared across runs.
9. `canPlayCardNow` does not check whether legal targets exist — targeted removal
   with no targets is shown as playable and only rejected on play.

### 4.7 Balance observations (from checked-in reports)

- Aureth Vanguard (War aggro) was dominant (~85% overall in the old balanced-bot
  runs); War aggression outperformed every other archetype.
- First-player advantage measured at 51.8–58.2% depending on AI style.
- Turtling AI clearly underperformed; rushing ≈ balanced.

## 5. Migration decisions (design decisions taken)

| # | Decision | Rationale |
| --- | --- | --- |
| D1 | **Keep card IDs stable** (`WAR-*`, `NAT-*`, `DEA-*`, `NEU-*`). | IDs are stable opaque identifiers; renaming would churn decks/tests for zero mechanical gain. Prefixes are historical, documented here. New domains use `AST-*` and `RAD-*`. |
| D2 | **Rename domains semantically**: `war→flame`, `nature→wilds`, `death→umbral`, plus new `astral`, `radiant`. | Required by the directive; a mechanical, compiler-checked rename of the `DomainId` union. |
| D3 | **Rename internal fields** `faith→essence`, `godId→sovereignId`, `maxFaith→maxEssence`, `manifestationUsed→powerUsed` etc. | Compiler-verified rename; display strings updated in the same pass. |
| D4 | **Move 7 existing cards** to better-fitting domains during migration (see IMPLEMENTATION_PLAN §3): 3 War + 3 Nature → Radiant, 1 Nature + 1 Death → Astral. Their mechanics are preserved; names are re-themed. | The directive demands per-card domain review; heal/protection cards do not belong in the aggression domain, counterspells do not belong in the death domain. |
| D5 | **Two full new 36-card domains** (Astral Conclave, Radiant Order) + 6 replacement cards (3 Flame, 3 Wilds) + 2 new Sovereigns. | Five genuinely playable domains with ≥24 domain cards each (deck rule) and full type splits. |
| D6 | **Sovereigns become data**: passive = event/condition/cost + shared Effect list; Ascendant Power = shared Effect list resolved by one generic resolver. Existing passives/powers are expressed in this vocabulary without changing their behavior. | Part VII requires data-driven Sovereign definitions; the current hardcoded switches are removed. |
| D7 | **Universal Echo rule names**: "Fallen Divine Presence" → "Fallen Presence" (trigger unchanged); combat-damage Echo grant keeps identical semantics. | Terminology only. |
| D8 | **Card texts**: "Divine Health" → "Health", "God" → "Sovereign", heal texts simplified. | Terminology only. |
| D9 | **AI ladder**: Level 1 Beginner (random legal with weak heuristics), 2 Casual (bot with injected mistakes), 3 Intermediate (existing tuned bot, unchanged quality), 4 Advanced (one-step lookahead planner), 5 Expert (Monte-Carlo search). | Measurably different decision quality, testable head-to-head. |
| D10 | **expansion field** added to every card (`'core'`), plus an expansion registry containing the five announced sets. Future sets load without engine changes. | Part V. |
| D11 | Existing `engine.test.ts` expectations updated to the new pool shape (189 cards, 5 Sovereigns) — the *rules* tests (stack, combat, keywords, Echo caps) are preserved with renamed terminology. | Documented test change required by the legitimate pool change. |
| D12 | Old `docs/REPORT.md`, `BALANCE_TABLES.md`, `EXPERT.md`, `expert.jsonl`, `scripts/tally.py` are superseded by the new automated reports (BALANCE_REPORT.md, CARD_COVERAGE.md, SOVEREIGN_COVERAGE.md, AI_LEVELS.md) generated from the new test/simulation infrastructure. | The new reports cover strictly more ground; keeping stale hand-checked tables would be misleading. |

## 6. Terminology migration map

| Old | New |
| --- | --- |
| God | Sovereign |
| Divine Health | Health |
| Divine Manifestation | Ascendant Power |
| Divine Avatar | Avatar (card subtype) |
| God Power | Sovereign Ability |
| God Zone | Sovereign Zone |
| Faith | Essence |
| Faith Cost / Faith Spent | Essence Cost / Essence Spent |
| Echoes | Echoes (unchanged) |
| war / nature / death domains | flame / wilds / umbral domains |
| Aureth, Sylvara, Morvath (gods) | Same characters, re-titled as Sovereigns of Flame/Wilds/Umbral |
| `manifest` action, `GOD_MAP`, `godA/godB` config | `power` action, `SOVEREIGN_MAP`, `sovereignA/sovereignB` |

## 7. Risks

- The 70+ new card definitions must be individually tested — mitigated by the new
  auto-discovering per-card test harness (no card can escape coverage).
- Balance conclusions need sample sizes; the balance report records game counts
  and the changelog records every value change with evidence.
- Renames could silently change behavior — mitigated by relying on the TypeScript
  compiler for every internal rename and keeping rules tests semantically identical.
