'use client';

import { useMemo, useState } from 'react';
import { useApp } from '@/components/app/AppProvider';
import { ScreenFrame } from '@/components/app/ScreenFrame';
import { CardView, DomainSigil } from '@/components/CardView';
import { CardInspector, type InspectState } from '@/components/ui/CardInspector';
import { DomainArt } from '@/components/ui/CardArtwork';
import { DOMAIN_THEMES } from '@/components/ui/tokens';
import { ALL_CARDS, SOVEREIGNS, TYPE_LABEL, getCard } from '@/lib/game/registry';
import { validateDeck } from '@/lib/game/decks';
import { analyzeDeck, onTheme } from '@/lib/game/deckStats';
import { CFG } from '@/lib/game/constants';
import type { CardType, DomainId } from '@/lib/game/types';
import type { CustomDeck } from '@/lib/storage';

const TYPES: ('all' | CardType)[] = ['all', 'creature', 'miracle', 'intervention', 'temple', 'relic', 'ritual'];
const COSTS = ['all', '0-1', '2', '3', '4', '5+'] as const;

function costOk(essence: number, f: (typeof COSTS)[number]): boolean {
  if (f === 'all') return true;
  if (f === '0-1') return essence <= 1;
  if (f === '5+') return essence >= 5;
  return essence === Number(f);
}

