import { describe, it, expect } from 'vitest';
import { contentErrors, validateRegistryOnce, ALL_CARDS, CHAMPION_CANDIDATES, DOMAINS, EXPANSIONS, TOKEN_CARDS, CARD_MAP, PRIMARY_DOMAINS } from '../registry';
import { colorsOfCard } from '../colors';
import { COLOR_IDS } from '../types';

// ============================================================
// Suite A — content validation: every registered card, Champion,
// domain and expansion is valid. Invalid content fails loudly.
// ============================================================

describe('content validation (suite A)', () => {
  it('registry validation passes with zero errors', () => {
    const errs = contentErrors();
    expect(errs).toEqual([]);
  });

  it('lazy validation does not throw', () => {
    expect(() => validateRegistryOnce()).not.toThrow();
  });

  it('all five primary domains are registered with Champion candidates (any creature qualifies)', () => {
    expect(DOMAINS.length).toBe(6); // 5 primary + neutral
    expect(PRIMARY_DOMAINS.length).toBe(5);
    for (const d of PRIMARY_DOMAINS) {
      const creatures = CHAMPION_CANDIDATES.filter((c) => c.domain === d);
      expect(creatures.length).toBeGreaterThanOrEqual(10);
    }
    // multicolor Champion candidates exist (prismatic avatars)
    expect(CHAMPION_CANDIDATES.filter((c) => (c.colors ?? []).length >= 2).length).toBeGreaterThanOrEqual(7);
  });

  it('all cards belong to a known expansion, core has all current cards', () => {
    for (const c of ALL_CARDS) {
      expect(EXPANSIONS.some((e) => e.id === c.expansion)).toBe(true);
    }
    expect(ALL_CARDS.every((c) => c.expansion === 'core')).toBe(true);
    expect(EXPANSIONS.filter((e) => e.available).length).toBe(1);
  });

  it('announced future expansions are registered but empty (engine-independent)', () => {
    const ids = EXPANSIONS.map((e) => e.id);
    expect(ids).toContain('frostmarch');
    expect(ids).toContain('sunken-coasts');
    expect(ids).toContain('dragonspine');
    expect(ids).toContain('hollow-crown');
  });

  it('tokens are registered but not in the deckbuilding pool', () => {
    expect(TOKEN_CARDS.length).toBe(5);
    for (const t of TOKEN_CARDS) {
      expect(ALL_CARDS.some((c) => c.id === t.id)).toBe(false);
      expect(CARD_MAP[t.id]).toBeTruthy();
    }
  });

  it('Champion ability names are unique per card and data-driven', () => {
    for (const c of CHAMPION_CANDIDATES) {
      const names = (c.activated ?? []).map((ab) => ab.name);
      expect(new Set(names).size).toBe(names.length);
      for (const ab of c.activated ?? []) {
        expect(ab.effects.length).toBeGreaterThan(0);
        expect((ab as { echo?: unknown }).echo).toBeUndefined();
      }
    }
    // every multicolor card declares valid, unique colors
    for (const c of ALL_CARDS) {
      if (c.colors) {
        expect(new Set(c.colors).size).toBe(c.colors.length);
        expect(c.colors.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('the core-set rework retired every legacy card id (old pool is unreachable)', () => {
    // representative ids from the previous card pool must not resolve
    const retired = [
      'WAR-C16', 'WAR-C01', 'WAR-M03', 'WAR-T01', 'WAR-R02', 'WAR-RS04',
      'NAT-C16', 'NAT-C10', 'NAT-T04', 'DEA-C03', 'DEA-C16', 'DEA-T04',
      'AST-C12', 'AST-I01', 'FLM-C19', 'MUL-C01', 'MUL-C07', 'NEU-M01',
    ];
    for (const id of retired) {
      expect(CARD_MAP[id], `${id} was retired and must not exist`).toBeUndefined();
    }
  });

  it('multicolor cards form ten complete two-color pairs (8 cards each)', () => {
    const multicolor = ALL_CARDS.filter((c) => (c.colors ?? []).length >= 2);
    expect(multicolor.length).toBe(80);
    const pairs = new Map<string, number>();
    for (const c of multicolor) {
      const colors = c.colors!;
      expect(colors.length).toBe(2); // no three-color cards in the core set
      expect(new Set(colors).size).toBe(2);
      // the card's domain must be one of its declared colors
      expect(colors.includes(c.domain as never), c.id).toBe(true);
      const key = [...colors].sort().join('+');
      pairs.set(key, (pairs.get(key) ?? 0) + 1);
    }
    expect(pairs.size).toBe(10);
    for (const [pair, n] of pairs) {
      expect(n, pair).toBe(8);
      // every pair combines two distinct registered colors
      const [a, b] = pair.split('+');
      expect((COLOR_IDS as readonly string[]).includes(a)).toBe(true);
      expect((COLOR_IDS as readonly string[]).includes(b)).toBe(true);
    }
  });
});
