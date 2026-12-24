import type { BattleAssignment, GameState, Perm, PlayerId } from './types';
import {
  eff,
  hasKw,
  other,
  log,
  getPerm,
  damageChampion,
  healChampion,
  sName,
} from './core';
import { getCard } from './registry';

// ============================================================
// Battle — attack declaration, blocking, First Strike steps,
// damage assignment, trample, lifelink, guard forcing.
// ============================================================

/** Can this creature be declared as an attacker right now? */
export function canAttack(s: GameState, perm: Perm): boolean {
  if (perm.type !== 'creature') return false;
  if (perm.controller !== s.active) return false;
  if (perm.exhausted) return false;
  const e = eff(s, perm);
  if (perm.sick && !hasKw(e, 'haste')) return false;
  return true;
}

/** Guard creatures the defender controls (attack redirect targets). */
export function guardCreatures(s: GameState, defender: PlayerId): Perm[] {
  return s.battlefield.filter((p) => {
    if (p.controller !== defender || p.type !== 'creature') return false;
    return hasKw(eff(s, p), 'guard');
  });
}

/** Validate an attackers declaration; throws on illegal ones. */
export function validateAttackers(s: GameState, attacks: BattleAssignment[]): void {
  const active = s.active;
  const defender = other(active);
  const seen = new Set<number>();
  const guards = guardCreatures(s, defender);
  const covered = new Set<number>();
  for (const atk of attacks) {
    const perm = getPerm(s, atk.uid);
    if (!perm) throw new Error('Attacker not found');
    if (!canAttack(s, perm)) throw new Error(`${getCard(perm.cardId).name} cannot attack`);
    if (seen.has(atk.uid)) throw new Error('Duplicate attacker');
    seen.add(atk.uid);
    if (atk.target === 'champion') {
      // Guard: opponents must attack Guard creatures before other targets
      const uncovered = guards.filter((g) => !covered.has(g.uid));
      if (uncovered.length > 0) {
        throw new Error(`${getCard(uncovered[0].cardId).name} has Guard and must be attacked first`);
      }
    } else {
      const target = getPerm(s, atk.target);
      if (!target || target.controller !== defender || target.type !== 'creature') {
        throw new Error('Illegal attack target');
      }
      if (!guards.some((g) => g.uid === target.uid)) {
        throw new Error('Creatures can only be attacked directly if they have Guard');
      }
      covered.add(target.uid);
    }
  }
}

/** Can `blocker` block `attacker` (exhaustion + flying rules)? */
export function canBlock(s: GameState, blocker: Perm, attacker: Perm): boolean {
  if (blocker.controller === attacker.controller) return false;
  if (blocker.type !== 'creature') return false;
  if (blocker.exhausted) return false; // sick creatures CAN block
  const be = eff(s, blocker);
  const ae = eff(s, attacker);
  if (hasKw(be, 'cannotBlock')) return false; // "Cannot block" drawback
  if (hasKw(ae, 'flying') && !hasKw(be, 'flying') && !hasKw(be, 'reach')) return false;
  return true;
}

/** Damage assignment order for multiple blockers (auto: weakest first). */
export function orderBlockers(s: GameState, blockers: Perm[]): Perm[] {
  return [...blockers].sort((a, b) => {
    const ea = eff(s, a);
    const eb = eff(s, b);
    if (ea.hp !== eb.hp) return ea.hp - eb.hp;
    if (eb.atk !== ea.atk) return eb.atk - ea.atk;
    return a.uid - b.uid;
  });
}

/**
 * Resolve one battle damage step ('first-strike' or 'normal').
 * Damage within a step is simultaneous; deaths are handled by the caller
 * through state-based actions.
 *
 * Returns the uids of every creature that took combat damage during this
 * step (the caller fires 'survivedCombat' for the ones still standing).
 */
