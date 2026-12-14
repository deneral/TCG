import type { CombatAssignment, GameAction, GameState, Perm, PlayerId, TargetSpec } from '../game/types';
import { eff, hasKw, other, getPerm, myCreatures } from '../game/core';
import { getCard } from '../game/registry';
import { castTargetRequirement, counterTargetNeeded } from '../game/engine';
import { validPermTargets } from '../game/legality';
import { canAttack, canBlock, guardCreatures } from '../game/combat';
import { powerIsUseful, wardCostFor } from '../game/effects';

// ============================================================
// Heuristic AI opponent ("Astral Echo"). Fully deterministic:
// plays curve, holds Interventions, blocks sensibly, uses the
// Ascendant Power. This is the Level-3 (Intermediate) profile of
// the five-level ladder — see ai/profiles.ts.
// ============================================================

export function botAction(s: GameState): GameAction {
  const p = s.pending;
  if (!p) return { t: 'pass' };
  const me = p.player;
  switch (p.kind) {
    case 'attackers':
      return { t: 'attackers', attacks: botAttackers(s, me) };
    case 'blockers':
      return { t: 'blockers', blocks: botBlockers(s, me) };
    case 'discard-dawn':
      return { t: 'discard-dawn', cardUids: botDiscardUids(s, me) };
    case 'priority':
      return botPriority(s, me);
  }
  return { t: 'pass' };
}

// ------------------------------------------------------------
// Main phase + response windows
// ------------------------------------------------------------

function botPriority(s: GameState, me: PlayerId): GameAction {
  const isMyTurn = s.active === me;
  const stackTop = s.stack[s.stack.length - 1];

  // respond to an opponent's spell on the stack: counter if scary
  if (stackTop && stackTop.controller !== me && stackTop.kind === 'spell') {
    return findCounter(s, me, stackTop) ?? { t: 'pass' };
  }

  // defender windows during combat: removal before damage
  if (!isMyTurn && s.phase === 'combat' && s.combat) {
    return maybeRemovalWindow(s, me) ?? { t: 'pass' };
  }

  if (!isMyTurn || s.phase !== 'creation') return { t: 'pass' };

  // --- main phase on my own turn ---
  const hand = s.players[me].hand;
  const essence = s.players[me].essence;

  // 1) deploy a Temple early
  const temple = hand.find(
    (c) => getCard(c.cardId).type === 'temple' && getCard(c.cardId).essence <= essence,
  );
  if (temple && s.battlefield.filter((p) => p.controller === me && p.type === 'temple').length < 3) {
    return { t: 'playCard', cardUid: temple.uid, targetUids: [] };
  }

  // 2) best affordable creature (highest cost first), including the Ward
  //    surcharge of the intended target (BUG-2026-09 fix: the bot looped on
  //    unaffordable warded targets and stalled the game)
  const creatures = hand
    .filter((c) => getCard(c.cardId).type === 'creature' && getCard(c.cardId).essence <= essence)
    .sort((a, b) => getCard(b.cardId).essence - getCard(a.cardId).essence);
  for (const pick of creatures) {
    const spec = castTargetRequirement(getCard(pick.cardId));
    if (spec) {
      const uids = botPickSummonTarget(s, me, spec);
      if (uids === null) continue;
      const target = getPerm(s, uids[0]);
      const ward = target ? wardCostFor(s, target, me) : 0;
      if (getCard(pick.cardId).essence + ward > essence) continue;
      return { t: 'playCard', cardUid: pick.uid, targetUids: uids };
    }
    return { t: 'playCard', cardUid: pick.uid, targetUids: [] };
  }

  // 3) equipment when a creature exists
  const equip = hand.find(
    (c) => getCard(c.cardId).equipment && getCard(c.cardId).essence <= essence,
  );
  if (equip && myCreatures(s, me).length > 0) {
    return { t: 'playCard', cardUid: equip.uid, targetUids: [] };
  }

  // 4) relic / ritual early
  const ritual = hand.find(
    (c) =>
      (getCard(c.cardId).type === 'ritual' || getCard(c.cardId).type === 'relic') &&
      getCard(c.cardId).essence <= essence,
  );
  if (ritual) return { t: 'playCard', cardUid: ritual.uid, targetUids: [] };

  // 5) targeted removal on the biggest opposing creature
  const oppBig = biggestOpponentCreature(s, me);
  if (oppBig && eff(s, oppBig).atk >= 4) {
    const ward = wardCostFor(s, oppBig, me);
    const removal = hand.find((c) => {
      const def = getCard(c.cardId);
      if (def.type !== 'miracle' || def.essence + ward > essence) return false;
      return (def.effects ?? []).some(
        (e) =>
          (e.t === 'destroy' || e.t === 'damage') &&
          e.target &&
          ['chosen-creature', 'chosen-creature-or-sovereign'].includes(e.target.kind),
      );
    });
    if (removal) {
      const def = getCard(removal.cardId);
      const dmg = (def.effects ?? []).find((e) => e.t === 'damage');
      const kills = !!dmg && 'n' in dmg && dmg.n >= eff(s, oppBig).hp - oppBig.markedDamage;
      const destroy = (def.effects ?? []).some(
        (e) =>
          e.t === 'destroy' &&
          (!e.target?.maxEssenceCost || getCard(oppBig.cardId).essence <= e.target.maxEssenceCost),
      );
      if (kills || destroy) {
        return { t: 'playCard', cardUid: removal.uid, targetUids: [oppBig.uid] };
      }
    }
  }

  // 6) heal when low
  const heal = hand.find((c) => {
    const def = getCard(c.cardId);
    return (
      def.type === 'miracle' &&
      def.essence <= essence &&
      (def.effects ?? []).some((e) => e.t === 'heal' && e.n >= 3)
    );
  });
  if (heal && s.players[me].health <= 12) {
    return { t: 'playCard', cardUid: heal.uid, targetUids: [] };
  }

  // 7) draw when out of cards
  const draw = hand.find((c) => {
    const def = getCard(c.cardId);
    return (
      def.type === 'miracle' &&
      def.essence <= essence &&
      (def.effects ?? []).some((e) => e.t === 'draw' && e.n >= 2)
    );
  });
  if (draw && hand.length <= 2) {
    return { t: 'playCard', cardUid: draw.uid, targetUids: [] };
  }

  // 8) useful activated abilities on rituals
  const ab = botAbility(s, me);
  if (ab) return ab;

  // 9) Ascendant Power
  if (canBotPower(s, me)) return { t: 'power' };

  return { t: 'pass' };
}

