# AI Skill Level Report

> Generated automatically by `npm run report:ai`. 12 games per pairing, seats alternated, mixed decks, deterministic seeds.

The ladder (1 Beginner → 5 Expert) must show measurably different decision quality:

- **Level 1 — Beginner**: Random legal actions; no planning; frequent misses.
- **Level 2 — Casual**: Reasonable curve and blocks, with injected mistakes.
- **Level 3 — Intermediate**: Tuned heuristic bot: curve, trades, removal, powers.
- **Level 4 — Advanced**: One-step lookahead scoring of every candidate action.
- **Level 5 — Expert**: Monte-Carlo search over determinized futures.

## Head-to-head results

| Matchup | Games | Level A wins | Level B wins | Draws | A win rate |
| --- | --- | --- | --- | --- | --- |
| Lv 5 vs Lv 1 | 12 | 12 | 0 | 0 | 100.0% |
| Lv 5 vs Lv 3 | 12 | 11 | 1 | 0 | 91.7% |
| Lv 4 vs Lv 3 | 12 | 5 | 7 | 0 | 41.7% |
| Lv 4 vs Lv 2 | 12 | 6 | 6 | 0 | 50.0% |
| Lv 3 vs Lv 1 | 12 | 11 | 1 | 0 | 91.7% |
| Lv 2 vs Lv 1 | 12 | 11 | 1 | 0 | 91.7% |

## Interpretation

Higher levels must beat lower levels consistently; the level-5 search plays only its own decisions through Monte-Carlo sampling, so its games are slower but measurably stronger. Level equality (same level both sides) approximates a 50% mirror — see the balance report for symmetric samples.
