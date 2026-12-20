# Implementation Plan — Echoes of Eternity

Execution plan derived from the audit (see REWORK_AUDIT.md). The work is executed in
dependency order; every stage ends with the verification loop
INSPECT → IMPLEMENT → TEST → ANALYZE → FIX → RETEST → VERIFY.

## Stage overview

| Stage | Content | Verification |
| --- | --- | --- |
| S1 | Terminology + resource rename in the engine (Faith→Essence, God→Sovereign, Manifestation→Ascendant Power) with compiler-checked internal renames | `tsc --noEmit`, rules tests unchanged in behavior |
| S2 | Domain system: five primary domains + neutral, data-driven `DomainDef` registry, expansion registry (`core` + 4 announced sets), `expansion` field on every card | content validation suite |
| S3 | Sovereign system: data-driven passives (event + cond + cost + shared Effects) and Ascendant Powers (shared Effects); remove all `godId` switches from the engine; 5 Sovereigns (3 migrated + 2 new) | sovereign auto-test suite |
| S4 | Card migration: domain reassignment of 7 cards (re-themed names, identical mechanics), Essence/ex terminology sweep of all texts, 6 replacement cards (3 Flame, 3 Wilds), two new 36-card domains (Astral Conclave `AST-*`, Radiant Order `RAD-*`) with full type splits | per-card auto-discovered tests, 100% coverage |
| S5 | Decks: 10 test decks (two per Sovereign), updated deck validation with sovereign domains | deck validation tests |
| S6 | AI: five-level skill ladder (Beginner/Casual/Intermediate/Advanced/Expert) with measurably different decision quality; simulation matrix parameterized by level | AI tests incl. head-to-head ladder results |
| S7 | Testing infrastructure: content validation, per-card harness (auto-discovery), Sovereign tests, interactions, player-seat symmetry, engine rules, property-based, stress, regression, deterministic match simulations, balance suite | full `npm test` green; coverage reports generated |
| S8 | UI rework: Echoes of Eternity identity, five domain visual identities, catalog filters (expansion/domain/type/cost/keywords/sovereign), Sovereign selection, Balance Lab for five domains | `next build` + visual check |
| S9 | Balance engineering: baseline metrics across all 25 Sovereign matchups, outlier analysis, minimal corrections, changelog | BALANCE_REPORT.md with sample sizes |
| S10 | Docs: README, ARCHITECTURE.md, TESTING_STRATEGY.md, generated reports | review |

## 1. Engine migration (S1)

Renamed types/fields (compiler-verified): `DomainId`, `CardDef.essence`,
`TargetKind` god-family → sovereign-family, `Effect` cases `faith`→`essence`,
`damageGod`→`damageSovereign`, `healGod` helper → `healSovereign`,
`TriggerEvent.dealtDamageToGod` → `dealtDamageToSovereign`,
`PlayerState.godId` → `sovereignId`, resource fields `faith/maxFaith/tempFaith` →
`essence/maxEssence/tempEssence`, `manifestationUsed` → `powerUsed`,
`GameAction.manifest` → `power`, `GameConfig.godA/godB` → `sovereignA/sovereignB`,
`PlayerStats` field renames, `GodDef` → `SovereignDef`.

Behavior preserved: Dawn refill, temporary Essence fade at Dusk, Echo caps
(2 gen/turn, 6 stored), universal Echo rules, stack resolution, combat,
state-based actions, deck rules, victory/defeat.

## 2. Domains (S2)

```
flame   Dominion of Flame      — aggression, direct damage, combat superiority
wilds   Wilds of the Eternal   — creature development, growth, tokens, board presence
umbral  The Umbral Court        — death, sacrifice, recursion, graveyard, attrition
astral  The Astral Conclave     — spellcasting, control, card manipulation, Echo/stack interaction
radiant The Radiant Order       — protection, resilience, healing, coordinated defense
neutral Neutral                 — domainless mercenaries, creatures, artifacts
```

`DomainDef` (id, name, tagline, mechanics list, UI accent color, sigil) lives in the
registry; nothing in the engine switches on domain identity mechanically — domains
only constrain deckbuilding (min 24 domain cards, max 16 neutral, sovereign-domain
compatibility). Adding a domain = adding data + cards; no engine change.

## 3. Card migration (S4) — moved cards

| Card ID | Old domain | New domain | New name | Mechanic (unchanged) |
| --- | --- | --- | --- | --- |
| WAR-M04 | war | radiant | Benediction | Heal 3 |
| WAR-I01 | war | radiant | Aegis of Light | Target creature +1/+2 until Dusk |
| WAR-C11 | war | radiant | Dawnguard Paladin | Lifelink 4/4 |
| NAT-M05 | nature | radiant | Wellspring of Dawn | Heal 5 |
| NAT-C09 | nature | radiant | Luminous Warden | Lifelink 4/6 |
| NAT-C03 | nature | radiant | Bulwark of Thorns | Guard, Reach 1/4 |
| NAT-M04 | nature | astral | Astral Lore | Draw 1 |
| DEA-I02 | death | astral | Refute the Void | Counter target Miracle |

