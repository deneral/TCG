'use client';
import Link from 'next/link';

import { useMemo, useState } from 'react';
import {
  ALL_CARDS,
  SOVEREIGNS,
  DOMAIN_MAP,
  TYPE_LABEL,
  DOMAIN_OF_SOVEREIGN,
} from '@/lib/game/registry';
import { validateDeck, cardLegalInDeck, type DeckValidation } from '@/lib/game/decks';
import { ARCHETYPES, COMBINATIONS } from '@/lib/game/archetypes';
import { CardView, DomainSigil } from '@/components/CardView';
import { CardInspector, type InspectState } from '@/components/ui/CardInspector';
import { DOMAIN_THEMES } from '@/components/ui/tokens';
import type { CardDef, DomainId } from '@/lib/game/types';
import { CFG } from '@/lib/game/constants';

// ============================================================
// Phase 3 deckbuilder: Sovereign, optional secondary domain,
// live legality, composition counters, copy tracking, save to
// localStorage and duel the AI with the finished deck.
// ============================================================

const STORAGE_KEY = 'eoet-phase3-custom-deck';
const PRIMARY_DOMAINS: DomainId[] = ['flame', 'wilds', 'umbral', 'astral', 'radiant'];
const TYPES = ['creature', 'temple', 'relic', 'miracle', 'intervention', 'ritual'] as const;

interface SavedDeck {
  sovereign: string;
  secondary: DomainId | null;
  counts: Record<string, number>;
  name: string;
}

