'use client';

import { useMemo, useState } from 'react';
import { useApp } from '@/components/app/AppProvider';
import { ScreenFrame } from '@/components/app/ScreenFrame';
import { CardView } from '@/components/CardView';
import { CardInspector, type InspectState } from '@/components/ui/CardInspector';
import { DOMAIN_THEMES } from '@/components/ui/tokens';
import { ALL_CARDS, TYPE_LABEL, getCard, SOVEREIGN_CANDIDATES } from '@/lib/game/registry';
import { validateDeck, cardLegalForSovereign, type TestDeck } from '@/lib/game/decks';
import { colorsOfCard, colorsOfSovereign, COLOR_META, colorLabel } from '@/lib/game/colors';
import { analyzeDeck } from '@/lib/game/deckStats';
import { CFG } from '@/lib/game/constants';
import type { CardType } from '@/lib/game/types';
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
  const [sovQuery, setSovQuery] = useState('');
  const [inspect, setInspect] = useState<InspectState | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);

  const sov = sovereign ? getCard(sovereign) : null;
  const sovColors = useMemo(() => (sovereign ? colorsOfSovereign(sovereign) : []), [sovereign]);

  const ids = useMemo(() => Object.entries(counts).flatMap(([cid, n]) => Array(n).fill(cid) as string[]), [counts]);
  const defs = useMemo(() => ids.map(getCard), [ids]);
  const stats = useMemo(() => analyzeDeck(defs), [defs]);
  const verdict = useMemo(
    () => (sovereign ? validateDeck(ids, sovereign) : null),
    [ids, sovereign],
  );

  const pool = useMemo(() => {
    if (!sov || !sovereign) return [];
    const q = query.trim().toLowerCase();
    return ALL_CARDS.filter(
      (c) =>
        c.id !== sovereign && // the Sovereign never appears in its own main deck
        cardLegalForSovereign(c.id, sovereign) &&
        (type === 'all' || c.type === type) &&
        costOk(c.essence, cost) &&
        (!q || c.name.toLowerCase().includes(q) || c.text.toLowerCase().includes(q) || c.subtypes.join(' ').toLowerCase().includes(q)),
    ).sort((a, b) => a.essence - b.essence || a.name.localeCompare(b.name));
  }, [sov, sovereign, type, cost, query]);

  const sovCandidates = useMemo(() => {
    const q = sovQuery.trim().toLowerCase();
    return SOVEREIGN_CANDIDATES.filter(
      (c) =>
        !q || c.name.toLowerCase().includes(q) || c.text.toLowerCase().includes(q) || c.subtypes.join(' ').toLowerCase().includes(q),
    ).sort((a, b) => a.essence - b.essence || a.name.localeCompare(b.name));
  }, [sovQuery]);

  const total = ids.length;
  const neutralCount = defs.filter((d) => colorsOfCard(d).length === 0).length;
  const maxFor = (cid: string) => (getCard(cid).legendary ? 1 : CFG.maxCopiesPerCard);

  const add = (cid: string) => {
    if (!sovereign || cid === sovereign) return; // the Sovereign cannot join its own deck
    if (!cardLegalForSovereign(cid, sovereign)) return; // out-of-pool cards cannot be added
    if (total >= CFG.deckSize || (counts[cid] ?? 0) >= maxFor(cid)) return;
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
    const deck: CustomDeck = {
      id,
      name: name.trim() || 'Untitled deck',
      sovereign,
      list: Object.entries(counts),
      updatedAt: Date.now(),
    };
    saveDeck(deck);
    setDirty(false);
    setSavedAt(Date.now());
  };

  // ---- step 1: choose a Sovereign creature ----
  if (!sov) {
    return (
      <ScreenFrame
        title="Choose a Sovereign"
        subtitle="Any creature can command your deck — its colors set the cards you may play, its static effects are always active and its activated abilities are yours from the Sovereign zone"
        onBack={onBack}
        wide
      >
        <div className="builder-filters mb-3">
          <input
            className="search"
            type="search"
            placeholder="Search creatures by name or ability"
            value={sovQuery}
            onChange={(e) => setSovQuery(e.target.value)}
            aria-label="Search Sovereign candidates"
          />
        </div>
        <div className="pool-grid">
          {sovCandidates.map((c) => {
            const theme = DOMAIN_THEMES[c.domain];
            const colors = colorsOfCard(c);
            const hasAbility = (c.activated ?? []).length > 0 || !!c.static;
            return (
              <div key={c.id} className="pool-item">
                <CardView def={c} size="sm" selected={false} onClick={() => { setSovereign(c.id); setDirty(true); }} onInspect={() => setInspect({ def: c })} />
                <div className="sov-hint" style={{ color: colors.length ? COLOR_META[colors[0]].soft : 'var(--ink-dim)' }}>
                  {colors.length ? colorLabel(colors) : 'Colorless — Neutral cards only'}
                  {hasAbility ? ' · has Sovereign abilities' : ''}
                  {' · '}
                  <span style={{ color: theme.soft }}>{c.atk}/{c.hp}</span>
                </div>
              </div>
            );
          })}
          {sovCandidates.length === 0 ? <div className="empty">No creatures match.</div> : null}
        </div>
        <CardInspector inspection={inspect} onClose={() => setInspect(null)} />
      </ScreenFrame>
    );
  }

  const theme = DOMAIN_THEMES[sov.domain];
  const rows = Object.entries(counts)
    .map(([cid, n]) => ({ def: getCard(cid), n }))
    .sort((a, b) => a.def.essence - b.def.essence || a.def.name.localeCompare(b.def.name));
  const maxCurve = Math.max(...stats.curve, 1);
  const hardErrors = (verdict?.errors ?? []).filter((e) => !e.startsWith('Deck must contain exactly'));
  const legal = verdict?.ok === true;
  const perColor = verdict?.counts.perColor;

  return (
    <ScreenFrame
      title="Deckbuilder"
      subtitle={`${sov.name} · Sovereign · ${colorLabel(sovColors)}`}
      onBack={() => { if (!dirty || confirm('Leave without saving?')) onBack(); }}
      actions={<button className="btn btn-primary" onClick={save} disabled={!dirty && savedAt !== null}>{savedAt && !dirty ? 'Saved ✓' : 'Save'}</button>}
      wide
    >
      {/* ---- Sovereign summary (Phase 5) ---- */}
      <div className="panel identity-bar" role="group" aria-label="Deck Sovereign">
        <div className="identity-summary">
          <div className="display text-sm gold">{sov.name.toUpperCase()} — SOVEREIGN</div>
          <div className="text-[11px] mt-0.5" style={{ color: 'var(--ink-dim)' }}>
            Permitted colors: <b>{colorLabel(sovColors)}</b>
            {sovColors.length > 0 ? ' (any card sharing at least one color) + Neutral' : ' — only Neutral cards are legal'}
          </div>
        </div>
        <div className="identity-chips">
          {sovColors.map((x) => (
            <span
              key={x}
              className="identity-chip identity-on identity-lead"
              style={{ borderColor: COLOR_META[x].color }}
              title={`${COLOR_META[x].name} — color of your Sovereign`}
            >
              <span className="identity-dot" style={{ background: `linear-gradient(135deg, ${COLOR_META[x].soft}, ${COLOR_META[x].color})`, boxShadow: `0 0 6px ${COLOR_META[x].color}cc` }} />
              <span style={{ color: COLOR_META[x].soft }}>{COLOR_META[x].name}</span>
            </span>
          ))}
          <button className="btn btn-ghost btn-sm" onClick={() => { if (!dirty || confirm('Change Sovereign? Unsaved edits are kept in the card list.')) { setSovereign(null); setSovQuery(''); } }}>
            Change Sovereign
          </button>
        </div>
      </div>

      <div className="builder-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'pool'} className={['seg', tab === 'pool' ? 'seg-on' : ''].join(' ')} onClick={() => setTab('pool')}>Cards</button>
        <button role="tab" aria-selected={tab === 'deck'} className={['seg', tab === 'deck' ? 'seg-on' : ''].join(' ')} onClick={() => setTab('deck')}>Deck · {total}/{CFG.deckSize} (+1 Sovereign)</button>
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
              const full = n >= maxFor(c.id) || total >= CFG.deckSize;
              return (
                <div key={c.id} className="pool-item">
                  <CardView def={c} size="sm" dimmed={full && n === 0} selected={n > 0} onClick={() => add(c.id)} onInspect={() => setInspect({ def: c })} />
                  {n > 0 ? <span className="copies-badge num">×{n}</span> : null}
                </div>
              );
            })}
            {pool.length === 0 ? <div className="empty">No cards match — remember: only cards sharing a color with {sov.name.split(',')[0]} (or Neutral cards) are legal.</div> : null}
          </div>
        </section>

        <aside className={['builder-deck', tab === 'deck' ? '' : 'builder-hidden'].join(' ')} aria-label="Your deck">
          <input className="deck-name" value={name} maxLength={40} onChange={(e) => { setName(e.target.value); setDirty(true); }} aria-label="Deck name" style={{ borderColor: `${theme.accent}66` }} />
          <div className="count-bar" aria-label={`${total} of ${CFG.deckSize} cards`}>
            <div className="count-fill" style={{ width: `${(total / CFG.deckSize) * 100}%`, background: legal ? 'linear-gradient(90deg,#4f8f55,#8fd29a)' : 'linear-gradient(90deg,#8a6a1e,#d4af37)' }} />
            <span className="count-text num">{total} / {CFG.deckSize}</span>
          </div>
          <div className="deck-meta">
            <span className="chip">Neutral {neutralCount}</span>
            <span className="chip">Avg cost {stats.avgCost.toFixed(1)}</span>
            <span className="chip">{sov.name.split(',')[0]} + 1</span>
          </div>

          {/* per-color breakdown of the current deck */}
          {perColor ? (
            <div className="deck-meta" aria-label="Cards per color">
              {sovColors.map((x) => (
                <span key={x} className="chip identity-chip-count">
                  <span className="identity-dot" style={{ background: `linear-gradient(135deg, ${COLOR_META[x].soft}, ${COLOR_META[x].color})` }} />
                  {COLOR_META[x].name} {perColor[x]}
                </span>
              ))}
              <span className="chip">Neutral {neutralCount}</span>
            </div>
          ) : null}

          <div className="deck-plan">{stats.plan}</div>

          <div className="curve" aria-label="Essence curve">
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
          <div className="deck-sov">
            <b>{sov.name}</b> commands from the Sovereign zone.
            {sov.static ? <><br /><b>Passive (always active):</b> {sov.static.text}</> : null}
            {(sov.activated ?? []).map((ab) => (
              <span key={ab.name}><br /><b>{ab.name}:</b> {ab.text}</span>
            ))}
          </div>

          {hardErrors.length ? <ul className="deck-errors" role="alert">{hardErrors.map((e) => <li key={e}>{e}</li>)}</ul> : null}
          {total < CFG.deckSize ? <div className="deck-hint">Add {CFG.deckSize - total} more card{CFG.deckSize - total === 1 ? '' : 's'} to play this deck.</div> : legal ? <div className="deck-ok">✓ Legal deck — ready to play</div> : null}
          {verdict && !verdict.ok && total >= CFG.deckSize ? (
            <div className="deck-hint">Resolve the highlighted problems above — off-color cards stay in the deck until you remove them.</div>
          ) : null}

          <ul className="deck-rows">
            {rows.map(({ def, n }) => {
              const outOfPool = !cardLegalForSovereign(def.id, sovereign!);
              const isSovereignCard = def.id === sovereign;
              return (
                <li key={def.id} className={['deck-row', outOfPool || isSovereignCard ? 'deck-row-illegal' : ''].join(' ')}>
                  <button className="row-main" onClick={() => setInspect({ def })} aria-label={`Inspect ${def.name}`}>
                    <span className="row-cost num">{def.essence}</span>
                    <span className="row-name">{def.name}</span>
                    <span className="row-type">{TYPE_LABEL[def.type]}</span>
                    {isSovereignCard ? (
                      <span className="row-flag" title="This card is your Sovereign — remove it from the main deck">⚠</span>
                    ) : outOfPool ? (
                      <span className="row-flag" title={`Shares no color with the Sovereign (${colorLabel(sovColors)})`}>⚠</span>
                    ) : null}
                  </button>
                  <button className="step" onClick={() => remove(def.id)} aria-label={`Remove one ${def.name}`}>−</button>
                  <span className="row-n num">{n}</span>
                  <button className="step" onClick={() => add(def.id)} aria-label={`Add one ${def.name}`} disabled={n >= maxFor(def.id) || total >= CFG.deckSize || outOfPool || isSovereignCard}>+</button>
                </li>
              );
            })}
            {rows.length === 0 ? <li className="empty">Tap cards on the left to add them.</li> : null}
          </ul>
        </aside>
      </div>
      <CardInspector inspection={inspect} onClose={() => setInspect(null)} />
    </ScreenFrame>
  );
}

export type { TestDeck };