function botAbility(s: GameState, me: PlayerId): GameAction | null {
  for (const perm of s.battlefield) {
    if (perm.controller !== me) continue;
    const def = getCard(perm.cardId);
    const list = def.activated ?? [];
    for (let index = 0; index < list.length; index++) {
      const ab = list[index];
      if (ab.timing !== 'creation') continue;
      if (ab.oncePerTurn && perm.usedThisTurn.includes(ab.name)) continue;
      if (ab.exhaust && (perm.exhausted || perm.sick)) continue;
      if ((ab.essence ?? 0) > s.players[me].essence) continue;
      const isValue = ab.effects.some((e) => e.t === 'removeCounter' || e.t === 'addCounter');
      if (!isValue) continue;
      if (ab.name === 'remember' && perm.counters > 0) {
        return { t: 'activate', sourceUid: perm.uid, index, targetUids: [] };
      }
      if ((ab.name === 'stoke' || ab.name === 'tend' || ab.name === 'channel' || ab.name === 'consecrate') && s.players[me].essence > (ab.essence ?? 0)) {
        return { t: 'activate', sourceUid: perm.uid, index, targetUids: [] };
      }
      // Ossuary wither: -2/-2 the biggest enemy creature before combat
      if (ab.name === 'wither' && ab.target) {
        const targets = validPermTargets(s, me, ab.target);
        const big = targets
          .map((uid) => getPerm(s, uid))
          .filter((x): x is Perm => !!x)
          .sort((x, y) => eff(s, y).atk - eff(s, x).atk)[0];
        if (big && eff(s, big).atk >= 4) {
          return { t: 'activate', sourceUid: perm.uid, index, targetUids: [big.uid] };
        }
      }
      // Bone Altar offering: sacrifice fodder for Echoes (the value engine of
      // the Umbral sacrifice archetype)
      if (ab.name === 'offering' && ab.target) {
        const fodder = validPermTargets(s, me, ab.target)
          .map((uid) => getPerm(s, uid))
          .filter((x): x is Perm => !!x)
          .find((x) => {
            const e = eff(s, x);
            return (e.atk <= 2 && e.hp <= 2) || x.cardId.startsWith('TKN-');
          });
        if (fodder && s.players[me].echoes < 5) {
          return { t: 'activate', sourceUid: perm.uid, index, targetUids: [fodder.uid] };
        }
      }
      // draw engines: loot when Essence is spare or the hand is empty
      if (ab.name === 'gaze' || ab.name === 'consult') {
        const spare = s.players[me].essence >= 4 || s.players[me].hand.length <= 1;
        if (spare) {
          return { t: 'activate', sourceUid: perm.uid, index, targetUids: [] };
        }
      }
    }
  }
  return null;
}

