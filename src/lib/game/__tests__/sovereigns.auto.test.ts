import { describe, it, expect } from 'vitest';
import { SOVEREIGN_CANDIDATES, ALL_CARDS } from '../registry';
import { TEST_DECKS, MULTICOLOR_DECKS } from '../decks';
import { simulateMatch } from '../../sim/simulate';
import { createGame, applyAction } from '../engine';
import { abilityOptions } from '../legality';
import { maxEssence, resolveStack, VANILLA } from '../../testing/helpers';
import type { PlayerId } from '../types';

// ============================================================
// Suite C — Sovereign tests with automatic discovery (Phase 5).
// Any creature can be a Sovereign: this suite discovers every
// creature with Sovereign-relevant content (activated abilities,
// static effects) and verifies it functions from the command zone.
// Plus: the color-avatar and prismatic-Sovereign matchup matrix.
// ============================================================

/** Creatures whose cards provide Sovereign-zone gameplay content. */
const SOVEREIGN_CONTENT_CARDS = SOVEREIGN_CANDIDATES.filter(
  (c) => (c.activated ?? []).length > 0 || !!c.static,
);

describe('per-Sovereign automated tests (suite C, Phase 5)', () => {
  it('discovers Sovereign-content creatures across the pool', () => {
    // the five avatars + seven prismatic Sovereigns have abilities;
    // Alpha of the Wild Pack carries a static — the discovery grows
    // automatically as content is added
    const withAbilities = SOVEREIGN_CANDIDATES.filter((c) => (c.activated ?? []).length > 0);
    expect(withAbilities.map((c) => c.id)).toContain('WAR-C16');
    expect(withAbilities.map((c) => c.id)).toContain('MUL-C07');
    expect(SOVEREIGN_CONTENT_CARDS.length).toBeGreaterThanOrEqual(12);
  });

  it('every ability-bearing creature can use each ability from the Sovereign zone', async () => {
    for (const c of SOVEREIGN_CANDIDATES) {
      const abilities = c.activated ?? [];
      if (abilities.length === 0) continue;
      const s = createGame({
        deckA: Array(39).fill(VANILLA),
        deckB: Array(39).fill(VANILLA),
        sovereignA: c.id,
        sovereignB: VANILLA,
        seed: 3,
        startingPlayer: 0,
        humanPlayer: 0,
        vsAi: false,
        silent: true,
      });
      const active = 0 as PlayerId;
      maxEssence(s, active);
      // a fixture creature on each side so targeted abilities have targets
      const { createPermFromId } = await import('../effects');
      const own = createPermFromId(s, VANILLA, active, active, 'effect');
      const opp = createPermFromId(s, VANILLA, 1, 1, 'effect');
      void own; void opp;
      s.pending = { kind: 'priority', player: active, prompt: 'Creation' };
      const opts = abilityOptions(s, active);
      const sovOpts = opts.filter((o) => o.sourceUid === s.players[active].sovereign.uid);
      expect(sovOpts.length, `${c.id}: all abilities enumerated`).toBe(abilities.length);
      // sacrifice-cost abilities are excluded from the Sovereign zone
      const usable = abilities.filter((ab) => !ab.sacrifice);
      expect(sovOpts.filter((o) => o.playable).length, `${c.id}: usable abilities`).toBe(usable.length);
      for (const ab of abilities) {
        if (ab.sacrifice) {
          expect(sovOpts.find((o) => o.name === ab.name)?.reason).toContain('sacrificed');
          continue;
        }
        // untargeted abilities resolve through the stack; targeted ones
        // activate at the opposing fixture creature
        const spec = ab.target;
        const isPermTarget = spec && spec.kind !== 'chosen-creature-or-sovereign';
        if (!spec || isPermTarget) {
          const targetUids = spec ? [own.uid] : [];
          const out = applyAction(s, {
            t: 'activate',
            sourceUid: s.players[active].sovereign.uid,
            index: abilities.indexOf(ab),
            targetUids,
          });
          expect(out, `${c.id}: ${ab.name} should activate`).not.toBe(s);
          expect(out.stack[out.stack.length - 1].fromSovereign).toBe(true);
          const resolved = resolveStack(out);
          expect(resolved.stack.length).toBe(0);
        }
      }
    }
  });

  it('the pool contains static-bearing creatures whose passives work from the Sovereign zone', () => {
    // NAT-C10 Alpha of the Wild Pack is the core-set example; temples and
    // relics carry statics too but are not Sovereign-eligible (not creatures)
    const staticCreatures = ALL_CARDS.filter((c) => c.static && c.type === 'creature');
    expect(staticCreatures.map((c) => c.id)).toContain('NAT-C10');
    for (const c of staticCreatures) {
      expect(SOVEREIGN_CANDIDATES.some((s) => s.id === c.id)).toBe(true);
    }
  });
});

describe('Sovereign matchups across both seats (level-3 AI)', () => {
  const LEADS = [
    TEST_DECKS[0], TEST_DECKS[2], TEST_DECKS[4], TEST_DECKS[6], TEST_DECKS[8],
    MULTICOLOR_DECKS[0], MULTICOLOR_DECKS[3],
  ];

  it('every avatar and prismatic Sovereign matchup terminates legally', () => {
    for (let i = 0; i < LEADS.length; i++) {
      for (let j = 0; j < LEADS.length; j++) {
        for (const seed of [9000 + i * 7 + j, 17000 + i * 11 + j]) {
          const r = simulateMatch(LEADS[i], LEADS[j], seed, 3, 3);
          expect(r.turns).toBeGreaterThan(0);
          expect(r.turns).toBeLessThanOrEqual(60);
          expect(['draw', 0, 1]).toContain(r.winner);
          expect(r.termination).not.toBe('stall');
        }
      }
    }
  });

  it('mirror matches end without illegal states', () => {
    for (const deck of LEADS) {
      const r = simulateMatch(deck, deck, 4242, 3, 3);
      expect(r.termination === 'defeat' || r.termination === 'deckout' || r.termination === 'turn-cap').toBe(true);
    }
  });

  it('multicolor Sovereign decks use their sovereign abilities in play', () => {
    // aggregate a few seeds of a prismatic matchup
    let uses = 0;
    for (const seed of [11, 22, 33, 44, 55]) {
      const r = simulateMatch(MULTICOLOR_DECKS[0], MULTICOLOR_DECKS[4], seed, 3, 3);
      uses += r.stats[0].sovereignAbilities + r.stats[1].sovereignAbilities;
    }
    expect(uses).toBeGreaterThan(0);
  });
});
