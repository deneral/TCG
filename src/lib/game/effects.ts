import type { Effect, GameState, Perm, PlayerId, StackItem, TargetSpec } from './types';
import {
  eff,
  other,
  log,
  newUid,
  getPerm,
  myCreatures,
  gainEssence,
  applyEssenceRamp,
  healChampion,
  damageChampion,
  drawCards,
  discardRandomCards,
  discardWorstCard,
  destroyPerm,
  sName,
  fireEvent,
  kwVal,
} from './core';
import { getCard } from './registry';

// ============================================================
// Effect interpreter — every card and Champion ability reuses
// these parametric mechanics (data-driven content). Installing the
// runner lets core.ts resolve Champion passives without an
// import cycle.
// ============================================================

/** Resolve all effects of a stack item. */
export function runEffects(s: GameState, item: StackItem, controller: PlayerId): void {
  for (const e of item.effects) {
    applyEffect(s, e, item, controller);
    if (s.winner !== null) return;
  }
}

/** Perm targets referenced by a target spec at resolution time.
 *
 * Semantics:
 * - 'self'    → the source permanent of the ability/trigger (sourceUid)
 * - 'event'   → the permanent captured at trigger time (targetUids)
 * - 'chosen*' → targets selected when the spell/ability was put on the stack
 * - 'auto-strongest-opp' → resolved NOW: the strongest opposing creatures
 */
function targetPerms(s: GameState, item: StackItem, spec: TargetSpec, controller: PlayerId, n = 1): Perm[] {
  switch (spec.kind) {
    case 'self': {
      const uid = item.sourceUid;
      const p = uid !== undefined ? getPerm(s, uid) : undefined;
      return p ? [p] : [];
    }
    case 'chosen':
    case 'chosen-creature':
    case 'chosen-creature-opp':
    case 'chosen-creature-own':
    case 'chosen-creature-or-champion': // creature targets of creature-or-Champion spells
    case 'chosen-permanent':
    case 'chosen-permanent-opp':
    case 'attacking-or-blocking':
    case 'chosen-attacker':
    case 'event':
      return item.targetUids
        .map((uid) => getPerm(s, uid))
        .filter((p): p is Perm => !!p);
    case 'auto-strongest-opp': {
      // deterministic auto-selection: the opponent's creatures with the
      // highest effective Attack (ties resolved by highest Health, then uid)
      const opp = other(controller);
      const pool = myCreatures(s, opp)
        .slice()
        .sort((a, b) => {
          const ea = eff(s, a);
          const eb = eff(s, b);
          if (eb.atk !== ea.atk) return eb.atk - ea.atk;
          if (eb.hp !== ea.hp) return eb.hp - ea.hp;
          return a.uid - b.uid;
        });
      return pool.slice(0, Math.max(1, n));
    }
    case 'auto-weakest-own': {
      // deterministic auto-selection: the controller's creature with the
      // lowest effective Attack (ties resolved by lowest Health, then uid)
      const pool = myCreatures(s, controller)
        .slice()
        .sort((a, b) => {
          const ea = eff(s, a);
          const eb = eff(s, b);
          if (ea.atk !== eb.atk) return ea.atk - eb.atk;
          if (ea.hp !== eb.hp) return ea.hp - eb.hp;
          return a.uid - b.uid;
        });
      return pool.slice(0, Math.max(1, n));
    }
    case 'opp-champion':
    case 'self-champion':
      return [];
    default:
      return [];
  }
}

function durLabel(dur: 'dusk' | 'next-dusk' | 'perm'): string {
  if (dur === 'dusk') return ' until Dusk';
  if (dur === 'next-dusk') return " until your next Dusk";
  return ' permanently';
}

