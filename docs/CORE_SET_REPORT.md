# The Five Realms — Core Set Implementation Report

> The 2026 core-set rework: the complete high-fantasy rebranding of Echoes of
> Eternity — new world (Elarion), new terminology, three-phase turn, four
> card types, and a 300-card core set. This document is the final
> implementation report required by the rework directive.

## 1. Total card count

**300 collectible cards** — verified by automated tests (`coreSet.test.ts`)
and the registry validator:

| Segment | Count |
| --- | ---: |
| Ember (mono) | 40 |
| Verdant (mono) | 40 |
| Umbral (mono) | 40 |
| Arcane (mono) | 40 |
| Radiant (mono) | 40 |
| Multicolor (ten pairs × 8) | 80 |
| Neutral | 20 |
| **Total** | **300** |

Type split: **152 Creatures, 33 Temples, 87 Interventions, 28 Rites** —
exactly four card types. No Relics. No Miracles.

## 2. New terminology mapping (internal identifiers included)

| Old | New |
| --- | --- |
| Sovereign | Champion (`ChampionState`, `player.champion`, `colorsOfChampion`) |
| Creation (phase) | Dawn |
| Combat (phase) | Battle (`BattleState`, `BattleAssignment`, `battleArrows`) |
| Dawn (old end phase) | Dusk (`dusk-window`, `dusk-end`, `dusk-hand`) |
| Miracle | Intervention (merged into the unified spell type) |
| Intervention | Intervention (unchanged name; the old second spell type) |
| Discard pile | Graveyard (`player.graveyard`, `returnFromGraveyard`, `exileGraveyard`) |
| Ritual | Rite (`RiteSpec`, `def.rite`) |
| Relic | removed entirely (no replacement type) |
| trigger `miracleCast` | `interventionCast` (one unified spell-cast event) |
| trigger `creation` | `dawn` |
| trigger `dawn` | `dusk` |
| buff duration `dawn` | `dusk` (plus new `next-dusk`) |
| effect `damageSovereign` | `damageChampion` |
| Domain `flame` / `wilds` / `astral` | `ember` / `verdant` / `arcane` (colors unchanged) |
| Dominion of Flame | The Ember Dominion |
| Wilds of the Eternal | The Verdant Wilds |
| The Astral Conclave | The Arcane Assembly |
| action `discard-dawn` | `discard-dusk` |
| card prefix WAR/NAT/DEA/AST/FLM/WLD | EMB / VRD / UMB / ARC (RAD unchanged) |

## 3. The world

**Elarion** — five realms: the war-torn **Emberlands**, the primeval
**Verdant Wilds**, the deathless **Underrule of the Umbral Court**, the
**Spires of the Arcane Assembly**, and the **Dawnlands of the Radiant
Order**, joined by the **Crossroads**. The lore database (regions,
factions, species, characters) was rebuilt from scratch: 22 regions, 23
factions, 18 species, 17 named characters, with a unique illustration
brief and flavor line for every one of the 300 cards.

## 4. New timing implementation (Dawn / Battle / Dusk)

- **Dawn**: refresh exhausted permanents → Essence progression →
  Dawn-interval rites tick → `dawn` triggers → draw → priority window.
  The active player may play any card; both players may cast Interventions.
- **Battle**: attacker/blocker declaration, First Strike, normal damage,
  Trample/Flying/Reach/Guard/Vigilance/Deathtouch preserved from the
  previous engine; Interventions castable in every window.
- **Dusk**: open window → **any card playable during Dawn is also
  playable during Dusk by the active player** (Creatures, Temples, Rites)
  → Dusk-interval rites tick → `dusk` triggers → until-Dusk buffs expire
  → marked damage clears → temporary Essence fades → hand limit.
- Creatures summoned during Dusk enter normally and wait for a later
  legal attack opportunity (summoning sickness verified by tests).
- **Both rite intervals** (`dawn` and `dusk`) are live and covered by
  `timing.test.ts`.
- **Opening mulligan** (new): both players may redraw their starting hand
  at an escalating Health cost (2, then 4; max 2 redraws each), then the
  game begins. Simulations may skip it (`noMulligan`).

## 5. New mechanics implemented

| Mechanic | Cards | Implementation |
| --- | --- | --- |
| Cannot block (drawback keyword) | Redmane Raider | `cannotBlock` keyword enforced in `canBlock` |
| Last Stand (damage shield) | RAD-S012 | `shieldOwn` effect + `perm.shielded`, SBA skips damage-destruction |
| Temporal Snare (freeze) | ARC-S009 | `exhaust` effect + `perm.stunNextDawn` (skips one ready) |
| Bloodbrand (death mark) | MUL-EU-S01 | `deathMark` effect; fires from `destroyPerm`, cleared at Dusk |
| Volcanic Rupture (attacker burn) | EMB-S008 | `damageAttackers` effect |
| Burning Thicket (cast condition) | MUL-EV-S01 | `castCond: 'control3Creatures'` |
| Blood Offering (auto-sacrifice) | UMB-S007 | `auto-weakest-own` target resolution |
| Greatroot Enclave / The Burnt Grove (conditional triggers) | VRD-T003, MUL-EV-T01 | trigger conditions `summonedCost4` / `summonedHasHaste` |
| Sanctuary of the Seven Oaths (survival trigger) | RAD-T003 | new `survivedCombat` event fired after battle damage |
| Carrion Lord / Cemetery Grove (any-death) | UMB-C010, MUL-VU-T01 | new `anyCreatureDied` event |
| Fortress of the Red Sun (attacker anthem) | EMB-T004 | `attacked` trigger on the temple |
| Ashen Barracks (keyword anthem) | EMB-T002 | statics gained a `hasKw` filter |
| The Frozen Moment (auto multi-bounce) | ARC-R003 | `auto-strongest-opp` target resolution with `n` |
| The Everlasting Sanctuary (next-dusk duration) | RAD-R003 | new `next-dusk` buff duration (survives one Dusk) |
| Multi-return recursion | UMB-R001, UMB-R004 | `returnFromGraveyard` gained `n` |
| Tokens with keywords | MUL-EV-S03, MUL-EV-R01 | `token` effects grant keywords (Haste) |

