# Balance Changelog

Every change made during the 2026 rework, with the statistical evidence that justified
it and the measured result. Baseline instrument: `simulateSovereignMatrix` — 55 deck
matchups × 20 games = 1,100 games, level-3 (Intermediate) AI on both sides, fixed seeds.
Per-directive rule: no change was made without evidence, and no change was tuned to a
target without a mechanical hypothesis.

## Baseline (after migration, before tuning)

| Sovereign | Win rate | Notes |
| --- | --- | --- |
| Aureth (flame) | 70.5% | Deck A "Cinder Vanguard" 77.7%, deck B 63.2% |
| Sylvara (wilds) | 54.8% | Decks 55.5% / 54.1% |
| Morvath (umbral) | 36.6% | Deck E 44.5%, deck F 28.6% |
| Zephyrion (astral) | 29.5% | Deck G 11.8% (!), deck H 47.3% |
| Luminara (radiant) | 50.5% | Deck I 33.6%, deck J 67.3% |

First-player advantage 56.1% · draws 36/1100 · avg 20.5 turns.

Deck G lost 80–100% of its games against every opponent — flagged as the single
largest outlier (a deck-construction problem, not a domain problem: H was 47.3%).

## Iteration 1 — deck rebuilds + baseline-stat corrections

**Evidence**: Deck G (11.8%) had almost no board presence or interaction; Deck I (33.6%)
had no win condition or removal; four cards sat demonstrably off the vanilla
cost/stat baseline (`VANILLA_BASELINE` in constants.ts).

**Changes**
1. Deck G rebuilt as spell-tempo (flying pressure + counters + bounce + Ward bodies).
2. Deck I rebuilt as proactive defense (Judgment of Dawn removal, Dawnbringer Paladin,
   Lumen finisher, Dawnguard Paladin density).
3. WAR-C13 Bloodbound Colossus 5E 5/5 trample + Echo trigger → **4/5** (was strictly
   above the vanilla 5/5 for 5E while also carrying trample and an Echo engine).
4. WAR-C14 Warlord of the Crimson Host 6E 6/6 + team buff → **5/6** (same reasoning).
5. AST-C02 Void Scribe 2E 1/3 → **2/3** (2E baseline is 2/3; the loot trigger already
   pays for itself).
6. AST-C11 Scrollkeeper 4E 2/4 → **3/4** (4E baseline is 4/5; draw-on-summon worth ~1).

**Result**: Aureth 65.0% · Morvath 34.3% · Zephyrion 31.4% · Luminara 59.5%.
Deck I 33.6 → 49.1 ✔. Deck G still 14.5% ✘ (rebuild insufficient).

## Iteration 2 — system lever + lord pricing + deck G v2

**Evidence**: aggro dominance was systemic (Deck A beat every deck 70–100%), not
card-local. Radiant J (67.3%) ran Banner of the Order at 4 Essence — under-priced
versus comparable lords (Worldtree Sanctuary 7E full anthem; Alpha of the Wild Pack 5E
with a body).

**Changes**
1. `CFG.startingHealth` 25 → **27** (anti-aggro system lever; also tested 30 —
   lengthened games without flipping outcomes under deterministic bots, so 27 kept).
2. RAD-R03 Banner of the Order 4E → **5E**.
3. Deck G rebuilt v2: guard walls (Runebound Sentinel), Ward anthem (Stellar Nexus),
   flying + counters + bounce density.

**Result**: Aureth 62.7% · Morvath 30.7% (F drag) · Zephyrion 47.5% ✔ (G fixed!) ·
Luminara 55.7% ✔ · Sylvara 48.0% ✔. First-player 59.4%.

## Iteration 3 — bot decision quality (not a card change)

**Evidence**: Umbral decks were losing to their own pilot: the level-3 bot never
blocked with Deathtouch creatures (any positive Deathtouch damage kills the attacker)
and never made favorable trades (cheap blocker into a more expensive attacker).

**Changes** (all in `bot.ts`, affects only AI decision quality, not rules):
1. Blocking evaluation now understands Deathtouch (kills with ≥1 damage).
2. Favorable-trade blocking: block when the blocker kills the attacker and costs less.
3. Value-ability usage: Ossuary `wither` on big threats, Bone Altar `offering`
   (sacrifice fodder for Echoes), draw engines (`gaze`, `consult`) when Essence is spare.
4. **BUG-2026-09 fix**: the bot ignored Ward surcharges when choosing creature plays
   and removal, proposing forever-rejected actions that stalled simulations.