function applyEffect(
  s: GameState,
  effect: Effect,
  item: StackItem,
  controller: PlayerId,
): void {
  const opp = other(controller);
  switch (effect.t) {
    case 'damage': {
      // creature targets
      const perms = targetPerms(s, item, effect.target, controller);
      for (const perm of perms) {
        if (perm.type !== 'creature') continue;
        perm.markedDamage += effect.n;
        perm.lastDamager = controller;
        perm.lastDamageCombat = false;
        log(
          s,
          `${sName(s, controller)} deals ${effect.n} damage to ${getCard(perm.cardId).name}.`,
          'effect',
          controller,
        );
      }
      // Champion target (creature-or-Champion spells)
      if (item.targetPlayer !== undefined) {
        damageChampion(s, item.targetPlayer, effect.n, controller, false);
      }
      break;
    }
    case 'damageChampion': {
      const target = effect.who === 'opp' ? opp : controller;
      damageChampion(s, target, effect.n, controller, false);
      break;
    }
    case 'damageAllCreatures': {
      const victims = effect.who === 'opp' ? myCreatures(s, opp) : [...s.battlefield].filter((p) => p.type === 'creature');
      for (const perm of victims) {
        perm.markedDamage += effect.n;
        perm.lastDamager = controller;
        perm.lastDamageCombat = false;
      }
      log(s, `${effect.n} damage is dealt to ${effect.who === 'opp' ? "the opponent's" : 'all'} creatures.`, 'effect', controller);
      break;
    }
    case 'damageAttackers': {
      // burn each attacking creature (optionally only the opponent's)
      const victims = (s.battle?.attackers ?? [])
        .map((a) => getPerm(s, a.uid))
        .filter((p): p is Perm => !!p && p.type === 'creature')
        .filter((p) => effect.who !== 'opp' || p.controller === opp);
      for (const perm of victims) {
        perm.markedDamage += effect.n;
        perm.lastDamager = controller;
        perm.lastDamageCombat = false;
      }
      log(s, `${effect.n} damage is dealt to each ${effect.who === 'opp' ? 'opposing ' : ''}attacking creature.`, 'effect', controller);
      break;
    }
    case 'buff': {
      const perms = targetPerms(s, item, effect.target, controller);
      for (const perm of perms) {
        perm.buffs.push({ atk: effect.atk ?? 0, hp: effect.hp ?? 0, grantKw: [], dur: effect.dur });
        log(
          s,
          `${getCard(perm.cardId).name} gets ${effect.atk ? `${effect.atk > 0 ? '+' : ''}${effect.atk}/${effect.hp ?? 0}` : `+0/${effect.hp ?? 0}`}${durLabel(effect.dur)}.`,
          'effect',
          controller,
        );
      }
      break;
    }
    case 'buffOwn': {
      // when excludeEvent is set, the trigger's source creature (captured in
      // targetUids) is skipped — "your OTHER creatures" semantics
      const excludeUid = effect.excludeEvent ? item.targetUids[0] : undefined;
      for (const perm of myCreatures(s, controller)) {
        if (excludeUid !== undefined && perm.uid === excludeUid) continue;
        if (effect.subtypes && !effect.subtypes.some((st) => perm.subtypes.includes(st))) continue;
        perm.buffs.push({
          atk: effect.atk ?? 0,
          hp: effect.hp ?? 0,
          grantKw: effect.grantKw ?? [],
          dur: effect.dur,
        });
      }
      log(
        s,
        `${sName(s, controller)}'s creatures${effect.subtypes ? ` (${effect.subtypes.join('/')})` : ''} get ${effect.atk ?? 0}/${effect.hp ?? 0}${effect.grantKw?.length ? ` and ${effect.grantKw.map((k) => (k.id === 'ward' || k.id === 'cannotBlock' ? `${k.id} ${k.x ?? ''}`.trim() : k.id)).join(', ')}` : ''}${durLabel(effect.dur)}.`,
        'effect',
        controller,
      );
      break;
    }
    case 'buffAttackers': {
      const attackers = (s.battle?.attackers ?? [])
        .map((a) => getPerm(s, a.uid))
        .filter((p): p is Perm => !!p && p.type === 'creature' && p.controller === controller);
      for (const perm of attackers) {
        perm.buffs.push({ atk: effect.atk, hp: 0, grantKw: [], dur: effect.dur });
      }
      if (attackers.length > 0) {
        log(s, `${sName(s, controller)}'s attacking creatures get +${effect.atk} Attack${durLabel(effect.dur)}.`, 'effect', controller);
      } else {
        log(s, `${item.name}: no attacking creatures to empower.`, 'effect', controller);
      }
      break;
    }
    case 'grantKw': {
      const perms = targetPerms(s, item, effect.target, controller);
      for (const perm of perms) {
        perm.buffs.push({ atk: 0, hp: 0, grantKw: effect.kw, dur: effect.dur });
        log(s, `${getCard(perm.cardId).name} gains ${effect.kw.map((k) => (k.x ? `${k.id} ${k.x}` : k.id)).join(', ')}.`, 'effect', controller);
      }
      break;
    }
    case 'shieldOwn': {
      for (const perm of myCreatures(s, controller)) perm.shielded = true;
      log(s, `${sName(s, controller)}'s creatures cannot be destroyed by damage until Dusk.`, 'effect', controller);
      break;
    }
    case 'exhaust': {
      const perms = targetPerms(s, item, effect.target, controller);
      for (const perm of perms) {
        perm.exhausted = true;
        perm.stunNextDawn = true;
        log(s, `${getCard(perm.cardId).name} is exhausted and will not ready during its controller's next Dawn.`, 'effect', controller);
      }
      break;
    }
    case 'deathMark': {
      const perms = targetPerms(s, item, effect.target, controller);
      for (const perm of perms) {
        perm.deathMark = { by: controller, dmg: effect.n };
        log(s, `${getCard(perm.cardId).name} is marked: when it dies this turn, ${sName(s, other(controller))} takes ${effect.n} damage.`, 'effect', controller);
      }
      break;
    }
    case 'cleanDamage': {
      const perms = targetPerms(s, item, effect.target, controller);
      for (const perm of perms) {
        perm.markedDamage = 0;
        perm.deathTouched = false;
        log(s, `All marked damage is removed from ${getCard(perm.cardId).name}.`, 'effect', controller);
      }
      break;
    }
    case 'destroy': {
      const perms = targetPerms(s, item, effect.target, controller);
      for (const perm of perms) {
        if (perm.type !== 'creature') continue;
        destroyPerm(s, perm, { by: controller });
      }
      break;
    }
    case 'destroyPerm': {
      const perms = targetPerms(s, item, effect.target, controller);
      for (const perm of perms) {
        if (perm.type === 'creature') continue;
        destroyPerm(s, perm, { by: controller });
      }
      break;
    }
    case 'bounce': {
      const n = effect.n ?? 1;
      const perms = targetPerms(s, item, effect.target, controller, n);
      for (const perm of perms) {
        s.battlefield = s.battlefield.filter((p) => p.uid !== perm.uid);
        const owner = perm.owner;
        if (perm.cameFrom === 'effect' && perm.cardId.startsWith('TKN-')) {
          log(s, `${getCard(perm.cardId).name} token is returned to nothing.`, 'effect', controller);
        } else {
          s.players[owner].hand.push({ uid: perm.uid, cardId: perm.cardId, owner });
          log(s, `${getCard(perm.cardId).name} returns to its owner's hand.`, 'effect', controller);
        }
      }
      break;
    }
    case 'exile': {
      const perms = targetPerms(s, item, effect.target, controller);
      for (const perm of perms) {
        s.battlefield = s.battlefield.filter((p) => p.uid !== perm.uid);
        if (!(perm.cameFrom === 'effect' && perm.cardId.startsWith('TKN-'))) {
          s.players[perm.owner].exile.push({ uid: perm.uid, cardId: perm.cardId, owner: perm.owner });
        }
        log(s, `${getCard(perm.cardId).name} is exiled.`, 'effect', controller);
      }
      break;
    }
    case 'exileGraveyard': {
      // Graveyard interaction: exile up to n creature cards from the target
      // player's Graveyard (highest Essence cost first — deterministic,
      // transparent in the log). Counterplay to recursion engines.
      const target = effect.who === 'opp' ? opp : controller;
      const p = s.players[target];
      const picks: { idx: number; cardId: string }[] = [];
      p.graveyard.forEach((c, idx) => {
        const def = getCard(c.cardId);
        if (def.type === 'creature') picks.push({ idx, cardId: c.cardId });
      });
      picks.sort((a, b) => getCard(b.cardId).essence - getCard(a.cardId).essence);
      const chosen = picks.slice(0, effect.n);
      for (const pick of [...chosen].sort((a, b) => b.idx - a.idx)) {
        const card = p.graveyard.splice(pick.idx, 1)[0];
        p.exile.push(card);
        log(s, `${getCard(card.cardId).name} is unwritten from ${sName(s, target)}'s Graveyard.`, 'effect', controller);
      }
      if (chosen.length === 0) {
        log(s, `${item.name}: no creature cards to exile from ${sName(s, target)}'s Graveyard.`, 'effect', controller);
      }
      break;
    }
    case 'sacrifice': {
      const perms = targetPerms(s, item, effect.target, controller);
      for (const perm of perms) {
        destroyPerm(s, perm, { by: controller, sacrifice: true });
      }
      break;
    }
    case 'draw': {
      const target = effect.who === 'self' ? controller : opp;
      drawCards(s, target, effect.n);
      break;
    }
    case 'discardRandom': {
      const target = effect.who === 'self' ? controller : opp;
      discardRandomCards(s, target, effect.n);
      break;
    }
    case 'discardChoice': {
      // "discard a card" (their choice): the discarding player selects the
      // card(s). Interactive games with the UI human open a pick window
      // (queued and opened after the current stack item resolves); every
      // other context (AI seat, silent simulations, engine tests) resolves
      // immediately with the deterministic worst-card heuristic.
      const target = effect.who === 'self' ? controller : opp;
      const p = s.players[target];
      if (p.hand.length === 0) {
        log(s, `${sName(s, target)} has no cards to discard.`, 'effect', controller);
        break;
      }
      const n = Math.min(effect.n, p.hand.length);
      const interactive = !s.config.silent && s.config.vsAi && target === s.config.humanPlayer;
      if (interactive) {
        s.discardQueue.push({ player: target, n, source: item.name });
        log(s, `${sName(s, target)} will discard ${n} card${n > 1 ? 's' : ''} — their choice.`, 'effect', controller);
      } else {
        for (let i = 0; i < n; i++) discardWorstCard(s, target);
      }
      break;
    }
    case 'discardWorst': {
      for (let i = 0; i < effect.n; i++) {
        discardWorstCard(s, controller);
      }
      break;
    }
    case 'heal': {
      const target = effect.who === 'self' ? controller : opp;
      healChampion(s, target, effect.n);
      break;
    }
    case 'token': {
      for (let i = 0; i < effect.n; i++) {
        const token = createPermFromId(s, tokenCardId(effect), controller, controller, 'effect');
        if (effect.kw && effect.kw.length > 0 && token.type === 'creature') {
          // tokens created with extra keywords (e.g. Haste) keep them permanently
          token.buffs.push({ atk: 0, hp: 0, grantKw: [...effect.kw], dur: 'perm' });
        }
        log(s, `${sName(s, controller)} creates ${getCard(token.cardId).name} (${effect.atk}/${effect.hp}).`, 'effect', controller);
      }
      break;
    }
    case 'essence': {
      gainEssence(s, controller, effect.n, effect.temp);
      break;
    }
    case 'essenceRamp': {
      applyEssenceRamp(s, controller, effect.n);
      break;
    }
    case 'counter': {
      // targetUids reference a stack item uid
      const idx = s.stack.findIndex((st) => st.uid === item.targetUids[0]);
      if (idx >= 0) {
        const target = s.stack.splice(idx, 1)[0];
        if (target.castCard) {
          s.players[target.controller].graveyard.push(target.castCard);
        }
        log(s, `${sName(s, controller)} counters ${target.name}.`, 'effect', controller);
      }
      break;
    }
    case 'returnFromGraveyard': {
      const times = effect.n ?? 1;
      for (let i = 0; i < times; i++) {
        returnFromGraveyard(s, controller, effect.maxEssence, effect.to, item.name);
      }
      break;
    }
    case 'selfToHand': {
      const p = s.players[controller];
      const idx = p.graveyard.findIndex((c) => c.cardId === item.cardId);
      if (idx >= 0) {
        const c = p.graveyard.splice(idx, 1)[0];
        p.hand.push(c);
        log(s, `${getCard(c.cardId).name} returns to ${sName(s, controller)}'s hand.`, 'effect', controller);
      }
      break;
    }
    case 'addCounter': {
      const perm = getPerm(s, item.sourceUid ?? -1);
      if (perm) {
        perm.counters += effect.n;
        log(s, `${getCard(perm.cardId).name} now has ${perm.counters} counter(s).`, 'effect', controller);
      }
      break;
    }
    case 'removeCounter': {
      const perm = getPerm(s, item.sourceUid ?? -1);
      if (perm) {
        perm.counters = Math.max(0, perm.counters - effect.n);
        log(s, `${getCard(perm.cardId).name} now has ${perm.counters} counter(s).`, 'effect', controller);
      }
      break;
    }
  }
}

