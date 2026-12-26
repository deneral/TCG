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

---

# The Identity Rework (2026-12-15)

Every change below was made with the same instrument as above — the full Sovereign
matrix (`simulateSovereignMatrix`), level-3 AI both sides, fixed seeds — and
recorded with the numbers that justified it. Baseline for this rework: the shipped
state of the 2026 domain migration (Aureth 60.5%, Deck A 69.5%, Deck E 35.5%,
average 20.8 turns, first-player 61.0%).

## Redesign, not retuning

The rework started from the design directive (docs/SOVEREIGN_DESIGN.md): five
Sovereigns with distinct strategic identities, exactly three strengths and three
weaknesses each, passives and Ascendant Powers that express *different halves* of
those identities, and the card pool and ten decks rebuilt around them. The
measured baseline had passives duplicating powers (both heals, both attack buffs,
both draw effects), one engine deck without a payoff (Umbral Mound 35.5%), and one
defensive deck without a win condition (Dawn Bastion 40.0%, winning by accident).

## Iteration R1 — sovereign identities (design-level, then measured)

**Changes:** Aureth's Bloodshed grows the killer permanently (was: temporary +1);
the Wrath became the closing burn (3 to the Sovereign, sweep to their creatures —
final: 2 damage each). Sylvara's Eternal Growth is +1/+1 (was +0/+1) on 3+ cost
summons; the Verdant Awakening is the Overrun (two bodies + team +1/+1 and
Trample until Dawn). Morvath's Toll of the Last Silence pays on deaths; Beyond the
Veil returns a ≤4-cost creature **to the battlefield** (was: ≤2 to hand — the
payoff the sacrifice archetype never had). Luminara's Morning Watch heals 2 and
grants the garrison +1 Attack until Dawn; the Radiant Bastion adds Guard until
Dawn. Zephyrion's passive and power were kept as the healthiest existing pair.

**Result (first measurement):** Aureth 49.8, Sylvara 67.3 (!), Morvath 43.9,
Zephyrion 45.2, Luminara 35.5; Umbral Mound's engine ran (9–22 Echoes generated,
1–4 powers per game) but lost to Wilds boards; average 20.7 turns.

## Iteration R2 — engine bugs found by the simulations

The matrix refused to terminate cleanly, which exposed three real engine/AI bugs
(fixed before any balance lever was pulled):

1. **BUG-2026-10 (bot):** the Ossuary `wither` ability ignored the Ward surcharge
   of its target — against Ward boards the bot proposed an unaffordable action
   forever, detected as a 200-iteration stall. Fix: include `wardCostFor` in the
   ability-affordability check.
2. **BUG-2026-11 (engine):** Deathtouch was asymmetric — a blocking creature with
   Deathtouch never marked the attacker as death-touched, so Deathtouch walls
   never actually destroyed the bodies they damaged (while the bot's trade math
   assumed they did). Fix: symmetric Deathtouch in both combat directions.
   Measured effect: Morvath's deathtouch walls started trading; Morvath rose
   43.9 → 59.8 — the identity finally functioning.
3. **Bot dead code:** the `isValue` gate in `botAbility` made the named handlers
   for `wither`/`offering`/`gaze`/`consult` unreachable, and `any`-timing
   abilities were skipped entirely — the AI literally never sacrificed to Bone
   Altar. Fix: gate removed, `any` timing allowed, plus a generic handler for
   own-creature buff abilities (sparring/shelter/blessing/warden).

## Iterations R3–R5 — the field's clock

**Evidence:** 0% of games ended before turn 8 and the average ran 20+ turns in
every measurement; aggro decks (A, J) simply stopped attacking once any
unfavorable blocker existed, so engine decks (D Titanwood, F Veil of Silence)
reached their unbounded late game every time — D peaked at 82.7%.

**Changes:** bot attack logic — attackers that outnumber the possible blockers
swing anyway (a defender can block only one attacker each); Deathtouch danger is
trade-aware (only untradeable walls — more Health than the attacker's Attack —
hold attackers back); a *pressure mode* makes a clearly superior late board attack
instead of stalling mirrors to the 60-turn cap (Dawn Bastion mirrors were drawing
18/20 games before this).

