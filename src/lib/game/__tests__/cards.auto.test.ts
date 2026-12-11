import { describe, it, expect } from 'vitest';
import { ALL_CARDS } from '../registry';
import { testCard } from '../../testing/cardHarness';

// ============================================================
// Suite B — individual card tests with automatic discovery.
// Every card registered in the pool is exercised by the harness
// (play/resolution oracle, rejections, type-specific behavior,
// trigger firing, activated abilities). A new card cannot escape
// coverage: it is discovered from the registry.
// ============================================================

describe('per-card automated tests (suite B)', () => {
  const results = ALL_CARDS.map((c) => testCard(c.id));
  const failing = results.filter((r) => !r.pass);

  it('every registered card passes its full scenario profile', () => {
    expect(failing).toEqual([]);
  });

  it('covers 100% of the registered card pool', () => {
    expect(results.length).toBe(ALL_CARDS.length);
    expect(results.every((r) => r.scenarios.length >= 3)).toBe(true);
  });

  // Per-card reporting: one `it` per card keeps failure output granular
  for (const r of results) {
    it(`${r.cardId} — ${r.name} (${r.type}, ${r.domain})`, () => {
      const failed = r.scenarios.filter((s) => !s.ok);
      if (failed.length > 0) {
        throw new Error(
          `failed scenarios: ${failed.map((f) => `${f.name}: ${f.error}`).join('; ')}`,
        );
      }
    });
  }
});
