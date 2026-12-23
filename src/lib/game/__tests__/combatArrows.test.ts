import { describe, it, expect } from 'vitest';
import type { CombatState, PlayerId } from '../types';
import { combatArrows } from '../combatArrows';

// ============================================================
// Phase 4 suite — combat arrow resolution (directive §5, §6, §7.4).
// Data-level regression scenarios for the 12 required situations;
// the SVG rendering consumes exactly these descriptors, so correct
// destinations here mean correct arrows in the browser (visual
// verification is covered by the e2e sweep).
// ============================================================

/** Battlefield fixture: uid → controller. */
function field(...entries: [number, PlayerId][]): Map<number, PlayerId> {
  return new Map(entries);
}

const resolve = (
  combat: CombatState | undefined,
  controllers: Map<number, PlayerId>,
  provisional: { blockerUid: number; attackerUid: number }[] = [],
) =>
  combatArrows(
    combat,
    (uid) => controllers.get(uid),
    (uid) => controllers.has(uid),
    provisional,
  );

describe('attack arrow destinations are controller-resolved (§5.1)', () => {
  it('1. human creature attacks the opposing Sovereign → arrow to the AI Sovereign', () => {
    const combat: CombatState = {
      attackers: [{ uid: 10, target: 'sovereign' }],
      blocks: {},
      order: {},
    };
    const arrows = resolve(combat, field([10, 0]));
    expect(arrows).toHaveLength(1);
    expect(arrows[0]).toMatchObject({ fromUid: 10, toUid: 'sovereign', toPlayer: 1, kind: 'attack' });
  });

  it('2. AI creature attacks the human Sovereign → arrow to the HUMAN Sovereign (the old bug)', () => {
    const combat: CombatState = {
      attackers: [{ uid: 20, target: 'sovereign' }],
      blocks: {},
      order: {},
    };
    const arrows = resolve(combat, field([20, 1]));
    expect(arrows).toHaveLength(1);
    // the destination must be resolved from the ATTACKER's controller (1),
    // never from the viewer's seat — this was the Phase 3 bug
    expect(arrows[0]).toMatchObject({ fromUid: 20, toUid: 'sovereign', toPlayer: 0, kind: 'attack' });
  });

  it('3. human creature attacks a Guard → arrow to that specific Guard', () => {
    const combat: CombatState = {
      attackers: [{ uid: 11, target: 31 }],
      blocks: {},
      order: {},
    };
    const arrows = resolve(combat, field([11, 0], [31, 1]));
    expect(arrows).toHaveLength(1);
    expect(arrows[0]).toMatchObject({ fromUid: 11, toUid: 31, kind: 'attack' });
    expect(arrows[0].toPlayer).toBeUndefined(); // creature targets carry no Sovereign destination
  });

  it('4. AI creature attacks a Guard → arrow to that specific Guard', () => {
    const combat: CombatState = {
      attackers: [{ uid: 21, target: 30 }],
      blocks: {},
      order: {},
    };
    const arrows = resolve(combat, field([21, 1], [30, 0]));
    expect(arrows).toHaveLength(1);
    expect(arrows[0]).toMatchObject({ fromUid: 21, toUid: 30, kind: 'attack' });
  });

  it('skips attackers that left the battlefield mid-combat and unattributable controllers', () => {
    const combat: CombatState = {
      attackers: [
        { uid: 10, target: 'sovereign' }, // alive, human
        { uid: 12, target: 'sovereign' }, // dead — no anchor, no arrow
        { uid: 13, target: 30 }, // guard target also gone
      ],
      blocks: {},
      order: {},
    };
    const arrows = resolve(combat, field([10, 0], [13, 0]));
    expect(arrows).toHaveLength(1);
    expect(arrows[0].fromUid).toBe(10);
  });
});

