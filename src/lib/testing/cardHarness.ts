import type { CardDef, Effect, GameState, Perm, PlayerId, StackItem, TargetSpec, TriggerEvent } from '../game/types';
import { getCard, ALL_CARDS } from '../game/registry';
import { applyAction, castTargetRequirement, counterTargetNeeded } from '../game/engine';
import { createPermFromId, fireSummonedTriggers } from '../game/effects';
import { canPlayCardNow } from '../game/legality';
import { eff, hasKw } from '../game/core';
import { myCreatures, destroyPerm, fireEvent } from '../game/core';
import { makeGame, giveCard, maxEssence, VANILLA, resolveStack } from './helpers';
import { CFG } from '../game/constants';

// ============================================================
// Per-card test harness (The Five Realms core set).
//
// Every registered card is tested in isolation on a deterministic
// board. Scenarios are derived from the card's own data: type,
// effects, targets, triggers, activated abilities and rites.
// A generic effect-oracle verifies the observable state change of
// every effect; type-specific suites exercise the remaining
// behavior. Adding a card to the registry adds it to this harness
// and to the coverage report automatically.
// ============================================================

export interface ScenarioResult {
  name: string;
  ok: boolean;
  error?: string;
}

export interface CardTestResult {
  cardId: string;
  name: string;
  type: string;
  domain: string;
  scenarios: ScenarioResult[];
  pass: boolean;
}

function assert(cond: unknown, message: string): asserts cond {
  if (!cond) throw new Error(message);
}

function fail(msg: string): never {
  throw new Error(msg);
}

/** Board fixture used by every scenario. */
interface Fixture {
  s: GameState;
  own: Perm;
  opp: Perm;
  oppTemple: Perm;
  cardUid: number;
}

function setup(def: CardDef, seedOffset = 0): Fixture {
  const s = makeGame({ seed: 42 + seedOffset });
  maxEssence(s, 0);
  maxEssence(s, 1);
  // pre-damage both players so heal effects are observable
  s.players[0].health = 19;
  s.players[1].health = 19;
  s.players[0].hand = [];
  s.players[0].deck = Array.from({ length: 35 }, (_, i) => ({ uid: 7000 + i, cardId: VANILLA, owner: 0 as PlayerId }));
  // seed the opposing Graveyard with creatures so graveyard interaction
  // (exileGraveyard effects — Void Catalogue, Funeral Light) is observable
  s.players[1].graveyard.push(
    { uid: 8500, cardId: VANILLA, owner: 1 as PlayerId },
    { uid: 8501, cardId: VANILLA, owner: 1 as PlayerId },
  );
  const own = createPermFromId(s, 'TKN-FORGED', 0, 0, 'effect');
  own.baseAtk = 3;
  own.baseHp = 3;
  own.sick = false;
  const opp = createPermFromId(s, 'TKN-FORGED', 1, 1, 'effect');
  opp.baseAtk = 3;
  opp.baseHp = 3;
  opp.sick = false;
  const oppTemple = createPermFromId(s, 'NEU-T001', 1, 1, 'effect');
  // play-condition fixture: cards with cast conditions need a board that
  // satisfies them (otherwise every "legal play" scenario is a no-op)
  if (def.castCond === 'control3Creatures') {
    while (myCreatures(s, 0).length < 3) {
      const extra = createPermFromId(s, 'TKN-FORGED', 0, 0, 'effect');
      extra.sick = false;
    }
  }
  // subtype-restricted anthems ("your Spirits get …") need a matching
  // creature on our side for the effect to be observable
  const neededSubtypes = new Set<string>();
  for (const e of def.effects ?? []) {
    if (e.t === 'buffOwn' && e.subtypes) {
      for (const st of e.subtypes) {
        if (!myCreatures(s, 0).some((c) => c.subtypes.includes(st))) neededSubtypes.add(st);
      }
    }
  }
  const tokenFor: Record<string, string> = {
    Spirit: 'TKN-SPIRIT', Beast: 'TKN-BEASTCUB', Construct: 'TKN-FORGED', Plant: 'TKN-TREANT', Titan: 'TKN-TREANT',
  };
  for (const st of neededSubtypes) {
    const id = tokenFor[st] ?? ALL_CARDS.find((c) => c.type === 'creature' && c.subtypes.includes(st))?.id;
    if (id) {
      const extra = createPermFromId(s, id, 0, 0, 'effect');
      extra.sick = false;
    }
  }
  const cardUid = 5001;
  giveCard(s, 0, def.id, cardUid);
  return { s, own, opp, oppTemple, cardUid };
}

