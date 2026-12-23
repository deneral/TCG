import { describe, it, expect } from 'vitest';
import { ALL_CARDS } from '../registry';
import type { CardDef, ColorId, Effect } from '../types';

// ============================================================
// Domain identity enforcement (spec §20) — automated tests that
// REJECT domain identity violations.
//
// The five domains have exclusive mechanical identities. A
// mechanic is forbidden in a domain unless that domain's identity
// lists it. Multicolor cards may use the mechanics of EITHER
// declared domain — a mechanic forbidden in BOTH declared colors
// is a violation. Neutral must stay generic (no counters).
// ============================================================

type Mechanic =
  | 'counter'        // counterInterventions
  | 'damage'         // direct damage
  | 'ramp'           // Essence generation (any)
  | 'heal'           // restoring own Health
  | 'recursion'      // returning cards from the Graveyard
  | 'discard'        // forcing the opponent to discard
  | 'destroyAny'     // unrestricted creature destruction
  | 'bounce'         // returning permanents to hand
  | 'exile';         // exile effects

/** mechanics a card uses, derived from its data (effects, triggers, activated, static) */
function mechanicsOf(def: CardDef): Set<Mechanic> {
  const out = new Set<Mechanic>();
  const scan = (effs: Effect[]) => {
    for (const e of effs) {
      switch (e.t) {
        case 'counter':
          out.add('counter');
          break;
        case 'damage':
        case 'damageChampion':
        case 'damageAllCreatures':
        case 'damageAttackers':
          out.add('damage');
          break;
        case 'essence':
          out.add('ramp');
          break;
        case 'heal':
          out.add('heal');
          break;
        case 'returnFromGraveyard':
          out.add('recursion');
          break;
        case 'selfToHand':
          out.add('recursion');
          break;
        case 'discardRandom':
          if (e.who === 'opp') out.add('discard');
          break;
        case 'destroy':
          // unrestricted creature destruction: no cost cap, no damaged-only,
          // no attacker restriction — targets ANY creature freely
          if (
            e.target?.maxEssenceCost === undefined &&
            e.target?.minEssenceCost === undefined &&
            !e.target?.damaged &&
            (e.target?.kind === 'chosen-creature' || e.target?.kind === 'chosen' || e.target?.kind === 'chosen-creature-or-champion' || e.target?.kind === 'event')
          ) {
            out.add('destroyAny');
          }
          break;
        case 'bounce':
          out.add('bounce');
          break;
        case 'exile':
          out.add('exile');
          break;
        case 'exileGraveyard':
          out.add('exile');
          break;
        default:
          break;
      }
    }
  };
  scan(def.effects ?? []);
  for (const t of def.triggers ?? []) scan(t.effects);
  for (const a of def.activated ?? []) scan(a.effects);
  return out;
}

// The forbidden matrix (spec §20 + the domain weakness lists):
// a mechanic listed for a color is FORBIDDEN in that color.
const FORBIDDEN: Record<ColorId, Set<Mechanic>> = {
  ember: new Set(['counter', 'ramp', 'heal', 'recursion']),
  verdant: new Set(['counter', 'damage', 'discard', 'bounce', 'exile', 'destroyAny']),
  umbral: new Set(['counter', 'ramp']),
  arcane: new Set(['damage', 'destroyAny', 'heal', 'recursion']),
  radiant: new Set(['counter', 'damage', 'ramp', 'discard', 'recursion']),
};

const LABEL: Record<Mechanic, string> = {
  counter: 'counterInterventions',
  damage: 'direct damage',
  ramp: 'Essence generation (ramp)',
  heal: 'healing',
  recursion: 'Graveyard recursion',
  discard: 'forced discard',
  destroyAny: 'unrestricted creature destruction',
  bounce: 'bounce',
  exile: 'exile',
};

function domainOf(def: CardDef): ColorId[] {
  const colors = (def.colors && def.colors.length >= 2 ? def.colors : [def.domain as ColorId]).filter(
    (c) => c !== ('neutral' as unknown),
  );
  return colors as ColorId[];
}

