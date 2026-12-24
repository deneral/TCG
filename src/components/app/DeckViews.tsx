'use client';

import { ALL_CARDS, getCard } from '@/lib/game/registry';
import { colorsOfCard, COLOR_META } from '@/lib/game/colors';
import { expandDeck, validateDeck, type TestDeck } from '@/lib/game/decks';
import { CardView, DomainSigil } from '@/components/CardView';
import { DomainArt } from '@/components/ui/CardArtwork';
import { DOMAIN_THEMES } from '@/components/ui/tokens';
import type { InspectState } from '@/components/ui/CardInspector';
import type { DomainId } from '@/lib/game/types';

/** Colored pips summarizing a deck's Champion colors (Phase 5). */
export function IdentityPips({ champion, size = 9 }: { champion: string; size?: number }) {
  const ids = colorsOfCard(getCard(champion));
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Champion colors: ${ids.join(', ')}`}>
      {ids.map((id) => (
        <span
          key={id}
          title={`${COLOR_META[id].name}`}
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            background: `linear-gradient(135deg, ${COLOR_META[id].soft}, ${COLOR_META[id].color})`,
            boxShadow: `0 0 4px ${COLOR_META[id].color}aa`,
            border: `1px solid ${COLOR_META[id].deep}`,
            display: 'inline-block',
          }}
        />
      ))}
    </span>
  );
}

/** Selectable deck tile: art, name, Champion, archetype, description. Whole tile is the touch target. */
export function DeckTile({
  deck,
  selected,
  onSelect,
  onInspect,
}: {
  deck: TestDeck;
  selected: boolean;
  onSelect: () => void;
  onInspect?: () => void;
}) {
  const sov = getCard(deck.champion);
  const theme = DOMAIN_THEMES[sov.domain as DomainId];
  const v = validateDeck(expandDeck(deck), deck.champion);
  return (
    <div
      className={['deck-card', selected ? 'deck-card-selected' : ''].join(' ')}
      style={{ borderColor: selected ? 'var(--gold)' : `${theme.accent}44` }}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect()}
      aria-pressed={selected}
      aria-label={`${deck.name}, ${deck.archetype} deck`}
    >
      <div className="deck-card-art">
        <DomainArt domain={sov.domain as DomainId} seedKey={`deck-${deck.id}`} className="w-full h-full" />
      </div>
      <div className="p-3 flex flex-col gap-1 min-w-0">
        <div className="flex items-center gap-2">
          <DomainSigil domain={sov.domain} size={14} />
          <span className="text-sm font-semibold truncate" style={{ color: theme.soft }}>{deck.name}</span>
          {selected ? <span className="gold ml-auto">◆</span> : null}
        </div>
        <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--ink-dim)' }}>
          <IdentityPips champion={deck.champion} />
          <span className="truncate">{sov.name.split(',')[0]} · {deck.archetype}</span>
        </div>
        <div className="text-[12px] leading-snug" style={{ color: 'var(--ink-soft)' }}>{deck.description}</div>
        <div className="flex items-center gap-2 mt-1">
          <span className="chip" style={{ fontSize: 11 }}>39 + Champion{v.ok ? '' : ' · needs review'}</span>
          {onInspect ? (
            <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); onInspect(); }}>view</button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function DeckDetails({
  deck,
  onCardInspect,
}: {
  deck: TestDeck;
  onCardInspect: (i: InspectState) => void;
}) {
  const sov = getCard(deck.champion);
  const entries = [...deck.list].sort((a, b) => {
    const da = ALL_CARDS.find((c) => c.id === a[0])!;
    const db = ALL_CARDS.find((c) => c.id === b[0])!;
    return da.essence - db.essence || da.name.localeCompare(db.name);
  });
  const curve: Record<string, number> = {};
  for (const [id, n] of entries) {
    const def = ALL_CARDS.find((c) => c.id === id)!;
    const b = def.essence >= 6 ? '6+' : String(def.essence);
    curve[b] = (curve[b] ?? 0) + n;
  }
  const maxCurve = Math.max(...Object.values(curve), 1);
  const buckets = ['0', '1', '2', '3', '4', '5', '6+'];

  return (
    <div>
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0">
          <div className="display text-xl gold-bright">
            {deck.name} <span style={{ color: 'var(--ink-dim)', fontSize: 14 }}>({deck.archetype})</span>
          </div>
          <div className="text-xs" style={{ color: 'var(--ink-dim)' }}>
            <IdentityPips champion={deck.champion} size={10} /> {sov.name} · Champion · {deck.description}
          </div>
        </div>
        {/* the deck's Champion — full card with rules text */}
        <div className="champion-card-slot" title={`${sov.name} — Champion`}>
          <CardView def={sov} size="md" onInspect={() => onCardInspect({ def: sov })} />
        </div>
      </div>
      <div className="divider mb-3" />

      {/* curve */}
      <div className="flex items-end gap-2 mb-4" style={{ height: 64 }}>
        {buckets.map((b) => {
          const n = curve[b] ?? 0;
          return (
            <div key={b} className="flex flex-col items-center gap-1 flex-1" title={`${b === '6+' ? '6+' : b} Essence: ${n} cards`}>
              <span className="num text-[10px]" style={{ color: 'var(--gold)' }}>{n}</span>
              <div
                style={{
                  width: '100%',
                  maxWidth: 34,
                  height: `${(n / maxCurve) * 36}px`,
                  minHeight: n > 0 ? 3 : 0,
                  borderRadius: 3,
                  background: 'linear-gradient(180deg, #d4af37, #6e5a1e)',
                  boxShadow: n > 0 ? '0 0 6px rgba(212,175,55,0.35)' : 'none',
                }}
              />
              <span className="text-[9px]" style={{ color: 'var(--ink-faint)' }}>{b}E</span>
            </div>
          );
        })}
      </div>

      {/* card grid */}
      <div className="flex flex-wrap gap-2.5 justify-center">
        {entries.map(([id, n]) => {
          const def = ALL_CARDS.find((c) => c.id === id)!;
          return (
            <div key={id} className="relative" style={{ width: 148 }}>
              <CardView def={def} size="sm" onInspect={() => onCardInspect({ def })} />
              <span className="copies-badge num">×{n}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
