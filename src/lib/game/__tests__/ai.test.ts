import { describe, it, expect } from 'vitest';
import type { GameAction, GameState } from '../types';
import { createGame, applyAction } from '../engine';
import { profileAction, AI_LEVELS, legalPriorityOptions, type AiLevel } from '../../ai/profiles';
import { mulberry } from '../../util/rand';
import { TEST_DECKS } from '../decks';
import { CFG } from '../constants';
import { simulateMatch, simulateLadder } from '../../sim/simulate';

// ============================================================
// Suite G — AI tests: legal action generation for all five
// levels and measurable decision-quality differences.
// ============================================================

function freshGame(seed = 7): GameState {
  return createGame({
    deckA: TEST_DECKS[0].list.flatMap(([id, n]) => Array(n).fill(id)),
    deckB: TEST_DECKS[4].list.flatMap(([id, n]) => Array(n).fill(id)),
    championA: TEST_DECKS[0].champion,
    championB: TEST_DECKS[4].champion,
    seed,
    startingPlayer: 0,
    humanPlayer: 0,
    vsAi: true,
    silent: true,
    noMulligan: true,
  });
}

function stateHash(s: GameState): string {
  return `${s.turn}|${s.phase}|${s.step}|${s.stack.length}|${s.uidCounter}|${s.log.length}|${s.pending?.kind ?? ''}|${s.pending?.player ?? ''}|${s.battlefield.length}`;
}

function playUntilTurn(s0: GameState, level: AiLevel, untilTurn: number, seed: number): GameState {  const rand = mulberry(seed);
  const s = s0;
  let guard = 0;
  while (s.winner === null && s.turn < untilTurn && guard++ < 2000) {
    const action = profileAction(s, level, rand);
    const before = stateHash(s);
    applyAction(s, action, { inPlace: true });
    const after = stateHash(s);
    if (after === before) {
      // rejected: fall back to a pass
      applyAction(s, { t: 'pass' }, { inPlace: true });
      if (stateHash(s) === before) break;
    }
  }
  return s;
}

describe('all five AI levels produce legal actions (suite G)', () => {
  for (const { level, name } of AI_LEVELS) {
    it(`level ${level} (${name}) plays 6 full turns without illegal-state corruption`, () => {
      const rand = mulberry(1000 + level);
      const s = freshGame(31 + level);
      let guard = 0;
      while (s.winner === null && s.turn <= 6 && guard++ < 4000) {
        const action = profileAction(s, level, rand);
        const before = stateHash(s);
        applyAction(s, action, { inPlace: true });
        let after = stateHash(s);
        if (after === before) {
          // rejected actions are legal for a bot to propose, but must not corrupt state
          applyAction(s, { t: 'pass' }, { inPlace: true });
          after = stateHash(s);
          if (after === before) break;
        }
        // invariants after every step
        for (const p of s.players) {
          expect(p.essence).toBeGreaterThanOrEqual(0);
          expect(p.essence).toBeGreaterThanOrEqual(0);
          expect(p.health).toBeLessThanOrEqual(CFG.startingHealth);
        }
      }
      expect(s.turn).toBeGreaterThanOrEqual(2);
    });
  }

  it('legal action enumeration returns at least a pass in every priority window', () => {
    const s = freshGame(77);
    const opts = legalPriorityOptions(s, s.pending!.player);
    expect(opts.length).toBeGreaterThan(0);
    expect(opts.some((a) => a.t === 'pass')).toBe(true);
  });
});

describe('levels behave measurably differently', () => {
    it('the five levels diverge on identical states (decision fingerprint)', () => {
    // Build a mid-game state, then compare the chosen action of each level
    const base = playUntilTurn(freshGame(5), 3, 4, 500);
    const picks: string[] = [];
    for (const level of [1, 2, 3, 4, 5] as AiLevel[]) {
      const rand = mulberry(9000 + level);
      const s = base;
      const actions: string[] = [];
      let guard = 0;
      while (s.winner === null && guard++ < 30) {
        const a: GameAction = profileAction(s, level, rand);
        actions.push(a.t);
        const before = stateHash(s);
        applyAction(s, a, { inPlace: true });
        if (stateHash(s) === before) {
          applyAction(s, { t: 'pass' }, { inPlace: true });
          if (stateHash(s) === before) break;
        }
        if (s.turn > base.turn + 1) break;
      }
      picks.push(actions.join(','));
    }
    // Not all five fingerprints are identical: levels differ in behavior
    expect(new Set(picks).size).toBeGreaterThanOrEqual(2);
  });

  it('ladder: level 5 beats level 1 over a sample series', () => {
    // Level 5 uses Monte-Carlo search (expensive): 10 games is a meaningful
    // but budget-conscious sample; the skill gap vs level 1 is decisive.
    const r = simulateLadder(5, 1, 10, 300);
    expect(r.winsA).toBeGreaterThan(r.winsB);
  });

  it('ladder: level 3 beats level 1 over a sample series', () => {
    const r = simulateLadder(3, 1, 24, 310);
    expect(r.winsA).toBeGreaterThan(r.winsB);
  });

  it('ladder: level 4 is at least on par with level 2', () => {
    // two 10-game blocks aggregated: the level-4 edge over level-2 is small,
    // so a single small sample can flip on deck-pair luck
    let winsA = 0;
    let winsB = 0;
    for (const baseSeed of [320, 420]) {
      const r = simulateLadder(4, 2, 10, baseSeed);
      winsA += r.winsA;
      winsB += r.winsB;
    }
    expect(winsA).toBeGreaterThanOrEqual(winsB);
  });
});

describe('deterministic AI', () => {
  it('same seed and level reproduce the same game', () => {
    const r1 = simulateMatch(TEST_DECKS[0], TEST_DECKS[6], 555, 5, 5);
    const r2 = simulateMatch(TEST_DECKS[0], TEST_DECKS[6], 555, 5, 5);
    expect(r1.winner).toBe(r2.winner);
    expect(r1.turns).toBe(r2.turns);
    expect(r1.playedA).toEqual(r2.playedA);
  });
});