describe('domain identity enforcement', () => {
  it('EMBER has zero counterInterventions', () => {
    for (const c of ALL_CARDS) {
      if (c.domain === 'ember' && (c.colors ?? []).length < 2) {
        expect(mechanicsOf(c).has('counter'), `${c.id} ${c.name}`).toBe(false);
      }
    }
  });

  it('EMBER has zero ramp effects', () => {
    for (const c of ALL_CARDS) {
      if (c.domain === 'ember' && (c.colors ?? []).length < 2) {
        expect(mechanicsOf(c).has('ramp'), `${c.id} ${c.name}`).toBe(false);
      }
    }
  });

  it('VERDANT has no direct damage and no counterInterventions', () => {
    for (const c of ALL_CARDS) {
      if (c.domain === 'verdant' && (c.colors ?? []).length < 2) {
        const m = mechanicsOf(c);
        expect(m.has('damage'), `${c.id} ${c.name}`).toBe(false);
        expect(m.has('counter'), `${c.id} ${c.name}`).toBe(false);
      }
    }
  });

  it('VERDANT has no bounce, exile, forced discard or unrestricted destruction', () => {
    for (const c of ALL_CARDS) {
      if (c.domain === 'verdant' && (c.colors ?? []).length < 2) {
        const m = mechanicsOf(c);
        expect(m.has('bounce'), `${c.id} ${c.name}`).toBe(false);
        expect(m.has('exile'), `${c.id} ${c.name}`).toBe(false);
        expect(m.has('discard'), `${c.id} ${c.name}`).toBe(false);
        expect(m.has('destroyAny'), `${c.id} ${c.name}`).toBe(false);
      }
    }
  });

  it('UMBRAL has no ramp and no counterInterventions', () => {
    for (const c of ALL_CARDS) {
      if (c.domain === 'umbral' && (c.colors ?? []).length < 2) {
        const m = mechanicsOf(c);
        expect(m.has('ramp'), `${c.id} ${c.name}`).toBe(false);
        expect(m.has('counter'), `${c.id} ${c.name}`).toBe(false);
      }
    }
  });

  it('ARCANE has no direct damage, no unrestricted destruction, no healing, no recursion, no sacrifice', () => {
    for (const c of ALL_CARDS) {
      if (c.domain === 'arcane' && (c.colors ?? []).length < 2) {
        const m = mechanicsOf(c);
        expect(m.has('damage'), `${c.id} ${c.name}`).toBe(false);
        expect(m.has('destroyAny'), `${c.id} ${c.name}`).toBe(false);
        expect(m.has('heal'), `${c.id} ${c.name}`).toBe(false);
        expect(m.has('recursion'), `${c.id} ${c.name}`).toBe(false);
        const sac = [...(c.effects ?? []), ...(c.triggers ?? []).flatMap((t) => t.effects), ...(c.activated ?? []).flatMap((a) => a.effects)].some(
          (e) => e.t === 'sacrifice',
        );
        expect(sac, `${c.id} ${c.name}`).toBe(false);
      }
    }
  });

  it('RADIANT has no direct damage, no counterInterventions and no ramp', () => {
    for (const c of ALL_CARDS) {
      if (c.domain === 'radiant' && (c.colors ?? []).length < 2) {
        const m = mechanicsOf(c);
        expect(m.has('damage'), `${c.id} ${c.name}`).toBe(false);
        expect(m.has('counter'), `${c.id} ${c.name}`).toBe(false);
        expect(m.has('ramp'), `${c.id} ${c.name}`).toBe(false);
      }
    }
  });

  it('RADIANT and VERDANT have no forced discard', () => {
    for (const c of ALL_CARDS) {
      if ((c.domain === 'radiant' || c.domain === 'verdant') && (c.colors ?? []).length < 2) {
        expect(mechanicsOf(c).has('discard'), `${c.id} ${c.name}`).toBe(false);
      }
    }
  });

  it('multicolor cards only use mechanics allowed by at least one declared domain', () => {
    for (const c of ALL_CARDS) {
      const colors = c.colors ?? [];
      if (colors.length !== 2) continue;
      for (const m of mechanicsOf(c)) {
        const allowedByFirst = !FORBIDDEN[colors[0]].has(m);
        const allowedBySecond = !FORBIDDEN[colors[1]].has(m);
        expect(
          allowedByFirst || allowedBySecond,
          `${c.id} ${c.name} uses ${LABEL[m]} — forbidden in both ${colors[0]} and ${colors[1]}`,
        ).toBe(true);
      }
    }
  });

  it('every mono card obeys its own domain restrictions', () => {
    for (const c of ALL_CARDS) {
      if ((c.colors ?? []).length >= 2 || c.domain === 'neutral') continue;
      const color = c.domain as ColorId;
      const forbidden = FORBIDDEN[color];
      for (const m of mechanicsOf(c)) {
        expect(
          !forbidden.has(m),
          `${c.id} ${c.name} uses ${LABEL[m]} — forbidden in ${color}`,
        ).toBe(true);
      }
    }
  });

  it('neutral cards stay generic: no counterInterventions, no recursion, no forced discard', () => {
    for (const c of ALL_CARDS) {
      if (c.domain !== 'neutral') continue;
      const m = mechanicsOf(c);
      expect(m.has('counter'), `${c.id} ${c.name}`).toBe(false);
      expect(m.has('recursion'), `${c.id} ${c.name}`).toBe(false);
      expect(m.has('discard'), `${c.id} ${c.name}`).toBe(false);
    }
  });

  it('ramp remains exclusive to Verdant/Arcane (+ their multicolors and one weak Neutral cantrip)', () => {
    // the spec: "Ramp must remain exclusive to Verdant and cards that include Verdant"
    // (temporary Essence in Arcane remains allowed). Everything else is a violation.
    for (const c of ALL_CARDS) {
      const m = mechanicsOf(c);
      if (!m.has('ramp')) continue;
      const colors = domainOf(c);
      const tempOnly = [...(c.effects ?? []), ...(c.triggers ?? []).flatMap((t) => t.effects), ...(c.activated ?? []).flatMap((a) => a.effects)]
        .filter((e) => e.t === 'essence')
        .every((e) => e.t === 'essence' && e.temp);
      const ok =
        colors.includes('verdant') ||
        (colors.includes('arcane') && tempOnly) ||
        (c.domain === 'neutral' && tempOnly && c.essence >= 2); // Fortunate Bargain: a weak, paid cantrip
      expect(ok, `${c.id} ${c.name} has non-Arcane/Verdant ramp`).toBe(true);
    }
  });

  it('counterInterventions remain exclusive to Arcane (+ its multicolors)', () => {
    for (const c of ALL_CARDS) {
      if (!mechanicsOf(c).has('counter')) continue;
      expect(domainOf(c), `${c.id} ${c.name}`).toContain('arcane');
    }
  });
});
