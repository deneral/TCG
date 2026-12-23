import { describe, it, expect } from 'vitest';
import type { GameState } from '../types';
import { createGame, applyAction } from '../engine';
import { createPermFromId } from '../effects';
import { profileAction } from '../../ai/profiles';
import { mulberry } from '../../util/rand';
import { simulateMatch } from '../../sim/simulate';

import { TEST_DECKS } from '../decks';

// ============================================================
// Suite L — stress tests: long game sequences, adversarial
// states (full board, max resources, empty decks), loop guards
// and timing budgets.
// ============================================================

describe('stress tests (suite L)', () => {
  it('a long AI-vs-AI session stays healthy (20 consecutive matches)', () => {
    // simulateMatch contains the full integrity loop (stall guard, turn cap,
    // deterministic termination); 20 matches back to back exercise it.
    for (let g = 0; g < 20; g++) {
      const deckA = TEST_DECKS[g % TEST_DECKS.length];
      const deckB = TEST_DECKS[(g + 3) % TEST_DECKS.length];
      const r = simulateMatch(deckA, deckB, 30000 + g, 3, 3);
      expect(r.winner === null || ['draw', 0, 1].includes(r.winner)).toBe(true);
      expect(r.termination).not.toBe('stall');
      expect(r.turns).toBeLessThanOrEqual(60);
    }
  });

  it('adversarial board: 20 creatures per side resolves combat', () => {
    const s = createGame({
      deckA: Array(39).fill('VRD-C009'),
      deckB: Array(39).fill('VRD-C009'),
      championA: 'EMB-C021',
      championB: 'EMB-C021',
      seed: 999,
      startingPlayer: 0,
      humanPlayer: 0,
      vsAi: false,
      noMulligan: true,
    });
    for (let i = 0; i < 20; i++) {
      const a = createPermFromId(s, 'TKN-SPIRIT', 0, 0, 'effect');
      a.sick = false;
      const b = createPermFromId(s, 'TKN-FORGED', 1, 1, 'effect');
      b.sick = false;
    }
    let cur = s;
    let guard = 0;
    while (cur.phase !== 'battle' && guard++ < 50) cur = applyAction(cur, { t: 'pass' });
    // declare all-out attack
    const attackers = cur.battlefield
      .filter((p) => p.controller === 0 && p.type === 'creature')
      .map((p) => ({ uid: p.uid, target: 'champion' as const }));
    cur = applyAction(cur, { t: 'attackers', attacks: attackers });
    // run to the end of combat
    guard = 0;
    while (cur.phase === 'battle' && guard++ < 200) {
      if (cur.pending?.kind === 'attackers') cur = applyAction(cur, { t: 'attackers', attacks: [] });
      else if (cur.pending?.kind === 'blockers') cur = applyAction(cur, { t: 'blockers', blocks: [] });
      else cur = applyAction(cur, { t: 'pass' });
    }
    expect(['dusk', 'dawn']).toContain(cur.phase);
  });

  it('max resources + empty deck ends by deck-out, not by exception', () => {
    const s = createGame({
      deckA: Array(39).fill('VRD-C009'),
      deckB: Array(39).fill('VRD-C009'),
      championA: 'EMB-C021',
      championB: 'EMB-C021',
      seed: 998,
      startingPlayer: 0,
      humanPlayer: 0,
      vsAi: false,
      noMulligan: true,
    });
    for (const p of s.players) {
      p.essence = 10;
      p.maxEssence = 10;
      p.deck = []; // force deck-out on the next draw
    }
    let cur = s;
    let guard = 0;
    while (cur.winner === null && guard++ < 200) {
      if (cur.pending?.kind === 'attackers') cur = applyAction(cur, { t: 'attackers', attacks: [] });
      else if (cur.pending?.kind === 'blockers') cur = applyAction(cur, { t: 'blockers', blocks: [] });
      else if (cur.pending?.kind === 'discard-dusk') {
        const uids = (cur.pending.cardUids ?? []).slice(0, cur.players[cur.pending.player].hand.length - 7);
        cur = applyAction(cur, { t: 'discard-dusk', cardUids: uids });
      } else cur = applyAction(cur, { t: 'pass' });
    }
    expect(cur.winner).not.toBeNull();
  });

  it('every Champion-led deck survives a head-to-head marathon (2 games each, all mono pairs)', () => {
    const leads = [0, 2, 4, 6, 8]; // the five mono-color Champion lead decks
    for (const i of leads) {
      for (const j of leads) {
        if (i >= j) continue;
        const a = TEST_DECKS[i];
        const b = TEST_DECKS[j];
        const rand = mulberry(7000 + i * 5 + j);
        for (const seed of [7000 + i * 5 + j, 8000 + i * 5 + j]) {
          const s = createGame({
            deckA: a.list.flatMap(([id, n]) => Array(n).fill(id)),
            deckB: b.list.flatMap(([id, n]) => Array(n).fill(id)),
            championA: a.champion,
            championB: b.champion,
            seed,
            startingPlayer: 0,
            humanPlayer: 0,
            vsAi: true,
            silent: true,
            noMulligan: true,
          });
          let cur: GameState = s;
          let guard = 0;
          while (cur.winner === null && guard++ < 20000) {
            const action = profileAction(cur, 3, rand);
            const next = applyAction(cur, action, { inPlace: true });
            cur = next === cur ? applyAction(cur, { t: 'pass' }, { inPlace: true }) : next;
            if (cur === s && guard > 19999) break;
          }
          expect(cur.winner).not.toBeNull();
        }
      }
    }
  });
});
