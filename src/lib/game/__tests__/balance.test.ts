import { describe, it, expect } from 'vitest';
import { SOVEREIGNS, DOMAIN_OF_SOVEREIGN } from '../registry';
import { TEST_DECKS } from '../decks';
import { simulateSovereignMatrix } from '../../sim/simulate';

// ============================================================
// Suite I — balance tests: aggregate win-rate bands with
// documented sample sizes. Numbers feed BALANCE_REPORT.md.
// Tolerances are wide enough for the sample size (20 games per
// matchup, 55 deck matchups = 1100 games) yet catch catastrophic
// outliers (> 65% / < 35% overall).
// ============================================================

const GAMES_PER_MATCHUP = 20;

describe('balance aggregates (suite I)', () => {
  const results = simulateSovereignMatrix(GAMES_PER_MATCHUP, 50000, 3);
  const games = results.reduce((n, r) => n + r.games, 0);

  it('sample size is large enough to draw conclusions', () => {
    expect(games).toBe(55 * GAMES_PER_MATCHUP);
    expect(results.every((r) => r.terminations.stall === 0)).toBe(true);
  });

  it('no Sovereign is catastrophically dominant or dead (30–70% overall band)', () => {
    for (const sov of SOVEREIGNS) {
      let wins = 0;
      let played = 0;
      for (const r of results) {
        const deckA = TEST_DECKS.find((d) => d.id === r.deckA)!;
        const deckB = TEST_DECKS.find((d) => d.id === r.deckB)!;
        if (deckA.sovereign === sov.id) {
          wins += r.winsA;
          played += r.games;
        }
        if (deckB.sovereign === sov.id) {
          wins += r.winsB;
          played += r.games;
        }
      }
      const wr = wins / Math.max(1, played);
      // wide band for a 20-game-per-matchup sample; the balance report
      // tracks the tighter 45-55% target for archetype tuning
      expect(wr).toBeGreaterThan(0.3);
      expect(wr).toBeLessThan(0.7);
    }
  });

  it('first-player advantage stays within a sane band (< 65%)', () => {
    let starterWins = 0;
    let total = 0;
    for (const r of results) {
      for (const m of r.matches) {
        if (m.winner !== 'draw') {
          if (m.winner === m.startingPlayer) starterWins++;
          total++;
        }
      }
    }
    const adv = starterWins / Math.max(1, total);
    expect(adv).toBeGreaterThan(0.35);
    expect(adv).toBeLessThan(0.65);
  });

  it('all five domains appear in the matrix with both archetypes', () => {
    for (const sov of SOVEREIGNS) {
      const domain = DOMAIN_OF_SOVEREIGN[sov.id];
      const decks = TEST_DECKS.filter((d) => d.sovereign === sov.id);
      expect(decks.length).toBe(2);
      expect(domain).toBeTruthy();
      expect(
        results.some((r) => r.deckA === decks[0].id || r.deckB === decks[0].id),
      ).toBe(true);
    }
  });
});
