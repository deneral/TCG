'use client';

import type { CardDef, Keyword, Perm, GameState } from '@/lib/game/types';
import { KEYWORD_TEXT } from '@/lib/game/types';
import { CARD_MAP } from '@/lib/game/registry';
import { eff } from '@/lib/game/core';
import { CardFrame, KeywordPips, type CardSize } from './ui/CardFrame';
import { useCardInteraction } from './ui/useCardInteraction';

// ============================================================
// Card visuals — public API preserved (DomainSigil, kwLabel,
// CardView, PermView) on top of the new collectible frame system.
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

/** A hand / catalog card from a definition. Tap to act (when playable), long-press to inspect. */
export function CardView({
  def,
  playable,
  onClick,
  onInspect,
  dimmed,
  size = 'sm',
  selected,
  style,
}: {
  def: CardDef;
  playable?: boolean;
  onClick?: () => void;
  onInspect?: () => void;
  dimmed?: boolean;
  size?: CardSize;
  selected?: boolean;
  style?: React.CSSProperties;
}) {
  const interaction = useCardInteraction({
    onTap: onClick,
    onLongPress: onInspect,
    disabled: false, // inspection is always available, tap no-ops if not playable
  });
  return (
    <CardFrame
      def={def}
      size={size}
      playable={playable}
      dimmed={dimmed}
      selected={selected}
      compactRules={size === 'sm' || size === 'xs'}
      style={style}
      ariaLabel={`${def.name}, Essence ${def.essence}${def.type === 'creature' ? `, ${def.atk} attack ${def.hp} health` : ''}. Long-press to inspect.`}
      {...interaction}
    />
  );
}

/** A battlefield permanent with live state. */
export function PermView({
  s,
  perm,
  onClick,
  onInspect,
  targetable,
  selected,
  attacking,
  blocking,
  label,
  size = 'xs',
  style,
  cardRef,
}: {
  s: GameState;
  perm: Perm;
  onClick?: () => void;
  onInspect?: () => void;
  targetable?: boolean;
  selected?: boolean;
  attacking?: boolean;
  blocking?: boolean;
  label?: string;
  size?: CardSize;
  style?: React.CSSProperties;
  cardRef?: React.Ref<HTMLDivElement>;
}) {
  const view = getDef(perm.cardId);
  const e = eff(s, perm);
  const dmg = perm.markedDamage;
  const isToken = perm.cardId.startsWith('TKN-');
  const interaction = useCardInteraction({
    onTap: onClick,
    onLongPress: onInspect,
  });

  // merged live definition: effective stats + granted keywords shown on the battlefield
  const liveDef: CardDef = { ...view, keywords: e.kws, atk: e.atk, hp: e.hp };

  const stateChips: React.ReactNode[] = [];
  if (perm.type !== 'creature' && perm.equipment && perm.attachedTo === undefined) {
    stateChips.push(
      <span key="un" className="kw-pip" style={{ color: 'var(--ink-dim)' }}>unattached</span>,
    );
  }
  if (perm.equipment && perm.attachedTo !== undefined) {
    stateChips.push(
      <span key="eq" className="kw-pip">equipped</span>,
    );
  }
  if (label) {
    stateChips.push(
      <span key="lb" className="kw-pip" style={{ color: 'var(--gold-bright)' }}>{label}</span>,
    );
  }

  return (
    <CardFrame
      def={liveDef}
      size={size}
      targetable={targetable}
      selected={selected}
      attacking={attacking}
      blocking={blocking}
      exhausted={perm.exhausted}
      sick={perm.sick}
      isToken={isToken}
      damage={dmg}
      counters={perm.counters}
      compactRules
      cardRef={cardRef}
      ariaLabel={`${view.name}${perm.type === 'creature' ? `, ${e.atk} attack, ${e.hp} health` : ''}. Long-press to inspect.`}
      style={style}
      {...interaction}
    >
      <div style={{ position: 'absolute', left: 'calc(var(--cw) * 0.055)', bottom: 'calc(var(--cw) * 0.04)', right: 'calc(var(--cw) * 0.14)', display: 'flex', flexWrap: 'wrap', gap: 'calc(var(--cw) * 0.012)', pointerEvents: 'none' }}>
        {stateChips}
      </div>
      {view.type !== perm.type && (
        <div style={{ position: 'absolute', top: 'calc(var(--cw) * 0.085)', left: 'calc(var(--cw) * 0.055)', fontSize: 'calc(var(--cw) * 0.038)', color: 'var(--ink-dim)', pointerEvents: 'none' }}>
          {perm.type === 'creature' ? 'Creature' : perm.type === 'temple' ? 'Temple' : perm.type === 'relic' ? 'Relic' : 'Ritual'}
        </div>
      )}
    </CardFrame>
  );
}

export { KeywordPips };
