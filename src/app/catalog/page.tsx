'use client';
import Link from 'next/link';

import { useMemo, useState } from 'react';
import { ALL_CARDS, DOMAIN_MAP, EXPANSIONS, TYPE_LABEL } from '@/lib/game/registry';
import { colorsOfCard, COLOR_IDS, COLOR_META } from '@/lib/game/colors';
import { CardView, DomainSigil, kwLabel } from '@/components/CardView';
import { CardInspector, type InspectState } from '@/components/ui/CardInspector';
import type { CardDef, DomainId, KeywordId } from '@/lib/game/types';

const DOMAINS: DomainId[] = ['flame', 'wilds', 'umbral', 'astral', 'radiant', 'neutral'];
const TYPES = ['creature', 'temple', 'relic', 'miracle', 'intervention', 'ritual'] as const;
const KEYWORDS: KeywordId[] = [
  'trample', 'flying', 'reach', 'vigilance', 'haste', 'firstStrike', 'lifelink', 'deathtouch', 'guard', 'ward',
];
const SORTS = [
  { id: 'domain', label: 'Domain · cost' },
  { id: 'cost', label: 'Cost' },
  { id: 'name', label: 'Name' },
  { id: 'type', label: 'Type' },
  { id: 'rarity', label: 'Rarity' },
] as const;

type SortId = (typeof SORTS)[number]['id'];

const RARITY_ORDER: Record<CardDef['rarity'], number> = { common: 0, uncommon: 1, rare: 2 };

