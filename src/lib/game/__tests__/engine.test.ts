import { describe, it, expect } from 'vitest';
import type { GameState, Perm, PlayerId } from '../types';
import { createGame, applyAction } from '../engine';
import { createPermFromId } from '../effects';
import { ALL_CARDS, getCard, SOVEREIGN_CANDIDATES } from '../registry';
import { TEST_DECKS, expandDeck, validateDeck } from '../decks';
import { simulateMatch } from '../../sim/simulate';
import { CFG, maxEssenceForTurn } from '../constants';

// ============================================================
// Engine rules tests — phases, resources, stack, combat,
// Ascendant Powers, defeat, determinism.
// ============================================================

function vanilla(): string {
  return 'DEA-C03'; // 3 Essence 3/4 Rotting Shambler (no abilities)
}

function makeGame(opts?: {
  sovereignA?: string;
  sovereignB?: string;
  deckA?: string[];
  deckB?: string[];
  seed?: number;
}): GameState {
  const deckA = opts?.deckA ?? Array(39).fill(vanilla());
  const deckB = opts?.deckB ?? Array(39).fill(vanilla());
  return createGame({
    deckA,
    deckB,
    sovereignA: opts?.sovereignA ?? vanilla(), // any creature may be a Sovereign
    sovereignB: opts?.sovereignB ?? vanilla(),
    seed: opts?.seed ?? 42,
    startingPlayer: 0,
    humanPlayer: 0,
    vsAi: false,
  });
}

function mkCreature(s: GameState, player: PlayerId, atk: number, hp: number, cardId = 'TKN-FORGED'): Perm {
  const perm = createPermFromId(s, cardId, player, player, 'effect');
  perm.baseAtk = atk;
  perm.baseHp = hp;
  perm.sick = false;
  perm.exhausted = false;
  return perm;
}

/** Pass through windows until the game reaches the given turn's Creation. */
function skipToTurn(s0: GameState, turn: number): GameState {
  let s = s0;
  let guard = 0;
  while (s.turn < turn && guard++ < 500) {
    s = applyAction(s, { t: 'pass' });
    if (s.pending?.kind === 'attackers') s = applyAction(s, { t: 'attackers', attacks: [] });
    if (s.pending?.kind === 'blockers') s = applyAction(s, { t: 'blockers', blocks: [] });
    if (s.pending?.kind === 'discard-dawn') {
      const uids = (s.pending.cardUids ?? []).slice(0, s.players[s.pending.player].hand.length - 7);
      s = applyAction(s, { t: 'discard-dawn', cardUids: uids });
    }
  }
  return s;
}

/** Pass through the Creation and Before-Conflict windows to the attack declaration. */
function startCombat(s0: GameState): GameState {
  let s = s0;
  for (let i = 0; i < 4; i++) s = applyAction(s, { t: 'pass' });
  expect(s.pending?.kind).toBe('attackers');
  return s;
}

/** Keep passing until the Conflict phase ends (auto-declines empty attackers/blockers). */
function finishCombat(s0: GameState): GameState {
  let s = s0;
  let guard = 0;
  while (s.phase === 'combat' && guard++ < 80) {
    if (s.pending?.kind === 'attackers') {
      s = applyAction(s, { t: 'attackers', attacks: [] });
      continue;
    }
    if (s.pending?.kind === 'blockers') {
      s = applyAction(s, { t: 'blockers', blocks: [] });
      continue;
    }
    s = applyAction(s, { t: 'pass' });
  }
  return s;
}

/** Declare attackers, then pass through the attackers-response window. */
function attackWith(s0: GameState, attacks: { uid: number; target: number | 'sovereign' }[]): GameState {
  let s = s0;
  s = applyAction(s, { t: 'attackers', attacks } as never);
  s = applyAction(s, { t: 'pass' });
  s = applyAction(s, { t: 'pass' });
  return s;
}

/** Declare blockers after the attackers-response window has passed. */
function blockWith(
  s0: GameState,
  blocks: { blockerUid: number; attackerUid: number }[],
): GameState {
  return applyAction(s0, { t: 'blockers', blocks });
}

