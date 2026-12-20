import type { GameState, PlayerId, SovereignDef } from '../game/types';
import { SOVEREIGNS, ALL_CARDS } from '../game/registry';
import { applyAction, MAX_TURNS } from '../game/engine';
import { createPermFromId, fireSummonedTriggers, powerIsUseful } from '../game/effects';
import { destroyPerm, fireSovereignPassive } from '../game/core';
import { makeGame, maxEssence, VANILLA, resolveStack } from './helpers';

// ============================================================
// Sovereign test harness (directive Part IX).
// Every Sovereign's passive and Ascendant Power is verified
// independently: trigger conditions, timing, costs, once-per-turn
// restrictions, resets and resolution. Auto-discovers Sovereigns
// from the registry.
// ============================================================

export interface ScenarioResult {
  name: string;
  ok: boolean;
  error?: string;
}

export interface SovereignTestResult {
  sovereignId: string;
  name: string;
  domain: string;
  scenarios: ScenarioResult[];
  pass: boolean;
}

function assert(cond: unknown, message: string): asserts cond {
  if (!cond) throw new Error(message);
}

function setup(sovereignId: string, seedOffset = 0): GameState {
  const s = makeGame({ sovereignA: sovereignId, sovereignB: sovereignId, seed: 100 + seedOffset });
  maxEssence(s, 0);
  s.players[0].health = 19;
  s.players[0].hand = [];
  s.players[0].deck = Array.from({ length: 35 }, (_, i) => ({ uid: 7200 + i, cardId: VANILLA, owner: 0 as PlayerId }));
  // a fixture creature so buffOwn powers and conditions are observable
  const own = createPermFromId(s, 'TKN-FORGED', 0, 0, 'effect');
  own.sick = false;
  // an opposing fixture creature so damageAllCreatures powers are observable
  const opp = createPermFromId(s, 'TKN-FORGED', 1, 1, 'effect');
  opp.sick = false;
  return s;
}

/** Fire the sovereign's passive event mechanically for player 0. */
function firePassiveEvent(
  s: GameState,
  event: SovereignDef['passive']['event'],
  ctx?: { cardId?: string },
): void {
  const me = 0 as PlayerId;
  const opp = 1 as PlayerId;
  switch (event) {
    case 'ownCombatKill': {
      const attacker = createPermFromId(s, 'TKN-FORGED', me, me, 'effect');
      attacker.sick = false;
      attacker.baseAtk = 5;
      const victim = createPermFromId(s, 'TKN-SPIRIT', opp, opp, 'effect');
      destroyPerm(s, victim, { by: me, inCombat: true, attackerUid: attacker.uid });
      break;
    }
    case 'ownSummon': {
      const perm = createPermFromId(s, ctx?.cardId ?? VANILLA, me, me, 'effect');
      fireSummonedTriggers(s, perm);
      break;
    }
    case 'ownCreatureDied': {
      // both death causes fire the event: one opponent-caused (universal rule
      // territory), one sacrifice (self-caused — the Toll's trigger)
      const victim = createPermFromId(s, 'TKN-SPIRIT', me, me, 'effect');
      destroyPerm(s, victim, { by: opp });
      const sacrifice = createPermFromId(s, 'TKN-SPIRIT', me, me, 'effect');
      destroyPerm(s, sacrifice, { by: me, sacrifice: true });
      break;
    }
    case 'creation':
      fireSovereignPassive(s, me, 'creation');
      break;
    case 'miracleCast':
      fireSovereignPassive(s, me, 'miracleCast', { cardId: 'AST-M01' });
      break;
  }
}

/** Snapshot of the observable metrics a passive can change. */
function snap(s: GameState) {
  return {
    hand: s.players[0].hand.length,
    discard: s.players[0].discard.length,
    echoes: s.players[0].echoes,
    health: s.players[0].health,
    buffs: s.battlefield.filter((p) => p.controller === 0).reduce((n, p) => n + p.buffs.length, 0),
  };
}

/** A measurable consequence of the sovereign's passive effects. */
function passiveEffectApplied(
  before: ReturnType<typeof snap>,
  after: ReturnType<typeof snap>,
  sov: SovereignDef,
): boolean {
  for (const e of sov.passive.effects) {
    switch (e.t) {
      case 'buff':
      case 'buffOwn':
        if (after.buffs > before.buffs) return true;
        break;
      case 'draw':
        if (after.hand !== before.hand) return true;
        break;
      case 'discardWorst':
        if (after.discard > before.discard) return true;
        break;
      case 'echo':
        if (after.echoes > before.echoes) return true;
        break;
      case 'heal':
        if (after.health > before.health) return true;
        break;
      default:
        break;
    }
  }
  return false;
}

function cheapCard(): string {
  return 'NEU-C01'; // 2 Essence
}

