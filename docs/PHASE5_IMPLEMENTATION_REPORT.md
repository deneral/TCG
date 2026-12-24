# Phase 5 Implementation Report — Sovereign, Deckbuilding & Essence System

> Rules rework executed 2026-12-23. This document records every change made to
> implement the Phase 5 ruleset, the verification results, remaining issues and
> balance observations. The Phase 4 report (Echo identities, multicolor
> deckbuilding, Ascendant Powers) describes the *previous* system and is kept
> as history; wherever the two conflict, **this document is authoritative**.

## 1. Rules implemented (definitive replacements)

### 1.1 Deck structure
- Decks are exactly **39 main-deck cards + 1 Sovereign** (40 total, `CFG.deckSize = 39`).
- Maximum **3 copies** per card in the main deck (1 for legendaries) — unchanged.
- The Sovereign is selected separately; it does not count toward the 39 cards or
  the copy limits, and **cannot appear in its owner's main deck** (validation
  error + deckbuilder block + predefined-deck invariant).
- The removed Phase-4 rules: Neutral card maximum (16) and the domain-card
  minimum (24). There are no quantity restrictions beyond the 39/3/1 rules.

### 1.2 Sovereign system
- The predefined Sovereign roster (Aureth, Sylvara, Morvath, Zephyrion, Luminara
  — `cards/sovereigns.ts`, `SovereignDef`, passives and Ascendant Powers) is
  **removed entirely**. Any creature card may be selected as a Sovereign
  (`SOVEREIGN_CANDIDATES`, `isSovereignCandidate`).
- Each player's Sovereign lives in a dedicated **command zone**
  (`PlayerState.sovereign: SovereignState { cardId, uid, exhausted, usedThisTurn }`).
  It is never a battlefield permanent (reserved uids 100/200, structurally
  outside every battlefield enumeration).
- **Static/passive effects are permanently active**: `eff()` applies the
  Sovereign card's `static` spec to its controller's matching creatures (e.g.
  Alpha of the Wild Pack as Sovereign gives all your Beasts +1/+1; the
  battlefield "other creatures" self-exclusion does not apply because the
  Sovereign is not on the battlefield).
- **Activated abilities are usable as though the creature were on the
  battlefield**: normal Essence costs, timing (`creation`/`any`), targeting,
  ward surcharges, once-per-turn tracking (on `sovereign.usedThisTurn`) and
  exhaustion costs (exhausting the Sovereign until the next turn start). They
  go on the **stack** as `kind: 'ability'` items with `fromSovereign: true`,
  pass priority to the opponent and are counterable/responsive like any
  ability. Sovereign abilities cannot be activated by the opposing player, and
  sacrifice-cost abilities are rejected from the Sovereign zone (Sovereigns
  cannot be sacrificed).
- **Immunity**: Sovereigns cannot attack, block, be sacrificed, destroyed,
  exiled, damaged (as creatures), targeted or otherwise affected by ordinary
  battlefield interactions — structurally, because every battlefield
  interaction (targeting, destruction, bounce, exile, combat, damage to
  permanents) operates on `battlefield` perms, and the Sovereign never enters
  it. Player Health (27) remains damageable by burn spells and combat — that
  is the win condition, not a battlefield interaction with the Sovereign card.
- **Battlefield-dependent triggers do not fire** from the Sovereign zone
  (summoned/died/attacked/…). Cards explicitly designed to function from the
  Sovereign zone mark triggers with `sovereignZone: true`; the engine fires
  those from the command zone (data-driven extension point, covered by tests
  via registry patching). No core-set card currently declares it.
- The old Sovereign passives and the `power` action / Ascendant Power
  resolution / `powerIsUseful` heuristics are removed. `PlayerStats.powers`
  became `sovereignAbilities`.

### 1.3 Color identity & deckbuilding
- The five colors are retained: **Flame, Wilds, Umbral, Astral, Radiant**
  (`colors.ts`, formerly the Echo-identity module `echo.ts`; `EchoId` → `ColorId`).
- A card's colors: declared `colors` array (multicolor) or derived from its
  domain; Neutral cards are **colorless**.
