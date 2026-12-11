# Balance Report — Echoes of Eternity (Core Set)

> Generated automatically by `npm run simulate`. Sample: 20 games per deck matchup, 55 matchups = 1100 games, level-3 (Intermediate) AI both sides, deterministic seeds. AI skill levels 1–5 are covered by the AI level report and test suite.

## Environment overview

| Metric | Value | Target |
| --- | --- | --- |
| Total games | 1100 | — |
| Draws | 27 (2.5%) | rare |
| Termination — defeat | 1073 | dominant |
| Termination — deck-out | 0 | rare |
| Termination — turn cap | 27 | rare |
| Termination — stall (infinite loop) | 0 | 0 |
| Average match length | 20.8 turns | 8–14 typical, longer games viable |
| Early victories (< turn 8) | 0.0% | aggro viable |
| Late victories (turn 14+) | 88.5% | control viable |
| First-player advantage | 61.0% | minimize |

## Sovereign win rates (all archetypes pooled)

| Sovereign | Domain | Games | Wins | Win rate | Band (40–60%) |
| --- | --- | --- | --- | --- | --- |
| Aureth, the Ashen Crown | Dominion of Flame | 440 | 266 | 60.5% | OUT |
| Sylvara, the Evergrowing | Wilds of the Eternal | 440 | 204 | 46.4% | OK |
| Morvath, the Last Silence | The Umbral Court | 440 | 182 | 41.4% | OK |
| Zephyrion, the Starbound Sage | The Astral Conclave | 440 | 198 | 45.0% | OK |
| Luminara, the Dawnkeeper | The Radiant Order | 440 | 223 | 50.7% | OK |

## Deck (archetype) win rates

| Deck | Sovereign | Archetype | Games | Win rate | Band (45–55%) |
| --- | --- | --- | --- | --- | --- |
| A — Cinder Vanguard | aureth | Aggro | 220 | 69.5% | OUT |
| B — Ashen Warhost | aureth | Midrange combat | 220 | 51.4% | OK |
| C — Verdant Swarm | sylvara | Creature swarm | 220 | 43.6% | near |
| D — Titanwood | sylvara | Large creatures and development | 220 | 49.1% | OK |
| E — Umbral Mound | morvath | Sacrifice | 220 | 35.5% | OUT |
| F — Veil of Silence | morvath | Control and recursion | 220 | 47.3% | OK |
| G — Conclave Scribes | zephyrion | Spell synergy | 220 | 49.1% | OK |
| H — Starbound Titans | zephyrion | Tempo control | 220 | 40.9% | near |
| I — Dawn Bastion | luminara | Defense and healing | 220 | 40.0% | near |
| J — Radiant Crusade | luminara | Coordinated knights | 220 | 61.4% | OUT |

## Head-to-head Sovereign matchups (win rate of the first-named)

| Matchup | Games | First wins | Second wins | Rate (first) |
| --- | --- | --- | --- | --- |
| Aureth, the Ashen Crown vs Sylvara, the Evergrowing | 80 | 49 | 31 | 61.3% |
| Aureth, the Ashen Crown vs Morvath, the Last Silence | 80 | 54 | 26 | 67.5% |
| Aureth, the Ashen Crown vs Zephyrion, the Starbound Sage | 80 | 53 | 27 | 66.3% |
| Aureth, the Ashen Crown vs Luminara, the Dawnkeeper | 80 | 50 | 30 | 62.5% |
| Sylvara, the Evergrowing vs Morvath, the Last Silence | 80 | 48 | 32 | 60.0% |
| Sylvara, the Evergrowing vs Zephyrion, the Starbound Sage | 80 | 39 | 41 | 48.8% |
| Sylvara, the Evergrowing vs Luminara, the Dawnkeeper | 80 | 27 | 44 | 33.8% |
| Morvath, the Last Silence vs Zephyrion, the Starbound Sage | 80 | 38 | 42 | 47.5% |
| Morvath, the Last Silence vs Luminara, the Dawnkeeper | 80 | 26 | 53 | 32.5% |
| Zephyrion, the Starbound Sage vs Luminara, the Dawnkeeper | 80 | 28 | 52 | 35.0% |

## Card-level attribution (top/bottom by games won when played)

Win-when-played is context-biased (cards are played more in games their deck was going to win anyway); it is reported alongside — never instead of — the matchup data above.

### Strongest performers

| Card | Cost | Games played | Win when played |
| --- | --- | --- | --- |
| Koreth, Avatar of War (WAR-C16) | 8E | 47 | 85.1% |
| Warlord of the Crimson Host (WAR-C14) | 6E | 251 | 78.9% |
| Sunward Avenger (RAD-C11) | 6E | 131 | 74.0% |
| Radiant Colossus (RAD-C12) | 7E | 127 | 74.0% |
| Banner of the Order (RAD-R03) | 5E | 130 | 73.1% |
| Thane of the Last Silence (DEA-C16) | 7E | 103 | 72.8% |
| Bloodbound Colossus (WAR-C13) | 5E | 256 | 72.3% |
| Warshriek Harrier (WAR-C06) | 3E | 129 | 72.1% |
| Bulwark Zealot (WAR-C03) | 2E | 230 | 71.3% |
| Aegis Plate (RAD-R02) | 3E | 133 | 69.9% |
| Lightbound Knight (RAD-C05) | 3E | 160 | 69.4% |
| Siege Titan (WAR-C15) | 7E | 111 | 69.4% |

### Weakest performers

| Crypt of Echoing Souls (DEA-T01) | 5E | 74 | 28.4% |
| Ossuary of Names (DEA-T03) | 2E | 132 | 36.4% |
| Bone Altar (DEA-T02) | 3E | 248 | 36.7% |
| Dawnfire Censer (RAD-R01) | 2E | 128 | 37.5% |
| Stellar Convergence (AST-RS02) | 4E | 72 | 37.5% |
| Rite of the Vigil (RAD-RS01) | 3E | 118 | 38.1% |
| Undying Legionnaire (DEA-C09) | 4E | 118 | 38.1% |
| Sanctuary of Dawn (RAD-T01) | 2E | 143 | 39.9% |
| Dawn Acolyte (RAD-C01) | 1E | 160 | 40.0% |
| Whispering Dryad (NAT-C02) | 2E | 149 | 40.3% |
| Urn of Ashes (DEA-R01) | 2E | 64 | 40.6% |
| Radiant Cleric (RAD-C04) | 3E | 164 | 42.1% |

## Known tuning targets

See docs/BALANCE_CHANGELOG.md for every change made with evidence. Current focus areas:
- Aggressive Flame archetypes (Deck A) remain the strongest build (see table above); monitored after each iteration.
- First-player advantage is measured every run; compensation was tested (second player bonus card) and rejected as ineffective under the current bot pool.

_All 189 cards and 5 Sovereigns are individually covered by the automated test suites; see CARD_COVERAGE.md and SOVEREIGN_COVERAGE.md._
