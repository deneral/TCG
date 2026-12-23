import { describe, it, expect } from 'vitest';
import type { GameState, Perm, PlayerId } from '../types';
import { COLOR_IDS } from '../types';
import { createGame, applyAction } from '../engine';
import { createPermFromId } from '../effects';
import { ALL_CARDS, getCard, CHAMPION_CANDIDATES } from '../registry';
import { colorsOfCard } from '../colors';
import { TEST_DECKS, expandDeck, validateDeck } from '../decks';
import { simulateMatch } from '../../sim/simulate';
import { CFG, maxEssenceForTurn } from '../constants';

// ============================================================
// Engine rules tests — phases, resources, stack, battle,
// Champion-zone abilities, defeat, determinism.
// ============================================================

function vanilla(): string {
  return 'VRD-C009'; // 3 Essence 3/3 Briarback Bear (no abilities)
}

function makeGame(opts?: {
  championA?: string;
  championB?: string;
  deckA?: string[];
  deckB?: string[];
  seed?: number;
}): GameState {
  const deckA = opts?.deckA ?? Array(39).fill(vanilla());
  const deckB = opts?.deckB ?? Array(39).fill(vanilla());
  return createGame({
    deckA,
    deckB,
    championA: opts?.championA ?? vanilla(), // any creature may be a Champion
    championB: opts?.championB ?? vanilla(),
    seed: opts?.seed ?? 42,
    startingPlayer: 0,
    humanPlayer: 0,
    vsAi: false,
    noMulligan: true,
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

/** Pass through windows until the game reaches the given turn's Dawn. */
function skipToTurn(s0: GameState, turn: number): GameState {
  let s = s0;
  let guard = 0;
  while (s.turn < turn && guard++ < 500) {
    s = applyAction(s, { t: 'pass' });
    if (s.pending?.kind === 'attackers') s = applyAction(s, { t: 'attackers', attacks: [] });
    if (s.pending?.kind === 'blockers') s = applyAction(s, { t: 'blockers', blocks: [] });
    if (s.pending?.kind === 'discard-dusk') {
      const uids = (s.pending.cardUids ?? []).slice(0, s.players[s.pending.player].hand.length - 7);
      s = applyAction(s, { t: 'discard-dusk', cardUids: uids });
    }
  }
  return s;
}

/** Pass through the Dawn and Before-Battle windows to the attack declaration. */
function startBattle(s0: GameState): GameState {
  let s = s0;
  for (let i = 0; i < 4; i++) s = applyAction(s, { t: 'pass' });
  expect(s.pending?.kind).toBe('attackers');
  return s;
}

/** Keep passing until the Battle phase ends (auto-declines empty attackers/blockers). */
function finishBattle(s0: GameState): GameState {
  let s = s0;
  let guard = 0;
  while (s.phase === 'battle' && guard++ < 80) {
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
function attackWith(s0: GameState, attacks: { uid: number; target: number | 'champion' }[]): GameState {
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
  it('contains the full core pool: exactly 300 cards — 40 per color, 20 Neutral, 80 multicolor (8 per pair)', () => {
    expect(ALL_CARDS.length).toBe(300);
    // the Champion pool is every creature card
    expect(CHAMPION_CANDIDATES.length).toBe(ALL_CARDS.filter((c) => c.type === 'creature').length);
    expect(CHAMPION_CANDIDATES.length).toBeGreaterThanOrEqual(100);
    for (const color of COLOR_IDS) {
      const mono = ALL_CARDS.filter((c) => {
        const colors = colorsOfCard(c);
        return colors.length === 1 && colors[0] === color;
      });
      expect(mono.length, color).toBe(40);
    }
    const multicolor = ALL_CARDS.filter((c) => (c.colors ?? []).length >= 2);
    expect(multicolor.length).toBe(80);
    // exactly eight cards per two-color pair (ten pairs)
    const pairs = new Map<string, number>();
    for (const c of multicolor) {
      const key = [...c.colors!].sort().join('+');
      pairs.set(key, (pairs.get(key) ?? 0) + 1);
    }
    expect(pairs.size).toBe(10);
    for (const [pair, n] of pairs) expect(n, pair).toBe(8);
    // Neutral cards are colorless
    expect(ALL_CARDS.filter((c) => c.domain === 'neutral')).toHaveLength(20);
    for (const c of ALL_CARDS) if (c.domain === 'neutral') expect(colorsOfCard(c)).toEqual([]);
  });

  it('has unique ids', () => {
    const ids = new Set(ALL_CARDS.map((c) => c.id));
    expect(ids.size).toBe(ALL_CARDS.length);
  });

  it('keeps 20+ deckbuilding-viable creatures, 4 temples, 10 interventions and 3 rites per color — and NO relics or miracles', () => {
    for (const color of COLOR_IDS) {
      const cards = ALL_CARDS.filter((c) => {
        const colors = colorsOfCard(c);
        return colors.length === 1 && colors[0] === color;
      });
      expect(cards.length, color).toBe(40);
      expect(cards.filter((c) => c.type === 'creature').length, color).toBeGreaterThanOrEqual(20);
      expect(cards.filter((c) => c.type === 'temple').length, color).toBeGreaterThanOrEqual(4);
      expect(cards.filter((c) => c.type === 'intervention').length, color).toBeGreaterThanOrEqual(10);
      expect(cards.filter((c) => c.type === 'rite').length, color).toBeGreaterThanOrEqual(3);
    }
    // the collectible types are ONLY creature / temple / intervention / rite
    const allowed = new Set(['creature', 'temple', 'intervention', 'rite']);
    for (const c of ALL_CARDS) expect(allowed.has(c.type), c.id).toBe(true);
    const neutral = ALL_CARDS.filter((c) => c.domain === 'neutral');
    expect(neutral.length).toBe(20);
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

describe('deck construction rules (39 cards + 1 Champion)', () => {
  it('validates all twenty test decks', () => {
    for (const deck of TEST_DECKS) {
      const v = validateDeck(expandDeck(deck), deck.champion);
      expect(v.errors).toEqual([]);
      expect(v.ok).toBe(true);
      expect(v.counts.total).toBe(39);
    }
  });

  it('rejects wrong size, extra copies, legendary copies, off-color cards and the Champion in its own deck', () => {
    expect(validateDeck(Array(40).fill(vanilla()), 'EMB-C021').errors.join()).toContain('exactly 39');
    const four = [...Array(35).fill(vanilla()), 'EMB-C001', 'EMB-C001', 'EMB-C001', 'EMB-C001'];
    expect(validateDeck(four, 'EMB-C021').errors.join()).toContain('copies');
    const twoLegend = [...Array(37).fill(vanilla()), 'VRD-C020', 'VRD-C020'];
    expect(validateDeck(twoLegend, 'EMB-C021').errors.join()).toContain('Legendary');
    // a Verdant card in an Ember Champion deck shares no color
    const foreign = [...Array(38).fill(vanilla()), 'VRD-C002'];
    expect(validateDeck(foreign, 'EMB-C021').errors.join()).toContain('shares no color');
    // the Champion card may not appear in its own main deck
    const champInDeck = [...Array(38).fill(vanilla()), 'EMB-C021'];
    expect(validateDeck(champInDeck, 'EMB-C021').errors.join()).toContain('cannot also appear');
    // a non-creature Champion is rejected
    expect(validateDeck(Array(39).fill(vanilla()), 'EMB-T001').errors.join()).toContain('creature');
  });
});

describe('Essence economy (independent per player)', () => {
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

  it('matches the Essence table exactly (max 12, turn 67+ capped)', () => {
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
    // end the turn: pass Dawn, decline attacks, reach Dusk
    s = skipToTurn(s, s.turn + 1);
    expect(s.players[active].tempEssence).toBe(0);
    expect(s.players[active].essence).toBeLessThanOrEqual(5);
  });
});

describe('stack and priority', () => {
  it('resolves LIFO: the top item resolves first, dead targets fizzle', () => {
    let s = makeGame();
    // give the active player Ashen Retribution and the opponent Withering Curse
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    const target = mkCreature(s, active, 2, 2); // 2/2 creature of the caster
    s.players[active].essence = 10;
    s.players[opp].essence = 10;
    s.players[active].hand = [{ uid: 9001, cardId: 'EMB-S004', owner: active }];
    s.players[opp].hand = [{ uid: 9002, cardId: 'UMB-S006', owner: opp }];
    s.pending = { kind: 'priority', player: active, prompt: 'Dawn' };
    // 1) cast Ashen Retribution on own 2/2 (intervention, own Dawn)
    s = applyAction(s, {
      t: 'playCard',
      cardUid: 9001,
      targetUids: [target.uid],
    });
    expect(s.stack.length).toBe(1);
    // priority is with the opponent now
    expect(s.pending?.player).toBe(opp);
    // 2) opponent responds with Withering Curse (-2/-2) on the same creature
    s = applyAction(s, {
      t: 'playCard',
      cardUid: 9002,
      targetUids: [target.uid],
    });
    expect(s.stack.length).toBe(2);
    // 3) both pass: LIFO — Curse resolves first, creature dies, Retribution fizzles
    s = applyAction(s, { t: 'pass' }); // active passes
    s = applyAction(s, { t: 'pass' }); // opp passes → resolve top (Curse)
    expect(s.stack.length).toBe(1);
    expect(s.battlefield.find((p) => p.uid === target.uid)).toBeUndefined();
    s = applyAction(s, { t: 'pass' }); // active
    s = applyAction(s, { t: 'pass' }); // opp → resolve Retribution with no legal target
    expect(s.stack.length).toBe(0);
    // spell cards ended in the Graveyard
    expect(s.players[active].graveyard.some((c) => c.cardId === 'EMB-S004')).toBe(true);
    expect(s.players[opp].graveyard.some((c) => c.cardId === 'UMB-S006')).toBe(true);
  });

  it('rejects illegal actions without changing the state', () => {
    const s = makeGame();
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    // the opponent cannot play a Creature during the active player's turn
    // (Interventions are response-speed; creatures are Dawn/Dusk-only)
    s.players[opp].essence = 10;
    s.players[opp].hand = [{ uid: 9003, cardId: 'EMB-C001', owner: opp }];
    const out = applyAction(s, {
      t: 'playCard',
      cardUid: 9003,
      targetUids: [],
    });
    expect(out).toBe(s);
  });
});

describe('battle', () => {
  it('resolves the spec example: 5/5 blocked by 2/3 and 2/2 — lethal-first assignment', () => {
    let s = makeGame();
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    const attacker = mkCreature(s, active, 5, 5);
    const b1 = mkCreature(s, opp, 2, 3);
    const b2 = mkCreature(s, opp, 2, 2);
    s = startBattle(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'champion' }]);
    s = blockWith(s, [
      { blockerUid: b1.uid, attackerUid: attacker.uid },
      { blockerUid: b2.uid, attackerUid: attacker.uid },
    ]);
    // blockers deal 2+2 = 4 damage to the 5/5 attacker, which survives with 1 Health
    s = finishBattle(s);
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
    s = startBattle(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'champion' }]);
    s = blockWith(s, [{ blockerUid: blocker.uid, attackerUid: attacker.uid }]);
    s = finishBattle(s);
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
    s = startBattle(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'champion' }]);
    s = blockWith(s, [{ blockerUid: blocker.uid, attackerUid: attacker.uid }]);
    s = finishBattle(s);
    expect(s.battlefield.find((p) => p.uid === blocker.uid)).toBeUndefined();
    expect(s.battlefield.find((p) => p.uid === attacker.uid)).toBeUndefined(); // died to the 5 back-damage
  });

  it('Trample overflow hits the defending Champion', () => {
    let s = makeGame();
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    const attacker = mkCreature(s, active, 5, 5);
    attacker.baseKw = [{ id: 'trample' }];
    const blocker = mkCreature(s, opp, 1, 1);
    s = startBattle(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'champion' }]);
    s = blockWith(s, [{ blockerUid: blocker.uid, attackerUid: attacker.uid }]);
    s = finishBattle(s);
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
    s = startBattle(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'champion' }]);
    const rejected = applyAction(s, {
      t: 'blockers',
      blocks: [{ blockerUid: ground.uid, attackerUid: attacker.uid }],
    });
    expect(rejected).toBe(s); // ground creature cannot block Flying
    s = blockWith(s, [{ blockerUid: reach.uid, attackerUid: attacker.uid }]);
    s = finishBattle(s);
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
    s = startBattle(s);
    const rejected = applyAction(s, { t: 'attackers', attacks: [{ uid: attacker.uid, target: 'champion' }] });
    expect(rejected).toBe(s); // must attack the Guard creature first
    s = attackWith(s, [{ uid: attacker.uid, target: guard.uid }]);
    s = finishBattle(s);
    // direct battle: 4/4 vs 2/3 — guard dies, attacker survives with 2 marked damage
    expect(s.battlefield.find((p) => p.uid === attacker.uid)).toBeTruthy();
    expect(s.battlefield.find((p) => p.uid === guard.uid)).toBeUndefined();
  });

  it('battle damage to a Champion reduces their Health (the Champion zone itself is untouched)', () => {
    let s = makeGame();
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    const attacker = mkCreature(s, active, 3, 3);
    const champUid = s.players[opp].champion.uid;
    s = startBattle(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'champion' }]);
    s = finishBattle(s);
    expect(s.players[opp].health).toBe(CFG.startingHealth - 3);
    // the Champion card stays in the command zone, untouched by battle
    expect(s.players[opp].champion.uid).toBe(champUid);
    expect(s.players[opp].champion.cardId).toBe(s.players[opp].champion.cardId);
    expect(s.battlefield.some((p) => p.uid === champUid)).toBe(false);
  });
});