- **A Sovereign's colors determine the deck's permitted colors**: a card is
  legal when it shares **at least one** color with the Sovereign (partial
  matching), or when it is colorless. A colorless (Neutral) Sovereign permits
  only Neutral cards — legal but not constructible to 39 with the current pool
  (9 Neutral cards × 3 = 27 < 39); the deckbuilder says so explicitly.
- Seven **prismatic multicolor legendary creatures** were added
  (`cards/multicolor.ts`, `MUL-C01`–`MUL-C07`) as the designed Sovereigns of
  the seven multicolor decks — Vesperion (Flame/Astral), Morrigane
  (Umbral/Flame), Aurvane (Wilds/Radiant), Vessaly (Umbral/Wilds), Seraphel
  (Astral/Radiant), The Nightbloom Heart (Wilds/Umbral/Radiant) and Ilyara
  (all five). Each carries a Sovereign-scale activated ability. They are also
  ordinary pool cards (legal in any deck sharing a color).
- The five mono-color archetypes are now led by the five legendary Avatars
  (Koreth, Ylva, Thane of the Last Silence, Echo of Eternity, Lumen), each of
  which gained a designed activated ability (usable from the Sovereign zone
  and, when drawn as a creature, from the battlefield).
- Deckbuilder filtering, validation, saved decks, predefined decks (17 total:
  10 mono + 7 multicolor, each exactly 39 cards, Sovereign excluded from the
  list) and AI deck construction (the simulation and property decks) all use
  the single authoritative `validateDeck` / `cardLegalForSovereign`.

### 1.4 Essence economy
- **Echoes are completely removed**: no Echo resource, generation, storage,
  spending, costs, UI, stats, triggers (`echoGained`), or the universal
  Fallen Presence / Sovereign Strike rules. The `Effect` vocabulary no longer
  contains `echo`; `ActivatedSpec`/`TriggerSpec` have no Echo costs;
  `PlayerState`/`PlayerStats`/`GameAction`/`StackItem` carry no Echo fields.
- **Essence is the only resource** and is colorless. All card costs and
  ability costs are Essence.
- Maximum Essence follows the player's **own turn number** on a fast curve:
  turn 1 → 1, 2 → 2, 3 → 3, then +2 per own turn — 4 → 5, 5 → 7, 6 → 9,
  7 → 11, 8+ → **12** (hard cap). Games converge quickly at the top of the curve.
  `maxEssenceForTurn()` in `constants.ts` (data-driven table `ESSENCE_CURVE`).
- At the beginning of each player's turn their available Essence **refreshes
  fully** to their current maximum; **unspent Essence does not carry over**.
  Both players progress **independently** (the pre-turn-0 state keeps
  `CFG.startingEssence = 1` so the non-starting player can respond with cheap
  Miracles on turn one — unchanged behavior).
- The Phase-1 "Latecomer's Advantage" second-player Essence bonus was removed:
  it directly contradicts the exact per-player progression table. See §5 for
  the measured first-player advantage.
- Temporary Essence (`temp` gains, fading at Dawn) is preserved as an existing
  card mechanic.

