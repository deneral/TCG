import type { BattleAssignment, GameAction, GameState, ActivatedSpec, Perm, PlayerId, TargetSpec } from '../game/types';
import { eff, hasKw, other, getPerm, myCreatures, championOf } from '../game/core';
import { getCard } from '../game/registry';
import { castTargetRequirement, counterTargetNeeded, mulliganCostFor } from '../game/engine';
import { validPermTargets } from '../game/legality';
import { canAttack, canBlock, guardCreatures } from '../game/battle';
import { bestGraveyardCreature, wardCostFor } from '../game/effects';
import { CFG } from '../game/constants';

// ============================================================
// Heuristic AI opponent ("the Astral Echo"). Fully deterministic:
// plays curve, mulligans bad hands, holds Interventions, blocks
// sensibly, uses the Champion's powers, and spends its Dusk
// window on anything the Dawn could not fit. This is the Level-3
// (Intermediate) profile of the five-level ladder — see
// ai/profiles.ts.
// ============================================================

export function botAction(s0: GameState): GameAction {
  const p = s0.pending;
  if (!p) return { t: 'pass' };
  const me = p.player;
  const s = s0;
  switch (p.kind) {
    case 'attackers':
      return { t: 'attackers', attacks: botAttackers(s, me) };
    case 'blockers':
      return { t: 'blockers', blocks: botBlockers(s, me) };
    case 'discard-dusk':
      return { t: 'discard-dusk', cardUids: botDiscardUids(s, me) };
    case 'discard':
      // "discard a card" — the bot's own choice (safety net: the engine
      // auto-resolves bot discards at effect time; this covers any queued
      // window the bot still happens to receive)
      return { t: 'discard-choice', cardUids: botDiscardUids(s, me, p.n ?? 1) };
    case 'mulligan':
      return { t: 'mulligan', player: me, take: botMulliganTake(s, me) };
    case 'priority':
      return botPriority(s, me);
  }
  return { t: 'pass' };
}

// ------------------------------------------------------------
// Opening mulligan: redraw a hand that cannot play the first turns
// ------------------------------------------------------------

function botMulliganTake(s: GameState, me: PlayerId): boolean {
  const p = s.players[me];
  const cost = mulliganCostFor(p);
  if (cost === null) return false;
  if (p.health - cost < 10) return false; // never gamble life the midrange plans need
  // playable early cards: anything castable by turn 3
  const early = p.hand.filter((c) => getCard(c.cardId).essence <= 3);
  const cheap = p.hand.filter((c) => getCard(c.cardId).essence <= 1);
  const creatures = p.hand.filter((c) => getCard(c.cardId).type === 'creature');
  // keep when the curve is sane: at least two early plays, at least one
  // creature, and at most two expensive stragglers
  const stragglers = p.hand.filter((c) => getCard(c.cardId).essence >= 6).length;
  return early.length < 2 || creatures.length === 0 || stragglers >= 3 || cheap.length === 0;
}

// ------------------------------------------------------------
// Main phase + response windows
// ------------------------------------------------------------

/** True when the active player may play non-Intervention cards right now. */
function ownMainWindow(s: GameState, me: PlayerId): boolean {
  if (s.active !== me) return false;
  if (s.phase === 'dawn') return true;
  if (s.phase === 'dusk') return s.step === 'dusk-window';
  return false;
}

/** Propose a cast with a legal target when the card requires one (a
 *  targeted spell proposed with no target is rejected by the engine
 *  and the bot loops forever). */
function withTarget(s: GameState, me: PlayerId, cardUid: number): GameAction | null {
  const def = getCard(s.players[me].hand.find((c) => c.uid === cardUid)!.cardId);
  const spec = castTargetRequirement(def);
  if (!spec) return { t: 'playCard', cardUid, targetUids: [] };
  if (spec.kind === 'chosen-creature-or-champion') {
    const uids = validPermTargets(s, me, spec);
    if (uids.length > 0) return { t: 'playCard', cardUid, targetUids: [uids[0]] };
    return { t: 'playCard', cardUid, targetUids: [], targetPlayer: other(me) };
  }
  const uids = validPermTargets(s, me, spec);
  if (uids.length === 0) return null; // no legal target: never propose
  return { t: 'playCard', cardUid, targetUids: [uids[0]] };
}

