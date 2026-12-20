# Level-5 (Expert) spot check — Phase 1

Indicative only: 20–28 games per deck, both seats. Results before the seeding fix (script reused four seeds for every pairing) were discarded.
Run: `DECKS=E OPP=A,B,C GAMES=4 SEED=99 npx vitest run -c vitest.sim.config.ts l5` (results append to /tmp/l5_results.txt or $OUT).

| Deck | Level-5 result (final lists) | Note |
| --- | --- | --- |
| A Cinder Vanguard | 16 / 28 (57%) | after adding burn reach |
| D Titanwood | 14 / 20 (70%) in one sample, 15 / 24 (62%) and 7 / 20 (35%) with other list variants | likely the strongest deck at level 5; high variance |
| E Umbral Mound | 14 / 28 (50%) | redesigned to a sturdier midrange list; the earlier aggro list scored ~30% |
| J Radiant Crusade | 14 / 24 (58%) | mildly strong |
| B, C, F, G, H, I | not resampled on final lists | |

Level 3 (`BALANCE_REPORT.md`): all ten decks 45.5–55.0%, all Sovereigns 48.2–53.2%.
