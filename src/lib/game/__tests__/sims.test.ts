import { describe, it, expect } from 'vitest';
// the five mono-color Sovereigns lead decks A/C/E/G/I (two per color)
import { TEST_DECKS } from '../decks';
const MONO_LEAD_DECKS = [0, 2, 4, 6, 8].map((i) => TEST_DECKS[i]);
import { simulateMatch, simulateSeries } from '../../sim/simulate';

// ============================================================
// Suite H — match simulations: deterministic AI-vs-AI matches
// across the matchup matrix sample; integrity checks.
// ============================================================

describe('match simulations (suite H)', () => {
  it('representative cross-domain matchups all terminate with a valid result', () => {
    const pairs: [number, number][] = [
      [0, 6], [0, 8], [2, 4], [2, 8], [4, 6], [6, 8], [1, 3], [5, 7], [9, 0], [7, 1],
    ];
    for (const [i, j] of pairs) {
      const r = simulateMatch(TEST_DECKS[i], TEST_DECKS[j], 6060 + i * 10 + j, 3, 3);
      expect(r.turns).toBeGreaterThan(0);
      expect(r.turns).toBeLessThanOrEqual(60);
      expect(['draw', 0, 1]).toContain(r.winner);
      expect(r.termination).not.toBe('stall');
    }
  });

  it('every Sovereign pairing across both seats terminates (swapped seats)', () => {
    // each Sovereign's first deck against every other Sovereign's first deck,
    // alternating which deck is on seat A via different seeds
    for (let i = 0; i < MONO_LEAD_DECKS.length; i++) {
      for (let j = 0; j < MONO_LEAD_DECKS.length; j++) {
        if (i === j) continue;
        const deckI = MONO_LEAD_DECKS[i];
        const deckJ = MONO_LEAD_DECKS[j];
        const r = simulateMatch(deckI, deckJ, 20000 + i * 10 + j, 3, 3);
        const r2 = simulateMatch(deckJ, deckI, 20000 + i * 10 + j, 3, 3); // seats swapped
        expect(r.turns).toBeLessThanOrEqual(60);
        expect(r2.turns).toBeLessThanOrEqual(60);
      }
    }
  });

  it('series accounting is consistent', () => {
    const r = simulateSeries(TEST_DECKS[0], TEST_DECKS[6], 8, 1234, 3, 3);
    expect(r.winsA + r.winsB + r.draws).toBe(8);
    expect(r.matches.length).toBe(8);
    expect(r.terminations.defeat + r.terminations.deckout + r.terminations['turn-cap'] + r.terminations.stall).toBe(8);
    expect(r.terminations.stall).toBe(0);
  });
});