function tokenCardId(effect: Extract<Effect, { t: 'token' }>): string {
  if (effect.token) return effect.token;
  // legacy fallback: identity derived from stats
  if (effect.atk === 1 && effect.hp === 1) return 'TKN-SPIRIT';
  if (effect.atk === 2 && effect.hp === 2) return 'TKN-AMBUSH';
  if (effect.atk === 4 && effect.hp === 4) return 'TKN-FORGED';
  if (effect.atk === 5 && effect.hp === 5) return 'TKN-TREANT';
  return 'TKN-SPIRIT';
}

/** Best creature in the Graveyard costing <= maxEssence (auto-best, transparent in log). */
export function bestGraveyardCreature(
  s: GameState,
  player: PlayerId,
  maxEssence: number,
): { cardId: string; idx: number } | null {
  const p = s.players[player];
  let best: { cardId: string; idx: number } | null = null;
  p.graveyard.forEach((c, idx) => {
    const def = getCard(c.cardId);
    if (def.type !== 'creature') return;
    if (def.essence > maxEssence) return;
    if (!best || def.essence > getCard(best.cardId).essence) best = { cardId: c.cardId, idx };
  });
  return best;
}

function returnFromGraveyard(
  s: GameState,
  controller: PlayerId,
  maxEssence: number,
  to: 'hand' | 'battlefield',
  source: string,
): void {
  const p = s.players[controller];
  const best = bestGraveyardCreature(s, controller, maxEssence);
  if (!best) {
    log(s, `${source}: no creature costing ${maxEssence} or less Essence in ${sName(s, controller)}'s Graveyard.`, 'effect', controller);
    return;
  }
  const card = p.graveyard.splice(best.idx, 1)[0];
  if (to === 'hand') {
    p.hand.push(card);
    log(s, `${getCard(card.cardId).name} returns to ${sName(s, controller)}'s hand (${source}).`, 'effect', controller);
  } else {
    const perm = createPermFromId(s, card.cardId, controller, controller, 'effect');
    fireSummonedTriggers(s, perm);
    log(s, `${getCard(card.cardId).name} returns to the battlefield (${source}).`, 'effect', controller);
  }
}

