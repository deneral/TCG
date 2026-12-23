'use client';

import { useState } from 'react';
import { useApp } from '@/components/app/AppProvider';
import { ScreenFrame, Segmented } from '@/components/app/ScreenFrame';
import { DeckTile, DeckDetails } from '@/components/app/DeckViews';
import { CardInspector, type InspectState } from '@/components/ui/CardInspector';
import { TEST_DECKS, MULTICOLOR_DECKS, expandDeck, validateDeck, type TestDeck } from '@/lib/game/decks';
import { AI_LEVELS } from '@/lib/ai/profiles';
import { CFG } from '@/lib/game/constants';

/** Deck selection + opponent + difficulty. Calls onStart with the chosen decks. */
export function PlayScreen({
  onBack,
  onStart,
  initialMine,
  initialOpp,
}: {
  onBack: () => void;
  onStart: (mine: TestDeck, opp: TestDeck) => void;
  initialMine: string;
  initialOpp: string;
}) {
  const { allDecks, settings, updateSettings } = useApp();
  const [mineId, setMineId] = useState(allDecks.some((d) => d.id === initialMine) ? initialMine : 'A');
  const [oppId, setOppId] = useState(initialOpp);
  const [view, setView] = useState<TestDeck | null>(null);
  const [inspect, setInspect] = useState<InspectState | null>(null);
  const mine = allDecks.find((d) => d.id === mineId) ?? allDecks[0];
  const oppDecks = [...TEST_DECKS, ...MULTICOLOR_DECKS];
  const opp = oppDecks.find((d) => d.id === oppId) ?? oppDecks[0];
  const verdict = validateDeck(expandDeck(mine), mine.sovereign);

  return (
    <ScreenFrame title="Choose your duel" subtitle="Tap a deck to select it" onBack={onBack} wide>
      <div className="play-grid">
        <section className="panel play-col" aria-label="Your deck">
          <h2 className="display gold play-h">Your deck</h2>
          <div className="deck-grid">
            {allDecks.map((d) => (
              <DeckTile key={d.id} deck={d} selected={d.id === mineId} onSelect={() => setMineId(d.id)} onInspect={() => setView(d)} />
            ))}
          </div>
        </section>
        <section className="panel play-col" aria-label="Opponent">
          <h2 className="display gold play-h">Opponent</h2>
          <div className="deck-grid">
            {oppDecks.map((d) => (
              <DeckTile key={d.id} deck={d} selected={d.id === oppId} onSelect={() => setOppId(d.id)} onInspect={() => setView(d)} />
            ))}
          </div>
        </section>
      </div>
      <div className="play-bar">
        <div className="play-level">
          <div className="play-level-label">AI skill · <b>{AI_LEVELS[settings.aiLevel - 1]?.name}</b></div>
          <Segmented
            label="AI skill"
            value={settings.aiLevel}
            onChange={(v) => updateSettings({ aiLevel: v })}
            options={AI_LEVELS.map((l) => ({ value: l.level as 1 | 2 | 3 | 4 | 5, label: String(l.level), hint: l.description }))}
          />
        </div>
        <button className="btn btn-primary play-go" onClick={() => onStart(mine, opp)} disabled={!verdict.ok} title={verdict.ok ? undefined : verdict.errors[0]}>
          ⚔ Begin — {mine.name} vs {opp.name}
        </button>
        {!verdict.ok ? <div className="deck-errors" role="alert" style={{ gridColumn: '1 / -1', margin: 0 }}>“{mine.name}” cannot be played yet: {verdict.errors[0]} Finish it in the deckbuilder.</div> : null}
        <div className="play-rules">
          {CFG.deckSize} cards + 1 Sovereign · hand {CFG.startingHand} · Health {CFG.startingHealth} · Essence 1→12 over your own turns
        </div>
      </div>

      {view ? (
        <div className="modal" role="dialog" aria-modal="true" onClick={() => setView(null)}>
          <div className="panel modal-card" onClick={(e) => e.stopPropagation()}>
            <button className="btn btn-ghost modal-close" onClick={() => setView(null)} aria-label="Close">✕</button>
            <DeckDetails deck={view} onCardInspect={setInspect} />
          </div>
        </div>
      ) : null}
      <CardInspector inspection={inspect} onClose={() => setInspect(null)} />
    </ScreenFrame>
  );
}
