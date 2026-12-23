import type { GameState, Perm, PlayerId } from '../game/types';
import { createGame, applyAction } from '../game/engine';
import { createPermFromId } from '../game/effects';

// ============================================================
// Shared deterministic test-state helpers for engine suites,
// the per-card harness and the coverage report generator.
// ============================================================

/** A vanilla test creature: 3 Essence 3/4 with no abilities. */
export const VANILLA = 'DEA-C03';

/** Default test Sovereign: the vanilla creature itself (any creature works). */
export const DEFAULT_SOVEREIGN = 'DEA-C03';

export function makeGame(opts?: {
  sovereignA?: string;
  sovereignB?: string;
  deckA?: string[];
  deckB?: string[];
  seed?: number;
}): GameState {
  const deckA = opts?.deckA ?? Array(39).fill(VANILLA);
  const deckB = opts?.deckB ?? Array(39).fill(VANILLA);
  return createGame({
    deckA,
    deckB,
    sovereignA: opts?.sovereignA ?? DEFAULT_SOVEREIGN,
    sovereignB: opts?.sovereignB ?? DEFAULT_SOVEREIGN,
    seed: opts?.seed ?? 42,
    startingPlayer: 0,
    humanPlayer: 0,
    vsAi: false,
  });
}

export function mkCreature(
  s: GameState,
  player: PlayerId,
  atk: number,
  hp: number,
  cardId = 'TKN-FORGED',
): Perm {
  const perm = createPermFromId(s, cardId, player, player, 'effect');
  perm.baseAtk = atk;
  perm.baseHp = hp;
  perm.sick = false;
  perm.exhausted = false;
  return perm;
}

export function mkGuard(s: GameState, player: PlayerId, atk = 1, hp = 3): Perm {
  const perm = mkCreature(s, player, atk, hp);
  perm.baseKw = [...perm.baseKw, { id: 'guard' }];
  return perm;
}

/** Pass through windows until the game reaches the given turn's Creation. */
export function skipToTurn(s0: GameState, turn: number): GameState {
  let s = s0;
  let guard = 0;
  while (s.turn < turn && guard++ < 500) {
    s = applyAction(s, { t: 'pass' });
    if (s.pending?.kind === 'attackers') s = applyAction(s, { t: 'attackers', attacks: [] });
    if (s.pending?.kind === 'blockers') s = applyAction(s, { t: 'blockers', blocks: [] });
    if (s.pending?.kind === 'discard-dawn') {
      const uids = (s.pending.cardUids ?? []).slice(0, s.players[s.pending.player].hand.length - 7);
      s = applyAction(s, { t: 'discard-dawn', cardUids: uids });
    }
  }
  return s;
}

/** Pass through the Creation and Before-Conflict windows to the attack declaration. */
export function startCombat(s0: GameState): GameState {
  let s = s0;
  for (let i = 0; i < 4; i++) s = applyAction(s, { t: 'pass' });
  return s;
}

/** Keep passing until the Conflict phase ends (auto-declines empty attackers/blockers). */
export function finishCombat(s0: GameState): GameState {
  let s = s0;
  let guard = 0;
  while (s.phase === 'combat' && guard++ < 80) {
    if (s.pending?.kind === 'attackers') {
      s = applyAction(s, { t: 'attackers', attacks: [] });
      continue;
    }
    if (s.pending?.kind === 'blockers') {
      s = applyAction(s, { t: 'blockers', blocks: [] });
      continue;
    }
    s = applyAction(s, { t: 'pass' });
  }
  return s;
}

/** Declare attackers, then pass through the attackers-response window. */
export function attackWith(
  s0: GameState,
  attacks: { uid: number; target: number | 'sovereign' }[],
): GameState {
  let s = s0;
  s = applyAction(s, { t: 'attackers', attacks } as never);
  s = applyAction(s, { t: 'pass' });
  s = applyAction(s, { t: 'pass' });
  return s;
}

/** Declare blockers after the attackers-response window has passed. */
export function blockWith(
  s0: GameState,
  blocks: { blockerUid: number; attackerUid: number }[],
): GameState {
  return applyAction(s0, { t: 'blockers', blocks });
}

/** Fully resolve the current stack by passing from both players. */
export function resolveStack(s0: GameState): GameState {
  let s = s0;
  let guard = 0;
  while (s.stack.length > 0 && guard++ < 100) {
    s = applyAction(s, { t: 'pass' });
    if (s.pending?.kind === 'attackers') s = applyAction(s, { t: 'attackers', attacks: [] });
    if (s.pending?.kind === 'blockers') s = applyAction(s, { t: 'blockers', blocks: [] });
    if (s.pending?.kind === 'discard-dawn') {
      const uids = (s.pending.cardUids ?? []).slice(0, s.players[s.pending.player].hand.length - 7);
      s = applyAction(s, { t: 'discard-dawn', cardUids: uids });
    }
  }
  return s;
}

/** Put a card into a player's hand with a reserved uid (>= 9000). */
export function giveCard(s: GameState, player: PlayerId, cardId: string, uid: number): void {
  s.players[player].hand.push({ uid, cardId, owner: player });
}

/** Grant a player maximum Essence for testing casts. */
export function maxEssence(s: GameState, player: PlayerId): void {
  s.players[player].essence = 12;
  s.players[player].maxEssence = 12;
}

/** Standard board for card scenarios: one own creature + one opposing creature. */
export function standardBoard(s: GameState): { own: Perm; opp: Perm } {
  const own = mkCreature(s, 0, 3, 3);
  const opp = mkCreature(s, 1, 3, 3);
  return { own, opp };
}