export default function Deckbuilder() {
  // load the saved deck once, lazily, on the client (no effect-driven setState)
  const boot = useMemo<SavedDeck | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw) as SavedDeck;
      return SOVEREIGNS.some((sv) => sv.id === d.sovereign) ? d : null;
    } catch {
      return null;
    }
  }, []);

  const [sovereignId, setSovereignId] = useState(boot?.sovereign ?? 'aureth');
  const [secondary, setSecondary] = useState<DomainId | null>(boot?.secondary ?? null);
  const [counts, setCounts] = useState<Record<string, number>>(boot?.counts ?? {});
  const [deckName, setDeckName] = useState(boot?.name ?? 'My deck');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [inspect, setInspect] = useState<InspectState | null>(null);
  const [saved, setSaved] = useState(false);

  const primary = DOMAIN_OF_SOVEREIGN[sovereignId];

  const cardIds = useMemo(() => {
    const out: string[] = [];
    for (const [id, n] of Object.entries(counts)) {
      for (let i = 0; i < n; i++) out.push(id);
    }
    return out;
  }, [counts]);

  const validation: DeckValidation = useMemo(
    () => validateDeck(cardIds, sovereignId, secondary ?? undefined),
    [cardIds, sovereignId, secondary],
  );

  const toggle = (def: CardDef) => {
    setSaved(false);
    const cur = counts[def.id] ?? 0;
    const legal = cardLegalInDeck(def, primary, secondary ?? undefined);
    if (!legal.legal) return;
    const cap = def.legendary ? 1 : CFG.maxCopiesPerCard;
    if (cur >= cap) {
      const next = { ...counts };
      delete next[def.id];
      setCounts(next);
    } else {
      setCounts({ ...counts, [def.id]: cur + 1 });
    }
  };

  const removeCard = (id: string) => {
    setSaved(false);
    const cur = counts[id] ?? 0;
    const next = { ...counts };
    if (cur <= 1) delete next[id];
    else next[id] = cur - 1;
    setCounts(next);
  };

  const saveDeck = () => {
    const payload: SavedDeck = { sovereign: sovereignId, secondary, counts, name: deckName };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    setSaved(true);
  };

  const stripIllegal = (newPrimary: DomainId, newSecondary: DomainId | null) => {
    const next: Record<string, number> = {};
    for (const [cid, n] of Object.entries(counts)) {
      const def = ALL_CARDS.find((c) => c.id === cid);
      if (!def) continue;
      if (cardLegalInDeck(def, newPrimary, newSecondary ?? undefined).legal) next[cid] = n;
    }
    setCounts(next);
  };

  const changeSovereign = (id: string) => {
    setSovereignId(id);
    setSaved(false);
    stripIllegal(DOMAIN_OF_SOVEREIGN[id], secondary);
  };

  const changeSecondary = (d: DomainId | null) => {
    setSecondary(d);
    setSaved(false);
    stripIllegal(primary, d);
  };

  const visibleCards = useMemo(() => {
    let list = ALL_CARDS.filter((c) => cardLegalInDeck(c, primary, secondary ?? undefined).legal);
    if (typeFilter !== 'all') list = list.filter((c) => c.type === typeFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.text.toLowerCase().includes(q) ||
          c.subtypes.join(' ').toLowerCase().includes(q),
      );
    }
    return [...list].sort((a, b) => {
      const da = a.secondaryDomain ? 1 : 0;
      const db = b.secondaryDomain ? 1 : 0;
      if (da !== db) return db - da;
      return a.domain.localeCompare(b.domain) || a.essence - b.essence || a.name.localeCompare(b.name);
    });
  }, [primary, secondary, typeFilter, search]);

  const remaining = CFG.deckSize - cardIds.length;
  const c2 = validation.counts;
  const suggestedArchetypes = ARCHETYPES.filter((a) => a.domain === primary);
  const combo = COMBINATIONS.find(
    (c) =>
      (c.primary === primary && c.secondary === secondary) ||
      (c.primary === secondary && c.secondary === primary),
  );
  const btn = (active: boolean) => `btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}`;
  const canPlay = validation.ok;

  return (
    <main className="min-h-[100dvh] px-4 py-6 safe-pad" style={{ maxWidth: 1400, margin: '0 auto' }}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <div className="display text-2xl gold-bright">Deckbuilder</div>
          <div className="text-xs" style={{ color: 'var(--ink-dim)' }}>
            Two-domain construction — pick a Sovereign (primary domain), optionally one secondary domain
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canPlay ? (
            <Link
              className="btn btn-primary"
              href={`/?custom=${encodeURIComponent(JSON.stringify({ sovereign: sovereignId, secondary, counts, name: deckName }))}`}
            >
              ⚔ Duel with this deck
            </Link>
          ) : (
            <button className="btn btn-primary" disabled title="Fix the deck errors first">
              ⚔ Duel (finish the deck first)
            </button>
          )}
          <Link className="btn btn-ghost" href="/">
            ◂ Back
          </Link>
        </div>
      </div>
      <div className="divider mb-4" />

      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-4">
        <div className="flex flex-col gap-4">
          <div className="panel p-3">
            <div className="display text-sm gold mb-2">Sovereign — primary domain</div>
            <div className="grid grid-cols-1 gap-2">
              {SOVEREIGNS.map((sv) => {
                const theme = DOMAIN_THEMES[sv.domain as DomainId];
                const isSel = sv.id === sovereignId;
                return (
                  <button
                    key={sv.id}
                    className={['deck-card', isSel ? 'deck-card-selected' : ''].join(' ')}
                    style={{ borderColor: isSel ? 'var(--gold)' : `${theme.accent}44`, padding: 8 }}
                    onClick={() => changeSovereign(sv.id)}
                    role="button"
                    aria-pressed={isSel}
                  >
                    <div className="flex items-center gap-2">
                      <DomainSigil domain={sv.domain} size={14} />
                      <span className="text-sm font-semibold" style={{ color: theme.soft }}>{sv.name}</span>
                      {isSel ? <span className="gold ml-auto">◆</span> : null}
                    </div>
                    <div className="text-[10px] mt-1" style={{ color: 'var(--ink-dim)' }}>
                      {sv.passive.name} · {sv.power.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="panel p-3">
            <div className="display text-sm gold mb-2">Secondary domain (optional)</div>
            <div className="flex flex-wrap gap-2">
              <button className={btn(secondary === null)} onClick={() => changeSecondary(null)}>none (mono)</button>
              {PRIMARY_DOMAINS.filter((d) => d !== primary).map((d) => (
                <button key={d} className={btn(secondary === d)} onClick={() => changeSecondary(d)}>
                  <DomainSigil domain={d} size={12} />
                  {DOMAIN_MAP[d].name.replace('The ', '').replace('Dominion of ', '')}
                </button>
              ))}
            </div>
            <div className="text-[11px] mt-2" style={{ color: 'var(--ink-dim)' }}>
              {secondary
                ? `Hybrids of ${primary}+${secondary} unlock; up to ${CFG.maxSecondaryCards} ${DOMAIN_MAP[secondary].name} cards.`
                : `Mono-domain: only ${DOMAIN_MAP[primary].name} and Neutral cards.`}
            </div>
          </div>

          <div className="panel p-3">
            <div className="flex items-center gap-2 mb-2">
              <div className="display text-sm gold">Deck composition</div>
              <input
                className="ctl"
                style={{ marginLeft: 'auto', width: 140 }}
                value={deckName}
                onChange={(e) => setDeckName(e.target.value)}
                placeholder="deck name"
                aria-label="Deck name"
              />
            </div>
            <table className="w-full text-xs num">
              <tbody>
                <tr><td>Total cards</td><td style={{ color: c2.total === CFG.deckSize ? 'var(--gold)' : '#e2543e' }}>{c2.total} / {CFG.deckSize}</td></tr>
                <tr><td>Primary ({DOMAIN_MAP[primary].name})</td><td style={{ color: c2.primary >= CFG.minDomainCards ? 'var(--gold)' : '#e2543e' }}>{c2.primary} / {CFG.minDomainCards}+</td></tr>
                <tr><td>Secondary{secondary ? ` (${DOMAIN_MAP[secondary].name})` : ''}</td><td style={{ color: c2.secondary <= CFG.maxSecondaryCards ? 'var(--gold)' : '#e2543e' }}>{c2.secondary} / ≤{CFG.maxSecondaryCards}</td></tr>
                <tr><td>Neutral</td><td style={{ color: c2.neutral <= CFG.maxNeutralCards ? 'var(--gold)' : '#e2543e' }}>{c2.neutral} / ≤{CFG.maxNeutralCards}</td></tr>
                <tr><td>Hybrid cards</td><td style={{ color: 'var(--gold)' }}>{c2.hybrid}</td></tr>
                <tr><td>Remaining slots</td><td style={{ color: remaining >= 0 ? 'var(--gold)' : '#e2543e' }}>{remaining}</td></tr>
              </tbody>
            </table>
            {validation.errors.length > 0 ? (
              <div className="mt-2 p-2 rounded text-[11px]" style={{ background: 'rgba(226,84,62,0.12)', color: '#e88a76' }}>
                {validation.errors.slice(0, 4).map((e, i) => (<div key={i}>• {e}</div>))}
                {validation.errors.length > 4 ? <div>… {validation.errors.length - 4} more</div> : null}
              </div>
            ) : (
              <div className="mt-2 text-[11px]" style={{ color: 'var(--gold)' }}>✓ Legal deck — ready to duel</div>
            )}
            <button className="btn btn-ghost btn-sm mt-2" onClick={saveDeck}>{saved ? '✓ Saved' : 'Save deck'}</button>
          </div>

          <div className="panel p-3">
            <div className="display text-sm gold mb-2">{DOMAIN_MAP[primary].name} archetypes</div>
            <div className="flex flex-col gap-1.5">
              {suggestedArchetypes.map((a) => (
                <div key={a.id} className="text-[11px]">
                  <b style={{ color: DOMAIN_THEMES[a.domain].soft }}>{a.name}</b>
                  <span style={{ color: 'var(--ink-dim)' }}> — {a.tagline}</span>
                </div>
              ))}
              {secondary && combo ? (
                <div className="text-[11px] mt-1" style={{ color: 'var(--ink-soft)' }}>
                  <b>Combination: {combo.name}</b> — {combo.identity}
                </div>
              ) : null}
            </div>
          </div>

          <div className="panel p-3">
            <div className="display text-sm gold mb-2">Deck list ({cardIds.length})</div>
            {cardIds.length === 0 ? (
              <div className="text-[11px]" style={{ color: 'var(--ink-faint)' }}>Add cards from the catalog →</div>
            ) : (
              <div className="flex flex-col gap-1" style={{ maxHeight: 380, overflowY: 'auto' }}>
                {Object.entries(counts)
                  .sort((a, b) => {
                    const da = ALL_CARDS.find((c) => c.id === a[0])!;
                    const db = ALL_CARDS.find((c) => c.id === b[0])!;
                    return da.essence - db.essence || da.name.localeCompare(db.name);
                  })
                  .map(([id, n]) => {
                    const def = ALL_CARDS.find((c) => c.id === id)!;
                    return (
                      <div key={id} className="flex items-center gap-2 text-[11px]">
                        <button className="btn btn-ghost btn-sm" style={{ padding: '0 6px' }} onClick={() => removeCard(id)} aria-label={`Remove one ${def.name}`}>−</button>
                        <span className="num" style={{ color: 'var(--gold)' }}>{n}×</span>
                        <span>{def.essence}E</span>
                        <span className="truncate" style={{ color: def.secondaryDomain ? DOMAIN_THEMES[def.secondaryDomain as DomainId].soft : 'var(--ink-soft)' }}>
                          {def.name}{def.secondaryDomain ? ' ⧉' : ''}
                        </span>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>

        <div className="panel p-3">
          <div className="flex flex-wrap gap-2 items-center mb-3">
            <span className="text-[11px]" style={{ color: 'var(--ink-dim)' }}>Type:</span>
            <button className={btn(typeFilter === 'all')} onClick={() => setTypeFilter('all')}>all</button>
            {TYPES.map((t) => (
              <button key={t} className={btn(typeFilter === t)} onClick={() => setTypeFilter(t)}>{TYPE_LABEL[t]}</button>
            ))}
            <input
              className="ctl"
              style={{ marginLeft: 'auto', width: 220 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="search…"
              aria-label="Search cards"
            />
          </div>
          <div className="text-[11px] mb-2 num" style={{ color: 'var(--ink-dim)' }}>
            {visibleCards.length} legal cards for {DOMAIN_MAP[primary].name}
            {secondary ? ` + ${DOMAIN_MAP[secondary].name}` : ''} — click to add (⧉ = hybrid, needs both domains)
          </div>
          <div className="flex flex-wrap gap-2.5 justify-center" style={{ maxHeight: '72dvh', overflowY: 'auto', padding: 4 }}>
            {visibleCards.map((def) => {
              const inDeck = counts[def.id] ?? 0;
              const maxed = inDeck >= (def.legendary ? 1 : CFG.maxCopiesPerCard);
              return (
                <div key={def.id} className="relative" style={{ opacity: maxed ? 0.45 : 1, width: 148 }}>
                  <CardView def={def} size="sm" onInspect={() => setInspect({ def })} onClick={() => toggle(def)} />
                  {inDeck > 0 ? <span className="copies-badge num">{inDeck}× in deck</span> : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <CardInspector inspection={inspect} onClose={() => setInspect(null)} />
    </main>
  );
}
