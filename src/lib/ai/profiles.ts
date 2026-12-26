import type { BattleAssignment, GameAction, GameState, PlayerId } from '../game/types';
import { eff, myCreatures, other, getPerm } from '../game/core';
import { getCard } from '../game/registry';
import { applyAction } from '../game/engine';
import { canAttack, canBlock } from '../game/battle';
import { castTargetRequirement, counterTargetNeeded } from '../game/engine';
import { validPermTargets, canPlayCardNow } from '../game/legality';
import { championOf } from '../game/core';
import { botAction } from './bot';
import { expertAction } from './expert';

// ============================================================
// Five AI skill levels with measurably different decision quality.
//
//  1 Beginner     — random legal actions; no planning; misses combat math
//  2 Casual       — sound heuristics with frequent injected mistakes
//  3 Intermediate — the tuned heuristic bot ("Astral Echo")
//  4 Advanced     — one-step lookahead: tries each candidate and scores
//  5 Expert       — Monte-Carlo search over determinized futures
//
// Every level is deterministic given the same (state, seeded rand).
// ============================================================

export type AiLevel = 1 | 2 | 3 | 4 | 5;

export const AI_LEVELS: { level: AiLevel; name: string; description: string }[] = [
  { level: 1, name: 'Beginner', description: 'Random legal actions; no planning; frequent misses.' },
  { level: 2, name: 'Casual', description: 'Reasonable curve and blocks, with injected mistakes.' },
  { level: 3, name: 'Intermediate', description: 'Tuned heuristic bot: curve, trades, removal, powers.' },
  { level: 4, name: 'Advanced', description: 'One-step lookahead scoring of every candidate action.' },
  { level: 5, name: 'Expert', description: 'Monte-Carlo search over determinized futures.' },
];

/** The action of the requested AI level. `rand` must be a seeded PRNG. */
export function profileAction(s: GameState, level: AiLevel, rand: () => number): GameAction {
  const p = s.pending;
  if (!p) return { t: 'pass' };
  switch (level) {
    case 1:
      return beginnerAction(s, p.player, rand);
    case 2:
      return casualAction(s, p.player, rand);
    case 3:
      return botAction(s);
    case 4:
      return advancedAction(s, rand);
    case 5:
      return expertAction(s, rand);
  }
}

// ------------------------------------------------------------
// Level 1 — Beginner: random legal play
// ------------------------------------------------------------

export function legalPriorityOptions(s: GameState, me: PlayerId): GameAction[] {
  const out: GameAction[] = [{ t: 'pass' }];
  for (const c of s.players[me].hand) {
    const opt = canPlayCardNow(s, me, c.uid);
    if (!opt.playable) continue;
    const def = getCard(c.cardId);
    const needStack = counterTargetNeeded(def);
    if (needStack) {
      for (const st of s.stack) {
        if (st.kind !== 'spell') continue;
        if (st.isSpellType !== 'intervention') continue;
        out.push({ t: 'playCard', cardUid: c.uid, targetUids: [st.uid] });
      }
      continue;
    }
    const spec = castTargetRequirement(def);
    if (spec) {
      const uids = validPermTargets(s, me, spec);
      for (const uid of uids) out.push({ t: 'playCard', cardUid: c.uid, targetUids: [uid] });
      if (spec.kind === 'chosen-creature-or-champion' && uids.length === 0) {
        // the Champion is always targetable for creature-or-Champion spells
        out.push({ t: 'playCard', cardUid: c.uid, targetUids: [], targetPlayer: other(me) });
      }
    } else {
      out.push({ t: 'playCard', cardUid: c.uid, targetUids: [] });
    }
  }
  // activated abilities of battlefield permanents
  for (const perm of s.battlefield) {
    if (perm.controller !== me) continue;
    const def = getCard(perm.cardId);
    (def.activated ?? []).forEach((ab, index) => {
      const isMyMain = me === s.active && (s.phase === 'dawn' || (s.phase === 'dusk' && s.step === 'dusk-window'));
      if (ab.timing === 'dawn' && !isMyMain) return;
      if (ab.oncePerTurn && perm.usedThisTurn.includes(ab.name)) return;
      if (ab.exhaust && (perm.exhausted || perm.sick)) return;
      if ((ab.essence ?? 0) > s.players[me].essence) return;
      if (ab.target) {
        for (const uid of validPermTargets(s, me, ab.target)) {
          out.push({ t: 'activate', sourceUid: perm.uid, index, targetUids: [uid] });
        }
      } else {
        out.push({ t: 'activate', sourceUid: perm.uid, index, targetUids: [] });
      }
    });
  }
  // Champion-zone abilities (as though on the battlefield)
  {
    const sov = championOf(s, me);
    const def = getCard(sov.cardId);
    const isMyMain = me === s.active && (s.phase === 'dawn' || (s.phase === 'dusk' && s.step === 'dusk-window'));
    (def.activated ?? []).forEach((ab, index) => {
      if (ab.timing === 'dawn' && !isMyMain) return;
      if (ab.sacrifice) return; // Champions cannot be sacrificed
      if (ab.oncePerTurn && sov.usedThisTurn.includes(ab.name)) return;
      if (ab.exhaust && sov.exhausted) return;
      if ((ab.essence ?? 0) > s.players[me].essence) return;
      if (ab.target) {
        for (const uid of validPermTargets(s, me, ab.target)) {
          out.push({ t: 'activate', sourceUid: sov.uid, index, targetUids: [uid] });
        }
        if (ab.target.kind === 'chosen-creature-or-champion') {
          out.push({ t: 'activate', sourceUid: sov.uid, index, targetUids: [], targetPlayer: other(me) });
        }
      } else {
        out.push({ t: 'activate', sourceUid: sov.uid, index, targetUids: [] });
      }
    });
  }
  return out;
}

