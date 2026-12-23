# Balance Report — Echoes of Eternity (Core Set, Phase 5)

> Generated automatically by `npm run simulate`. Sample: 12 games per deck matchup across the 17 Sovereign-led decks, 1836 games total, level-3 (Intermediate) AI both sides, deterministic seeds. AI skill levels 1–5 are covered by the AI level report and test suite.

## Environment overview

| Metric | Value | Target |
| --- | --- | --- |
| Total games | 1836 | — |
| Draws | 7 (0.4%) | rare |
| Termination — defeat | 1829 | dominant |
| Termination — deck-out | 0 | rare |
| Termination — turn cap | 7 | rare |
| Termination — stall (infinite loop) | 0 | 0 |
| Average match length | 22.4 turns | 8–14 typical, longer games viable |
| Early victories (< turn 8) | 0.0% | aggro viable |
| Late victories (turn 14+) | 94.6% | control viable |
| First-player advantage | 57.7% | minimize |

## Sovereign win rates (all archetypes pooled)

| Sovereign | Colors | Games | Wins | Win rate | Band (40–60%) |
| --- | --- | --- | --- | --- | --- |
| Koreth, Avatar of War | Flame | 432 | 253 | 58.6% | OK |
| Ylva, Avatar of the Wild | Wilds | 432 | 163 | 37.7% | OUT |
| Thane of the Last Silence | Umbral | 432 | 205 | 47.5% | OK |
| Echo of Eternity | Astral | 432 | 236 | 54.6% | OK |
| Lumen, Avatar of Dawn | Radiant | 432 | 240 | 55.6% | OK |
| Vesperion, the Starlit Flame | Flame / Astral | 216 | 125 | 57.9% | OK |
| Morrigane, the Ashen Toll | Umbral / Flame | 216 | 123 | 56.9% | OK |
| Aurvane, the Dawnlight Hart | Wilds / Radiant | 216 | 115 | 53.2% | OK |
| Vessaly, the Rotgarden Matron | Umbral / Wilds | 216 | 94 | 43.5% | OK |
| Seraphel, the Warden Star | Astral / Radiant | 216 | 73 | 33.8% | OUT |
| The Nightbloom Heart | Wilds / Umbral / Radiant | 216 | 84 | 38.9% | OUT |
| Ilyara, Concord of Realms | Flame / Wilds / Umbral / Astral / Radiant | 216 | 118 | 54.6% | OK |

## Deck (archetype) win rates

| Deck | Sovereign | Archetype | Games | Win rate | Band (45–55%) |
| --- | --- | --- | --- | --- | --- |
| A — Cinder Vanguard | WAR-C16 | Aggro | 216 | 61.6% | OUT |
| B — Ashen Warhost | WAR-C16 | Midrange combat | 216 | 55.6% | near |
| C — Verdant Swarm | NAT-C16 | Creature swarm | 216 | 31.5% | OUT |
| D — Titanwood | NAT-C16 | Growth ramp and titans | 216 | 44.0% | near |
| E — Umbral Mound | DEA-C16 | Sacrifice engine | 216 | 42.1% | near |
| F — Veil of Silence | DEA-C16 | Attrition control | 216 | 52.8% | OK |
| G — Conclave Scribes | AST-C12 | Spell tempo | 216 | 49.1% | OK |
| H — Starbound Wardens | AST-C12 | Tempo control | 216 | 60.2% | OUT |
| I — Dawn Bastion | RAD-C16 | Defense and healing | 216 | 48.6% | OK |
| J — Radiant Crusade | RAD-C16 | Coordinated knights | 216 | 62.5% | OUT |
| K — Starlit Legion | MUL-C01 | Flame aggression + Astral interaction | 216 | 57.9% | near |
| L — Ashen Toll | MUL-C02 | Flame pressure + Umbral sacrifice | 216 | 56.9% | near |
| M — Dawnlight Grove | MUL-C03 | Radiant protection + Wilds development | 216 | 53.2% | OK |
| N — Rotgarden | MUL-C04 | Umbral recursion + Wilds generation | 216 | 43.5% | near |
| O — Astral Bastion | MUL-C05 | Astral control + Radiant protection | 216 | 33.8% | OUT |
| P — Nightbloom Communion | MUL-C06 | Three-identity value engine | 216 | 38.9% | OUT |
| Q — Concord of Realms | MUL-C07 | Five-identity harmony | 216 | 54.6% | OK |

