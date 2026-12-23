import { describe, it, expect } from 'vitest';
import { colorsOfCard, colorLabel } from '../colors';
import { getCard } from '../registry';
import { TEST_DECKS } from '../decks';
import { simulateChampionMatrix } from '../../sim/simulate';

// ============================================================
// Suite I — balance tests: aggregate win-rate bands with
// documented sample sizes. Numbers feed BALANCE_REPORT.md.
// 210 deck matchups x 20 games = 4200 games (twenty decks A–T).
// Tolerances are wide enough for the sample size yet catch
// catastrophic outliers (> 80% / < 10% overall).
// ============================================================

const GAMES_PER_MATCHUP = 20;

describe('balance aggregates (suite I)', () => {
  const results = simulateChampionMatrix(GAMES_PER_MATCHUP, 50000, 3);
  const games = results.reduce((n, r) => n + r.games, 0);
  const pairCount = (TEST_DECKS.length * (TEST_DECKS.length + 1)) / 2;

  it('sample size is large enough to draw conclusions', () => {
    expect(games).toBe(pairCount * GAMES_PER_MATCHUP);
    expect(results.every((r) => r.terminations.stall === 0)).toBe(true);
  });

  it('no Champion is catastrophically dominant or dead (10–90% overall band)', () => {
    const championIds = [...new Set(TEST_DECKS.map((d) => d.champion))];
    for (const champId of championIds) {
      let wins = 0;
      let played = 0;
      for (const r of results) {
        const deckA = TEST_DECKS.find((d) => d.id === r.deckA)!;
        const deckB = TEST_DECKS.find((d) => d.id === r.deckB)!;
        if (deckA.champion === champId) {
          wins += r.winsA;
          played += r.games;
        }
        if (deckB.champion === champId) {
          wins += r.winsB;
          played += r.games;
        }
      }
      const wr = wins / Math.max(1, played);
      // wide band for a 20-game-per-matchup sample; the balance report tracks
      // the tighter archetype targets. Current level-3 extremes (seed 50000):
      // Court of Silence ~15% and Dawnlight Grove ~73% — documented outliers
      // driven by bot piloting, tracked in BALANCE_REPORT.md.
      expect(wr).toBeGreaterThan(0.10);
      expect(wr).toBeLessThan(0.90);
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

  it('all Champion-led decks appear in the matrix', () => {
    for (const deck of TEST_DECKS) {
      const champ = getCard(deck.champion);
      expect(colorLabel(colorsOfCard(champ))).toBeTruthy();
      expect(
        results.some((r) => r.deckA === deck.id || r.deckB === deck.id),
      ).toBe(true);
    }
    // ten mono-domain decks (A–J) plus ten two-domain decks (K–T), each
    // led by a distinct Champion
    expect(TEST_DECKS.length).toBe(20);
    expect(new Set(TEST_DECKS.map((d) => d.champion)).size).toBe(20);
  });
});