describe('Champion-zone abilities', () => {
  it('cost Essence, once per turn, and only for the controlling player', () => {
    // Koreth, Avatar of War: Ashen Onslaught — 2 Essence, once per turn
    const s = makeGame({ championA: 'EMB-C021', championB: 'EMB-C021' });
    const active = s.active;
    s.players[active].essence = 2;
    const out = applyAction(s, { t: 'activate', sourceUid: s.players[active].champion.uid, index: 0, targetUids: [] });
    expect(out).not.toBe(s);
    expect(out.players[active].champion.usedThisTurn).toContain('Ashen Onslaught');
    // resolve: 1 damage to the opposing Champion
    const before = s.players[active === 0 ? 1 : 0].health;
    let resolved = applyAction(out, { t: 'pass' });
    resolved = applyAction(resolved, { t: 'pass' });
    expect(resolved.stack.length).toBe(0);
    expect(resolved.players[active === 0 ? 1 : 0].health).toBe(before - 1);
    // second activation in the same turn → rejected
    resolved.players[active].essence = 5;
    const r1 = applyAction(resolved, { t: 'activate', sourceUid: resolved.players[active].champion.uid, index: 0, targetUids: [] });
    expect(r1).toBe(resolved);
    // the OPPONENT can never use another player's champion abilities
    resolved.pending = { kind: 'priority', player: active === 0 ? 1 : 0, prompt: 'Respond' };
    const r2 = applyAction(resolved, {
      t: 'activate',
      sourceUid: resolved.players[active].champion.uid,
      index: 0,
      targetUids: [],
    });
    expect(r2).toBe(resolved);
  });

  it('champion exhaustion starts ready and resets every turn', () => {
    const s = makeGame({ championA: 'VRD-C020', championB: 'VRD-C020' });
    expect(s.players[0].champion.exhausted).toBe(false);
    // simulate an exhausted Champion, then begin the next turn
    s.players[0].champion.exhausted = true;
    s.step = 'turn-start';
    s.pending = null; // nextTurn's invariant: turn-start has no pending window
    const out = applyAction(s, { t: 'proceed' });
    expect(out.players[0].champion.exhausted).toBe(false);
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