## Head-to-head Sovereign matchups (win rate of the first-named)

| Matchup | Games | First wins | Second wins | Rate (first) |
| --- | --- | --- | --- | --- |
| Koreth, Avatar of War vs Koreth, Avatar of War | 36 | 18 | 18 | 50.0% |
| Koreth, Avatar of War vs Ylva, Avatar of the Wild | 48 | 33 | 15 | 68.8% |
| Koreth, Avatar of War vs Ylva, Avatar of the Wild | 48 | 33 | 15 | 68.8% |
| Koreth, Avatar of War vs Thane of the Last Silence | 48 | 34 | 14 | 70.8% |
| Koreth, Avatar of War vs Thane of the Last Silence | 48 | 34 | 14 | 70.8% |
| Koreth, Avatar of War vs Echo of Eternity | 48 | 30 | 18 | 62.5% |
| Koreth, Avatar of War vs Echo of Eternity | 48 | 30 | 18 | 62.5% |
| Koreth, Avatar of War vs Lumen, Avatar of Dawn | 48 | 29 | 19 | 60.4% |
| Koreth, Avatar of War vs Lumen, Avatar of Dawn | 48 | 29 | 19 | 60.4% |
| Koreth, Avatar of War vs Vesperion, the Starlit Flame | 24 | 8 | 16 | 33.3% |
| Koreth, Avatar of War vs Morrigane, the Ashen Toll | 24 | 11 | 13 | 45.8% |
| Koreth, Avatar of War vs Aurvane, the Dawnlight Hart | 24 | 13 | 11 | 54.2% |
| Koreth, Avatar of War vs Vessaly, the Rotgarden Matron | 24 | 15 | 9 | 62.5% |
| Koreth, Avatar of War vs Seraphel, the Warden Star | 24 | 17 | 7 | 70.8% |
| Koreth, Avatar of War vs The Nightbloom Heart | 24 | 15 | 9 | 62.5% |
| Koreth, Avatar of War vs Ilyara, Concord of Realms | 24 | 12 | 12 | 50.0% |
| Koreth, Avatar of War vs Ylva, Avatar of the Wild | 48 | 33 | 15 | 68.8% |
| Koreth, Avatar of War vs Ylva, Avatar of the Wild | 48 | 33 | 15 | 68.8% |
| Koreth, Avatar of War vs Thane of the Last Silence | 48 | 34 | 14 | 70.8% |
| Koreth, Avatar of War vs Thane of the Last Silence | 48 | 34 | 14 | 70.8% |
| Koreth, Avatar of War vs Echo of Eternity | 48 | 30 | 18 | 62.5% |
| Koreth, Avatar of War vs Echo of Eternity | 48 | 30 | 18 | 62.5% |
| Koreth, Avatar of War vs Lumen, Avatar of Dawn | 48 | 29 | 19 | 60.4% |
| Koreth, Avatar of War vs Lumen, Avatar of Dawn | 48 | 29 | 19 | 60.4% |
| Koreth, Avatar of War vs Vesperion, the Starlit Flame | 24 | 8 | 16 | 33.3% |
| Koreth, Avatar of War vs Morrigane, the Ashen Toll | 24 | 11 | 13 | 45.8% |
| Koreth, Avatar of War vs Aurvane, the Dawnlight Hart | 24 | 13 | 11 | 54.2% |
| Koreth, Avatar of War vs Vessaly, the Rotgarden Matron | 24 | 15 | 9 | 62.5% |
| Koreth, Avatar of War vs Seraphel, the Warden Star | 24 | 17 | 7 | 70.8% |
| Koreth, Avatar of War vs The Nightbloom Heart | 24 | 15 | 9 | 62.5% |
| Koreth, Avatar of War vs Ilyara, Concord of Realms | 24 | 12 | 12 | 50.0% |
| Ylva, Avatar of the Wild vs Ylva, Avatar of the Wild | 36 | 16 | 20 | 44.4% |
| Ylva, Avatar of the Wild vs Thane of the Last Silence | 48 | 15 | 33 | 31.3% |
| Ylva, Avatar of the Wild vs Thane of the Last Silence | 48 | 15 | 33 | 31.3% |
| Ylva, Avatar of the Wild vs Echo of Eternity | 48 | 13 | 35 | 27.1% |
| Ylva, Avatar of the Wild vs Echo of Eternity | 48 | 13 | 35 | 27.1% |
| Ylva, Avatar of the Wild vs Lumen, Avatar of Dawn | 48 | 21 | 26 | 43.8% |
| Ylva, Avatar of the Wild vs Lumen, Avatar of Dawn | 48 | 21 | 26 | 43.8% |
| Ylva, Avatar of the Wild vs Vesperion, the Starlit Flame | 24 | 7 | 17 | 29.2% |
| Ylva, Avatar of the Wild vs Morrigane, the Ashen Toll | 24 | 7 | 17 | 29.2% |
| Ylva, Avatar of the Wild vs Aurvane, the Dawnlight Hart | 24 | 9 | 15 | 37.5% |
| Ylva, Avatar of the Wild vs Vessaly, the Rotgarden Matron | 24 | 14 | 10 | 58.3% |
| Ylva, Avatar of the Wild vs Seraphel, the Warden Star | 24 | 12 | 12 | 50.0% |
| Ylva, Avatar of the Wild vs The Nightbloom Heart | 24 | 8 | 16 | 33.3% |
| Ylva, Avatar of the Wild vs Ilyara, Concord of Realms | 24 | 6 | 18 | 25.0% |
| Ylva, Avatar of the Wild vs Thane of the Last Silence | 48 | 15 | 33 | 31.3% |
| Ylva, Avatar of the Wild vs Thane of the Last Silence | 48 | 15 | 33 | 31.3% |
| Ylva, Avatar of the Wild vs Echo of Eternity | 48 | 13 | 35 | 27.1% |
| Ylva, Avatar of the Wild vs Echo of Eternity | 48 | 13 | 35 | 27.1% |
| Ylva, Avatar of the Wild vs Lumen, Avatar of Dawn | 48 | 21 | 26 | 43.8% |
| Ylva, Avatar of the Wild vs Lumen, Avatar of Dawn | 48 | 21 | 26 | 43.8% |
| Ylva, Avatar of the Wild vs Vesperion, the Starlit Flame | 24 | 7 | 17 | 29.2% |
| Ylva, Avatar of the Wild vs Morrigane, the Ashen Toll | 24 | 7 | 17 | 29.2% |
| Ylva, Avatar of the Wild vs Aurvane, the Dawnlight Hart | 24 | 9 | 15 | 37.5% |
| Ylva, Avatar of the Wild vs Vessaly, the Rotgarden Matron | 24 | 14 | 10 | 58.3% |
| Ylva, Avatar of the Wild vs Seraphel, the Warden Star | 24 | 12 | 12 | 50.0% |
| Ylva, Avatar of the Wild vs The Nightbloom Heart | 24 | 8 | 16 | 33.3% |
| Ylva, Avatar of the Wild vs Ilyara, Concord of Realms | 24 | 6 | 18 | 25.0% |
| Thane of the Last Silence vs Thane of the Last Silence | 36 | 17 | 19 | 47.2% |
| Thane of the Last Silence vs Echo of Eternity | 48 | 21 | 27 | 43.8% |
| Thane of the Last Silence vs Echo of Eternity | 48 | 21 | 27 | 43.8% |
| Thane of the Last Silence vs Lumen, Avatar of Dawn | 48 | 17 | 31 | 35.4% |
| Thane of the Last Silence vs Lumen, Avatar of Dawn | 48 | 17 | 31 | 35.4% |
| Thane of the Last Silence vs Vesperion, the Starlit Flame | 24 | 9 | 15 | 37.5% |
| Thane of the Last Silence vs Morrigane, the Ashen Toll | 24 | 11 | 13 | 45.8% |
| Thane of the Last Silence vs Aurvane, the Dawnlight Hart | 24 | 10 | 14 | 41.7% |
| Thane of the Last Silence vs Vessaly, the Rotgarden Matron | 24 | 11 | 13 | 45.8% |
| Thane of the Last Silence vs Seraphel, the Warden Star | 24 | 17 | 7 | 70.8% |
| Thane of the Last Silence vs The Nightbloom Heart | 24 | 17 | 7 | 70.8% |
| Thane of the Last Silence vs Ilyara, Concord of Realms | 24 | 9 | 15 | 37.5% |
| Thane of the Last Silence vs Echo of Eternity | 48 | 21 | 27 | 43.8% |
| Thane of the Last Silence vs Echo of Eternity | 48 | 21 | 27 | 43.8% |
| Thane of the Last Silence vs Lumen, Avatar of Dawn | 48 | 17 | 31 | 35.4% |
| Thane of the Last Silence vs Lumen, Avatar of Dawn | 48 | 17 | 31 | 35.4% |
| Thane of the Last Silence vs Vesperion, the Starlit Flame | 24 | 9 | 15 | 37.5% |
| Thane of the Last Silence vs Morrigane, the Ashen Toll | 24 | 11 | 13 | 45.8% |
| Thane of the Last Silence vs Aurvane, the Dawnlight Hart | 24 | 10 | 14 | 41.7% |
| Thane of the Last Silence vs Vessaly, the Rotgarden Matron | 24 | 11 | 13 | 45.8% |
| Thane of the Last Silence vs Seraphel, the Warden Star | 24 | 17 | 7 | 70.8% |
| Thane of the Last Silence vs The Nightbloom Heart | 24 | 17 | 7 | 70.8% |
| Thane of the Last Silence vs Ilyara, Concord of Realms | 24 | 9 | 15 | 37.5% |
| Echo of Eternity vs Echo of Eternity | 36 | 13 | 23 | 36.1% |
| Echo of Eternity vs Lumen, Avatar of Dawn | 48 | 21 | 27 | 43.8% |
| Echo of Eternity vs Lumen, Avatar of Dawn | 48 | 21 | 27 | 43.8% |
| Echo of Eternity vs Vesperion, the Starlit Flame | 24 | 13 | 11 | 54.2% |
| Echo of Eternity vs Morrigane, the Ashen Toll | 24 | 10 | 14 | 41.7% |
| Echo of Eternity vs Aurvane, the Dawnlight Hart | 24 | 15 | 9 | 62.5% |
| Echo of Eternity vs Vessaly, the Rotgarden Matron | 24 | 13 | 11 | 54.2% |
| Echo of Eternity vs Seraphel, the Warden Star | 24 | 17 | 7 | 70.8% |
| Echo of Eternity vs The Nightbloom Heart | 24 | 17 | 7 | 70.8% |
| Echo of Eternity vs Ilyara, Concord of Realms | 24 | 14 | 10 | 58.3% |
| Echo of Eternity vs Lumen, Avatar of Dawn | 48 | 21 | 27 | 43.8% |
| Echo of Eternity vs Lumen, Avatar of Dawn | 48 | 21 | 27 | 43.8% |
| Echo of Eternity vs Vesperion, the Starlit Flame | 24 | 13 | 11 | 54.2% |
| Echo of Eternity vs Morrigane, the Ashen Toll | 24 | 10 | 14 | 41.7% |
| Echo of Eternity vs Aurvane, the Dawnlight Hart | 24 | 15 | 9 | 62.5% |
| Echo of Eternity vs Vessaly, the Rotgarden Matron | 24 | 13 | 11 | 54.2% |
| Echo of Eternity vs Seraphel, the Warden Star | 24 | 17 | 7 | 70.8% |
| Echo of Eternity vs The Nightbloom Heart | 24 | 17 | 7 | 70.8% |
| Echo of Eternity vs Ilyara, Concord of Realms | 24 | 14 | 10 | 58.3% |
| Lumen, Avatar of Dawn vs Lumen, Avatar of Dawn | 36 | 16 | 18 | 44.4% |
| Lumen, Avatar of Dawn vs Vesperion, the Starlit Flame | 24 | 12 | 12 | 50.0% |
| Lumen, Avatar of Dawn vs Morrigane, the Ashen Toll | 24 | 10 | 14 | 41.7% |
| Lumen, Avatar of Dawn vs Aurvane, the Dawnlight Hart | 24 | 11 | 10 | 45.8% |
| Lumen, Avatar of Dawn vs Vessaly, the Rotgarden Matron | 24 | 17 | 7 | 70.8% |
| Lumen, Avatar of Dawn vs Seraphel, the Warden Star | 24 | 19 | 5 | 79.2% |
| Lumen, Avatar of Dawn vs The Nightbloom Heart | 24 | 21 | 3 | 87.5% |
| Lumen, Avatar of Dawn vs Ilyara, Concord of Realms | 24 | 13 | 11 | 54.2% |
| Lumen, Avatar of Dawn vs Vesperion, the Starlit Flame | 24 | 12 | 12 | 50.0% |
| Lumen, Avatar of Dawn vs Morrigane, the Ashen Toll | 24 | 10 | 14 | 41.7% |
| Lumen, Avatar of Dawn vs Aurvane, the Dawnlight Hart | 24 | 11 | 10 | 45.8% |
| Lumen, Avatar of Dawn vs Vessaly, the Rotgarden Matron | 24 | 17 | 7 | 70.8% |
| Lumen, Avatar of Dawn vs Seraphel, the Warden Star | 24 | 19 | 5 | 79.2% |
| Lumen, Avatar of Dawn vs The Nightbloom Heart | 24 | 21 | 3 | 87.5% |
| Lumen, Avatar of Dawn vs Ilyara, Concord of Realms | 24 | 13 | 11 | 54.2% |
| Vesperion, the Starlit Flame vs Morrigane, the Ashen Toll | 12 | 7 | 5 | 58.3% |
| Vesperion, the Starlit Flame vs Aurvane, the Dawnlight Hart | 12 | 7 | 5 | 58.3% |
| Vesperion, the Starlit Flame vs Vessaly, the Rotgarden Matron | 12 | 9 | 3 | 75.0% |
| Vesperion, the Starlit Flame vs Seraphel, the Warden Star | 12 | 7 | 5 | 58.3% |
| Vesperion, the Starlit Flame vs The Nightbloom Heart | 12 | 6 | 6 | 50.0% |
| Vesperion, the Starlit Flame vs Ilyara, Concord of Realms | 12 | 6 | 6 | 50.0% |
| Morrigane, the Ashen Toll vs Aurvane, the Dawnlight Hart | 12 | 7 | 5 | 58.3% |
| Morrigane, the Ashen Toll vs Vessaly, the Rotgarden Matron | 12 | 9 | 3 | 75.0% |
| Morrigane, the Ashen Toll vs Seraphel, the Warden Star | 12 | 8 | 4 | 66.7% |
| Morrigane, the Ashen Toll vs The Nightbloom Heart | 12 | 5 | 7 | 41.7% |
| Morrigane, the Ashen Toll vs Ilyara, Concord of Realms | 12 | 6 | 6 | 50.0% |
| Aurvane, the Dawnlight Hart vs Vessaly, the Rotgarden Matron | 12 | 7 | 5 | 58.3% |
| Aurvane, the Dawnlight Hart vs Seraphel, the Warden Star | 12 | 11 | 1 | 91.7% |
| Aurvane, the Dawnlight Hart vs The Nightbloom Heart | 12 | 9 | 3 | 75.0% |
| Aurvane, the Dawnlight Hart vs Ilyara, Concord of Realms | 12 | 8 | 4 | 66.7% |
| Vessaly, the Rotgarden Matron vs Seraphel, the Warden Star | 12 | 9 | 3 | 75.0% |
| Vessaly, the Rotgarden Matron vs The Nightbloom Heart | 12 | 8 | 4 | 66.7% |
| Vessaly, the Rotgarden Matron vs Ilyara, Concord of Realms | 12 | 4 | 8 | 33.3% |
| Seraphel, the Warden Star vs The Nightbloom Heart | 12 | 7 | 5 | 58.3% |
| Seraphel, the Warden Star vs Ilyara, Concord of Realms | 12 | 3 | 9 | 25.0% |
| The Nightbloom Heart vs Ilyara, Concord of Realms | 12 | 5 | 7 | 41.7% |