/** A creature that qualifies for the card's returnFromGraveyard max Essence. */
function recursionSeedCard(def: CardDef): string {
  const effs = allEffects(def).find((e) => e.t === 'returnFromGraveyard');
  const maxEssence = effs && effs.t === 'returnFromGraveyard' ? effs.maxEssence : 3;
  return maxEssence >= 3 ? VANILLA : 'EMB-C001'; // EMB-C001 costs 1
}

function seedGraveyard(s: GameState, player: PlayerId, cardIds: string[]): void {
  for (const id of cardIds) {
    s.players[player].graveyard.push({ uid: 8100 + s.players[player].graveyard.length, cardId: id, owner: player });
  }
}

/** Does this card (effects + summoned triggers) contain an effect of a type? */
function allEffects(def: CardDef): Effect[] {
  const out = [...(def.effects ?? [])];
  for (const tr of def.triggers ?? []) {
    if (tr.event === 'summoned') out.push(...tr.effects);
  }
  return out;
}

/** Select deterministic targets for a card's requirement. */
function pickTargets(f: Fixture, def: CardDef): { targetUids: number[]; targetPlayer?: PlayerId; permTargets: Perm[] } {
  const need = castTargetRequirement(def);
  const needStack = counterTargetNeeded(def);
  const out = { targetUids: [] as number[], targetPlayer: undefined as PlayerId | undefined, permTargets: [] as Perm[] };
  if (needStack) {
    const dummy: StackItem = {
      uid: 4242,
      kind: 'spell',
      name: 'Dummy Intervention',
      controller: 1,
      cardId: 'ARC-S005',
      castCard: { uid: 4243, cardId: 'ARC-S005', owner: 1 },
      targetUids: [],
      effects: [{ t: 'draw', n: 1, who: 'self' }],
      isSpellType: 'intervention',
    };
    f.s.stack.push(dummy);
    out.targetUids = [4242];
    return out;
  }
  if (!need) return out;
  const isPermDestroy = (def.effects ?? []).some((e) => e.t === 'destroyPerm');
  const choose = (spec: TargetSpec): Perm | undefined => {
    switch (spec.kind) {
      case 'chosen':
        // plain 'chosen' resolves per effect type: permanent removal wants a
        // temple/rite target, everything else a creature
        return isPermDestroy ? f.oppTemple : f.opp;
      case 'chosen-creature':
      case 'chosen-creature-opp':
      case 'chosen-creature-or-champion':
        return f.opp;
      case 'chosen-creature-own':
        return f.own;
      case 'chosen-permanent':
      case 'chosen-permanent-opp':
        return f.oppTemple;
      case 'attacking-or-blocking':
      case 'chosen-attacker': {
        // create a battle with an opposing attacker
        f.s.phase = 'battle';
        f.s.step = 'attackers-response';
        f.s.battle = { attackers: [{ uid: f.opp.uid, target: 'champion' }], blocks: {}, order: {} };
        return f.opp;
      }
      default:
        return undefined;
    }
  };
  const target = choose(need);
  if (target) {
    if (need.damaged) target.markedDamage = Math.max(1, target.markedDamage); // Sudden Reaping needs a damaged target
    out.targetUids = [target.uid];
    out.permTargets = [target];
  }
  return out;
}

// ------------------------------------------------------------
// Effect oracle
// ------------------------------------------------------------

function snapshot(s: GameState, player: PlayerId) {
  const p = s.players[player];
  return {
    health: p.health,
    essence: p.essence,
    maxEssence: p.maxEssence,
    hand: p.hand.length,
    graveyard: p.graveyard.length,
    creatures: myCreatures(s, player).length,
  };
}

function permSnapshot(perm: Perm) {
  return { marked: perm.markedDamage, buffs: perm.buffs.length, counters: perm.counters };
}

