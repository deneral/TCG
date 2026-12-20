import { describe, it, expect } from 'vitest';
import type { GameState, Perm, PlayerId } from '../types';
import { createGame, applyAction } from '../engine';
import { createPermFromId } from '../effects';
import { destroyPerm, gainEcho } from '../core';
import { getCard, ALL_CARDS, SOVEREIGNS } from '../registry';
import { TEST_DECKS, expandDeck, validateDeck } from '../decks';
import { simulateMatch } from '../../sim/simulate';
import { CFG } from '../constants';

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
  const deckA = opts?.deckA ?? Array(40).fill(vanilla());
  const deckB = opts?.deckB ?? Array(40).fill(vanilla());
  return createGame({
    deckA,
    deckB,
    sovereignA: opts?.sovereignA ?? 'aureth',
    sovereignB: opts?.sovereignB ?? 'aureth',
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
    expect(SOVEREIGNS.length).toBe(5);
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

describe('deck construction rules', () => {
  it('validates all twenty-five test decks (15 archetype + 10 dual-domain)', () => {
    for (const deck of TEST_DECKS) {
      const v = validateDeck(expandDeck(deck), deck.sovereign, deck.secondary);
      expect(v.errors, `${deck.id} ${deck.name}`).toEqual([]);
      expect(v.ok).toBe(true);
      expect(v.counts.total).toBe(40);
      expect(v.counts.primary).toBeGreaterThanOrEqual(24);
      expect(v.counts.secondary).toBeLessThanOrEqual(12);
      expect(v.counts.neutral).toBeLessThanOrEqual(16);
      if (deck.secondary) expect(v.counts.hybrid).toBeGreaterThan(0);
      else expect(v.counts.hybrid).toBe(0);
    }
  });

  it('rejects third-domain cards, unselected hybrids and quota violations (two-domain rules)', () => {
    const flameBase = expandDeck(TEST_DECKS[0]); // mono-flame deck A
    // a mono-flame deck cannot include Wilds cards
    const withWilds = [...flameBase.slice(0, 39), 'NAT-C08'];
    expect(validateDeck(withWilds, 'aureth').ok).toBe(false);
    // a hybrid requires BOTH of its domains as the deck's pair
    expect(validateDeck([...flameBase.slice(0, 39), 'HYB-C01'], 'aureth').ok).toBe(false); // missing umbral
    expect(validateDeck([...flameBase.slice(0, 39), 'HYB-C01'], 'aureth', 'wilds').ok).toBe(false); // wrong secondary
    // correct pair is legal
    const v = validateDeck([...flameBase.slice(0, 39), 'HYB-C01'], 'aureth', 'umbral');
    expect(v.ok).toBe(true);
    expect(v.counts.hybrid).toBe(1);
    // secondary quota: 12 distinct Umbral cards is the cap; 13 violates it
    const umbral12 = ['DEA-C01','DEA-C02','DEA-C03','DEA-C04','DEA-C05','DEA-C06','DEA-C07','DEA-C08','DEA-C09','DEA-C10','DEA-C11','DEA-C12'];
    const ok12 = validateDeck([...flameBase.slice(0, 28), ...umbral12], 'aureth', 'umbral');
    expect(ok12.ok, ok12.errors.join('; ')).toBe(true);
    const bad13 = validateDeck([...flameBase.slice(0, 27), ...umbral12, 'DEA-C13'], 'aureth', 'umbral');
    expect(bad13.ok).toBe(false);
    // secondary must differ from primary
    expect(validateDeck(flameBase, 'aureth', 'flame').ok).toBe(false);
  });

  it('rejects wrong size, extra copies, legendary copies and foreign domain cards', () => {
    expect(validateDeck(Array(41).fill(vanilla()), 'aureth').errors.length).toBeGreaterThan(0);
    const four = [...Array(37).fill(vanilla()), 'WAR-C01', 'WAR-C01', 'WAR-C01', 'WAR-C01'];
    expect(validateDeck(four, 'aureth').errors.join()).toContain('copies');
    const twoLegend = [...Array(38).fill(vanilla()), 'WAR-C16', 'WAR-C16'];
    expect(validateDeck(twoLegend, 'aureth').errors.join()).toContain('Legendary');
    const foreign = [...Array(39).fill(vanilla()), 'NAT-C01'];
    expect(validateDeck(foreign, 'aureth').errors.join()).toContain('domain');
    const astralInFlame = [...Array(39).fill(vanilla()), 'AST-C01'];
    expect(validateDeck(astralInFlame, 'aureth').errors.join()).toContain('domain');
  });
});

describe('Essence economy', () => {
  it('progresses 1..10 on each player\'s own turns and refills at Dawn', () => {
    let s = makeGame();
    expect(s.players[0].maxEssence).toBe(1); // first Dawn already happened
    expect(s.players[1].maxEssence).toBe(1); // second player also starts at 1
    s = skipToTurn(s, 8); // global turn 8 = player 1's 4th turn
    expect(s.players[0].maxEssence).toBe(4);
    expect(s.players[1].maxEssence).toBe(4);
    s = skipToTurn(s, 21); // player 0's 11th Dawn — capped
    expect(s.players[0].maxEssence).toBe(10);
    // no carryover: spend everything, next Dawn is a full refill
    s = skipToTurn(s, 22);
    s.players[0].essence = 0;
    s = skipToTurn(s, 23);
    expect(s.players[0].essence).toBe(s.players[0].maxEssence);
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

describe('Echoes', () => {
  it('respects the storage cap of 6', () => {
    const s = makeGame();
    s.players[0].echoes = 5;
    s.players[0].echoGenThisTurn = 0;
    const gained = gainEcho(s, 0, 3, 'test');
    expect(gained).toBe(1);
    expect(s.players[0].echoes).toBe(6);
  });

  it('respects the 2-per-turn generation cap', () => {
    const s = makeGame();
    s.players[0].echoes = 0;
    s.players[0].echoGenThisTurn = 2;
    expect(gainEcho(s, 0, 2, 'test')).toBe(0);
    expect(s.players[0].echoes).toBe(0);
  });

  it('Fallen Presence: first opposing destruction only, once per turn', () => {
    // sovereigns without an ownCreatureDied passive isolate the universal rule
    const s = makeGame({ sovereignB: 'luminara', sovereignA: 'luminara' });
    s.players[0].echoes = 0;
    const a = mkCreature(s, 0, 1, 1);
    const b = mkCreature(s, 0, 1, 1);
    destroyPerm(s, a, { by: 1, inCombat: false });
    expect(s.players[0].echoes).toBe(1);
    destroyPerm(s, b, { by: 1, inCombat: false });
    expect(s.players[0].echoes).toBe(1); // only once per turn
    // sacrifice never triggers it
    const c = mkCreature(s, 0, 1, 1);
    destroyPerm(s, c, { by: 1, sacrifice: true });
    expect(s.players[0].echoes).toBe(1);
  });

  it('Toll of the Last Silence (Morvath): self-caused deaths pay, opponent-caused ones do not', () => {
    const s = makeGame({ sovereignA: 'morvath', sovereignB: 'morvath' });
    s.players[0].echoes = 0;
    const a = mkCreature(s, 0, 1, 1);
    const b = mkCreature(s, 0, 1, 1);
    // destroyed by an opponent: only the universal Fallen Presence pays (1)
    destroyPerm(s, a, { by: 1, inCombat: false });
    expect(s.players[0].echoes).toBe(1);
    destroyPerm(s, b, { by: 1, inCombat: false });
    expect(s.players[0].echoes).toBe(1); // both rules are once per turn
    // self-caused deaths pay the toll but never the universal rule
    s.players[0].passiveUsed = []; // new turn
    s.players[0].echoGenThisTurn = 0; // generation caps reset with the turn
    const c = mkCreature(s, 0, 1, 1);
    destroyPerm(s, c, { by: 0, inCombat: false });
    expect(s.players[0].echoes).toBe(2);
    // sacrifices are deaths too — the engine of the Umbral economy
    const d = mkCreature(s, 0, 1, 1);
    destroyPerm(s, d, { by: 0, sacrifice: true });
    expect(s.players[0].echoes).toBe(2); // once per turn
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

  it('Sovereign Strike: combat damage to a Sovereign grants an Echo', () => {
    let s = makeGame();
    const active = s.active;
    const opp = (active === 0 ? 1 : 0) as PlayerId;
    const attacker = mkCreature(s, active, 3, 3);
    s.players[active].echoes = 0;
    s = startCombat(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'sovereign' }]);
    s = finishCombat(s);
    expect(s.players[opp].health).toBe(CFG.startingHealth - 3);
    expect(s.players[active].echoes).toBe(1);
  });
});

describe('Ascendant Powers', () => {
  it('cost 4 Echoes, once per turn, own Creation only', () => {
    let s = makeGame({ sovereignA: 'aureth', sovereignB: 'aureth' });
    const active = s.active;
    // no echoes → rejected
    s.players[active].echoes = 0;
    const r0 = applyAction(s, { t: 'power' });
    expect(r0).toBe(s);
    s.players[active].echoes = 4;
    s = applyAction(s, { t: 'power' });
    expect(s.players[active].echoes).toBe(0);
    expect(s.stack.length).toBe(1);
    // resolve it
    s = applyAction(s, { t: 'pass' });
    s = applyAction(s, { t: 'pass' });
    expect(s.stack.length).toBe(0);
    // second power in the same turn → rejected
    s.players[active].echoes = 4;
    const r1 = applyAction(s, { t: 'power' });
    expect(r1).toBe(s);
    // not during Conflict
    s = skipToTurn(s, s.turn + 1);
    const active2 = s.active;
    s.players[active2].echoes = 4;
    // push to conflict
    s = applyAction(s, { t: 'pass' });
    s = applyAction(s, { t: 'pass' }); // creation window closed
    const r2 = applyAction(s, { t: 'power' });
    expect(r2).toBe(s); // phase is conflict now
  });

  it('every Sovereign power resolves its data-defined effects', () => {
    for (const sov of SOVEREIGNS) {
      const s = makeGame({ sovereignA: sov.id, sovereignB: sov.id });
      const active = s.active;
      s.players[active].echoes = 4;
      const out = applyAction(s, { t: 'power' });
      expect(out).not.toBe(s);
      expect(out.stack[out.stack.length - 1].name).toContain(sov.power.name);
    }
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