// ------------------------------------------------------------
// Permanent creation & summoning
// ------------------------------------------------------------

export function createPermFromId(
  s: GameState,
  cardId: string,
  owner: PlayerId,
  controller: PlayerId,
  cameFrom: 'hand' | 'effect',
): Perm {
  const def = getCard(cardId);
  const perm: Perm = {
    uid: newUid(s),
    cardId,
    owner,
    controller,
    type: def.type === 'intervention' ? 'creature' : def.type,
    subtypes: def.subtypes,
    legendary: !!def.legendary,
    baseAtk: def.atk ?? 0,
    baseHp: def.hp ?? 0,
    markedDamage: 0,
    baseKw: def.keywords ? [...def.keywords] : [],
    buffs: [],
    counters: def.rite?.counters ?? 0,
    exhausted: false,
    sick: def.type === 'creature' && !def.keywords?.some((k) => k.id === 'haste'),
    usedThisTurn: [],
    cameFrom,
  };
  s.battlefield.push(perm);
  return perm;
}

/** A creature/temple/rite spell resolves: enters the battlefield. */
export function summonPerm(s: GameState, item: StackItem): void {
  const controller = item.controller;
  const cardId = item.cardId!;
  const def = getCard(cardId);
  const perm = createPermFromId(s, cardId, controller, controller, 'hand');
  log(s, `${sName(s, controller)} summons ${def.name}${def.type === 'creature' ? ` (${perm.baseAtk}/${perm.baseHp})` : ''}.`, 'action', controller);
  if (def.legendary) {
    s.stats.keyEvents.push({ turn: s.turn, text: `${sName(s, controller)} summons the legendary ${def.name}` });
  }
  fireSummonedTriggers(s, perm, item.targetUids);
}