## 6. Deck construction & Champions

- 39 main-deck cards + 1 Champion (any creature card). Max 3 copies (1 legendary).
- A card is legal when it shares at least one color with the Champion;
  Neutral cards are legal everywhere.
- **20 preconstructed decks**: one introductory + one advanced per domain
  (A–J) and one per color pair (K–T). All 39-card lists validated by
  `verify-set` and `deckStats` tests.
- Champion selection works from the command zone: statics always active,
  activated abilities usable under normal costs/timing (the full
  Champion-rule suite from the previous phase was preserved).

## 7. Card migrations

- **All 17 Relics removed** (equipment, auto-attach and `relic` type deleted
  from engine, registry, UI, AI, tests). Their slots were replaced:
  - 10 multicolor Relics → the 10 specified replacement Interventions
    (Burning Thicket, Bloodbrand, Starforged Wand, Solarbrand, Cemetery
    Grove, Seed of Knowledge, Bark of Dawn, Tome of the Forgotten,
    Vessel of Last Rituals, Prism of Dawn).
  - Neutral Relics (Lucky Coin, Traveler's Talisman, Universal Compass)
    → Fortunate Bargain, Traveler's Resolve, Crossroads Observatory.
  - Mono-domain Relics → replaced inside the 100 new mono-domain cards.
- **All former Miracles became Interventions** (the entire previous
  intervention/miracle pool merged into one spell type with one cast
  event `interventionCast`); counter effects retarget Interventions only.
- **All Rituals became Rites** with explicit interval/countdown/automation
  declarations; the countdown intervals Dawn and Dusk are both in use.
- Surviving legacy designs kept their names, costs, stats and effects —
  re-identified under the new ID scheme (`EMB-`, `VRD-`, `UMB-`, `ARC-`,
  `RAD-`, `MUL-<pair>-`, `NEU-`). Two legacy designs were renamed for the
  new setting: Relic of Last Rituals → **Vessel of Last Rituals**
  (mandated), and the corrupted spec names "Templeer of…" / "Interventionweaver…"
  were normalized to **Templar of the Infinite Archive / Sacred Oath** and
  **Spellweaver Adept**. Ilyara (was five-color) and The Nightbloom Heart
  (was three-color) were re-ridden to two colors (Arcane/Radiant and
  Verdant/Umbral) per the no-three-color rule.

## 8. Domain identity enforcement (automated)

`domainIdentity.test.ts` mechanically derives the mechanics of every card
(effects, triggers, activated abilities) and rejects violations:

- **Ember**: zero counterInterventions, zero ramp — enforced.
- **Verdant**: no direct damage, no counters, no forced discard, no bounce,
  no exile, no unrestricted destruction — enforced.
- **Umbral**: no ramp, no counters — enforced.
- **Arcane**: no direct damage, no unrestricted destruction, no healing, no
  recursion, no sacrifice synergies — enforced.
- **Radiant**: no direct damage, no counters, no ramp, no discard — enforced.
- **Multicolor**: every mechanic must be legal in at least one declared color.
- **Neutral**: no counters, no recursion, no discard; ramp only as a paid
  temporary-Essence cantrip (Fortunate Bargain).
- Ramp exclusivity: Verdant ramp (temporary or permanent), Arcane temporary
  Essence, plus Verdant/Arcane multicolors — nothing else.

## 9. Test results

- **527 tests, 23 suites — all passing** (`npx vitest run`).
- Every one of the 300 cards is individually exercised by the auto-discovery
  card harness (definition validity, play-and-resolve with a generic effect
  oracle, cost/target/timing rejection, type suites, trigger events,
  activated abilities) — `CARD_COVERAGE.md` regenerates from the registry.
- New suites: `coreSet.test.ts` (distribution + terminology audit),
  `domainIdentity.test.ts` (mechanical color pie),
  `timing.test.ts` (Dusk casting, rite intervals, all new mechanics),
  `mulligan.test.ts` (costs, order, determinism, cap).
- Champion rules, seat symmetry, property fuzzing (60 random games),
  stress, interaction, regression, AI level ladder, deck stats, lore and
  storage migrations — all green. `npx tsc --noEmit` clean;
  `npm run build` production build succeeds.

## 10. Simulation results

Full Champion matrix (level-3 AI both sides, 40 games per pairing,
**8,400 games**, deterministic seeds — `npm run simulate`, reported in
`docs/BALANCE_REPORT.md`; multicolor detail in `docs/BALANCE_MULTICOLOR.md`).
Re-measured under the **fast Essence curve** (cap 12 by own turn 8), which
shortened the average match from 23.9 to **19.8 turns** and reshuffled the
deck band noticeably:

- Zero stalls, zero infinite loops; draws 3.2%.
- Deck win rates: 8/20 decks inside or near the 40-60% band — the faster
  curve compresses late-game value engines and rewards proactive tempo.
- Champion matrix flags (spec §21) with cause analysis:
  - **D Titanwood ~74%** — growth ramp into discounted titans is the
    biggest beneficiary of the fast curve: more Essence, sooner, and the
    level-3 AI cannot punish ramp before the titans land. Top candidate
    for a cost review in a future pass.
  - **F Court of Silence ~72%** — attrition control converts the faster
    resource curve into earlier removal + draw engines; the historical
    under-pilot problem inverts when every deck reaches its key costs
    sooner.
  - **Q Dawnlight Grove ~60%** (down from ~75% under the slow curve) —
    the Blessing-of-Dawn anthem loses gas as games shorten; now only
    marginally above the band.
  - **J Radiant Crusade ~66% / L Ashen Toll ~66%** — proactive midrange
    pairings riding the same tempo compression.
  - **I Dawn Bastion ~29% / G Archive Scribes ~34% / R Damned Scribes
    ~24% / M Starlit Legion ~38% / S Twilight Court ~37% / C Wildwood
    Pack ~39%** — reactive, defensive and swarm-snowball decks lost the
    most: the level-3 heuristic AI pilots windows reactively and the
    faster curve gives it fewer turns to find its footing. The
    counterplay cards (grave hate, sweepers, Judgment) exist and are
    tested; closing this gap is AI-skill-side, not card-side.
  - **A Cinder Vanguard ~51%** (was ~64% under the slow curve) — pure
    aggro normalizes once everyone hits curve on schedule.
- AI ladder (5>3 92%, 5>1 100%, monotone levels): `docs/AI_LEVELS.md`.

## 11. Known balance concerns (accepted)

1. ~~Long average game length~~ — resolved: the Essence progression was
   re-tuned to a fast curve (1, 2, 3, then +2 per own turn, cap 12 by own
   turn 8). Re-measured under the fast curve (`npm run simulate`, 8,400
   games): average match **19.8 turns** (down from 23.9), 0.0% wins before
   turn 8, 78.6% after turn 14 — faster, with control still viable late.
2. First-player advantage ~59% under the fast curve (up from ~56% under
   the slow curve) — the first mover reaches each curve step first, which
   is worth watching; the tested levers are documented in the changelog.
3. The four flagged control decks above — root cause is AI pilot quality;
   higher AI levels (4-5 lookahead) close part of the gap in spot checks.
4. Neutral Fortunate Bargain (2 Essence → 3 temporary Essence, net +1) sits
   one step below Verdant’s Natural Expansion (net +2) — Neutral ramp stays a
   step below the domain version by design (see BALANCE_CHANGELOG Phase 7).

## 12. UI & player-facing delivery

- High-fantasy rebrand across every screen: titles, menu, catalog (300
  cards), lab, tooltips, type labels, phase bar (Dawn/Battle/Dusk), match
  log strings, concede dialogs, storage version bump (`eoe:v2:`) with
  legacy Champion migration.
- **Mulligan overlay**: full starting hand + Champion, Keep / Redraw
  buttons with the live Health cost and escalating prices (verified in
  browser: 27→25 Health, "Redraw — pay 2/4 Health").
- **Card text always visible**: rules text is never truncated — the text
  box auto-fits long wordings and the card grows; battlefield cards now
  render their full rules text too. Browser-verified: 0 clipped boxes
  across hand, battlefield, deck previews and the 300-card catalog.
- **Drag & drop Intervention casting**: playable Interventions are
  draggable from the hand; drop on a battlefield permanent to target it,
  on the enemy Champion for creature-or-Champion spells, anywhere on the
  field for untargeted spells, or on the stack strip to counter the
  newest enemy spell. Browser-verified: dragging Duelist's Edge onto an
  enemy creature cast and resolved it.
- **Full Champion cards in deck previews and during games**: the deck
  preview modal shows the Champion as a full card with its rules text;
  both in-game Champion banners now carry the full card. Verified for
  both players in live matches.

## 13. Complete card list (300)

| Card ID | Name | Colors | Type | Cost | Stats | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| EMB-C001 | Warfront Recruit | Ember | creature | 1 | 1/2 | common |
| EMB-C002 | Ashen Footman | Ember | creature | 1 | 1/1 | common |
| EMB-C003 | Vanguard Skirmisher | Ember | creature | 2 | 2/2 | uncommon |
| EMB-C004 | Dawnblade Duelist | Ember | creature | 2 | 2/2 | common |
| EMB-C005 | Ashen Herald | Ember | creature | 2 | 2/2 | common |
| EMB-C006 | Flamecrest Archer | Ember | creature | 2 | 2/1 | common |
| EMB-C007 | Scoria Brute | Ember | creature | 3 | 3/2 | common |
| EMB-C008 | Redmane Raider | Ember | creature | 3 | 3/3 | common |
| EMB-C009 | Warshriek Harrier | Ember | creature | 3 | 2/3 | uncommon |
| EMB-C010 | Ember Martyr | Ember | creature | 3 | 3/3 | uncommon |
| EMB-C011 | Pyreborn Berserker | Ember | creature | 3 | 3/2 | uncommon |
| EMB-C012 | Slagforged Raider | Ember | creature | 3 | 3/3 | common |
| EMB-C013 | Molten Berserker | Ember | creature | 4 | 4/2 | uncommon |
| EMB-C014 | Cinderstorm Drake | Ember | creature | 4 | 3/3 | uncommon |
| EMB-C015 | Cinderpelt Ravager | Ember | creature | 4 | 4/4 | common |
| EMB-C016 | Bloodbound Colossus | Ember | creature | 5 | 4/5 | rare |
| EMB-C017 | Furnace Warlord | Ember | creature | 5 | 4/4 | rare |
| EMB-C018 | Blazeborn Champion | Ember | creature | 6 | 5/4 | uncommon |
| EMB-C019 | Warlord of the Crimson Host | Ember | creature | 6 | 5/5 | rare |
| EMB-C020 | Dragon of the Ashen Peaks | Ember | creature | 7 | 6/5 | rare |
| EMB-C021 | Koreth, Avatar of War | Ember | creature | 8 | 8/8 | rare |
| EMB-C022 | Worldfire Dragon | Ember | creature | 8 | 7/6 | rare |
| EMB-T001 | Pit of Reckoning | Ember | temple | 2 | — | uncommon |
| EMB-T002 | Ashen Barracks | Ember | temple | 3 | — | uncommon |
| EMB-T003 | Arena of Endless War | Ember | temple | 4 | — | rare |
| EMB-T004 | Fortress of the Red Sun | Ember | temple | 5 | — | rare |
| EMB-S001 | Flameburst | Ember | intervention | 1 | — | common |
| EMB-S002 | Duelist’s Edge | Ember | intervention | 2 | — | common |
| EMB-S003 | Last Ember | Ember | intervention | 2 | — | common |
| EMB-S004 | Ashen Retribution | Ember | intervention | 2 | — | uncommon |
| EMB-S005 | Cinder Storm | Ember | intervention | 3 | — | common |
| EMB-S006 | Piercing Inferno | Ember | intervention | 3 | — | common |
| EMB-S007 | Dragon’s Breath | Ember | intervention | 3 | — | uncommon |
| EMB-S008 | Volcanic Rupture | Ember | intervention | 4 | — | uncommon |
| EMB-S009 | Unrelenting Assault | Ember | intervention | 5 | — | uncommon |
| EMB-S010 | Ashfall Salvo | Ember | intervention | 4 | — | rare |
| EMB-R001 | Blood Pact Sigil | Ember | rite | 2 | — | uncommon |
| EMB-R002 | Oath of Ruin | Ember | rite | 3 | — | uncommon |
| EMB-R003 | Siege of Cinders | Ember | rite | 3 | — | rare |
| EMB-R004 | The Final Inferno | Ember | rite | 6 | — | rare |
| VRD-C001 | Rootling | Verdant | creature | 1 | 1/2 | common |
| VRD-C002 | Sunpetal Faerie | Verdant | creature | 1 | 1/1 | common |
| VRD-C003 | Whispering Dryad | Verdant | creature | 2 | 2/3 | uncommon |
| VRD-C004 | Wildseed Nurturer | Verdant | creature | 2 | 2/2 | uncommon |
| VRD-C005 | Elderbark Druid | Verdant | creature | 2 | 1/3 | common |
| VRD-C006 | Wildwood Tracker | Verdant | creature | 2 | 2/2 | common |
| VRD-C007 | Mossborn Elk | Verdant | creature | 2 | 3/2 | common |
| VRD-C008 | Grove Shepherd | Verdant | creature | 3 | 2/3 | common |
| VRD-C009 | Briarback Bear | Verdant | creature | 3 | 3/3 | common |
| VRD-C010 | Grove Nymph | Verdant | creature | 3 | 1/4 | common |
| VRD-C011 | Ironroot Guardian | Verdant | creature | 4 | 3/5 | common |
| VRD-C012 | Spore Colonist | Verdant | creature | 4 | 2/2 | uncommon |
| VRD-C013 | Thornback Matriarch | Verdant | creature | 4 | 3/4 | rare |
| VRD-C014 | Thornmane Alpha | Verdant | creature | 4 | 4/3 | uncommon |
| VRD-C015 | Ancient Forest Titan | Verdant | creature | 6 | 5/6 | uncommon |
| VRD-C016 | Stampede Herald | Verdant | creature | 5 | 4/4 | rare |
| VRD-C017 | Alpha of the Wild Pack | Verdant | creature | 5 | 4/5 | rare |
| VRD-C018 | Elder Treant | Verdant | creature | 7 | 6/8 | rare |
| VRD-C019 | Emerald Behemoth | Verdant | creature | 7 | 6/8 | uncommon |
| VRD-C020 | Ylva, Avatar of the Wild | Verdant | creature | 7 | 7/7 | rare |
| VRD-C021 | Heart of the Wildwood | Verdant | creature | 8 | 7/8 | rare |
| VRD-T001 | Elderwood Sanctuary | Verdant | temple | 3 | — | uncommon |
| VRD-T002 | Heart of the Ancient Forest | Verdant | temple | 4 | — | rare |
| VRD-T003 | Greatroot Enclave | Verdant | temple | 5 | — | rare |
| VRD-T004 | Worldtree Sanctuary | Verdant | temple | 7 | — | rare |
| VRD-S001 | Nature’s Ward | Verdant | intervention | 1 | — | common |
| VRD-S002 | Bloomburst | Verdant | intervention | 2 | — | common |
| VRD-S003 | Overgrowth | Verdant | intervention | 2 | — | common |
| VRD-S004 | Bramble Snare | Verdant | intervention | 2 | — | uncommon |
| VRD-S005 | Snapping Vines | Verdant | intervention | 2 | — | uncommon |
| VRD-S006 | Natural Expansion | Verdant | intervention | 2 | — | uncommon |
| VRD-S007 | Wildheart Awakening | Verdant | intervention | 3 | — | uncommon |
| VRD-S008 | Call of the Pack | Verdant | intervention | 3 | — | uncommon |
| VRD-S009 | Roots of the World | Verdant | intervention | 4 | — | uncommon |
| VRD-S010 | Ancient Growth | Verdant | intervention | 4 | — | uncommon |
| VRD-S011 | Overwhelming Numbers | Verdant | intervention | 5 | — | uncommon |
| VRD-R001 | Seed of Ages | Verdant | rite | 3 | — | uncommon |
| VRD-R002 | Rite of Renewal | Verdant | rite | 3 | — | uncommon |
| VRD-R003 | The Great Migration | Verdant | rite | 4 | — | rare |
| VRD-R004 | Worldroot Awakening | Verdant | rite | 6 | — | rare |
| UMB-C001 | Grave Sparrow | Umbral | creature | 1 | 1/1 | common |
| UMB-C002 | Crypt Rat | Umbral | creature | 1 | 1/1 | common |
| UMB-C003 | Wraithblade Raider | Umbral | creature | 2 | 2/2 | common |
| UMB-C004 | Hollowblade | Umbral | creature | 2 | 2/2 | common |
| UMB-C005 | Bonecaller | Umbral | creature | 2 | 2/2 | uncommon |
| UMB-C006 | Doomsayer | Umbral | creature | 2 | 2/2 | uncommon |
| UMB-C007 | Gravebound Acolyte | Umbral | creature | 2 | 1/3 | common |
| UMB-C008 | Carrion Scavenger | Umbral | creature | 3 | 3/3 | uncommon |
| UMB-C009 | Bloodless Knight | Umbral | creature | 3 | 3/2 | common |
| UMB-C010 | Carrion Lord | Umbral | creature | 4 | 3/4 | uncommon |
| UMB-C011 | Ashborn Reaper | Umbral | creature | 4 | 3/3 | uncommon |
| UMB-C012 | Wailing Specter | Umbral | creature | 4 | 3/3 | rare |
| UMB-C013 | Dreadwing | Umbral | creature | 4 | 3/3 | common |
| UMB-C014 | Undying Legionnaire | Umbral | creature | 4 | 4/3 | uncommon |
| UMB-C015 | Crypt Reaper | Umbral | creature | 5 | 4/4 | uncommon |
| UMB-C016 | Blackguard Executioner | Umbral | creature | 6 | 4/5 | rare |
| UMB-C017 | Tomb Colossus | Umbral | creature | 6 | 6/7 | rare |
| UMB-C018 | Charnel Wyrm | Umbral | creature | 6 | 6/6 | rare |
| UMB-C019 | Lord of the Hollow Throne | Umbral | creature | 7 | 5/6 | rare |
| UMB-C020 | Thane of the Last Silence | Umbral | creature | 7 | 7/7 | rare |
| UMB-C021 | The Deathless King | Umbral | creature | 8 | 6/7 | rare |
| UMB-T001 | Catacombs of the Forgotten | Umbral | temple | 3 | — | uncommon |
| UMB-T002 | Bone Altar | Umbral | temple | 3 | — | rare |
| UMB-T003 | Crypt of Echoing Souls | Umbral | temple | 4 | — | rare |
| UMB-T004 | Throne of Bones | Umbral | temple | 5 | — | rare |
| UMB-S001 | Blood Tithe | Umbral | intervention | 1 | — | common |
| UMB-S002 | Siphon Vitality | Umbral | intervention | 2 | — | common |
| UMB-S003 | Dark Harvest | Umbral | intervention | 2 | — | uncommon |
| UMB-S004 | Sudden Reaping | Umbral | intervention | 2 | — | uncommon |
| UMB-S005 | Grave’s Grasp | Umbral | intervention | 2 | — | common |
| UMB-S006 | Withering Curse | Umbral | intervention | 3 | — | common |
| UMB-S007 | Blood Offering | Umbral | intervention | 3 | — | rare |
| UMB-S008 | Hand of Oblivion | Umbral | intervention | 4 | — | uncommon |
| UMB-S009 | Death’s Grasp | Umbral | intervention | 4 | — | uncommon |
| UMB-S010 | Call Beyond Death | Umbral | intervention | 4 | — | rare |
| UMB-S011 | Feast of Souls | Umbral | intervention | 5 | — | rare |
| UMB-R001 | The Hollow Pact | Umbral | rite | 3 | — | rare |
| UMB-R002 | Rite of the Forgotten | Umbral | rite | 3 | — | uncommon |
| UMB-R003 | Rite of the Long Night | Umbral | rite | 4 | — | rare |
| UMB-R004 | March of the Dead | Umbral | rite | 6 | — | rare |
| ARC-C001 | Starlit Acolyte | Arcane | creature | 1 | 1/2 | uncommon |
| ARC-C002 | Mistbound Adept | Arcane | creature | 1 | 1/2 | common |
| ARC-C003 | Crystalwing Familiar | Arcane | creature | 2 | 2/1 | common |
| ARC-C004 | Astral Familiar | Arcane | creature | 2 | 2/2 | common |
| ARC-C005 | Runic Scholar | Arcane | creature | 2 | 1/3 | common |
| ARC-C006 | Void Scribe | Arcane | creature | 2 | 2/3 | uncommon |
| ARC-C007 | Riftwalker | Arcane | creature | 3 | 2/3 | common |
| ARC-C008 | Fatespinner | Arcane | creature | 3 | 2/3 | uncommon |
| ARC-C009 | Runebound Sentinel | Arcane | creature | 3 | 2/5 | uncommon |
| ARC-C010 | Aether Guardian | Arcane | creature | 4 | 2/5 | uncommon |
| ARC-C011 | Astral Seeker | Arcane | creature | 4 | 3/3 | uncommon |
| ARC-C012 | Nebula Weaver | Arcane | creature | 4 | 4/4 | common |
| ARC-C013 | Spellweaver Adept | Arcane | creature | 5 | 3/4 | rare |
| ARC-C014 | Celestial Watcher | Arcane | creature | 6 | 6/6 | uncommon |
| ARC-C015 | Aetherbound Leviathan | Arcane | creature | 6 | 6/7 | uncommon |
| ARC-C016 | Moonlit Sphinx | Arcane | creature | 6 | 4/5 | common |
| ARC-C017 | Templar of the Infinite Archive | Arcane | creature | 7 | 4/6 | rare |
| ARC-C018 | Starweaver Matriarch | Arcane | creature | 7 | 6/7 | rare |
| ARC-C019 | Archon of the Endless Sky | Arcane | creature | 8 | 5/7 | rare |
| ARC-C020 | Echo of Eternity | Arcane | creature | 8 | 7/7 | rare |
| ARC-T001 | Tower of Whispers | Arcane | temple | 3 | — | uncommon |
| ARC-T002 | Conclave Spire | Arcane | temple | 3 | — | rare |
| ARC-T003 | Stellar Nexus | Arcane | temple | 4 | — | rare |
| ARC-T004 | Grand Astral Library | Arcane | temple | 5 | — | rare |
| ARC-S001 | Glimpse Beyond | Arcane | intervention | 1 | — | uncommon |
| ARC-S002 | Refute the Void | Arcane | intervention | 2 | — | common |
| ARC-S003 | Mirror Step | Arcane | intervention | 2 | — | common |
| ARC-S004 | Surge of Insight | Arcane | intervention | 2 | — | common |
| ARC-S005 | Temporal Rift | Arcane | intervention | 2 | — | uncommon |
| ARC-S006 | Phase Shield | Arcane | intervention | 2 | — | uncommon |
| ARC-S007 | Void Catalogue | Arcane | intervention | 2 | — | uncommon |
| ARC-S008 | Arcane Reversal | Arcane | intervention | 3 | — | uncommon |
| ARC-S009 | Temporal Snare | Arcane | intervention | 3 | — | uncommon |
| ARC-S010 | Celestial Wisdom | Arcane | intervention | 5 | — | uncommon |
| ARC-S011 | Conclave Decree | Arcane | intervention | 4 | — | rare |
| ARC-S012 | Dispel the Unseen | Arcane | intervention | 4 | — | rare |
| ARC-S013 | Thought Spiral | Arcane | intervention | 4 | — | rare |
| ARC-R001 | Stellar Convergence | Arcane | rite | 3 | — | rare |
| ARC-R002 | Archive of Ages | Arcane | rite | 3 | — | rare |
| ARC-R003 | The Frozen Moment | Arcane | rite | 6 | — | rare |
| RAD-C001 | Order Squire | Radiant | creature | 1 | 1/2 | common |
| RAD-C002 | Initiate of the Dawn | Radiant | creature | 1 | 1/2 | common |
| RAD-C003 | Shieldbearer | Radiant | creature | 2 | 1/4 | common |
| RAD-C005 | Sunfield Healer | Radiant | creature | 2 | 1/3 | common |
| RAD-C006 | Radiant Cleric | Radiant | creature | 3 | 2/3 | uncommon |
| RAD-C007 | Lightbound Knight | Radiant | creature | 3 | 3/3 | uncommon |
| RAD-C008 | Golden Lion Knight | Radiant | creature | 3 | 2/4 | common |
| RAD-C009 | Dawnlance Cavalier | Radiant | creature | 4 | 4/3 | uncommon |
| RAD-C010 | Aegis Champion | Radiant | creature | 4 | 3/5 | uncommon |
| RAD-C011 | Choir of Light | Radiant | creature | 4 | 3/3 | uncommon |
| RAD-C012 | Dawnshield Paladin | Radiant | creature | 4 | 2/6 | uncommon |
| RAD-C013 | Templar of the Sacred Oath | Radiant | creature | 4 | 2/5 | uncommon |
| RAD-C014 | Radiant Justiciar | Radiant | creature | 5 | 3/5 | uncommon |
| RAD-C015 | Dawnbringer Paladin | Radiant | creature | 5 | 4/4 | rare |
| RAD-C016 | Vanguard of the Order | Radiant | creature | 5 | 4/5 | uncommon |
| RAD-C017 | Guardian of the Seven Gates | Radiant | creature | 6 | 4/7 | uncommon |
| RAD-C018 | Sunward Avenger | Radiant | creature | 6 | 5/6 | rare |
| RAD-C019 | Radiant Colossus | Radiant | creature | 7 | 6/7 | rare |
| RAD-C020 | Sunwing Seraph | Radiant | creature | 7 | 5/6 | rare |
| RAD-C021 | The Eternal Protector | Radiant | creature | 8 | 5/9 | rare |
| RAD-C022 | Lumen, Avatar of Dawn | Radiant | creature | 8 | 7/8 | rare |
| RAD-T001 | Citadel of the Dawn | Radiant | temple | 3 | — | common |
| RAD-T002 | Hall of Oaths | Radiant | temple | 3 | — | rare |
| RAD-T003 | Sanctuary of the Seven Oaths | Radiant | temple | 5 | — | rare |
| RAD-T004 | Cathedral of the First Light | Radiant | temple | 6 | — | rare |
| RAD-S001 | Gentle Restoration | Radiant | intervention | 1 | — | common |
| RAD-S002 | Guardian’s Resolve | Radiant | intervention | 1 | — | common |
| RAD-S003 | Blessing of Light | Radiant | intervention | 1 | — | common |
| RAD-S004 | Righteous Shield | Radiant | intervention | 2 | — | uncommon |
| RAD-S005 | Divine Shelter | Radiant | intervention | 2 | — | common |
| RAD-S006 | Funeral Light | Radiant | intervention | 2 | — | uncommon |
| RAD-S007 | Judgment of Dawn | Radiant | intervention | 3 | — | uncommon |
| RAD-S008 | Rallying Hymn | Radiant | intervention | 3 | — | common |
| RAD-S009 | Sacred Renewal | Radiant | intervention | 3 | — | uncommon |
| RAD-S010 | Radiant Benediction | Radiant | intervention | 4 | — | uncommon |
| RAD-S011 | Unbroken Formation | Radiant | intervention | 4 | — | uncommon |
| RAD-S012 | Last Stand | Radiant | intervention | 5 | — | rare |
| RAD-R001 | Vigil of the Golden Guard | Radiant | rite | 3 | — | uncommon |
| RAD-R002 | Dawnstar Beacon | Radiant | rite | 5 | — | rare |
| RAD-R003 | The Everlasting Sanctuary | Radiant | rite | 6 | — | rare |
| NEU-C001 | Borderland Scout | Colorless | creature | 1 | 1/2 | common |
| NEU-C002 | Wayfarer Guide | Colorless | creature | 2 | 2/3 | common |
| NEU-C003 | Caravan Guard | Colorless | creature | 3 | 2/4 | common |
| NEU-C004 | Wandering Bard | Colorless | creature | 3 | 2/3 | common |
| NEU-C005 | Hedge Knight | Colorless | creature | 4 | 4/4 | common |
| NEU-C006 | Gilded Mercenary | Colorless | creature | 5 | 5/4 | uncommon |
| NEU-C007 | Stone Sentinel | Colorless | creature | 5 | 4/6 | uncommon |
| NEU-C008 | Gilded Champion | Colorless | creature | 6 | 6/7 | uncommon |
| NEU-C009 | Colossus of the Crossroads | Colorless | creature | 7 | 6/7 | rare |
| NEU-T001 | Crossroads Shrine | Colorless | temple | 3 | — | uncommon |
| NEU-T002 | Crossroads Observatory | Colorless | temple | 3 | — | uncommon |
| NEU-T003 | Wayside Inn | Colorless | temple | 3 | — | common |
| NEU-T004 | Mercenary Outpost | Colorless | temple | 4 | — | uncommon |
| NEU-S001 | Roadside Repast | Colorless | intervention | 2 | — | common |
| NEU-S002 | Traveler’s Resolve | Colorless | intervention | 2 | — | common |
| NEU-S003 | Sharpened Steel | Colorless | intervention | 2 | — | common |
| NEU-S004 | Purge the Profane | Colorless | intervention | 3 | — | uncommon |
| NEU-S005 | Scout the Path | Colorless | intervention | 3 | — | common |
| NEU-S006 | Second Wind | Colorless | intervention | 3 | — | uncommon |
| NEU-S007 | Fortunate Bargain | Colorless | intervention | 2 | — | common |
| MUL-EV-C01 | Kaelis, Emberroot Warleader | Ember / Verdant | creature | 6 | 6/6 | rare |
| MUL-EV-C02 | Wildfire Marauder | Ember / Verdant | creature | 4 | 4/3 | uncommon |
| MUL-EV-C03 | Brushfire Elk | Ember / Verdant | creature | 3 | 3/3 | common |
| MUL-EV-T01 | The Burnt Grove | Ember / Verdant | temple | 4 | — | rare |
| MUL-EV-S01 | Burning Thicket | Ember / Verdant | intervention | 3 | — | uncommon |
| MUL-EV-S02 | Wildfire Hunt | Ember / Verdant | intervention | 2 | — | common |
| MUL-EV-S03 | Cinderseed Rite | Ember / Verdant | intervention | 3 | — | uncommon |
| MUL-EV-R01 | Rite of the Flaming Stampede | Ember / Verdant | rite | 5 | — | rare |
| MUL-EU-C01 | Morrigane, the Ashen Toll | Ember / Umbral | creature | 5 | 4/4 | rare |
| MUL-EU-C02 | Cinder Ghoul | Ember / Umbral | creature | 2 | 2/1 | common |
| MUL-EU-C03 | Pyre of the Fallen | Ember / Umbral | creature | 3 | 3/2 | uncommon |
| MUL-EU-T01 | Mausoleum of Embers | Ember / Umbral | temple | 4 | — | rare |
| MUL-EU-S01 | Bloodbrand | Ember / Umbral | intervention | 3 | — | uncommon |
| MUL-EU-S02 | Ashen Sacrament | Ember / Umbral | intervention | 2 | — | uncommon |
| MUL-EU-S03 | Deathspark | Ember / Umbral | intervention | 2 | — | common |
| MUL-EU-R01 | Rite of the Burning Dead | Ember / Umbral | rite | 4 | — | rare |
| MUL-EA-C01 | Vesperion, the Starlit Flame | Ember / Arcane | creature | 5 | 4/4 | rare |
| MUL-EA-C02 | Ember Scholar | Ember / Arcane | creature | 2 | 2/2 | common |
| MUL-EA-C03 | Runeflame Adept | Ember / Arcane | creature | 3 | 2/2 | uncommon |
| MUL-EA-C04 | Spellscorch Wyvern | Ember / Arcane | creature | 4 | 3/3 | uncommon |
| MUL-EA-S01 | Starforged Wand | Ember / Arcane | intervention | 3 | — | uncommon |
| MUL-EA-S02 | Cinder Sigil | Ember / Arcane | intervention | 2 | — | common |
| MUL-EA-S03 | Molten Rebuke | Ember / Arcane | intervention | 3 | — | uncommon |
| MUL-EA-R01 | Runic Conflagration | Ember / Arcane | rite | 4 | — | rare |
| MUL-ER-C01 | Aurelian, the Dawning Flame | Ember / Radiant | creature | 6 | 5/6 | rare |
| MUL-ER-C02 | Sunfire Knight | Ember / Radiant | creature | 4 | 4/3 | uncommon |
| MUL-ER-C03 | Pyrelight Cleric | Ember / Radiant | creature | 2 | 2/2 | common |
| MUL-ER-C04 | Dawnbringer Dragoon | Ember / Radiant | creature | 5 | 4/4 | uncommon |
| MUL-ER-T01 | Sanctum of the Radiant Pyre | Ember / Radiant | temple | 4 | — | rare |
| MUL-ER-S01 | Solarbrand | Ember / Radiant | intervention | 3 | — | uncommon |
| MUL-ER-S02 | Radiant Flare | Ember / Radiant | intervention | 4 | — | uncommon |
| MUL-ER-R01 | Rite of the Vigilant Dawn | Ember / Radiant | rite | 5 | — | rare |
| MUL-VU-C01 | Vessaly, the Rotgarden Matron | Verdant / Umbral | creature | 5 | 4/4 | rare |
| MUL-VU-C02 | The Nightbloom Heart | Verdant / Umbral | creature | 6 | 5/5 | rare |
| MUL-VU-C03 | Rotfarm Cultivator | Verdant / Umbral | creature | 3 | 2/4 | common |
| MUL-VU-C04 | Gravebloom Reaper | Verdant / Umbral | creature | 5 | 4/5 | uncommon |
| MUL-VU-T01 | Cemetery Grove | Verdant / Umbral | temple | 3 | — | uncommon |
| MUL-VU-S01 | Rot Harvest | Verdant / Umbral | intervention | 2 | — | uncommon |
| MUL-VU-S02 | Spore Rot | Verdant / Umbral | intervention | 3 | — | uncommon |
| MUL-VU-R01 | Rite of the Rotgarden | Verdant / Umbral | rite | 4 | — | rare |
| MUL-VA-C01 | Sylphaeris, Grove Archmage | Verdant / Arcane | creature | 6 | 5/6 | rare |
| MUL-VA-C02 | Runesap Dryad | Verdant / Arcane | creature | 2 | 1/3 | common |
| MUL-VA-C03 | Windwise Owl | Verdant / Arcane | creature | 3 | 2/2 | common |
| MUL-VA-C04 | Lorekeeper Treant | Verdant / Arcane | creature | 5 | 3/7 | uncommon |
| MUL-VA-T01 | Arcane Grove | Verdant / Arcane | temple | 4 | — | rare |
| MUL-VA-S01 | Seed of Knowledge | Verdant / Arcane | intervention | 3 | — | uncommon |
| MUL-VA-S02 | Growth Insight | Verdant / Arcane | intervention | 3 | — | uncommon |
| MUL-VA-R01 | Rite of the Living Library | Verdant / Arcane | rite | 3 | — | uncommon |
| MUL-VR-C01 | Aurvane, the Dawnlight Hart | Verdant / Radiant | creature | 5 | 3/5 | rare |
| MUL-VR-C02 | Sunpetal Warden | Verdant / Radiant | creature | 3 | 2/4 | common |
| MUL-VR-C03 | Grovelight Pilgrim | Verdant / Radiant | creature | 4 | 3/5 | uncommon |
| MUL-VR-C04 | Blessed Grovekeeper | Verdant / Radiant | creature | 5 | 3/6 | uncommon |
| MUL-VR-T01 | Sanctuary Grove | Verdant / Radiant | temple | 5 | — | rare |
| MUL-VR-S01 | Bark of Dawn | Verdant / Radiant | intervention | 3 | — | uncommon |
| MUL-VR-S02 | Renewal Chant | Verdant / Radiant | intervention | 4 | — | uncommon |
| MUL-VR-R01 | Rite of the Gilded Grove | Verdant / Radiant | rite | 4 | — | rare |
| MUL-UA-C01 | Morvax, Quill of the Damned | Umbral / Arcane | creature | 6 | 5/5 | rare |
| MUL-UA-C02 | Crypt Scholar | Umbral / Arcane | creature | 2 | 1/3 | common |
| MUL-UA-C03 | Raven of Lost Words | Umbral / Arcane | creature | 3 | 2/2 | common |
| MUL-UA-C04 | Requiem Adept | Umbral / Arcane | creature | 4 | 3/3 | uncommon |
| MUL-UA-T01 | The Unwritten Codex | Umbral / Arcane | temple | 4 | — | rare |
| MUL-UA-S01 | Tome of the Forgotten | Umbral / Arcane | intervention | 3 | — | uncommon |
| MUL-UA-S02 | Shrouded Whispers | Umbral / Arcane | intervention | 3 | — | uncommon |
| MUL-UA-R01 | Rite of Erasure | Umbral / Arcane | rite | 5 | — | rare |
| MUL-UR-C01 | Seraphelle, the Twilight Judge | Umbral / Radiant | creature | 6 | 5/6 | rare |
| MUL-UR-C02 | Penitent Ghoul | Umbral / Radiant | creature | 2 | 2/2 | common |
| MUL-UR-C03 | Custodian of Last Rites | Umbral / Radiant | creature | 3 | 2/4 | common |
| MUL-UR-C04 | Gravechant Prioress | Umbral / Radiant | creature | 5 | 3/5 | uncommon |
| MUL-UR-T01 | Reliquary of the Penitent | Umbral / Radiant | temple | 4 | — | rare |
| MUL-UR-S01 | Vessel of Last Rituals | Umbral / Radiant | intervention | 3 | — | uncommon |
| MUL-UR-S02 | Sanctioned Execution | Umbral / Radiant | intervention | 3 | — | uncommon |
| MUL-UR-R01 | Rite of the Pale Vigil | Umbral / Radiant | rite | 4 | — | rare |
| MUL-AR-C01 | Seraphel, the Warden Star | Arcane / Radiant | creature | 6 | 4/6 | rare |
| MUL-AR-C02 | Ilyara, Concord of Realms | Arcane / Radiant | creature | 7 | 6/6 | rare |
| MUL-AR-C03 | Aegis Acolyte | Arcane / Radiant | creature | 2 | 1/3 | common |
| MUL-AR-C04 | Harmonious Archivist | Arcane / Radiant | creature | 4 | 3/4 | uncommon |
| MUL-AR-T01 | Chancel of the Silver Archive | Arcane / Radiant | temple | 5 | — | rare |
| MUL-AR-S01 | Prism of Dawn | Arcane / Radiant | intervention | 3 | — | uncommon |
| MUL-AR-S02 | Warded Horizon | Arcane / Radiant | intervention | 4 | — | rare |
| MUL-AR-R01 | Rite of the Starlit Vigil | Arcane / Radiant | rite | 4 | — | rare |


## 14. Removed / retired legacy identifiers

All 17 Relics (WAR-R01..03, NAT-R01..03, DEA-R01..03, AST-R01..03,
RAD-R01..03, NEU-R01..02) and every `miracle`-typed card were retired
with the old ID scheme; surviving designs were re-issued under new IDs.
Retired legacy ID prefixes: WAR, NAT, DEA, AST, FLM, WLD, plus the
old MUL-C01..C07 prismatic block (re-issued as MUL-pair cards).
