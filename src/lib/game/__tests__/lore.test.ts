import { describe, it, expect } from 'vitest';
import { ALL_CARDS, SOVEREIGNS } from '../registry';
import { REGIONS, FACTIONS, SPECIES, CHARACTERS, PLANE, REGION_MAP, FACTION_MAP, CARD_LORE } from '../lore';

describe('Shattered Realms lore database', () => {
  it('every registered card has lore, a plane and an illustration brief', () => {
    for (const c of ALL_CARDS) {
      expect(CARD_LORE[c.id], c.id).toBeDefined();
      expect(c.plane).toBe(PLANE.id);
      expect((c.art ?? '').length).toBeGreaterThan(30);
    }
  });

  it('has no lore entries for cards that do not exist', () => {
    const ids = new Set(ALL_CARDS.map((c) => c.id));
    for (const id of Object.keys(CARD_LORE)) expect(ids.has(id), id).toBe(true);
  });

  it('cards only use regions and factions of their own domain or neutral ones', () => {
    for (const c of ALL_CARDS) {
      const r = REGION_MAP[c.region!];
      const f = FACTION_MAP[c.faction!];
      expect([c.domain, 'neutral'], `${c.id} region ${c.region}`).toContain(r.domain);
      expect([c.domain, 'neutral'], `${c.id} faction ${c.faction}`).toContain(f.domain);
    }
  });

  it('lore ids are unique and every domain has regions, factions and a Sovereign character', () => {
    for (const list of [REGIONS, FACTIONS, SPECIES, CHARACTERS]) {
      expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
    }
    for (const d of ['flame', 'wilds', 'umbral', 'astral', 'radiant'] as const) {
      expect(REGIONS.filter((r) => r.domain === d).length).toBeGreaterThanOrEqual(4);
      expect(FACTIONS.filter((f) => f.domain === d).length).toBeGreaterThanOrEqual(3);
    }
    for (const sv of SOVEREIGNS) expect(CHARACTERS.some((c) => c.id === sv.id), sv.id).toBe(true);
  });

  it('flavor-bearing cards that name characters reference an existing character', () => {
    for (const c of ALL_CARDS) if (c.character) expect(CHARACTERS.some((x) => x.id === c.character), c.id).toBe(true);
  });

  it('every card has flavor text', () => {
    for (const c of ALL_CARDS) expect((c.flavor ?? '').length, c.id).toBeGreaterThan(10);
  });

  it('no illustration brief is reused between two cards', () => {
    const seen = new Map<string, string>();
    for (const c of ALL_CARDS) {
      const key = (c.art ?? '').toLowerCase();
      expect(seen.has(key), `${c.id} duplicates ${seen.get(key)}`).toBe(false);
      seen.set(key, c.id);
    }
  });
});