function newId(): string {
  return `d${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
}

export function DeckbuilderScreen({ deckId, onBack }: { deckId: string; onBack: () => void }) {
  const { customDecks, saveDeck } = useApp();
  const existing = customDecks.find((d) => d.id === deckId);
  const [id] = useState(existing?.id ?? newId());
  const [sovereign, setSovereign] = useState<string | null>(existing?.sovereign ?? null);
  const [name, setName] = useState(existing?.name ?? 'New deck');
  const [counts, setCounts] = useState<Record<string, number>>(Object.fromEntries(existing?.list ?? []));
  const [type, setType] = useState<'all' | CardType>('all');
  const [cost, setCost] = useState<(typeof COSTS)[number]>('all');
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'pool' | 'deck'>('pool');
  const [inspect, setInspect] = useState<InspectState | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);

  const sov = sovereign ? SOVEREIGNS.find((s) => s.id === sovereign) ?? null : null;

  const ids = useMemo(() => Object.entries(counts).flatMap(([cid, n]) => Array(n).fill(cid) as string[]), [counts]);
  const defs = useMemo(() => ids.map(getCard), [ids]);
  const stats = useMemo(() => analyzeDeck(defs), [defs]);
  const verdict = useMemo(() => (sovereign ? validateDeck(ids, sovereign) : null), [ids, sovereign]);

  const pool = useMemo(() => {
    if (!sov) return [];
    const q = query.trim().toLowerCase();
    return ALL_CARDS.filter((c) => (c.domain === sov.domain || c.domain === 'neutral') && (type === 'all' || c.type === type) && costOk(c.essence, cost) &&
      (!q || c.name.toLowerCase().includes(q) || c.text.toLowerCase().includes(q) || c.subtypes.join(' ').toLowerCase().includes(q)))
      .sort((a, b) => a.essence - b.essence || a.name.localeCompare(b.name));
  }, [sov, type, cost, query]);

  const total = ids.length;
  const neutralCount = defs.filter((d) => d.domain === 'neutral').length;
  const domainCount = total - neutralCount;
  const maxFor = (cid: string) => (getCard(cid).legendary ? 1 : CFG.maxCopiesPerCard);

  const add = (cid: string) => {
    const def = getCard(cid);
    if (total >= CFG.deckSize || (counts[cid] ?? 0) >= maxFor(cid)) return;
    if (def.domain === 'neutral' && neutralCount >= CFG.maxNeutralCards) return;
    setCounts((c) => ({ ...c, [cid]: (c[cid] ?? 0) + 1 }));
    setDirty(true);
  };
  const remove = (cid: string) => {
    setCounts((c) => {
      const n = (c[cid] ?? 0) - 1;
      const next = { ...c };
      if (n <= 0) delete next[cid]; else next[cid] = n;
      return next;
    });
    setDirty(true);
  };
  const save = () => {
    if (!sovereign) return;
    const deck: CustomDeck = { id, name: name.trim() || 'Untitled deck', sovereign, list: Object.entries(counts), updatedAt: Date.now() };
    saveDeck(deck);
    setDirty(false);
    setSavedAt(Date.now());
  };

  // ---- step 1: choose a Sovereign ----
  if (!sov) {
    return (
      <ScreenFrame title="Choose a Sovereign" subtitle="Your Sovereign decides which domain you draw from" onBack={onBack} wide>
        <div className="sov-pick">
          {SOVEREIGNS.map((s) => {
            const theme = DOMAIN_THEMES[s.domain as DomainId];
            return (
              <button key={s.id} className="sov-card" style={{ borderColor: `${theme.accent}66` }} onClick={() => setSovereign(s.id)}>
                <div className="sov-card-art"><DomainArt domain={s.domain as DomainId} seedKey={`sov-${s.id}`} className="w-full h-full" /></div>
                <div className="sov-card-body">
                  <div className="display" style={{ color: theme.soft, fontSize: 18 }}><DomainSigil domain={s.domain} size={16} /> {s.name.split(',')[0]}</div>
                  <div className="sov-card-title">{s.title}</div>
                  <div className="sov-card-rule"><b>{s.passive.name}.</b> {s.passive.text}</div>
                  <div className="sov-card-rule"><b>{s.power.name}.</b> {s.power.text}</div>
                </div>
              </button>
            );
          })}
        </div>
      </ScreenFrame>
    );
  }

  const theme = DOMAIN_THEMES[sov.domain as DomainId];
  const rows = Object.entries(counts).map(([cid, n]) => ({ def: getCard(cid), n })).sort((a, b) => a.def.essence - b.def.essence || a.def.name.localeCompare(b.def.name));
  const maxCurve = Math.max(...stats.curve, 1);
  const hardErrors = (verdict?.errors ?? []).filter((e) => !e.startsWith('Deck must contain exactly'));
  const legal = verdict?.ok === true;

  return (
    <ScreenFrame
      title="Deckbuilder"
      subtitle={`${sov.name.split(',')[0]} · ${sov.title}`}
      onBack={() => { if (!dirty || confirm('Leave without saving?')) onBack(); }}
      actions={<button className="btn btn-primary" onClick={save} disabled={!dirty && savedAt !== null}>{savedAt && !dirty ? 'Saved ✓' : 'Save'}</button>}
      wide
    >
      <div className="builder-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'pool'} className={['seg', tab === 'pool' ? 'seg-on' : ''].join(' ')} onClick={() => setTab('pool')}>Cards</button>
        <button role="tab" aria-selected={tab === 'deck'} className={['seg', tab === 'deck' ? 'seg-on' : ''].join(' ')} onClick={() => setTab('deck')}>Deck · {total}/{CFG.deckSize}</button>
      </div>
      <div className="builder">
        <section className={['builder-pool', tab === 'pool' ? '' : 'builder-hidden'].join(' ')} aria-label="Card pool">
          <div className="builder-filters">
            <input className="search" type="search" placeholder="Search name or text" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search cards" />
            <div className="chips">
              {TYPES.map((t) => (
                <button key={t} className={['chip-btn', type === t ? 'chip-on' : ''].join(' ')} onClick={() => setType(t)}>{t === 'all' ? 'All' : TYPE_LABEL[t]}</button>
              ))}
            </div>
            <div className="chips">
              {COSTS.map((c) => (
                <button key={c} className={['chip-btn', cost === c ? 'chip-on' : ''].join(' ')} onClick={() => setCost(c)}>{c === 'all' ? 'Any cost' : `${c}◆`}</button>
              ))}
            </div>
          </div>
          <div className="pool-grid">
            {pool.map((c) => {
              const n = counts[c.id] ?? 0;
              const full = n >= maxFor(c.id) || total >= CFG.deckSize || (c.domain === 'neutral' && neutralCount >= CFG.maxNeutralCards);
              return (
                <div key={c.id} className="pool-item">
                  <CardView def={c} size="sm" dimmed={full && n === 0} selected={n > 0} onClick={() => add(c.id)} onInspect={() => setInspect({ def: c })} />
                  {n > 0 ? <span className="copies-badge num">×{n}</span> : null}
                  {onTheme(c, sov.domain as DomainId) ? <span className="theme-badge" title="On-theme for this domain">✦</span> : null}
                </div>
              );
            })}
            {pool.length === 0 ? <div className="empty">No cards match.</div> : null}
          </div>
        </section>

        <aside className={['builder-deck', tab === 'deck' ? '' : 'builder-hidden'].join(' ')} aria-label="Your deck">
          <input className="deck-name" value={name} maxLength={40} onChange={(e) => { setName(e.target.value); setDirty(true); }} aria-label="Deck name" style={{ borderColor: `${theme.accent}66` }} />
          <div className="count-bar" aria-label={`${total} of ${CFG.deckSize} cards`}>
            <div className="count-fill" style={{ width: `${(total / CFG.deckSize) * 100}%`, background: legal ? 'linear-gradient(90deg,#4f8f55,#8fd29a)' : 'linear-gradient(90deg,#8a6a1e,#d4af37)' }} />
            <span className="count-text num">{total} / {CFG.deckSize}</span>
          </div>
          <div className="deck-meta">
            <span className="chip">Domain {domainCount} <i>(min {CFG.minDomainCards})</i></span>
            <span className="chip">Neutral {neutralCount} <i>(max {CFG.maxNeutralCards})</i></span>
            <span className="chip">Avg cost {stats.avgCost.toFixed(1)}</span>
          </div>
          <div className="deck-plan">{stats.plan}</div>

          <div className="curve" aria-label="Mana curve">
            {stats.curve.map((n, i) => (
              <div key={i} className="curve-col" title={`${i === 6 ? '6+' : i} Essence: ${n}`}>
                <span className="num curve-n">{n}</span>
                <div className="curve-bar" style={{ height: `${(n / maxCurve) * 44}px`, minHeight: n ? 3 : 0 }} />
                <span className="curve-x">{i === 6 ? '6+' : i}</span>
              </div>
            ))}
          </div>
          <div className="deck-meta">
            <span className="chip">Creatures {stats.creatures}</span>
            <span className="chip">Spells {stats.spells}</span>
            <span className="chip">Permanents {stats.permanents}</span>
            <span className="chip">Interaction {stats.interaction}</span>
          </div>
          {stats.tags.length ? (
            <div className="deck-meta" aria-label="Synergy tags">
              {stats.tags.map((t) => <span key={t.tag} className="chip chip-tag">{t.tag} ×{t.count}</span>)}
            </div>
          ) : null}
          <div className="deck-sov"><b>{sov.passive.name}:</b> {sov.passive.text}<br /><b>{sov.power.name}:</b> {sov.power.text}</div>

          {hardErrors.length ? <ul className="deck-errors" role="alert">{hardErrors.map((e) => <li key={e}>{e}</li>)}</ul> : null}
          {total < CFG.deckSize ? <div className="deck-hint">Add {CFG.deckSize - total} more card{CFG.deckSize - total === 1 ? '' : 's'} to play this deck.</div> : legal ? <div className="deck-ok">✓ Legal deck — ready to play</div> : null}

          <ul className="deck-rows">
            {rows.map(({ def, n }) => (
              <li key={def.id} className="deck-row">
                <button className="row-main" onClick={() => setInspect({ def })} aria-label={`Inspect ${def.name}`}>
                  <span className="row-cost num">{def.essence}</span>
                  <span className="row-name">{def.name}</span>
                  <span className="row-type">{TYPE_LABEL[def.type]}</span>
                </button>
                <button className="step" onClick={() => remove(def.id)} aria-label={`Remove one ${def.name}`}>−</button>
                <span className="row-n num">{n}</span>
                <button className="step" onClick={() => add(def.id)} aria-label={`Add one ${def.name}`} disabled={n >= maxFor(def.id) || total >= CFG.deckSize}>+</button>
              </li>
            ))}
            {rows.length === 0 ? <li className="empty">Tap cards on the left to add them.</li> : null}
          </ul>
        </aside>
      </div>
      <CardInspector inspection={inspect} onClose={() => setInspect(null)} />
    </ScreenFrame>
  );
}
