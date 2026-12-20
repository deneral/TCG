import type { CardDef, CombatAssignment, GameAction, GameState, Perm, PlayerId, TargetSpec } from '../game/types';
import { eff, hasKw, other, getPerm, myCreatures } from '../game/core';
import { getCard } from '../game/registry';
import { castTargetRequirement, counterTargetNeeded } from '../game/engine';
import { validPermTargets } from '../game/legality';
import { canAttack, canBlock, guardCreatures, ensureChallengeBlocks } from '../game/combat';
import { powerIsUseful, wardCostFor } from '../game/effects';

// ============================================================
// Heuristic AI opponent ("Astral Echo"). Fully deterministic:
// plays curve, holds Interventions, blocks sensibly, uses the
// Ascendant Power. This is the Level-3 (Intermediate) profile of
// the five-level ladder — see ai/profiles.ts.
// ============================================================

export function botAction(s0: GameState): GameAction {
  const p = s0.pending;
  if (!p) return { t: 'pass' };
  const me = p.player;
  // cards whose Echo cost is not payable are invisible to the heuristics
  // (they only reason about Essence); a read-only view avoids proposing them
  let s = s0;
  const pl = s0.players[me];
  if (p.kind === 'priority' && pl.hand.some((c) => (getCard(c.cardId).echo ?? 0) > pl.echoes)) {
    const players = [...s0.players] as GameState['players'];
    players[me] = { ...pl, hand: pl.hand.filter((c) => (getCard(c.cardId).echo ?? 0) <= pl.echoes) };
    s = { ...s0, players };
  }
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

  // respond to an opponent's spell on the stack: counter if scary, else
  // consider reflecting a valuable spell back at them (Reflection)
  if (stackTop && stackTop.controller !== me && stackTop.kind === 'spell') {
    const counter = findCounter(s, me, stackTop);
    if (counter) return counter;
    const reflect = botReflect(s, me, stackTop);
    if (reflect) return reflect;
    return { t: 'pass' };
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
    const def = getCard(pick.cardId);
    const spec = castTargetRequirement(def);
    if (spec) {
      const uids = botPickSummonTarget(s, me, spec, def);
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

  // 5) targeted removal on the biggest opposing creature — destroy/damage
  // spells kill it, bounce spells reset it (tempo answer: a bounced threat
  // costs the opponent a full turn of development). Miracles and Interventions
  // are both castable during the active player's own Creation.
  const oppBig = biggestOpponentCreature(s, me);
  if (oppBig && eff(s, oppBig).atk >= 4) {
    const ward = wardCostFor(s, oppBig, me);
    const removal = hand.find((c) => {
      const def = getCard(c.cardId);
      if ((def.type !== 'miracle' && def.type !== 'intervention') || def.essence + ward > essence) return false;
      return (def.effects ?? []).some((e) => {
        const spec = (e as { target?: TargetSpec }).target;
        // 'damaged-only' removal (Sudden Reaping) needs a pre-damaged
        // target, or the cast is rejected in an endless loop
        if (spec?.damaged && oppBig.markedDamage <= 0) return false;
        if (['chosen-creature', 'chosen-creature-or-sovereign'].includes(spec?.kind ?? '')) {
          return e.t === 'destroy' || e.t === 'damage' || e.t === 'bounce';
        }
        return e.t === 'bounce' && spec?.kind === 'chosen-creature';
      });
    });
    if (removal) {
      const def = getCard(removal.cardId);
      const dmg = (def.effects ?? []).find((e) => e.t === 'damage');
      const kills = !!dmg && 'n' in dmg && dmg.n >= eff(s, oppBig).hp - oppBig.markedDamage + oppBig.shield;
      const destroy = (def.effects ?? []).some(
        (e) =>
          e.t === 'destroy' &&
          (!e.target?.maxEssenceCost || getCard(oppBig.cardId).essence <= e.target.maxEssenceCost),
      );
      // bounce counts as an answer for expensive threats: the tempo swing is
      // worth a card against bodies the hand cannot kill
      const tempo = (def.effects ?? []).some(
        (e) => e.t === 'bounce' && getCard(oppBig.cardId).essence >= 4,
      );
      if (kills || destroy || tempo) {
        return { t: 'playCard', cardUid: removal.uid, targetUids: [oppBig.uid] };
      }
    }
  }

  // 5.5) graveyard hate: unwritten ledgers — when the opponent's discard pile
  // has become a resource (recursion engines), remove the fuel
  const oppDiscardCreatures = s.players[other(me)].discard.filter(
    (c) => getCard(c.cardId).type === 'creature',
  ).length;
  if (oppDiscardCreatures >= 3) {
    const hate = hand.find((c) => {
      const def = getCard(c.cardId);
      if (def.essence > essence) return false;
      return (def.effects ?? []).some(
        (e) => e.t === 'exileDiscard' && e.who === 'opp',
      );
    });
    if (hate) {
      return { t: 'playCard', cardUid: hate.uid, targetUids: [] };
    }
  }

  // 5.6) pre-combat protection: cast Guard/Ward buffs on the best blocker when
  // the opponent's board threatens (defense is an active decision)
  const myBlockers = myCreatures(s, me);
  if (myBlockers.length >= 2 && myCreatures(s, other(me)).length >= 2) {
    const protect = hand.find((c) => {
      const def = getCard(c.cardId);
      if ((def.type !== 'miracle' && def.type !== 'intervention') || def.essence > essence) return false;
      return (def.effects ?? []).some(
        (e) =>
          e.t === 'grantKw' &&
          e.kw.some((k) => k.id === 'guard' || k.id === 'ward') &&
          e.target?.kind === 'chosen-creature',
      );
    });
    if (protect) {
      const bestBlocker = [...myBlockers].sort(
        (a, b) => eff(s, b).hp - eff(s, a).hp,
      )[0];
      return { t: 'playCard', cardUid: protect.uid, targetUids: [bestBlocker.uid] };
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

  // 7.5) spare-mana spells: cheap burn, Sovereign damage, sacrifice outlets and
  // single draws were previously never cast by this profile, which starved the
  // decks built on them (Phase 1 content pass)
  const spare = botSpareSpell(s, me);
  if (spare) return spare;

  // 8) useful activated abilities on rituals
  const ab = botAbility(s, me);
  if (ab) return ab;

  // 9) Ascendant Power
  if (canBotPower(s, me)) return { t: 'power' };

  return { t: 'pass' };
}

function botSpareSpell(s: GameState, me: PlayerId): GameAction | null {
  if (s.phase !== 'creation' || s.active !== me) return null;
  const p = s.players[me];
  const foe = other(me);
  const opp = myCreatures(s, foe);
  const mine = myCreatures(s, me);
  const options: { score: number; action: GameAction }[] = [];
  for (const c of p.hand) {
    const def = getCard(c.cardId);
    if (def.type !== 'miracle' && def.type !== 'intervention') continue;
    if (def.essence > p.essence || (def.echo ?? 0) > p.echoes) continue;
    const effs = def.effects ?? [];
    if (effs.some((e) => e.t === 'counter' || e.t === 'bounce')) continue; // reactive tools stay in hand
    const spec = castTargetRequirement(def);
    // Sovereign damage (no target needed)
    const sovDmg = effs.reduce((n, e) => n + (e.t === 'damageSovereign' && e.who === 'opp' ? e.n : 0), 0);
    if (!spec && sovDmg > 0 && !effs.some((e) => e.t === 'sacrifice')) {
      options.push({ score: 4 + sovDmg - def.essence * 0.3, action: { t: 'playCard', cardUid: c.uid, targetUids: [] } });
      continue;
    }
    // sacrifice outlets: only feed cheap fodder
    if (effs.some((e) => e.t === 'sacrifice')) {
      if (p.echoes >= 5) continue;
      const fodder = mine
        .filter((x) => {
          const e = eff(s, x);
          return (e.atk <= 2 && e.hp <= 2) || x.cardId.startsWith('TKN-') || x.markedDamage >= e.hp - 1;
        })
        .sort((a, b) => eff(s, a).atk + eff(s, a).hp - (eff(s, b).atk + eff(s, b).hp))[0];
      if (fodder && spec) options.push({ score: 3, action: { t: 'playCard', cardUid: c.uid, targetUids: [fodder.uid] } });
      continue;
    }
    // direct damage: kill the best creature it can, else face when spare
    const dmg = effs.find((e) => e.t === 'damage');
    if (dmg && dmg.t === 'damage' && spec) {
      const killable = opp
        .filter((x) => eff(s, x).hp - x.markedDamage <= dmg.n && getCard(x.cardId).essence >= def.essence - 1)
        .filter((x) => def.essence + wardCostFor(s, x, me) <= p.essence)
        .sort((a, b) => getCard(b.cardId).essence - getCard(a.cardId).essence)[0];
      if (killable && validPermTargets(s, me, spec).includes(killable.uid)) {
        options.push({ score: 6 + getCard(killable.cardId).essence * 0.3, action: { t: 'playCard', cardUid: c.uid, targetUids: [killable.uid] } });
      } else if (spec.kind === 'chosen-creature-or-sovereign' && p.essence - def.essence >= 0 && (opp.length === 0 || s.players[foe].health <= dmg.n * 3)) {
        options.push({ score: 3, action: { t: 'playCard', cardUid: c.uid, targetUids: [], targetPlayer: foe } });
      }
      continue;
    }
    // single draw
    if (!spec && effs.length === 1 && effs[0].t === 'draw' && effs[0].n === 1 && p.hand.length <= 5) {
      options.push({ score: 2, action: { t: 'playCard', cardUid: c.uid, targetUids: [] } });
    }
    // Foresee: selection is worth casting when there are options to sort
    if (!spec && effs.some((e) => e.t === 'scry') && p.hand.length >= 3 && !effs.some((e) => e.t === 'counter')) {
      const scryN = effs.reduce((n, e) => n + (e.t === 'scry' ? e.n : 0), 0);
      options.push({ score: 1.2 + scryN * 0.3, action: { t: 'playCard', cardUid: c.uid, targetUids: [] } });
    }
    // Debt curses: schedule opposing damage/discard — cast on curve
    const curse = effs.find((e): e is Extract<typeof e, { t: 'schedule' }> => e.t === 'schedule' && e.at.startsWith('opp'));
    if (curse && curse.t === 'schedule' && s.players[foe].health > 8) {
      options.push({ score: 3.2, action: { t: 'playCard', cardUid: c.uid, targetUids: [] } });
    }
    // Delayed sweeps (schedule at own Dawn damaging opposing creatures)
    const delayedSweep = effs.find(
      (e): e is Extract<typeof e, { t: 'schedule' }> =>
        e.t === 'schedule' && e.at === 'nextDawn' && e.effects.some((x) => x.t === 'damageAllCreatures'),
    );
    if (delayedSweep && opp.length >= 2) {
      options.push({ score: 5 + opp.length, action: { t: 'playCard', cardUid: c.uid, targetUids: [] } });
    }
    // Aegis shields: protect the best body before combat (targeted)
    if (effs.some((e) => e.t === 'shield') && spec) {
      const guard = mine
        .filter((x) => validPermTargets(s, me, spec).includes(x.uid))
        .sort((a, b) => eff(s, b).hp + 2 * b.counters - (eff(s, a).hp + 2 * a.counters))[0];
      if (guard) options.push({ score: 2.4, action: { t: 'playCard', cardUid: c.uid, targetUids: [guard.uid] } });
    }
    // Team anthems (incl. subtype-restricted): cast before attacking when 2+ creatures profit
    const anthem = effs.find((e) => e.t === 'buffOwn');
    if (anthem && !spec) {
      const affected = mine.filter((x) => !anthem.subtypes || anthem.subtypes.some((st) => x.subtypes.includes(st)));
      if (affected.length >= 2 && affected.some((x) => canAttack(s, x) || !x.exhausted)) {
        options.push({ score: 1.8 + affected.length * 0.4, action: { t: 'playCard', cardUid: c.uid, targetUids: [] } });
      }
    }
  }
  options.sort((a, b) => b.score - a.score);
  return options[0]?.action ?? null;
}

function botAbility(s: GameState, me: PlayerId): GameAction | null {
  for (const perm of s.battlefield) {
    if (perm.controller !== me) continue;
    const def = getCard(perm.cardId);
    const list = def.activated ?? [];
    for (let index = 0; index < list.length; index++) {
      const ab = list[index];
      // 'any'-timing abilities are usable during the bot's own Creation too
      // (the 2026 identity rework: response-speed engines like Bone Altar
      // were previously unreachable — the AI never sacrificed, so the Umbral
      // economy did not exist under AI play)
      if (ab.timing === 'response') continue;
      if (ab.oncePerTurn && perm.usedThisTurn.includes(ab.name)) continue;
      if (ab.exhaust && (perm.exhausted || perm.sick)) continue;
      if ((ab.essence ?? 0) > s.players[me].essence) continue;
      if (ab.name === 'remember' && perm.counters > 0) {
        return { t: 'activate', sourceUid: perm.uid, index, targetUids: [] };
      }
      if ((ab.name === 'stoke' || ab.name === 'tend' || ab.name === 'channel' || ab.name === 'consecrate') && s.players[me].essence > (ab.essence ?? 0)) {
        return { t: 'activate', sourceUid: perm.uid, index, targetUids: [] };
      }
      // Ossuary wither: -2/-2 the biggest enemy creature before combat
      // (BUG-2026-10 fix: the Ward surcharge of the target must be included in
      // affordability — Stellar Nexus boards previously caused an infinite
      // rejected-action loop, detected as a simulation stall)
      if (ab.name === 'wither' && ab.target) {
        const targets = validPermTargets(s, me, ab.target);
        const big = targets
          .map((uid) => getPerm(s, uid))
          .filter((x): x is Perm => !!x)
          .sort((x, y) => eff(s, y).atk - eff(s, x).atk)[0];
        if (big && eff(s, big).atk >= 4) {
          const ward = wardCostFor(s, big, me);
          if ((ab.essence ?? 0) + ward <= s.players[me].essence) {
            return { t: 'activate', sourceUid: perm.uid, index, targetUids: [big.uid] };
          }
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
      // generic own-creature buff abilities (sparring, shelter, blessing,
      // warden, bless): pump the strongest ready creature with spare Essence —
      // the pre-combat trick cadence. Attach-only abilities (rearm) are skipped.
      if (
        ab.target?.kind === 'chosen-creature-own' &&
        ab.effects.length > 0 &&
        ab.effects.every((e) => e.t === 'buff' || e.t === 'grantKw')
      ) {
        const own = myCreatures(s, me)
          .filter((c) => !c.exhausted)
          .sort((a, b) => eff(s, b).atk - eff(s, a).atk)[0];
        const spare = s.players[me].essence - (ab.essence ?? 0) >= 1;
        if (own && spare) {
          return { t: 'activate', sourceUid: perm.uid, index, targetUids: [own.uid] };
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
  if (!big) return null;
  const bigEff = eff(s, big);
  // destroy-attacker answers (Judgment of Dawn, Snapping Vines) fire on any
  // meaningful attacker; damage answers only when they finish it. The Ward
  // surcharge of the target must be affordable — an unaffordable answer loops
  // as a rejected action (see the stall guard in simulate.ts).
  const wardBig = wardCostFor(s, big, me);
  for (const c of p.hand) {
    const def = getCard(c.cardId);
    if ((def.type !== 'intervention' && def.type !== 'miracle') || def.essence + wardBig > p.essence) continue;
    const destroy = (def.effects ?? []).find(
      (e) =>
        e.t === 'destroy' &&
        ['chosen-attacker', 'attacking-or-blocking'].includes(
          (e as { target?: TargetSpec }).target?.kind ?? '',
        ),
    );
    if (destroy) {
      const destroySpec = (destroy as { target?: TargetSpec }).target;
      const withinCost =
        !destroySpec?.maxEssenceCost || getCard(big.cardId).essence <= destroySpec.maxEssenceCost;
      if (withinCost && bigEff.atk >= 4) {
        return { t: 'playCard', cardUid: c.uid, targetUids: [big.uid] };
      }
    }
  }
  if (bigEff.atk < 5) return null;
  const ward = wardCostFor(s, big, me);
  for (const c of p.hand) {
    const def = getCard(c.cardId);
    if ((def.type !== 'intervention' && def.type !== 'miracle') || def.essence + ward > p.essence) continue;
    const dmg = (def.effects ?? []).find((e) => e.t === 'damage');
    if (!dmg || (dmg.target?.kind !== 'attacking-or-blocking' && dmg.target?.kind !== 'chosen-attacker')) continue;
    if ('n' in dmg && dmg.n >= bigEff.hp - big.markedDamage) {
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
function botPickSummonTarget(
  s: GameState,
  me: PlayerId,
  spec: TargetSpec,
  def?: CardDef,
): number[] | null {
  switch (spec.kind) {
    case 'chosen-creature-own': {
      const own = myCreatures(s, me).filter((c) => !(spec.notSelf && def && c.cardId === def.id));
      if (own.length === 0) return null;
      // a sacrifice cost wants the cheapest expendable body — never the best
      const isSacrifice = (def?.effects ?? []).some((e) => e.t === 'sacrifice');
      if (isSacrifice) {
        const fodder = [...own].sort(
          (a, b) =>
            eff(s, a).atk + eff(s, a).hp - (a.cardId.startsWith('TKN-') ? 3 : 0) -
            (eff(s, b).atk + eff(s, b).hp - (b.cardId.startsWith('TKN-') ? 3 : 0)),
        )[0];
        return [fodder.uid];
      }
      // buff / shield / protection wants the strongest investment; prefer
      // creatures carrying permanent growth (counters = accumulated value)
      const best = [...own].sort(
        (a, b) => eff(s, b).atk + eff(s, b).hp + 2 * b.counters - (eff(s, a).atk + eff(s, a).hp + 2 * a.counters),
      )[0];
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
  // pressure mode: a clearly superior board in the late game must attack —
  // mutual wall-passivity otherwise grinds stalled mirrors to the turn cap
  const oppTotal = oppCreatures.reduce((sum, c) => sum + eff(s, c).hp, 0);
  const oppAtk = oppCreatures.reduce((sum, c) => sum + eff(s, c).atk, 0);
  const pressure =
    (s.turn >= 10 && myAtk > oppTotal + 5) ||
    // early pressure: a board that clearly out-muscles the defense, a safe
    // crackback and numbers must attack now — waiting only feeds ramp engines
    (ready.length >= 3 && myAtk > oppTotal + 3 && oppAtk <= s.players[me].health - 6);
  const aggression = attackAggression(s, me);
  const raceMode =
    s.players[opp].health <= Math.floor(myAtk * aggression) ||
    s.players[me].health <= Math.floor(8 / aggression) ||
    pressure;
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
  // outnumber logic: a defender can block only one attacker, so when the
  // attacking board outnumbers the possible blockers, the excess attackers
  // connect regardless — a cowardly hold-back loses the race (2026 identity
  // rework: aggro decks stopped attacking into any blocker and games stalled)
  const possibleBlockers = oppCreatures.filter((b) => !b.exhausted).length;
  const outnumber = ready.length > possibleBlockers;
  for (const c of ready) {
    if (raceMode) {
      assignments.push({ uid: c.uid, target: 'sovereign' });
      continue;
    }
    const e = eff(s, c);
    const danger = oppCreatures.some((b) => {
      if (!canBlock(s, b, c)) return false;
      const be = eff(s, b);
      // Deathtouch blockers kill this attacker outright (BUG-2026-11 made
      // blocking Deathtouch symmetric). A trade is still fine — attacking
      // is only 'danger' when the blocker would survive our damage: a
      // Deathtouch wall with more Health than our Attack is untradeable.
      if (hasKw(be, 'deathtouch') && be.atk >= 1) return be.hp > e.atk;
      return be.atk >= e.hp && be.hp > e.atk;
    });
    const threat = e.atk >= 6 || hasKw(e, 'trample') || hasKw(e, 'flying') || oppCreatures.length === 0;
    // an accumulated investment (Bloom counters, permanent buffs) should not
    // be traded away for chip damage — hold it back when the attack is dangerous
    const precious = investmentOf(c) >= 4;
    if (!danger || threat || outnumber || (precious && !raceMode && danger)) {
      if (!(precious && danger && !raceMode)) assignments.push({ uid: c.uid, target: 'sovereign' });
    }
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
    const candidates = myBlockers
      .filter((b) => !used.has(b.uid) && canBlock(s, b, attacker))
      .sort((x, y) => investmentOf(x) - investmentOf(y)); // expendables block first
    if (candidates.length === 0) continue;
    const clean = candidates.find((b) => {
      const be = eff(s, b);
      const kills = be.atk >= aEff.hp || (hasKw(be, 'deathtouch') && be.atk >= 1);
      return kills && aEff.atk < be.hp + b.shield;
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
  // Challenge attackers must be blocked if a legal unused blocker remains
  return ensureChallengeBlocks(s, me, blocks);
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

// ------------------------------------------------------------
// Phase 3: Reflection and domain-conditioned strategy
// ------------------------------------------------------------

function botReflect(s: GameState, me: PlayerId, target: GameState['stack'][number]): GameAction | null {
  // only reflect spells (miracles / interventions — copySpell refuses permanents)
  if (target.isSpellType !== 'miracle' && target.isSpellType !== 'intervention') return null;
  const p = s.players[me];
  for (const c of p.hand) {
    const def = getCard(c.cardId);
    if ((def.effects ?? []).some((e) => e.t === 'copySpell') && def.essence <= p.essence) {
      // value: draws and damage are worth duplicating when the opponent paid for them
      const value = (target.effects ?? []).reduce((n, e) => {
        if (e.t === 'draw' && e.who === 'self') return n + e.n * 2;
        if (e.t === 'damageSovereign' && e.who === 'opp') return n + e.n;
        if (e.t === 'damageAllCreatures') return n + e.n * 2;
        if (e.t === 'damage') return n + e.n;
        if (e.t === 'destroy') return n + 3;
        return n;
      }, 0);
      if (value >= 4) {
        return { t: 'playCard', cardUid: c.uid, targetUids: [] };
      }
    }
  }
  return null;
}

/** Domain-conditioned aggression multipliers (Phase 3 design bible §8):
 *  Flame commits harder, Astral/Radiant hold bodies back, others baseline. */
function attackAggression(s: GameState, me: PlayerId): number {
  const sov = s.players[me].sovereignId;
  if (sov === 'aureth') return 1.15;
  if (sov === 'zephyrion') return 0.85;
  if (sov === 'luminara') return 0.9;
  return 1;
}

/** A creature's accumulated investment (permanent buffs + counters) makes it
 *  worth protecting: the AI will not trade away its evolution engine. */
function investmentOf(perm: Perm): number {
  const permBuffs = perm.buffs.filter((b) => b.dur === 'perm').reduce((n, b) => n + Math.max(0, b.atk) + Math.max(0, b.hp), 0);
  return permBuffs + 2 * perm.counters;
}
