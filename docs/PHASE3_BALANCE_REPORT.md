# Phase 3 Balance Report — Echoes of Eternity

> Generated automatically by `npm run simulate`. Sample: 20 games per deck-pair matchup, 325 pairs = 6500 games, level-3 (Intermediate) AI both sides, deterministic seeds. AI skill levels 1–5 are covered by the AI level report and test suite.

## Environment overview

| Metric | Value | Target |
| --- | --- | --- |
| Total games | 6500 | — |
| Draws | 15 (0.2%) | rare |
| Termination — defeat | 6485 | dominant |
| Termination — deck-out | 0 | rare |
| Termination — turn cap | 15 | rare |
| Termination — stall (infinite loop) | 0 | 0 |
| Average match length | 17.9 turns | 8–14 typical, longer games viable |
| Early victories (< turn 8) | 0.0% | aggro viable |
| Late victories (turn 14+) | 77.4% | control viable |
| First-player advantage | 47.2% | minimize |

## Sovereign win rates (all archetypes pooled)

| Sovereign | Domain | Games | Wins | Win rate | Band (40–60%) |
| --- | --- | --- | --- | --- | --- |
| Aureth, the Ashen Crown | Dominion of Flame | 2600 | 1183 | 45.5% | OK |
| Sylvara, the Evergrowing | Wilds of the Eternal | 3120 | 1701 | 54.5% | OK |
| Morvath, the Last Silence | The Umbral Court | 2080 | 1015 | 48.8% | OK |
| Zephyrion, the Starbound Sage | The Astral Conclave | 2080 | 926 | 44.5% | OK |
| Luminara, the Dawnkeeper | The Radiant Order | 3120 | 1660 | 53.2% | OK |

## Deck (archetype) win rates

| Deck | Sovereign | Secondary | Archetype | Games | Win rate | Band (45–55%) |
| --- | --- | --- | --- | --- | --- | --- |
| A — Warpath Vanguard | aureth | — | flame-warpath | 520 | 41.0% | near |
| B — Ashen Forge | aureth | — | flame-forge | 520 | 57.3% | near |
| C — Blood Rites | aureth | — | flame-bloodrites | 520 | 45.2% | OK |
| D — Verdant Swarm | sylvara | — | wilds-swarm | 520 | 40.2% | near |
| E — Titanwood | sylvara | — | wilds-titanwood | 520 | 65.2% | OUT |
| F — Evolution Grove | sylvara | — | wilds-evolution | 520 | 52.1% | OK |
| G — Grave Retribution | morvath | — | umbral-retribution | 520 | 48.3% | OK |
| H — Court of Tithes | morvath | — | umbral-tithes | 520 | 51.2% | OK |
| I — Slow Blight | morvath | — | umbral-blight | 520 | 53.7% | OK |
| J — Starbound Wardens | zephyrion | — | astral-control | 520 | 39.8% | OUT |
| K — Conclave Scribes | zephyrion | — | astral-engine | 520 | 51.3% | OK |
| L — Foreseen Paths | zephyrion | — | astral-prophecy | 520 | 42.1% | near |
| M — Dawn Bastion | luminara | — | radiant-bastion | 520 | 43.8% | near |
| N — Radiant Crusade | luminara | — | radiant-crusade | 520 | 64.4% | OUT |
| O — Radiant Inquisition | luminara | — | radiant-inquisition | 520 | 45.8% | OK |
| X1 — Sacrificial Warfare | aureth | umbral | flame+umbral | 520 | 41.3% | near |
| X2 — Living Fortress | luminara | wilds | wilds+radiant | 520 | 62.7% | OUT |
| X3 — Forbidden Knowledge | zephyrion | umbral | astral+umbral | 520 | 44.8% | near |
| X4 — Calculated Warfare | aureth | astral | flame+astral | 520 | 42.7% | near |
| X5 — Absolute Order | luminara | astral | radiant+astral | 520 | 44.2% | near |
| X6 — Stalking Predators | sylvara | flame | flame+wilds | 520 | 61.0% | OUT |
| X7 — Crusade of Fire | luminara | flame | flame+radiant | 520 | 58.3% | near |
| X8 — Communion | sylvara | astral | wilds+astral | 520 | 44.0% | near |
| X9 — Rot and Renewal | sylvara | umbral | wilds+umbral | 520 | 64.6% | OUT |
| X10 — Last Rites | morvath | radiant | radiant+umbral | 520 | 42.1% | near |

## Single-domain vs dual-domain

| Deck class | Games | Win rate |
| --- | --- | --- |
| Single-domain (15 archetype decks) | 7800 | 49.4% |
| Dual-domain (10 combination decks) | 5200 | 50.6% |

Dual-domain decks trade primary purity (24+ cards) for flexibility; the target is parity within ±3% — flexibility must come with real deckbuilding costs.