function canBotPower(s: GameState, me: PlayerId): boolean {
  const p = s.players[me];
  if (p.powerUsed || p.echoes < 4) return false;
  if (s.phase !== 'creation' || s.active !== me) return false;
  return powerIsUseful(s, me);
}

function findCounter(
  s: GameState,
  me: PlayerId,
  target: GameState['stack'][number],
): GameAction | null {
  const p = s.players[me];
  for (const c of p.hand) {
    const def = getCard(c.cardId);
    // Miracles and Interventions are both castable in response windows
    if (def.type !== 'intervention' && def.type !== 'miracle') continue;
    if (!(def.effects ?? []).some((e) => e.t === 'counter')) continue;
    const restr = counterTargetNeeded(def);
    const t = target.isSpellType;
    if (restr === 'miracle' && t !== 'miracle' && t !== 'intervention') continue;
    if (def.essence > p.essence) continue;
    // counter big creatures, rituals, or dangerous spells
    if (t === 'creature' && getCard(target.cardId!).essence < 5) continue;
    return { t: 'playCard', cardUid: c.uid, targetUids: [target.uid] };
  }
  return null;
}

function maybeRemovalWindow(s: GameState, me: PlayerId): GameAction | null {
  const p = s.players[me];
  const attackers = (s.combat?.attackers ?? [])
    .map((a) => getPerm(s, a.uid))
    .filter((x): x is Perm => !!x && x.controller !== me);
  if (attackers.length === 0) return null;
  const big = [...attackers].sort((a, b) => eff(s, b).atk - eff(s, a).atk)[0];
  if (!big || eff(s, big).atk < 5) return null;
  const ward = wardCostFor(s, big, me);
  for (const c of p.hand) {
    const def = getCard(c.cardId);
    if ((def.type !== 'intervention' && def.type !== 'miracle') || def.essence + ward > p.essence) continue;
    const dmg = (def.effects ?? []).find((e) => e.t === 'damage');
    if (!dmg || dmg.target?.kind !== 'attacking-or-blocking') continue;
    if ('n' in dmg && dmg.n >= eff(s, big).hp - big.markedDamage) {
      return { t: 'playCard', cardUid: c.uid, targetUids: [big.uid] };
    }
  }
  return null;
}

function biggestOpponentCreature(s: GameState, me: PlayerId): Perm | null {
  const list = myCreatures(s, other(me));
  if (list.length === 0) return null;
  return [...list].sort((a, b) => eff(s, b).atk - eff(s, a).atk)[0];
}

/** Pick a summon trigger target (Verdant Warden buffs, Thane destroys). */
function botPickSummonTarget(s: GameState, me: PlayerId, spec: TargetSpec): number[] | null {
  switch (spec.kind) {
    case 'chosen-creature-own': {
      const own = myCreatures(s, me);
      if (own.length === 0) return null;
      const best = [...own].sort((a, b) => eff(s, b).atk - eff(s, a).atk)[0];
      return [best.uid];
    }
    case 'chosen-creature': {
      const enemies = myCreatures(s, other(me));
      if (enemies.length === 0) return null;
      const best = [...enemies].sort((a, b) => eff(s, b).atk - eff(s, a).atk)[0];
      return [best.uid];
    }
    default:
      return null;
  }
}

// ------------------------------------------------------------
// Attack declaration
// ------------------------------------------------------------

