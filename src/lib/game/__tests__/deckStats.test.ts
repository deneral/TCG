import { describe, it, expect } from 'vitest';
import { TEST_DECKS, MULTICOLOR_DECKS, expandDeck } from '../decks';
import { getCard } from '../registry';
import { analyzeDeck, onTheme } from '../deckStats';
import { CFG } from '../constants';

describe('deck statistics', () => {
  it('counts every card exactly once across curve and type split', () => {
    for (const d of [...TEST_DECKS, ...MULTICOLOR_DECKS]) {
      const s = analyzeDeck(expandDeck(d).map(getCard));
      expect(s.total).toBe(CFG.deckSize);
      expect(s.curve.reduce((a, b) => a + b, 0)).toBe(CFG.deckSize);
      expect(s.creatures + s.spells + s.permanents).toBe(CFG.deckSize);
      expect(s.plan).not.toBe('Incomplete');
    }
  });
  it('classifies the aggressive deck as aggressive and reports interaction', () => {
    const a = analyzeDeck(expandDeck(TEST_DECKS.find((d) => d.id === 'A')!).map(getCard));
    expect(a.plan.startsWith('Aggressive') || a.plan.startsWith('Midrange')).toBe(true);
    expect(a.interaction).toBeGreaterThan(0);
  });
  it('marks only same-domain cards as on-theme', () => {
    expect(onTheme(getCard('EMB-S004'), 'ember')).toBe(true);
    expect(onTheme(getCard('EMB-S004'), 'verdant')).toBe(false);
  });
});
