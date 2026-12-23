import { describe, it, expect } from 'vitest';
import { createGame, applyAction, mulliganCostFor } from '../engine';
import { CFG } from '../constants';
import { makeGame, DEFAULT_CHAMPION, VANILLA } from '../../testing/helpers';

// ============================================================
// The opening mulligan — redraw your starting hand at an
// escalating Health cost (the cost of perfection):
//   redraw #1 costs 2 Health, redraw #2 costs 4 Health,
//   max two redraws per player, then the game begins.
// Decisions run in player order: the starting player first.
// ============================================================

function newGame(seed = 101, noMulligan = false) {
  return createGame({
    deckA: Array(39).fill(VANILLA),
    deckB: Array(39).fill(VANILLA),
    championA: DEFAULT_CHAMPION,
    championB: DEFAULT_CHAMPION,
    seed,
    startingPlayer: 0,
    humanPlayer: 0,
    vsAi: false,
    silent: false,
    noMulligan,
  });
}

function answer(s: ReturnType<typeof newGame>, player: 0 | 1, take: boolean) {
  return applyAction(s, { t: 'mulligan', player, take });
}

describe('opening mulligan', () => {
  it('opens with a mulligan window for the starting player', () => {
    const s = newGame();
    expect(s.phase).toBe('mulligan');
    expect(s.pending?.kind).toBe('mulligan');
    expect(s.pending?.player).toBe(0);
    expect(s.pending?.mulliganCost).toBe(CFG.mulliganCosts[0]);
    expect(s.players[0].mulligans).toBe(0);
    expect(s.players[0].mulliganKept).toBe(false);
    expect(s.players[1].mulliganKept).toBe(false);
  });

  it('keeping the hand advances to the other player, then the game begins', () => {
    let s = newGame(103);
    s = answer(s, 0, false);
    expect(s.players[0].mulliganKept).toBe(true);
    expect(s.pending?.kind).toBe('mulligan');
    expect(s.pending?.player).toBe(1); // second player decides next
    s = answer(s, 1, false);
    expect(s.players[1].mulliganKept).toBe(true);
    expect(s.phase).toBe('dawn');
    expect(s.turn).toBe(1);
    expect(s.active).toBe(0);
  });

  it('a redraw pays the Health cost and deals a fresh hand of the same size', () => {
    let s = newGame(107);
    const handBefore = [...s.players[0].hand.map((c) => c.cardId)];
    const deckBefore = s.players[0].deck.length;
    s = answer(s, 0, true);
    expect(s.players[0].health).toBe(CFG.startingHealth - CFG.mulliganCosts[0]);
    expect(s.players[0].mulligans).toBe(1);
    expect(s.stats.mulligans[0]).toBe(1);
    expect(s.players[0].hand.length).toBe(handBefore.length);
    expect(s.players[0].deck.length).toBe(deckBefore); // shuffled back, then drawn
    // the same player may redraw again — at the higher cost
    expect(s.pending?.kind).toBe('mulligan');
    expect(s.pending?.player).toBe(0);
    expect(s.pending?.mulliganCost).toBe(CFG.mulliganCosts[1]);
  });

  it('the escalating costs match the configuration (2 then 4)', () => {
    expect(CFG.mulliganCosts).toEqual([2, 4]);
    expect(CFG.maxMulligans).toBe(2);
    const s = newGame(109);
    expect(mulliganCostFor(s.players[0])).toBe(2);
    expect(mulliganCostFor(s.players[1])).toBe(2);
  });

  it('running out of redraws keeps the hand automatically', () => {
    let s = newGame(113);
    s = answer(s, 0, true); // -2
    s = answer(s, 0, true); // -4 → at the cap
    expect(s.players[0].mulligans).toBe(2);
    expect(s.players[0].mulliganKept).toBe(true); // auto-keep at the cap
    expect(s.players[0].health).toBe(CFG.startingHealth - 6);
    expect(s.pending?.player).toBe(1); // second player's turn to decide
  });

  it('each player decides independently', () => {
    let s = newGame(127);
    s = answer(s, 0, true); // player 0 redraws once
    s = answer(s, 0, false); // then keeps
    s = answer(s, 1, true); // player 1 redraws once
    s = answer(s, 1, true); // …and again (paying 4)
    s = answer(s, 1, false); // cap reached — auto-kept, this is a no-op window check
    expect(s.phase).toBe('dawn');
    expect(s.players[0].health).toBe(CFG.startingHealth - 2);
    expect(s.players[1].health).toBe(CFG.startingHealth - 6);
    expect(s.stats.mulligans).toEqual([1, 2]);
  });

  it('illegal mulligan actions are rejected (wrong player, no redraws left)', () => {
    let s = newGame(131);
    // wrong player
    const bad = applyAction(s, { t: 'mulligan', player: 1, take: false });
    expect(bad).toBe(s); // state untouched: illegal action rejected
    // exhaust the redraws, then try again
    s = answer(s, 0, true);
    s = answer(s, 0, true);
    expect(s.players[0].mulliganKept).toBe(true);
    // player 0 kept; trying to redraw anyway must not change the state
    const again = applyAction(s, { t: 'mulligan', player: 0, take: true });
    expect(again.players[0].mulligans).toBe(2);
  });

  it('the redrawn deck is deterministic for the same seed', () => {
    const run = () => {
      let s = newGame(137);
      s = answer(s, 0, true);
      return s.players[0].hand.map((c) => c.uid).join(',');
    };
    expect(run()).toBe(run());
  });

  it('noMulligan skips the phase entirely (fast simulations)', () => {
    const s = newGame(139, true);
    expect(s.phase).toBe('dawn');
    expect(s.turn).toBe(1);
    expect(s.players[0].mulliganKept).toBe(true);
    expect(s.players[1].mulliganKept).toBe(true);
  });

  it('makeGame helper starts directly in the first Dawn', () => {
    const s = makeGame();
    expect(s.phase).toBe('dawn');
    expect(s.pending?.kind).toBe('priority');
  });
});
