# Balance Report — Echoes of Eternity (Core Set)

> Generated automatically by `npm run simulate`. Sample: 20 games per deck matchup, 55 matchups = 1100 games, level-3 (Intermediate) AI both sides, deterministic seeds. AI skill levels 1–5 are covered by the AI level report and test suite.

## Environment overview

| Metric | Value | Target |
| --- | --- | --- |
| Total games | 1100 | — |
| Draws | 2 (0.2%) | rare |
| Termination — defeat | 1098 | dominant |
| Termination — deck-out | 0 | rare |
| Termination — turn cap | 2 | rare |
| Termination — stall (infinite loop) | 0 | 0 |
| Average match length | 17.8 turns | 8–14 typical, longer games viable |
| Early victories (< turn 8) | 0.0% | aggro viable |
| Late victories (turn 14+) | 85.1% | control viable |
| First-player advantage | 51.3% | minimize |

## Sovereign win rates (all archetypes pooled)

| Sovereign | Domain | Games | Wins | Win rate | Band (40–60%) |
| --- | --- | --- | --- | --- | --- |
| Aureth, the Ashen Crown | Dominion of Flame | 440 | 212 | 48.2% | OK |
| Sylvara, the Evergrowing | Wilds of the Eternal | 440 | 234 | 53.2% | OK |
| Morvath, the Last Silence | The Umbral Court | 440 | 213 | 48.4% | OK |
| Zephyrion, the Starbound Sage | The Astral Conclave | 440 | 213 | 48.4% | OK |
| Luminara, the Dawnkeeper | The Radiant Order | 440 | 226 | 51.4% | OK |

## Deck (archetype) win rates

| Deck | Sovereign | Archetype | Games | Win rate | Band (45–55%) |
| --- | --- | --- | --- | --- | --- |
| A — Cinder Vanguard | aureth | Aggro | 220 | 45.9% | OK |
| B — Ashen Warhost | aureth | Midrange combat | 220 | 50.5% | OK |
| C — Verdant Swarm | sylvara | Creature swarm | 220 | 54.5% | OK |
| D — Titanwood | sylvara | Growth ramp and titans | 220 | 51.8% | OK |
| E — Umbral Mound | morvath | Sacrifice engine | 220 | 45.5% | OK |
| F — Veil of Silence | morvath | Attrition control | 220 | 51.4% | OK |
| G — Conclave Scribes | zephyrion | Spell tempo | 220 | 48.2% | OK |
| H — Starbound Wardens | zephyrion | Tempo control | 220 | 48.6% | OK |
| I — Dawn Bastion | luminara | Defense and healing | 220 | 47.7% | OK |
| J — Radiant Crusade | luminara | Coordinated knights | 220 | 55.0% | OK |

## Head-to-head Sovereign matchups (win rate of the first-named)

| Matchup | Games | First wins | Second wins | Rate (first) |
| --- | --- | --- | --- | --- |
| Aureth, the Ashen Crown vs Sylvara, the Evergrowing | 80 | 40 | 40 | 50.0% |
| Aureth, the Ashen Crown vs Morvath, the Last Silence | 80 | 49 | 31 | 61.3% |
| Aureth, the Ashen Crown vs Zephyrion, the Starbound Sage | 80 | 40 | 40 | 50.0% |
| Aureth, the Ashen Crown vs Luminara, the Dawnkeeper | 80 | 23 | 57 | 28.8% |
| Sylvara, the Evergrowing vs Morvath, the Last Silence | 80 | 37 | 43 | 46.3% |
| Sylvara, the Evergrowing vs Zephyrion, the Starbound Sage | 80 | 45 | 35 | 56.3% |
| Sylvara, the Evergrowing vs Luminara, the Dawnkeeper | 80 | 52 | 28 | 65.0% |
| Morvath, the Last Silence vs Zephyrion, the Starbound Sage | 80 | 35 | 45 | 43.8% |
| Morvath, the Last Silence vs Luminara, the Dawnkeeper | 80 | 44 | 36 | 55.0% |
| Zephyrion, the Starbound Sage vs Luminara, the Dawnkeeper | 80 | 33 | 47 | 41.3% |

## Card-level attribution (top/bottom by games won when played)

Win-when-played is context-biased (cards are played more in games their deck was going to win anyway); it is reported alongside — never instead of — the matchup data above.

### Strongest performers

| Card | Cost | Games played | Win when played |
| --- | --- | --- | --- |
| Elder Treant (NAT-C11) | 7E | 54 | 77.8% |
| Worldseed Colossus (NAT-C13) | 8E | 48 | 77.1% |
| Funeral Light (RAD-I03) | 2E | 43 | 74.4% |
| Koreth, Avatar of War (WAR-C16) | 8E | 53 | 73.6% |
| Ylva, Avatar of the Wild (NAT-C16) | 7E | 100 | 73.0% |
| Thane of the Last Silence (DEA-C16) | 7E | 130 | 70.8% |
| Alpha of the Wild Pack (NAT-C10) | 5E | 167 | 70.1% |
| Stampede Herald (WLD-C20) | 5E | 110 | 69.1% |
| Rite of Second Death (DEA-RS02) | 5E | 47 | 68.1% |
| Runebound Sentinel (AST-C04) | 3E | 235 | 67.2% |
| Warlord of the Crimson Host (WAR-C14) | 6E | 61 | 67.2% |
| Sunbloom Avatar (NAT-C12) | 6E | 127 | 66.1% |

### Weakest performers

| Judgment of Dawn (RAD-M02) | 3E | 95 | 34.7% |
| Sepulcher Gateway (DEA-T04) | 6E | 79 | 38.0% |
| Bone Altar (DEA-T02) | 3E | 83 | 39.8% |
| Ashfall Salvo (FLM-M07) | 4E | 88 | 39.8% |
| Warfront Recruit (WAR-C01) | 1E | 110 | 41.8% |
| Ashen Herald (WAR-C12) | 2E | 190 | 43.7% |
| Dawnfire Aegis (RAD-R01) | 2E | 73 | 43.8% |
| Stellar Nexus (AST-T04) | 4E | 99 | 44.4% |
| Hall of Echoes (AST-T02) | 5E | 74 | 44.6% |
| Aegis of the Ninth Legion (WAR-R03) | 4E | 58 | 44.8% |
| Conclave Spire (AST-T01) | 3E | 187 | 44.9% |
| Dawnblade Duelist (WAR-C04) | 2E | 211 | 45.0% |

## Known tuning targets

See docs/BALANCE_CHANGELOG.md for every change made with evidence (including the full 2026 identity-rework iteration record). Current focus areas:
- Veil of Silence (F) and Titanwood (D) sit above the band: the attrition and ramp engines are strong under the level-3 heuristic pilot; the designed counterplay (grave hate, Judgment) exists and functions but is low-volume.
- Starbound Wardens (H) sits below the band: the tempo-control archetype is the hardest for the level-3 pilot; the AI-level report shows higher skill levels playing measurably better.
- Pacing (average 19.9 turns, 0% pre-turn-8 wins) and first-player advantage (~61%) are chronic and measured every run; the tested levers (second-player bonus card, 27→25 Health) are documented and rejected in the changelog.

_All 198 cards and 5 Sovereigns are individually covered by the automated test suites; see CARD_COVERAGE.md and SOVEREIGN_COVERAGE.md._