const CHOSEN_FAMILY = new Set<string>([
  'chosen-creature',
  'chosen-creature-opp',
  'chosen-creature-own',
  'chosen-creature-or-champion',
  'attacking-or-blocking',
  'chosen-attacker',
  'chosen-permanent',
  'chosen-permanent-opp',
  'chosen',
]);

export function fireSummonedTriggers(s: GameState, perm: Perm, capturedTargets: number[] = []): void {
  const controller = perm.controller;
  const def = getCard(perm.cardId);
  // the new perm's own 'summoned' triggers (chosen targets use the cast-time selection)
  for (const tr of def.triggers ?? []) {
    if (tr.event !== 'summoned') continue;
    const needsChosen = tr.effects.some(
      (e) => 'target' in e && CHOSEN_FAMILY.has((e as { target: { kind: string } }).target.kind),
    );
    const item: StackItem = {
      uid: newUid(s),
      kind: 'trigger',
      name: `${def.name} — ${tr.text}`,
      controller,
      cardId: perm.cardId,
      sourceUid: perm.uid,
      targetUids: needsChosen ? capturedTargets : [],
      effects: tr.effects,
    };
    s.stack.push(item);
    log(s, `Trigger: ${item.name}`, 'effect', controller);
  }
  // other permanents' 'allySummoned' triggers — the new permanent itself is
  // excluded ("another creature" semantics)
  fireEvent(s, controller, 'allySummoned', { permUid: perm.uid }, perm.uid);
}

// Ward cost that targeting a perm by an opponent would add
export function wardCostFor(s: GameState, perm: Perm, byPlayer: PlayerId): number {
  const e = eff(s, perm);
  if (perm.controller === byPlayer) return 0;
  return kwVal(e, 'ward');
}
