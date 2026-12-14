'use client';
import Link from 'next/link';

import { useMemo, useState } from 'react';
import { ALL_CARDS, SOVEREIGNS, DOMAIN_MAP, EXPANSIONS, TYPE_LABEL } from '@/lib/game/registry';
import { CardView, DomainSigil, kwLabel } from '@/components/CardView';
import { DOMAIN_OF_SOVEREIGN } from '@/lib/game/registry';
import type { DomainId, KeywordId } from '@/lib/game/types';

const DOMAINS: DomainId[] = ['flame', 'wilds', 'umbral', 'astral', 'radiant', 'neutral'];
const TYPES = ['creature', 'temple', 'relic', 'miracle', 'intervention', 'ritual'] as const;
const KEYWORDS: KeywordId[] = [
  'trample', 'flying', 'reach', 'vigilance', 'haste', 'firstStrike', 'lifelink', 'deathtouch', 'guard', 'ward',
];

export default function Catalog() {
  const [domainFilter, setDomainFilter] = useState<DomainId | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [expansionFilter, setExpansionFilter] = useState<string>('all');
  const [sovereignFilter, setSovereignFilter] = useState<string>('all');
  const [costFilter, setCostFilter] = useState<string>('all');
  const [keywordFilter, setKeywordFilter] = useState<KeywordId | 'all'>('all');
  const [search, setSearch] = useState('');

  const cards = useMemo(() => {
    let list = ALL_CARDS;
    if (domainFilter !== 'all') list = list.filter((c) => c.domain === domainFilter);
    if (typeFilter !== 'all') list = list.filter((c) => c.type === typeFilter);
    if (expansionFilter !== 'all') list = list.filter((c) => c.expansion === expansionFilter);
    if (sovereignFilter !== 'all') {
      const dom = DOMAIN_OF_SOVEREIGN[sovereignFilter];
      list = list.filter((c) => c.domain === dom || c.domain === 'neutral');
    }
    if (costFilter !== 'all') {
      list = list.filter((c) => (costFilter === '6+' ? c.essence >= 6 : String(c.essence) === costFilter));
    }
    if (keywordFilter !== 'all') {
      list = list.filter((c) => (c.keywords ?? []).some((k) => k.id === keywordFilter));
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.text.toLowerCase().includes(q) ||
          c.subtypes.join(' ').toLowerCase().includes(q),
      );
    }
    return [...list].sort(
      (a, b) => a.domain.localeCompare(b.domain) || a.essence - b.essence || a.name.localeCompare(b.name),
    );
  }, [domainFilter, typeFilter, expansionFilter, sovereignFilter, costFilter, keywordFilter, search]);

  const btn = (active: boolean) => `btn ${active ? 'btn-primary' : 'btn-ghost'}`;

  return (
    <main className="min-h-screen px-4 py-8" style={{ maxWidth: 1150, margin: '0 auto' }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="display text-2xl gold">Card catalog</div>
          <div className="text-xs" style={{ color: 'var(--ink-dim)' }}>
            {ALL_CARDS.length} playable cards · {SOVEREIGNS.length} Sovereigns · Core Set: The Shattered Realms
          </div>
        </div>
        <Link className="btn btn-ghost" href="/">
          ◂ Back to the table
        </Link>
      </div>
      <div className="divider mb-4" />

      {/* filters */}
      <div className="flex flex-col gap-2 mb-5">
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-[11px]" style={{ color: 'var(--ink-dim)' }}>Domain:</span>
          <button className={btn(domainFilter === 'all')} onClick={() => setDomainFilter('all')}>
            all
          </button>
          {DOMAINS.map((d) => (
            <button
              key={d}
              className={btn(domainFilter === d)}
              onClick={() => setDomainFilter(d)}
            >
              <DomainSigil domain={d} size={13} />
              {DOMAIN_MAP[d].name.replace('The ', '').replace('Dominion of ', '')}
              <span className="gold">{ALL_CARDS.filter((c) => c.domain === d).length}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-[11px]" style={{ color: 'var(--ink-dim)' }}>Type:</span>
          <button className={btn(typeFilter === 'all')} onClick={() => setTypeFilter('all')}>all</button>
          {TYPES.map((t) => (
            <button
              key={t}
              className={btn(typeFilter === t)}
              style={{ fontSize: 11, padding: '4px 10px' }}
              onClick={() => setTypeFilter(t)}
            >
              {TYPE_LABEL[t]}
            </button>
          ))}
          <span className="text-[11px] ml-3" style={{ color: 'var(--ink-dim)' }}>Expansion:</span>
          <button className={btn(expansionFilter === 'all')} onClick={() => setExpansionFilter('all')}>all</button>
          {EXPANSIONS.map((e) => (
            <button
              key={e.id}
              className={btn(expansionFilter === e.id)}
              style={{ fontSize: 11, padding: '4px 10px', opacity: e.available ? 1 : 0.55 }}
              onClick={() => setExpansionFilter(e.id)}
              title={e.available ? e.name : `${e.name} — announced (no cards yet)`}
            >
              {e.name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-[11px]" style={{ color: 'var(--ink-dim)' }}>Sovereign:</span>
          <button className={btn(sovereignFilter === 'all')} onClick={() => setSovereignFilter('all')}>all</button>
          {SOVEREIGNS.map((sv) => (
            <button
              key={sv.id}
              className={btn(sovereignFilter === sv.id)}
              style={{ fontSize: 11, padding: '4px 10px' }}
              onClick={() => setSovereignFilter(sv.id)}
              title={`Cards legal in ${sv.name}'s deck`}
            >
              <DomainSigil domain={sv.domain} size={12} />
              {sv.name.split(',')[0]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-[11px]" style={{ color: 'var(--ink-dim)' }}>Cost:</span>
          <button className={btn(costFilter === 'all')} onClick={() => setCostFilter('all')}>all</button>
          {['1', '2', '3', '4', '5', '6', '7', '8', '6+'].map((c) => (
            <button
              key={c}
              className={btn(costFilter === c)}
              style={{ fontSize: 11, padding: '4px 10px' }}
              onClick={() => setCostFilter(c)}
            >
              {c}E
            </button>
          ))}
          <span className="text-[11px] ml-3" style={{ color: 'var(--ink-dim)' }}>Keyword:</span>
          <button className={btn(keywordFilter === 'all')} onClick={() => setKeywordFilter('all')}>all</button>
          {KEYWORDS.map((k) => (
            <button
              key={k}
              className={btn(keywordFilter === k)}
              style={{ fontSize: 11, padding: '4px 10px' }}
              onClick={() => setKeywordFilter(k)}
            >
              {kwLabel({ id: k })}
            </button>
          ))}
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="search name / text / subtype…"
            style={{ marginLeft: 'auto', width: 220, background: 'rgba(0,0,0,.4)', border: '1px solid var(--gold-faint)', borderRadius: 6, padding: '5px 8px', color: 'var(--ink)', fontSize: 12 }}
          />
        </div>
      </div>

      {/* cards */}
      <div className="text-[11px] mb-3" style={{ color: 'var(--ink-dim)' }}>
        showing {cards.length} of {ALL_CARDS.length} cards
      </div>
      <div className="flex flex-wrap gap-3.5 justify-center">
        {cards.map((def) => (
          <CardView key={def.id} def={def} />
        ))}
      </div>
      {cards.length === 0 ? (
        <div className="text-center text-sm italic" style={{ color: 'var(--ink-dim)' }}>
          no cards match the filters
        </div>
      ) : null}
    </main>
  );
}
