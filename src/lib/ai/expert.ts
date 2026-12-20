/** Expert AI (Level 5): Monte Carlo search over candidate moves,
 * with hidden cards re-dealt per sample. */
import type { GameAction, GameState, PlayerId } from '../game/types';
import { applyAction } from '../game/engine';
import { eff, myCreatures, other } from '../game/core';
import { botAction } from './bot';
import { legalPriorityOptions } from './profiles';
import { fastClone } from '../util/clone';

function candidates(s: GameState): GameAction[] {
  const p = s.pending!, me = p.player, base = botAction(s);
  const out: GameAction[] = [base];
  if (p.kind === 'priority') {
    for (const a of legalPriorityOptions(s, me)) out.push(a);
    for (const c of s.players[me].hand) {
      for (const targetPlayer of [0, 1] as PlayerId[]) {
        out.push({ t: 'playCard', cardUid: c.uid, targetUids: [], targetPlayer });
      }
    }
  } else if (p.kind === 'attackers') {
    // combat decisions use the tuned heuristic directly (the MCTS budget is
    // reserved for spell/ability decisions where the search matters most)
    return [base];
  } else if (p.kind === 'blockers') {
    return [base];
  } else if (base.t === 'attackers') {
    const mine = myCreatures(s, me);
    out.push({ t: 'attackers', attacks: [] });
    out.push({ t: 'attackers', attacks: mine.map((c) => ({ uid: c.uid, target: 'sovereign' as const })) });
    for (const c of mine) out.push({ t: 'attackers', attacks: [{ uid: c.uid, target: 'sovereign' }] });
    base.attacks.forEach((_, i) => out.push({ t: 'attackers', attacks: base.attacks.filter((__, j) => j !== i) }));
  } else if (base.t === 'blockers') {
    out.push({ t: 'blockers', blocks: [] });
    base.blocks.forEach((_, i) => out.push({ t: 'blockers', blocks: base.blocks.filter((__, j) => j !== i) }));
  }
  const seen = new Set<string>();
  return out.filter((a) => {
    const k = JSON.stringify(a);
    if (seen.has(k)) return false;
    seen.add(k);
    return applyAction(s, a) !== s;
  });
}

function shuffle<T>(a: T[], rand: () => number) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A world consistent with what `me` can see. */
function determinize(s: GameState, me: PlayerId, rand: () => number): GameState {
  const w = fastClone(s);
  const mine = w.players[me], opp = w.players[other(me)];
  shuffle(mine.deck, rand);
  const pool = shuffle([...opp.hand, ...opp.deck], rand);
  opp.hand = pool.slice(0, opp.hand.length);
  opp.deck = pool.slice(opp.hand.length);
  return w;
}

function value(s: GameState, me: PlayerId): number {
  if (s.winner !== null) return s.winner === me ? 1 : s.winner === 'draw' ? 0.5 : 0;
  const side = (p: PlayerId) =>
    s.players[p].health + 1.5 * s.players[p].hand.length + 0.7 * s.players[p].echoes +
    myCreatures(s, p).reduce(
      (n, c) => n + 1.5 * eff(s, c).atk + eff(s, c).hp - c.markedDamage + 0.5 * c.shield + c.counters,
      0,
    ) +
    2.5 * s.battlefield.filter((x) => x.controller === p && x.type !== 'creature').length +
    0.7 * s.scheduled.filter((it) => it.byPlayer === p).length -
    0.7 * s.scheduled.filter((it) => it.byPlayer !== p).length;
  return 1 / (1 + Math.exp((side(other(me)) - side(me)) / 12));
}

function rollout(world: GameState, a: GameAction, me: PlayerId): number {
  let s = applyAction(world, a);
  if (s === world) return value(world, me);
  const stop = world.turn + 2;
  for (let i = 0; i < 80 && s.winner === null && s.turn < stop; i++) {
    let n = applyAction(s, botAction(s), { inPlace: false });
    if (n === s) n = applyAction(s, { t: 'pass' });
    if (n === s) break;
    s = n;
  }
  return value(s, me);
}

export function expertAction(s: GameState, rand: () => number = Math.random, effort = 1): GameAction {
  if (!s.pending) return { t: 'pass' };
  const me = s.pending.player;
  let live = candidates(s).map((a, i) => ({ a, sum: i === 0 ? 0.02 : 0, n: 0 }));
  if (live.length <= 1) return live[0]?.a ?? botAction(s);
  for (const [samples, keep] of [[1, 4], [2, 2], [3, 1]] as [number, number][]) {
    for (let k = 0; k < samples * effort; k++) {
      const w = determinize(s, me, rand);
      for (const c of live) { c.sum += rollout(w, c.a, me); c.n++; }
    }
    live = live.sort((x, y) => y.sum / y.n - x.sum / x.n).slice(0, keep);
  }
  return live[0].a;
}
