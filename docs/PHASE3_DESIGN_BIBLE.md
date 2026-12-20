# Phase 3 Design Bible — Echoes of Eternity

This is the specification the Phase 3 code implements. It is written **before**
the card rework (Stage 2 of the execution plan) and describes exactly what ships:
every mechanic named here is implemented as data + shared interpreter effects, is
covered by automated tests, and is exercised by the balance simulations. Where a
concept is deliberately *not* implemented, it is marked NOT IMPLEMENTED.

Companion documents: `PHASE3_BASELINE.md` (audit), `PHASE3_CARD_AUDIT.md`
(per-card verdicts), `PHASE3_ARCHETYPES.md` (the 15 archetypes and their decks),
`PHASE3_DECKBUILDING.md` (the two-domain rules), `PHASE3_BALANCE_REPORT.md` /
`PHASE3_BALANCE_CHANGELOG.md` (evidence), `PHASE3_TEST_REPORT.md`.

---

## 1. Design principles

1. **Own vocabulary.** The game's resources (Essence, Echoes), turn structure
   (Creation → Combat → Dawn), card types (Creature / Temple / Relic / Miracle /
   Intervention / Ritual), keywords and effect vocabulary are already distinct
   from any existing game. Phase 3 extends *that* vocabulary; it does not import
   another game's colour pie, mana system or keyword suite.
2. **Data-driven everything.** A new mechanic = new typed Effect / TriggerEvent /
   static field + interpreter branch + validation + AI evaluation + tests. The
   engine never switches on card IDs or domain IDs.
3. **Domain = philosophy expressed through resources and play pattern**, not a
   keyword. Each domain's cards describe *how it pays* and *how it wins*; the
   four named concepts per domain below are design vocabularies, not printed
   keywords. Only two of them become real engine vocabulary (see §3).
4. **Weaknesses are load-bearing.** Every domain keeps the weaknesses recorded
   here; no card may quietly erase them (Flame gets no card-advantage engine,
   Wilds no stack interaction, Umbral no early pressure, Astral no cheap walls,
   Radiant no burst closing speed).
5. **Dual-domain decks trade purity for flexibility.** The secondary-domain cap
   (≤12) plus the primary floor (≥24) means every off-domain card displaces a
   primary-domain card. Hybrids count toward the primary quota (see
   PHASE3_DECKBUILDING.md) but require the full two-domain commitment.
6. **Counterplay before power.** Every engine card has an answer: scheduled
   (delayed) effects are visible in state and can be raced; growth counters can
   be removed by killing the creature; recursion is answered by exile-discard;
   edicts are answered by removing the edict permanent; shields by chip damage;
   copies by not casting into them.

## 2. The five domains

### 2.1 Dominion of Flame — "Power must be demonstrated"