function randomAttacks(s: GameState, rand: () => number): BattleAssignment[] {
  const attackable = myCreatures(s, s.active).filter((c) => canAttack(s, c));
  const attacks: BattleAssignment[] = [];
  for (const c of attackable) {
    if (rand() < 0.5) attacks.push({ uid: c.uid, target: 'champion' });
  }
  return attacks;
}

function beginnerAction(s: GameState, me: PlayerId, rand: () => number): GameAction {
  const p = s.pending!;
  switch (p.kind) {
    case 'mulligan':
      return { t: 'mulligan', player: me, take: rand() < 0.5 };
    case 'priority': {
      const opts = legalPriorityOptions(s, me);
      return opts[Math.floor(rand() * opts.length)] ?? { t: 'pass' };
    }
    case 'attackers': {
      // random subset (the engine validates; an illegal pick falls back to none)
      for (let attempt = 0; attempt < 4; attempt++) {
        const attacks = randomAttacks(s, rand);
        const test = applyAction(s, { t: 'attackers', attacks });
        if (test !== s) return { t: 'attackers', attacks };
      }
      return { t: 'attackers', attacks: [] };
    }
    case 'blockers': {
      // block whatever is attackable with whatever can block, at random
      for (let attempt = 0; attempt < 4; attempt++) {
        const blocks: { blockerUid: number; attackerUid: number }[] = [];
        const used = new Set<number>();
        for (const b of myCreatures(s, me)) {
          if (b.exhausted || used.has(b.uid)) continue;
          const attackers = (s.battle?.attackers ?? [])
            .map((a) => getPerm(s, a.uid))
            .filter((x): x is NonNullable<typeof x> => !!x && x.controller !== me);
          const canBlockList = attackers.filter((a) => canBlock(s, b, a) && !used.has(a.uid));
          if (canBlockList.length === 0) continue;
          if (rand() < 0.6) {
            const pick = canBlockList[Math.floor(rand() * canBlockList.length)];
            blocks.push({ blockerUid: b.uid, attackerUid: pick.uid });
          }
        }
        const test = applyAction(s, { t: 'blockers', blocks });
        if (test !== s) return { t: 'blockers', blocks };
      }
      return { t: 'blockers', blocks: [] };
    }
    case 'discard-dusk': {
      const excess = s.players[me].hand.length - 7;
      const uids = [...s.players[me].hand].map((c) => c.uid);
      const picks: number[] = [];
      while (picks.length < excess && uids.length > 0) {
        picks.push(uids.splice(Math.floor(rand() * uids.length), 1)[0]);
      }
      return { t: 'discard-dusk', cardUids: picks };
    }
    case 'discard': {
      // "discard a card" (their choice) — beginners drop a random card
      const n = p.n ?? 1;
      const uids = [...s.players[me].hand].map((c) => c.uid);
      const picks: number[] = [];
      while (picks.length < n && uids.length > 0) {
        picks.push(uids.splice(Math.floor(rand() * uids.length), 1)[0]);
      }
      return { t: 'discard-choice', cardUids: picks };
    }
  }
  return { t: 'pass' };
}

// ------------------------------------------------------------
// Level 2 — Casual: heuristics with injected mistakes
// ------------------------------------------------------------

