import { describe, it, expect } from 'vitest';
import type { CardDef, GameState, PlayerId } from '../types';
import { createGame, applyAction, castTargetRequirement, counterTargetNeeded } from '../engine';
import { createPermFromId, fireSummonedTriggers } from '../effects';
import { eff, getPerm } from '../core';
import { destroyPerm } from '../core';
import { canPlayCardNow } from '../legality';
import { nextRand } from '../rng';
import { ALL_CARDS, CARD_MAP, getCard } from '../registry';
import { resolveStack } from '../../testing/helpers';
import { botAction } from '../../ai/bot';


function game(seed = 11): GameState {
  return createGame({
    deckA: Array(39).fill('VRD-C009'),
    deckB: Array(39).fill('VRD-C009'),
    championA: 'EMB-C021',
    championB: 'UMB-C019',
    seed,
    startingPlayer: 0,
    humanPlayer: 0,
    vsAi: false,
    noMulligan: true,
  });
}

describe('regression tests (suite J)', () => {
  it('BUG-2026-01: UMB-C008 Carrion Scavenger never grew (allyDied + self target resolved to the dying creature)', () => {
    // Root cause: targetPerms mapped the 'self' target kind to the trigger's
    // ctx permUid (the creature that died) instead of the ability source.
    // Fix: 'self' resolves to item.sourceUid; 'event' resolves to the captured uid.
    const s = game();
    const scav = createPermFromId(s, 'UMB-C008', 0, 0, 'effect');
    const fodder = createPermFromId(s, 'TKN-SPIRIT', 0, 0, 'effect');
    destroyPerm(s, fodder, { by: 1 });
    // card triggers resolve through the stack — drain it before asserting
    const resolved = resolveStack(s);
    const after = getPerm(resolved, scav.uid);
    expect(after && eff(resolved, after).atk).toBe(4); // 3 base + 1
  });

  it('BUG-2026-02: EMB-R001 Blood Pact Sigil sacrificed the attacking creature instead of itself', () => {
    const s = game();
    const sigil = createPermFromId(s, 'EMB-R001', 0, 0, 'effect');
    const attacker = createPermFromId(s, 'TKN-FORGED', 0, 0, 'effect');
    attacker.baseAtk = 5;
    const victim = createPermFromId(s, 'TKN-SPIRIT', 1, 1, 'effect');
    destroyPerm(s, victim, { by: 0, inCombat: true, attackerUid: attacker.uid });
    // the anyCombatKill trigger resolves through the stack
    const resolved = resolveStack(s);
    expect(resolved.battlefield.some((p) => p.uid === sigil.uid)).toBe(false); // sigil sacrificed itself
    expect(resolved.battlefield.some((p) => p.uid === attacker.uid)).toBe(true); // attacker untouched
    expect(resolved.players[1].health).toBeLessThan(27); // 2 burn damage from the sigil
  });

  it('BUG-2026-03: legality allowed "playable" targeted cards with no legal target', () => {
    // Root cause: canPlayCardNow did not check target availability.
    // Fix: targeted cards without a valid target are marked unplayable with a reason.
    const s = game();
    s.battlefield = [];
    s.players[0].essence = 10; // afford it — the rejection must come from targets, not resources
    const inst = { uid: 9601, cardId: 'VRD-S005', owner: 0 as PlayerId }; // targeted destroy (attacker ≤ 3)
    s.players[0].hand.push(inst);
    const opt = canPlayCardNow(s, 0, 9601);
    expect(opt.playable).toBe(false);
    expect(opt.reason).toBe('no legal target');
  });

  it('BUG-2026-04: RNG mutation used let instead of const (lint)', () => {
    // Fixed in rng.ts: const t. Verified by lint passing.
    const a = nextRand(42);
    const b = nextRand(42);
    expect(a.value).toBe(b.value);
  });

  it('BUG-2026-05: token identity silently fell back to Spirit for unknown sizes', () => {
    // Fix: token effects carry an explicit token id; legacy stat-mapping remains
    // only as a fallback for pre-existing definitions. All current cards specify tokens.
    let explicit = 0;
    let total = 0;
    for (const def of ALL_CARDS) {
      const scan = (list: unknown[]) => {
        for (const e of list as { t?: string; token?: string }[]) {
          if (e.t === 'token') {
            total++;
            if (e.token) explicit++;
          }
        }
      };
      scan(def.effects ?? []);
      for (const tr of def.triggers ?? []) scan(tr.effects);
      for (const ab of def.activated ?? []) scan(ab.effects);
    }
    expect(total).toBeGreaterThan(0); // the pool does create tokens
    expect(explicit).toBe(total); // every token source pins its identity explicitly
  });

  it('REGRESSION-GUARD: illegal actions still return the identical state object', () => {
    const s = game();
    // playing a card from the wrong window
    const out = applyAction(s, { t: 'attackers', attacks: [] });
    expect(out).toBe(s); // not an attackers window
  });

  it('BUG-2026-06: Ashen Retribution (creature-or-Champion damage) never damaged creature targets', () => {
    // Root cause: targetPerms did not handle the 'chosen-creature-or-champion'
    // kind, so the creature half of the effect resolved to nothing.
    // Fix: added to the resolution switch in effects.ts.
    // (2026-07 rework: 2 damage + "that creature cannot block until Dusk".)
    const s = game();
    const victim = createPermFromId(s, 'TKN-FORGED', 1, 1, 'effect');
    victim.baseAtk = 3;
    victim.baseHp = 5;
    s.players[0].hand.push({ uid: 9701, cardId: 'EMB-S004', owner: 0 });
    s.players[0].essence = 10;
    s.pending = { kind: 'priority', player: 0, prompt: 'Dawn' };
    let out = applyAction(s, { t: 'playCard', cardUid: 9701, targetUids: [victim.uid] });
    out = applyAction(out, { t: 'pass' });
    out = applyAction(out, { t: 'pass' });
    const after = out.battlefield.find((p) => p.uid === victim.uid);
    expect(after && after.markedDamage).toBe(2); // 2 damage marked on the creature
    expect(after && after.buffs.some((b) => b.grantKw.some((k) => k.id === 'cannotBlock'))).toBe(true);
  });

  it('BUG-2026-07: Wildseed Nurturer triggered on its own summon ("another creature" semantics)', () => {
    // Root cause: fireSummonedTriggers fired the allySummoned event including
    // the newly-summoned permanent itself, so an entering Nurturer buffed
    // itself and Heart of the Ancient Forest paid its optional cost on entry.
    // Fix: the new permanent is excluded from its own allySummoned event.
    const s = createGame({
      deckA: Array(39).fill('VRD-C009'),
      deckB: Array(39).fill('VRD-C009'),
      championA: 'VRD-C020',
      championB: 'EMB-C021',
      seed: 11,
      startingPlayer: 0,
      humanPlayer: 0,
      vsAi: false,
      noMulligan: true,
    });
    const nurturer = createPermFromId(s, 'VRD-C004', 0, 0, 'effect');
    fireSummonedTriggers(s, nurturer);
    expect(eff(s, nurturer).hp).toBe(2); // 2 base — NOT self-buffed to 3
  });

  it('BUG-2026-08: plain "chosen" targets never required or used a target when cast', () => {
    // Root cause: the 'chosen' target kind was missing from CHOSEN_FAMILY, so
    // castTargetRequirement returned null for cards whose effects target
    // { kind: 'chosen' } — the spells were castable targetless and did nothing.
    // Fix: 'chosen' added to the chosen-family set. No core-set spell carries a
    // plain 'chosen' effect any more, so the shape is verified with a synthetic
    // card (the original Smite-the-Weak data shape).
    const s = game();
    const victim = createPermFromId(s, 'TKN-FORGED', 1, 1, 'effect');
    const syntheticId = 'TST-CHOSEN-SPELL';
    const synthetic: CardDef = {
      id: syntheticId,
      name: 'Synthetic Smite',
      type: 'intervention',
      domain: 'neutral',
      subtypes: [],
      expansion: 'core',
      essence: 2,
      rarity: 'common',
      text: 'Destroy target creature.',
      effects: [{ t: 'destroy', target: { kind: 'chosen' } }],
    };
    const original = CARD_MAP[syntheticId];
    CARD_MAP[syntheticId] = synthetic;
    try {
      s.players[0].essence = 10;
      s.players[0].hand.push({ uid: 9801, cardId: syntheticId, owner: 0 });
      // cast without a target: must be rejected (exactly one target required)
      const rejected = applyAction(s, { t: 'playCard', cardUid: 9801, targetUids: [] });
      expect(rejected).toBe(s);
      // cast with the target: destroys it
      let out = applyAction(s, { t: 'playCard', cardUid: 9801, targetUids: [victim.uid] });
      out = applyAction(out, { t: 'pass' });
      out = applyAction(out, { t: 'pass' });
      expect(out.battlefield.some((p) => p.uid === victim.uid)).toBe(false);
      // token victims vanish (no Graveyard); assert the engine resolved the
      // targeted cast cleanly
      expect(out.stack.length).toBe(0);
    } finally {
      if (original) CARD_MAP[syntheticId] = original;
      else delete CARD_MAP[syntheticId];
    }
  });

  it('BUG-2026-06 (cont.): NEU-S004 Purge the Profane never destroyed its permanent target', () => {
    // The 'chosen-permanent' kind was also missing from the target resolver,
    // so permanent-targeted destroyPerm effects resolved to nothing.
    const s = game();
    const temple = createPermFromId(s, 'NEU-T001', 1, 1, 'effect');
    s.players[0].essence = 10;
    s.players[0].hand.push({ uid: 9901, cardId: 'NEU-S004', owner: 0 });
    let out = applyAction(s, { t: 'playCard', cardUid: 9901, targetUids: [temple.uid] });
    out = applyAction(out, { t: 'pass' });
    out = applyAction(out, { t: 'pass' });
    expect(out.battlefield.some((p) => p.uid === temple.uid)).toBe(false);
    expect(out.players[1].graveyard.some((c) => c.cardId === 'NEU-T001')).toBe(true);
  });

  it('BUG-2026-09: the bot looped forever on unaffordable Ward surcharges (sim stalls)', () => {
    // Root cause: botPriority ignored wardCostFor when choosing creature plays
    // and removal, proposing forever-rejected actions that stalled simulations.
    // Fix: ward surcharge included in the affordability checks.
    const s = game();
    s.players[0].essence = 4;
    s.players[0].hand = [];
    // Thane of the Last Silence (7 Essence, summoned-destroy targeting) against
    // a Ward 2 Aetherbound Leviathan: unaffordable
    const warded = createPermFromId(s, 'ARC-C015', 1, 1, 'effect'); // Ward 2
    s.players[0].hand.push({ uid: 9951, cardId: 'UMB-C020', owner: 0 });
    s.pending = { kind: 'priority', player: 0, prompt: 'Dawn' };
    const rejected = applyAction(s, { t: 'playCard', cardUid: 9951, targetUids: [warded.uid] });
    expect(rejected).toBe(s); // 7 + 2 > 4: must be rejected
    // the bot must NOT propose this play when it cannot pay the surcharge
    const action = botAction(s);
    expect(action.t !== 'playCard' || action.cardUid !== 9951).toBe(true);
  });

  it('REGRESSION-GUARD: RAD-S007 Judgment of Dawn is an Intervention (attackers only exist during Battle)', () => {
    // Design bug caught during content authoring: a spell that targets an
    // attacking creature could never be legally cast if it were Dawn-only —
    // Interventions are response-speed and castable in every window.
    const def = getCard('RAD-S007');
    expect(def.type).toBe('intervention');
    expect(castTargetRequirement(def)?.kind).toBe('chosen-attacker');
    expect(counterTargetNeeded(def)).toBeNull();
  });
});
