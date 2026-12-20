'use client';
import Link from 'next/link';

import { useMemo, useState } from 'react';
import { ALL_CARDS, SOVEREIGNS, DOMAIN_MAP, EXPANSIONS, TYPE_LABEL, DOMAIN_OF_SOVEREIGN } from '@/lib/game/registry';
import { ARCHETYPES, TEST_DECKS } from '@/lib/game/archetypes';
import { CardView, DomainSigil, kwLabel } from '@/components/CardView';
import { CardInspector, type InspectState } from '@/components/ui/CardInspector';
import type { CardDef, DomainId, KeywordId } from '@/lib/game/types';

const DOMAINS: DomainId[] = ['flame', 'wilds', 'umbral', 'astral', 'radiant', 'neutral'];
const TYPES = ['creature', 'temple', 'relic', 'miracle', 'intervention', 'ritual'] as const;
const KEYWORDS: KeywordId[] = [
  'trample', 'flying', 'reach', 'vigilance', 'haste', 'firstStrike', 'lifelink', 'deathtouch', 'guard', 'ward', 'challenge',
];
const RARITIES = ['common', 'uncommon', 'rare'] as const;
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
  const [sovereignFilter, setSovereignFilter] = useState<string>('all');
  const [costFilter, setCostFilter] = useState<string>('all');
  const [keywordFilter, setKeywordFilter] = useState<KeywordId | 'all'>('all');
  const [rarityFilter, setRarityFilter] = useState<string>('all');
  const [hybridFilter, setHybridFilter] = useState<string>('all');
  const [archetypeFilter, setArchetypeFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortId>('domain');
  const [showFilters, setShowFilters] = useState(true);
  const [inspect, setInspect] = useState<InspectState | null>(null);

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
    if (rarityFilter !== 'all') list = list.filter((c) => c.rarity === rarityFilter);
    if (hybridFilter === 'hybrid') list = list.filter((c) => !!c.secondaryDomain);
    else if (hybridFilter === 'mono') list = list.filter((c) => !c.secondaryDomain);
    if (archetypeFilter !== 'all') {
      // cards used by the selected archetype's representative deck
      const deck = TEST_DECKS.find((d) => d.id === archetypeFilter);
      if (deck) {
        const ids = new Set(deck.list.map(([id]) => id));
        list = list.filter((c) => ids.has(c.id));
      }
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
  }, [domainFilter, typeFilter, expansionFilter, sovereignFilter, costFilter, keywordFilter, rarityFilter, hybridFilter, archetypeFilter, search, sort]);

  const activeFilters =
    (domainFilter !== 'all' ? 1 : 0) +
    (typeFilter !== 'all' ? 1 : 0) +
    (expansionFilter !== 'all' ? 1 : 0) +
    (sovereignFilter !== 'all' ? 1 : 0) +
    (costFilter !== 'all' ? 1 : 0) +
    (keywordFilter !== 'all' ? 1 : 0) +
    (rarityFilter !== 'all' ? 1 : 0) +
    (hybridFilter !== 'all' ? 1 : 0) +
    (archetypeFilter !== 'all' ? 1 : 0) +
    (search.trim() ? 1 : 0);

  const clearAll = () => {
    setDomainFilter('all');
    setTypeFilter('all');
    setExpansionFilter('all');
    setSovereignFilter('all');
    setCostFilter('all');
    setKeywordFilter('all');
    setRarityFilter('all');
    setHybridFilter('all');
    setArchetypeFilter('all');
    setSearch('');
  };

  const btn = (active: boolean) => `btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}`;

  return (
    <main className="min-h-[100dvh] px-4 py-6 safe-pad" style={{ maxWidth: 1400, margin: '0 auto' }}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <div className="display text-2xl gold-bright">Card catalog</div>
          <div className="text-xs" style={{ color: 'var(--ink-dim)' }}>
            {ALL_CARDS.length} playable cards · {SOVEREIGNS.length} Sovereigns · Core Set: The Shattered Realms
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            className={btn(activeFilters > 0 || showFilters)}
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
          >
            ⚙ Filters{activeFilters ? ` (${activeFilters})` : ''}
          </button>
          <Link className="btn btn-ghost" href="/deckbuilder">
            ⚒ Deckbuilder
          </Link>
          <Link className="btn btn-ghost" href="/">
            ◂ Back to the table
          </Link>
        </div>
      </div>
      <div className="divider mb-4" />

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
            <span className="text-[11px] ml-3" style={{ color: 'var(--ink-dim)' }}>
              ⧉ {ALL_CARDS.filter((c) => !!c.secondaryDomain).length} hybrid cards require both of their domains in your deck
            </span>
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
            {EXPANSIONS.map((e) => (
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
            <span className="text-[11px] w-16" style={{ color: 'var(--ink-dim)' }}>Sovereign:</span>
            <button className={btn(sovereignFilter === 'all')} onClick={() => setSovereignFilter('all')}>all</button>
            {SOVEREIGNS.map((sv) => (
              <button
                key={sv.id}
                className={btn(sovereignFilter === sv.id)}
                onClick={() => setSovereignFilter(sv.id)}
                title={`Cards legal in ${sv.name}'s deck`}
              >
                <DomainSigil domain={sv.domain} size={12} />
                {sv.name.split(',')[0]}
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
            <span className="text-[11px] w-16" style={{ color: 'var(--ink-dim)' }}>Rarity:</span>
            <button className={btn(rarityFilter === 'all')} onClick={() => setRarityFilter('all')}>all</button>
            {RARITIES.map((r) => (
              <button key={r} className={btn(rarityFilter === r)} onClick={() => setRarityFilter(r)}>{r}</button>
            ))}
            <span className="text-[11px] ml-3" style={{ color: 'var(--ink-dim)' }}>Hybrid:</span>
            <button className={btn(hybridFilter === 'all')} onClick={() => setHybridFilter('all')}>all</button>
            <button className={btn(hybridFilter === 'hybrid')} onClick={() => setHybridFilter('hybrid')}>⧉ hybrids only</button>
            <button className={btn(hybridFilter === 'mono')} onClick={() => setHybridFilter('mono')}>single-domain</button>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-[11px] w-16" style={{ color: 'var(--ink-dim)' }}>Archetype:</span>
            <button className={btn(archetypeFilter === 'all')} onClick={() => setArchetypeFilter('all')}>all</button>
            {ARCHETYPES.map((a) => (
              <button
                key={a.id}
                className={btn(archetypeFilter === a.deckId)}
                onClick={() => setArchetypeFilter(a.deckId)}
                title={`${a.name} — ${a.objective}`}
              >
                {a.name}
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
  );
}

function shortDomain(d: DomainId): string {
  const name = DOMAIN_MAP[d].name;
  return name.replace('The ', '').replace('Dominion of ', '').replace('Wilds of the Eternal', 'Wilds');
}
