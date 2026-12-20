# Architecture — Echoes of Eternity

## Overview

Echoes of Eternity is a deterministic, data-driven competitive card game. The rules
engine never switches on card identities: **cards, Sovereigns, domains, expansions,
effects, triggers and AI profiles are data**, and a shared effect interpreter executes
them. Adding content extends coverage automatically; nothing in the engine needs to
change.

```
src/lib/game/types.ts       Type system: Effect vocabulary, TriggerSpec, SovereignDef, GameState
src/lib/game/constants.ts   CFG — every playtest number lives here (configurable)
src/lib/game/rng.ts         Deterministic mulberry32 RNG (all randomness flows through game state)
src/lib/game/core.ts        Shared helpers: eff() stats, resources, zones, trigger engine,
                            data-driven Sovereign passives (fireSovereignPassive), destroy/defeat
src/lib/game/effects.ts     The effect interpreter (one function per Effect kind),
                            permanent creation, generic Ascendant Power resolver
src/lib/game/combat.ts     Attack/block validation, damage steps, keywords
src/lib/game/sba.ts         State-based actions (lethal damage, legendary rule, rituals)
src/lib/game/engine.ts     Phases (Creation/Combat/Dawn), priority, stack, actions
src/lib/game/registry.ts   THE content registry: ALL_CARDS (incl. hybrids), TOKEN_CARDS, SOVEREIGNS,
                            DOMAINS, EXPANSIONS + validateRegistryOnce() content validation
                            (hybrid pairs, edicts, schedule/scry/shield bounds, costHealth)
src/lib/game/legality.ts   Legal-action enumeration (UI highlighting, AI)
src/lib/game/decks.ts      Two-domain deck construction validation (validateDeck with optional
                            secondary domain; hybrid counting; quotas) + re-exports the deck registry
src/lib/game/archetypes.ts 15 archetype definitions + 10 dual-domain combinations +
                            the 25 test decks (A–O, X1–X10)
src/lib/game/cards/         Pure data: flame/wilds/umbral/astral/radiant/neutral/hybrids + sovereigns
src/lib/ai/bot.ts           Level-3 heuristic bot ("Astral Echo") — Ward-aware, value abilities,
                            Phase 3: effect-aware targeting (sacrifice→fodder, buffs→investment),
                            scry/curse/shield/anthem/Reflection evaluation, Challenge-aware
                            blocking (ensureChallengeBlocks), shield-aware combat math,
                            domain-conditioned aggression, early pressure mode
src/lib/ai/profiles.ts      The five-level skill ladder (Beginner→Expert), shared legal-action enumeration
src/lib/ai/expert.ts        Level-5 Monte-Carlo search (values shields, counters, scheduled effects)
src/lib/sim/simulate.ts     Match/series/round-robin/25-deck-matrix simulation with integrity checks
src/lib/testing/            The test harnesses: per-card effect oracle (incl. scry/copySpell/
                            schedule/shield), per-Sovereign profile
src/app/                    Next.js UI: game table, card catalog (hybrid/archetype/rarity filters),
                            balance lab, deckbuilder (two-domain, live legality)
```

## Data flow: a card is played

```
UI/AI action (playCard) → engine.doPlayCard
  → validates timing/targets/affordability (Ward surcharge included)
  → Essence/Echo costs paid → spell pushed onto the stack
  → priority passes to the opponent (response window)
both players pass → resolveTop → summonPerm (permanents) or runEffects (spells)
  → effects resolved by the shared interpreter (applyEffect)
  → state-based actions (sba.ts): lethal damage, legendary rule, ritual completion
  → triggers queued through the stack (fireEvent) and resolved
```

## The Effect vocabulary (shared interpreter)

Cards describe **what** happens; `effects.ts` defines **how**. The current vocabulary:
damage, damageSovereign, damageAllCreatures, buff, buffOwn (incl. keyword grants),
grantKw, destroy, destroyPerm, bounce, exile, exileDiscard (graveyard interaction —
exile up to N creature cards from a discard pile; the counterplay to recursion),
sacrifice, draw, discardRandom, discardWorst, heal, token (explicit identity), echo,
essence (temporary/permanent), counter, returnFromDiscard, selfToHand, attach,
addCounter, removeCounter.

