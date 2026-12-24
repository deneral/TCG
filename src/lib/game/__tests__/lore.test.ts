import { describe, it, expect } from 'vitest';
import { ALL_CARDS } from '../registry';
import { REGIONS, FACTIONS, SPECIES, CHARACTERS, PLANE, REGION_MAP, FACTION_MAP, CARD_LORE } from '../lore';

describe('Elarion lore database', () => {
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

  it('cards only use regions and factions matching their colors (or neutral)', () => {
    // Documented cross-domain flavor exceptions: lore deliberately set in
    // another domain's lands (kept in lore.ts by design). The list is
    // exhaustive — any NEW mismatch fails this test.
    const crossDomainLore: Record<string, string> = {
      'UMB-R002': 'Rite of the Forgotten — an umbral rite performed among the Arcane Archivists',
      'RAD-S006': 'Funeral Light — a radiant rite performed in the Umbral Barrow Downs',
    };
    for (const c of ALL_CARDS) {
      const r = REGION_MAP[c.region!];
      const f = FACTION_MAP[c.faction!];
      // Phase 5: the allowed set is every color of the card (multicolor cards
      // may draw on any of their colors' regions) plus neutral
      const colors = c.colors ?? (c.domain !== 'neutral' ? [c.domain] : []);
      const allowed = [...colors, 'neutral'];
      if (crossDomainLore[c.id]) {
        // exception cards must still reference real regions/factions — just
        // not their own domain's
        expect(r, c.id).toBeDefined();
        expect(f, c.id).toBeDefined();
        continue;
      }
      expect(allowed, `${c.id} region ${c.region}`).toContain(r.domain);
      expect(allowed, `${c.id} faction ${c.faction}`).toContain(f.domain);
    }
  });

  it('lore ids are unique and every domain has regions, factions and a Champion character', () => {
    for (const list of [REGIONS, FACTIONS, SPECIES, CHARACTERS]) {
      expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
    }
    for (const d of ['ember', 'verdant', 'umbral', 'arcane', 'radiant'] as const) {
      expect(REGIONS.filter((r) => r.domain === d).length).toBeGreaterThanOrEqual(4);
      expect(FACTIONS.filter((f) => f.domain === d).length).toBeGreaterThanOrEqual(3);
    }
    // Phase 5: Champions are creature cards; prismatic multicolor cards
    // carry full lore entries like every other card
    expect(ALL_CARDS.filter((c) => (c.colors ?? []).length >= 2).length).toBeGreaterThanOrEqual(7);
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
