import type { Effect, GameState, Perm, PlayerId, StackItem, TargetSpec } from './types';
import {
  eff,
  other,
  log,
  newUid,
  installEffectRunner,
  getPerm,
  myCreatures,
  gainEcho,
  gainEssence,
  healSovereign,
  damageSovereign,
  drawCards,
  discardRandomCards,
  discardWorstCard,
  destroyPerm,
  sName,
  fireEvent,
  fireSovereignPassive,
  kwVal,
  markPermDamage,
} from './core';
import { getCard, SOVEREIGN_MAP } from './registry';
import { CFG } from './constants';

// ============================================================
// Effect interpreter — every card and Ascendant Power reuses these
// parametric mechanics (data-driven content). Installing the
// runner lets core.ts resolve Sovereign passives without an
// import cycle.
// ============================================================

/** Resolve all effects of a stack item. */
export function runEffects(s: GameState, item: StackItem, controller: PlayerId): void {
  for (const e of item.effects) {
    applyEffect(s, e, item, controller);
    if (s.winner !== null) return;
  }
}

installEffectRunner(runEffects);

/** Perm targets referenced by a target spec at resolution time.
 *
 * Semantics (fixed 2026 rework, regression-tested):
 * - 'self'    → the source permanent of the ability/trigger (sourceUid)
 * - 'event'   → the permanent captured at trigger time (targetUids)
 * - 'chosen*' → targets selected when the spell/ability was put on the stack
 */