Replacements keep the old domains' counts at 36 (see BALANCE_CHANGELOG for the
new-card list). All 117 existing cards were individually reviewed for domain fit;
the remaining 110 keep their mechanical home under the renamed domains
(Flame=War combat identity, Wilds=Nature development identity, Umbral=Death
recursion identity).

## 4. New content authored (S4)

- **Astral Conclave (36 cards, AST-\*)**: miracle-matters control — spell rewards,
  counterspells, card selection, Echo manipulation, "arcanist" creatures,
  stack-interaction interventions, ritual engines.
- **Radiant Order (36 cards, RAD-\*)**: defense — Guard/Reach walls, lifelink,
  heal, protection buffs, coordinated-army statics, ward equipment.
- **2 new Sovereigns**: Zephyrion, the Starbound Sage (astral) — passive
  *Astral Attunement* (first Miracle each turn → 1 Echo), power *Conclave's
  Insight* (4 Echoes: draw 2, gain 1 Echo); Luminara, the Dawnkeeper (radiant) —
  passive *Steadfast Vigil* (at your Dawn with 3+ creatures, heal 2), power
  *Radiant Bastion* (4 Echoes: heal 4, your creatures +0/+2 until Dusk).
- Migrated Sovereigns keep ids `aureth`/`sylvara`/`morvath` and identical passive
  and power behavior, re-titled for the new identity.

## 5. Testing strategy (S7)

See TESTING_STRATEGY.md for the full suite specification (suites A–L), the
per-card harness contract, the coverage report format and the balance methodology.

## 6. Balance engineering (S9)

Baseline: all 25 Sovereign matchups (5×5, mirrors included) × 2 archetypes where
possible, both seats, seeds per series, level-3 AI. Targets: archetype win rates
≈45–55%, viable matchup band 40–60%, no Sovereign dominating, first-player
advantage investigated. Every change: evidence → hypothesis → minimal correction →
re-run → regression check, recorded in BALANCE_CHANGELOG.md.

---

# Identity Rework Execution Log (2026-12-15)

Executed in the directive's order — design before cards, cards before decks,
decks before balance. Full design specification: docs/SOVEREIGN_DESIGN.md;
baseline analysis: docs/IDENTITY_AUDIT.md; evidence per lever:
docs/BALANCE_CHANGELOG.md.

## Phase order vs. actual execution

| Directive phase | What was done | Verification |
| --- | --- | --- |
| 1. Repository audit | docs/IDENTITY_AUDIT.md — identity gaps, sovereign overlap (passive = power in kind), mechanic over-representation (heal ×10 Radiant, Echo ×8/×11, attack-trick ×8 Flame), measured baseline | recorded numbers from the shipped BALANCE_REPORT.md |
| 2. Sovereign redesign | 5 full profiles, 3 strengths + 3 weaknesses each, strategic matrix, redesigned passives + powers | sovereigns.ts (data), SOVEREIGN_COVERAGE.md green |
| 3. Domain design | domain identities (philosophy, culture, politics, military, mechanics, archetypes) folded into the design bible §4 | design review |
| 4. Card audit & redesign | per-card verdict table for all 189 cards; 8 cards reworked/rebalanced/replaced (2 Flame, 1 Wilds, 2 Umbral, 3 Astral, 2 Radiant) | cards.auto harness: 191 card profiles green |
| 5. Deck construction | 10 decks rebuilt around explicit plans; ~15 list iterations during balancing | engine deck-validation tests green, all 40 cards, legal |
| 6. Implementation | one new effect type (`exileDiscard` — graveyard interaction) in the shared interpreter; zero engine rule changes otherwise | engine/interactions/regression suites green |
| 7. AI adaptation | ward-aware ability affordability, `any`-timing abilities usable (the sacrifice engine existed but the AI never used it), bounce/grave-hate/Judgment casting, deathtouch-aware attack math, outnumber attacks, pressure mode | AI_LEVELS.md ladder still strictly ordered |
| 8. Testing & balancing | 17 balance iterations, ~19,000 simulated games; three engine/AI bugs found and fixed by the simulations themselves | BALANCE_REPORT.md (2,200 games final), BALANCE_CHANGELOG.md |
| 9. Documentation | this log, IDENTITY_AUDIT.md, SOVEREIGN_DESIGN.md, BALANCE_CHANGELOG.md, regenerated CARD_COVERAGE / SOVEREIGN_COVERAGE / AI_LEVELS / BALANCE_REPORT | all regenerated from the live registries |
| 10. Final verification | `npm test` 298/298, `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm run simulate`, `npm run report:coverage`, `npm run report:ai` | see the run below this table |
