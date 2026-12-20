import type { CombatAssignment, GameState, Perm, PlayerId } from './types';
import {
  eff,
  hasKw,
  other,
  log,
  getPerm,
  damageSovereign,
  healSovereign,
  sName,
  markPermDamage,
} from './core';
import { getCard } from './registry';

// ============================================================
// Combat — attack declaration, blocking, First Strike steps,
// damage assignment, trample, lifelink, guard forcing, edicts,
// Challenge and Aegis shields.
// ============================================================

/** The most restrictive opposing Edict a player's attackers must satisfy.
 *  An Edict reads: opposing creatures with Essence cost < N cannot attack. */
export function maxOppEdictCost(s: GameState, attacker: PlayerId): number {
  const defender = other(attacker);
  let max = 0;
  for (const p of s.battlefield) {
    if (p.controller !== defender) continue;
    const edict = getCard(p.cardId).edict;
    if (edict) max = Math.max(max, edict.oppMinAttackerCost);
  }
  return max;
}

/** Can this creature be declared as an attacker right now? */
export function canAttack(s: GameState, perm: Perm): boolean {
  if (perm.type !== 'creature') return false;
  if (perm.controller !== s.active) return false;
  if (perm.exhausted) return false;
  const e = eff(s, perm);
  if (perm.sick && !hasKw(e, 'haste')) return false;
  // Edicts: opposing permanents may forbid cheap attackers
  const edictFloor = maxOppEdictCost(s, perm.controller);
  if (edictFloor > 0 && getCard(perm.cardId).essence < edictFloor) return false;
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
export function validateAttackers(s: GameState, attacks: CombatAssignment[]): void {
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
    if (atk.target === 'sovereign') {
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
 * Resolve one combat damage step ('first-strike' or 'normal').
 * Damage within a step is simultaneous; deaths are handled by the caller
 * through state-based actions.
 */
export function resolveDamageStep(
  s: GameState,
  step: 'first-strike' | 'normal',
): void {
  const combat = s.combat;
  if (!combat) return;
  const active = s.active;
  const defender = other(active);
  const isFS = step === 'first-strike';

  const dealsInStep = (perm: Perm): boolean => {
    const e = eff(s, perm);
    return isFS ? hasKw(e, 'firstStrike') : !hasKw(e, 'firstStrike');
  };

  for (const attack of combat.attackers) {
    const attacker = getPerm(s, attack.uid);
    if (!attacker) continue; // already destroyed earlier this combat
    const aEff = eff(s, attacker);
    if (aEff.atk <= 0 && !dealsInStep(attacker)) continue;
    const attackerDeals = dealsInStep(attacker) && aEff.atk > 0;

    if (attack.target === 'sovereign') {
      const blockerUids = Object.entries(combat.blocks)
        .filter(([, atkUid]) => atkUid === attacker.uid)
        .map(([bUid]) => Number(bUid));
      if (blockerUids.length === 0) {
        // unblocked: damage to the defending Sovereign
        if (attackerDeals) {
          damageSovereign(s, defender, aEff.atk, active, true, attacker.uid);
          if (hasKw(aEff, 'lifelink')) healSovereign(s, active, aEff.atk);
        }
      } else {
        // blocked: assign damage to blockers in order, lethal first
        const order = combat.order[attacker.uid] ?? blockerUids;
        let dealt = 0;
        let remaining = attackerDeals ? aEff.atk : 0;
        for (const bUid of order) {
          const blocker = getPerm(s, bUid);
          if (!blocker) continue;
          const bEff = eff(s, blocker);
          // lethal damage must chew through the Aegis shield first: the
          // blocker can absorb (shield) damage before any of it is marked
          const lethal = hasKw(aEff, 'deathtouch')
            ? 1
            : Math.max(0, bEff.hp - blocker.markedDamage + blocker.shield);
          const assigned = Math.min(remaining, lethal);
          if (assigned > 0) {
            const through = markPermDamage(blocker, assigned);
            if (through < assigned) {
              log(s, `${getCard(blocker.cardId).name}'s Aegis absorbs ${assigned - through} combat damage.`, 'combat', active);
            }
            blocker.lastDamager = active;
            blocker.lastDamageCombat = true;
            blocker.lastCombatSource = attacker.uid;
            if (hasKw(aEff, 'deathtouch') && through > 0) blocker.deathTouched = true;
            dealt += assigned;
            remaining -= assigned;
          }
        }
        if (remaining > 0 && hasKw(aEff, 'trample')) {
          damageSovereign(s, defender, remaining, active, true, attacker.uid);
          dealt += remaining;
        }
        if (dealt > 0) {
          log(
            s,
            `${getCard(attacker.cardId).name} deals ${dealt} combat damage${blockerUids.length > 1 ? ` across ${blockerUids.length} blockers` : ''}.`,
            'combat',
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
          const through = markPermDamage(attacker, bEff.atk);
          if (through < bEff.atk) {
            log(s, `${getCard(attacker.cardId).name}'s Aegis absorbs ${bEff.atk - through} combat damage.`, 'combat', defender);
          }
          attacker.lastDamager = defender;
          attacker.lastDamageCombat = true;
          attacker.lastCombatSource = blocker.uid;
          // BUG-2026-11 fix: Deathtouch is symmetric — a blocking creature with
          // Deathtouch marks the attacker as death-touched, exactly as an
          // attacking one marks its blocker. Previously a Deathtouch blocker
          // could never actually destroy the attacker it damaged, which made
          // the Umbral deathtouch walls (and the bot's trade math built on
          // them) systematically wrong.
          if (hasKw(bEff, 'deathtouch') && through > 0) attacker.deathTouched = true;
          log(
            s,
            `${getCard(blocker.cardId).name} deals ${bEff.atk} combat damage to ${getCard(attacker.cardId).name}.`,
            'combat',
            defender,
          );
          if (hasKw(bEff, 'lifelink')) healSovereign(s, defender, bEff.atk);
        }
      }
    } else {
      // direct attack on a Guard creature: mutual combat, no other blockers
      const target = getPerm(s, attack.target);
      if (!target) continue;
      if (attackerDeals) {
        const through = markPermDamage(target, aEff.atk);
        if (through < aEff.atk) {
          log(s, `${getCard(target.cardId).name}'s Aegis absorbs ${aEff.atk - through} combat damage.`, 'combat', active);
        }
        target.lastDamager = active;
        target.lastDamageCombat = true;
        target.lastCombatSource = attacker.uid;
        if (hasKw(aEff, 'deathtouch') && through > 0) target.deathTouched = true;
        log(
          s,
          `${getCard(attacker.cardId).name} deals ${aEff.atk} combat damage to ${getCard(target.cardId).name}.`,
          'combat',
          active,
        );
        if (hasKw(aEff, 'lifelink')) healSovereign(s, active, aEff.atk);
      }
      if (dealsInStep(target)) {
        const tEff = eff(s, target);
        if (tEff.atk > 0) {
          const through = markPermDamage(attacker, tEff.atk);
          if (through < tEff.atk) {
            log(s, `${getCard(attacker.cardId).name}'s Aegis absorbs ${tEff.atk - through} combat damage.`, 'combat', target.controller);
          }
          attacker.lastDamager = target.controller;
          attacker.lastDamageCombat = true;
          attacker.lastCombatSource = target.uid;
          // BUG-2026-11 (cont.): symmetric Deathtouch for Guard creatures
          // fighting back against a direct attack
          if (hasKw(tEff, 'deathtouch') && through > 0) attacker.deathTouched = true;
          log(
            s,
            `${getCard(target.cardId).name} deals ${tEff.atk} combat damage to ${getCard(attacker.cardId).name}.`,
            'combat',
            target.controller,
          );
          if (hasKw(tEff, 'lifelink')) healSovereign(s, target.controller, tEff.atk);
        }
      }
    }
  }
}

/** Challenge check used by the engine at block declaration: every attacker
 *  with Challenge must be blocked if the defender controls an *unused*
 *  creature that can legally block it. Returns the first violation, if any. */
export function challengeViolation(
  s: GameState,
  defender: PlayerId,
  assignedBlockerUids: Set<number>,
): Perm | null {
  if (!s.combat) return null;
  const blocked = new Set(Object.values(s.combat.blocks));
  for (const atk of s.combat.attackers) {
    if (blocked.has(atk.uid)) continue;
    const attacker = getPerm(s, atk.uid);
    if (!attacker || !hasKw(eff(s, attacker), 'challenge')) continue;
    for (const b of s.battlefield) {
      if (b.controller !== defender || b.type !== 'creature') continue;
      if (assignedBlockerUids.has(b.uid)) continue;
      if (canBlock(s, b, attacker)) return attacker;
    }
  }
  return null;
}

/** Repair a block declaration so it satisfies Challenge: assign the cheapest
 *  unused legal blocker to every unblocked Challenge attacker, in turn.
 *  Used by the AI (whose heuristics predate Challenge) and as the beginner
 *  profile's fallback so it can always produce a legal declaration. */
export function ensureChallengeBlocks(
  s: GameState,
  defender: PlayerId,
  blocks: { blockerUid: number; attackerUid: number }[],
): { blockerUid: number; attackerUid: number }[] {
  if (!s.combat) return blocks;
  const out = [...blocks];
  const used = new Set(out.map((b) => b.blockerUid));
  const blocked = new Set(out.map((b) => b.attackerUid));
  for (const atk of s.combat.attackers) {
    if (blocked.has(atk.uid)) continue;
    const attacker = getPerm(s, atk.uid);
    if (!attacker || !hasKw(eff(s, attacker), 'challenge')) continue;
    const candidates = s.battlefield
      .filter((b) => b.controller === defender && b.type === 'creature' && !used.has(b.uid) && canBlock(s, b, attacker))
      .sort((x, y) => eff(s, x).hp - eff(s, y).hp || getCard(x.cardId).essence - getCard(y.cardId).essence);
    if (candidates.length === 0) continue;
    used.add(candidates[0].uid);
    blocked.add(atk.uid);
    out.push({ blockerUid: candidates[0].uid, attackerUid: atk.uid });
  }
  return out;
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