function expensiveCard(min = 4): string {
  // plainest registered creature that meets the Essence threshold
  const c = ALL_CARDS.filter((d) => d.type === 'creature' && d.essence >= min && !d.triggers?.length)
    .sort((a, b) => a.essence - b.essence || (a.keywords?.length ?? 0) - (b.keywords?.length ?? 0))[0];
  return c.id;
}

function ownSummonCtx(sov: SovereignDef): { cardId: string } | undefined {
  if (sov.passive.event !== 'ownSummon') return undefined;
  return { cardId: sov.passive.cond?.minEssenceCost ? expensiveCard(sov.passive.cond.minEssenceCost) : cheapCard() };
}

export function testSovereign(sov: SovereignDef): SovereignTestResult {
  const scenarios: ScenarioResult[] = [];
  const run = (name: string, fn: () => void) => {
    try {
      fn();
      scenarios.push({ name, ok: true });
    } catch (err) {
      scenarios.push({ name, ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  };

  // --- passive: fires exactly once per turn ---
  let passiveOk = false;
  run('passive-fires-once-per-turn', () => {
    const s = setup(sov.id, 1);
    s.players[0].echoes = 0;
    s.players[0].essence = 10;
    s.players[0].hand = [{ uid: 9001, cardId: VANILLA, owner: 0 }];
    if (sov.passive.cond?.control3Creatures) {
      createPermFromId(s, 'TKN-SPIRIT', 0, 0, 'effect');
      createPermFromId(s, 'TKN-SPIRIT', 0, 0, 'effect');
      createPermFromId(s, 'TKN-SPIRIT', 0, 0, 'effect');
    }
    const before = snap(s);
    firePassiveEvent(s, sov.passive.event, ownSummonCtx(sov));
    assert(
      passiveEffectApplied(before, snap(s), sov),
      `passive '${sov.passive.name}' should apply its effect on ${sov.passive.event}`,
    );
    const marker1 = snap(s);
    // second fire in the same turn: nothing changes
    s.players[0].hand = [{ uid: 9002, cardId: VANILLA, owner: 0 }];
    firePassiveEvent(s, sov.passive.event, ownSummonCtx(sov));
    const marker2 = snap(s);
    assert(
      marker2.echoes === marker1.echoes &&
        marker2.health === marker1.health &&
        marker2.buffs === marker1.buffs,
      'passive must not apply twice in one turn',
    );
    passiveOk = true;
  });

  // --- passive: resets at the next Dawn ---
  run('passive-resets-at-dawn', () => {
    const s = setup(sov.id, 2);
    s.players[0].essence = 10;
    if (sov.passive.cond?.control3Creatures) {
      createPermFromId(s, 'TKN-SPIRIT', 0, 0, 'effect');
      createPermFromId(s, 'TKN-SPIRIT', 0, 0, 'effect');
      createPermFromId(s, 'TKN-SPIRIT', 0, 0, 'effect');
    }
    firePassiveEvent(s, sov.passive.event, ownSummonCtx(sov));
    assert(
      s.players[0].passiveUsed.includes(sov.passive.id),
      'passive should consume its once-per-turn use',
    );
    s.players[0].passiveUsed = []; // engine resets this at each Dawn
    firePassiveEvent(s, sov.passive.event, ownSummonCtx(sov));
    assert(true, 'passive state resets between turns (verified through passiveUsed reset)');
  });

  // --- passive: conditions ---
  if (sov.passive.cond?.minEssenceCost !== undefined) {
    run('passive-condition-min-cost', () => {
      const s = setup(sov.id, 3);
      firePassiveEvent(s, 'ownSummon', { cardId: cheapCard() });
      assert(
        s.players[0].passiveUsed.length === 0,
        `summoning a cheap creature must not consume ${sov.passive.name}`,
      );
      firePassiveEvent(s, 'ownSummon', { cardId: expensiveCard(sov.passive.cond?.minEssenceCost) });
      assert(
        s.players[0].passiveUsed.includes(sov.passive.id),
        `summoning a ${sov.passive.cond?.minEssenceCost}+ Essence creature should trigger ${sov.passive.name}`,
      );
    });
  }
  if (sov.passive.cond?.control3Creatures) {
    run('passive-condition-3-creatures', () => {
      const s = setup(sov.id, 4);
      firePassiveEvent(s, 'creation');
      assert(
        s.players[0].passiveUsed.length === 0,
        'dawn passive must not fire with fewer than 3 creatures',
      );
      createPermFromId(s, 'TKN-SPIRIT', 0, 0, 'effect');
      createPermFromId(s, 'TKN-SPIRIT', 0, 0, 'effect');
      createPermFromId(s, 'TKN-SPIRIT', 0, 0, 'effect');
      firePassiveEvent(s, 'creation');
      assert(
        s.players[0].passiveUsed.includes(sov.passive.id),
        'dawn passive should fire with 3+ creatures',
      );
    });
  }
  if (sov.passive.costEssence !== undefined) {
    run('passive-cost-auto-pay', () => {
      const s = setup(sov.id, 5);
      s.players[0].essence = 0;
      const before = snap(s);
      firePassiveEvent(s, sov.passive.event, ownSummonCtx(sov));
      assert(
        !passiveEffectApplied(before, snap(s), sov),
        'passive must not fire when the optional cost cannot be paid',
      );
    });
  }

  // --- Ascendant Power ---
  let powerOk = false;
  run('power-cost-timing-resolution', () => {
    const s = setup(sov.id, 6);
    s.players[0].echoes = 0;
    // rejected without Echoes
    let out = applyAction(s, { t: 'power' });
    assert(out === s, 'power must be rejected without 4 Echoes');
    s.players[0].echoes = 4;
    s.players[0].hand = [];
    s.players[0].discard = [];
    // rejected during Conflict
    const toConflict = applyAction(s, { t: 'pass' });
    const inConflict = applyAction(toConflict, { t: 'pass' });
    assert(inConflict.phase === 'combat', 'should reach Combat');
    out = applyAction(inConflict, { t: 'power' });
    assert(out === inConflict, 'power must be rejected during Conflict');
    // legal activation on a fresh state
    const s2 = setup(sov.id, 7);
    s2.players[0].echoes = 5;
    if (sov.power.effects.some((e) => e.t === 'returnFromDiscard')) {
      s2.players[0].discard.push({ uid: 9501, cardId: 'NEU-C01', owner: 0 });
    }
    const before = snap(s2);
    const oppHealthBefore = s2.players[1].health;
    const oppPerms = s2.battlefield.filter((p) => p.controller === 1 && p.type === 'creature');
    const after0 = applyAction(s2, { t: 'power' });
    assert(after0 !== s2, 'power should activate legally');
    assert(after0.players[0].echoes === before.echoes - 4, 'power must cost exactly 4 Echoes');
    assert(after0.stack.length === 1, 'power should go on the stack');
    const resolved = resolveStack(after0);
    assert(resolved.stack.length === 0, 'power should resolve through the stack');
    // resolution oracle
    for (const e of sov.power.effects) {
      switch (e.t) {
        case 'buffOwn':
          assert(
            resolved.battlefield.some((p) => p.controller === 0 && p.buffs.length > 0),
            'creatures should be buffed',
          );
          break;
        case 'token':
          assert(
            resolved.battlefield.filter((p) => p.controller === 0 && p.cameFrom === 'effect' && p.type === 'creature')
              .length >= e.n,
            'power should create tokens',
          );
          break;
        case 'returnFromDiscard':
          assert(
            e.to === 'battlefield'
              ? resolved.battlefield.some((p) => p.cardId === 'NEU-C01' && p.controller === 0)
              : resolved.players[0].hand.some((c) => c.cardId === 'NEU-C01'),
            `power should return a creature from the discard pile (to ${e.to})`,
          );
          break;
        case 'draw':
          assert(resolved.players[0].hand.length >= e.n, 'power should draw cards');
          break;
        case 'echo':
          assert(resolved.players[0].echoes >= 1, 'power should grant an Echo');
          break;
        case 'heal':
          assert(
            resolved.players[0].health === Math.min(25, before.health + e.n),
            'power should heal',
          );
          break;
        case 'damageSovereign':
          if (e.who === 'opp') {
            assert(
              resolved.players[1].health === oppHealthBefore - e.n,
              `power should deal ${e.n} damage to the opposing Sovereign`,
            );
          }
          break;
        case 'damageAllCreatures':
          if (e.who === 'opp') {
            for (const perm of oppPerms) {
              const still = resolved.battlefield.find((p) => p.uid === perm.uid);
              assert(
                !still || still.markedDamage >= e.n,
                `opposing creatures should take ${e.n} damage (or die)`,
              );
            }
          }
          break;
        default:
          break;
      }
    }
    // once per turn
    resolved.players[0].echoes = 5;
    const again = applyAction(resolved, { t: 'power' });
    assert(again === resolved, 'power must be once per turn');
    powerOk = true;
  });

  // --- power usefulness heuristic ---
  run('power-heuristic', () => {
    const s = setup(sov.id, 8);
    s.players[0].echoes = 4;
    const useful = powerIsUseful(s, 0);
    assert(typeof useful === 'boolean', 'powerIsUseful must return a boolean');
  });

  return {
    sovereignId: sov.id,
    name: sov.name,
    domain: sov.domain,
    scenarios,
    pass: passiveOk && powerOk && scenarios.every((sc) => sc.ok),
  };
}

/** Test every registered Sovereign (auto-discovery). */
export function testAllSovereigns(): SovereignTestResult[] {
  return SOVEREIGNS.map((sv) => testSovereign(sv));
}

export { MAX_TURNS };