function botPriority(s: GameState, me: PlayerId): GameAction {
  const isMyTurn = s.active === me;
  const stackTop = s.stack[s.stack.length - 1];

  // respond to an opponent's spell on the stack: counter if scary
  if (stackTop && stackTop.controller !== me && stackTop.kind === 'spell') {
    return findCounter(s, me, stackTop) ?? { t: 'pass' };
  }

  // defender windows during Battle: removal before damage
  if (!isMyTurn && s.phase === 'battle' && s.battle) {
    return maybeRemovalWindow(s, me) ?? { t: 'pass' };
  }

  // main windows: the bot's own Dawn, or its Dusk window — any card
  // playable during Dawn is also playable during Dusk
  if (!ownMainWindow(s, me)) return { t: 'pass' };

  // --- main phase on my own turn ---
  const hand = s.players[me].hand;
  const essence = s.players[me].essence;

  // 1) deploy a Temple early
  const temple = hand.find(
    (c) => getCard(c.cardId).type === 'temple' && getCard(c.cardId).essence <= essence,
  );
  if (temple && s.battlefield.filter((p) => p.controller === me && p.type === 'temple').length < CFG.maxTemples) {
    return { t: 'playCard', cardUid: temple.uid, targetUids: [] };
  }

  // 2) best affordable creature (highest cost first), including the Ward
  //    surcharge of the intended target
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

  // 3) rites early
  const rite = hand.find(
    (c) => getCard(c.cardId).type === 'rite' && getCard(c.cardId).essence <= essence,
  );
  if (rite) return { t: 'playCard', cardUid: rite.uid, targetUids: [] };

  // 4) targeted removal on the biggest opposing creature — destroy/damage
  // spells kill it, bounce spells reset it (tempo answer: a bounced threat
  // costs the opponent a full turn of development).
  const oppBig = biggestOpponentCreature(s, me);
  if (oppBig && eff(s, oppBig).atk >= 4) {
    const ward = wardCostFor(s, oppBig, me);
    const removal = hand.find((c) => {
      const def = getCard(c.cardId);
      if (def.type !== 'intervention' || def.essence + ward > essence) return false;
      if (def.castCond === 'needOwnCreature' && myCreatures(s, me).length === 0) return false;
      if (def.castCond === 'control3Creatures' && myCreatures(s, me).length < 3) return false;
      return (def.effects ?? []).some((e) => {
        const spec = (e as { target?: TargetSpec }).target;
        // 'damaged-only' removal (Sudden Reaping) needs a pre-damaged
        // target, or the cast is rejected in an endless loop
        if (spec?.damaged && oppBig.markedDamage <= 0) return false;
        if (['chosen-creature', 'chosen-creature-opp', 'chosen-creature-or-champion'].includes(spec?.kind ?? '')) {
          return e.t === 'destroy' || e.t === 'damage' || e.t === 'bounce';
        }
        return e.t === 'bounce' && spec?.kind === 'chosen-creature';
      });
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

  // 4.5) graveyard hate: when the opponent's Graveyard has become a
  // resource (recursion engines), remove the fuel
  const oppGraveyardCreatures = s.players[other(me)].graveyard.filter(
    (c) => getCard(c.cardId).type === 'creature',
  ).length;
  if (oppGraveyardCreatures >= 3) {
    const hate = hand.find((c) => {
      const def = getCard(c.cardId);
      if (def.essence > essence) return false;
      return (def.effects ?? []).some(
        (e) => e.t === 'exileGraveyard' && e.who === 'opp',
      );
    });
    if (hate) {
      return { t: 'playCard', cardUid: hate.uid, targetUids: [] };
    }
  }

  // 4.6) pre-battle protection: cast Guard/Ward buffs on the best blocker when
  // the opponent's board threatens (defense is an active decision)
  const myBlockers = myCreatures(s, me);
  if (myBlockers.length >= 2 && myCreatures(s, other(me)).length >= 2) {
    const protect = hand.find((c) => {
      const def = getCard(c.cardId);
      if (def.type !== 'intervention' || def.essence > essence) return false;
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

  // 5) heal when low
  const heal = hand.find((c) => {
    const def = getCard(c.cardId);
    return (
      def.type === 'intervention' &&
      def.essence <= essence &&
      (def.effects ?? []).some((e) => e.t === 'heal' && e.n >= 3)
    );
  });
  if (heal && s.players[me].health <= 12) {
    const act = withTarget(s, me, heal.uid);
    if (act) return act;
  }

  // 6) draw when out of cards
  const draw = hand.find((c) => {
    const def = getCard(c.cardId);
    return (
      def.type === 'intervention' &&
      def.essence <= essence &&
      (def.effects ?? []).some((e) => e.t === 'draw' && e.n >= 2)
    );
  });
  if (draw && hand.length <= 2) {
    const act = withTarget(s, me, draw.uid);
    if (act) return act;
  }

  // 6.5) spare-mana spells: cheap burn, Champion damage, sacrifice outlets
  // and single draws keep resource-light decks moving
  const spare = botSpareSpell(s, me);
  if (spare) return spare;

  // 7) useful activated abilities on permanents
  const ab = botAbility(s, me);
  if (ab) return ab;

  // 8) Champion ability from the command zone
  const champAbility = botChampionAbility(s, me);
  if (champAbility) return champAbility;

  return { t: 'pass' };
}

function botSpareSpell(s: GameState, me: PlayerId): GameAction | null {
  if (!ownMainWindow(s, me)) return null;
  const p = s.players[me];
  const foe = other(me);
  const opp = myCreatures(s, foe);
  const mine = myCreatures(s, me);
  const options: { score: number; action: GameAction }[] = [];

  for (const c of p.hand) {
    const def = getCard(c.cardId);
    if (def.type !== 'intervention') continue;
    if (def.essence > p.essence) continue;
    if (def.castCond === 'needOwnCreature' && mine.length === 0) continue;
    if (def.castCond === 'control3Creatures' && mine.length < 3) continue;
    const effs = def.effects ?? [];
    if (effs.some((e) => e.t === 'counter' || e.t === 'bounce')) continue; // reactive tools stay in hand
    const spec = castTargetRequirement(def);
    // Champion damage (no target needed)
    const champDmg = effs.reduce((n, e) => n + (e.t === 'damageChampion' && e.who === 'opp' ? e.n : 0), 0);
    if (!spec && champDmg > 0 && !effs.some((e) => e.t === 'sacrifice')) {
      options.push({ score: 4 + champDmg - def.essence * 0.3, action: { t: 'playCard', cardUid: c.uid, targetUids: [] } });
      continue;
    }
    // sacrifice outlets: only feed cheap fodder
    if (effs.some((e) => e.t === 'sacrifice')) {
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
      } else if (spec.kind === 'chosen-creature-or-champion' && p.essence - def.essence >= 0 && (opp.length === 0 || s.players[foe].health <= dmg.n * 3)) {
        options.push({ score: 3, action: { t: 'playCard', cardUid: c.uid, targetUids: [], targetPlayer: foe } });
      }
      continue;
    }
    // discard pressure: shrink the opponent's options once they hold cards
    if (!spec && effs.some((e) => e.t === 'discardRandom' && e.who === 'opp')) {
      if (s.players[foe].hand.length >= 2) {
        options.push({ score: 2.6, action: { t: 'playCard', cardUid: c.uid, targetUids: [] } });
      }
      continue;
    }
    // cantrip burn: small damage + a card is a fine way to spend spare Essence
    const smallDmg = effs.find((e) => e.t === 'damageChampion' && e.who === 'opp' && e.n <= 1);
    if (spec?.kind === 'chosen-creature-or-champion' && smallDmg && effs.some((e) => e.t === 'draw')) {
      if (opp.length === 0 || s.players[foe].hand.length >= 3 || p.essence >= 6) {
        options.push({ score: 2.4, action: { t: 'playCard', cardUid: c.uid, targetUids: [], targetPlayer: foe } });
      }
      continue;
    }
    // Essence rituals & permanent ramp: fuel the rest of the turn
    if (
      !spec &&
      effs.some((e) => e.t === 'essence' || e.t === 'essenceRamp') &&
      !effs.some((e) => e.t === 'sacrifice' || e.t === 'damage' || e.t === 'damageChampion')
    ) {
      const ramps = effs.some((e) => e.t === 'essenceRamp');
      const gain = effs.reduce((n, e) => n + (e.t === 'essence' ? e.n : 0), 0);
      const draws = effs.reduce((n, e) => n + (e.t === 'draw' ? e.n : 0), 0);
      if (ramps && p.maxEssence < CFG.maxEssence) {
        // permanent growth is worth a real card
        options.push({ score: 4.5, action: { t: 'playCard', cardUid: c.uid, targetUids: [] } });
        continue;
      }
      if (gain - def.essence > 0 || draws > 0) {
        // net-positive ritual (or one that replaces itself): best when the
        // surge funds a follow-up play this very turn
        const after = p.essence - def.essence + gain;
        const fuel = p.hand.some(
          (other) =>
            other.uid !== c.uid &&
            getCard(other.cardId).essence > p.essence - def.essence &&
            getCard(other.cardId).essence <= after &&
            getCard(other.cardId).type !== 'intervention',
        );
        options.push({ score: fuel ? 3.2 : 1.4, action: { t: 'playCard', cardUid: c.uid, targetUids: [] } });
        continue;
      }
    }
    // single draw
    if (!spec && effs.length === 1 && effs[0].t === 'draw' && effs[0].n === 1 && p.hand.length <= 5) {
      options.push({ score: 2, action: { t: 'playCard', cardUid: c.uid, targetUids: [] } });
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
      if (ab.timing === 'response') continue;
      if (!ownMainWindow(s, me)) return null;
      if (ab.oncePerTurn && perm.usedThisTurn.includes(ab.name)) continue;
      if (ab.exhaust && (perm.exhausted || perm.sick)) continue;
      if ((ab.essence ?? 0) > s.players[me].essence) continue;
      // Rite of the Forgotten: spend the memories while counters remain
      if (ab.name === 'Remember' && perm.counters > 0) {
        return { t: 'activate', sourceUid: perm.uid, index, targetUids: [] };
      }
      // sacrifice engines (Bone Altar): feed cheap fodder to the value outlets
      if (ab.effects.some((e) => e.t === 'sacrifice') && ab.target) {
        const fodder = validPermTargets(s, me, ab.target)
          .map((uid) => getPerm(s, uid))
          .filter((x): x is Perm => !!x)
          .find((x) => {
            const e = eff(s, x);
            return (e.atk <= 2 && e.hp <= 2) || x.cardId.startsWith('TKN-');
          });
        if (fodder) {
          return { t: 'activate', sourceUid: perm.uid, index, targetUids: [fodder.uid] };
        }
      }
      // draw / heal / token engines: use them with spare Essence
      if (
        ab.effects.length > 0 &&
        ab.effects.every((e) => e.t === 'draw' || e.t === 'discardWorst' || e.t === 'discardChoice' || e.t === 'heal' || e.t === 'token' || e.t === 'discardRandom')
      ) {
        const spare = s.players[me].essence >= (ab.essence ?? 0) + 2 || s.players[me].hand.length <= 1;
        if (spare && !ab.effects.some((e) => e.t === 'discardRandom')) {
          return { t: 'activate', sourceUid: perm.uid, index, targetUids: [] };
        }
      }
      // generic own-creature buff abilities: pump the strongest ready
      // creature with spare Essence — the pre-battle trick cadence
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

// ------------------------------------------------------------
// Champion abilities: use the Champion's activated
// abilities from the command zone with sensible targeting.
// ------------------------------------------------------------

function championAbilityUseful(s: GameState, me: PlayerId, ab: ActivatedSpec): boolean {
  const p = s.players[me];
  for (const e of ab.effects) {
    switch (e.t) {
      case 'damage':
        return true; // pings/removal are live with any target
      case 'damageChampion':
        return true; // burn is always live: reach over walls
      case 'token':
        return true;
      case 'draw':
        return p.hand.length <= 5 || p.essence > (ab.essence ?? 0) + 2;
      case 'heal':
        if (p.health < 24) return true;
        break;
      case 'buffOwn':
        if (myCreatures(s, me).length >= 2) return true;
        break;
      case 'damageAllCreatures':
        return true; // a sweep clears the path or punishes a wide board
      case 'returnFromGraveyard':
        if (bestGraveyardCreature(s, me, e.maxEssence) !== null) return true;
        break;
      case 'discardRandom':
        if (e.who === 'opp') return s.players[other(me)].hand.length > 0;
        return false;
      case 'discardChoice':
        // own loot: fine when the hand is not about to be emptied
        return p.hand.length >= 2;
      case 'essence':
        return true;
      case 'essenceRamp':
        return p.maxEssence < 12; // wasted at the hard cap
      default:
        break;
    }
  }
  return false;
}

function botChampionAbility(s: GameState, me: PlayerId): GameAction | null {
  if (!ownMainWindow(s, me)) return null;
  const champ = championOf(s, me);
  const def = getCard(champ.cardId);
  const list = def.activated ?? [];
  for (let index = 0; index < list.length; index++) {
    const ab = list[index];
    if (ab.timing === 'response') continue;
    if (ab.sacrifice) continue; // sacrifice-cost abilities never work from the Champion zone
    if (ab.oncePerTurn && champ.usedThisTurn.includes(ab.name)) continue;
    if (ab.exhaust && champ.exhausted) continue;
    const cost = ab.essence ?? 0;
    const p = s.players[me];
    if (cost > p.essence) continue;
    // prefer developing the board first: hold the ability when a castable
    // creature or spell remains in hand and Essence is tight
    if (cost > 0 && p.essence - cost < 2) {
      const pendingPlay = p.hand.some((c) => {
        const d = getCard(c.cardId);
        return d.essence <= p.essence - cost && d.type !== 'intervention';
      });
      if (pendingPlay) continue;
    }
    if (!championAbilityUseful(s, me, ab)) continue;
    // targeted abilities: pick sensible targets
    if (ab.target) {
      if (ab.target.kind === 'chosen-creature-own') {
        const candidates = validPermTargets(s, me, ab.target)
          .map((uid) => getPerm(s, uid))
          .filter((x): x is Perm => !!x);
        if (candidates.length === 0) continue;
        const sacrifices = ab.effects.some((e) => e.t === 'sacrifice');
        const pick = sacrifices
          ? candidates.find((x) => {
              const e = eff(s, x);
              return (e.atk <= 2 && e.hp <= 2) || x.cardId.startsWith('TKN-') || x.markedDamage >= e.hp - 1;
            })
          : [...candidates].sort((a, b) => eff(s, b).atk - eff(s, a).atk)[0];
        if (pick) return { t: 'activate', sourceUid: champ.uid, index, targetUids: [pick.uid] };
        continue;
      }
      if (ab.target.kind === 'chosen-creature-or-champion') {
        const targets = validPermTargets(s, me, ab.target)
          .map((uid) => getPerm(s, uid))
          .filter((x): x is Perm => !!x);
        const ping = ab.effects.find((e) => e.t === 'damage');
        const n = ping && 'n' in ping ? ping.n : 1;
        const killable = targets.find((x) => eff(s, x).hp - x.markedDamage <= n && eff(s, x).atk >= 2);
        if (killable) return { t: 'activate', sourceUid: champ.uid, index, targetUids: [killable.uid] };
        return { t: 'activate', sourceUid: champ.uid, index, targetUids: [], targetPlayer: other(me) };
      }
      if (validPermTargets(s, me, ab.target).length === 0) continue;
    }
    return { t: 'activate', sourceUid: champ.uid, index, targetUids: [] };
  }
  return null;
}

function findCounter(
  s: GameState,
  me: PlayerId,
  target: GameState['stack'][number],
): GameAction | null {
  const p = s.players[me];
  for (const c of p.hand) {
    const def = getCard(c.cardId);
    if (def.type !== 'intervention') continue;
    if (!(def.effects ?? []).some((e) => e.t === 'counter')) continue;
    void counterTargetNeeded(def);
    if (def.essence > p.essence) continue;
    // counter large creatures, rites, or dangerous spells
    if (target.isSpellType === 'creature' && getCard(target.cardId!).essence < 4) continue;
    return { t: 'playCard', cardUid: c.uid, targetUids: [target.uid] };
  }
  return null;
}

function maybeRemovalWindow(s: GameState, me: PlayerId): GameAction | null {
  const p = s.players[me];
  const attackers = (s.battle?.attackers ?? [])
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
    if (def.type !== 'intervention' || def.essence + wardBig > p.essence) continue;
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
      if (withinCost && bigEff.atk >= 3) {
        return { t: 'playCard', cardUid: c.uid, targetUids: [big.uid] };
      }
    }
  }
  if (bigEff.atk < 4) return null;
  const ward = wardCostFor(s, big, me);
  for (const c of p.hand) {
    const def = getCard(c.cardId);
    if (def.type !== 'intervention' || def.essence + ward > p.essence) continue;
    const dmg = (def.effects ?? []).find((e) => e.t === 'damage');
    if (!dmg || (dmg.target?.kind !== 'attacking-or-blocking' && dmg.target?.kind !== 'chosen-attacker')) continue;
    if ('n' in dmg && dmg.n >= bigEff.hp - big.markedDamage) {
      return { t: 'playCard', cardUid: c.uid, targetUids: [big.uid] };
    }
  }
  // tempo bounce: reset an expensive attacker the hand cannot kill
  if (getCard(big.cardId).essence >= 5) {
    for (const c of p.hand) {
      const def = getCard(c.cardId);
      if (def.type !== 'intervention' || def.essence + ward > p.essence) continue;
      const b = (def.effects ?? []).find(
        (e) =>
          e.t === 'bounce' &&
          ['attacking-or-blocking', 'chosen-attacker', 'chosen-creature', 'chosen-creature-or-champion'].includes(
            (e as { target?: TargetSpec }).target?.kind ?? '',
          ),
      );
      if (b) {
        return { t: 'playCard', cardUid: c.uid, targetUids: [big.uid] };
      }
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
    case 'chosen-creature':
    case 'chosen-creature-opp': {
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

function botAttackers(s: GameState, me: PlayerId): BattleAssignment[] {
  const opp = other(me);
  const ready = myCreatures(s, me).filter((c) => canAttack(s, c));
  if (ready.length === 0) return [];
  const oppCreatures = myCreatures(s, opp);
  const myAtk = ready.reduce((sum, c) => sum + eff(s, c).atk, 0);
  // pressure mode: a clearly superior board in the late game must attack —
  // mutual wall-passivity otherwise grinds stalled mirrors to the turn cap
  const oppTotal = oppCreatures.reduce((sum, c) => sum + eff(s, c).hp, 0);
  const pressure = s.turn >= 10 && myAtk > oppTotal + 5;
  const raceMode = s.players[opp].health <= myAtk || s.players[me].health <= 8 || pressure;
  const guards = guardCreatures(s, opp);

  // Guard creatures must be attacked before other targets (keyword)
  if (guards.length > 0) {
    const assignments: BattleAssignment[] = [];
    const ready2 = [...ready];
    // pair the weakest guard with the weakest attacker; keep the rest for the Champion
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
    // every Guard must be attacked before anything may target the Champion
    if (assignments.length < guards.length) {
      while (raceMode && ready2.length && assignments.length < guards.length) {
        const g = sortedGuards.find((x) => !assignments.some((a) => a.target === x.uid))!;
        assignments.push({ uid: ready2.pop()!.uid, target: g.uid });
      }
      return assignments;
    }
    for (const c of ready2) {
      assignments.push({ uid: c.uid, target: 'champion' });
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
        return assignments.filter((a) => a.target !== 'champion');
      }
    }
    return assignments;
  }

  // no guards: send what likely survives or matters
  const assignments: BattleAssignment[] = [];
  // outnumber logic: a defender can block only one attacker, so when the
  // attacking board outnumbers the possible blockers, the excess attackers
  // connect regardless — a cowardly hold-back loses the race
  const possibleBlockers = oppCreatures.filter((b) => !b.exhausted).length;
  const outnumber = ready.length > possibleBlockers;
  for (const c of ready) {
    if (raceMode) {
      assignments.push({ uid: c.uid, target: 'champion' });
      continue;
    }
    const e = eff(s, c);
    const danger = oppCreatures.some((b) => {
      if (!canBlock(s, b, c)) return false;
      const be = eff(s, b);
      // Deathtouch blockers kill this attacker outright (blocking Deathtouch
      // is symmetric). A trade is still fine — attacking is only 'danger'
      // when the blocker would survive our damage: a Deathtouch wall with
      // more Health than our Attack is untradeable.
      if (hasKw(be, 'deathtouch') && be.atk >= 1) return be.hp > e.atk;
      return be.atk >= e.hp && be.hp > e.atk;
    });
    const threat = e.atk >= 6 || hasKw(e, 'trample') || hasKw(e, 'flying') || oppCreatures.length === 0;
    if (!danger || threat || outnumber) assignments.push({ uid: c.uid, target: 'champion' });
  }
  return assignments;
}

// ------------------------------------------------------------
// Block declaration
// ------------------------------------------------------------

function botBlockers(s: GameState, me: PlayerId): { blockerUid: number; attackerUid: number }[] {
  const battle = s.battle;
  if (!battle) return [];
  const blocks: { blockerUid: number; attackerUid: number }[] = [];
  const used = new Set<number>();
  const attackers = battle.attackers
    .map((a) => ({ a, perm: getPerm(s, a.uid) }))
    .filter((x): x is { a: BattleAssignment; perm: Perm } => !!x.perm && x.perm.controller !== me);
  const myBlockers = myCreatures(s, me).filter(
    (b) => !b.exhausted && attackers.some((x) => canBlock(s, b, x.perm)),
  );
  const sorted = [...attackers].sort((x, y) => eff(s, y.perm).atk - eff(s, x.perm).atk);
  for (const { a } of sorted) {
    if (a.target !== 'champion') continue; // direct guard attacks cannot be blocked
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
// Dusk discard (hand limit)
// ------------------------------------------------------------

function botDiscardUids(s: GameState, me: PlayerId, n?: number): number[] {
  const p = s.players[me];
  const count = n ?? p.hand.length - CFG.handLimit;
  const sorted = [...p.hand].sort((a, b) => {
    const da = getCard(a.cardId);
    const db = getCard(b.cardId);
    return db.essence - da.essence || (da.type === 'creature' ? 1 : 0) - (db.type === 'creature' ? 1 : 0);
  });
  void s;
  return sorted.slice(0, Math.max(0, count)).map((c) => c.uid);
}