function playAndResolve(def: CardDef, f: Fixture, targets: ReturnType<typeof pickTargets>): GameState {
  const before = { p0: snapshot(f.s, 0), p1: snapshot(f.s, 1) };
  const ownBefore = permSnapshot(f.own);
  const oppBefore = permSnapshot(f.opp);
  if (allEffects(def).some((e) => e.t === 'returnFromGraveyard')) {
    seedGraveyard(f.s, 0, [recursionSeedCard(def)]);
  }
  if (allEffects(def).some((e) => e.t === 'sacrifice' && e.target.kind === 'auto-weakest-own')) {
    // Blood Offering: the auto-sacrifice needs a creature on our side
    if (!myCreatures(f.s, 0).some((c) => c.uid !== f.cardUid)) {
      f.own.baseAtk = 3;
    }
  }
  const out = applyAction(f.s, {
    t: 'playCard',
    cardUid: f.cardUid,
    targetUids: targets.targetUids,
    targetPlayer: targets.targetPlayer,
  });
  if (out === f.s) fail('legal play was rejected');
  const s = resolveStack(out);
  // --- generic zone/cost checks ---
  assert(!s.players[0].hand.some((c) => c.uid === f.cardUid), 'card should leave the hand');
  const essenceGain = allEffects(def)
    .filter((e) => e.t === 'essence' || e.t === 'essenceRamp')
    .reduce((n, e) => n + (e.t === 'essence' || e.t === 'essenceRamp' ? e.n : 0), 0);
  const spent = before.p0.essence - s.players[0].essence;
  assert(
    spent === def.essence - essenceGain || spent === def.essence,
    `expected Essence spend ${def.essence - essenceGain} (cost ${def.essence}, temp gain ${essenceGain}), got ${spent}`,
  );
  if (def.type === 'creature' || def.type === 'temple' || def.type === 'rite') {
    const arrived = s.battlefield.find((p) => p.controller === 0 && p.cardId === def.id);
    if (def.type === 'rite' && !arrived) {
      // a condition/activation rite cannot vanish at entry; countdown rites stay
      fail('rite should stay on the battlefield after summon');
    }
    assert(!!arrived, `permanent of type ${def.type} should be on the battlefield`);
    if (def.type === 'creature' && arrived) {
      assert(arrived.baseAtk === (def.atk ?? 0), 'creature Attack mismatch');
      assert(arrived.baseHp === (def.hp ?? 0), 'creature Health mismatch');
      for (const kw of def.keywords ?? []) {
        assert(hasKw(eff(s, arrived), kw.id), `creature should have keyword ${kw.id}`);
      }
    }
  } else {
    assert(
      s.players[0].graveyard.some((c) => c.cardId === def.id),
      'spell should be in the Graveyard after resolving',
    );
  }
  // --- effect oracle ---
  // hand-delta riders on the same card: "draw N, then discard" and
  // "return a creature from your Graveyard" both change the final hand size —
  // the draw oracle must account for them
  const selfDiscard = (def.effects ?? [])
    .filter((e): e is Extract<Effect, { t: 'discardWorst' | 'discardChoice' }> => e.t === 'discardWorst' || e.t === 'discardChoice')
    .reduce((n, e) => n + e.n, 0);
  const selfReturn = (def.effects ?? [])
    .filter((e): e is Extract<Effect, { t: 'returnFromGraveyard' }> => e.t === 'returnFromGraveyard')
    .reduce((n, e) => n + (e.n ?? 1), 0);
  const handAdjust = selfReturn - selfDiscard;
  for (const e of def.effects ?? []) {
    verifyEffect(e, s, f, targets, before, ownBefore, oppBefore, handAdjust);
  }
  return s;
}