A new card = data entry + existing effects (or one new reusable effect kind) + test
expectations. The per-card harness (`testing/cardHarness.ts`) verifies every registered
card automatically via a generic effect oracle.

### Phase 3 additions to the vocabulary

scry (Foresee — deterministic see-and-reorder), copySpell (Reflection — copy the top
stack spell), schedule (Delay/Debt — effects resolve at future turn boundaries,
visible in state), shield (Aegis — damage prevention counters), edict (attack-restriction
statics on temples/relics), the Challenge combat keyword (must be blocked if able,
enforced at block declaration), costHealth (life payment on abilities and triggers),
notSelf (targeting exclusion for "another creature you control" abilities), and the
trigger events attackDeclared3 / oppCastSpell / oppAttacked with conditions
control4Creatures / control5Creatures.

### Two-domain deckbuilding

`validateDeck(cardIds, sovereignId, secondaryDomain?)` enforces: exactly 40 cards,
≥24 primary (hybrids always count as primary), ≤12 secondary, ≤16 neutral, ≤2
non-neutral domains, copy limits. Hybrid cards require both of their domains as the
deck's exact domain pair. Docs: PHASE3_DECKBUILDING.md.

## Sovereigns are data

`SovereignDef` = identity (id/name/domain/health) + **passive** (event + optional
condition + optional Essence cost + shared Effects, resolved immediately by
`fireSovereignPassive`) + **Ascendant Power** (shared Effects resolved through the
stack by `resolveAscendantPower`). The five current passives cover five distinct
events (ownCombatKill, ownSummon, ownCreatureDied, dawn, miracleCast) without any
engine-side switch on Sovereign identity.

## Domains and expansions are data

`DomainDef` (id, name, tagline, mechanics, color, sigil) and `ExpansionDef` live in the
registry. Domains constrain deckbuilding only (min 24 domain cards, max 16 neutral,
sovereign-domain compatibility). The four announced expansions (hollowgreen, drowned,
iron-dominion, astral-expanse) are registered with `available: false`; loading a new
set means adding data — the engine, validation, testing, catalog and lab discover it.

## Content validation

`validateRegistryOnce()` runs lazily per process and rejects the game from starting if
content is invalid: duplicate ids, unknown domains/expansions, out-of-band costs,
creatures without stats, equipment on non-relics, rituals without specs, tokens with
unknown identities, Sovereigns with missing passive/power data, domains below the
deckbuilding threshold. The content test suite asserts zero errors.

## Testing architecture

See TESTING_STRATEGY.md for the full 12-suite specification (A–L) and the harness
contracts. Key property: **all card/Sovereign/domain coverage is discovered from the
registry** — `testAllCards()` / `testAllSovereigns()` iterate the live content, and
the same harnesses generate docs/CARD_COVERAGE.md and docs/SOVEREIGN_COVERAGE.md.

## AI architecture

Five skill levels with measurably different decision quality (verified head-to-head
in the test suite):

| Level | Name | Mechanism |
| --- | --- | --- |
| 1 | Beginner | random legal actions |
| 2 | Casual | heuristic bot with 22% injected mistakes |
| 3 | Intermediate | tuned heuristic bot (Ward-aware, value abilities) |
| 4 | Advanced | one-step lookahead scoring of every candidate |
| 5 | Expert | Monte-Carlo search over determinized futures (fastClone) |

## Determinism

Every random decision flows through `rng.ts` seeded by the game state; AI profiles
receive seeded PRNGs. Same (decks, seeds, levels) → identical game, verified by tests.
The simulation layer adds stall detection, turn caps and termination accounting.

## Build & deploy

Next.js static export (`output: 'export'`) deployed by `.github/workflows/pages.yml`,
which runs the full test suite and production build before deployment.