| | |
| --- | --- |
| Philosophy | Strength is proven through action: conquest, momentum, sacrifice, commitment. |
| Resource relationship | Spends Essence aggressively; converts combat achievements (kills, hits, multi-attacks) into cards-in-hand equivalents, Echoes and permanent power. |
| Play pattern | Attacks from turn 1. Chooses between investing in one champion or sacrificing board pieces for burst. |
| Strengths | Fastest clock; best combat-trick density; punishes slow starts; converts dead creatures into damage. |
| Weaknesses (protected) | No sustained card advantage; folds to mass removal; poor inevitability; overcommitment is punished by sweeps. |
| Counterplay | Wall with Guard, sweep after the overcommit, trade 1-for-1 into their hand, exile their discard vs sacrifice payoffs. |
| Design vocabulary | **Bloodshed** (combat-kill rewards — `combatKill`/`anyCombatKill` triggers), **Momentum** (rewards for committing multiple attackers — new `attackDeclared3` event + momentum counters), **Overcommit** (sacrifice own creatures / pay life for bigger immediate effects — sacrifice costs, new `costHealth`), **Challenge** (shapes the opponent's blocks — new `challenge` keyword: must be blocked if able). |
| Sovereign | Aureth — Bloodshed passive rewards the kill, Wrath closes over walls. |

### 2.2 Wilds of the Eternal — "Survival belongs to those who adapt"

| | |
| --- | --- |
| Philosophy | Survival through growth, adaptation and becoming part of something greater. |
| Resource relationship | Invests Essence in permanents that compound each turn (Bloom); converts board presence into resources (Overgrowth payoffs at 4+/5+ creatures). |
| Play pattern | Develops a board either wide (swarm) or tall (titans) or *invested* (individual creatures that grow every turn). |
| Strengths | Best late-game board; tokens blank single-target removal; growth outpaces point answers. |
| Weaknesses (protected) | Vulnerable to sweeps; weak early interaction; no stack interaction; depends on battlefield presence. |
| Counterplay | Sweep, interact before growth compounds, exile the grown investment, pressure early before Overgrowth comes online. |
| Design vocabulary | **Bloom** (growth at each of your Creations — `creation` triggers / counters), **Symbiosis** (subtype synergies — Beast / Plant / Spirit / Titan statics and triggers), **Migration** (return own creatures to hand for value/replays — rescue-bounce with compensation), **Overgrowth** (payoffs for 4+/5+ creatures — new `control4Creatures`/`control5Creatures` conditions). |
| Sovereign | Sylvara — Eternal Growth rewards the titan plan; Verdant Awakening is the swarm's alpha-strike. |

### 2.3 The Umbral Court — "Nothing is ever truly lost"

| | |
| --- | --- |
| Philosophy | Every ending creates an obligation; every death has a price. |
| Resource relationship | Converts deaths, sacrifices, discarded cards and its own life total into material (Bargain); takes out loans against the future (Debt). |
| Play pattern | Fills the discard pile, then replays it; trades bodies for value; curses the opponent with delayed consequences. |
| Strengths | Best long-game value; recursive threats; turns every removal into half a card back; drains attrition matchups. |
| Weaknesses (protected) | Dependent on the discard pile (exile hate is devastating); weak early battlefield pressure; slow to close; sacrifices real resources up front. |
| Counterplay | Exile their discard pile (`exileDiscard`), apply fast pressure before engines assemble, race their slow clock, kill the outlets before the fodder. |
| Design vocabulary | **Reclaim** (recover cards from the discard pile — `returnFromDiscard`/`selfToHand`), **Bargain** (pay life/creatures for bigger effects — new `costHealth`, sacrifice costs), **Debt** (delayed costs and delayed payoffs — new `schedule` effect), **Haunting** (persistent death-accounting — death counters and `died`/`allyDied`/`enemyCreatureDied` engines). |
| Sovereign | Morvath — the Toll makes every sacrifice hurt the opponent; Beyond the Veil is recursion's payoff. |

### 2.4 The Astral Conclave — "Understanding what happens next"

| | |
| --- | --- |
| Philosophy | Knowledge of structure is power; foresight controls the present. |
| Resource relationship | Spends cards and Echoes on *information and timing*: filters draws, schedules future value, copies effects, denies the opponent's key action. |
| Play pattern | Holds answers, sequences spells, lands one efficient threat, then protects the plan with counters and bounce. |
| Strengths | Best card selection; only domain with stack interaction; punishes telegraphed play; flexible answers. |
| Weaknesses (protected) | Fragile early board; answers are expensive and situational; folds to wide boards; must resolve threats eventually. |
| Counterplay | Go wide (they answer one thing at a time), bait counters with must-answer threats, apply pressure before their engine discounts everything, deny targets. |
| Design vocabulary | **Foresee** (see and reorder upcoming cards — new `scry` effect), **Distortion** (deny/alter the opponent's execution — counters, bounce, Ward), **Delay** (postpone value to a chosen moment — `schedule`), **Reflection** (reproduce an effect — new `copySpell`: copy the top spell on the stack). |
| Sovereign | Zephyrion — Attunement funds the spell engine; Insight refuels and sweeps in one card. |

### 2.5 The Radiant Order — "Civilization must endure"

| | |
| --- | --- |
| Philosophy | Protection, organization and collective conviction are worth any sacrifice. |
| Resource relationship | Invests in persistent structures (temples, edicts, equipped defenders) and converts conviction (maintained conditions) into compounding rewards. |
| Play pattern | Builds an unbreakable position, then wins with a coordinated army or by letting the opponent's aggression destroy itself. |
| Strengths | Best defense (Guard/Ward/Aegis walls); punishes aggression directly; strong anthem/coordination payoffs; inevitable in long games. |
| Weaknesses (protected) | Limited offensive flexibility; slow closing speed; limited card advantage; bypass strategies (burn, unblockable, mill-style attrition) stress it. |
| Counterplay | Go over the walls (direct damage, Flying), remove the anthem/edict permanents, refuse to attack into Judgment triggers, win before the Bastion assembles. |
| Design vocabulary | **Edict** (impose rules — new `edict` static: opponents' creatures below N Essence cannot attack), **Aegis** (protection — new `shield` effect: absorbs next N damage), **Conviction** (rewards for maintained conditions — `creation` triggers with board conditions), **Judgment** (punish opponent actions — new `oppCastSpell`/`oppAttacked` triggers). |
| Sovereign | Luminara — Morning Watch rewards the assembled host; Bastion is the panic button. |

## 3. New engine vocabulary (the complete list)

Only what is listed here is new engine capability; everything else already
existed and is reused.

| Kind | Name | Data | Semantics |
| --- | --- | --- | --- |
| Effect | `scry` | `{ t:'scry', n }` | Look at the top n cards of your deck; keep the cheapest-castable on top, the rest go to the bottom in a deterministic order. Logged card-by-card. (Foresee) |
| Effect | `copySpell` | `{ t:'copySpell' }` | Put a copy of the top spell on the stack (same targets, same effects) above this spell. Copies counter-spells cannot be targeted at themselves. (Reflection) |
| Effect | `schedule` | `{ t:'schedule', at:'nextCreation'|'nextDawn'|'oppNextCreation'|'oppNextDawn', effects, text }` | Queue effects to resolve at the specified turn boundary; the entry is visible in state and logged when it resolves. (Delay / Debt) |
| Effect | `shield` | `{ t:'shield', n, target }` | Put a damage-prevention shield for n on target creature (persists until consumed; visible as a counter). (Aegis) |
| Trigger | `attackDeclared3` | — | Fires for the attacker when 3+ creatures are declared. (Momentum) |
| Trigger | `oppCastSpell` | — | Fires when the opposing player casts a Miracle or Intervention. (Judgment) |
| Trigger | `oppAttacked` | — | Fires for the defender when the opponent declares 1+ attackers. (Judgment) |
| Cond | `control4Creatures`, `control5Creatures` | — | Trigger conditions for Overgrowth payoffs. |
| Static | `edict` | `{ oppMinAttackerCost: n, text }` | While you control this permanent, opposing creatures with Essence cost < n cannot be declared as attackers. (Edict) |
| Cost | `costHealth` | on ActivatedSpec / TriggerSpec / SovereignPassiveSpec | Pay n Health as an additional cost (cannot be paid if it would be lethal). (Bargain / Overcommit) |
| Keyword | `challenge` | `{ id:'challenge' }` | This creature must be blocked if the defender controls any creature that can legally block it. Enforced at block declaration. (Challenge) |

NOT implemented (and why): domain-specific currencies (rejected by spec),
colored Essence (rejected), "change a spell's targets mid-stack" (unbounded
rules complexity for too little gameplay), fighting outside combat (combat is
the game's duel space; Challenge shapes it instead).

## 4. Multi-domain deckbuilding (summary)

Full rules and worked examples: `PHASE3_DECKBUILDING.md`.

- Primary domain = the Sovereign's domain. Optional, explicitly selected
  secondary domain = one other domain. Neutral always available.
- Exactly 40 cards; ≥24 primary; ≤12 secondary; ≤16 neutral; ≤2 non-neutral
  domains total; max 3 copies (1 legendary); exactly 1 Sovereign.
- A hybrid card carries `domain: A` + `secondaryDomain: B`. It is legal **only**
  when the deck's domain pair is exactly {A,B} (either order). Hybrid cards
  always count toward the **primary** quota (unambiguous counting).
- A mono-domain deck cannot contain hybrids or any off-domain card.

## 5. Hybrid card design rules

1. Every hybrid has a *strategic reason to exist* — it must reward playing the
   two philosophies together in a way no single-domain card does (see the
   combination table in `PHASE3_DECKBUILDING.md` §3).
2. A hybrid is never "two strong effects stapled together": each one is a
   bridge mechanic that needs both halves of the deck to function.
3. Hybrids are rares or uncommons, cost ≥2 Essence, and are answerable.
4. 10 combinations × at least 1 hybrid each = 14 hybrid cards shipped
   (Flame+Umbral, Wilds+Radiant, Astral+Umbral, Flame+Astral, Radiant+Astral,
   Flame+Wilds, Flame+Radiant, Wilds+Astral, Wilds+Umbral, Radiant+Umbral).

## 6. Archetype portfolio (15 + 10 dual-domain decks)

Each domain ships three archetypes with a representative 40-card deck (IDs A–O)
— strategic objective, curve, battlefield plan, secondary win, weakness,
counterplay and "why pick this over its sibling" are documented per archetype in
`PHASE3_ARCHETYPES.md`. Additionally ten dual-domain showcase decks (X1–X10),
one per combination, prove the two-domain system in simulation and play.

| Domain | Archetype 1 | Archetype 2 | Archetype 3 |
| --- | --- | --- | --- |
| Flame | Warpath Aggression (A) | Forge of Champions (B) | Blood Rites Sacrifice (C) |
| Wilds | Living Swarm (D) | Titanwood Awakening (E) | Evolution Engine (F) |
| Umbral | Grave Retribution (G) | Court of Tithes (H) | Slow Blight (I) |
| Astral | Starbound Control (J) | Miracle Engine (K) | Foreseen Paths (L) |
| Radiant | Unbroken Bastion (M) | Dawn Crusade (N) | Radiant Inquisition (O) |

## 7. Sovereign review outcome

All five Sovereigns keep their lore, art direction, 4-Echo once-per-turn powers
and passive events. Verified against the archetype system: each Sovereign now
supports all three of its domain's archetypes (e.g. Aureth's Bloodshed grows
the sacrificial fodder's killers as well as aggro bodies; Morvath's Toll funds
Bargain as well as aristocrats). No power duplicates a common domain card
effect-for-effect. Coverage tests extended to assert passive viability per
archetype deck (see `PHASE3_TEST_REPORT.md`).

## 8. AI requirements

1. All five levels follow the same rules; strength differences come only from
   decision quality (existing ladder tests keep asserting this).
2. New-mechanic evaluation: `scry`/`copySpell`/`schedule` valued in play
   heuristics; `shield` counted in combat math and removal decisions; `edict`
   respected automatically via legality; `challenge` respected by the blocker
   validator and used by the attack evaluator; `costHealth` gated by survival
   margin.
3. Domain-conditioned strategy: the heuristic bot adjusts attack aggression,
   block conservatism, response conservation and trade appetite by the
   Sovereign's domain (Flame commits, Wilds protects grown creatures, Umbral
   values discard fuel and sacrifices, Astral holds responses, Radiant holds
   the wall). Growth counters and death-payoffs enter creature valuation.
4. Deck legality for AI-played custom decks is enforced by the same validator.

## 9. Balance targets

- 45–55% win rate per archetype deck in the 25-deck round-robin.
- No Sovereign outside 47–53% pooled; no matchup < 30% or > 70%.
- Single-domain vs dual-domain aggregate within ±3%.
- Average match length reduced from the 17.8-turn baseline toward 10–16;
  early victories (< turn 8) exist but stay < 20%.
- Zero stalls; turn-cap games < 1%; draws < 1%.
- Every iteration is evidence-based and logged in `PHASE3_BALANCE_CHANGELOG.md`.

## 10. Testing obligations

Every new Effect/Trigger/static gets unit tests; every card gets the auto
harness (oracle extended for `scry`/`copySpell`/`schedule`/`shield`); every
hybrid gets legality tests in both legal and illegal deck contexts; all 25
decks get legality + coherence checks; deckbuilding rules get property tests;
simulation batch covers the full matrix with ≥20 games per pair (spot
configurations at ≥100); UI is verified by an end-to-end browser session.