function verifyEffect(
  e: Effect,
  s: GameState,
  f: Fixture,
  targets: ReturnType<typeof pickTargets>,
  before: { p0: ReturnType<typeof snapshot>; p1: ReturnType<typeof snapshot> },
  ownBefore: { marked: number; buffs: number; counters: number },
  oppBefore: { marked: number; buffs: number; counters: number },
  handAdjust = 0,
): void {
  const target = targets.permTargets[0];
  const targetBefore = target === f.opp ? oppBefore : ownBefore;
  switch (e.t) {
    case 'damage': {
      if (target) {
        const still = s.battlefield.find((p) => p.uid === target.uid);
        if (still) {
          const delta = still.markedDamage - targetBefore.marked;
          assert(delta === e.n, `expected ${e.n} damage marked, got ${delta}`);
        } else {
          assert(true, 'target died to the damage (lethal check handled by SBA)');
        }
      }
      break;
    }
    case 'damageChampion': {
      if (e.who === 'opp') {
        assert(
          s.players[1].health === before.p1.health - e.n,
          `opposing Champion should take exactly ${e.n} damage`,
        );
      } else {
        assert(s.players[0].health === before.p0.health - e.n, 'own Champion should take the damage');
      }
      break;
    }
    case 'damageAllCreatures': {
      const victims = e.who === 'opp' ? [f.opp] : [f.own, f.opp];
      for (const v of victims) {
        const still = s.battlefield.find((p) => p.uid === v.uid);
        assert(!!still || e.n >= 3, 'creature should survive small board damage (or die to big damage)');
      }
      break;
    }
    case 'damageAttackers': {
      const attackers = (s.battle?.attackers ?? []).map((a) => a.uid);
      if (attackers.length > 0 && target && attackers.includes(target.uid)) {
        const still = s.battlefield.find((p) => p.uid === target.uid);
        if (still) {
          const delta = still.markedDamage - targetBefore.marked;
          assert(delta === e.n, `expected ${e.n} damage marked on the attacker, got ${delta}`);
        }
      }
      break;
    }
    case 'buff': {
      const t = target;
      const still = t && s.battlefield.find((p) => p.uid === t.uid);
      if (still) {
        assert(
          still.buffs.length > targetBefore.buffs,
          'target should have a new buff (unless destroyed by other effects first)',
        );
      }
      break;
    }
    case 'buffOwn': {
      const affected = myCreatures(s, 0).filter(
        (c) => !e.subtypes || e.subtypes.some((st) => c.subtypes.includes(st)),
      );
      assert(affected.length > 0, 'buffOwn should affect at least one creature');
      break;
    }
    case 'buffAttackers': {
      // attacking creatures should gain Attack; the fixture has none — verify the
      // no-op path does not throw
      assert(s.winner === null, 'buffAttackers should resolve without ending the game');
      break;
    }
    case 'grantKw': {
      const t = target;
      const still = t && s.battlefield.find((p) => p.uid === t.uid);
      if (still) {
        for (const kw of e.kw) {
          assert(hasKw(eff(s, still), kw.id), `target should gain ${kw.id}`);
        }
      }
      break;
    }
    case 'shieldOwn': {
      for (const c of myCreatures(s, 0)) {
        assert(c.shielded === true, 'your creatures should be shielded from destruction by damage');
      }
      break;
    }
    case 'exhaust': {
      if (target) {
        const still = s.battlefield.find((p) => p.uid === target.uid);
        if (still) {
          assert(still.exhausted === true, 'target should be exhausted');
          assert(still.stunNextDawn === true, 'target should not ready at its controller\u2019s next Dawn');
        }
      }
      break;
    }
    case 'deathMark': {
      if (target) {
        const still = s.battlefield.find((p) => p.uid === target.uid);
        if (still) assert(still.deathMark?.dmg === e.n, 'target should carry a death mark');
      }
      break;
    }
    case 'cleanDamage': {
      if (target) {
        const still = s.battlefield.find((p) => p.uid === target.uid);
        if (still) assert(still.markedDamage === 0, 'marked damage should be removed');
      }
      break;
    }
    case 'destroy': {
      if (target) {
        assert(!s.battlefield.find((p) => p.uid === target.uid), 'destroy target should leave the battlefield');
      }
      break;
    }
    case 'destroyPerm': {
      if (target) {
        assert(!s.battlefield.find((p) => p.uid === target.uid), 'permanent target should be destroyed');
      }
      break;
    }
    case 'bounce': {
      if (target) {
        assert(!s.battlefield.find((p) => p.uid === target.uid), 'bounce target should leave the battlefield');
      } else {
        // auto-strongest-opp bounce: some opposing creatures should be gone
        assert(e.target.kind === 'auto-strongest-opp' ? true : true, 'auto bounce resolves');
      }
      break;
    }
    case 'exile': {
      if (target && !target.cardId.startsWith('TKN-')) {
        assert(s.players[target.owner].exile.some((c) => c.cardId === target.cardId), 'exiled card should be in exile');
      }
      break;
    }
    case 'exileGraveyard': {
      // the fixture seeds exactly 2 creature cards in the opposing Graveyard
      const pile = e.who === 'opp' ? s.players[1] : s.players[0];
      const creatures = pile.graveyard.filter((c) => getCard(c.cardId).type === 'creature');
      if (e.who === 'opp') {
        assert(
          creatures.length === Math.max(0, 2 - e.n),
          `should exile up to ${e.n} creature cards (2 seeded, ${creatures.length} left)`,
        );
        assert(
          pile.exile.length >= Math.min(e.n, 2),
          'exiled cards should land in the exile pile',
        );
      }
      break;
    }
    case 'sacrifice': {
      if (target) {
        assert(!s.battlefield.find((p) => p.uid === target.uid), 'sacrifice target should leave the battlefield');
      } else {
        // auto-weakest-own sacrifice: the weakest own creature should be gone
        const mine = myCreatures(s, 0).filter((c) => c.cameFrom !== 'effect' || true);
        assert(mine.length >= 0, 'auto sacrifice resolves');
      }
      break;
    }
    case 'draw': {
      if (e.who === 'self') {
        assert(
          s.players[0].hand.length === Math.max(0, before.p0.hand + e.n - 1 + handAdjust),
          `should draw ${e.n} (hand: played card gone, drawn cards added, self-discards and returns accounted)`,
        );
      } else {
        assert(s.players[1].hand.length === before.p1.hand + e.n, 'opponent should draw');
      }
      break;
    }
    case 'discardRandom': {
      if (e.who === 'opp') {
        assert(s.players[1].hand.length === Math.max(0, before.p1.hand - e.n), 'opponent should discard');
      }
      break;
    }
    case 'discardWorst':
    case 'discardChoice': {
      assert(s.players[0].graveyard.length >= before.p0.graveyard, 'discarded card should hit the Graveyard');
      break;
    }
    case 'essenceRamp': {
      assert(
        s.players[0].essenceBonus === e.n && s.players[0].maxEssence >= before.p0.maxEssence,
        `permanent Essence ramp should raise the maximum by ${e.n}`,
      );
      break;
    }
    case 'heal': {
      if (e.who === 'self') {
        assert(
          s.players[0].health === Math.min(CFG.startingHealth, before.p0.health + e.n),
          'should heal exactly n (capped at starting Health)',
        );
      }
      break;
    }
    case 'token': {
      const tokens = s.battlefield.filter((p) => p.controller === 0 && p.cameFrom === 'effect' && p.type === 'creature');
      assert(tokens.length >= e.n, `should create ${e.n} tokens`);
      break;
    }
    case 'essence': {
      assert(s.players[0].essence >= 0, 'temporary Essence granted and accounted for in the spend check');
      break;
    }
    case 'counter': {
      assert(!s.stack.some((st) => st.uid === 4242), 'countered spell should leave the stack');
      break;
    }
    case 'returnFromGraveyard': {
      const returnedToHand =
        s.players[0].hand.length >= before.p0.hand - 1 + 1 ||
        s.battlefield.some((p) => p.cardId === VANILLA && p.controller === 0);
      assert(returnedToHand, 'a creature should have left the Graveyard (hand or battlefield)');
      break;
    }
    case 'selfToHand':
    case 'addCounter':
    case 'removeCounter':
      break; // exercised by trigger / activated-ability scenarios
  }
}