function botAttackers(s: GameState, me: PlayerId): CombatAssignment[] {
  const opp = other(me);
  const ready = myCreatures(s, me).filter((c) => canAttack(s, c));
  if (ready.length === 0) return [];
  const oppCreatures = myCreatures(s, opp);
  const myAtk = ready.reduce((sum, c) => sum + eff(s, c).atk, 0);
  const raceMode = s.players[opp].health <= myAtk || s.players[me].health <= 8;
  const guards = guardCreatures(s, opp);

  // Guard creatures must be attacked before other targets (keyword)
  if (guards.length > 0) {
    const assignments: CombatAssignment[] = [];
    const ready2 = [...ready];
    // pair the weakest guard with the weakest attacker; keep the rest for the Sovereign
    const sortedGuards = [...guards].sort((a, b) => eff(s, a).hp - eff(s, b).hp);
    let hopeless = true;
    for (const g of sortedGuards) {
      const viable = ready2.filter((r) => eff(s, r).atk >= eff(s, g).hp);
      if (viable.length === 0) continue; // nobody can damage this guard
      const fodder = viable.sort((a, b) => eff(s, a).atk - eff(s, b).atk)[0];
      assignments.push({ uid: fodder.uid, target: g.uid });
      ready2.splice(ready2.indexOf(fodder), 1);
      hopeless = false;
    }
    if (hopeless && !raceMode) {
      // attacking would only feed the guards: decline the attack
      return [];
    }
    // every Guard must be attacked before anything may target the Sovereign
    if (assignments.length < guards.length) {
      while (raceMode && ready2.length && assignments.length < guards.length) {
        const g = sortedGuards.find((x) => !assignments.some((a) => a.target === x.uid))!;
        assignments.push({ uid: ready2.pop()!.uid, target: g.uid });
      }
      return assignments;
    }
    for (const c of ready2) {
      assignments.push({ uid: c.uid, target: 'sovereign' });
    }
    if (!raceMode) {
      // don't send the rest into a wall of blockers
      const badTrade = oppCreatures.some((b) => {
        return ready2.some((r) => {
          if (!canBlock(s, b, r)) return false;
          return eff(s, b).atk >= eff(s, r).hp && eff(s, b).hp > eff(s, r).atk;
        });
      });
      if (badTrade) {
        // keep only the guard-directed attacks
        return assignments.filter((a) => a.target !== 'sovereign');
      }
    }
    return assignments;
  }

  // no guards: send what likely survives or matters
  const assignments: CombatAssignment[] = [];
  for (const c of ready) {
    if (raceMode) {
      assignments.push({ uid: c.uid, target: 'sovereign' });
      continue;
    }
    const e = eff(s, c);
    const danger = oppCreatures.some((b) => {
      if (!canBlock(s, b, c)) return false;
      const be = eff(s, b);
      return be.atk >= e.hp && be.hp > e.atk;
    });
    const threat = e.atk >= 6 || hasKw(e, 'trample') || hasKw(e, 'flying') || oppCreatures.length === 0;
    if (!danger || threat) assignments.push({ uid: c.uid, target: 'sovereign' });
  }
  return assignments;
}

// ------------------------------------------------------------
// Block declaration
// ------------------------------------------------------------

function botBlockers(s: GameState, me: PlayerId): { blockerUid: number; attackerUid: number }[] {
  const combat = s.combat;
  if (!combat) return [];
  const blocks: { blockerUid: number; attackerUid: number }[] = [];
  const used = new Set<number>();
  const attackers = combat.attackers
    .map((a) => ({ a, perm: getPerm(s, a.uid) }))
    .filter((x): x is { a: CombatAssignment; perm: Perm } => !!x.perm && x.perm.controller !== me);
  const myBlockers = myCreatures(s, me).filter(
    (b) => !b.exhausted && attackers.some((x) => canBlock(s, b, x.perm)),
  );
  const sorted = [...attackers].sort((x, y) => eff(s, y.perm).atk - eff(s, x.perm).atk);
  for (const { a } of sorted) {
    if (a.target !== 'sovereign') continue; // direct guard attacks cannot be blocked
    const attacker = getPerm(s, a.uid)!;
    const aEff = eff(s, attacker);
    const candidates = myBlockers.filter((b) => !used.has(b.uid) && canBlock(s, b, attacker));
    if (candidates.length === 0) continue;
    const clean = candidates.find((b) => {
      const be = eff(s, b);
      const kills = be.atk >= aEff.hp || (hasKw(be, 'deathtouch') && be.atk >= 1);
      return kills && aEff.atk < be.hp;
    });
    // favorable trade: the blocker kills the attacker and is cheaper to lose
    const trade = candidates.find(
      (b) =>
        (eff(s, b).atk >= aEff.hp || (hasKw(eff(s, b), 'deathtouch') && eff(s, b).atk >= 1)) &&
        getCard(b.cardId).essence < getCard(attacker.cardId).essence,
    );
    const desperate = s.players[me].health <= 10 || aEff.atk >= 5;
    const chosen =
      clean ??
      trade ??
      (desperate ? [...candidates].sort((x, y) => eff(s, y).hp - eff(s, x).hp)[0] : null);
    if (chosen) {
      used.add(chosen.uid);
      blocks.push({ blockerUid: chosen.uid, attackerUid: a.uid });
    }
  }
  return blocks;
}

// ------------------------------------------------------------
// Dusk discard
// ------------------------------------------------------------

function botDiscardUids(s: GameState, me: PlayerId): number[] {
  const p = s.players[me];
  const excess = p.hand.length - 7;
  const sorted = [...p.hand].sort((a, b) => {
    const da = getCard(a.cardId);
    const db = getCard(b.cardId);
    return db.essence - da.essence || (da.type === 'creature' ? 1 : 0) - (db.type === 'creature' ? 1 : 0);
  });
  void s;
  return sorted.slice(0, Math.max(0, excess)).map((c) => c.uid);
}
