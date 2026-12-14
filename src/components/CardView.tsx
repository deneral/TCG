'use client';

import { useRef } from 'react';
import type { CardDef, DomainId, GameState, Keyword, Perm, PlayerId } from '@/lib/game/types';
import { KEYWORD_TEXT } from '@/lib/game/types';
import { CARD_MAP, DOMAIN_MAP, SOVEREIGN_MAP, TYPE_LABEL } from '@/lib/game/registry';
import { eff } from '@/lib/game/core';

// ============================================================
// Card visuals — typographic cards with domain colors (dark gold)
// Domain identity: every card carries its domain's color on the
// border, the name and a tint strip at the top.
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

export function kwExplain(k: Keyword): string {
  return KEYWORD_TEXT[k.id].replace('X', String(k.x ?? 1)).replace(/^[A-Za-z ]+— /, '');
}

/** Domain accent: border, text and tint for a domain. */
export function domainAccent(domain: string): { color: string; border: string; bg: string } {
  const dom = DOMAIN_MAP[(domain as DomainId) in DOMAIN_MAP ? (domain as DomainId) : 'neutral'];
  return {
    color: dom.color,
    border: `${dom.color}88`,
    bg: `linear-gradient(172deg, ${dom.color}22 0%, #16110c 62%)`,
  };
}

// ------------------------------------------------------------
// Inspect interaction: hover for a moment, long-press, or a plain
// tap when the card has no game action → magnified preview.
// ------------------------------------------------------------

function useInspect(onInspect?: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);
  const clear = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };
  if (!onInspect) {
    return {
      clickWrap: undefined,
      hover: {} as React.DOMAttributes<HTMLDivElement>,
    };
  }
  const fire = () => {
    longPressed.current = true;
    onInspect();
  };
  return {
    longPressed,
    clickWrap: (orig?: () => void) => () => {
      clear();
      if (longPressed.current) {
        longPressed.current = false;
        return; // the long-press already handled it
      }
      orig?.();
    },
    hover: {
      onMouseEnter: () => {
        clear();
        timer.current = setTimeout(() => onInspect(), 420);
      },
      onMouseLeave: clear,
      onTouchStart: () => {
        clear();
        timer.current = setTimeout(fire, 520);
      },
      onTouchEnd: clear,
      onTouchCancel: clear,
    } as React.DOMAttributes<HTMLDivElement>,
  };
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
  onInspect,
}: {
  def: CardDef;
  playable?: boolean;
  onClick?: () => void;
  dimmed?: boolean;
  onInspect?: () => void;
}) {
  const accent = domainAccent(def.domain);
  const insp = useInspect(onInspect);
  return (
    <div
      className={['card', playable ? 'playable' : '', dimmed ? 'dimmed' : ''].join(' ')}
      style={{ borderColor: accent.border, background: accent.bg }}
      onClick={insp.clickWrap ? insp.clickWrap(onClick) : onClick}
      {...insp.hover}
    >
      <div className="card-strip" style={{ background: accent.color }} />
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
      <div className="card-name mt-0.5" style={{ color: accent.color }}>
        {def.name}
      </div>
      <div className="card-type">
        {TYPE_LABEL[def.type]} · {def.subtypes.join(' ')}
      </div>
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
  onInspect,
  registerRef,
}: {
  s: GameState;
  perm: Perm;
  onClick?: () => void;
  targetable?: boolean;
  selected?: boolean;
  attacking?: boolean;
  blocking?: boolean;
  onInspect?: () => void;
  registerRef?: (el: HTMLDivElement | null) => void;
}) {
  const view = getDef(perm.cardId);
  const e = eff(s, perm);
  const dmg = perm.markedDamage;
  const isToken = perm.cardId.startsWith('TKN-');
  const accent = domainAccent(view.domain);
  const insp = useInspect(onInspect);
  return (
    <div
      ref={registerRef}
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
      style={{ borderColor: accent.border, background: accent.bg }}
      onClick={insp.clickWrap ? insp.clickWrap(onClick) : onClick}
      {...insp.hover}
    >
      <div className="card-strip" style={{ background: accent.color }} />
      {dmg > 0 ? <div className="dmg-badge">−{dmg}</div> : null}
      {perm.counters > 0 ? <div className="counter-badge">{perm.counters}</div> : null}
      <div className="flex items-start justify-between">
        <div className="cost-orb shrink-0" style={{ width: 15, height: 15, fontSize: 9 }}>
          {isToken ? 'T' : view.essence}
        </div>
        <DomainSigil domain={view.domain} size={12} />
      </div>
      <div className="card-name mt-0.5" style={{ color: accent.color }}>
        {view.name}
      </div>
      <div className="card-type">
        {TYPE_LABEL[perm.type]}
        {view.subtypes.length ? ` · ${view.subtypes.join(' ')}` : ''}
      </div>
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
          <span style={{ fontSize: 9, color: 'var(--ink-dim)' }}>{perm.sick ? 'new' : ''}</span>
          <span className="hpstat">{e.hp}</span>
        </div>
      ) : null}
    </div>
  );
}

