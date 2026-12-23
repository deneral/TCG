import { describe, it, expect } from 'vitest';
import type { GameState, PlayerId } from '../types';
import { createGame, applyAction } from '../engine';
import { createPermFromId } from '../effects';
import { destroyPerm } from '../core';

interface Scenario {
  name: string;
  /** Build the game with `actor` in the given seat and run it; return a seat-independent outcome token. */
  run: (actorSeat: 0 | 1) => unknown;
}

const scenarios: Scenario[] = [
  {
    name: 'vanilla 3/3 attacks an empty board for 3 damage',
    run: (seat) => {
      const s = game('WAR-C16', 'DEA-C16', seat);
      const attacker = put(s, seat, 3, 3);
      const opp = (seat === 0 ? 1 : 0) as PlayerId;
      const h = s.players[opp].health;
      const afterCombat = combat(s, [{ uid: attacker.uid, target: 'sovereign' }], []);
      return { oppHealth: h - afterCombat.players[opp].health };
    },
  },
  {
    name: 'blocked trade: 2/2 vs 2/2 kills both',
    run: (seat) => {
      const s = game('WAR-C16', 'DEA-C16', seat);
      const attacker = put(s, seat, 2, 2);
      const blocker = put(s, seat === 0 ? 1 : 0, 2, 2);
      const after = combat(s, [{ uid: attacker.uid, target: 'sovereign' }], [
        { blockerUid: blocker.uid, attackerUid: attacker.uid },
      ]);
      return {
        attackerAlive: !!after.battlefield.find((p) => p.uid === attacker.uid),
        blockerAlive: !!after.battlefield.find((p) => p.uid === blocker.uid),
      };
    },
  },
  {
    name: 'First Strike attacker survives against a bigger blocker',
    run: (seat) => {
      const s = game('WAR-C16', 'WAR-C16', seat);
      const attacker = put(s, seat, 2, 2);
      attacker.baseKw = [{ id: 'firstStrike' }];
      const blocker = put(s, seat === 0 ? 1 : 0, 3, 2);
      const after = combat(s, [{ uid: attacker.uid, target: 'sovereign' }], [
        { blockerUid: blocker.uid, attackerUid: attacker.uid },
      ]);
      return {
        attackerAlive: !!after.battlefield.find((p) => p.uid === attacker.uid),
        blockerAlive: !!after.battlefield.find((p) => p.uid === blocker.uid),
      };
    },
  },
  {
    name: 'Guard forces the attack onto the Guard creature',
    run: (seat) => {
      const s = game('WAR-C16', 'WAR-C16', seat);
      const attacker = put(s, seat, 4, 4);
      const opp = (seat === 0 ? 1 : 0) as PlayerId;
      const guard = put(s, opp, 2, 3);
      guard.baseKw = [{ id: 'guard' }];
      const rejected = applyAction(toAttackWindow(s), {
        t: 'attackers',
        attacks: [{ uid: attacker.uid, target: 'sovereign' }],
      });
      return { rejected: rejected === s };
    },
  },
  {
    name: 'death triggers of a destroyed creature fire from either seat',
    run: (seat) => {
      // WAR-C12 Ashen Herald: died → 1 damage to the opposing Sovereign
      const s0 = game('DEA-C03', 'DEA-C03', seat, 'DEA-C03');
      const martyr = createPermFromId(s0, 'WAR-C12', seat, seat, 'effect');
      const opp = (seat === 0 ? 1 : 0) as PlayerId;
      const h = s0.players[opp].health;
      destroyVictim(s0, martyr, opp);
      let guard = 0;
      let s = s0;
      while (s.stack.length > 0 && guard++ < 30) s = applyAction(s, { t: 'pass' });
      return { damage: h - s.players[opp].health };
    },
  },
  {
    name: 'Sovereign ability costs Essence from either seat and opens a response window',
    run: (seat) => {
      const s = game('WAR-C16', 'WAR-C16', seat, 'WAR-C16');
      s.players[seat].essence = 4;
      s.pending = { kind: 'priority', player: seat, prompt: 'Creation' };
      const out = applyAction(s, {
        t: 'activate',
        sourceUid: s.players[seat].sovereign.uid,
        index: 0,
        targetUids: [],
      });
      return {
        activated: out !== s,
        essenceCost: 4 - (out === s ? 4 : out.players[seat].essence),
        stackKind: out === s ? undefined : out.stack[0]?.kind,
        // seat-independent: the responder is always the OPPOSITE of the actor
        responder: out === s ? undefined : (out.pending?.player === seat ? 'self' : 'opp'),
      };
    },
  },
];

describe('player-seat symmetry (suite F)', () => {
  for (const sc of scenarios) {
    it(`${sc.name} — identical outcome in both seats`, () => {
      const seat0 = sc.run(0);
      const seat1 = sc.run(1);
      expect(seat1).toEqual(seat0);
    });
  }
});

// ------------------------------------------------------------
// helpers
// ------------------------------------------------------------

function game(
  sovereignA: string,
  sovereignB: string,
  seat: 0 | 1,
  sovereignActor?: string,
): GameState {
  // when actor is in seat 1, the actor uses sovereignB
  const a = seat === 0 ? (sovereignActor ?? sovereignA) : sovereignA;
  const b = seat === 1 ? (sovereignActor ?? sovereignB) : sovereignB;
  return createGame({
    deckA: Array(39).fill('DEA-C03'),
    deckB: Array(39).fill('DEA-C03'),
    sovereignA: a,
    sovereignB: b,
    seed: 1234,
    startingPlayer: seat, // the actor is the starting player in both runs
    humanPlayer: 0,
    vsAi: false,
  });
}

function put(s: GameState, player: PlayerId, atk: number, hp: number) {
  const perm = createPermFromId(s, 'TKN-FORGED', player, player, 'effect');
  perm.baseAtk = atk;
  perm.baseHp = hp;
  perm.sick = false;
  perm.exhausted = false;
  return perm;
}

function toAttackWindow(s0: GameState): GameState {
  let s = s0;
  for (let i = 0; i < 4; i++) s = applyAction(s, { t: 'pass' });
  return s;
}

function combat(
  s0: GameState,
  attacks: { uid: number; target: number | 'sovereign' }[],
  blocks: { blockerUid: number; attackerUid: number }[],
): GameState {
  let s = toAttackWindow(s0);
  s = applyAction(s, { t: 'attackers', attacks } as never);
  s = applyAction(s, { t: 'pass' });
  s = applyAction(s, { t: 'pass' });
  if (s.pending?.kind === 'blockers') s = applyAction(s, { t: 'blockers', blocks });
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

function destroyVictim(s: GameState, victim: { uid: number }, by: PlayerId): void {
  const perm = s.battlefield.find((p) => p.uid === victim.uid);
  if (perm) destroyPerm(s, perm, { by });
}

