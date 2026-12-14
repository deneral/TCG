'use client';
import Link from 'next/link';

import { useState } from 'react';
import { TEST_DECKS, expandDeck, validateDeck, type TestDeck } from '@/lib/game/decks';
import { SOVEREIGN_MAP, ALL_CARDS, DOMAIN_MAP, PRIMARY_DOMAINS } from '@/lib/game/registry';
import { GameTable } from '@/components/GameTable';
import { DomainSigil } from '@/components/CardView';
import { CFG } from '@/lib/game/constants';

export default function Home() {
  const [phase, setPhase] = useState<'home' | 'game'>('home');
  const [myDeckId, setMyDeckId] = useState('A');
  const [oppDeckId, setOppDeckId] = useState('E');
  const [inspectDeck, setInspectDeck] = useState<TestDeck | null>(null);

  const myDeck = TEST_DECKS.find((d) => d.id === myDeckId)!;
  const oppDeck = TEST_DECKS.find((d) => d.id === oppDeckId)!;

  if (phase === 'game') {
    return <GameTable deck={myDeck} oppDeck={oppDeck} onExit={() => setPhase('home')} />;
  }

  return (
    <main className="min-h-screen flex flex-col items-center px-4 py-8" style={{ maxWidth: 1150, margin: '0 auto' }}>
      {/* title */}
      <div className="text-center mb-8">
        <div className="display text-4xl gold" style={{ letterSpacing: '0.12em' }}>
          ECHOES OF ETERNITY
        </div>
        <div className="glow-line my-3" />
        <div className="text-xs" style={{ color: 'var(--ink-dim)' }}>
          The Shattered Realms · Two Sovereigns. Two decks.{' '}
          <span className="gold">Essence is given — Echoes are earned</span>.
        </div>
      </div>

      {/* the five domains */}
      <div className="w-full mb-8">
        <div className="display text-sm gold mb-3">The five domains</div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {PRIMARY_DOMAINS.map((d) => {
            const dom = DOMAIN_MAP[d];
            const sov = Object.values(SOVEREIGN_MAP).find((sv) => sv.domain === d)!;
            return (
              <div key={d} className="panel p-3" style={{ borderColor: `${dom.color}44` }}>
                <div className="flex items-center gap-2 mb-1">
                  <DomainSigil domain={d} size={20} />
                  <div className="display text-sm" style={{ color: dom.color }}>
                    {dom.name}
                  </div>
                </div>
                <div className="text-[10px] italic mb-1" style={{ color: 'var(--ink-dim)' }}>
                  {dom.tagline}
                </div>
                <div className="text-[11px] leading-relaxed">
                  <b style={{ color: dom.color }}>{sov.name.split(',')[0]}</b> — {sov.passive.name}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* deck selection */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="panel p-4">
          <div className="display text-sm gold mb-3">Your deck</div>
          <DeckChoices
            selected={myDeckId}
            onSelect={setMyDeckId}
            onInspect={setInspectDeck}
            prefix="your"
          />
        </div>
        <div className="panel p-4">
          <div className="display text-sm gold mb-3">Opponent — Astral Echo (AI, 5 skill levels)</div>
          <DeckChoices
            selected={oppDeckId}
            onSelect={setOppDeckId}
            onInspect={setInspectDeck}
            prefix="ai"
          />
        </div>
      </div>

      {/* start */}
      <div className="mt-8 flex items-center gap-4">
        <button
          className="btn btn-primary"
          style={{ fontSize: 16, padding: '12px 34px' }}
          onClick={() => setPhase('game')}
        >
          Begin the duel
        </button>
        <Link className="btn btn-ghost" href="/catalog">
          Card catalog ({ALL_CARDS.length})
        </Link>
        <Link className="btn btn-ghost" href="/lab">
          Balance lab
        </Link>
      </div>
      <div className="text-[10px] mt-3 text-center" style={{ color: 'var(--ink-dim)' }}>
        {CFG.deckSize} cards · starting hand {CFG.startingHand} · hand limit {CFG.handLimit} · Essence 1→10 · Echoes
        max {CFG.maxEchoes} (cap {CFG.maxEchoGenPerTurn}/turn) · Sovereign Health {CFG.startingHealth}
      </div>

      {/* deck inspector */}
      {inspectDeck ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ background: 'rgba(6,4,2,0.85)' }}
          onClick={() => setInspectDeck(null)}
        >
          <div className="panel p-6 w-[900px] max-w-full max-h-[88vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <div className="display text-lg gold">
                Deck {inspectDeck.id} — {inspectDeck.name}
              </div>
              <button className="btn btn-ghost" onClick={() => setInspectDeck(null)}>
                ✕
              </button>
            </div>
            <div className="text-xs mb-2" style={{ color: 'var(--ink-dim)' }}>
              {SOVEREIGN_MAP[inspectDeck.sovereign]!.name} · {inspectDeck.archetype} · {inspectDeck.description}
            </div>
            <div className="divider mb-3" />
            <DeckList deck={inspectDeck} />
          </div>
        </div>
      ) : null}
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
    <div className="flex flex-col gap-2">
      {TEST_DECKS.map((d) => {
        const sov = SOVEREIGN_MAP[d.sovereign]!;
        const v = validateDeck(expandDeck(d), d.sovereign);
        return (
          <div
            key={`${prefix}-${d.id}`}
            className={['panel-flat p-2.5 flex items-center gap-3 cursor-pointer'].join(' ')}
            style={{
              borderColor: selected === d.id ? 'var(--gold)' : undefined,
              boxShadow: selected === d.id ? '0 0 14px rgba(212,175,55,0.25)' : undefined,
            }}
            onClick={() => onSelect(d.id)}
          >
            <DomainSigil domain={sov.domain} size={18} />
            <div className="flex-1">
              <div className="text-sm font-semibold">
                {d.name} <span style={{ color: 'var(--ink-dim)', fontWeight: 400 }}>({d.archetype})</span>
              </div>
              <div className="text-[10px]" style={{ color: 'var(--ink-dim)' }}>
                {sov.name.split(',')[0]} · 40 cards {v.ok ? '' : `· ${v.errors.join('; ')}`}
              </div>
            </div>
            <button
              className="btn btn-ghost"
              style={{ fontSize: 11, padding: '4px 10px' }}
              onClick={(e) => {
                e.stopPropagation();
                onInspect(d);
              }}
            >
              view
            </button>
            {selected === d.id ? <span className="gold text-xs">◆</span> : null}
          </div>
        );
      })}
    </div>
  );
}

export function DeckList({ deck }: { deck: TestDeck }) {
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
  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-3 text-[10px]">
        {Object.entries(curve)
          .sort((a, b) => Number(a[0]) - Number(b[0]))
          .map(([bucket, n]) => (
            <span key={bucket} className="chip">
              {bucket === '6+' ? '6+' : `${bucket}E`}: <b className="gold">{n}</b>
            </span>
          ))}
        <span className="chip">
          total <b className="gold">{expandDeck(deck).length}</b>
        </span>
      </div>
      <table className="labo w-full">
        <thead>
          <tr>
            <th>#</th>
            <th>Card</th>
            <th>Cost</th>
            <th>Type</th>
            <th>P/T</th>
            <th>Rules</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([id, n]) => {
            const def = ALL_CARDS.find((c) => c.id === id)!;
            return (
              <tr key={id}>
                <td>×{n}</td>
                <td style={{ fontWeight: 600 }}>
                  {def.legendary ? '★ ' : ''}
                  {def.name}
                </td>
                <td>{def.essence}E{def.echo ? ` + ${def.echo}◈` : ''}</td>
                <td>{def.type}</td>
                <td>{def.type === 'creature' ? `${def.atk}/${def.hp}` : '—'}</td>
                <td style={{ textAlign: 'left', fontSize: 11 }}>{def.text || '(vanilla)'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
