import { describe, it, expect } from 'vitest';
import { contentErrors, validateRegistryOnce, ALL_CARDS, SOVEREIGN_CANDIDATES, DOMAINS, EXPANSIONS, TOKEN_CARDS, CARD_MAP, PRIMARY_DOMAINS } from '../registry';

// ============================================================
// Suite A — content validation: every registered card, Sovereign,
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

  it('all five primary domains are registered with Sovereign candidates (Phase 5)', () => {
    expect(DOMAINS.length).toBe(6); // 5 primary + neutral
    expect(PRIMARY_DOMAINS.length).toBe(5);
    for (const d of PRIMARY_DOMAINS) {
      const creatures = SOVEREIGN_CANDIDATES.filter((c) => c.domain === d);
      expect(creatures.length).toBeGreaterThanOrEqual(10);
    }
    // multicolor Sovereign candidates exist (Phase 5 prismatic cards)
    expect(SOVEREIGN_CANDIDATES.filter((c) => (c.colors ?? []).length >= 2).length).toBeGreaterThanOrEqual(7);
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
    expect(ids).toContain('hollowgreen');
    expect(ids).toContain('drowned');
    expect(ids).toContain('iron-dominion');
    expect(ids).toContain('astral-expanse');
  });

  it('tokens are registered but not in the deckbuilding pool', () => {
    expect(TOKEN_CARDS.length).toBe(4);
    for (const t of TOKEN_CARDS) {
      expect(ALL_CARDS.some((c) => c.id === t.id)).toBe(false);
      expect(CARD_MAP[t.id]).toBeTruthy();
    }
  });

  it('Sovereign ability names are unique per card and data-driven (Phase 5)', () => {
    for (const c of SOVEREIGN_CANDIDATES) {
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

  it('the domain-migrated cards live in their new domains', () => {
    // Migration map from docs/REWORK_AUDIT.md: cards moved to the Radiant
    // Order keep their stable ids; cards moved to the Astral Conclave were
    // re-themed and re-identified (old ids retired, documented).
    const sameIdMigrations: [string, string][] = [
      ['WAR-M04', 'radiant'], // Benediction (was Second Wind)
      ['WAR-I01', 'radiant'], // Aegis of Light (was Shield of Faith)
      ['WAR-C11', 'radiant'], // Dawnguard Paladin (was Bloodsworn Paladin)
      ['NAT-M05', 'radiant'], // Wellspring of Dawn
      ['NAT-C09', 'radiant'], // Luminous Warden (was Spirit of Renewal)
      ['NAT-C03', 'radiant'], // Bulwark of Thorns (was Thornwall Bramble)
    ];
    for (const [id, domain] of sameIdMigrations) {
      const card = CARD_MAP[id];
      expect(card, `${id} should exist`).toBeTruthy();
      expect(card!.domain).toBe(domain);
    }
    // re-identified migrations (old id retired → new id in Astral)
    const reIdMigrations: [string, string, string][] = [
      ['NAT-M04', 'AST-M01', 'Astral Lore'], // was Wisdom of the Grove (draw 1)
      ['DEA-I02', 'AST-I01', 'Refute the Void'], // was Wail of the Departed (counter Miracle)
      ['NAT-I04', 'AST-I02', 'Conclave Decree'], // was Verdant Command (counter any)
    ];
    for (const [oldId, newId, newName] of reIdMigrations) {
      expect(CARD_MAP[oldId], `${oldId} was retired and must not exist`).toBeUndefined();
      const card = CARD_MAP[newId];
      expect(card, `${newId} should exist`).toBeTruthy();
      expect(card!.domain).toBe('astral');
      expect(card!.name).toBe(newName);
    }
  });
});
