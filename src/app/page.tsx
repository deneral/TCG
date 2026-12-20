'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

import { Suspense, useMemo, useState } from 'react';
import { TEST_DECKS, expandDeck, validateDeck, type TestDeck } from '@/lib/game/decks';
import { ARCHETYPES, COMBINATIONS, archetypesOfDomain } from '@/lib/game/archetypes';
import { SOVEREIGN_MAP, ALL_CARDS, DOMAIN_MAP, PRIMARY_DOMAINS, DOMAIN_OF_SOVEREIGN } from '@/lib/game/registry';
import { GameTable } from '@/components/GameTable';
import { DomainSigil } from '@/components/CardView';
import { CardView } from '@/components/CardView';
import { CardInspector, type InspectState } from '@/components/ui/CardInspector';
import { DomainArt } from '@/components/ui/CardArtwork';
import { DOMAIN_THEMES } from '@/components/ui/tokens';
import type { DomainId } from '@/lib/game/types';
import { CFG } from '@/lib/game/constants';

// ============================================================
// Home — hero, the five domains, deck selection (25 decks grouped
// by domain) and the Phase 3 deckbuilder entry point. A custom
// deck built in /deckbuilder arrives via the ?custom= parameter.
// ============================================================

interface CustomDeckPayload {
  sovereign: string;
  secondary: DomainId | null;
  counts: Record<string, number>;
  name: string;
}