function casualAction(s: GameState, me: PlayerId, rand: () => number): GameAction {
  const p = s.pending!;
  const base = botAction(s);
  // 22% of decisions are replaced by a random legal one (suboptimal play)
  if (p.kind === 'priority' && rand() < 0.22) {
    return beginnerAction(s, me, rand);
  }
  // sometimes attacks with everything or nothing at all (misreads the board)
  if (p.kind === 'attackers' && rand() < 0.25) {
    if (rand() < 0.5) {
      const all = myCreatures(s, s.active)
        .filter((c) => canAttack(s, c))
        .map((c) => ({ uid: c.uid, target: 'champion' as const }));
      const test = applyAction(s, { t: 'attackers', attacks: all });
      if (test !== s) return { t: 'attackers', attacks: all };
    }
    return { t: 'attackers', attacks: [] };
  }
  // sometimes misses a block
  if (p.kind === 'blockers' && rand() < 0.2) {
    return { t: 'blockers', blocks: [] };
  }
  return base;
}

// ------------------------------------------------------------
// Level 4 — Advanced: one-step lookahead
// ------------------------------------------------------------

function candidateActions(s: GameState, me: PlayerId): GameAction[] {
  const out: GameAction[] = [];
  const seen = new Set<string>();
  const add = (a: GameAction) => {
    const k = JSON.stringify(a);
    if (seen.has(k)) return;
    seen.add(k);
    out.push(a);
  };
  const p = s.pending!;
  if (p.kind === 'priority') {
    const legal = legalPriorityOptions(s, me);
    // always consider the heuristic choice too (it is usually strong)
    const heuristic = botAction(s);
    add(heuristic);
    for (const a of legal) add(a);
  } else if (p.kind === 'attackers') {
    const ready = myCreatures(s, s.active).filter((c) => canAttack(s, c));
    add({ t: 'attackers', attacks: [] });
    add({ t: 'attackers', attacks: ready.map((c) => ({ uid: c.uid, target: 'champion' as const })) });
    const base = botAction(s);
    if (base.t === 'attackers') {
      add(base);
      base.attacks.forEach((_, i) => add({ t: 'attackers', attacks: base.attacks.filter((_, j) => j !== i) }));
    }
  } else if (p.kind === 'blockers') {
    add({ t: 'blockers', blocks: [] });
    const base = botAction(s);
    if (base.t === 'blockers') {
      add(base);
      base.blocks.forEach((_, i) => add({ t: 'blockers', blocks: base.blocks.filter((_, j) => j !== i) }));
      for (const b of myCreatures(s, me)) {
        for (const a of s.battle?.attackers ?? []) {
          const attacker = getPerm(s, a.uid);
          if (!attacker) continue;
          if (canBlock(s, b, attacker)) {
            add({
              t: 'blockers',
              blocks: [...base.blocks.filter((x) => x.blockerUid !== b.uid), { blockerUid: b.uid, attackerUid: a.uid }],
            });
          }
        }
      }
    }
  }
  return out;
}

function sideScore(s: GameState, p: PlayerId): number {
  if (s.winner !== null) return s.winner === p ? 1e6 : s.winner === 'draw' ? 0 : -1e6;
  return (
    s.players[p].health +
    2 * s.players[p].hand.length +
    myCreatures(s, p).reduce((n, c) => n + 1.5 * eff(s, c).atk + eff(s, c).hp - c.markedDamage, 0) +
    3 * s.battlefield.filter((x) => x.controller === p && x.type !== 'creature').length +
    0.5 * s.players[p].essence
  );
}

/** Play an action, let the stack / combat finish, then evaluate the board. */
function outcome(s: GameState, a: GameAction, me: PlayerId): number {
  let n = applyAction(s, a);
  if (n === s) return -Infinity;
  for (let i = 0; i < 30 && n.winner === null; i++) {
    const k = n.pending?.kind;
    const busy = n.stack.length > 0 || (a.t === 'attackers' && n.phase === 'battle');
    if (!busy) break;
    const next = applyAction(n, k === 'priority' ? { t: 'pass' } : botAction(n));
    if (next === n) break;
    n = next;
  }
  return sideScore(n, me) - sideScore(n, other(me));
}

function advancedAction(s: GameState, _rand: () => number): GameAction {
  void _rand;
  const me = s.pending!.player;
  const candidates = candidateActions(s, me);
  let best = botAction(s);
  let top = -Infinity;
  for (const a of candidates) {
    const v = outcome(s, a, me);
    if (v > top + 0.5) {
      best = a;
      top = v;
    }
  }
  return best;
}
