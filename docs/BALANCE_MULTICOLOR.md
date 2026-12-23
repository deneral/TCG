# Multicolor Balance Report — Echoes of Eternity (The Five Realms)

> Generated automatically by `npm run simulate:multi`. Sample: 14 games per matchup — 100 multicolor-vs-mono pairings plus 55 multicolor mirrors = 2170 games, level-3 AI both sides, deterministic seeds.

## Structural question: does multicolor deckbuilding beat mono-domain?

| Pool | Wins | Games | Win rate |
| --- | --- | --- | --- |
| Multicolor decks (10) | 572 | 1400 | 40.9% |
| Mono-domain decks (10) | 789 | 1400 | 56.4% |

A 45–55% band means the wider card pool is a sidegrade (consistency traded for flexibility). Outside 40–60% is a structural flag.

## Per-deck results (all games pooled: vs mono + mirrors)

| Deck | Champion colors | Games | Win rate | Champion abilities/game | Essence spent/game | Avg turns |
| --- | --- | --- | --- | --- | --- | --- |
| K — Emberroot Swarm (Champion: Ember / Verdant) | 2 | 294 | 43.5% | 1.35 | 23.0 | 19.1 |
| L — Ashen Toll (Champion: Ember / Umbral) | 2 | 294 | 58.5% | 0.86 | 24.7 | 18.3 |
| M — Starlit Legion (Champion: Ember / Arcane) | 2 | 294 | 35.7% | 1.30 | 29.6 | 20.4 |
| N — Dawnfire Charge (Champion: Ember / Radiant) | 2 | 294 | 50.3% | 3.06 | 31.8 | 22.2 |
| O — Rotgarden (Champion: Verdant / Umbral) | 2 | 294 | 33.3% | 1.34 | 26.9 | 21.4 |
| P — Grove Archmages (Champion: Verdant / Arcane) | 2 | 294 | 42.9% | 0.00 | 34.9 | 26.0 |
| Q — Dawnlight Grove (Champion: Verdant / Radiant) | 2 | 294 | 74.1% | 3.29 | 53.2 | 30.8 |
| R — Damned Scribes (Champion: Umbral / Arcane) | 2 | 294 | 22.4% | 0.00 | 23.6 | 19.5 |
| S — Twilight Court (Champion: Umbral / Radiant) | 2 | 294 | 38.1% | 1.81 | 42.9 | 30.1 |
| T — Warden Stars (Champion: Arcane / Radiant) | 2 | 294 | 51.0% | 2.15 | 52.7 | 31.8 |

Reference mono-domain win rates over the same opponents (multicolor-vs-mono rounds only):

| Deck | Games | Win rate vs multicolor |
| --- | --- | --- |
| A — Cinder Vanguard | 140 | 70.7% |
| B — Ashen Warhost | 140 | 47.9% |
| C — Wildwood Pack | 140 | 75.0% |
| D — Titanwood | 140 | 62.1% |
| E — Hollow Legion | 140 | 58.6% |
| F — Court of Silence | 140 | 53.6% |
| G — Archive Scribes | 140 | 50.7% |
| H — Starbound Wardens | 140 | 35.0% |
| I — Dawn Bastion | 140 | 55.7% |
| J — Radiant Crusade | 140 | 54.3% |

## Cross-domain synergy probes (all ten color pairs)

| Probe | Multicolor deck | Opponent | Games | Multi wins | Opp wins | Multi win rate |
| --- | --- | --- | --- | --- | --- | --- |
| Ember aggression + Verdant swarms vs pure aggro (A) | K Emberroot Swarm | A Cinder Vanguard | 14 | 0 | 14 | 0.0% |
| Ember pressure + Umbral sacrifice vs death value (E) | L Ashen Toll | E Hollow Legion | 14 | 6 | 8 | 42.9% |
| Ember tempo + Arcane card flow vs spell tempo (G) | M Starlit Legion | G Archive Scribes | 14 | 3 | 11 | 21.4% |
| Ember charge + Radiant resilience vs defense (I) | N Dawnfire Charge | I Dawn Bastion | 14 | 6 | 8 | 42.9% |
| Umbral recursion + Verdant generation vs attrition (F) | O Rotgarden | F Court of Silence | 14 | 8 | 6 | 57.1% |
| Verdant ramp + Arcane card flow vs ramp (D) | P Grove Archmages | D Titanwood | 14 | 6 | 8 | 42.9% |
| Radiant protection + Verdant development vs swarm (C) | Q Dawnlight Grove | C Wildwood Pack | 14 | 6 | 2 | 42.9% |
| Umbral attrition + Arcane card flow vs discard (F) | R Damned Scribes | F Court of Silence | 14 | 2 | 12 | 14.3% |
| Umbral drain + Radiant healing vs defense (I) | S Twilight Court | I Dawn Bastion | 14 | 2 | 4 | 14.3% |
| Arcane control + Radiant protection vs tempo control (H) | T Warden Stars | H Starbound Wardens | 14 | 12 | 2 | 85.7% |

## Environment health

| Metric | Value | Target |
| --- | --- | --- |
| Total games | 2170 | — |
| Draws | 58 (2.7%) | rare |
| Stalls | 0 | 0 |
| First-player advantage | 56.4% | minimize |

## Findings

- Pooled multicolor win rate vs mono-domain decks: **40.9%** (near the band).
- K — Emberroot Swarm (Champion: Ember / Verdant): **43.5%** over 294 games.
- L — Ashen Toll (Champion: Ember / Umbral): **58.5%** over 294 games.
- M — Starlit Legion (Champion: Ember / Arcane): **35.7%** over 294 games (below 40% — watch).
- N — Dawnfire Charge (Champion: Ember / Radiant): **50.3%** over 294 games.
- O — Rotgarden (Champion: Verdant / Umbral): **33.3%** over 294 games (below 40% — watch).
- P — Grove Archmages (Champion: Verdant / Arcane): **42.9%** over 294 games.
- Q — Dawnlight Grove (Champion: Verdant / Radiant): **74.1%** over 294 games (above 60% — watch).
- R — Damned Scribes (Champion: Umbral / Arcane): **22.4%** over 294 games (below 40% — watch).
- S — Twilight Court (Champion: Umbral / Radiant): **38.1%** over 294 games (below 40% — watch).
- T — Warden Stars (Champion: Arcane / Radiant): **51.0%** over 294 games.
- First-player advantage across all multicolor rounds: 56.4% (see the main balance report for the field baseline).
- No card was nerfed for these results; structural findings feed docs/BALANCE_CHANGELOG.md.
