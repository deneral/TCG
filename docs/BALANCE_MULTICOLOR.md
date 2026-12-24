# Multicolor Balance Report — Echoes of Eternity (The Five Realms)

> Generated automatically by `npm run simulate:multi`. Sample: 40 games per matchup — 100 multicolor-vs-mono pairings plus 55 multicolor mirrors = 6200 games, level-3 AI both sides, deterministic seeds.

## Structural question: does multicolor deckbuilding beat mono-domain?

| Pool | Wins | Games | Win rate |
| --- | --- | --- | --- |
| Multicolor decks (10) | 1560 | 4000 | 39.0% |
| Mono-domain decks (10) | 2338 | 4000 | 58.5% |

A 45–55% band means the wider card pool is a sidegrade (consistency traded for flexibility). Outside 40–60% is a structural flag.

## Per-deck results (all games pooled: vs mono + mirrors)

| Deck | Champion colors | Games | Win rate | Champion abilities/game | Essence spent/game | Avg turns |
| --- | --- | --- | --- | --- | --- | --- |
| K — Emberroot Swarm (Champion: Ember / Verdant) | 2 | 840 | 31.1% | 2.65 | 27.8 | 15.4 |
| L — Ashen Toll (Champion: Ember / Umbral) | 2 | 840 | 65.4% | 3.61 | 34.4 | 14.0 |
| M — Starlit Legion (Champion: Ember / Arcane) | 2 | 840 | 38.1% | 2.83 | 42.6 | 16.7 |
| N — Dawnfire Charge (Champion: Ember / Radiant) | 2 | 840 | 42.7% | 4.85 | 43.4 | 19.7 |
| O — Rotgarden (Champion: Verdant / Umbral) | 2 | 840 | 49.4% | 2.01 | 37.7 | 18.1 |
| P — Grove Archmages (Champion: Verdant / Arcane) | 2 | 840 | 40.7% | 0.00 | 43.4 | 23.0 |
| Q — Dawnlight Grove (Champion: Verdant / Radiant) | 2 | 840 | 58.8% | 6.41 | 60.5 | 24.1 |
| R — Damned Scribes (Champion: Umbral / Arcane) | 2 | 840 | 24.0% | 0.00 | 39.9 | 17.1 |
| S — Twilight Court (Champion: Umbral / Radiant) | 2 | 840 | 37.6% | 3.55 | 55.5 | 28.8 |
| T — Warden Stars (Champion: Arcane / Radiant) | 2 | 840 | 53.6% | 3.94 | 63.1 | 21.9 |

Reference mono-domain win rates over the same opponents (multicolor-vs-mono rounds only):

| Deck | Games | Win rate vs multicolor |
| --- | --- | --- |
| A — Cinder Vanguard | 400 | 54.5% |
| B — Ashen Warhost | 400 | 64.3% |
| C — Wildwood Pack | 400 | 47.5% |
| D — Titanwood | 400 | 80.3% |
| E — Hollow Legion | 400 | 53.8% |
| F — Court of Silence | 400 | 71.8% |
| G — Archive Scribes | 400 | 29.3% |
| H — Starbound Wardens | 400 | 62.8% |
| I — Dawn Bastion | 400 | 41.3% |
| J — Radiant Crusade | 400 | 79.3% |

## Cross-domain synergy probes (all ten color pairs)

| Probe | Multicolor deck | Opponent | Games | Multi wins | Opp wins | Multi win rate |
| --- | --- | --- | --- | --- | --- | --- |
| Ember aggression + Verdant swarms vs pure aggro (A) | K Emberroot Swarm | A Cinder Vanguard | 40 | 10 | 30 | 25.0% |
| Ember pressure + Umbral sacrifice vs death value (E) | L Ashen Toll | E Hollow Legion | 40 | 24 | 16 | 60.0% |
| Ember tempo + Arcane card flow vs spell tempo (G) | M Starlit Legion | G Archive Scribes | 40 | 18 | 22 | 45.0% |
| Ember charge + Radiant resilience vs defense (I) | N Dawnfire Charge | I Dawn Bastion | 40 | 22 | 17 | 55.0% |
| Umbral recursion + Verdant generation vs attrition (F) | O Rotgarden | F Court of Silence | 40 | 5 | 35 | 12.5% |
| Verdant ramp + Arcane card flow vs ramp (D) | P Grove Archmages | D Titanwood | 40 | 5 | 35 | 12.5% |
| Radiant protection + Verdant development vs swarm (C) | Q Dawnlight Grove | C Wildwood Pack | 40 | 27 | 4 | 67.5% |
| Umbral attrition + Arcane card flow vs discard (F) | R Damned Scribes | F Court of Silence | 40 | 3 | 37 | 7.5% |
| Umbral drain + Radiant healing vs defense (I) | S Twilight Court | I Dawn Bastion | 40 | 12 | 7 | 30.0% |
| Arcane control + Radiant protection vs tempo control (H) | T Warden Stars | H Starbound Wardens | 40 | 18 | 22 | 45.0% |

## Environment health

| Metric | Value | Target |
| --- | --- | --- |
| Total games | 6200 | — |
| Draws | 154 (2.5%) | rare |
| Stalls | 0 | 0 |
| First-player advantage | 57.4% | minimize |

## Findings

- Pooled multicolor win rate vs mono-domain decks: **39.0%** (OUTSIDE the band — investigate).
- K — Emberroot Swarm (Champion: Ember / Verdant): **31.1%** over 840 games (below 40% — watch).
- L — Ashen Toll (Champion: Ember / Umbral): **65.4%** over 840 games (above 60% — watch).
- M — Starlit Legion (Champion: Ember / Arcane): **38.1%** over 840 games (below 40% — watch).
- N — Dawnfire Charge (Champion: Ember / Radiant): **42.7%** over 840 games.
- O — Rotgarden (Champion: Verdant / Umbral): **49.4%** over 840 games.
- P — Grove Archmages (Champion: Verdant / Arcane): **40.7%** over 840 games.
- Q — Dawnlight Grove (Champion: Verdant / Radiant): **58.8%** over 840 games.
- R — Damned Scribes (Champion: Umbral / Arcane): **24.0%** over 840 games (below 40% — watch).
- S — Twilight Court (Champion: Umbral / Radiant): **37.6%** over 840 games (below 40% — watch).
- T — Warden Stars (Champion: Arcane / Radiant): **53.6%** over 840 games.
- First-player advantage across all multicolor rounds: 57.4% (see the main balance report for the field baseline).
- No card was nerfed for these results; structural findings feed docs/BALANCE_CHANGELOG.md.