## Head-to-head Sovereign matchups (win rate of the first-named)

| Matchup | Games | First wins | Second wins | Rate (first) |
| --- | --- | --- | --- | --- |
| Aureth, the Ashen Crown vs Sylvara, the Evergrowing | 480 | 220 | 260 | 45.8% |
| Aureth, the Ashen Crown vs Morvath, the Last Silence | 280 | 152 | 128 | 54.3% |
| Aureth, the Ashen Crown vs Zephyrion, the Starbound Sage | 260 | 110 | 150 | 42.3% |
| Aureth, the Ashen Crown vs Luminara, the Dawnkeeper | 460 | 177 | 283 | 38.5% |
| Sylvara, the Evergrowing vs Morvath, the Last Silence | 300 | 168 | 132 | 56.0% |
| Sylvara, the Evergrowing vs Zephyrion, the Starbound Sage | 240 | 153 | 87 | 63.8% |
| Sylvara, the Evergrowing vs Luminara, the Dawnkeeper | 380 | 224 | 154 | 58.9% |
| Morvath, the Last Silence vs Zephyrion, the Starbound Sage | 240 | 143 | 97 | 59.6% |
| Morvath, the Last Silence vs Luminara, the Dawnkeeper | 360 | 206 | 154 | 57.2% |
| Zephyrion, the Starbound Sage vs Luminara, the Dawnkeeper | 400 | 128 | 272 | 32.0% |

## Card-level attribution (top/bottom by games won when played)

Win-when-played is context-biased (cards are played more in games their deck was going to win anyway); it is reported alongside — never instead of — the matchup data above.

### Strongest performers

| Card | Cost | Games played | Win when played |
| --- | --- | --- | --- |
| Worldseed Colossus (NAT-C13) | 8E | 114 | 84.2% |
| Thane of the Last Silence (DEA-C16) | 7E | 482 | 79.0% |
| Renewing Rain (WLD-M07) | 3E | 188 | 75.5% |
| Everbloom Sapling (WLD-C21) | 1E | 1202 | 75.5% |
| Elder Treant (NAT-C11) | 7E | 263 | 74.9% |
| Sunbloom Avatar (NAT-C12) | 6E | 165 | 73.3% |
| Worldtree Sanctuary (NAT-T04) | 7E | 141 | 73.0% |
| Chameleon Colossus (WLD-C23) | 5E | 668 | 72.2% |
| Koreth, Avatar of War (WAR-C16) | 8E | 99 | 71.7% |
| Elderfang Bear (NAT-C08) | 4E | 583 | 70.8% |
| Wayfarer Guide (NEU-C01) | 2E | 278 | 69.8% |
| Grovewarden Paladin (HYB-C08) | 4E | 261 | 69.7% |

### Weakest performers

| Bloodfire Ritual (HYB-RS01) | 3E | 129 | 27.9% |
| Warshriek Harrier (WAR-C06) | 3E | 238 | 34.5% |
| Blood Pact Sigil (WAR-RS04) | 2E | 386 | 36.5% |
| Sepulcher Gateway (DEA-T04) | 6E | 354 | 36.7% |
| Judgment of Dawn (RAD-M02) | 3E | 324 | 36.7% |
| Banner of Conquest (WAR-R01) | 1E | 259 | 37.1% |
| Triumph Terrace (FLM-T05) | 4E | 145 | 37.2% |
| The Endless Cycle (AST-RS04) | 5E | 159 | 37.7% |
| Rite of Escalation (WAR-RS01) | 4E | 213 | 38.0% |
| Conclave Decree (AST-I02) | 4E | 318 | 39.9% |
| Fateweaver Loom (AST-T05) | 4E | 400 | 40.3% |
| Phase Shield (AST-I03) | 2E | 393 | 41.7% |

## Known tuning targets

See docs/PHASE3_BALANCE_CHANGELOG.md for the full evidence-based iteration record (12 balance rounds). Current focus areas after the Phase 3 freeze:
- Titanwood (E), Rot and Renewal (X9) and Radiant Crusade (N) sit above the band: ramp, sacrifice-growth and anthem-lifelink engines are the strongest under the level-3 heuristic pilot. The designed counterplay exists (grave hate, Edicts, sweeps, going over walls) and functions, but the level-3 pilot deploys it too sparsely to hold them under 60%.
- Starbound Wardens (J) and Warpath Vanguard (A) sit below the band: pure control and pure aggro are the hardest archetypes for the level-3 pilot (the AI-level report shows higher skill levels playing measurably better).
- No matchup is decided at 0%: the worst remaining pairings sit at 5–10% with playable counterplay lines.

_All 240 cards and 5 Sovereigns are individually covered by the automated test suites; see CARD_COVERAGE.md and SOVEREIGN_COVERAGE.md._