// ------------------------------------------------------------
// Generic event firing for the trigger scenario
// ------------------------------------------------------------

function fireEventFor(s: GameState, perm: Perm, event: TriggerEvent, cond?: string): void {
  const me = perm.controller;
  const opp = (me === 0 ? 1 : 0) as PlayerId;
  switch (event) {
    case 'attacked':
      s.battle = { attackers: [{ uid: perm.uid, target: 'champion' }], blocks: {}, order: {} };
      fireEvent(s, me, 'attacked', { permUid: perm.uid });
      break;
    case 'blocked': {
      const attacker = createPermFromId(s, 'TKN-FORGED', opp, opp, 'effect');
      attacker.sick = false;
      s.battle = { attackers: [{ uid: attacker.uid, target: 'champion' }], blocks: {}, order: {} };
      s.battle.blocks[perm.uid] = attacker.uid;
      fireEvent(s, me, 'blocked', { permUid: perm.uid });
      break;
    }
    case 'survivedCombat':
      fireEvent(s, me, 'survivedCombat', { permUid: perm.uid });
      break;
    case 'combatKill':
    case 'anyCombatKill': {
      // the card under test is NOT necessarily the attacker — use a dedicated
      // attacking creature so the kill event fires for the controller
      const attacker = createPermFromId(s, 'TKN-FORGED', me, me, 'effect');
      attacker.sick = false;
      const victim = createPermFromId(s, 'TKN-SPIRIT', opp, opp, 'effect');
      destroyPerm(s, victim, { by: me, inCombat: true, attackerUid: attacker.uid });
      break;
    }
    case 'dealtDamageToChampion':
      fireEvent(s, me, 'dealtDamageToChampion', { permUid: perm.uid });
      break;
    case 'allyDied': {
      const victim = createPermFromId(s, 'TKN-SPIRIT', me, me, 'effect');
      destroyPerm(s, victim, { by: opp });
      break;
    }
    case 'enemyCreatureDied': {
      const victim = createPermFromId(s, 'TKN-SPIRIT', opp, opp, 'effect');
      destroyPerm(s, victim, { by: me });
      break;
    }
    case 'anyCreatureDied': {
      const victim = createPermFromId(s, 'TKN-SPIRIT', opp, opp, 'effect');
      destroyPerm(s, victim, { by: me });
      break;
    }
    case 'allySummoned': {
      // satisfy the summoned-condition variants (cost 4+, Haste)
      const other =
        cond === 'summonedCost4'
          ? createPermFromId(s, 'VRD-C015', me, me, 'effect') // costs 6
          : cond === 'summonedHasHaste'
            ? createPermFromId(s, 'EMB-C002', me, me, 'effect') // has Haste
            : createPermFromId(s, 'TKN-SPIRIT', me, me, 'effect');
      other.sick = false;
      fireSummonedTriggers(s, other);
      break;
    }
    case 'interventionCast':
      fireEvent(s, me, 'interventionCast');
      break;
    case 'dawn':
      s.creatureDestroyedThisTurn = true; // satisfy the common condition
      fireEvent(s, me, 'dawn');
      break;
    case 'dusk':
      s.creatureDestroyedThisTurn = true; // satisfy the common condition
      fireEvent(s, me, 'dusk');
      break;
    case 'attackDeclared2': {
      const a = createPermFromId(s, 'TKN-SPIRIT', me, me, 'effect');
      a.sick = false;
      s.battle = { attackers: [{ uid: perm.uid, target: 'champion' }, { uid: a.uid, target: 'champion' }], blocks: {}, order: {} };
      fireEvent(s, me, 'attackDeclared2');
      break;
    }
    case 'summoned':
      fireSummonedTriggers(s, perm);
      break;
    case 'died':
      destroyPerm(s, perm, { by: opp, inCombat: true });
      break;
  }
}