function targetPerms(s: GameState, item: StackItem, spec: TargetSpec, controller: PlayerId): Perm[] {
  void controller;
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
    case 'chosen-creature-or-sovereign': // BUG-2026-06 fix: was missing — creature targets of creature-or-Sovereign spells never resolved
    case 'chosen-permanent': // BUG-2026-06 (cont.): permanent targets never resolved either
    case 'chosen-permanent-opp':
    case 'attacking-or-blocking':
    case 'chosen-attacker':
    case 'event':
      return item.targetUids
        .map((uid) => getPerm(s, uid))
        .filter((p): p is Perm => !!p);
    case 'opp-sovereign':
    case 'self-sovereign':
      return [];
    default:
      return [];
  }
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
        const through = markPermDamage(perm, effect.n);
        if (through < effect.n) {
          log(s, `${getCard(perm.cardId).name}'s Aegis absorbs ${effect.n - through} damage.`, 'effect', controller);
        }
        perm.lastDamager = controller;
        perm.lastDamageCombat = false;
        log(
          s,
          `${sName(s, controller)} deals ${effect.n} damage to ${getCard(perm.cardId).name}.`,
          'effect',
          controller,
        );
      }
      // Sovereign target (creature-or-Sovereign spells)
      if (item.targetPlayer !== undefined) {
        damageSovereign(s, item.targetPlayer, effect.n, controller, false);
      }
      break;
    }
    case 'damageSovereign': {
      const target = effect.who === 'opp' ? opp : controller;
      damageSovereign(s, target, effect.n, controller, false);
      break;
    }
    case 'damageAllCreatures': {
      const victims = effect.who === 'opp' ? myCreatures(s, opp) : [...s.battlefield].filter((p) => p.type === 'creature');
      for (const perm of victims) {
        const through = markPermDamage(perm, effect.n);
        if (through < effect.n) {
          log(s, `${getCard(perm.cardId).name}'s Aegis absorbs ${effect.n - through} damage.`, 'effect', controller);
        }
        perm.lastDamager = controller;
        perm.lastDamageCombat = false;
      }
      log(s, `${effect.n} damage is dealt to ${effect.who === 'opp' ? "the opponent's" : 'all'} creatures.`, 'effect', controller);
      break;
    }
    case 'buff': {
      const perms = targetPerms(s, item, effect.target, controller);
      for (const perm of perms) {
        perm.buffs.push({ atk: effect.atk ?? 0, hp: effect.hp ?? 0, grantKw: [], dur: effect.dur });
        log(
          s,
          `${getCard(perm.cardId).name} gets ${effect.atk ? `${effect.atk > 0 ? '+' : ''}${effect.atk}/${effect.hp ?? 0}` : `+0/${effect.hp ?? 0}`}${effect.dur === 'dawn' ? ' until Dawn' : ''}.`,
          'effect',
          controller,
        );
      }
      break;
    }
    case 'buffOwn': {
      for (const perm of myCreatures(s, controller)) {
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
        `${sName(s, controller)}'s creatures${effect.subtypes ? ` (${effect.subtypes.join('/')})` : ''} get ${effect.atk ?? 0}/${effect.hp ?? 0}${effect.grantKw?.length ? ` and ${effect.grantKw.map((k) => k.id).join(', ')}` : ''}${effect.dur === 'dawn' ? ' until Dawn' : ' permanently'}.`,
        'effect',
        controller,
      );
      break;
    }
    case 'grantKw': {
      const perms = targetPerms(s, item, effect.target, controller);
      for (const perm of perms) {
        perm.buffs.push({ atk: 0, hp: 0, grantKw: effect.kw, dur: effect.dur });
        log(s, `${getCard(perm.cardId).name} gains ${effect.kw.map((k) => k.id).join(', ')}.`, 'effect', controller);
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
      const perms = targetPerms(s, item, effect.target, controller);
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
    case 'exileDiscard': {
      // Graveyard interaction: exile up to n creature cards from the target
      // player's discard pile (highest Essence cost first — deterministic,
      // transparent in the log). Counterplay to recursion engines.
      const target = effect.who === 'opp' ? opp : controller;
      const p = s.players[target];
      const picks: { idx: number; cardId: string }[] = [];
      p.discard.forEach((c, idx) => {
        const def = getCard(c.cardId);
        if (def.type === 'creature') picks.push({ idx, cardId: c.cardId });
      });
      picks.sort((a, b) => getCard(b.cardId).essence - getCard(a.cardId).essence);
      const chosen = picks.slice(0, effect.n);
      for (const pick of [...chosen].sort((a, b) => b.idx - a.idx)) {
        const card = p.discard.splice(pick.idx, 1)[0];
        p.exile.push(card);
        log(s, `${getCard(card.cardId).name} is unwritten from ${sName(s, target)}'s discard pile.`, 'effect', controller);
      }
      if (chosen.length === 0) {
        log(s, `${item.name}: no creature cards to exile from ${sName(s, target)}'s discard pile.`, 'effect', controller);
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
    case 'discardWorst': {
      for (let i = 0; i < effect.n; i++) {
        discardWorstCard(s, controller);
      }
      break;
    }
    case 'heal': {
      const target = effect.who === 'self' ? controller : opp;
      healSovereign(s, target, effect.n);
      break;
    }
    case 'token': {
      for (let i = 0; i < effect.n; i++) {
        const token = createPermFromId(s, tokenCardId(effect), controller, controller, 'effect');
        log(s, `${sName(s, controller)} creates ${getCard(token.cardId).name} (${effect.atk}/${effect.hp}).`, 'effect', controller);
      }
      break;
    }
    case 'echo': {
      gainEcho(s, controller, effect.n, item.name);
      break;
    }
    case 'essence': {
      gainEssence(s, controller, effect.n, effect.temp);
      break;
    }
    case 'counter': {
      // targetUids reference a stack item uid
      const idx = s.stack.findIndex((st) => st.uid === item.targetUids[0]);
      if (idx >= 0) {
        const target = s.stack.splice(idx, 1)[0];
        if (target.castCard) {
          s.players[target.controller].discard.push(target.castCard);
        }
        log(s, `${sName(s, controller)} counters ${target.name}.`, 'effect', controller);
      }
      break;
    }
    case 'returnFromDiscard': {
      returnFromDiscard(s, controller, effect.maxEssence, effect.to, item.name);
      break;
    }
    case 'selfToHand': {
      const p = s.players[controller];
      const idx = p.discard.findIndex((c) => c.cardId === item.cardId);
      if (idx >= 0) {
        const c = p.discard.splice(idx, 1)[0];
        p.hand.push(c);
        log(s, `${getCard(c.cardId).name} returns to ${sName(s, controller)}'s hand.`, 'effect', controller);
      }
      break;
    }
    case 'attach': {
      const equip = getPerm(s, item.sourceUid ?? -1);
      const dest = getPerm(s, item.targetUids[0] ?? -1);
      if (equip && dest && dest.type === 'creature') {
        equip.attachedTo = dest.uid;
        log(s, `${getCard(equip.cardId).name} attaches to ${getCard(dest.cardId).name}.`, 'effect', controller);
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
    case 'scry': {
      // Foresee: deterministic policy — keep the castable-soonest card on top,
      // send the rest to the bottom (most expensive first). Fully logged.
      const p = s.players[controller];
      const n = Math.min(effect.n, p.deck.length);
      if (n === 0) {
        log(s, `${item.name}: the deck is empty, nothing to Foresee.`, 'effect', controller);
        break;
      }
      const seen = p.deck.slice(0, n);
      log(s, `${sName(s, controller)} foresees: ${seen.map((c) => getCard(c.cardId).name).join(', ')}.`, 'effect', controller);
      const sorted = [...seen].sort((a, b) => {
        const da = getCard(a.cardId);
        const db = getCard(b.cardId);
        return da.essence - db.essence || da.name.localeCompare(db.name);
      });
      const keep = sorted[0];
      const toBottom = sorted.slice(1).reverse(); // most expensive hits the bottom first
      p.deck = [...p.deck.slice(n)];
      p.deck.unshift(keep);
      for (const c of toBottom) p.deck.push(c);
      log(
        s,
        `${sName(s, controller)} keeps ${getCard(keep.cardId).name} on top; ${toBottom.map((c) => getCard(c.cardId).name).join(', ') || 'nothing'} goes to the bottom.`,
        'effect',
        controller,
      );
      break;
    }
    case 'copySpell': {
      // Reflection: copy the top spell still on the stack (below this one).
      // The copy is pushed on top: it resolves before the original.
      const target = [...s.stack].reverse().find((st) => st.kind === 'spell');
      if (!target) {
        log(s, `${item.name}: no spell to reflect.`, 'effect', controller);
        break;
      }
      const copy: StackItem = {
        uid: newUid(s),
        kind: 'spell',
        name: `${target.name} (reflected)`,
        controller,
        cardId: target.cardId,
        targetUids: [...target.targetUids],
        targetPlayer: target.targetPlayer,
        effects: [...target.effects],
        isSpellType: target.isSpellType,
      };
      // a reflected creature/temple/... spell re-summons from nothing would be
      // dupable: only reflect spells whose cast card is not needed (miracles /
      // interventions carry their effects; permanents summon from castCard)
      if (copy.isSpellType && copy.isSpellType !== 'miracle' && copy.isSpellType !== 'intervention') {
        log(s, `${item.name} cannot reflect a permanent spell.`, 'effect', controller);
        break;
      }
      s.stack.push(copy);
      log(s, `${sName(s, controller)} reflects ${target.name} — the copy resolves first.`, 'effect', controller);
      break;
    }
    case 'shield': {
      const perms = targetPerms(s, item, effect.target, controller);
      for (const perm of perms) {
        if (perm.type !== 'creature') continue;
        perm.shield += effect.n;
        log(s, `${getCard(perm.cardId).name} gains an Aegis shield preventing the next ${effect.n} damage.`, 'effect', controller);
      }
      break;
    }
    case 'schedule': {
      // Delay / Debt: queue the effects for a future turn boundary (visible in
      // state, logged when it resolves — see runScheduled in engine.ts)
      s.scheduled.push({
        uid: newUid(s),
        byPlayer: controller,
        at: effect.at,
        name: effect.text || item.name,
        effects: effect.effects,
      });
      log(s, `${sName(s, controller)} schedules: ${effect.text}.`, 'effect', controller);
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

/** Best creature in discard costing <= maxEssence (auto-best, transparent in log). */
export function bestDiscardCreature(
  s: GameState,
  player: PlayerId,
  maxEssence: number,
): { cardId: string; idx: number } | null {
  const p = s.players[player];
  let best: { cardId: string; idx: number } | null = null;
  p.discard.forEach((c, idx) => {
    const def = getCard(c.cardId);
    if (def.type !== 'creature') return;
    if (def.essence > maxEssence) return;
    if (!best || def.essence > getCard(best.cardId).essence) best = { cardId: c.cardId, idx };
  });
  return best;
}

function returnFromDiscard(
  s: GameState,
  controller: PlayerId,
  maxEssence: number,
  to: 'hand' | 'battlefield',
  source: string,
): void {
  const p = s.players[controller];
  const best = bestDiscardCreature(s, controller, maxEssence);
  if (!best) {
    log(s, `${source}: no creature costing ${maxEssence} or less Essence in ${sName(s, controller)}'s discard pile.`, 'effect', controller);
    return;
  }
  const card = p.discard.splice(best.idx, 1)[0];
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
    type: def.type === 'miracle' || def.type === 'intervention' ? 'creature' : def.type,
    subtypes: def.subtypes,
    legendary: !!def.legendary,
    equipment: !!def.equipment,
    baseAtk: def.atk ?? 0,
    baseHp: def.hp ?? 0,
    markedDamage: 0,
    baseKw: def.keywords ? [...def.keywords] : [],
    buffs: [],
    counters: def.ritual?.counters ?? 0,
    shield: 0,
    exhausted: false,
    sick: def.type === 'creature' && !def.keywords?.some((k) => k.id === 'haste'),
    usedThisTurn: [],
    cameFrom,
  };
  s.battlefield.push(perm);
  return perm;
}

/** A creature/temple/relic/ritual spell resolves: enters the battlefield. */
export function summonPerm(s: GameState, item: StackItem): void {
  const controller = item.controller;
  const cardId = item.cardId!;
  const def = getCard(cardId);
  const perm = createPermFromId(s, cardId, controller, controller, 'hand');
  log(s, `${sName(s, controller)} summons ${def.name}${def.type === 'creature' ? ` (${perm.baseAtk}/${perm.baseHp})` : ''}.`, 'action', controller);
  if (def.legendary) {
    s.stats.keyEvents.push({ turn: s.turn, text: `${sName(s, controller)} summons the legendary ${def.name}` });
  }

  // equipment: auto-attach to the best creature without equipment (logged)
  if (def.equipment) {
    autoAttach(s, perm);
  }
  fireSummonedTriggers(s, perm, item.targetUids);
}

const CHOSEN_FAMILY = new Set<string>([
  'chosen-creature',
  'chosen-creature-opp',
  'chosen-creature-own',
  'chosen-creature-or-sovereign',
  'attacking-or-blocking',
  'chosen-attacker',
  'chosen-permanent',
  'chosen-permanent-opp',
  'chosen',
]);

export function fireSummonedTriggers(s: GameState, perm: Perm, capturedTargets: number[] = []): void {
  const controller = perm.controller;
  const def = getCard(perm.cardId);
  // Sovereign passive of the summoning player (e.g. Eternal Growth)
  fireSovereignPassive(s, controller, 'ownSummon', { permUid: perm.uid });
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
  // excluded (BUG-2026-07 fix: 'another creature' semantics; previously the
  // entering permanent triggered its own allySummoned trigger)
  fireEvent(s, controller, 'allySummoned', { permUid: perm.uid }, perm.uid);
}

export function autoAttach(s: GameState, equip: Perm): void {
  const candidates = myCreatures(s, equip.controller).filter(
    (c) => !s.battlefield.some((e) => e.equipment && e.attachedTo === c.uid),
  );
  if (candidates.length === 0) {
    log(s, `${getCard(equip.cardId).name} remains unattached.`, 'effect', equip.controller);
    return;
  }
  // best = highest effective attack
  let best = candidates[0];
  let bestAtk = -1;
  for (const c of candidates) {
    const e = eff(s, c);
    if (e.atk > bestAtk) {
      bestAtk = e.atk;
      best = c;
    }
  }
  equip.attachedTo = best.uid;
  log(s, `${getCard(equip.cardId).name} attaches to ${getCard(best.cardId).name}.`, 'effect', equip.controller);
}

// ------------------------------------------------------------
// Ascendant Powers (Sovereign signature abilities)
// ------------------------------------------------------------

/** Resolve an Ascendant Power through its shared Effects (data-driven). */
export function resolveAscendantPower(s: GameState, item: StackItem): void {
  const controller = item.controller;
  const sov = SOVEREIGN_MAP[s.players[controller].sovereignId];
  if (!sov) return;
  s.stats.stats[controller].powers++;
  s.stats.keyEvents.push({ turn: s.turn, text: `${sName(s, controller)}: ${sov.power.name} (Ascendant Power)` });
  runEffects(s, { ...item, effects: sov.power.effects }, controller);
}

/** Heuristic: is this Sovereign's Ascendant Power useful in the current state? */
export function powerIsUseful(s: GameState, player: PlayerId): boolean {
  const sov = SOVEREIGN_MAP[s.players[player].sovereignId];
  if (!sov) return false;
  for (const e of sov.power.effects) {
    switch (e.t) {
      case 'buffOwn':
        if (myCreatures(s, player).length >= 2) return true;
        break;
      case 'token':
        return true;
      case 'damageSovereign':
        return true; // burn is always live: reach over walls
      case 'damageAllCreatures':
        return true; // sweep clears the path or punishes a wide board
      case 'returnFromDiscard':
        if (bestDiscardCreature(s, player, e.maxEssence) !== null) return true;
        break;
      case 'draw':
        return true;
      case 'heal':
        if (s.players[player].health < CFG.startingHealth) return true;
        break;
      default:
        break;
    }
  }
  return false;
}

// Ward cost that targeting a perm by an opponent would add
export function wardCostFor(s: GameState, perm: Perm, byPlayer: PlayerId): number {
  const e = eff(s, perm);
  if (perm.controller === byPlayer) return 0;
  return kwVal(e, 'ward');
}
