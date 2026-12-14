'use client';
import Link from 'next/link';

import { useState } from 'react';
import { TEST_DECKS, expandDeck, validateDeck, type TestDeck } from '@/lib/game/decks';
import { SOVEREIGN_MAP, ALL_CARDS, DOMAIN_MAP, PRIMARY_DOMAINS } from '@/lib/game/registry';
import { GameTable } from '@/components/GameTable';
import { DomainSigil } from '@/components/CardView';
import { CardView } from '@/components/CardView';
import { CardInspector, type InspectState } from '@/components/ui/CardInspector';
import { DomainArt } from '@/components/ui/CardArtwork';
import { DOMAIN_THEMES } from '@/components/ui/tokens';
import type { DomainId } from '@/lib/game/types';
import { CFG } from '@/lib/game/constants';

// ============================================================
// Home — the entrance to a premium fantasy TCG: hero, the five
// domains, illustrated deck selection and deck inspection.
// ============================================================

export default function Home() {
  const [phase, setPhase] = useState<'home' | 'game'>('home');
  const [myDeckId, setMyDeckId] = useState('A');
  const [oppDeckId, setOppDeckId] = useState('E');
  const [inspectDeck, setInspectDeck] = useState<TestDeck | null>(null);
  const [inspect, setInspect] = useState<InspectState | null>(null);

  const myDeck = TEST_DECKS.find((d) => d.id === myDeckId)!;
  const oppDeck = TEST_DECKS.find((d) => d.id === oppDeckId)!;

  if (phase === 'game') {
    return <GameTable deck={myDeck} oppDeck={oppDeck} onExit={() => setPhase('home')} />;
  }

  return (
    <main className="min-h-[100dvh] flex flex-col items-center px-4 py-8 safe-pad" style={{ maxWidth: 1180, margin: '0 auto' }}>
      {/* hero */}
      <div className="relative w-full rounded-2xl overflow-hidden mb-8 hero-frame">
        <div className="absolute inset-0">
          <DomainArt domain="astral" seedKey="hero-astral" className="w-full h-full" />
        </div>
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(7,6,5,0.15), rgba(7,6,5,0.88) 78%)' }} />
        <div className="relative z-10 py-14 px-6 text-center flex flex-col items-center">
          <div className="display text-4xl md:text-5xl gold-bright" style={{ letterSpacing: '0.14em', textShadow: '0 2px 18px rgba(212,175,55,0.4)' }}>
            ECHOES OF ETERNITY
          </div>
          <div className="glow-line my-4" style={{ width: 220 }} />
          <div className="text-sm max-w-[560px]" style={{ color: 'var(--ink-soft)' }}>
            The Shattered Realms · Five domains contend for what remains of a broken world.
            <span className="gold"> Essence is given — Echoes are earned.</span>
          </div>
          <button
            className="btn btn-primary mt-7"
            style={{ fontSize: 17, padding: '14px 44px' }}
            onClick={() => setPhase('game')}
          >
            ⚔ Begin the duel
          </button>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <Link className="btn btn-ghost" href="/catalog">
              Card catalog ({ALL_CARDS.length})
            </Link>
            <Link className="btn btn-ghost" href="/lab">
              Balance lab
            </Link>
          </div>
        </div>
      </div>

      {/* the five domains */}
      <div className="w-full mb-8">
        <div className="display text-lg gold mb-3 flex items-center gap-3">
          The five domains
          <span className="flex-1 divider" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {PRIMARY_DOMAINS.map((d) => {
            const dom = DOMAIN_MAP[d];
            const theme = DOMAIN_THEMES[d];
            const sov = Object.values(SOVEREIGN_MAP).find((sv) => sv.domain === d)!;
            return (
              <div key={d} className="domain-card panel" style={{ borderColor: `${theme.accent}55` }}>
                <div className="domain-art">
                  <DomainArt domain={d} seedKey={`home-${d}`} className="w-full h-full" />
                </div>
                <div className="p-3 flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <DomainSigil domain={d} size={16} />
                    <span className="display text-sm font-bold truncate" style={{ color: theme.soft }}>
                      {dom.name}
                    </span>
                  </div>
                  <div className="text-[10px] italic leading-snug" style={{ color: 'var(--ink-dim)' }}>
                    {dom.tagline}
                  </div>
                  <div className="text-[11px] leading-snug">
                    <b style={{ color: theme.accent }}>{sov.name.split(',')[0]}</b> — {sov.passive.name}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* deck selection */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="panel p-4">
          <div className="display text-base gold mb-3 flex items-center gap-2">
            Your deck
            <span className="text-[10px] font-normal" style={{ color: 'var(--ink-dim)' }}>tap a deck to choose it</span>
          </div>
          <DeckChoices selected={myDeckId} onSelect={setMyDeckId} onInspect={setInspectDeck} prefix="your" />
        </div>
        <div className="panel p-4">
          <div className="display text-base gold mb-3 flex items-center gap-2">
            Opponent — Astral Echo AI
            <span className="text-[10px] font-normal" style={{ color: 'var(--ink-dim)' }}>5 skill levels</span>
          </div>
          <DeckChoices selected={oppDeckId} onSelect={setOppDeckId} onInspect={setInspectDeck} prefix="ai" />
        </div>
      </div>

      {/* begin */}
      <div className="mt-8 flex flex-col items-center gap-3">
        <button
          className="btn btn-primary"
          style={{ fontSize: 17, padding: '14px 44px' }}
          onClick={() => setPhase('game')}
        >
          ⚔ Begin the duel — {myDeck.name} vs {oppDeck.name}
        </button>
        <div className="text-[11px] text-center" style={{ color: 'var(--ink-dim)' }}>
          {CFG.deckSize} cards · starting hand {CFG.startingHand} · hand limit {CFG.handLimit} · Essence 1→10 · Echoes max{' '}
          {CFG.maxEchoes} (cap {CFG.maxEchoGenPerTurn}/turn) · Sovereign Health {CFG.startingHealth}
        </div>
      </div>

      {/* deck inspector */}
      {inspectDeck ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(6,4,2,0.88)', backdropFilter: 'blur(3px)' }}
          onClick={() => setInspectDeck(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="panel p-5 w-[1000px] max-w-full max-h-[92dvh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <DeckDetails deck={inspectDeck} onCardInspect={setInspect} />
          </div>
        </div>
      ) : null}

      {/* single card inspection from the deck list */}
      <CardInspector inspection={inspect} onClose={() => setInspect(null)} />
    </main>
  );
}

function DeckChoices({
  selected,
  onSelect,
  onInspect,
  prefix,
}: {
  selected: string;
  onSelect: (id: string) => void;
  onInspect: (d: TestDeck) => void;
  prefix: string;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {TEST_DECKS.map((d) => {
        const sov = SOVEREIGN_MAP[d.sovereign]!;
        const theme = DOMAIN_THEMES[sov.domain as DomainId];
        const v = validateDeck(expandDeck(d), d.sovereign);
        const isSel = selected === d.id;
        return (
          <div
            key={`${prefix}-${d.id}`}
            className={['deck-card', isSel ? 'deck-card-selected' : ''].join(' ')}
            style={{ borderColor: isSel ? 'var(--gold)' : `${theme.accent}44` }}
            onClick={() => onSelect(d.id)}
            role="button"
            aria-pressed={isSel}
            aria-label={`${d.name}, ${d.archetype} deck`}
          >
            <div className="deck-card-art">
              <DomainArt domain={sov.domain as DomainId} seedKey={`deck-${d.id}`} className="w-full h-full" />
            </div>
            <div className="p-3 flex flex-col gap-1 min-w-0">
              <div className="flex items-center gap-2">
                <DomainSigil domain={sov.domain} size={14} />
                <span className="text-sm font-semibold truncate" style={{ color: theme.soft }}>
                  {d.name}
                </span>
                {isSel ? <span className="gold ml-auto">◆</span> : null}
              </div>
              <div className="text-[10px]" style={{ color: 'var(--ink-dim)' }}>
                {sov.name.split(',')[0]} · {d.archetype}
              </div>
              <div className="text-[11px] leading-snug" style={{ color: 'var(--ink-soft)' }}>
                {d.description}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="chip" style={{ fontSize: 10 }}>40 cards {v.ok ? '' : '· invalid'}</span>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onInspect(d);
                  }}
                >
                  view
                </button>
              </div>
            </div>
          </div>
        );
      })}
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
  const sov = SOVEREIGN_MAP[deck.sovereign]!;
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
      <div className="flex items-center justify-between gap-3 mb-2">
        <div>
          <div className="display text-xl gold-bright">
            {deck.name} <span style={{ color: 'var(--ink-dim)', fontSize: 14 }}>({deck.archetype})</span>
          </div>
          <div className="text-xs" style={{ color: 'var(--ink-dim)' }}>
            {sov.name} · {sov.title} · {deck.description}
          </div>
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
