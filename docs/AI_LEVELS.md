# AI Skill Level Report

> Generated automatically by `npm run report:ai`. 10 games per pairing, seats alternated, mixed decks, deterministic seeds.

The ladder (1 Beginner → 5 Expert) must show measurably different decision quality:

- **Level 1 — Beginner**: Random legal actions; no planning; frequent misses.
- **Level 2 — Casual**: Reasonable curve and blocks, with injected mistakes.
- **Level 3 — Intermediate**: Tuned heuristic bot: curve, trades, removal, powers.
- **Level 4 — Advanced**: One-step lookahead scoring of every candidate action.
- **Level 5 — Expert**: Monte-Carlo search over determinized futures.

## Head-to-head results

| Matchup | Games | Level A wins | Level B wins | Draws | A win rate |
| --- | --- | --- | --- | --- | --- |
| Lv 5 vs Lv 1 | 10 | 10 | 0 | 0 | 100.0% |
| Lv 5 vs Lv 3 | 10 | 10 | 0 | 0 | 100.0% |
| Lv 4 vs Lv 3 | 10 | 8 | 2 | 0 | 80.0% |
| Lv 4 vs Lv 2 | 10 | 6 | 4 | 0 | 60.0% |
| Lv 3 vs Lv 1 | 10 | 9 | 1 | 0 | 90.0% |
| Lv 2 vs Lv 1 | 10 | 9 | 1 | 0 | 90.0% |

## Interpretation

Higher levels must beat lower levels consistently; the level-5 search plays only its own decisions through Monte-Carlo sampling, so its games are slower but measurably stronger. Level equality (same level both sides) approximates a 50% mirror — see the balance report for symmetric samples.