## Card-level attribution (top/bottom by games won when played)

Win-when-played is context-biased (cards are played more in games their deck was going to win anyway); it is reported alongside — never instead of — the matchup data above.

### Strongest performers

| Card | Cost | Games played | Win when played |
| --- | --- | --- | --- |
| Banner of the Order (RAD-R03) | 4E | 59 | 89.8% |
| Luminous Warden (NAT-C09) | 5E | 64 | 78.1% |
| Celestial Watcher (AST-C14) | 6E | 35 | 77.1% |
| Standard-Bearer of the Order (RAD-C13) | 4E | 187 | 76.5% |
| Sunward Avenger (RAD-C11) | 6E | 103 | 74.8% |
| Emberwing Drake (FLM-C19) | 5E | 61 | 73.8% |
| Gravewrought Behemoth (UMB-C20) | 5E | 34 | 73.5% |
| Sunlit Courier (RAD-C02) | 2E | 114 | 71.9% |
| Aetherbound Leviathan (AST-C10) | 6E | 38 | 71.1% |
| Scrollkeeper of the Conclave (AST-C11) | 4E | 148 | 70.9% |
| Dawnguard Paladin (WAR-C11) | 4E | 270 | 70.7% |
| Hall of Oaths (RAD-T03) | 3E | 107 | 70.1% |

