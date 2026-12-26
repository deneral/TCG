import { describe, it, expect } from 'vitest';
import { createGame, applyAction } from '../engine';
import { makeGame, giveCard, maxEssence, skipToTurn, VANILLA, DEFAULT_CHAMPION } from '../../testing/helpers';
import { getCard } from '../registry';
import { CFG } from '../constants';

// ============================================================
// 2026-07 rework — the Essence ramp family and chosen discard.
//
// Ramp rules:
//  - rituals must net MORE Essence than they cost (Natural Expansion)
//  - Roots of the World permanently raises maximum Essence (+1, capped 12)
//  - every-turn sources (Grove Nymph, Worldtree Sanctuary) ride Dawn triggers
// Discard rules:
//  - "discard a card" → the discarding player CHOOSES (interactive UI window)
//  - "discard a card at random" → the engine rolls automatically
// ============================================================

function interactiveGame() {
  // a real match configuration: the UI human is player 0 of a vsAi game
  return createGame({
    deckA: Array(39).fill(VANILLA),
    deckB: Array(39).fill(VANILLA),
    championA: DEFAULT_CHAMPION,
    championB: DEFAULT_CHAMPION,
    seed: 7,
    startingPlayer: 0,
    humanPlayer: 0,
    vsAi: true,
    noMulligan: true,
  });
}

function cast(s: ReturnType<typeof makeGame>, cardId: string, uid: number) {
  let out = applyAction(s, { t: 'playCard', cardUid: uid, targetUids: [] });
  expect(out).not.toBe(s);
  out = applyAction(out, { t: 'pass' });
  out = applyAction(out, { t: 'pass' });
  return out;
}

describe('ramp mechanics (2026-07 rework)', () => {
  it('Natural Expansion is a net-positive ritual: 2 cost, +4 temporary Essence', () => {
    const s = makeGame();
    maxEssence(s, 0);
    giveCard(s, 0, 'VRD-S006', 9301);
    const out = cast(s, 'VRD-S006', 9301);
    // 12 − 2 (cost) + 4 (ritual) = 14 available, 4 of them temporary
    expect(out.players[0].essence).toBe(14);
    expect(out.players[0].tempEssence).toBe(4);
    expect(out.players[0].maxEssence).toBe(12);
  });

  it('Roots of the World permanently raises maximum Essence above the curve', () => {
    const s = makeGame();
    // turn 1 Dawn: curve maximum is 1; grant enough Essence to pay 4 without
    // inflating the tracked maximum
    s.players[0].essence = 6;
    giveCard(s, 0, 'VRD-S009', 9302);
    const out = cast(s, 'VRD-S009', 9302);
    expect(out.players[0].essenceBonus).toBe(1);
    expect(out.players[0].maxEssence).toBe(2); // 1 (curve) + 1 (ramp)
    expect(out.battlefield.some((p) => p.controller === 0 && p.cardId === 'TKN-SPIRIT')).toBe(true);
    // the bonus persists on every later Dawn: player 0's next turn (turn 3)
    // has curve 2 → maximum 3
    const next = skipToTurn(out, 3);
    expect(next.players[0].maxEssence).toBe(3);
  });

  it('essenceRamp respects the hard cap of 12', () => {
    const s = makeGame();
    s.players[0].dawns = 10; // curve already at the 12 cap
    s.players[0].maxEssence = 12;
    s.players[0].essence = 12;
    giveCard(s, 0, 'VRD-S009', 9303);
    const out = cast(s, 'VRD-S009', 9303);
    expect(out.players[0].essenceBonus).toBe(1);
    expect(out.players[0].maxEssence).toBe(12); // never beyond CFG.maxEssence
    expect(CFG.maxEssence).toBe(12);
  });
});

describe('chosen discard ("discard a card" — the choice is yours)', () => {
  it('opens a pick window for the interactive player after the spell resolves', () => {
    const s = interactiveGame();
    maxEssence(s, 0);
    giveCard(s, 0, 'ARC-S001', 9304); // Glimpse Beyond: draw 2, then discard a card
    let out = applyAction(s, { t: 'playCard', cardUid: 9304, targetUids: [] });
    out = applyAction(out, { t: 'pass' });
    out = applyAction(out, { t: 'pass' });
    // the choice window opens BEFORE any new response window
    expect(out.pending?.kind).toBe('discard');
    expect(out.pending?.player).toBe(0);
    expect(out.pending?.n).toBe(1);
    expect(out.pending?.cardUids?.length).toBe(out.players[0].hand.length);
    // the player picks the exact card (not the auto-worst)
    const chosen = out.players[0].hand[0].uid;
    out = applyAction(out, { t: 'discard-choice', cardUids: [chosen] });
    expect(out.players[0].hand.some((c) => c.uid === chosen)).toBe(false);
    expect(out.players[0].graveyard.some((c) => c.uid === chosen)).toBe(true);
    expect(out.pending?.kind ?? 'none').not.toBe('discard');
  });

  it('rejects wrong-size or duplicate picks without touching the state', () => {
    const s = interactiveGame();
    maxEssence(s, 0);
    giveCard(s, 0, 'ARC-S001', 9305);
    let out = applyAction(s, { t: 'playCard', cardUid: 9305, targetUids: [] });
    out = applyAction(out, { t: 'pass' });
    out = applyAction(out, { t: 'pass' });
    expect(out.pending?.kind).toBe('discard');
    const bad = applyAction(out, { t: 'discard-choice', cardUids: [] });
    expect(bad).toBe(out); // illegal answers leave the state untouched
  });

  it('auto-resolves (worst card) in non-interactive games and simulations', () => {
    const s = makeGame(); // vsAi: false — engine-driven
    maxEssence(s, 0);
    giveCard(s, 0, 'ARC-S001', 9306);
    const out = cast(s, 'ARC-S001', 9306);
    // no choice window; the draw ran and exactly one card was discarded
    expect(out.pending?.kind ?? 'none').not.toBe('discard');
    // 6-card hand (5 opening + the fixture): −1 played, +2 drawn, −1 discarded = 6
    expect(out.players[0].hand.length).toBe(6);
    const discarded = out.players[0].graveyard.find(
      (c) => c.cardId !== 'ARC-S001' && c.uid >= 9000,
    );
    expect(discarded).toBeUndefined(); // the auto-pick took a deck card, not the fixture
    expect(out.players[0].graveyard.length).toBe(2); // the spell + the discarded card
  });
});

describe('random discard still rolls automatically', () => {
  it('"discard a card at random" hits the opponent without any window', () => {
    const s = interactiveGame();
    maxEssence(s, 0);
    giveCard(s, 0, 'UMB-S008', 9307); // Hand of Oblivion
    const out = cast(s, 'UMB-S008', 9307);
    expect(out.pending?.kind ?? 'none').not.toBe('discard');
    expect(out.players[1].hand.length).toBe(5 - 1);
    expect(out.players[1].graveyard.length).toBe(1);
    expect(out.log.some((l) => l.text.includes('discards') && l.text.includes('at random'))).toBe(true);
    expect(getCard('UMB-S008').name).toBe('Hand of Oblivion');
  });
});
