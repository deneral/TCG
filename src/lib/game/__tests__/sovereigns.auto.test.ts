import { describe, it, expect } from 'vitest';
import { SOVEREIGNS } from '../registry';
import { TEST_DECKS as testDecks } from '../decks';
import { testSovereign } from '../../testing/sovereignHarness';
import { simulateMatch } from '../../sim/simulate';

// ============================================================
// Suite C — Sovereign tests with automatic discovery.
// Passives, Ascendant Powers and the full 5×5 matchup matrix.
// ============================================================

describe('per-Sovereign automated tests (suite C)', () => {
  const results = SOVEREIGNS.map((sv) => testSovereign(sv));
  const failing = results.filter((r) => !r.pass);

  it('every registered Sovereign passes its passive + power profile', () => {
    expect(failing).toEqual([]);
  });

  for (const r of results) {
    it(`${r.sovereignId} — ${r.name} (${r.domain})`, () => {
      const failed = r.scenarios.filter((s) => !s.ok);
      if (failed.length > 0) {
        throw new Error(
          `failed scenarios: ${failed.map((f) => `${f.name}: ${f.error}`).join('; ')}`,
        );
      }
    });
  }
});

describe('all Sovereign matchups (5×5, both seats via seeds, level-3 AI)', () => {
  it('every Sovereign vs every other Sovereign terminates legally', () => {
    for (let i = 0; i < SOVEREIGNS.length; i++) {
      for (let j = 0; j < SOVEREIGNS.length; j++) {
        // first archetype deck of each sovereign
        const deckOf = (sovIndex: number) => testDecks[sovIndex * 2];
        // two games with alternating starting sides via seeds
        for (const seed of [9000 + i * 7 + j, 17000 + i * 11 + j]) {
          const r = simulateMatch(
            deckOf(i),
            deckOf(j),
            seed,
            3,
            3,
          );
          expect(r.turns).toBeGreaterThan(0);
          expect(r.turns).toBeLessThanOrEqual(60);
          expect(['draw', 0, 1]).toContain(r.winner);
          expect(r.termination).not.toBe('stall');
        }
      }
    }
  });

  it('mirror matches end without illegal states', () => {
    for (let i = 0; i < SOVEREIGNS.length; i++) {
      const deck = testDecks[i * 2];
      const r = simulateMatch(deck, deck, 4242 + i, 3, 3);
      expect(r.termination === 'defeat' || r.termination === 'deckout' || r.termination === 'turn-cap').toBe(true);
    }
  });
});
