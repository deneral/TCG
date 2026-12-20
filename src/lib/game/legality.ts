import type { CardDef, GameState, PlayerId, TargetSpec } from './types';
import { getCard } from './registry';
import { myTemples, getPerm, myCreatures, kwVal, eff } from './core';
import { wardCostFor } from './effects';
import { castTargetRequirement, counterTargetNeeded } from './engine';
import { canAttack, canBlock } from './combat';
import { CFG } from './constants';

// ============================================================
// Legal-action enumeration for the UI (highlighting) and the bot.
// Mirrors the engine's validation in doPlayCard / doActivate.
// ============================================================

export interface CardPlayOption {
  cardUid: number;
  cardId: string;
  playable: boolean;
  reason?: string;
  targetSpec?: TargetSpec | null;
  needStackTarget?: 'miracle' | 'any' | null;
  sovereignTargettable?: boolean;
  wardCost: number;
}

export interface AbilityPlayOption {
  sourceUid: number;
  index: number;
  name: string;
  cardName: string;
  playable: boolean;
  reason?: string;
  targetSpec?: TargetSpec | null;
  wardCost: number;
  costEssence: number;
  costEcho: number;
}

export function canPlayCardNow(
  s: GameState,
  player: PlayerId,
  cardUid: number,
): CardPlayOption {
  const p = s.players[player];
  const inst = p.hand.find((c) => c.uid === cardUid);
  if (!inst) return { cardUid, cardId: '', playable: false, reason: 'not in hand', wardCost: 0 };
  const def = getCard(inst.cardId);
  // Miracles and Interventions are response-speed: castable by either player
  // in every priority window. Everything else needs your own Creation.
  const isResponse = def.type === 'miracle' || def.type === 'intervention';
  const inWindow = s.pending?.kind === 'priority' && s.pending.player === player;
  const isCreation = player === s.active && s.phase === 'creation';

  let reason: string | undefined;
  if (!inWindow) reason = 'no priority window';
  else if (!isResponse && !isCreation) reason = 'own Creation only';
  else if (def.type === 'temple' && myTemples(s, player).length >= CFG.maxTemples) {
    reason = `temple limit ${CFG.maxTemples}`;
  }

  const targetSpec = castTargetRequirement(def);
  const needStack = counterTargetNeeded(def);

  // affordability
  const essenceNeeded = def.essence;
  const echoNeeded = def.echo ?? 0;
  if (!reason && p.essence < essenceNeeded) reason = `needs ${essenceNeeded} Essence`;
  if (!reason && p.echoes < echoNeeded) reason = `needs ${echoNeeded} Echoes`;

  // target availability (a targeted card with no legal target is not playable)
  if (!reason && targetSpec && !needStack) {
    if (targetSpec.kind === 'chosen-creature-or-sovereign') {
      const anyCreature = validPermTargets(s, player, targetSpec).length > 0;
      if (!anyCreature) reason = 'no legal target';
    } else if (validPermTargets(s, player, targetSpec).length === 0) {
      reason = 'no legal target';
    }
  }
  if (!reason && needStack) {
    const anySpell = s.stack.some(
      (st) =>
        st.kind === 'spell' &&
        (needStack === 'any' || st.isSpellType === 'miracle' || st.isSpellType === 'intervention'),
    );
    if (!anySpell) reason = 'no spell to counter';
  }

  return {
    cardUid,
    cardId: def.id,
    playable: !reason,
    reason,
    targetSpec,
    needStackTarget: needStack,
    sovereignTargettable: targetSpec?.kind === 'chosen-creature-or-sovereign',
    wardCost: 0, // ward is computed at target selection time
  };
}

export function abilityOptions(s: GameState, player: PlayerId): AbilityPlayOption[] {
  const out: AbilityPlayOption[] = [];
  const inWindow = s.pending?.kind === 'priority' && s.pending.player === player;
  if (!inWindow) return out;
  const isCreation = player === s.active && s.phase === 'creation';
  for (const perm of s.battlefield) {
    if (perm.controller !== player) continue;
    const def = getCard(perm.cardId);
    (def.activated ?? []).forEach((ab, index) => {
      let reason: string | undefined;
      if (ab.timing === 'creation' && !isCreation) reason = 'own Creation only';
      if (ab.oncePerTurn && perm.usedThisTurn.includes(ab.name)) reason = 'already used this turn';
      if (ab.exhaust && (perm.exhausted || perm.sick)) reason = 'source is exhausted';
      const essenceNeeded = ab.essence ?? 0;
      const echoNeeded = ab.echo ?? 0;
      const healthNeeded = ab.costHealth ?? 0;
      if (!reason && s.players[player].essence < essenceNeeded) reason = `needs ${essenceNeeded} Essence`;
      if (!reason && s.players[player].echoes < echoNeeded) reason = `needs ${echoNeeded} Echoes`;
      if (!reason && healthNeeded > 0 && s.players[player].health <= healthNeeded) {
        reason = `paying ${healthNeeded} Health would be lethal`;
      }
      if (!reason && ab.target && validPermTargets(s, player, ab.target, perm.uid).length === 0) {
        reason = 'no legal target';
      }
      out.push({
        sourceUid: perm.uid,
        index,
        name: ab.name,
        cardName: def.name,
        playable: !reason,
        reason,
        targetSpec: ab.target ?? null,
        wardCost: 0,
        costEssence: essenceNeeded,
        costEcho: echoNeeded,
      });
    });
  }
  return out;
}

