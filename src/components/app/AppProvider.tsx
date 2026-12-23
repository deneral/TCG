'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { TEST_DECKS, MULTICOLOR_DECKS, type TestDeck } from '@/lib/game/decks';
import {
  browserStorage,
  createStore,
  DEFAULT_SETTINGS,
  type CustomDeck,
  type MatchRecord,
  type Settings,
} from '@/lib/storage';

// ============================================================
// App state shared by every screen: settings, saved decks and
// match history, all persisted locally and loaded after mount
// (so server-rendered HTML never depends on browser storage).
// ============================================================

interface AppState {
  ready: boolean;
  storageAvailable: boolean;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  customDecks: CustomDeck[];
  saveDeck: (d: CustomDeck) => void;
  deleteDeck: (id: string) => void;
  /** presets (single-identity + Phase 4 multicolor) followed by the player's own decks, as playable TestDecks */
  allDecks: TestDeck[];
  history: MatchRecord[];
  recordMatch: (m: MatchRecord) => void;
  clearHistory: () => void;
  reducedMotion: boolean;
}

const Ctx = createContext<AppState | null>(null);

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside <AppProvider>');
  return v;
}

export function customToTestDeck(d: CustomDeck): TestDeck {
  return {
    id: `custom:${d.id}`,
    name: d.name,
    sovereign: d.sovereign,
    archetype: 'Custom',
    description: d.migrated ? 'Your own build (migrated from a previous rules version — review it).' : 'Your own build.',
    list: d.list,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const store = useMemo(() => createStore(browserStorage()), []);
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>({ ...DEFAULT_SETTINGS });
  const [customDecks, setCustomDecks] = useState<CustomDeck[]>([]);
  const [history, setHistory] = useState<MatchRecord[]>([]);
  const [systemReduced, setSystemReduced] = useState(false);

  // One-time hydration from browser storage after mount. Reading storage during render would
  // diverge from the statically exported HTML, so it is deliberately done in an effect.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setSettings(store.loadSettings());
    setCustomDecks(store.loadDecks());
    setHistory(store.loadHistory());
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setSystemReduced(mq.matches);
      const on = (e: MediaQueryListEvent) => setSystemReduced(e.matches);
      mq.addEventListener('change', on);
      setReady(true);
      return () => mq.removeEventListener('change', on);
    } catch {
      setReady(true);
    }
  }, [store]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const reducedMotion = settings.motion === 'reduced' || (settings.motion === 'system' && systemReduced);

  // reflect settings on the document so CSS can react (motion, text size, effects quality)
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.motion = reducedMotion ? 'reduced' : 'full';
    el.dataset.effects = settings.effects;
    el.style.setProperty('--text-scale', String(settings.textScale));
  }, [reducedMotion, settings.effects, settings.textScale]);

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        store.saveSettings(next);
        return next;
      });
    },
    [store],
  );

  const saveDeck = useCallback(
    (d: CustomDeck) => {
      setCustomDecks((prev) => {
        const next = [{ ...d, updatedAt: Date.now() }, ...prev.filter((x) => x.id !== d.id)];
        store.saveDecks(next);
        return next;
      });
    },
    [store],
  );

  const deleteDeck = useCallback(
    (id: string) => {
      setCustomDecks((prev) => {
        const next = prev.filter((x) => x.id !== id);
        store.saveDecks(next);
        return next;
      });
    },
    [store],
  );

  const recordMatch = useCallback(
    (m: MatchRecord) => {
      store.addMatch(m);
      setHistory(store.loadHistory());
    },
    [store],
  );

  const clearHistory = useCallback(() => {
    store.clearHistory();
    setHistory([]);
  }, [store]);

  const allDecks = useMemo(
    () => [...TEST_DECKS, ...MULTICOLOR_DECKS, ...customDecks.map(customToTestDeck)],
    [customDecks],
  );

  const value: AppState = {
    ready, storageAvailable: store.available, settings, updateSettings, customDecks, saveDeck, deleteDeck,
    allDecks, history, recordMatch, clearHistory, reducedMotion,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