### 1.5 Card redesigns (19 Echo-affected cards, redesigned — not blanket-converted)
| Card | Old | New |
| --- | --- | --- |
| WAR-C12 Ashen Herald | died → 1 Echo | died → 1 damage to the opposing Sovereign |
| WAR-RS04 Blood Pact Sigil | combat kill → sac + 2 Echoes | combat kill → sac + 2 damage to the opposing Sovereign |
| AST-C03 Astral Familiar | summoned → 1 Echo | summoned → 1 temporary Essence (attunement) |
| AST-C04 Runbound Sentinel | blocks → 1 Echo (1/turn) | blocks → gains Ward 1 until Dawn (1/turn) |
| AST-C09 Constellation Serpent | Echo gained → +1/+1 | Miracle cast → +1/+1 permanently (miracle-matters) |
| AST-C12 Echo of Eternity (avatar) | Dawn → 1 Echo | Dawn → heal 1; + new Astral Insight Sovereign ability (3: draw) |
| AST-C13 Fatespinner | summoned → 1 Echo | summoned → draw a card (kept Creation temp Essence) |
| AST-C15 Starweaver Matriarch | summoned → 2 Echoes | summoned → draw + 1 temporary Essence |
| AST-C16 Arcane Titan | summoned → draw + 1 Echo | summoned → draw + 1 temporary Essence |
| AST-T02 Hall of Echoes | Creation → 1 Echo | Creation → 1 temporary Essence |
| AST-RS02 Stellar Convergence | draw + 2 Echoes | draw + 2 temporary Essence |
| DEA-C01 Grave Sparrow | summoned → 1 Echo | died → draw a card (cantrip body) |
| DEA-C12 Charnel Wyrm | combat kill → 2 Echoes | combat kill → +2/+2 permanently (grow engine) |
| DEA-C14 Ashborn Reaper | died → 1 Echo | died → return a ≤2-cost creature from discard to hand |
| DEA-T02 temple offering | sac → 2 Echoes | sac → draw + heal 1 |
| DEA-R03 Soul Chain | combat kill → 1 Echo | combat kill → Soul Chain gains +1 Attack permanently |
| DEA-M04 Dark Harvest | sac → 2 Echoes + draw | sac → draw 2 |
| UMB-I05 Blood Tithe | sac → 2 Echoes + 2 damage | sac → 3 damage to the opposing Sovereign |
| UMB-C18 Wraithblade Raider | died → 1 Echo | died → 1 damage to the opposing Sovereign |
| UMB-C20 Gravewrought Behemoth | 3 Essence + 3 Echoes, 6/5 | 5 Essence, 6/5 |
| UMB-M06 Soul Reave | 2 Essence + 2 Echoes destroy | 4 Essence destroy |
| DEA-C02 Gravebound Acolyte | died, pay 1 Echo → return | died → return (free) |

### 1.6 Architecture & data changes
- `src/lib/game/echo.ts` → **`src/lib/game/colors.ts`** (color metadata,
  `colorsOfCard`, `colorsOfSovereign`, matching, labels).
- `src/lib/game/cards/sovereigns.ts` **deleted**; `src/lib/game/cards/multicolor.ts`
  added; registry exports `SOVEREIGN_CANDIDATES` / `isSovereignCandidate`
  instead of `SOVEREIGNS` / `SOVEREIGN_MAP` / `DOMAIN_OF_SOVEREIGN`.
- `core.ts`: sovereign helpers (`sovereignOf`, `sovereignDefOf`), Sovereign
  statics in `eff()`, `fireEvent` extended with the `sovereignZone` path,
  Echo machinery removed.
- `engine.ts`: `doActivate` resolves sources from the battlefield **or** the
  Sovereign zone; `doPower` removed; `beginTurn` implements the Essence table
  and Sovereign per-turn resets; `createGame` validates creature Sovereigns.
- `legality.ts` / `decks.ts`: `abilityOptions` includes Sovereign abilities;
  `validateDeck(cardIds, sovereignCardId)` with partial color matching, 39-card
  rule, Sovereign-in-deck detection and explanatory messages.
- `storage.ts`: Phase 5 migration (below).
- UI: SovereignDisplay (creature Sovereign, colors, no Echo gems/power button),
  ActionBar (Sovereign abilities shown with ★ and ◆ costs), GameTable
  (sovereign details modal, no power dispatch), DeckbuilderScreen (creature
  Sovereign picker + color legality), DeckViews, MatchReport, PlayScreen
  (multicolor decks playable by the AI), catalog (color filter), lab (new
  metrics), layout metadata and menu taglines.
- AI: `bot.ts` gains `botSovereignAbility` (usefulness heuristics + targeting);
  `profiles.ts` `legalPriorityOptions` enumerates Sovereign abilities (levels
  1–5 see them); scoring functions rebalanced for Essence; a targeted-spell
  guard (`withTarget`) fixed a bot stall class (see §4).
