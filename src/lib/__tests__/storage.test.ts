import { describe, it, expect } from 'vitest';
import { createStore, parseSettings, parseDecks, parseHistory, DEFAULT_SETTINGS, type StorageLike } from '../storage';

class Mem implements StorageLike {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}

describe('local persistence', () => {
  it('works with no storage at all (private mode / blocked)', () => {
    const s = createStore(null);
    expect(s.available).toBe(false);
    expect(s.loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(s.saveSettings(DEFAULT_SETTINGS)).toBe(false);
    expect(s.loadDecks()).toEqual([]);
    expect(s.loadHistory()).toEqual([]);
  });

  it('round-trips settings, decks and history', () => {
    const s = createStore(new Mem());
    s.saveSettings({ ...DEFAULT_SETTINGS, masterVolume: 0.3, textScale: 1.15, aiLevel: 5 });
    expect(s.loadSettings().masterVolume).toBe(0.3);
    expect(s.loadSettings().aiLevel).toBe(5);
    s.saveDecks([{ id: 'x1', name: 'Mine', sovereign: 'aureth', list: [['WAR-C02', 3]], updatedAt: 5 }]);
    expect(s.loadDecks()[0].list).toEqual([['WAR-C02', 3]]);
    s.addMatch({ ts: 1, myDeck: 'A', oppDeck: 'B', aiLevel: 3, result: 'win', turns: 12 });
    s.addMatch({ ts: 2, myDeck: 'A', oppDeck: 'C', aiLevel: 3, result: 'loss', turns: 9 });
    expect(s.loadHistory().map((m) => m.ts)).toEqual([2, 1]);
  });

  it('survives corrupted JSON and falls back to defaults', () => {
    const mem = new Mem();
    mem.setItem('eoe:v1:settings', '{not json');
    mem.setItem('eoe:v1:decks', '"oops"');
    mem.setItem('eoe:v1:history', '42');
    const s = createStore(mem);
    expect(s.loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(s.loadDecks()).toEqual([]);
    expect(s.loadHistory()).toEqual([]);
  });

  it('repairs outdated or out-of-range settings field by field', () => {
    const p = parseSettings({ masterVolume: 9, musicVolume: 'loud', muted: 'yes', textScale: 2, aiLevel: 99, motion: 'full', legacy: true });
    expect(p.masterVolume).toBe(1);
    expect(p.musicVolume).toBe(DEFAULT_SETTINGS.musicVolume);
    expect(p.muted).toBe(false);
    expect(p.textScale).toBe(1);
    expect(p.aiLevel).toBe(3);
    expect(p.motion).toBe('full');
  });

  it('drops decks with unknown Sovereigns or cards and clamps copies', () => {
    const decks = parseDecks([
      { id: 'a', name: 'ok', sovereign: 'aureth', list: [['WAR-C02', 9], ['NOPE-1', 2], ['WAR-C03', 2]], updatedAt: 1 },
      { id: 'b', name: 'bad sov', sovereign: 'ghost', list: [] },
      'junk',
    ]);
    expect(decks).toHaveLength(1);
    expect(decks[0].list).toEqual([['WAR-C02', 3], ['WAR-C03', 2]]);
  });

  it('ignores malformed history rows', () => {
    expect(parseHistory([{ ts: 1, myDeck: 'A', oppDeck: 'B', result: 'win' }, { result: 'maybe' }, null])).toHaveLength(1);
  });

  it('tolerates a storage that throws on write (quota)', () => {
    const bad: StorageLike = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} };
    expect(createStore(bad).saveSettings(DEFAULT_SETTINGS)).toBe(false);
  });
});
