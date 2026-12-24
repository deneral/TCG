import type { BattleState, PlayerId } from './types';
import { other } from './core';

// ============================================================
// Battle arrow resolution — pure data-level logic.
// Normalizes the authoritative battle assignments (plus the human
// player's provisional blocker assignments) into arrow descriptors
// the BattleOverlay renders. Destinations are resolved from the
// ACTUAL controller of each attacking creature — never from screen
// position or the viewer's seat. Shared by the UI and the data-level
// regression tests.
// ============================================================

export interface BattleArrow {
  key: string;
  fromUid: number;
  toUid: number | 'champion';
  /** resolved Champion seat when toUid === 'champion' */
  toPlayer?: PlayerId;
  kind: 'attack' | 'block';
  /** provisional arrows come from the UI's pending assignments, not the game state */
  provisional: boolean;
}

export interface BlockPair {
  blockerUid: number;
  attackerUid: number;
}

export function battleArrows(
  battle: BattleState | undefined,
  /** controller of a battlefield uid (undefined when the perm is gone) */
  controllerOf: (uid: number) => PlayerId | undefined,
  /** whether a uid is still on the battlefield */
  permExists: (uid: number) => boolean,
  provisionalBlocks: BlockPair[] = [],
): BattleArrow[] {
  const out: BattleArrow[] = [];
  const seen = new Set<string>();
  const push = (a: BattleArrow) => {
    if (seen.has(a.key)) return;
    seen.add(a.key);
    out.push(a);
  };

  if (battle) {
    // attack arrows: attacker → its actual assigned target
    for (const atk of battle.attackers) {
      if (!permExists(atk.uid)) continue; // creature left the battlefield mid-battle
      if (atk.target === 'champion') {
        // the attacked Champion is the one OPPOSITE the attacker's controller —
        // never inferred from the viewer's seat or screen position
        const controller = controllerOf(atk.uid);
        if (controller === undefined) continue;
        push({
          key: `attack:${atk.uid}:champ`,
          fromUid: atk.uid,
          toUid: 'champion',
          toPlayer: other(controller),
          kind: 'attack',
          provisional: false,
        });
      } else {
        // direct attack on a Guard creature: that specific Guard
        if (!permExists(atk.target)) continue;
        push({
          key: `attack:${atk.uid}:${atk.target}`,
          fromUid: atk.uid,
          toUid: atk.target,
          kind: 'attack',
          provisional: false,
        });
      }
    }
    // confirmed blocker arrows: blocker → attacker
    for (const [blockerUid, attackerUid] of Object.entries(battle.blocks)) {
      const b = Number(blockerUid);
      if (!permExists(b) || !permExists(attackerUid)) continue;
      push({
        key: `block:${b}:${attackerUid}`,
        fromUid: b,
        toUid: attackerUid,
        kind: 'block',
        provisional: false,
      });
    }
  }

  // provisional blocker assignments (UI-only; never mutate game state to draw them).
  // Skip pairs already confirmed so the confirm transition never duplicates arrows.
  // When battle has ended there are no battle arrows at all — provisional ones included.
  if (battle) {
    for (const { blockerUid, attackerUid } of provisionalBlocks) {
      if (!permExists(blockerUid) || !permExists(attackerUid)) continue; // cancelled / removed creatures
      const key = `block:${blockerUid}:${attackerUid}`;
      if (seen.has(key)) continue;
      push({ key, fromUid: blockerUid, toUid: attackerUid, kind: 'block', provisional: true });
    }
  }

  return out;
}