function HomeInner() {
  const params = useSearchParams();
  // receive a custom deck from the deckbuilder (computed once per payload)
  const customDeck = useMemo<TestDeck | null>(() => {
    const raw = params.get('custom');
    if (!raw) return null;
    try {
      const d = JSON.parse(raw) as CustomDeckPayload;
      const list = Object.entries(d.counts ?? {}).map(([id, n]) => [id, n] as [string, number]);
      const deck: TestDeck = {
        id: 'CUSTOM',
        name: d.name || 'Custom deck',
        sovereign: d.sovereign,
        secondary: d.secondary ?? undefined,
        archetype: 'custom',
        description: 'Built in the deckbuilder.',
        list,
      };
      return validateDeck(expandDeck(deck), deck.sovereign, deck.secondary).ok ? deck : null;
    } catch {
      return null;
    }
  }, [params]);

  const [phase, setPhase] = useState<'home' | 'game'>(customDeck ? 'game' : 'home');
  const [myDeckId, setMyDeckId] = useState(customDeck ? 'CUSTOM' : 'A');
  const [oppDeckId, setOppDeckId] = useState('I');
  const [inspectDeck, setInspectDeck] = useState<TestDeck | null>(null);
  const [inspect, setInspect] = useState<InspectState | null>(null);
  const [domainFilter, setDomainFilter] = useState<DomainId | 'all' | 'dual'>('all');

  const myDeck = customDeck && myDeckId === 'CUSTOM' ? customDeck : TEST_DECKS.find((d) => d.id === myDeckId)!;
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
          <div className="text-sm max-w-[640px]" style={{ color: 'var(--ink-soft)' }}>
            The Shattered Realms · Five domains, fifteen archetypes, ten two-domain paths.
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
            <Link className="btn btn-ghost" href="/deckbuilder">
              ⚒ Deckbuilder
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
            const archs = archetypesOfDomain(d);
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
                  <div className="text-[10px] leading-snug" style={{ color: 'var(--ink-soft)' }}>
                    {archs.map((a) => a.name).join(' · ')}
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
            {customDeck ? (
              <span className="chip" style={{ fontSize: 10 }}>custom deck available</span>
            ) : null}
            <span className="text-[10px] font-normal" style={{ color: 'var(--ink-dim)' }}>tap a deck to choose it</span>
          </div>
          <DeckChoices
            selected={myDeckId}
            onSelect={setMyDeckId}
            onInspect={setInspectDeck}
            prefix="your"
            domainFilter={domainFilter}
            setDomainFilter={setDomainFilter}
            customDeck={customDeck}
          />
        </div>
        <div className="panel p-4">
          <div className="display text-base gold mb-3 flex items-center gap-2">
            Opponent — Astral Echo AI
            <span className="text-[10px] font-normal" style={{ color: 'var(--ink-dim)' }}>5 skill levels</span>
          </div>
          <DeckChoices
            selected={oppDeckId}
            onSelect={setOppDeckId}
            onInspect={setInspectDeck}
            prefix="ai"
            domainFilter={null}
            setDomainFilter={null}
            customDeck={null}
          />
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
          {CFG.maxEchoes} (cap {CFG.maxEchoGenPerTurn}/turn) · Sovereign Health {CFG.startingHealth} · max {CFG.maxSecondaryCards} secondary-domain cards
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

export default function Home() {
  return (
    <Suspense>
      <HomeInner />
    </Suspense>
  );
}

function DeckChoices({
  selected,
  onSelect,
  onInspect,
  prefix,
  domainFilter,
  setDomainFilter,
  customDeck,
}: {
  selected: string;
  onSelect: (id: string) => void;
  onInspect: (d: TestDeck) => void;
  prefix: string;
  domainFilter: DomainId | 'all' | 'dual' | null;
  setDomainFilter: ((f: DomainId | 'all' | 'dual') => void) | null;
  customDeck: TestDeck | null;
}) {
  let visible = TEST_DECKS;
  if (domainFilter === 'dual') visible = visible.filter((d) => d.secondary);
  else if (domainFilter && domainFilter !== 'all')
    visible = visible.filter((d) => DOMAIN_OF_SOVEREIGN[d.sovereign] === domainFilter && !d.secondary);

  const chip = (active: boolean) => `btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}`;

  return (
    <div className="flex flex-col gap-3">
      {setDomainFilter ? (
        <div className="flex flex-wrap gap-1.5">
          <button className={chip(domainFilter === 'all')} onClick={() => setDomainFilter('all')}>all</button>
          {PRIMARY_DOMAINS.map((d) => (
            <button key={d} className={chip(domainFilter === d)} onClick={() => setDomainFilter(d)}>
              <DomainSigil domain={d} size={11} />
              {DOMAIN_MAP[d].name.replace('The ', '').replace('Dominion of ', '')}
            </button>
          ))}
          <button className={chip(domainFilter === 'dual')} onClick={() => setDomainFilter('dual')}>
            ⧉ dual-domain
          </button>
        </div>
      ) : null}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {customDeck ? <DeckCard deck={customDeck} selected={selected} onSelect={onSelect} onInspect={onInspect} prefix={prefix} /> : null}
        {visible.map((d) => (
          <DeckCard key={`${prefix}-${d.id}`} deck={d} selected={selected} onSelect={onSelect} onInspect={onInspect} prefix={prefix} />
        ))}
      </div>
    </div>
  );
}

function DeckCard({
  deck,
  selected,
  onSelect,
  onInspect,
  prefix,
}: {
  deck: TestDeck;
  selected: string;
  onSelect: (id: string) => void;
  onInspect: (d: TestDeck) => void;
  prefix: string;
}) {
  const sov = SOVEREIGN_MAP[deck.sovereign]!;
  const theme = DOMAIN_THEMES[sov.domain as DomainId];
  const theme2 = deck.secondary ? DOMAIN_THEMES[deck.secondary] : null;
  const v = validateDeck(expandDeck(deck), deck.sovereign, deck.secondary);
  const isSel = selected === deck.id;
  const combo = deck.secondary
    ? COMBINATIONS.find(
        (c) => (c.primary === sov.domain && c.secondary === deck.secondary) || (c.primary === deck.secondary && c.secondary === sov.domain),
      )
    : null;
  return (
    <div
      key={`${prefix}-${deck.id}`}
      className={['deck-card', isSel ? 'deck-card-selected' : ''].join(' ')}
      style={{ borderColor: isSel ? 'var(--gold)' : theme2 ? `${theme2.accent}55` : `${theme.accent}44` }}
      onClick={() => onSelect(deck.id)}
      role="button"
      aria-pressed={isSel}
      aria-label={`${deck.name}${combo ? ` (${combo.name})` : ''} deck`}
    >
      <div className="deck-card-art">
        <DomainArt domain={sov.domain as DomainId} seedKey={`deck-${deck.id}`} className="w-full h-full" />
      </div>
      <div className="p-3 flex flex-col gap-1 min-w-0">
        <div className="flex items-center gap-2">
          <DomainSigil domain={sov.domain} size={14} />
          {deck.secondary ? <DomainSigil domain={deck.secondary} size={11} /> : null}
          <span className="text-sm font-semibold truncate" style={{ color: theme2 ? theme2.soft : theme.soft }}>
            {deck.name}
          </span>
          {isSel ? <span className="gold ml-auto">◆</span> : null}
        </div>
        <div className="text-[10px]" style={{ color: 'var(--ink-dim)' }}>
          {sov.name.split(',')[0]}
          {deck.secondary ? ` + ${DOMAIN_MAP[deck.secondary].name.replace('The ', '').replace('Dominion of ', '')}` : ''} ·{' '}
          {combo ? combo.name : deck.archetype}
        </div>
        <div className="text-[11px] leading-snug" style={{ color: 'var(--ink-soft)' }}>
          {deck.description}
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="chip" style={{ fontSize: 10 }}>40 cards {v.ok ? '' : '· invalid'}</span>
          {deck.secondary ? (
            <span className="chip" style={{ fontSize: 10 }}>⧉ {v.counts.hybrid} hybrid</span>
          ) : null}
          <button
            className="btn btn-ghost btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              onInspect(deck);
            }}
          >
            view
          </button>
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
  const sov = SOVEREIGN_MAP[deck.sovereign]!;
  const arch = ARCHETYPES.find((a) => a.id === deck.archetype);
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
            {deck.name} <span style={{ color: 'var(--ink-dim)', fontSize: 14 }}>({arch ? arch.name : deck.archetype})</span>
          </div>
          <div className="text-xs" style={{ color: 'var(--ink-dim)' }}>
            {sov.name} · {sov.title}
            {deck.secondary ? ` · secondary: ${DOMAIN_MAP[deck.secondary].name}` : ' · mono-domain'} · {deck.description}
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