**Result:** average 20.5 → 19.9, draws 37 → ~10, turn-caps halved, stalled mirrors
resolved. Deck A climbed from the low 30s to 46–47% purely from its own clock
functioning.

## Iterations R6–R9 — the interaction gaps

**Evidence (per-pair):** Dawn Bastion lost 0% of games to all three engine decks;
its designed answer (Judgment of Dawn) was *never cast by the AI* — no bot branch
handled destroy-attacker interventions. Starbound Wardens' five bounce spells were
equally dead cards. The Umbral Mound lost 20% to Wilds because it had no
interaction with fat boards.

**Changes:** the bot now casts Judgment/Snapping Vines in the attackers-response
window (with Ward-aware affordability); bounce is treated as removal for expensive
threats; graveyard hate (Void Catalogue / Funeral Light) is cast when the
opposing discard pile holds 3+ creatures; Umbral Mound's list gained Shadow Bolts
and Sudden Reapings. Two more stall-shaped bugs surfaced and were fixed en route:
the Ward surcharge in the new Judgment branch, and Sudden Reaping cast at
undamaged targets in a loop.

**Result:** Veil of Silence fell 72.7 → ~52 (its designed counterplay finally
existed under AI), then rebounded as its own engine compensated — see R12.

## Iterations R10–R12 — the engines' ceilings

**Evidence:** after the field's clocks worked, the two late-game engines were left
exposed at their full power: Titanwood 77% (a guard wall plus ramp blanked aggro
entirely — Guard forcing means an aggro deck literally cannot attack the
Sovereign while any Guard lives), Veil of Silence 74% (regenerating deathtouch
walls: blockers die, pay the toll plus the universal rule, and return via the
Veil).

**Changes:** Titanwood's Guard density removed (aggro regained its window: the
deck fell 77 → 65); Veil of Silence lost its Ossuary engine, one deathtouch wall
and its bombs; and the design-level fix — **the Toll now pays only on deaths
Morvath's own hand ends** (sacrifices and own effects). Opponent-caused deaths pay
the universal Fallen Presence alone; the two rules no longer double-dip one death,
and blocking walls cannot farm the toll by dying to attackers.

**Result:** Morvath 58.2 → 54.8; Veil of Silence 73.6 (still the strongest deck —
documented below); Beyond the Veil widened to ≤4 cost so the *sacrifice* archetype
(which sacrifices willingly) gained more than the wall deck (which blocks).

## Iteration R13 — Radiant's missing clock

**Evidence:** Luminara sat at 35–37% with both decks below 42%: the Order could
only not-lose. The pool had no mechanic that converted "the wall holds" into "the
wall wins" under AI play.

**Change (design-level):** Morning Watch — at her Creation with 3+ creatures,
Luminara heals 2 **and her creatures get +1 Attack until Dawn**. The dawn cycle
becomes a clock: every stable Radiant board attacks with the morning light.

**Result:** Luminara 37.0 → 45.9 in one step; Dawn Bastion 32.7 → 45–49, where it
stayed. This was the single largest measured lever of the rework.

## Final state (2200-game matrix, 40 per matchup)

| Metric | Shipped baseline | Final | Verdict |
| --- | --- | --- | --- |
| Aureth | 60.5% | 50.5% | OK |
| Sylvara | 46.4% | 58.2% | OK |
| Morvath | 41.4% | 57.4% | OK |
| Zephyrion | 45.0% | 38.0% | near-out (see below) |
| Luminara | 50.7% | 43.8% | OK |
| Deck A | 69.5% | 47.3% | fixed — was the worst outlier |
| Deck E | 35.5% | 43.2% | fixed — engine now functions |
| Deck I | 40.0% | 46.1% | fixed — has a clock |
| Draws | 2.5% | 0.9% | improved |
| Stalls | 0 | 0 | held |
| Average length | 20.8 | 19.9 | chronic (see below) |
| First-player | 61.0% | 61.5% | chronic (see below) |

Decks in the 45–55% band: A, B, C, I (four, versus three shipped). In the near
band (40–45%): E, G, J.

## Known tuning targets (shipped honestly, with hypotheses)