export function canPowerNow(s: GameState, player: PlayerId): { ok: boolean; reason?: string } {
  const p = s.players[player];
  if (s.pending?.kind !== 'priority' || s.pending.player !== player) {
    return { ok: false, reason: 'no priority window' };
  }
  if (player !== s.active) return { ok: false, reason: 'your own turn' };
  if (s.phase !== 'creation') return { ok: false, reason: 'Creation phase only' };
  if (p.powerUsed) return { ok: false, reason: 'already used this turn' };
  if (p.echoes < CFG.powerEchoCost) {
    return { ok: false, reason: `needs ${CFG.powerEchoCost} Echoes` };
  }
  return { ok: true };
}

/** All battlefield creature targets valid for a target spec.
 *  `sourceUid` (optional) excludes the source itself for notSelf specs. */
export function validPermTargets(
  s: GameState,
  actor: PlayerId,
  spec: TargetSpec,
  sourceUid?: number,
): number[] {
  const out: number[] = [];
  for (const perm of s.battlefield) {
    if (spec.notSelf && sourceUid !== undefined && perm.uid === sourceUid) continue;
    const def = getCard(perm.cardId);
    let ok: boolean;
    switch (spec.kind) {
      case 'chosen-creature':
      case 'chosen':
        ok = perm.type === 'creature';
        break;
      case 'chosen-creature-own':
        ok = perm.type === 'creature' && perm.controller === actor;
        break;
      case 'chosen-creature-opp':
        ok = perm.type === 'creature' && perm.controller !== actor;
        break;
      case 'chosen-permanent':
        ok = perm.type !== 'creature';
        break;
      case 'chosen-permanent-opp':
        ok = perm.type !== 'creature' && perm.controller !== actor;
        break;
      case 'attacking-or-blocking':
        ok =
          perm.type === 'creature' &&
          ((s.combat?.attackers.some((a) => a.uid === perm.uid) ?? false) ||
            s.combat?.blocks[perm.uid] !== undefined ||
            (s.combat?.attackers.some((a) => a.target === perm.uid) ?? false));
        break;
      case 'chosen-attacker':
        ok = perm.type === 'creature' && (s.combat?.attackers.some((a) => a.uid === perm.uid) ?? false);
        break;
      case 'chosen-creature-or-sovereign':
        ok = perm.type === 'creature';
        break;
      default:
        ok = false;
    }
    if (ok) {
      if (spec.maxEssenceCost !== undefined && def.essence > spec.maxEssenceCost) continue;
      if (spec.minEssenceCost !== undefined && def.essence < spec.minEssenceCost) continue;
      if (spec.damaged && perm.markedDamage <= 0) continue;
      out.push(perm.uid);
    }
  }
  return out;
}

/** Ward surcharge for a target (only when the opponent targets it). */
export function wardSurcharge(s: GameState, actor: PlayerId, targetUid: number): number {
  const perm = getPerm(s, targetUid);
  if (!perm) return 0;
  return wardCostFor(s, perm, actor);
}

/** Creatures the active player can currently declare as attackers. */
export function attackableCreatures(s: GameState): number[] {
  return myCreatures(s, s.active).filter((c) => canAttack(s, c)).map((c) => c.uid);
}

/** Possible blocks: pairs the defender can currently declare. */
export function possibleBlocks(s: GameState): { blockerUid: number; attackerUid: number }[] {
  const defender = (s.active === 0 ? 1 : 0) as PlayerId;
  const out: { blockerUid: number; attackerUid: number }[] = [];
  if (!s.combat) return out;
  for (const blocker of myCreatures(s, defender)) {
    for (const atk of s.combat.attackers) {
      const attacker = getPerm(s, atk.uid);
      if (!attacker) continue;
      if (canBlock(s, blocker, attacker)) out.push({ blockerUid: blocker.uid, attackerUid: atk.uid });
    }
  }
  return out;
}

export function cardDefOf(cardId: string): CardDef {
  return getCard(cardId);
}

/** Guard creatures of the defender that force attacks (UI helper). */
export function guardTargetUids(s: GameState, defender: PlayerId): number[] {
  return s.battlefield
    .filter((p) => p.controller === defender && p.type === 'creature')
    .filter((p) => kwVal(eff(s, p), 'ward') >= 0 && (getCard(p.cardId).keywords ?? []).some((k) => k.id === 'guard'))
    .map((p) => p.uid);
}