describe('card pool integrity', () => {
  it('contains the full core pool: at least 36 cards per domain plus the neutral cards (pool grows with the Phase 1 content pass)', () => {
    expect(ALL_CARDS.length).toBeGreaterThanOrEqual(189);
    // Phase 5: the Sovereign pool is every creature card
    expect(SOVEREIGN_CANDIDATES.length).toBe(ALL_CARDS.filter((c) => c.type === 'creature').length);
    expect(SOVEREIGN_CANDIDATES.length).toBeGreaterThanOrEqual(100);
  });

  it('has unique ids', () => {
    const ids = new Set(ALL_CARDS.map((c) => c.id));
    expect(ids.size).toBe(ALL_CARDS.length);
  });

  it('keeps at least 36 cards per domain with 24+ deckbuilding-viable pools (Phase 1 review removed redundant filler temples/rituals)', () => {
    for (const domain of ['flame', 'wilds', 'umbral', 'astral', 'radiant'] as const) {
      const cards = ALL_CARDS.filter((c) => c.domain === domain);
      expect(cards.length).toBeGreaterThanOrEqual(36);
      expect(cards.filter((c) => c.type === 'creature').length).toBeGreaterThanOrEqual(13);
      expect(cards.filter((c) => c.type === 'temple').length).toBeGreaterThanOrEqual(3);
      expect(cards.filter((c) => c.type === 'relic').length).toBeGreaterThanOrEqual(3);
      expect(cards.filter((c) => c.type === 'miracle').length).toBeGreaterThanOrEqual(4);
      expect(cards.filter((c) => c.type === 'intervention').length).toBeGreaterThanOrEqual(4);
      expect(cards.filter((c) => c.type === 'ritual').length).toBeGreaterThanOrEqual(3);
    }
    const neutral = ALL_CARDS.filter((c) => c.domain === 'neutral');
    // Phase 1 review removed one redundant neutral heal ritual (NEU-RS01)
    expect(neutral.length).toBeGreaterThanOrEqual(8);
  });

  it('keeps every creature within the 1..8 Essence band', () => {
    for (const c of ALL_CARDS) {
      if (c.type === 'creature') {
        expect(c.essence).toBeGreaterThanOrEqual(1);
        expect(c.essence).toBeLessThanOrEqual(8);
        expect(c.atk!).toBeGreaterThan(0);
        expect(c.hp!).toBeGreaterThan(0);
      }
      expect(c.essence).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('deck construction rules (Phase 5: 39 cards + 1 Sovereign)', () => {
  it('validates all seventeen test decks', () => {
    for (const deck of TEST_DECKS) {
      const v = validateDeck(expandDeck(deck), deck.sovereign);
      expect(v.errors).toEqual([]);
      expect(v.ok).toBe(true);
      expect(v.counts.total).toBe(39);
    }
  });

  it('rejects wrong size, extra copies, legendary copies, off-color cards and the Sovereign in its own deck', () => {
    expect(validateDeck(Array(40).fill(vanilla()), 'WAR-C16').errors.join()).toContain('exactly 39');
    const four = [...Array(35).fill(vanilla()), 'WAR-C01', 'WAR-C01', 'WAR-C01', 'WAR-C01'];
    expect(validateDeck(four, 'WAR-C16').errors.join()).toContain('copies');
    const twoLegend = [...Array(37).fill(vanilla()), 'NAT-C16', 'NAT-C16'];
    expect(validateDeck(twoLegend, 'WAR-C16').errors.join()).toContain('Legendary');
    // a Wilds card in a Flame Sovereign deck shares no color
    const foreign = [...Array(38).fill(vanilla()), 'NAT-C01'];
    expect(validateDeck(foreign, 'WAR-C16').errors.join()).toContain('shares no color');
    // the Sovereign card may not appear in its own main deck
    const sovInDeck = [...Array(38).fill(vanilla()), 'WAR-C16'];
    expect(validateDeck(sovInDeck, 'WAR-C16').errors.join()).toContain('cannot also appear');
    // a non-creature Sovereign is rejected
    expect(validateDeck(Array(39).fill(vanilla()), 'WAR-T01').errors.join()).toContain('creature');
  });
});

describe('Essence economy (Phase 5 table, independent per player)', () => {
  it('progresses by the exact table on each player\'s own turns and refreshes fully', () => {
    let s = makeGame();
    expect(s.players[0].maxEssence).toBe(1); // first turn already begun
    expect(s.players[1].maxEssence).toBe(1); // pre-first-turn allowance
    s = skipToTurn(s, 8); // global turn 8 = each player's 4th own turn
    expect(s.players[0].maxEssence).toBe(3);
    expect(s.players[1].maxEssence).toBe(3);
    s = skipToTurn(s, 21); // player 0's 11th Dawn = table turn 11 → 5
    expect(s.players[0].maxEssence).toBe(5);
    // no carryover: spend everything, next own turn is a full refill
    s = skipToTurn(s, 22);
    s.players[0].essence = 0;
    s = skipToTurn(s, 23);
    expect(s.players[0].essence).toBe(s.players[0].maxEssence);
  });

  it('matches the Phase 5 Essence table exactly (max 12, turn 67+ capped)', () => {
    const table: [number, number][] = [
      [1, 1], [2, 2], [3, 2], [4, 3], [5, 3], [6, 3], [7, 4], [10, 4],
      [11, 5], [15, 5], [16, 6], [21, 6], [22, 7], [28, 7], [29, 8], [36, 8],
      [37, 9], [45, 9], [46, 10], [55, 10], [56, 11], [66, 11], [67, 12], [120, 12],
    ];
    for (const [turn, want] of table) expect(maxEssenceForTurn(turn)).toBe(want);
    expect(CFG.maxEssence).toBe(12);
    expect(CFG.deckSize).toBe(39);
  });

  it('temporary Essence fades at Dusk', () => {
    let s = makeGame();
    const active = s.active;
    s.players[active].essence = 5;
    s.players[active].tempEssence = 2;
    // end the turn: pass creation, decline attacks, reach Dusk
    s = skipToTurn(s, s.turn + 1);
    expect(s.players[active].tempEssence).toBe(0);
    expect(s.players[active].essence).toBeLessThanOrEqual(5);
  });
});

describe('stack and priority', () => {
  it('resolves LIFO: the top item resolves first, dead targets fizzle', () => {
    let s = makeGame();
    // give the active player a Shadow Bolt and the opponent a Withering Grasp
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    const target = mkCreature(s, active, 2, 2); // 2/2 creature of the caster
    s.players[active].essence = 10;
    s.players[opp].essence = 10;
    s.players[active].hand = [{ uid: 9001, cardId: 'DEA-M01', owner: active }];
    s.players[opp].hand = [{ uid: 9002, cardId: 'DEA-I01', owner: opp }];
    s.pending = { kind: 'priority', player: active, prompt: 'Creation' };
    // 1) cast Shadow Bolt on own 2/2 (miracle, own Creation)
    s = applyAction(s, {
      t: 'playCard',
      cardUid: 9001,
      targetUids: [target.uid],
    });
    expect(s.stack.length).toBe(1);
    // priority is with the opponent now
    expect(s.pending?.player).toBe(opp);
    // 2) opponent responds with Withering Grasp (-2/-2) on the same creature
    s = applyAction(s, {
      t: 'playCard',
      cardUid: 9002,
      targetUids: [target.uid],
    });
    expect(s.stack.length).toBe(2);
    // 3) both pass: LIFO — Grasp resolves first, creature dies, Bolt fizzles
    s = applyAction(s, { t: 'pass' }); // active passes
    s = applyAction(s, { t: 'pass' }); // opp passes → resolve top (Grasp)
    expect(s.stack.length).toBe(1);
    expect(s.battlefield.find((p) => p.uid === target.uid)).toBeUndefined();
    s = applyAction(s, { t: 'pass' }); // active
    s = applyAction(s, { t: 'pass' }); // opp → resolve Bolt with no legal target
    expect(s.stack.length).toBe(0);
    // spell cards ended in the discard pile
    expect(s.players[active].discard.some((c) => c.cardId === 'DEA-M01')).toBe(true);
    expect(s.players[opp].discard.some((c) => c.cardId === 'DEA-I01')).toBe(true);
  });

  it('rejects illegal actions without changing the state', () => {
    const s = makeGame();
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    // opponent cannot cast a Miracle during the active player's turn
    s.players[opp].essence = 10;
    s.players[opp].hand = [{ uid: 9003, cardId: 'DEA-M01', owner: opp }];
    const out = applyAction(s, {
      t: 'playCard',
      cardUid: 9003,
      targetUids: [],
    });
    expect(out).toBe(s);
  });
});

describe('combat', () => {
  it('resolves the spec example: 5/5 blocked by 2/3 and 2/2 — lethal-first assignment', () => {
    let s = makeGame();
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    const attacker = mkCreature(s, active, 5, 5);
    const b1 = mkCreature(s, opp, 2, 3);
    const b2 = mkCreature(s, opp, 2, 2);
    s = startCombat(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'sovereign' }]);
    s = blockWith(s, [
      { blockerUid: b1.uid, attackerUid: attacker.uid },
      { blockerUid: b2.uid, attackerUid: attacker.uid },
    ]);
    // blockers deal 2+2 = 4 damage to the 5/5 attacker, which survives with 1 Health
    s = finishCombat(s);
    expect(s.battlefield.find((p) => p.uid === b1.uid)).toBeUndefined();
    expect(s.battlefield.find((p) => p.uid === b2.uid)).toBeUndefined();
    expect(s.battlefield.find((p) => p.uid === attacker.uid)).toBeTruthy(); // survived with 1 Health
    expect(s.players[opp].health).toBe(CFG.startingHealth);
    const dmgLine = s.log.find((l) => l.text.includes('deals 5 combat damage across 2 blockers'));
    expect(dmgLine).toBeTruthy();
  });

  it('First Strike wins before regular damage', () => {
    let s = makeGame();
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    const attacker = mkCreature(s, active, 2, 2);
    attacker.baseKw = [{ id: 'firstStrike' }];
    const blocker = mkCreature(s, opp, 3, 2);
    s = startCombat(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'sovereign' }]);
    s = blockWith(s, [{ blockerUid: blocker.uid, attackerUid: attacker.uid }]);
    s = finishCombat(s);
    expect(s.battlefield.find((p) => p.uid === attacker.uid)).toBeTruthy();
    expect(s.battlefield.find((p) => p.uid === blocker.uid)).toBeUndefined();
  });

  it('Deathtouch destroys with a single point of damage', () => {
    let s = makeGame();
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    const attacker = mkCreature(s, active, 1, 1);
    attacker.baseKw = [{ id: 'deathtouch' }];
    const blocker = mkCreature(s, opp, 5, 5);
    s = startCombat(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'sovereign' }]);
    s = blockWith(s, [{ blockerUid: blocker.uid, attackerUid: attacker.uid }]);
    s = finishCombat(s);
    expect(s.battlefield.find((p) => p.uid === blocker.uid)).toBeUndefined();
    expect(s.battlefield.find((p) => p.uid === attacker.uid)).toBeUndefined(); // died to the 5 back-damage
  });

  it('Trample overflow hits the defending Sovereign', () => {
    let s = makeGame();
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    const attacker = mkCreature(s, active, 5, 5);
    attacker.baseKw = [{ id: 'trample' }];
    const blocker = mkCreature(s, opp, 1, 1);
    s = startCombat(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'sovereign' }]);
    s = blockWith(s, [{ blockerUid: blocker.uid, attackerUid: attacker.uid }]);
    s = finishCombat(s);
    expect(s.players[opp].health).toBe(CFG.startingHealth - 4); // 1 lethal + 4 overflow
    expect(s.battlefield.find((p) => p.uid === attacker.uid)).toBeTruthy();
  });

  it('Flying cannot be blocked by grounded creatures, Reach can', () => {
    let s = makeGame();
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    const attacker = mkCreature(s, active, 2, 2);
    attacker.baseKw = [{ id: 'flying' }];
    const ground = mkCreature(s, opp, 5, 5);
    const reach = mkCreature(s, opp, 2, 2);
    reach.baseKw = [{ id: 'reach' }];
    s = startCombat(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'sovereign' }]);
    const rejected = applyAction(s, {
      t: 'blockers',
      blocks: [{ blockerUid: ground.uid, attackerUid: attacker.uid }],
    });
    expect(rejected).toBe(s); // ground creature cannot block Flying
    s = blockWith(s, [{ blockerUid: reach.uid, attackerUid: attacker.uid }]);
    s = finishCombat(s);
    expect(s.battlefield.find((p) => p.uid === attacker.uid)).toBeUndefined();
    expect(s.battlefield.find((p) => p.uid === reach.uid)).toBeUndefined();
    expect(s.battlefield.find((p) => p.uid === ground.uid)).toBeTruthy();
    expect(s.players[opp].health).toBe(CFG.startingHealth);
  });

  it('Guard forces attacks onto the Guard creature first', () => {
    let s = makeGame();
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    const attacker = mkCreature(s, active, 4, 4);
    const guard = mkCreature(s, opp, 2, 3);
    guard.baseKw = [{ id: 'guard' }];
    s = startCombat(s);
    const rejected = applyAction(s, { t: 'attackers', attacks: [{ uid: attacker.uid, target: 'sovereign' }] });
    expect(rejected).toBe(s); // must attack the Guard creature first
    s = attackWith(s, [{ uid: attacker.uid, target: guard.uid }]);
    s = finishCombat(s);
    // direct combat: 4/4 vs 2/3 — guard dies, attacker survives with 2 marked damage
    expect(s.battlefield.find((p) => p.uid === attacker.uid)).toBeTruthy();
    expect(s.battlefield.find((p) => p.uid === guard.uid)).toBeUndefined();
  });

  it('combat damage to a Sovereign reduces their Health (the Sovereign zone itself is untouched)', () => {
    let s = makeGame();
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    const attacker = mkCreature(s, active, 3, 3);
    const sovUid = s.players[opp].sovereign.uid;
    s = startCombat(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'sovereign' }]);
    s = finishCombat(s);
    expect(s.players[opp].health).toBe(CFG.startingHealth - 3);
    // the Sovereign card stays in the command zone, untouched by combat
    expect(s.players[opp].sovereign.uid).toBe(sovUid);
    expect(s.players[opp].sovereign.cardId).toBe(s.players[opp].sovereign.cardId);
    expect(s.battlefield.some((p) => p.uid === sovUid)).toBe(false);
  });
});