// ------------------------------------------------------------
// Magnified card preview — left side of the screen, with every
// keyword explained.
// ------------------------------------------------------------

export type ZoomTarget =
  | { kind: 'card'; def: CardDef; perm?: Perm; s?: GameState }
  | { kind: 'sovereign'; player: PlayerId; s: GameState };

export function CardZoom({ target, onClose }: { target: ZoomTarget; onClose: () => void }) {
  if (target.kind === 'sovereign') {
    const p = target.s.players[target.player];
    const sov = SOVEREIGN_MAP[p.sovereignId]!;
    const accent = domainAccent(sov.domain);
    return (
      <div className="zoom-panel panel" style={{ borderColor: accent.border }}>
        <div className="zoom-strip" style={{ background: accent.color }} />
        <button className="zoom-close" onClick={onClose} aria-label="Close preview">
          ✕
        </button>
        <div className="flex items-center gap-2 mb-1">
          <DomainSigil domain={sov.domain} size={22} />
          <div className="zoom-domain" style={{ color: accent.color }}>
            {sov.name}
          </div>
        </div>
        <div className="zoom-sub">
          {sov.title} · {target.player === 0 ? 'your Sovereign' : 'opponent'}
        </div>
        <div className="divider my-2" />
        <div className="zoom-kw-name gold display text-sm">{sov.passive.name}</div>
        <div className="zoom-text mb-2">{sov.passive.text}</div>
        <div className="zoom-kw-name gold display text-sm">
          {sov.power.name} (◈{sov.power.echoCost})
        </div>
        <div className="zoom-text">{sov.power.text}</div>
        <div className="zoom-flavor">{sov.flavor}</div>
      </div>
    );
  }

  const { def, perm, s } = target;
  const accent = domainAccent(def.domain);
  const e = perm && s ? eff(s, perm) : null;
  const kws = perm && s ? (e ? e.kws : []) : def.keywords ?? [];
  const dom = DOMAIN_MAP[(def.domain as DomainId) in DOMAIN_MAP ? def.domain : 'neutral'];
  return (
    <div className="zoom-panel panel" style={{ borderColor: accent.border }}>
      <div className="zoom-strip" style={{ background: accent.color }} />
      <button className="zoom-close" onClick={onClose} aria-label="Close preview">
        ✕
      </button>
      <div className="flex items-center gap-2 mb-1">
        <DomainSigil domain={def.domain} size={22} />
        <div className="zoom-domain" style={{ color: accent.color }}>
          {dom.name}
        </div>
      </div>
      <div className="flex items-center gap-2 mb-1">
        <div className="cost-orb" style={{ width: 22, height: 22, fontSize: 12 }} title={`Essence cost ${def.essence}`}>
          {def.essence}
        </div>
        {def.echo ? (
          <span className="chip chip-echo" style={{ fontSize: 11 }}>
            ◈ {def.echo}
          </span>
        ) : null}
        {def.legendary ? <span className="gold" title="Legendary — one copy per battlefield">★</span> : null}
      </div>
      <div className="zoom-name display" style={{ color: accent.color }}>
        {def.name}
      </div>
      <div className="zoom-sub">
        {TYPE_LABEL[def.type]} · {def.subtypes.join(' ')}
        {e && perm && perm.type === 'creature' ? (
          <span className="ml-1">
            — <b className="atk">{e.atk}</b>/<b className="hpstat">{e.hp}</b>
          </span>
        ) : null}
      </div>
      <div className="divider my-2" />
      <div className="zoom-text">{def.text}</div>
      {perm && perm.equipment && perm.attachedTo !== undefined ? (
        <div className="zoom-sub mt-1">attached equipment</div>
      ) : null}
      {kws.length > 0 ? (
        <div className="mt-2">
          <div className="zoom-kw-name gold display text-sm mb-1">Keywords</div>
          <div className="flex flex-col gap-1.5">
            {kws.map((k, i) => (
              <div key={i} className="zoom-kw-row">
                <span className="kw">{kwLabel(k)}</span>
                <span>{kwExplain(k)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {def.flavor ? <div className="zoom-flavor">{def.flavor}</div> : null}
    </div>
  );
}
