# Multicolor Balance Report — Echoes of Eternity (The Five Realms)

> Generated automatically by `npm run simulate:multi`. Sample: 14 games per matchup — 100 multicolor-vs-mono pairings plus 55 multicolor mirrors = 2170 games, level-3 AI both sides, deterministic seeds.

## Structural question: does multicolor deckbuilding beat mono-domain?

| Pool | Wins | Games | Win rate |
| --- | --- | --- | --- |
| Multicolor decks (10) | 566 | 1400 | 40.4% |
| Mono-domain decks (10) | 778 | 1400 | 55.6% |

A 45–55% band means the wider card pool is a sidegrade (consistency traded for flexibility). Outside 40–60% is a structural flag.

## Per-deck results (all games pooled: vs mono + mirrors)

| Deck | Champion colors | Games | Win rate | Champion abilities/game | Essence spent/game | Avg turns |
| --- | --- | --- | --- | --- | --- | --- |
| K — Emberroot Swarm (Champion: Ember / Verdant) | 2 | 294 | 26.5% | 2.86 | 28.3 | 15.7 |
| L — Ashen Toll (Champion: Ember / Umbral) | 2 | 294 | 62.2% | 3.65 | 34.3 | 14.0 |
| M — Starlit Legion (Champion: Ember / Arcane) | 2 | 294 | 36.1% | 2.78 | 41.6 | 16.6 |
| N — Dawnfire Charge (Champion: Ember / Radiant) | 2 | 294 | 44.2% | 8.55 | 59.9 | 27.1 |
| O — Rotgarden (Champion: Verdant / Umbral) | 2 | 294 | 48.3% | 2.04 | 40.5 | 18.5 |
| P — Grove Archmages (Champion: Verdant / Arcane) | 2 | 294 | 49.7% | 0.00 | 65.0 | 21.1 |
| Q — Dawnlight Grove (Champion: Verdant / Radiant) | 2 | 294 | 57.8% | 7.11 | 63.8 | 25.2 |
| R — Damned Scribes (Champion: Umbral / Arcane) | 2 | 294 | 24.1% | 0.00 | 43.2 | 17.1 |
| S — Twilight Court (Champion: Umbral / Radiant) | 2 | 294 | 36.4% | 2.61 | 54.8 | 31.2 |
| T — Warden Stars (Champion: Arcane / Radiant) | 2 | 294 | 54.1% | 4.00 | 63.4 | 22.0 |

Reference mono-domain win rates over the same opponents (multicolor-vs-mono rounds only):

| Deck | Games | Win rate vs multicolor |
| --- | --- | --- |
| A — Cinder Vanguard | 140 | 47.9% |
| B — Ashen Warhost | 140 | 61.4% |
| C — Wildwood Pack | 140 | 42.9% |
| D — Titanwood | 140 | 85.7% |
| E — Hollow Legion | 140 | 49.3% |
| F — Court of Silence | 140 | 65.0% |
| G — Archive Scribes | 140 | 32.9% |
| H — Starbound Wardens | 140 | 55.0% |
| I — Dawn Bastion | 140 | 38.6% |
| J — Radiant Crusade | 140 | 77.1% |

## Cross-domain synergy probes (all ten color pairs)

| Probe | Multicolor deck | Opponent | Games | Multi wins | Opp wins | Multi win rate |
| --- | --- | --- | --- | --- | --- | --- |
| Ember aggression + Verdant swarms vs pure aggro (A) | K Emberroot Swarm | A Cinder Vanguard | 14 | 3 | 11 | 21.4% |
| Ember pressure + Umbral sacrifice vs death value (E) | L Ashen Toll | E Hollow Legion | 14 | 8 | 6 | 57.1% |
| Ember tempo + Arcane card flow vs spell tempo (G) | M Starlit Legion | G Archive Scribes | 14 | 5 | 9 | 35.7% |
| Ember charge + Radiant resilience vs defense (I) | N Dawnfire Charge | I Dawn Bastion | 14 | 2 | 2 | 14.3% |
| Umbral recursion + Verdant generation vs attrition (F) | O Rotgarden | F Court of Silence | 14 | 4 | 10 | 28.6% |
| Verdant ramp + Arcane card flow vs ramp (D) | P Grove Archmages | D Titanwood | 14 | 2 | 12 | 14.3% |
| Radiant protection + Verdant development vs swarm (C) | Q Dawnlight Grove | C Wildwood Pack | 14 | 11 | 1 | 78.6% |
| Umbral attrition + Arcane card flow vs discard (F) | R Damned Scribes | F Court of Silence | 14 | 0 | 14 | 0.0% |
| Umbral drain + Radiant healing vs defense (I) | S Twilight Court | I Dawn Bastion | 14 | 1 | 0 | 7.1% |
| Arcane control + Radiant protection vs tempo control (H) | T Warden Stars | H Starbound Wardens | 14 | 8 | 6 | 57.1% |

## Environment health

| Metric | Value | Target |
| --- | --- | --- |
| Total games | 2170 | — |
| Draws | 100 (4.6%) | rare |
| Stalls | 0 | 0 |
| First-player advantage | 58.0% | minimize |

## Findings

- Pooled multicolor win rate vs mono-domain decks: **40.4%** (near the band).
- K — Emberroot Swarm (Champion: Ember / Verdant): **26.5%** over 294 games (below 40% — watch).
- L — Ashen Toll (Champion: Ember / Umbral): **62.2%** over 294 games (above 60% — watch).
- M — Starlit Legion (Champion: Ember / Arcane): **36.1%** over 294 games (below 40% — watch).
- N — Dawnfire Charge (Champion: Ember / Radiant): **44.2%** over 294 games.
- O — Rotgarden (Champion: Verdant / Umbral): **48.3%** over 294 games.
- P — Grove Archmages (Champion: Verdant / Arcane): **49.7%** over 294 games.
- Q — Dawnlight Grove (Champion: Verdant / Radiant): **57.8%** over 294 games.
- R — Damned Scribes (Champion: Umbral / Arcane): **24.1%** over 294 games (below 40% — watch).
- S — Twilight Court (Champion: Umbral / Radiant): **36.4%** over 294 games (below 40% — watch).
- T — Warden Stars (Champion: Arcane / Radiant): **54.1%** over 294 games.
- First-player advantage across all multicolor rounds: 58.0% (see the main balance report for the field baseline).
- No card was nerfed for these results; structural findings feed docs/BALANCE_CHANGELOG.md.