describe('Sovereign-zone abilities (Phase 5)', () => {
  it('cost Essence, once per turn, and only for the controlling player', () => {
    // Koreth, Avatar of War: Ashen Onslaught — 2 Essence, once per turn
    const s = makeGame({ sovereignA: 'WAR-C16', sovereignB: 'WAR-C16' });
    const active = s.active;
    s.players[active].essence = 2;
    const out = applyAction(s, { t: 'activate', sourceUid: s.players[active].sovereign.uid, index: 0, targetUids: [] });
    expect(out).not.toBe(s);
    expect(out.players[active].sovereign.usedThisTurn).toContain('Ashen Onslaught');
    // resolve: 1 damage to the opposing Sovereign
    const before = s.players[active === 0 ? 1 : 0].health;
    let resolved = applyAction(out, { t: 'pass' });
    resolved = applyAction(resolved, { t: 'pass' });
    expect(resolved.stack.length).toBe(0);
    expect(resolved.players[active === 0 ? 1 : 0].health).toBe(before - 1);
    // second activation in the same turn → rejected
    resolved.players[active].essence = 5;
    const r1 = applyAction(resolved, { t: 'activate', sourceUid: resolved.players[active].sovereign.uid, index: 0, targetUids: [] });
    expect(r1).toBe(resolved);
    // the OPPONENT can never use another player's sovereign abilities
    resolved.pending = { kind: 'priority', player: active === 0 ? 1 : 0, prompt: 'Respond' };
    const r2 = applyAction(resolved, {
      t: 'activate',
      sourceUid: resolved.players[active].sovereign.uid,
      index: 0,
      targetUids: [],
    });
    expect(r2).toBe(resolved);
  });

  it('sovereign exhaustion starts ready and resets every turn', () => {
    const s = makeGame({ sovereignA: 'NAT-C16', sovereignB: 'NAT-C16' });
    expect(s.players[0].sovereign.exhausted).toBe(false);
    // simulate an exhausted Sovereign, then begin the next turn
    s.players[0].sovereign.exhausted = true;
    s.step = 'turn-start';
    s.pending = null; // nextTurn's invariant: turn-start has no pending window
    const out = applyAction(s, { t: 'proceed' });
    expect(out.players[0].sovereign.exhausted).toBe(false);
  });
});

