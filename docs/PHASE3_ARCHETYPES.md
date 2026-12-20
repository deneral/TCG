# Phase 3 Archetypes — the 15 strategies and their decks

Each domain ships three archetypes with a representative 40-card deck
(ids A–O in `src/lib/game/archetypes.ts`; every list is legality-tested).
Ten dual-domain showcase decks (X1–X10, one per combination) complete the
25-deck simulation matrix. Win rates below are from the final 6,500-game
balance run (docs/PHASE3_BALANCE_REPORT.md, level-3 AI, 20 games per pair).

Archetype independence was verified the honest way: the three decks of each
domain play different games (see the "gameplay fingerprint" column — the
measured mix of creature count, curve and average turns diverges per deck).

## Dominion of Flame

### Warpath Aggression (deck A, 41%)
Fastest clock in the game: Haste and Challenge bodies, burn and combat tricks.
Fingerprint: 18 bodies, curve ≤5, games ~15 turns.
- Objective: reduce the opposing Sovereign to 0 before their late game exists.
- Weakness (kept): runs out of cards; folds to sweeps and Guard walls.
- Counterplay: wall up, sweep after the overcommit, trade removal into an empty hand.
- Why pick it: punishes every stumble with damage.

### Forge of Champions (deck B, 57%)
Equipment + anthems concentrated into one protected Ward champion.
- Weakness (kept): pinpoint removal of the carrier strands the equipment.
- Counterplay: destroy or bounce the equipped creature at the right moment.
- Why pick it: one 8/8 Ward First Strike soldier ends small-trade wars.

### Blood Rites Sacrifice (deck C, 45%)
Bodies are ammunition: Blood Rite, Sudden Fury, the Bloodshrine, Blood Pact
Sigil and Pyreborn convert your own creatures into damage, Echoes and growth.
- Weakness (kept): a sweep with the hand empty ends the game on the spot.
- Counterplay: exile the discard pile, kill the outlets, refuse to trade.
- Why pick it: deaths become direct damage over Guard walls.

## Wilds of the Eternal

### Living Swarm (deck D, 40%)
Tokens every turn, attack triggers and Overgrowth draw.
- Weakness (kept): mass removal; interaction is nearly absent.
- Counterplay: sweep, race with evasion, keep the count under four.
- Why pick it: numbers blank one-answer-per-turn decks.

### Titanwood Awakening (deck E, 65%)
Ramp into the largest creatures in the Realms. The strongest archetype under
the level-3 pilot — its counterplay (attacking the ramp window, countermagic,
sacrifice edicts) exists but the heuristic AI deploys it sparsely.
- Weakness (kept): slow starts; weak early interaction.
- Counterplay: kill the ramp pieces, apply pressure before turn 6.
- Why pick it: nothing on the board is bigger at turn 10.

### Evolution Engine (deck F, 52%)
Bloom creatures compound every turn behind equipment and health buffs.
- Weakness (kept): removal resets turns of investment.
- Counterplay: remove the grown creature immediately; never trade into it.
- Why pick it: every answer arrives one turn too late.

## The Umbral Court

### Grave Retribution (deck G, 48%)
The discard pile is the second hand: trade early, recur late.
- Weakness (kept): graveyard exile is devastating.
- Counterplay: Void Catalogue / Funeral Light, close before recursion online.
- Why pick it: every death is on layaway.

### Court of Tithes (deck H, 51%)
Aristocrats: fodder through the Bone Altar and Dark Harvest for compounding
value while Reaper of Tithes drains.
- Weakness (kept): dependent on the outlets surviving.
- Counterplay: destroy the altars, exile the fodder, apply evasive pressure.
- Why pick it: an opponent's patience funds the engine.

### Slow Blight (deck I, 54%)
Corruption: scheduled curses (Cursebound Widow, Mortgage of Shadows,
Ledger's Due), deathtouch walls and removal — the attrition kill.
- Weakness (kept): very slow closing speed; fast decks outrun the schedule.
- Counterplay: kill the cursers early; race.
- Why pick it: taxes every spell and every turn of a slow opponent.

## The Astral Conclave

### Starbound Control (deck J, 40%)
Counters, bounce and Ward bodies; the hardest archetype for the level-3 pilot
(higher AI levels play it measurably better — see docs/AI_LEVELS.md).
- Weakness (kept): fragile early board; wide attacks overwhelm it.
- Counterplay: go wide, bait counters.
- Why pick it: every telegraph is a free trade.

### Miracle Engine (deck K, 51%)
A Miracle every turn; Acolytes, Archivists and Stormglass Savant compound each
cast into stats, damage and Essence.
- Weakness (kept): individually small creatures; one sweep resets it.
- Counterplay: remove the payoffs, not the spells.
- Why pick it: the engine lives on the stack, where board decks cannot reach.

### Foreseen Paths (deck L, 42%)
Foresee every draw, schedule the decisive sweep, reflect their best spell.
- Weakness (kept): selection is not card advantage.
- Counterplay: pressure before the schedule aligns.
- Why pick it: the control plan with a proactive clock attached.

## The Radiant Order

### Unbroken Bastion (deck M, 44%)
Guard, Ward, Aegis shields and healing; the wall is the win condition.
- Weakness (kept): slow closing; burn and evasion bypass the wall.
- Counterplay: go over (Flying, direct damage) or refuse to attack.
- Why pick it: refuses to lose through combat.

### Dawn Crusade (deck N, 64%)
Coordinated knights with overlapping anthems and lifelink. The strongest
Radiant expression under the level-3 pilot; its sweep-vulnerability is the
designed counterplay.
- Weakness (kept): relies on multiple bodies; edicts and sweeps cut it down.
- Counterplay: keep the anthem permanents off the table, out-scale.
- Why pick it: Radiant resilience with an actual clock.

### Radiant Inquisition (deck O, 46%)
Edicts choke the offense; Judgment punishes every spell and attack.
- Weakness (kept): nearly no burst; faster decks ignore the rules.
- Counterplay: pay the edict tax with bigger creatures; remove the edicts.
- Why pick it: the rules are the removal.

## Dual-domain showcase decks

| Deck | Combination | Win rate | Deck | Combination | Win rate |
| --- | --- | --- | --- | --- | --- |
| X1 Sacrificial Warfare | flame+umbral | 41% | X6 Stalking Predators | wilds+flame | 61% |
| X2 Living Fortress | radiant+wilds | 62% | X7 Crusade of Fire | radiant+flame | 58% |
| X3 Forbidden Knowledge | astral+umbral | 45% | X8 Communion | wilds+astral | 44% |
| X4 Calculated Warfare | flame+astral | 43% | X9 Rot and Renewal | wilds+umbral | 65% |
| X5 Absolute Order | radiant+astral | 44% | X10 Last Rites | umbral+radiant | 42% |

Pooled, single-domain decks and dual-domain decks sit within a few points of
parity (see the balance report) — flexibility is paid for in primary-domain
slots, not in power.
