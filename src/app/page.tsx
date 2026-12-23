'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppProvider, useApp } from '@/components/app/AppProvider';
import { GameTable } from '@/components/GameTable';
import { MainMenu, type Route } from '@/components/screens/MainMenu';
import { PlayScreen } from '@/components/screens/PlayScreen';
import { DecksScreen } from '@/components/screens/DecksScreen';
import { DeckbuilderScreen } from '@/components/screens/DeckbuilderScreen';
import { SettingsScreen } from '@/components/screens/SettingsScreen';
import type { TestDeck } from '@/lib/game/decks';

// ============================================================
// App shell. Screens are addressed by URL hash (#/play, #/decks,
// #/builder/<id>, #/settings) so refresh and direct links work on
// a static host. A running match is held in memory only.
// ============================================================

function parseHash(h: string): Route {
  const p = h.replace(/^#\/?/, '').split('/');
  switch (p[0]) {
    case 'play': return { name: 'play' };
    case 'decks': return { name: 'decks' };
    case 'builder': return { name: 'builder', id: p[1] || 'new' };
    case 'settings': return { name: 'settings' };
    default: return { name: 'menu' };
  }
}

function toHash(r: Route): string {
  switch (r.name) {
    case 'play': return '#/play';
    case 'decks': return '#/decks';
    case 'builder': return `#/builder/${r.id}`;
    case 'settings': return '#/settings';
    default: return '#/';
  }
}

function Shell() {
  const { settings, recordMatch, ready } = useApp();
  const [route, setRoute] = useState<Route>({ name: 'menu' });
  const [match, setMatch] = useState<{ mine: TestDeck; opp: TestDeck } | null>(null);
  const [lastPick, setLastPick] = useState({ mine: 'A', opp: 'E' });

  useEffect(() => {
    const sync = () => setRoute(parseHash(window.location.hash));
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const go = useCallback((r: Route) => {
    if (typeof window !== 'undefined') window.location.hash = toHash(r);
    setRoute(r);
  }, []);

  if (match) {
    return (
      <GameTable
        deck={match.mine}
        oppDeck={match.opp}
        options={{ aiLevel: settings.aiLevel, autoPass: settings.autoPass, aiPace: settings.aiPace }}
        onResult={(result, turns, aiLevel) =>
          recordMatch({ ts: Date.now(), myDeck: match.mine.name, oppDeck: match.opp.name, aiLevel, result, turns })
        }
        onExit={() => setMatch(null)}
      />
    );
  }

  if (!ready) return <div className="screen" aria-busy="true" />;

  switch (route.name) {
    case 'play':
      return (
        <PlayScreen
          initialMine={lastPick.mine}
          initialOpp={lastPick.opp}
          onBack={() => go({ name: 'menu' })}
          onStart={(mine, opp) => { setLastPick({ mine: mine.id, opp: opp.id }); setMatch({ mine, opp }); }}
        />
      );
    case 'decks':
      return <DecksScreen onBack={() => go({ name: 'menu' })} onEdit={(id) => go({ name: 'builder', id })} />;
    case 'builder':
      return <DeckbuilderScreen key={route.id} deckId={route.id} onBack={() => go({ name: 'decks' })} />;
    case 'settings':
      return <SettingsScreen onBack={() => go({ name: 'menu' })} />;
    default:
      return <MainMenu go={go} />;
  }
}

export default function Home() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