describe('blocker arrows (§6)', () => {
  it('5. human blocker blocks an AI attacker (confirmed) → block arrow blocker → attacker', () => {
    const combat: CombatState = {
      attackers: [{ uid: 20, target: 'sovereign' }],
      blocks: { 40: 20 },
      order: {},
    };
    const arrows = resolve(combat, field([20, 1], [40, 0]));
    expect(arrows).toHaveLength(2); // attack + block
    const block = arrows.find((a) => a.kind === 'block')!;
    expect(block).toMatchObject({ fromUid: 40, toUid: 20, provisional: false });
  });

  it('6. AI blocker blocks a human attacker → block arrow', () => {
    const combat: CombatState = {
      attackers: [{ uid: 10, target: 'sovereign' }],
      blocks: { 41: 10 },
      order: {},
    };
    const arrows = resolve(combat, field([10, 0], [41, 1]));
    const block = arrows.find((a) => a.kind === 'block')!;
    expect(block).toMatchObject({ fromUid: 41, toUid: 10, provisional: false });
  });

  it('7. multiple attackers → one arrow per attacker, each independently resolved', () => {
    const combat: CombatState = {
      attackers: [
        { uid: 10, target: 'sovereign' },
        { uid: 11, target: 'sovereign' },
        { uid: 21, target: 'sovereign' }, // AI attacker (e.g. a stolen creature)
        { uid: 12, target: 42 }, // guard attack
      ],
      blocks: {},
      order: {},
    };
    const arrows = resolve(combat, field([10, 0], [11, 0], [21, 1], [12, 0], [42, 1]));
    const attacks = arrows.filter((a) => a.kind === 'attack');
    expect(attacks).toHaveLength(4);
    expect(attacks.find((a) => a.fromUid === 10)!.toPlayer).toBe(1);
    expect(attacks.find((a) => a.fromUid === 11)!.toPlayer).toBe(1);
    expect(attacks.find((a) => a.fromUid === 21)!.toPlayer).toBe(0); // AI attacker → human Sovereign
    expect(attacks.find((a) => a.fromUid === 12)!.toUid).toBe(42);
  });

  it('8. multiple blockers against different attackers → one block arrow each', () => {
    const combat: CombatState = {
      attackers: [
        { uid: 20, target: 'sovereign' },
        { uid: 21, target: 'sovereign' },
      ],
      blocks: { 40: 20, 41: 21, 42: 20 }, // two blockers on one attacker + one on the other
      order: { 20: [40, 42] },
    };
    const arrows = resolve(combat, field([20, 1], [21, 1], [40, 0], [41, 0], [42, 0]));
    const blocks = arrows.filter((a) => a.kind === 'block');
    expect(blocks).toHaveLength(3);
    expect(blocks.map((b) => b.key).sort()).toEqual(['block:40:20', 'block:41:21', 'block:42:20']);
  });

  it('9. reassignment of a provisional blocker: the previous arrow disappears, the new one appears', () => {
    const combat: CombatState = {
      attackers: [
        { uid: 20, target: 'sovereign' },
        { uid: 21, target: 'sovereign' },
      ],
      blocks: {},
      order: {},
    };
    const bf = field([20, 1], [21, 1], [40, 0]);
    const first = resolve(combat, bf, [{ blockerUid: 40, attackerUid: 20 }]);
    expect(first.filter((a) => a.kind === 'block')).toHaveLength(1);
    expect(first.find((a) => a.kind === 'block')!.toUid).toBe(20);
    const reassigned = resolve(combat, bf, [{ blockerUid: 40, attackerUid: 21 }]);
    const blocks = reassigned.filter((a) => a.kind === 'block');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].toUid).toBe(21);
    expect(blocks[0].provisional).toBe(true);
  });

  it('10. removal of a provisional assignment: the corresponding arrow disappears', () => {
    const combat: CombatState = {
      attackers: [{ uid: 20, target: 'sovereign' }],
      blocks: {},
      order: {},
    };
    const bf = field([20, 1], [40, 0]);
    const withArrow = resolve(combat, bf, [{ blockerUid: 40, attackerUid: 20 }]);
    expect(withArrow.some((a) => a.kind === 'block')).toBe(true);
    const cleared = resolve(combat, bf, []);
    expect(cleared.some((a) => a.kind === 'block')).toBe(false);
  });

  it('11. confirmed combat: provisional arrows deduplicate against confirmed ones (no doubles)', () => {
    const combat: CombatState = {
      attackers: [{ uid: 20, target: 'sovereign' }],
      blocks: { 40: 20 },
      order: {},
    };
    // the UI clears provisional state on confirm, but the overlay must stay
    // correct even if a stale provisional pair is still present
    const arrows = resolve(combat, field([20, 1], [40, 0]), [{ blockerUid: 40, attackerUid: 20 }]);
    const blocks = arrows.filter((a) => a.kind === 'block');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].provisional).toBe(false);
  });

  it('12. combat completion (combat undefined) → all combat arrows disappear', () => {
    expect(resolve(undefined, field([10, 0], [40, 1]), [{ blockerUid: 40, attackerUid: 10 }])).toEqual([]);
  });

  it('provisional arrows are skipped for removed or non-existent creatures (§6.4)', () => {
    const combat: CombatState = {
      attackers: [{ uid: 20, target: 'sovereign' }],
      blocks: {},
      order: {},
    };
    // blocker 40 was removed from the battlefield mid-assignment
    const arrows = resolve(combat, field([20, 1]), [{ blockerUid: 40, attackerUid: 20 }]);
    expect(arrows.filter((a) => a.kind === 'block')).toHaveLength(0);
    // attacker 20 is gone → nothing to block
    const arrows2 = resolve(combat, field([40, 0]), [{ blockerUid: 40, attackerUid: 20 }]);
    expect(arrows2.filter((a) => a.kind === 'block')).toHaveLength(0);
  });

  it('keys are stable and unique across attack + block arrows', () => {
    const combat: CombatState = {
      attackers: [
        { uid: 10, target: 'sovereign' },
        { uid: 11, target: 31 },
      ],
      blocks: { 30: 10 },
      order: {},
    };
    const arrows = resolve(combat, field([10, 0], [11, 0], [30, 1], [31, 1]));
    const keys = arrows.map((a) => a.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toContain('attack:10:sov');
    expect(keys).toContain('attack:11:31');
    expect(keys).toContain('block:30:10');
  });
});
