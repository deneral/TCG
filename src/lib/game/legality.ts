import type { CardDef, GameState, PlayerId, TargetSpec } from './types';
import { getCard } from './registry';
import { myTemples, getPerm, myCreatures, kwVal, eff, championOf } from './core';
import { wardCostFor } from './effects';
import { castTargetRequirement, counterTargetNeeded } from './engine';
import { canAttack, canBlock } from './battle';
import { CFG } from './constants';

// ============================================================
// Legal-action enumeration for the UI (highlighting) and the bot.
// Mirrors the engine's validation in doPlayCard / doActivate.
// Champions are any creature card; their abilities are legal
// actions from the command zone (costs, timing and restrictions
// as though on the battlefield).
// ============================================================

export interface CardPlayOption {
  cardUid: number;
  cardId: string;
  playable: boolean;
  reason?: string;
  targetSpec?: TargetSpec | null;
  needStackTarget?: 'any' | null;
  championTargettable?: boolean;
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
  /** true when the source is the player's Champion in the command zone */
  fromChampion?: boolean;
}

/** True when the active player may play non-Intervention cards right
 * now: their own Dawn window, or their Dusk window. */
function ownMainWindow(s: GameState, player: PlayerId): boolean {
  if (player !== s.active) return false;
  if (s.phase === 'dawn') return true;
  if (s.phase === 'dusk') return s.step === 'dusk-window';
  return false;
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
  // Interventions are response-speed: castable by either player
  // in every priority window. Everything else needs your own Dawn or Dusk.
  const isResponse = def.type === 'intervention';
  const inWindow = s.pending?.kind === 'priority' && s.pending.player === player;
  const inMain = ownMainWindow(s, player);

  let reason: string | undefined;
  if (!inWindow) reason = 'no priority window';
  else if (!isResponse && !inMain) reason = 'own Dawn or Dusk only';
  else if (def.type === 'temple' && myTemples(s, player).length >= CFG.maxTemples) {
    reason = `temple limit ${CFG.maxTemples}`;
  } else if (def.castCond === 'control3Creatures' && myCreatures(s, player).length < 3) {
    reason = 'needs 3+ creatures';
  } else if (def.castCond === 'needOwnCreature' && myCreatures(s, player).length === 0) {
    reason = 'needs a creature you control';
  }

  const targetSpec = castTargetRequirement(def);
  const needStack = counterTargetNeeded(def);

  // affordability (Essence is the only resource)
  const essenceNeeded = def.essence;
  if (!reason && p.essence < essenceNeeded) reason = `needs ${essenceNeeded} Essence`;

  // target availability (a targeted card with no legal target is not playable)
  if (!reason && targetSpec && !needStack) {
    if (targetSpec.kind === 'chosen-creature-or-champion') {
      const anyCreature = validPermTargets(s, player, targetSpec).length > 0;
      if (!anyCreature) reason = 'no legal target';
    } else if (validPermTargets(s, player, targetSpec).length === 0) {
      reason = 'no legal target';
    }
  }
  if (!reason && needStack) {
    const anySpell = s.stack.some(
      (st) => st.kind === 'spell' && st.isSpellType === 'intervention',
    );
    if (!anySpell) reason = 'no Intervention to counter';
  }

  return {
    cardUid,
    cardId: def.id,
    playable: !reason,
    reason,
    targetSpec,
    needStackTarget: needStack,
    championTargettable: targetSpec?.kind === 'chosen-creature-or-champion',
    wardCost: 0, // ward is computed at target selection time
  };
}

export function abilityOptions(s: GameState, player: PlayerId): AbilityPlayOption[] {
  const out: AbilityPlayOption[] = [];
  const inWindow = s.pending?.kind === 'priority' && s.pending.player === player;
  if (!inWindow) return out;
  const inMain = ownMainWindow(s, player);
  const push = (
    sourceUid: number,
    index: number,
    def: CardDef,
    ab: NonNullable<CardDef['activated']>[number],
    opts: { onceUsed: boolean; sourceReady: boolean; fromChampion: boolean },
  ) => {
    let reason: string | undefined;
    if (ab.timing === 'dawn' && !inMain) reason = 'own Dawn or Dusk only';
    if (opts.onceUsed) reason = 'already used this turn';
    if (ab.exhaust && !opts.sourceReady) reason = 'source is exhausted';
    if (opts.fromChampion && ab.sacrifice) reason = 'Champions cannot be sacrificed';
    const essenceNeeded = ab.essence ?? 0;
    if (!reason && s.players[player].essence < essenceNeeded) reason = `needs ${essenceNeeded} Essence`;
    if (!reason && ab.target && validPermTargets(s, player, ab.target).length === 0 && ab.target.kind !== 'chosen-creature-or-champion') {
      reason = 'no legal target';
    }
    if (!reason && ab.target?.kind === 'chosen-creature-or-champion') {
      const anyCreature = validPermTargets(s, player, ab.target).length > 0;
      if (!anyCreature) reason = 'no legal target';
    }
    out.push({
      sourceUid,
      index,
      name: ab.name,
      cardName: def.name,
      playable: !reason,
      reason,
      targetSpec: ab.target ?? null,
      wardCost: 0,
      costEssence: essenceNeeded,
      fromChampion: opts.fromChampion || undefined,
    });
  };

  // battlefield permanent abilities
  for (const perm of s.battlefield) {
    if (perm.controller !== player) continue;
    const def = getCard(perm.cardId);
    (def.activated ?? []).forEach((ab, index) => {
      push(perm.uid, index, def, ab, {
        onceUsed: !!ab.oncePerTurn && perm.usedThisTurn.includes(ab.name),
        sourceReady: !(perm.exhausted || perm.sick),
        fromChampion: false,
      });
    });
  }

  // Champion-zone abilities — the Champion's activated abilities
  // are usable as though the creature were on the battlefield.
  const champion = championOf(s, player);
  const champDef = getCard(champion.cardId);
  (champDef.activated ?? []).forEach((ab, index) => {
    push(champion.uid, index, champDef, ab, {
      onceUsed: !!ab.oncePerTurn && champion.usedThisTurn.includes(ab.name),
      sourceReady: !champion.exhausted,
      fromChampion: true,
    });
  });
  return out;
}

/** All battlefield creature targets valid for a target spec. */
export function validPermTargets(
  s: GameState,
  actor: PlayerId,
  spec: TargetSpec,
): number[] {
  const out: number[] = [];
  for (const perm of s.battlefield) {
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
          ((s.battle?.attackers.some((a) => a.uid === perm.uid) ?? false) ||
            s.battle?.blocks[perm.uid] !== undefined ||
            (s.battle?.attackers.some((a) => a.target === perm.uid) ?? false));
        break;
      case 'chosen-attacker':
        ok = perm.type === 'creature' && (s.battle?.attackers.some((a) => a.uid === perm.uid) ?? false);
        break;
      case 'chosen-creature-or-champion':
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
  if (!s.battle) return out;
  for (const blocker of myCreatures(s, defender)) {
    for (const atk of s.battle.attackers) {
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