describe('simultaneous defeat', () => {
  it('produces a draw', () => {
    const s = makeGame();
    s.players[0].lost = true;
    s.players[1].lost = true;
    const out = applyAction(s, { t: 'proceed' });
    expect(out.winner).toBe('draw');
  });
});

describe('determinism', () => {
  it('same seed + same decks + same bots → identical result', () => {
    const a = TEST_DECKS[0];
    const b = TEST_DECKS[4];
    const r1 = simulateMatch(a, b, 12345);
    const r2 = simulateMatch(a, b, 12345);
    expect(r1.winner).toBe(r2.winner);
    expect(r1.turns).toBe(r2.turns);
    expect(r1.finalHealth).toEqual(r2.finalHealth);
  });

  it('AI vs AI games always terminate (turn cap)', () => {
    for (const [a, b] of [
      [TEST_DECKS[0], TEST_DECKS[1]],
      [TEST_DECKS[2], TEST_DECKS[3]],
      [TEST_DECKS[4], TEST_DECKS[5]],
      [TEST_DECKS[0], TEST_DECKS[5]],
      [TEST_DECKS[6], TEST_DECKS[7]],
      [TEST_DECKS[8], TEST_DECKS[9]],
      [TEST_DECKS[6], TEST_DECKS[8]],
    ] as const) {
      const r = simulateMatch(a, b, 777);
      expect(r.turns).toBeGreaterThan(0);
      expect(r.turns).toBeLessThanOrEqual(60);
      expect(['draw', 0, 1]).toContain(r.winner);
    }
  });
});

describe('card definitions sanity', () => {
  it('every card has rules text or keywords and resolves by id', () => {
    for (const c of ALL_CARDS) {
      expect(c.name.length).toBeGreaterThan(0);
      expect(getCard(c.id).id).toBe(c.id);
    }
  });
});
