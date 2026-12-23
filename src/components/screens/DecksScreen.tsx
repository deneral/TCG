'use client';

import { useState } from 'react';
import { useApp, customToTestDeck } from '@/components/app/AppProvider';
import { ScreenFrame } from '@/components/app/ScreenFrame';
import { DeckTile, DeckDetails } from '@/components/app/DeckViews';
import { CardInspector, type InspectState } from '@/components/ui/CardInspector';
import { TEST_DECKS, type TestDeck } from '@/lib/game/decks';

/** Saved decks (edit / duplicate / delete) and the preset archetypes (duplicate to edit). */
export function DecksScreen({ onBack, onEdit }: { onBack: () => void; onEdit: (id: string) => void }) {
  const { customDecks, saveDeck, deleteDeck } = useApp();
  const [view, setView] = useState<TestDeck | null>(null);
  const [inspect, setInspect] = useState<InspectState | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  const duplicate = (d: { sovereign: string; list: [string, number][]; name: string }) => {
    const id = `d${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
    saveDeck({ id, name: `${d.name} (copy)`.slice(0, 40), sovereign: d.sovereign, list: d.list.map(([c, n]) => [c, n]), updatedAt: Date.now() });
    onEdit(id);
  };

  return (
    <ScreenFrame title="Decks" subtitle="Build a deck around a Sovereign" onBack={onBack} wide actions={<button className="btn btn-primary" onClick={() => onEdit('new')}>＋ New deck</button>}>
      <h2 className="display gold play-h">Your decks</h2>
      {customDecks.length === 0 ? (
        <div className="panel empty-panel">You have no saved decks yet. Create one, or duplicate a preset below to start from a proven list.</div>
      ) : (
        <div className="deck-grid deck-grid-wide">
          {customDecks.map((d) => {
            const td = customToTestDeck(d);
            return (
              <div key={d.id} className="deck-wrap">
                <DeckTile deck={td} selected={false} onSelect={() => onEdit(d.id)} onInspect={() => setView(td)} />
                <div className="deck-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => onEdit(d.id)}>Edit</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => duplicate(d)}>Duplicate</button>
                  {confirmDel === d.id ? (
                    <button className="btn btn-danger btn-sm" onClick={() => { deleteDeck(d.id); setConfirmDel(null); }}>Confirm delete</button>
                  ) : (
                    <button className="btn btn-ghost btn-sm" onClick={() => setConfirmDel(d.id)}>Delete</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <h2 className="display gold play-h" style={{ marginTop: 28 }}>Preset archetypes</h2>
      <div className="deck-grid deck-grid-wide">
        {TEST_DECKS.map((d) => (
          <div key={d.id} className="deck-wrap">
            <DeckTile deck={d} selected={false} onSelect={() => setView(d)} onInspect={() => setView(d)} />
            <div className="deck-actions">
              <button className="btn btn-ghost btn-sm" onClick={() => setView(d)}>View</button>
              <button className="btn btn-ghost btn-sm" onClick={() => duplicate(d)}>Duplicate to edit</button>
            </div>
          </div>
        ))}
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
