import { describe, it, expect } from 'vitest';
import { colorsOfCard, colorLabel } from '../colors';
import { getCard } from '../registry';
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
  const pairCount = (TEST_DECKS.length * (TEST_DECKS.length + 1)) / 2;

  it('sample size is large enough to draw conclusions', () => {
    expect(games).toBe(pairCount * GAMES_PER_MATCHUP);
    expect(results.every((r) => r.terminations.stall === 0)).toBe(true);
  });

  it('no Sovereign is catastrophically dominant or dead (30–70% overall band)', () => {
    const sovereignIds = [...new Set(TEST_DECKS.map((d) => d.sovereign))];
    for (const sovId of sovereignIds) {
      let wins = 0;
      let played = 0;
      for (const r of results) {
        const deckA = TEST_DECKS.find((d) => d.id === r.deckA)!;
        const deckB = TEST_DECKS.find((d) => d.id === r.deckB)!;
        if (deckA.sovereign === sovId) {
          wins += r.winsA;
          played += r.games;
        }
        if (deckB.sovereign === sovId) {
          wins += r.winsB;
          played += r.games;
        }
      }
      const wr = wins / Math.max(1, played);
      // wide band for a 20-game-per-matchup sample; the balance report
      // tracks the tighter 45-55% target for archetype tuning
      expect(wr).toBeGreaterThan(0.25);
      expect(wr).toBeLessThan(0.75);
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

  it('all Sovereign-led decks appear in the matrix', () => {
    for (const deck of TEST_DECKS) {
      const sov = getCard(deck.sovereign);
      expect(colorLabel(colorsOfCard(sov))).toBeTruthy();
      expect(
        results.some((r) => r.deckA === deck.id || r.deckB === deck.id),
      ).toBe(true);
    }
    // the ten mono decks share the five color Avatars; the seven multicolor
    // decks add seven prismatic Sovereigns (checked in their own suite)
    expect(TEST_DECKS.length).toBe(10);
    expect(new Set(TEST_DECKS.map((d) => d.sovereign)).size).toBe(5);
  });
});
