'use client';

import type { CardDef, Keyword, Perm, GameState } from '@/lib/game/types';
import { KEYWORD_TEXT } from '@/lib/game/types';
import { CARD_MAP, TYPE_LABEL } from '@/lib/game/registry';
import { eff } from '@/lib/game/core';

// ============================================================
// Card visuals — typographic cards with domain sigils (dark gold)
// ============================================================

export function DomainSigil({ domain, size = 16 }: { domain: string; size?: number }) {
  const cls = `sigil-${domain}`;
  if (domain === 'flame') {
    return (
      <svg className={cls} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
        <path d="M12 22 C12 16 7 14 7 8 C7 4 10 2 12 2 C11 4 13 5 14 7 C16 10 17 12 17 15 C17 19 14 20 12 22 Z" fill="currentColor" stroke="none" opacity="0.35" />
        <path d="M12 22 C12 17 9 15 9 11 C9 8 11 6 12 5" />
      </svg>
    );
  }
  if (domain === 'wilds') {
    return (
      <svg className={cls} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 22 V8" />
        <path d="M12 12 C12 6 7 4 3 4 C3 10 7 12 12 12 Z" fill="currentColor" stroke="none" opacity="0.85" />
        <path d="M12 14 C12 9 17 8 21 8 C21 13 17 14 12 14 Z" fill="currentColor" stroke="none" opacity="0.6" />
      </svg>
    );
  }
  if (domain === 'umbral') {
    return (
      <svg className={cls} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="9" cy="10" r="1.6" fill="currentColor" />
        <circle cx="15" cy="10" r="1.6" fill="currentColor" />
        <path d="M9 16 h6" />
      </svg>
    );
  }
  if (domain === 'astral') {
    return (
      <svg className={cls} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z" />
      </svg>
    );
  }
  if (domain === 'radiant') {
    return (
      <svg className={cls} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" opacity="0.9" />
        <path d="M12 2 v3 M12 19 v3 M2 12 h3 M19 12 h3 M4.9 4.9 l2.1 2.1 M17 17 l2.1 2.1 M19.1 4.9 l-2.1 2.1 M7 17 l-2.1 2.1" />
      </svg>
    );
  }
  return (
    <svg className={cls} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.2 L14.4 12 L12 16.8 L9.6 12 Z" fill="currentColor" stroke="none" opacity="0.8" />
    </svg>
  );
}

export function kwLabel(k: Keyword): string {
  if (k.id === 'ward') return `Ward ${k.x ?? 1}`;
  const map: Record<string, string> = {
    trample: 'Trample',
    flying: 'Flying',
    reach: 'Reach',
    vigilance: 'Vigilance',
    haste: 'Haste',
    firstStrike: 'First Strike',
    lifelink: 'Lifelink',
    deathtouch: 'Deathtouch',
    guard: 'Guard',
  };
  return map[k.id] ?? k.id;
}

export function KeywordBadges({ kws }: { kws: Keyword[] }) {
  if (kws.length === 0) return null;
  return (
    <div>
      {kws.map((k, i) => (
        <span key={i} className="kw" title={KEYWORD_TEXT[k.id].replace('X', String(k.x ?? 1))}>
          {kwLabel(k)}
        </span>
      ))}
    </div>
  );
}

function getDef(cardId: string): CardDef {
  return CARD_MAP[cardId] ?? {
    id: cardId,
    name: cardId,
    type: 'creature',
    domain: 'neutral',
    subtypes: [],
    expansion: 'core',
    essence: 0,
    rarity: 'common',
    text: '',
  };
}

/** A hand / catalog card from a definition. */
export function CardView({
  def,
  playable,
  onClick,
  dimmed,
}: {
  def: CardDef;
  playable?: boolean;
  onClick?: () => void;
  dimmed?: boolean;
}) {
  return (
    <div
      className={['card', playable ? 'playable' : '', dimmed ? 'dimmed' : ''].join(' ')}
      onClick={playable ? onClick : undefined}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="cost-orb shrink-0" title={`Essence cost ${def.essence}`}>
          {def.essence}
        </div>
        <div className="flex items-center gap-1">
          {def.echo ? (
            <span
              className="kw"
              title={`Echo cost ${def.echo}`}
              style={{ color: 'var(--echo)', borderColor: 'rgba(127,196,201,.45)' }}
            >
              ◈ {def.echo}
            </span>
          ) : null}
          <DomainSigil domain={def.domain} size={13} />
          {def.legendary ? <span className="kw" title="Legendary — one copy per battlefield">★</span> : null}
        </div>
      </div>
      <div className="card-name mt-0.5">{def.name}</div>
      <div className="card-type">
        {TYPE_LABEL[def.type]} · {def.subtypes.join(' ')}
      </div>
      <KeywordBadges kws={def.keywords ?? []} />
      <div className="card-text mt-1">{def.text}</div>
      {def.type === 'creature' ? (
        <div className="statline mt-1">
          <span className="atk">{def.atk}</span>
          <span className="hpstat">{def.hp}</span>
        </div>
      ) : null}
    </div>
  );
}

/** A battlefield permanent with live state. */
export function PermView({
  s,
  perm,
  onClick,
  targetable,
  selected,
  attacking,
  blocking,
  label,
}: {
  s: GameState;
  perm: Perm;
  onClick?: () => void;
  targetable?: boolean;
  selected?: boolean;
  attacking?: boolean;
  blocking?: boolean;
  label?: string;
}) {
  const view = getDef(perm.cardId);
  const e = eff(s, perm);
  const dmg = perm.markedDamage;
  const isToken = perm.cardId.startsWith('TKN-');
  return (
    <div
      className={[
        'card',
        perm.exhausted ? 'exhausted' : '',
        perm.sick ? 'sick-card' : '',
        targetable ? 'targetable' : '',
        selected ? 'selected' : '',
        attacking ? 'attacking' : '',
        blocking ? 'blocking' : '',
        isToken ? 'card-token' : '',
        onClick ? 'playable' : '',
      ].join(' ')}
      onClick={onClick}
    >
      {dmg > 0 ? <div className="dmg-badge">−{dmg}</div> : null}
      {perm.counters > 0 ? <div className="counter-badge">{perm.counters}</div> : null}
      <div className="flex items-start justify-between">
        <div className="cost-orb shrink-0" style={{ width: 15, height: 15, fontSize: 9 }}>
          {isToken ? 'T' : view.essence}
        </div>
        <DomainSigil domain={view.domain} size={12} />
      </div>
      <div className="card-name mt-0.5">{view.name}</div>
      <div className="card-type">
        {perm.type === 'creature' ? 'Creature' : perm.type === 'temple' ? 'Temple' : perm.type === 'relic' ? 'Relic' : 'Ritual'}
        {view.subtypes.length ? ` · ${view.subtypes.join(' ')}` : ''}
      </div>
      <KeywordBadges kws={e.kws} />
      {perm.equipment && perm.attachedTo === undefined ? (
        <div className="card-text mt-1" style={{ color: 'var(--ink-dim)' }}>
          unattached
        </div>
      ) : (
        <div className="card-text mt-1">{view.text}</div>
      )}
      {perm.type === 'creature' ? (
        <div className="statline mt-1">
          <span className="atk">{e.atk}</span>
          <span style={{ fontSize: 9, color: 'var(--ink-dim)' }}>{label ?? ''}</span>
          <span className="hpstat">{e.hp}</span>
        </div>
      ) : null}
    </div>
  );
}