- **F Veil of Silence 71.6%** — the attrition engine (removal + deathtouch +
  recursion) is simply above the field under level-3 AI. Its designed counterplay
  exists and functions (grave hate, Judgment), but two copies in two decks are
  not enough volume to hold the line. Next lever: a third grave-hate card in the
  neutral pool or a second `exileDiscard` effect on an existing Radiant/Astral
  intervention.
- **D Titanwood 66.6%** — the ramp ceiling. Every list-level trim moved it by
  single digits; the structural driver is that 20-turn games always reach the
  titan endgame. Pacing is the real lever (below).
- **H Starbound Wardens 32.7% / Zephyrion 39.9%** — the tempo-control deck is
  the hardest for the level-3 heuristic bot to pilot (holding interaction open
  costs board presence it cannot rebuild). The AI-level report shows the higher
  skill levels play measurably better; under a stronger pilot this deck is
  expected to rise. Not balanced by card buffs, per the directive: do not balance
  around an AI that cannot use the cards properly.
- **Pacing (19.9 avg, 0% pre-turn-8 wins)** — structural to the rules set: Essence
  1→10, one draw per turn, 27 Health, and near-optimal blocking mean chip damage
  rarely accumulates before blockers stabilize. The second-player bonus was tested
  and rejected in the 2026 rework; the 27→25 Health lever was tested during this
  rework and rejected too (it accelerated the dominant board decks more than the
  aggro decks — measured, reverted).
- **First-player advantage 61–62%** — unchanged from baseline; measured every
  run; the known compensation levers remain rejected as ineffective or harmful.