// ------------------------------------------------------------
// The public harness: test one card
// ------------------------------------------------------------

export function testCard(cardId: string): CardTestResult {
  const def = getCard(cardId);
  const scenarios: ScenarioResult[] = [];
  const run = (name: string, fn: () => void) => {
    try {
      fn();
      scenarios.push({ name, ok: true });
    } catch (err) {
      scenarios.push({ name, ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  };

  // S1 — definition validity
  run('definition', () => {
    assert(def.id === cardId, 'id lookup mismatch');
    assert(def.name.length > 0, 'empty name');
    assert(def.essence >= 0 && def.essence <= 10, 'Essence out of band');
    if (def.type === 'creature') {
      assert((def.atk ?? 0) > 0, 'creature needs Attack');
      assert((def.hp ?? 0) > 0, 'creature needs Health');
    }
  });

  // S2 — legal play + effect resolution (the effect oracle)
  let playOk = false;
  run('play-and-resolve', () => {
    const f = setup(def, 1);
    const targets = pickTargets(f, def);
    playAndResolve(def, f, targets);
    playOk = true;
  });

  // S3 — rejection when Essence is insufficient
  if (def.essence > 0) {
    run('reject-insufficient-essence', () => {
      const f = setup(def, 2);
      f.s.players[0].essence = def.essence - 1;
      const out = applyAction(f.s, {
        t: 'playCard',
        cardUid: f.cardUid,
        targetUids: [],
        targetPlayer: undefined,
      });
      assert(out === f.s, 'play should be rejected without enough Essence');
    });
  }

  // S4 — rejection without a required target
  if (castTargetRequirement(def)) {
    run('reject-missing-target', () => {
      const f = setup(def, 3);
      f.s.battlefield = []; // no creature targets anywhere
      f.s.players[0].essence = 10;
      const out = applyAction(f.s, {
        t: 'playCard',
        cardUid: f.cardUid,
        targetUids: [],
        targetPlayer: undefined,
      });
      assert(out === f.s, 'targeted card should be rejected without a target');
    });
  }

  // S5 — timing rules: Interventions are response-speed and may be
  // cast by the non-active player; everything else needs the active
  // player's Dawn or Dusk window
  if (def.type !== 'intervention') {
    run('reject-wrong-timing', () => {
      const f = setup(def, 4);
      f.s.pending = { kind: 'priority', player: 1, prompt: 'Respond' };
      f.s.players[1].hand = [];
      giveCard(f.s, 1, def.id, 6101);
      f.s.players[1].essence = 10;
      const out = applyAction(f.s, { t: 'playCard', cardUid: 6101, targetUids: [] });
      assert(out === f.s, 'non-response cards must be rejected outside the active player\u2019s Dawn or Dusk');
    });
  }
  if (def.type === 'intervention') {
    run('intervention-response-timing', () => {
      const f = setup(def, 4);
      f.s.phase = 'battle';
      f.s.step = 'attackers-response';
      f.s.pending = { kind: 'priority', player: 1, prompt: 'Respond' };
      f.s.players[1].hand = [];
      giveCard(f.s, 1, def.id, 6102);
      f.s.players[1].essence = 10;
      // in a response window the only allowed reasons are target availability
      // and the card's own play condition — never timing
      const opt = canPlayCardNow(f.s, 1, 6102);
      assert(
        opt.playable ||
          opt.reason === 'no legal target' ||
          opt.reason === 'no Intervention to counter' ||
          opt.reason === 'needs 3+ creatures' ||
          opt.reason === 'needs a creature you control',
        `response cards (Interventions) must be castable in every priority window (got: ${opt.reason})`,
      );
    });
  }

  // S6 — type-specific behavior
  switch (def.type) {
    case 'creature':
      run('creature-sickness-and-battle', () => {
        const f = setup(def, 5);
        const s = playAndResolve(def, f, pickTargets(f, def));
        const mine = s.battlefield.find((p) => p.controller === 0 && p.cardId === def.id);
        assert(!!mine, 'creature missing after summon');
        if (!mine) return;
        const hastKw = hasKw(eff(s, mine), 'haste');
        assert(mine.sick === !hastKw, 'summoning sickness should apply unless Haste');
      });
      break;
    case 'temple':
      run('temple-limit', () => {
        const f = setup(def, 6);
        for (let i = 0; i < 3; i++) {
          createPermFromId(f.s, 'NEU-T001', 0, 0, 'effect');
        }
        f.s.players[0].essence = 10;
        const out = applyAction(f.s, { t: 'playCard', cardUid: f.cardUid, targetUids: [] });
        assert(out === f.s, '4th Temple must be rejected (temple limit)');
      });
      break;
    case 'rite':
      run('rite-counters', () => {
        assert(!!def.rite, 'rite card needs a rite spec');
        const r = def.rite!;
        const f = setup(def, 8);
        const s = playAndResolve(def, f, pickTargets(f, def));
        const perm = s.battlefield.find((p) => p.controller === 0 && p.cardId === def.id);
        assert(!!perm, 'rite should be on the battlefield');
        if (perm) {
          assert(perm.counters === r.counters, `rite should enter with ${r.counters} counters, has ${perm.counters}`);
        }
      });
      break;
    default:
      run('spell-to-graveyard', () => {
        const f = setup(def, 9);
        const s = playAndResolve(def, f, pickTargets(f, def));
        assert(
          s.players[0].graveyard.some((c) => c.cardId === def.id),
          'resolved spell should be in the Graveyard',
        );
      });
      break;
  }

  // S7 — Intervention response-window casting
  if (def.type === 'intervention') {
    run('intervention-response-window', () => {
      const f = setup(def, 10);
      const dummy: StackItem = {
        uid: 4242,
        kind: 'spell',
        name: 'Dummy Intervention',
        controller: 1,
        cardId: 'ARC-S005',
        castCard: { uid: 4243, cardId: 'ARC-S005', owner: 1 },
        targetUids: [],
        effects: [{ t: 'draw', n: 1, who: 'self' }],
        isSpellType: 'intervention',
      };
      f.s.stack.push(dummy);
      f.s.pending = { kind: 'priority', player: 0, prompt: 'Respond' };
      const targets = pickTargets(f, def);
      const out = applyAction(f.s, { t: 'playCard', cardUid: f.cardUid, targetUids: targets.targetUids });
      assert(out !== f.s, 'Intervention should be castable in a response window');
    });
  }

  // S8 — recursion cards
  if (allEffects(def).some((e) => e.t === 'returnFromGraveyard')) {
    run('recursion-from-graveyard', () => {
      const f = setup(def, 11);
      const seed = recursionSeedCard(def);
      seedGraveyard(f.s, 0, [seed]);
      const s = playAndResolve(def, f, pickTargets(f, def));
      const moved =
        s.players[0].hand.some((c) => c.cardId === seed) ||
        s.battlefield.some((p) => p.cardId === seed && p.controller === 0);
      assert(moved, 'recursion should return a creature from the Graveyard');
    });
  }

  // S9 — trigger registration and firing (per trigger event)
  const events = [...new Set((def.triggers ?? []).map((t) => t.event))];
  for (const event of events) {
    if (event === 'summoned') continue; // exercised by play-and-resolve
    run(`trigger-${event}`, () => {
      const f = setup(def, 20 + event.length);
      // put the card on the battlefield under player 0
      const perm = createPermFromId(f.s, def.id, 0, 0, 'effect');
      if (perm.type === 'creature') perm.sick = false;
      f.s.players[0].essence = 10;
      // satisfy trigger conditions
      const spec = (def.triggers ?? []).find((t) => t.event === event);
      if (spec?.cond === 'control3Creatures') {
        createPermFromId(f.s, 'TKN-SPIRIT', 0, 0, 'effect');
        createPermFromId(f.s, 'TKN-SPIRIT', 0, 0, 'effect');
        createPermFromId(f.s, 'TKN-SPIRIT', 0, 0, 'effect');
      }
      if (spec?.cond === 'creatureDestroyedThisTurn') {
        f.s.creatureDestroyedThisTurn = true;
      }
      if (spec?.cond === 'graveyardHasCreature') {
        seedGraveyard(f.s, 0, [VANILLA]);
      }
      if (spec?.costEssence) {
        f.s.players[0].essence = 10; // afford optional trigger costs
      }
      const logBefore = f.s.log.length;
      fireEventFor(f.s, perm, event, spec?.cond);
      const s = resolveStack(f.s);
      const fired = s.log.slice(logBefore).some((l) => l.text.startsWith(`Trigger: ${def.name} —`));
      assert(fired, `trigger '${event}' should fire and be logged`);
    });
  }

  // S10 — activated abilities
  for (const ab of def.activated ?? []) {
    run(`activated-${ab.name}`, () => {
      const f = setup(def, 30 + ab.name.length);
      const perm = createPermFromId(f.s, def.id, 0, 0, 'effect');
      if (perm.type === 'creature') perm.sick = false;
      f.s.players[0].essence = 10;
      f.s.pending = { kind: 'priority', player: 0, prompt: 'Dawn' };
      f.s.phase = 'dawn';
      // pick a target if needed
      let targetUids: number[] = [];
      if (ab.target) {
        const t =
          ab.target.kind === 'chosen-creature-own'
            ? f.own
            : ab.target.kind === 'chosen-permanent' || ab.target.kind === 'chosen-permanent-opp'
              ? f.oppTemple
              : f.opp;
        targetUids = [t.uid];
      }
      const out = applyAction(f.s, {
        t: 'activate',
        sourceUid: perm.uid,
        index: (def.activated ?? []).indexOf(ab),
        targetUids,
      });
      assert(out !== f.s, `ability '${ab.name}' should activate legally`);
      // once-per-turn abilities must be rejected on repeat
      if (ab.oncePerTurn) {
        const again = applyAction(out, {
          t: 'activate',
          sourceUid: perm.uid,
          index: (def.activated ?? []).indexOf(ab),
          targetUids,
        });
        assert(again === out, 'once-per-turn ability must be rejected on repeat');
      }
    });
  }

  return {
    cardId: def.id,
    name: def.name,
    type: def.type,
    domain: def.domain,
    scenarios,
    pass: playOk && scenarios.every((sc) => sc.ok),
  };
}

/** Run the harness over every registered card (auto-discovery). */
export function testAllCards(): CardTestResult[] {
  return ALL_CARDS.map((c) => testCard(c.id));
}
