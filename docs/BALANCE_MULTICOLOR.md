# Multicolor Balance Report — Echoes of Eternity (Phase 4)

> Generated automatically by `npm run simulate:multi`. Sample: 8 games per matchup — 70 multicolor-vs-single pairings plus 28 multicolor mirrors = 784 games, level-3 AI both sides, deterministic seeds.

## Structural question: does multicolor deckbuilding beat single-identity?

| Pool | Wins | Games | Win rate |
| --- | --- | --- | --- |
| Multicolor decks (7) | 242 | 560 | 43.2% |
| Single-identity decks (10) | 316 | 560 | 56.4% |

A 45–55% band means the wider card pool is a sidegrade (consistency traded for flexibility). Outside 40–60% is a structural flag.

## Per-deck results (all games pooled: vs singles + mirrors)

| Deck | Sovereign colors | Games | Win rate | Sovereign abilities/game | Essence spent/game | Avg turns |
| --- | --- | --- | --- | --- | --- | --- |
| K — Starlit Legion (Sovereign: Flame / Astral) | 2 | 144 | 52.8% | 0.94 | 29.4 | 20.2 |
| L — Ashen Toll (Sovereign: Umbral / Flame) | 2 | 144 | 47.9% | 0.07 | 23.8 | 18.0 |
| M — Dawnlight Grove (Sovereign: Wilds / Radiant) | 2 | 144 | 57.6% | 1.17 | 33.4 | 22.7 |
| N — Rotgarden (Sovereign: Umbral / Wilds) | 2 | 144 | 44.4% | 0.21 | 30.7 | 20.8 |
| O — Astral Bastion (Sovereign: Astral / Radiant) | 2 | 144 | 27.8% | 1.17 | 37.3 | 25.0 |
| P — Nightbloom Communion (Sovereign: Wilds / Umbral / Radiant) | 3 | 144 | 39.6% | 0.96 | 37.8 | 24.2 |
| Q — Concord of Realms (Sovereign: Flame / Wilds / Umbral / Astral / Radiant) | 5 | 144 | 53.5% | 0.20 | 29.9 | 20.4 |

Reference single-identity win rates over the same opponents (multicolor-vs-single rounds only):

| Deck | Games | Win rate vs multicolor |
| --- | --- | --- |
| A — Cinder Vanguard | 56 | 62.5% |
| B — Ashen Warhost | 56 | 60.7% |
| C — Verdant Swarm | 56 | 48.2% |
| D — Titanwood | 56 | 48.2% |
| E — Umbral Mound | 56 | 46.4% |
| F — Veil of Silence | 56 | 66.1% |
| G — Conclave Scribes | 56 | 60.7% |
| H — Starbound Wardens | 56 | 50.0% |
| I — Dawn Bastion | 56 | 67.9% |
| J — Radiant Crusade | 56 | 53.6% |

## Cross-domain synergy probes (directive §3.7 focus pairs)

| Probe | Multicolor deck | Opponent | Games | Multi wins | Opp wins | Multi win rate |
| --- | --- | --- | --- | --- | --- | --- |
| Flame aggression + Astral interaction vs pure aggro (A) | K Starlit Legion | A Cinder Vanguard | 8 | 3 | 5 | 37.5% |
| Flame pressure + Umbral sacrifice vs sacrifice engine (E) | L Ashen Toll | E Umbral Mound | 8 | 6 | 2 | 75.0% |
| Radiant protection + Wilds development vs swarm (C) | M Dawnlight Grove | C Verdant Swarm | 8 | 7 | 1 | 87.5% |
| Umbral recursion + Wilds generation vs attrition (F) | N Rotgarden | F Veil of Silence | 8 | 4 | 4 | 50.0% |
| Astral control + Radiant protection vs tempo control (H) | O Astral Bastion | H Starbound Wardens | 8 | 0 | 8 | 0.0% |
| Three-identity engine vs midrange (B) | P Nightbloom Communion | B Ashen Warhost | 8 | 1 | 7 | 12.5% |
| Five-identity harmony vs defense (I) | Q Concord of Realms | I Dawn Bastion | 8 | 5 | 3 | 62.5% |

## Environment health

| Metric | Value | Target |
| --- | --- | --- |
| Total games | 784 | — |
| Draws | 2 (0.3%) | rare |
| Stalls | 0 | 0 |
| First-player advantage | 59.2% | minimize |

## Findings

- Pooled multicolor win rate vs single-identity decks: **43.2%** (near the band).
- K — Starlit Legion (Sovereign: Flame / Astral): **52.8%** over 144 games.
- L — Ashen Toll (Sovereign: Umbral / Flame): **47.9%** over 144 games.
- M — Dawnlight Grove (Sovereign: Wilds / Radiant): **57.6%** over 144 games.
- N — Rotgarden (Sovereign: Umbral / Wilds): **44.4%** over 144 games.
- O — Astral Bastion (Sovereign: Astral / Radiant): **27.8%** over 144 games (below 40% — watch).
- P — Nightbloom Communion (Sovereign: Wilds / Umbral / Radiant): **39.6%** over 144 games (below 40% — watch).
- Q — Concord of Realms (Sovereign: Flame / Wilds / Umbral / Astral / Radiant): **53.5%** over 144 games.
- First-player advantage across all multicolor rounds: 59.2% (single-identity baseline ~61%, Latecomer's Advantage already applied).
- No card was nerfed for these results; structural findings feed docs/BALANCE_CHANGELOG.md.
