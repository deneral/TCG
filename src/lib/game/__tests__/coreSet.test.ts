import { describe, it, expect } from 'vitest';
import { ALL_CARDS, CARD_MAP, TOKEN_CARDS, CHAMPION_CANDIDATES, DOMAINS, TYPE_LABEL, contentErrors, validateRegistryOnce } from '../registry';
import { PRIMARY_DOMAINS } from '../registry';
import { colorsOfCard } from '../colors';
import type { CardType, ColorId } from '../types';

// ============================================================
// The Five Realms core set — structural acceptance criteria.
//
// 1. exactly 300 collectible cards
// 2. 40 mono-domain cards per domain
// 3. exactly 80 multicolor cards
// 4. exactly 20 neutral cards
// 5. eight cards per two-domain pair, ten pairs, no three-color
// 6. no Relics, no Miracles — only the four card types
// 7. every card individually verified (cards.auto harness)
// 8. deck construction + Champion selection (decks test suite)
// 9. the new terminology everywhere it is player-facing
// ============================================================

const PAIRS: [ColorId, ColorId][] = [
  ['ember', 'verdant'],
  ['ember', 'umbral'],
  ['ember', 'arcane'],
  ['ember', 'radiant'],
  ['verdant', 'umbral'],
  ['verdant', 'arcane'],
  ['verdant', 'radiant'],
  ['umbral', 'arcane'],
  ['umbral', 'radiant'],
  ['arcane', 'radiant'],
];

function key(p: [ColorId, ColorId]) {
  return [...p].sort().join('+');
}

describe('core set structure', () => {
  it('contains exactly 300 collectible cards', () => {
    expect(ALL_CARDS.length).toBe(300);
  });

  it('every card id is unique and resolves', () => {
    const ids = ALL_CARDS.map((c) => c.id);
    expect(new Set(ids).size).toBe(300);
    for (const id of ids) expect(CARD_MAP[id]).toBeDefined();
  });

  it('every card name is unique', () => {
    const names = ALL_CARDS.map((c) => c.name);
    expect(new Set(names).size).toBe(300);
  });

  it('each domain has exactly 40 mono-domain cards', () => {
    for (const d of PRIMARY_DOMAINS) {
      const mono = ALL_CARDS.filter(
        (c) => c.domain === d && (c.colors ?? []).length < 2,
      );
      expect(mono.length, d).toBe(40);
    }
  });

  it('has exactly 80 multicolor and 20 neutral cards', () => {
    const multi = ALL_CARDS.filter((c) => (c.colors ?? []).length >= 2);
    const neutral = ALL_CARDS.filter((c) => c.domain === 'neutral');
    expect(multi.length).toBe(80);
    expect(neutral.length).toBe(20);
  });

  it('all ten pairs have exactly eight cards, none with three colors', () => {
    for (const p of PAIRS) {
      const cards = ALL_CARDS.filter((c) => {
        const colors = c.colors ?? [];
        return colors.length === 2 && key(p) === [...colors].sort().join('+');
      });
      expect(cards.length, key(p)).toBe(8);
    }
    const threePlus = ALL_CARDS.filter((c) => (c.colors ?? []).length > 2);
    expect(threePlus).toEqual([]);
  });

  it('has only the four collectible card types', () => {
    expect(Object.keys(TYPE_LABEL).sort()).toEqual(['creature', 'intervention', 'rite', 'temple'].sort());
    for (const c of ALL_CARDS) {
      expect(['creature', 'temple', 'intervention', 'rite']).toContain(c.type);
    }
  });

  it('multicolor cards declare their domain as one of their colors', () => {
    for (const c of ALL_CARDS) {
      const colors = c.colors ?? [];
      if (colors.length >= 2) {
        expect(colors).toContain(c.domain as ColorId);
      }
    }
  });

  it('every domain has creature Champions to choose from', () => {
    for (const d of PRIMARY_DOMAINS) {
      const creatures = ALL_CARDS.filter((c) => c.domain === d && c.type === 'creature');
      expect(creatures.length, d).toBeGreaterThanOrEqual(10);
    }
    expect(CHAMPION_CANDIDATES.length).toBe(ALL_CARDS.filter((c) => c.type === 'creature').length);
  });

  it('tokens are colorless, free and non-collectible', () => {
    for (const t of TOKEN_CARDS) {
      expect(t.essence).toBe(0);
      expect(ALL_CARDS.some((c) => c.id === t.id)).toBe(false);
    }
  });

  it('content validation reports zero errors', () => {
    expect(contentErrors()).toEqual([]);
    expect(() => validateRegistryOnce()).not.toThrow();
  });

  it('keeps a sane Essence curve (no card above 8, few above 6)', () => {
    for (const c of ALL_CARDS) expect(c.essence).toBeLessThanOrEqual(8);
    const huge = ALL_CARDS.filter((c) => c.essence > 6);
    expect(huge.length).toBeLessThan(60);
  });

  it('all five domain colors remain represented by the domain registry', () => {
    const sigils = new Set(DOMAINS.map((d) => d.sigil));
    expect([...sigils].sort()).toEqual(['arcane', 'ember', 'neutral', 'radiant', 'umbral', 'verdant'].sort());
  });
});

describe('terminology (the new names, everywhere)', () => {
  const banned = /\b(Miracle|Relic|Sovereign|Ritual|Creation)\b|\bdiscard pile\b/i;

  it('card rules text uses the new terminology only', () => {
    for (const c of ALL_CARDS) {
      expect(c.text, `${c.id} "${c.text}"`).not.toMatch(banned);
    }
  });

  it('card names use the new terminology only', () => {
    for (const c of ALL_CARDS) {
      expect(c.name, c.id).not.toMatch(banned);
    }
  });

  it('type and domain labels use the new terminology', () => {
    expect(TYPE_LABEL.intervention).toBe('Intervention');
    expect(TYPE_LABEL.rite).toBe('Rite');
    for (const d of DOMAINS) {
      expect(d.name, d.id).not.toMatch(banned);
    }
  });

  it('domain ids are the new five names', () => {
    expect(PRIMARY_DOMAINS.sort()).toEqual(['arcane', 'ember', 'radiant', 'umbral', 'verdant']);
  });

  it('the colors keep their identities (color names follow the domains)', () => {
    for (const c of ALL_CARDS) {
      const colors = colorsOfCard(c);
      for (const col of colors) {
        expect(['ember', 'verdant', 'umbral', 'arcane', 'radiant']).toContain(col);
      }
    }
  });
});