### Weakest performers

| Judgment of Dawn (RAD-M02) | 3E | 62 | 24.2% |
| Rite of the Forgotten (DEA-RS01) | 3E | 45 | 31.1% |
| Bone Altar (DEA-T02) | 3E | 264 | 33.7% |
| Observatory of Fates (AST-T03) | 2E | 102 | 34.3% |
| Crypt of Echoing Souls (DEA-T01) | 4E | 68 | 35.3% |
| Guardian Grove (NAT-RS03) | 2E | 74 | 37.8% |
| Spore Colonist (WLD-C18) | 4E | 259 | 37.8% |
| Phase Shield (AST-I03) | 2E | 261 | 39.5% |
| Rite of the Vigil (RAD-RS01) | 3E | 66 | 40.9% |
| Totem of the Wild Herd (NAT-R01) | 3E | 105 | 41.0% |
| Heart of the Ancient Forest (NAT-T01) | 4E | 78 | 41.0% |
| Verdant Shrine (NAT-T03) | 2E | 542 | 41.3% |

## Known tuning targets

See docs/BALANCE_CHANGELOG.md for every change made with evidence (including the full 2026 identity-rework iteration record). Current focus areas:
- Veil of Silence (F) and Titanwood (D) sit above the band: the attrition and ramp engines are strong under the level-3 heuristic pilot; the designed counterplay (grave hate, Judgment) exists and functions but is low-volume.
- Starbound Wardens (H) sits below the band: the tempo-control archetype is the hardest for the level-3 pilot; the AI-level report shows higher skill levels playing measurably better.
- Pacing (average 19.9 turns, 0% pre-turn-8 wins) and first-player advantage (~61%) are chronic and measured every run; the tested levers (second-player bonus card, 27→25 Health) are documented and rejected in the changelog.

_All 205 cards are individually covered by the automated test suites; every creature is an eligible Sovereign (103 creatures; the 17 designed deck leaders are exercised in play). See CARD_COVERAGE.md._