export function resolveDamageStep(
  s: GameState,
  step: 'first-strike' | 'normal',
): number[] {
  const battle = s.battle;
  if (!battle) return [];
  const active = s.active;
  const defender = other(active);
  const isFS = step === 'first-strike';
  const damaged = new Set<number>();

  const dealsInStep = (perm: Perm): boolean => {
    const e = eff(s, perm);
    return isFS ? hasKw(e, 'firstStrike') : !hasKw(e, 'firstStrike');
  };

  for (const attack of battle.attackers) {
    const attacker = getPerm(s, attack.uid);
    if (!attacker) continue; // already destroyed earlier this battle
    const aEff = eff(s, attacker);
    if (aEff.atk <= 0 && !dealsInStep(attacker)) continue;
    const attackerDeals = dealsInStep(attacker) && aEff.atk > 0;

    if (attack.target === 'champion') {
      const blockerUids = Object.entries(battle.blocks)
        .filter(([, atkUid]) => atkUid === attacker.uid)
        .map(([bUid]) => Number(bUid));
      if (blockerUids.length === 0) {
        // unblocked: damage to the defending Champion
        if (attackerDeals) {
          damageChampion(s, defender, aEff.atk, active, true, attacker.uid);
          if (hasKw(aEff, 'lifelink')) healChampion(s, active, aEff.atk);
        }
      } else {
        // blocked: assign damage to blockers in order, lethal first
        const order = battle.order[attacker.uid] ?? blockerUids;
        let dealt = 0;
        let remaining = attackerDeals ? aEff.atk : 0;
        for (const bUid of order) {
          const blocker = getPerm(s, bUid);
          if (!blocker) continue;
          const bEff = eff(s, blocker);
          const lethal = hasKw(aEff, 'deathtouch')
            ? 1
            : Math.max(0, bEff.hp - blocker.markedDamage);
          const assigned = Math.min(remaining, lethal);
          if (assigned > 0) {
            blocker.markedDamage += assigned;
            blocker.lastDamager = active;
            blocker.lastDamageCombat = true;
            blocker.lastCombatSource = attacker.uid;
            if (hasKw(aEff, 'deathtouch')) blocker.deathTouched = true;
            damaged.add(blocker.uid);
            dealt += assigned;
            remaining -= assigned;
          }
        }
        if (remaining > 0 && hasKw(aEff, 'trample')) {
          damageChampion(s, defender, remaining, active, true, attacker.uid);
          dealt += remaining;
        }
        if (dealt > 0) {
          log(
            s,
            `${getCard(attacker.cardId).name} deals ${dealt} combat damage${blockerUids.length > 1 ? ` across ${blockerUids.length} blockers` : ''}.`,
            'battle',
            active,
          );
        }
        // blockers deal their full Attack to the attacker simultaneously
        for (const bUid of order) {
          const blocker = getPerm(s, bUid);
          if (!blocker) continue;
          if (!dealsInStep(blocker)) continue;
          const bEff = eff(s, blocker);
          if (bEff.atk <= 0) continue;
          attacker.markedDamage += bEff.atk;
          attacker.lastDamager = defender;
          attacker.lastDamageCombat = true;
          attacker.lastCombatSource = blocker.uid;
          // Deathtouch is symmetric — a blocking creature with
          // Deathtouch marks the attacker as death-touched, exactly as an
          // attacking one marks its blocker.
          if (hasKw(bEff, 'deathtouch')) attacker.deathTouched = true;
          damaged.add(attacker.uid);
          log(
            s,
            `${getCard(blocker.cardId).name} deals ${bEff.atk} combat damage to ${getCard(attacker.cardId).name}.`,
            'battle',
            defender,
          );
          if (hasKw(bEff, 'lifelink')) healChampion(s, defender, bEff.atk);
        }
      }
    } else {
      // direct attack on a Guard creature: mutual combat, no other blockers
      const target = getPerm(s, attack.target);
      if (!target) continue;
      if (attackerDeals) {
        target.markedDamage += aEff.atk;
        target.lastDamager = active;
        target.lastDamageCombat = true;
        target.lastCombatSource = attacker.uid;
        if (hasKw(aEff, 'deathtouch')) target.deathTouched = true;
        damaged.add(target.uid);
        log(
          s,
          `${getCard(attacker.cardId).name} deals ${aEff.atk} combat damage to ${getCard(target.cardId).name}.`,
          'battle',
          active,
        );
        if (hasKw(aEff, 'lifelink')) healChampion(s, active, aEff.atk);
      }
      if (dealsInStep(target)) {
        const tEff = eff(s, target);
        if (tEff.atk > 0) {
          attacker.markedDamage += tEff.atk;
          attacker.lastDamager = target.controller;
          attacker.lastDamageCombat = true;
          attacker.lastCombatSource = target.uid;
          // symmetric Deathtouch for Guard creatures
          // fighting back against a direct attack
          if (hasKw(tEff, 'deathtouch')) attacker.deathTouched = true;
          damaged.add(attacker.uid);
          log(
            s,
            `${getCard(target.cardId).name} deals ${tEff.atk} combat damage to ${getCard(attacker.cardId).name}.`,
            'battle',
            target.controller,
          );
          if (hasKw(tEff, 'lifelink')) healChampion(s, target.controller, tEff.atk);
        }
      }
    }
  }
  return [...damaged];
}

/** Utility for the UI / bot: potential damage an unblocked attack would deal. */
export function potentialDamage(s: GameState, player: PlayerId): number {
  return s.battlefield
    .filter((p) => p.controller === player && p.type === 'creature')
    .reduce((sum, p) => sum + Math.max(0, eff(s, p).atk), 0);
}

export function creatureSummary(s: GameState, perm: Perm): string {
  const e = eff(s, perm);
  return `${e.atk}/${e.hp}`;
}

export function attackerName(s: GameState, uid: number): string {
  const perm = getPerm(s, uid);
  return perm ? getCard(perm.cardId).name : '?';
}

export function defenderOf(s: GameState): PlayerId {
  return other(s.active);
}

export function playerNameSafe(s: GameState, p: PlayerId): string {
  return sName(s, p);
}
