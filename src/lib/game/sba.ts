import type { Effect, GameState, Perm, StackItem } from './types';
import { eff, getPerm, destroyPerm, checkDefeat, log } from './core';
import { getCard } from './registry';
import { runEffects } from './effects';

// ============================================================
// State-based actions (spec §37):
// 1. lethal damage  2. non-positive health  3. legendary uniqueness
// 4. illegal attachments  5. defeat checks  6. ritual completions
// Repeats until stable. New triggered abilities are queued on the Stack.
// ============================================================

export function runSBA(s: GameState): void {
  let changed = true;
  let guard = 0;
  while (changed && guard++ < 100) {
    changed = false;

    // 1 & 2: creatures with lethal damage, non-positive health or Deathtouch
    for (const perm of [...s.battlefield]) {
      if (perm.type !== 'creature') continue;
      if (!s.battlefield.includes(perm)) continue;
      const e = eff(s, perm);
      if (perm.markedDamage >= e.hp || e.hp <= 0 || (perm.deathTouched && perm.markedDamage > 0)) {
        const cause = {
          by: perm.lastDamager,
          inCombat: perm.lastDamageCombat ?? false,
          attackerUid: perm.lastCombatSource,
        };
        perm.markedDamage = 0;
        destroyPerm(s, perm, cause);
        changed = true;
      }
    }

    // 4: equipment pointing at a creature that left the battlefield
    for (const equip of s.battlefield) {
      if (equip.equipment && equip.attachedTo !== undefined) {
        if (!getPerm(s, equip.attachedTo)) {
          equip.attachedTo = undefined;
          changed = true;
        }
      }
    }

    // 6: rituals that completed
    for (const perm of [...s.battlefield]) {
      if (!s.battlefield.includes(perm)) continue;
      const def = getCard(perm.cardId);
      const r = def.ritual;
      if (!r) continue;
      if (r.autoSac && perm.counters === 0) {
        runRitualFinal(s, perm, r.final ?? []);
        destroyPerm(s, perm, { by: perm.controller, sacrifice: true });
        changed = true;
      } else if (r.threshold && perm.counters >= r.threshold) {
        runRitualFinal(s, perm, r.final ?? []);
        destroyPerm(s, perm, { by: perm.controller, sacrifice: true });
        changed = true;
      }
    }

    // 3: legendary uniqueness (keep the first, discard the newcomer)
    const seen = new Set<string>();
    for (const perm of [...s.battlefield]) {
      const def = getCard(perm.cardId);
      if (!def.legendary) continue;
      const key = `${perm.controller}:${def.id}`;
      if (seen.has(key)) {
        log(s, `Legendary rule: the second ${def.name} is discarded.`, 'effect', perm.controller);
        s.battlefield = s.battlefield.filter((p) => p.uid !== perm.uid);
        s.players[perm.owner].discard.push({ uid: perm.uid, cardId: perm.cardId, owner: perm.owner });
        changed = true;
      } else {
        seen.add(key);
      }
    }

    // 5: defeat conditions
    checkDefeat(s);
  }
}

function runRitualFinal(s: GameState, perm: Perm, effects: Effect[]): void {
  if (effects.length === 0) return;
  const def = getCard(perm.cardId);
  log(s, `${def.name} completes: ${def.ritual?.finalText ?? ''}`, 'effect', perm.controller);
  const item: StackItem = {
    uid: -1,
    kind: 'trigger',
    name: `${def.name} completes`,
    controller: perm.controller,
    cardId: perm.cardId,
    sourceUid: perm.uid,
    targetUids: [],
    effects,
  };
  runEffects(s, item, perm.controller);
}