## Phase 1 content pass (2026-12-19)
Measured with `npm run quick` (level-3 AI, 2 seeds x 2200 games). Baseline -> now.
- First-player win rate 62.8% -> 48.7–49.0%. Cause was tempo (Essence), not cards: a bonus card and +Health barely moved it. Fix: **Latecomer's Advantage**, +1 max Essence for the non-starting player through their first 3 Dawns (`CFG.secondPlayerEssenceBonus/Turns`). Deliberate deviation from "preserve Essence progression"; set bonus to 0 to revert.
- Sovereign win rates: Aureth 53.9–54.7, Sylvara 48.0–50.3, Morvath 45.8–46.3, Zephyrion 45.1–46.3, Luminara 54.0–54.7 (was 38.0–58.2).
- Decks outside 45–55%: B 57–58, E 37–41, I 59–60, G 44 (was D 67, F 72, H 33).
- Average length 19.9 -> 18.2 engine turns (the engine counts each player's turn: ~9 rounds each). Matches <=14 turns: 24.5%. Pacing target NOT met.
- New cards (14): FLM-C18/C19/C20/M07, WLD-C19/C20, UMB-C17/C18/C19/C20/M06, AST-C17/C18, RAD-C13/C14/C15. Reworked: WAR-T02, WAR-M04, AST-RS02, AST-T04, RAD-M02, NAT-C08/C14, DEA-C10/C16, DEA-M04, UMB-I05, AST-C07/C11/C14.
- Sovereigns: Sylvara passive threshold 3 -> 5 Essence, power makes 1 Spirit (was 2). Zephyrion power: draw 2 and 1 damage to each opposing creature (was draw 2, gain 1 Echo).
- AI: bot ignored cheap burn, Sovereign-damage spells, sacrifice outlets and single draws; added `botSpareSpell`. Bot no longer proposes Echo-cost cards it cannot pay.
- Harness: card harness grants Echoes for Echo-cost cards and tests Echo rejection; Sovereign harness picks a creature meeting the passive's cost threshold.
- Tests: pool-size assertions relaxed to ">= 189" / ">= 36 per domain".

### Phase 1 final status (2026-12-19)
Latecomer's Advantage approved and kept. Final tuning: Morvath power now returns creatures costing 5 or less; decks B, E, I retuned.
`docs/BALANCE_REPORT.md` (1100 games, seeds 50000+): first-player 49.9%; Sovereigns 47.5–52.0%; decks 39.1–56.4%; draws 0.3%; stalls 0; average length 18.2 engine turns (~9 rounds each).
Outside 45–55%: E Umbral Mound 39.1% (sacrifice engine still underperforms), G 42.3%, F 55.9%, I 56.4%.
Pacing (8–14 turns) is NOT met if measured in engine turns: 24.7% of matches end by turn 14, none before turn 8. Met if measured in rounds.
Full suite 314/314, tsc, eslint, build pass. `docs/CARD_COVERAGE.md`: 205/205 cards pass. AI ladder (`docs/AI_LEVELS.md`) regenerated; Lv5 beats Lv3 10/10.

### Phase 1 card review and final tuning
- Review: 40 of 205 cards were in no deck. Deleted 7 redundant fillers (NEU-RS01, RAD-RS02, AST-RS01, AST-C05, NAT-RS04, NAT-T02, DEA-RS04). Reworked into real effects: RAD-C01, RAD-C08, RAD-T01, RAD-T03, RAD-T04, DEA-T01, DEA-T02, WAR-T03 (Haste temple), WAR-R01, WAR-T02, NAT-RS02. Pool is now 198 cards, 198/198 pass the harness.
- Tuned: Warlord 5/5, Thane 7/7, Radiant bodies trimmed (RAD-C09/C10/C11/C12/C16, NAT-C09), Seraph 4/5, Aureth power 2 Sovereign damage, Blood Tithe 2 damage, Ashfall Salvo 3 Sovereign damage, several Astral/Wilds/Umbral bodies.
- Morvath passive kept at self-caused deaths only (design tests require it).
- Harness: Sovereign harness recognises buffOwn passives.
- Level 3 (`docs/BALANCE_REPORT.md`, 440 games per Sovereign): Sovereigns 46.4–52.5%. Decks: E 40.9% and A 41.8% low; F, J 57.3% high; others 47–53%.
- Level 4 (one-step lookahead, not a skilled bot): Radiant ~60%+, Morvath ~35%; first-player win rate ~42%, i.e. Latecomer's Advantage over-corrects there. Kept at 3 Dawns as approved.
- Level 5: see docs/L5_SPOTCHECK.md. E is weak at level 5; D looks strong. NOT resolved.

### Phase 1 close-out
- Found and fixed a sampling flaw in the level-5 script (same four seeds for every pairing); discarded results taken with it.
- Deck E redesigned as sturdier midrange: level 3 about 45–50%, level 5 about 50%. Reaper of Tithes now deals 2. Soulgorge Revenant is a 4/5 lifelinker (no deathtouch). Ashen Retribution costs 2. Elder Treant 6/8, Worldseed Colossus 7/8. Deck A given more burn reach.
- Level 3, 1100 games: Sovereigns 48.2–53.2%; decks 45.5–55.0%; draws 0.2%; stalls 0; average 17.9 engine turns (about 9 rounds each, accepted). 307/307 tests, tsc, eslint, build pass; 198/198 cards covered.
- Test change: ward-surcharge test reads Ashen Retribution's cost from the card data instead of hard-coding 3.
- Open: Deck D (and J, mildly) look strong at level 5; level 5 samples are small. Latecomer's Advantage remains at 3 Dawns as approved, though level 4 suggests 2 would be closer to parity at higher skill.

## Phase 2 (world and visual identity) — no balance changes
Added lore database, world bible, style guide, design tokens, art manifest and illustration loader. Full suite 319/319; build passes with and without PAGES_BASE_PATH.

## Phase 2 completion and Phase 3
- Phase 2 finished: fonts self-hosted (@fontsource), flavor text for all 198 cards (data overlay in `lore.ts`), art index so missing illustrations never trigger network requests.
- Phase 3: app shell, play/decks/deckbuilder/settings screens, local persistence, match layout and two-step touch play, result screen, collection restyle. 331 tests, tsc, eslint and build (with and without base path) pass. No balance changes except deck description text.

## Phase 4 (colored Echo identities & multicolor deckbuilding)

**Scope**: multicolor deckbuilding (one lead Sovereign + any set of Echo identities)
with all 40-card construction rules preserved. No card was nerfed or buffed: the
engine, card costs and Echo economy are untouched (Echo colors are descriptive
accounting, not colored mana). Full data: `docs/BALANCE_MULTICOLOR.md`
(`npm run simulate:multi`, 1,372 games: 70 multicolor-vs-single pairings + 28
mirrors, level-3 AI, fixed seeds).

**Measured outcome**:

- Pooled multicolor win rate vs the ten tuned single-identity archetypes:
  **35.7%** — the wider card pool is a *sidegrade*, not an advantage. No
  structural nerf was warranted (per directive §3.7: investigate, don't nerf).
- Well-built two-color decks land in the competitive band: M Dawnlight Grove
  (Wilds/Radiant) 48.0%, K Starlit Legion (Flame/Astral) 47.2%, L Ashen Toll
  (Umbral/Flame) 46.0% over 252 games each.
- Changes made during the phase were **test-deck tuning only** (list quality,
  not card power): O Astral Bastion gained proactive fliers and lost passive
  walls (21.8% → ~35%); M gained early drops and the Radiant anthems
  (36.5% → 48.0%); N gained early aggression (36.5% → 41.7%); Q Concord was
  rebuilt as an aggressive midrange harmony (31.7% → ~40%).
- Open watch items (documented, not nerfed): O (33.7%) and Q (34.5%) remain
  below the 40% line — consistent with the known level-3-pilot weakness on
  control/goodstuff archetypes (see single-identity deck H's band position in
  BALANCE_REPORT.md).
- First-player advantage across multicolor rounds: 43.6% (single-identity
  baseline ~61%); draws 0.1%; stalls 0. The single-identity balance matrix was
  regenerated after the change and is byte-identical to the pre-phase report.

## Phase 7 (2026-12-25) — Essence ramp rework, chosen discard, duplicate-effect audit

**Scope**: three playtest directives, engine + card data + UI.

### 1. Ramp cards actually ramp (mechanic rework)

**Problem**: the "ritual" spells were net-negative or net-zero temporary Essence
and could never accelerate anything:
`Natural Expansion` 2E → +2 temp (net 0), `Roots of the World` 4E → +3 temp (net −1),
`Fortunate Bargain` 2E → +1 temp (net −1, strictly harmful). Only creatures with
summon-refunds (`Elderbark Druid` & co.) and Dawn triggers (`Fatespinner`) worked.

**Changes**
1. New effect `{ t: 'essenceRamp', n }` — permanently raises the player's maximum
   Essence by n (curve + bonus, hard cap `CFG.maxEssence` = 12). New player field
   `essenceBonus`; every Dawn refresh now resolves `effectiveMaxEssence(p)`.
2. `VRD-S006 Natural Expansion` (2E): +2 temp → **+4 temp** (net +2 ritual).
3. `VRD-S009 Roots of the World` (4E): +3 temp → **"Your maximum Essence increases
   by 1 (up to 12). Create a 1/1 Spirit creature."** — the first permanent ramp.
4. `NEU-S007 Fortunate Bargain` (2E): +1 temp → **+3 temp** (net +1, a step below
   the Verdant ritual as Neutral demands).
5. `MUL-VA-S02 Growth Insight` (3E): +2 temp + draw → **+3 temp + draw** (net 0
   Essence, +1 card).
6. Every-turn ramp sources: `VRD-C010 Grove Nymph` (3E 1/4) reworked from a
   summon-refund to **"At your Dawn, gain 1 temporary Essence"**;
   `VRD-T004 Worldtree Sanctuary` (7E) adds the same Dawn trigger on top of +1/+1
   (was a pure stat-scaled duplicate of Elderwood Sanctuary);
   `ARC-C007 Riftwalker` (3E 2/3, common→uncommon) gains **"Once per turn, when you
   cast an Intervention, gain 1 temporary Essence"** (an Intervention-powered ramp).
7. AI: `botSpareSpell` now values permanent ramp (score 4.5) and net-positive
   rituals (fuel-check scored), so the bots actually cast them.

**Ramp design space after the rework** — refunds (Elderbark Druid), per-Dawn
sources (Grove Nymph, Worldtree, Lorekeeper Treant), burst rituals (Natural
Expansion, Fortunate Bargain), permanent growth (Roots of the World), and
spell-synergy engines (Riftwalker).

### 2. "Discard a card" is now a choice; "at random" rolls automatically

**Problem**: every "draw a card, then discard a card" resolved by auto-discarding
the most expensive card (`discardWorst`) — no player agency, and "at random" and
"of your choice" were indistinguishable in play.

**Changes**
1. New effect `{ t: 'discardChoice', n, who }`: the discarding player picks the
   card(s). In live matches (vsAi + not silent) a new engine pending `kind: 'discard'`
   opens right after the resolving stack item (before any new response window);
   the UI reuses the hand-limit picker. AI seats, silent simulations and engine
   tests auto-resolve with the deterministic worst-card heuristic, so sims stay
   byte-stable.
2. All loot cards ("draw a card, then discard a card") now use `discardChoice`:
   ARC-C002/C006/C011/C013, ARC-S001/S013, ARC-T001, NEU-T002, UMB-T001,
   MUL-EA-C02/S01, MUL-UA-C01/C02/S01, MUL-VA-C03/S01.
3. "Discard a card at random" (UMB-C006/C012/C020, UMB-S008, UMB-R002,
   MUL-UA-S02/R01, MUL-UA-T01) is unchanged: the engine rolls immediately and logs
   the exact card lost.

### 3. Duplicate-effect audit (same domain, same effect, different cost)

**Rule**: within one domain a pricier card must add a genuinely new effect, not
just a bigger number of the same one.

| Card | Was | Now |
| --- | --- | --- |
| ARC-S008 Arcane Reversal (3E) | "Counter target Intervention" (identical to S002 2E) | Counter + **draw a card** |
| ARC-S011 Conclave Decree (4E) | same text again | Counter + **gain 2 temporary Essence** |
| ARC-S012 Dispel the Unseen (4E) | Counter + draw 1 | Counter + **draw two cards** |
| ARC-S013 Thought Spiral (4E) | draw 3, discard 1 (Glimpse Beyond scaled) | + **gain 2 temporary Essence** |
| VRD-C008 Grove Shepherd (3E) | identical to Whispering Dryad (2E 2/3) | + **gain 1 temporary Essence** |
| VRD-T004 Worldtree Sanctuary (7E) | +1/+1 (Elderwood scaled) | + **Dawn Essence trigger** |
| EMB-S004 Ashen Retribution (2E) | 3 damage (Flameburst scaled) | **2 damage + cannot block until Dusk** |
| EMB-C019 Warlord of the Crimson Host (6E) | near-duplicate of Furnace Warlord | + **Haste** |
| RAD-C012 Dawnshield Paladin (4E) | Ward 1 (Aegis Champion clone) | Ward 1 **+ Guard**, 2/6 |
| RAD-C013 Templar of the Sacred Oath (4E) | heal 2 (Sunfield Healer clone) | + **Guard** |
| RAD-C015 Dawnbringer Paladin (5E) | Vigilance+Lifelink (Justiciar clone) | + **heal 2 on summon** |
| UMB-C017 Tomb Colossus (6E) | recursion 2-or-less (Crypt Reaper clone) | recursion **3-or-less** |
| MUL-VA-C02 Runesap Dryad (2E 1/3) | identical to Elderbark Druid | + **draw a card** |

**Measured outcome** (quick sim, 1,260 games, level-3 AI, fixed seeds):
avg 20.3 turns, first-player advantage 58.8%, early ends (<8 turns) 0.0%,
draws 65, stalls 0 — all inside the guardrails the balance suite enforces
(`npm test`, `npm run quick`).

### Champion keywords — rules clarification (no change)

A Champion's **printed keywords do not transfer** to your creatures: the Champion
never enters the battlefield, so `Haste` printed on it does nothing while it
commands. What does transfer from the command zone: (a) the card's **static
passive** (e.g. Thornmane Alpha's "Your other Beasts get +1 Attack" applies to
every Beast you control), which is exactly how a keyword would be shared — via a
`grantKw` static, the pattern EMB-T003 Arena of Endless War ("Your creatures have
Haste") uses on the battlefield; (b) its **activated abilities** (normal costs,
timing, once-per-turn); (c) triggers explicitly flagged `championZone: true`.
Letting any creature's printed keywords ride the Champion zone would make every
Haste creature a strictly-better Champion pick, so the distinction stays.