export default function Catalog() {
  const [domainFilter, setDomainFilter] = useState<DomainId | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [expansionFilter, setExpansionFilter] = useState<string>('all');
  const [colorFilter, setColorFilter] = useState<string>('all');
  const [costFilter, setCostFilter] = useState<string>('all');
  const [keywordFilter, setKeywordFilter] = useState<KeywordId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortId>('domain');
  const [showFilters, setShowFilters] = useState(false);
  const [inspect, setInspect] = useState<InspectState | null>(null);

  const cards = useMemo(() => {
    let list = ALL_CARDS;
    if (domainFilter !== 'all') list = list.filter((c) => c.domain === domainFilter);
    if (typeFilter !== 'all') list = list.filter((c) => c.type === typeFilter);
    if (expansionFilter !== 'all') list = list.filter((c) => c.expansion === expansionFilter);
    if (colorFilter !== 'all') {
      // color-identity legality (Phase 5): a card matches when it shares at
      // least one color with the selected color (or is Neutral/colorless)
      list = list.filter((c) => {
        const ids = colorsOfCard(c);
        return ids.length === 0 || ids.includes(colorFilter as never);
      });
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
    const out = [...list];
    switch (sort) {
      case 'cost':
        out.sort((a, b) => a.essence - b.essence || a.name.localeCompare(b.name));
        break;
      case 'name':
        out.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'type':
        out.sort((a, b) => a.type.localeCompare(b.type) || a.essence - b.essence);
        break;
      case 'rarity':
        out.sort((a, b) => RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity] || a.essence - b.essence);
        break;
      default:
        out.sort(
          (a, b) => a.domain.localeCompare(b.domain) || a.essence - b.essence || a.name.localeCompare(b.name),
        );
    }
    return out;
  }, [domainFilter, typeFilter, expansionFilter, colorFilter, costFilter, keywordFilter, search, sort]);

  const activeFilters =
    (domainFilter !== 'all' ? 1 : 0) +
    (typeFilter !== 'all' ? 1 : 0) +
    (expansionFilter !== 'all' ? 1 : 0) +
    (colorFilter !== 'all' ? 1 : 0) +
    (costFilter !== 'all' ? 1 : 0) +
    (keywordFilter !== 'all' ? 1 : 0) +
    (search.trim() ? 1 : 0);

  const clearAll = () => {
    setDomainFilter('all');
    setTypeFilter('all');
    setExpansionFilter('all');
    setColorFilter('all');
    setCostFilter('all');
    setKeywordFilter('all');
    setSearch('');
  };

  const btn = (active: boolean) => `btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}`;

  return (
    <div className="screen">
      <header className="screen-head">
        <Link className="btn btn-ghost screen-back" href="/">
          ‹ Menu
        </Link>
        <div className="screen-title">
          <div className="display">Collection</div>
          <div className="screen-sub">
            {ALL_CARDS.length} cards · every creature can be a Sovereign · The Shattered Realms
          </div>
        </div>
        <div className="screen-actions">
          <button
            className={btn(activeFilters > 0 || showFilters)}
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
          >
            ⚙ Filters{activeFilters ? ` (${activeFilters})` : ''}
          </button>
        </div>
      </header>
      <main className="screen-body screen-wide">

      {/* filters — compact expandable interface */}
      {showFilters ? (
        <div className="panel p-3 mb-5 flex flex-col gap-2.5">
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-[11px] w-16" style={{ color: 'var(--ink-dim)' }}>Domain:</span>
            <button className={btn(domainFilter === 'all')} onClick={() => setDomainFilter('all')}>
              all
            </button>
            {DOMAINS.map((d) => (
              <button key={d} className={btn(domainFilter === d)} onClick={() => setDomainFilter(d)}>
                <DomainSigil domain={d} size={13} />
                {shortDomain(d)}
                <span className="gold num">{ALL_CARDS.filter((c) => c.domain === d).length}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-[11px] w-16" style={{ color: 'var(--ink-dim)' }}>Type:</span>
            <button className={btn(typeFilter === 'all')} onClick={() => setTypeFilter('all')}>all</button>
            {TYPES.map((t) => (
              <button key={t} className={btn(typeFilter === t)} onClick={() => setTypeFilter(t)}>
                {TYPE_LABEL[t]}
              </button>
            ))}
            <span className="text-[11px] ml-3" style={{ color: 'var(--ink-dim)' }}>Expansion:</span>
            <button className={btn(expansionFilter === 'all')} onClick={() => setExpansionFilter('all')}>all</button>
            {EXPANSIONS.filter((e) => e.available).map((e) => (
              <button
                key={e.id}
                className={btn(expansionFilter === e.id)}
                style={{ opacity: e.available ? 1 : 0.55 }}
                onClick={() => setExpansionFilter(e.id)}
                title={e.available ? e.name : `${e.name} — announced (no cards yet)`}
              >
                {e.name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-[11px] w-16" style={{ color: 'var(--ink-dim)' }}>Color:</span>
            <button className={btn(colorFilter === 'all')} onClick={() => setColorFilter('all')} title="Every card">all</button>
            {COLOR_IDS.map((cid) => (
              <button
                key={cid}
                className={btn(colorFilter === cid)}
                onClick={() => setColorFilter(cid)}
                title={`Cards sharing the ${COLOR_META[cid].name} color (legal with a ${COLOR_META[cid].name} Sovereign)`}
              >
                <span
                  style={{
                    display: 'inline-block', width: 9, height: 9, borderRadius: '50%', marginRight: 4,
                    background: `linear-gradient(135deg, ${COLOR_META[cid].soft}, ${COLOR_META[cid].color})`,
                    boxShadow: `0 0 4px ${COLOR_META[cid].color}aa`,
                  }}
                />
                {COLOR_META[cid].name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-[11px] w-16" style={{ color: 'var(--ink-dim)' }}>Cost:</span>
            <button className={btn(costFilter === 'all')} onClick={() => setCostFilter('all')}>all</button>
            {['1', '2', '3', '4', '5', '6', '7', '8', '6+'].map((c) => (
              <button key={c} className={btn(costFilter === c)} onClick={() => setCostFilter(c)}>
                {c}E
              </button>
            ))}
            <span className="text-[11px] ml-3" style={{ color: 'var(--ink-dim)' }}>Keyword:</span>
            <button className={btn(keywordFilter === 'all')} onClick={() => setKeywordFilter('all')}>all</button>
            {KEYWORDS.map((k) => (
              <button key={k} className={btn(keywordFilter === k)} onClick={() => setKeywordFilter(k)}>
                {kwLabel({ id: k })}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-[11px] w-16" style={{ color: 'var(--ink-dim)' }}>Sort:</span>
            {SORTS.map((so) => (
              <button key={so.id} className={btn(sort === so.id)} onClick={() => setSort(so.id)}>
                {so.label}
              </button>
            ))}
            <input
              className="ctl"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="search name / rules / subtype…"
              aria-label="Search cards"
              style={{ marginLeft: 'auto', width: 240 }}
            />
            {activeFilters > 0 ? (
              <button className="btn btn-ghost btn-sm" onClick={clearAll}>
                ✕ Clear filters
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* cards grid */}
      <div className="text-[11px] mb-3 num" style={{ color: 'var(--ink-dim)' }}>
        showing {cards.length} of {ALL_CARDS.length} cards — long-press or hover a card to inspect
      </div>
      <div className="flex flex-wrap gap-3 justify-center">
        {cards.map((def) => (
          <CardView key={def.id} def={def} size="md" onInspect={() => setInspect({ def })} />
        ))}
      </div>
      {cards.length === 0 ? (
        <div className="panel p-10 text-center mt-4">
          <div className="display text-lg mb-2" style={{ color: 'var(--ink-dim)' }}>
            No cards match these filters
          </div>
          <div className="text-xs mb-4" style={{ color: 'var(--ink-faint)' }}>
            The archives of the Shattered Realms hold nothing for that combination.
          </div>
          <button className="btn btn-ghost" onClick={clearAll}>
            Clear filters
          </button>
        </div>
      ) : null}

      <CardInspector inspection={inspect} onClose={() => setInspect(null)} />
    </main>
    </div>
  );
}

function shortDomain(d: DomainId): string {
  const name = DOMAIN_MAP[d].name;
  return name.replace('The ', '').replace('Dominion of ', '').replace('Wilds of the Eternal', 'Wilds');
}
