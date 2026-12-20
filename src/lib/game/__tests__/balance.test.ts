import { describe, it, expect } from 'vitest';
import { SOVEREIGNS, DOMAIN_OF_SOVEREIGN } from '../registry';
import { TEST_DECKS } from '../decks';
import { simulateSovereignMatrix } from '../../sim/simulate';

// ============================================================
// Suite I — balance tests: aggregate win-rate bands with
// documented sample sizes. Numbers feed PHASE3_BALANCE_REPORT.md.
// The Phase 3 matrix covers 25 decks (15 archetype + 10 dual):
// 325 pairs x GAMES_PER_MATCHUP games, level-3 AI both sides.
// Tolerances are wide enough for the sample size yet catch
// catastrophic outliers (> 70% / < 30% overall).
// ============================================================

const GAMES_PER_MATCHUP = 20;

describe('balance aggregates (suite I)', () => {
  const results = simulateSovereignMatrix(GAMES_PER_MATCHUP, 50000, 3);
  const games = results.reduce((n, r) => n + r.games, 0);

  it('sample size is large enough to draw conclusions', () => {
    const pairs = (TEST_DECKS.length * (TEST_DECKS.length + 1)) / 2;
    expect(games).toBe(pairs * GAMES_PER_MATCHUP);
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

  it('every Sovereign appears with all three of its domain archetypes plus a dual-domain deck', () => {
    for (const sov of SOVEREIGNS) {
      const domain = DOMAIN_OF_SOVEREIGN[sov.id];
      const decks = TEST_DECKS.filter((d) => d.sovereign === sov.id);
      // three archetype decks (mono) + at least one dual-domain deck
      expect(decks.filter((d) => !d.secondary).length).toBe(3);
      expect(decks.filter((d) => d.secondary).length).toBeGreaterThanOrEqual(1);
      expect(domain).toBeTruthy();
      for (const d of decks) {
        expect(
          results.some((r) => r.deckA === d.id || r.deckB === d.id),
          `${d.id} should appear in the matrix`,
        ).toBe(true);
      }
    }
  });
});