- Docs/tutorials/labels: README rules reference rewritten for Phase 5;
  play-screen rules line ("39 cards + 1 Sovereign · hand 5 · Health 27 ·
  Essence 1→12 over your own turns"); catalog subtitle; report tables.

### 1.7 Saved-deck migration (no silent deletion)
- Old saves carry `sovereign: 'aureth'`-style roster ids and (Phase 4)
  `identities` arrays. `parseDecks` now: keeps the card list **card-for-card**;
  maps legacy roster ids to domain flagship creatures (`LEGACY_SOVEREIGN_FALLBACK`:
  aureth→Koreth/WAR-C16, sylvara→Ylva/NAT-C16, morvath→Thane/DEA-C16,
  zephyrion→Echo of Eternity/AST-C12, luminara→Lumen/RAD-C16) and flags the
  deck `migrated: true`; drops the `identities` field; skips undecodable
  decks only when the Sovereign is neither a creature nor legacy.
- Old 40-card lists and off-color cards stay in the deck; `validateDeck`
  explains exactly what is wrong ("Deck must contain exactly 39 cards (has 40)",
  "X (Wilds) shares no color with Koreth, Avatar of War (Flame) — remove it or
  choose a matching Sovereign"). The deckbuilder and deck list surface these
  explanations ("needs review"), verified in the browser.
- `customToTestDeck` passes the migrated note into the deck description.

## 2. Verification results

### 2.1 Test suite — **377/377 passing** (19 files)
Run: `npm test` (vitest). Suites and what they verify:

| Suite | Tests | Coverage |
| --- | --- | --- |
| `cards.auto.test.ts` (per-card harness) | 207 | every registered card (incl. 7 new multicolor) — play/resolution oracle, rejections, triggers, activated abilities (now also on creatures) |
| `engine.test.ts` | 28 | phases, **new Essence table** (exact spot checks + integration), deck rules (39/3/1/sovereign-not-in-deck/off-color), stack & priority, combat, **Sovereign-zone abilities** (cost, once/turn, ownership, resolution, exhaustion reset), defeat, determinism, AI termination |
| `sovereignRules.test.ts` (**new**) | 21 | every creature eligible as Sovereign (all 103 × createGame smoke), non-creature rejected; Sovereign statics active; battlefield triggers silent from the zone; `sovereignZone` flag fires; abilities enumerated/paid/once-per-turn/ownership/targeting (creature or Sovereign); immunity (all target specs, combat, removal, damage); single-color / multicolor / partial / colorless legality; Neutral-Sovereign pool math; 17 predefined decks validate; Echo removal (cards, effects, state keys, stats, removed action); AI compatibility (bot proposes sovereign abilities, legal options enumerate them, full games terminate, abilities actually used) |
| `sovereigns.auto.test.ts` (rewritten) | 6 | per-Sovereign auto-discovery: every ability-bearing creature uses each ability from the zone; static-bearing creatures; avatar+prismatic matchup matrix (both seats); multicolor decks use their abilities |
| `content.test.ts` | 8 | registry validation, domain viability, unique ability names, multicolor color declarations |
| `deckStats.test.ts` | 3 | 39-card curve/type accounting across all 17 decks |
| `interactions.test.ts` | 14 | damage/death chains, statics, ward, counters, sacrifice/recursion, **Sovereign statics/zone interactions**, color legality in real decks |
| `seats.test.ts` | 6 | player-seat symmetry incl. Sovereign ability from either seat |
| `property.test.ts` | 3 | 60 seeded random legal games with **all invariants** (now genuinely played to termination — see §4), fuzzed illegal actions, determinism |
| `balance.test.ts` | 4 | 1,100-game aggregate bands (win rate 25–75%, first-player 35–65%, zero stalls) |
| `ai.test.ts` | 11 | five AI levels produce legal actions incl. Sovereign abilities; ladder separation; determinism |
| `regression.test.ts`, `stress.test.ts`, `sims.test.ts`, `storage.test.ts`, `lore.test.ts`, `combatArrows.test.ts`, design suites | 76 | historical regressions (ported to Phase 5 expectations), marathons, sims, **migration unit tests** (legacy→flagship mapping, no deletion), lore integrity for multicolor cards |

Baseline before the rework: 391 tests / 20 files, all passing. Net −14 tests:
the removed Echo-economy and roster-Sovereign suites (Echo caps, Fallen
Presence, Ascendant Powers, 5-Sovereign passive/power profiles, Echo identity
math) were replaced by the Phase 5 suites above. **No test was deleted to
force a pass** — the old suites' subject matter no longer exists; their
invariants were ported to the new rules (e.g. Essence caps → Essence table,
power cost/timing → Sovereign ability cost/timing) and the property suite was
strengthened (it now plays games to completion instead of stopping early).

### 2.2 Static checks
- `npx tsc --noEmit` — clean (src, tests, scripts).
- `npx eslint` — clean, zero errors/warnings.
- `npm run build` — production build succeeds (6 static routes).

### 2.3 Simulations (deterministic, level-3 AI)
- `npm run quick` (330 games): avg 23.2 turns, first-player 56.6%, 0 stalls, 0 turn-cap failures.
- `npm run simulate` (GAMES=12 → **1,836 games**, 17-deck matrix): 0 stalls,
  7 draws, 7 turn-cap; average 22.4 turns; first-player advantage **57.7%**.
- `npm run report:ai`: ladder intact — Lv5 beats Lv1 100%, Lv5 beats Lv3 75%.
- `npm run simulate:multi` (784 games): multicolor pooled win rate 42.9% vs
  mono 57.1% — the added flexibility is not a structural advantage.
- `npm run report:coverage`: 205 cards, per-card scenario coverage green;
  103 Sovereign-eligible creatures, 12 with Sovereign-zone abilities, 1 with a static.

### 2.4 Browser verification (dev server, 1440×900)
Verified by accessibility-tree inspection plus screenshots
(`download/shots/`):
1. **Main menu** — new tagline ("One resource — Essence. One commander —
   your Sovereign."), 205 cards.
2. **Play screen** — all 17 decks selectable, "39 + Sovereign" chips, rules
   line "39 cards + 1 Sovereign · hand 5 · Health 27 · Essence 1→12 over your
   own turns"; multicolor decks available as AI opponents.
3. **Match** — game starts, Sovereign plaques show creature names/colors,
   Essence 2/2 on turn 3; the Sovereign ability button (★ Koreth, Avatar of
   War: Ashen Onslaught (2◆)) appears exactly when affordable; activating it
   opens the response window and resolves through the stack (opponent
   26/27 after resolution).
4. **Deckbuilder step 1** — "Choose a Sovereign": searchable creature grid
   with color labels, "has Sovereign abilities" hints and "Colorless —
   Neutral cards only" warnings.
5. **Deckbuilder step 2** — Vesperion selected: permitted colors "Flame /
   Astral (any card sharing at least one color) + Neutral", Starfire ability
   documented, 87-card legal pool, count bar "1 / 39".
6. **Legacy save migration** — a pre-Phase-5 deck (`sovereign: 'aureth'`,
   40-card-era lists) loads migrated to Koreth with the note "(migrated from
   a previous rules version — review it)", "needs review" chip, all cards
   still present, off-color cards flagged with the full explanation.
7. **Catalog** — color filter (five colors), 205 cards, updated subtitle.
8. **Lab** — loads with the new Sovereign-columns; no console errors.

## 3. Compatibility decisions (explicit)
- **Player Health remains 27** (`CFG.startingHealth`); the Sovereign creature's
  printed stats do not change the player's Health.
- **Combat damage and burn spells still damage the opposing Sovereign (the
  player)**: this is the game's win condition. The Sovereign *card* in the
  command zone is immune; the player presence is not. "Sovereigns cannot be
  damaged/targeted" was interpreted as creature-level battlefield
  interactions, consistently with the combat system the rules ask to preserve.
- **Sovereign exhaustion** follows the existing battlefield-exhaustion cadence
  (resets at every turn start, both players' Sovereigns, mirroring the
  battlefield reset).
- **Timing of Sovereign abilities** follows each ability's `timing`
  (`creation` = own Creation only, `any` = any window), exactly like the same
  ability on a battlefield creature.
- The **prismatic Sovereigns are ordinary cards too** — any deck sharing a
  color may include them; only the deck's own Sovereign is excluded.
- **Neutral Sovereign decks** are legal-but-unbuildable in the current pool;
  the UI explains this instead of hiding the option (the rule text does not
  forbid colorless Sovereigns).

## 4. Regressions found & fixed during verification
1. **Bot stall (critical)** — the heuristic bot's "draw" branch proposed
   Dark Harvest (a *targeted* sacrifice Miracle) with no target whenever the
   hand was nearly empty; the engine rejected it forever and the simulation's
   stall guard ended the game (10 stalls per 1,836 games, all involving deck
   Q). Fixed with a `withTarget` guard (targeted spells are proposed with a
   legal target or not at all). Re-verified: **0 stalls** across the full
   matrix.
2. **Property-suite vacuity (pre-existing, strengthened)** — the random-games
   loop used `inPlace` applyAction, whose success/failure both return the same
   reference, so every game "ended" after one iteration and the final
   assertion passed vacuously. Now runs in cloned mode with termination
   assertions (`winner !== null`, `turn ≤ 60`); 60 real games per run.
3. **`randomDeck` could pick a colorless Sovereign** whose legal pool (27
   cards max) can never reach 39 → infinite loop in test setup. Fixed by
   filtering to colored Sovereigns with a guard and retry fallback.
4. **Bot never used Vesperion's Starfire**: the sovereign-ability usefulness
   switch had no case for creature-damage effects, so K's ability was never
   activated (0.00/game). Fixed (`case 'damage'`), re-measured at 0.94/game.
5. **Card 205-count / deck-list parity**: predefined decks re-derived to
   exactly 39 with Sovereign exclusion; per-deck copy-limit invariants kept.
6. Cosmetic: balance report duplicated avatar rows (two decks per avatar);
   deduped.

## 5. Balance concerns (measured, not yet acted on)
The Phase 5 rules were implemented as specified; these observations are
tuning input for a future balance pass, not regressions:
- **Game length**: average 22.4 turns (previously ~19.9), 94.6% of wins after
  turn 14, **0 wins before turn 8**. The slower Essence curve (5 Essence at
  turn 11 vs 10 before) delays every deck's power turns; aggro as an archetype
  has effectively vanished under the level-3 pilot. If fast games are desired,
  the natural lever is an earlier curve step (the table is data).
- **First-player advantage ~57.7%** (was ~61% with the Phase-4 latecomer bonus,
  ~50% with it): removing the second-player Essence bonus (required by the
  exact independent progression) re-opened part of the gap; the slower curve
  partially compensates. Options if it drifts: the old bonus as an explicit
  rule change, or a second-player draw/card lever.
- **Sovereign win-rate spread** (1,836 games, pooled): Koreth 58.6%,
  Echo of Eternity 54.6%, Lumen 55.6%, Thane 47.9%, Ilyara 54.6% — inside the
  wide band; **Ylva 37.7%, Seraphel 33.8%, Nightbloom Heart 38.9%** are below.
  Deck-level: J 62.5% / A 61.6% / H 60.2% high; C 31.5%, O 33.8% low. The
  Wilds value engines (Call of the Wild is 3-for-a-1/1) and the prismatic
  defensive Sovereigns underperform; note the level-3 pilot under-values
  defensive abilities by design (see the AI level report).
- **Multicolor vs mono**: 42.9% pooled — flexible mana-equivalents are not
  dominant; partial color matching is safe.
- **Sovereign ability usage** (level-3 pilot): 0.1–1.2 activations per game
  for the prismatic Sovereigns (M/O/P ≈ 1.2, K ≈ 0.9, L ≈ 0.1 — Ashen Tithe
  needs sacrificial fodder, which the bot holds back). Present in every
  matchup, never oppressive; higher skill levels should leverage them more
  (the usefulness heuristics are conservative).

## 6. Remaining issues & follow-ups
- The tutorial/rules copy inside the UI is minimal (the README quick
  reference is the canonical rules text); a dedicated "How to play" screen
  was never present, so the label/tagline updates + README constitute the
  tutorial update for this phase.
- `docs/` historical reports (Phase 1–4, BALANCE_CHANGELOG) describe retired
  systems; they are kept as history and marked superseded by this report
  where relevant.
- A future content pass could add multicolor non-legendary cards (the
  partial-matching rule is fully implemented but only 7 multicolor cards
  exist), and more `sovereignZone: true` triggers if designed.
- The colorless-Sovereign deck (Neutral-only) remains unbuildable until the
  Neutral pool triples in size; the UI communicates this today.

## 7. How to reproduce the verification
```bash
npm ci
npm test                 # 377 tests, 19 files
npx tsc --noEmit         # clean
npx eslint               # clean
npm run build            # production build
GAMES=12 npm run simulate        # 1,836-game balance matrix → docs/BALANCE_REPORT.md
npm run report:ai               # AI ladder → docs/AI_LEVELS.md
npm run report:coverage         # card + Sovereign coverage → docs/
GAMES=8 npm run simulate:multi  # multicolor balance → docs/BALANCE_MULTICOLOR.md
npm run dev              # browser verification (see §2.4)
```