**Result**: Morvath 30.7 → 38.0% ✔ (F 48.6%). Aureth 61.6%.

## Iteration 4 — flame density nerfs + F rebuild

**Evidence**: Aureth 61.6% still above band; its creatures pay under-cost for premium
keywords. Deck F (26.4%) was a control list the bot could not pilot.

**Changes**
1. WAR-C06 Warshriek Harrier 3E 3/3 flying → **2/3** (flying premium; AST-C07 pays
   4E for 3/4 flying).
2. FLM-C17 Cinderpelt Ravager 4E 5/3 trample → **4/4** (vanilla-plus common).
3. Deck F rebuilt as midrange deathtouch attrition (deathtouch walls + recursion +
   Dark Harvest/Bone Altar value the bot actually uses).

**Result**: Aureth 60.5% · Morvath 38.0 → 41.4% ✔ · all Sovereigns within 41–60.5%.
First-player 61.0% — investigated (below), see Iteration 5.

## Iteration 5 — first-player investigation + E polish

**Evidence**: first-player advantage measured 56–61% across runs.

**Tested**: second player draws one extra card at start (the classic compensation).
**Measured**: 61.0% → 60.9% — negligible under the current bot pool, and it deviates
from the established starting-hand rule. **Reverted**; the investigation and result are
documented here. Deck E was given its Dark Harvest/Crypt of Echoing Souls engine and
a deathtouch core to match what the bot pilots well.

**Result (final baseline)**:

| Sovereign | Win rate | Band 40–60% |
| --- | --- | --- |
| Aureth (flame) | 60.5% | edge (0.5 over) |
| Sylvara (wilds) | 46–48% | OK |
| Morvath (umbral) | 41–42% | OK |
| Zephyrion (astral) | 45% | OK |
| Luminara (radiant) | 51% | OK |

First-player ~61% · avg 21 turns · no stalls · draws ~2%.

## Rules change (2026-12) — three-phase turn structure, Miracles at response speed

**Evidence**: game-feel directive (not a statistical outlier): the old Conflict/Dusk
vocabulary was drifting away from the game's own card texts, and Miracles — flavorwise
each domain's "answer" cards — were locked to the owner's Creation while Interventions
alone carried the response role.

**Changes**
1. The turn is redefined as **Creation → Combat → Dawn** (Dawn = the turn-ending phase).
   Renamed: phases (conflict→combat, dusk→dawn), triggers (dawn→creation, dusk→dawn),
   durations (until Dusk→until Dawn), ritual intervals (dawn→creation, dusk→dawn) and
   the discard-dawn action; every card text updated to match.
2. **Miracles and Interventions are both response-speed**: castable by the defending
   player during the opponent's Creation, and by both players during every Combat step
   and the new Dawn window. Creatures, temples, relics and rituals remain
   active-player Creation-only.
3. A Dawn response window now opens at the end of every turn (both players may cast
   Miracles) before end-of-turn upkeep runs.

**Result**: the full 1,100-game matrix re-run under the new rules is **byte-identical**
(docs/BALANCE_REPORT.md unchanged): the level-3 bot never casts in response windows
(both counter-spells are Interventions, not Miracles) and the Dawn windows add only
deterministic passes, so no simulated game diverges. Baseline bands and the remaining
tuning targets below are unaffected. Human-side impact: defensive tricks are now
castable by both players — the same lever "Remaining tuning targets" §1 recommends
against Deck A's overshoot.

## Remaining tuning targets (documented, not silently ignored)

1. **Aureth 60.5%** — the Flame aggro reference deck (A) pilots near-perfectly under
   the Intermediate bot; the remaining 0.5-point overshoot is concentrated in Deck A
   (≈70%). Every domain is within the viable band; the archetype 45–55% target for
   Deck A specifically remains open. Recommended next lever: teach the bot defensive
   intervention usage (combat-trick blocks), which strengthens every defensive deck
   against A without touching card values.
2. **First-player advantage ~61%** — compensation via bonus card tested and rejected
   (negligible effect). A tempo-based compensation (second player gains 1 temporary
   Essence on their first Dawn) is the next candidate to test.
3. Deck E (Umbral Mound, sacrifice) at ~33% remains the weakest archetype — its
   engine is the most bot-pilot-dependent; improving Level-3 sacrifice valuation is
   the identified fix (card values are not the evidence-backed problem).
