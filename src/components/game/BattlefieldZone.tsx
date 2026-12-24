'use client';

import type { GameState, Perm, PlayerId } from '@/lib/game/types';
import type { CardDef } from '@/lib/game/types';
import { getCard } from '@/lib/game/registry';
import { eff } from '@/lib/game/core';
import { CardArtwork } from '@/components/ui/CardArtwork';
import { kwLabel } from '@/components/CardView';
import { TYPE_ICON, DOMAIN_THEMES, FRAME_TINTS } from '@/components/ui/tokens';
import { useCardInteraction } from '@/components/ui/useCardInteraction';

// ============================================================
// BattlefieldZone — a side of the battlefield: creature row
// (art-forward battle cards) + non-creature permanents row
// (compact temple/rite/rite wafers). State-rich, tap-aware.
// ============================================================

export interface PermSlotProps {
  s: GameState;
  perm: Perm;
  onClick?: () => void;
  onInspect?: (def: CardDef, perm: Perm) => void;
  targetable?: boolean;
  selected?: boolean;
  attacking?: boolean;
  blocking?: boolean;
  label?: string;
  cardRef?: (el: HTMLDivElement | null) => void;
  /** drag & drop: this perm accepts a dragged Intervention */
  dropTargettable?: boolean;
  onDrop?: (e: React.DragEvent<HTMLDivElement>) => void;
}

/** Creature slot — battle-variant collectible card. */
export function CreatureSlot({
  s,
  perm,
  onClick,
  onInspect,
  targetable,
  selected,
  attacking,
  blocking,
  label,
  cardRef,
  dropTargettable,
  onDrop,
}: PermSlotProps) {
  const view = getCard(perm.cardId);
  const e = eff(s, perm);
  const interaction = useCardInteraction({
    onTap: onClick,
    onLongPress: onInspect ? () => onInspect(view, perm) : undefined,
    // hold-to-magnify: the live card with effective stats and state
    peek: () => ({ def: view, perm }),
  });
  const liveDef: CardDef = { ...view, keywords: e.kws, atk: e.atk, hp: e.hp };
  const isToken = perm.cardId.startsWith('TKN-');
  const tint = FRAME_TINTS[view.domain];
  void liveDef;
  return (
    <div
      ref={cardRef}
      className={[
        'tcg-card',
        'tcg-card-battle',
        'entering',
        perm.exhausted ? 'exhausted' : '',
        perm.sick ? 'sick-card' : '',
        targetable ? 'targetable' : '',
        selected ? 'selected' : '',
        attacking ? 'attacking' : '',
        blocking ? 'blocking' : '',
        isToken ? 'card-token' : '',
        onClick ? 'tappable' : '',
        dropTargettable ? 'drop-target' : '',
      ].join(' ')}
      style={{ ['--cw' as string]: 'var(--cw-xs, 116px)', ['--frame-a' as string]: tint.a, ['--frame-b' as string]: tint.b }}
      onDragOver={(e) => {
        if (!onDrop) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      }}
      onDrop={(e) => onDrop?.(e)}
      {...interaction}
      role="button"
      aria-label={`${view.name}, ${e.atk} attack ${e.hp} health${label ? `, ${label}` : ''}`}
    >
      <div className="tcg-card-inner">
      <div className="tcg-head">
        <span className={['tcg-name', view.legendary ? 'legendary' : ''].join(' ')} title={view.name}>
          {view.legendary ? '✦ ' : ''}
          {view.name}
        </span>
        <span className="tcg-cost">{isToken ? 'T' : view.essence}</span>
      </div>
      <div className="tcg-art">
        <CardArtwork def={view} />
      </div>
      <div className="tcg-rules">
        <div className="tcg-kws">
          {e.kws.slice(0, 3).map((k, i) => (
            <span key={i} className="kw-pip" title={`${kwLabel(k)} — see inspection`}>
              {k.id === 'ward' ? `WA ${k.x ?? 1}` : kwLabel(k).slice(0, 2).toUpperCase()}
            </span>
          ))}
        </div>
        {(() => {
          // the full rules text is ALWAYS visible on the battlefield card,
          // auto-fit to the card width (never truncated)
          const text = view.text ?? '';
          const scale = text.length > 160 ? 0.72 : text.length > 90 ? 0.82 : 1;
          return (
            <div
              className="tcg-rules-battle-text"
              style={{
                fontSize: `calc(var(--cw) * ${(0.036 * scale).toFixed(3)})`,
                lineHeight: 1.25,
                overflowWrap: 'break-word',
              }}
            >
              {text || '\u00a0'}
            </div>
          );
        })()}
      </div>
      <div className="tcg-stats">
        <span className="tcg-stat tcg-atk">{e.atk}</span>
        {label ? (
          <span style={{ fontSize: 'calc(var(--cw) * 0.042)', color: 'var(--gold-bright)', letterSpacing: '0.05em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
            {label}
          </span>
        ) : null}
        <span className="tcg-stat tcg-hp">{e.hp}</span>
      </div>
      {perm.markedDamage > 0 ? <div className="dmg-badge">−{perm.markedDamage}</div> : null}
      {perm.counters > 0 ? <div className="counter-badge">{perm.counters}</div> : null}
      </div>
    </div>
  );
}

/** Temple / Rite / Rite slot — compact wafer. */
export function NoncreatureSlot({
  s,
  perm,
  onClick,
  onInspect,
  targetable,
  selected,
  cardRef,
  dropTargettable,
  onDrop,
}: PermSlotProps) {
  void s;
  const view = getCard(perm.cardId);
  const theme = DOMAIN_THEMES[view.domain];
  const interaction = useCardInteraction({
    onTap: onClick,
    onLongPress: onInspect ? () => onInspect(view, perm) : undefined,
    // temples and rites magnify too — the wafer is tiny on a phone
    peek: () => ({ def: view, perm }),
  });
  return (
    <div
      ref={cardRef}
      className={[
        'perm-wafer',
        targetable ? 'wafer-targetable' : '',
        selected ? 'wafer-selected' : '',
        perm.exhausted ? 'wafer-exhausted' : '',
        onClick ? 'tappable' : '',
        dropTargettable ? 'drop-target' : '',
      ].join(' ')}
      style={{
        borderColor: `${theme.accent}66`,
        background: `linear-gradient(120deg, ${theme.deep}, #141110)`,
      }}
      onDragOver={(e) => {
        if (!onDrop) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      }}
      onDrop={(e) => onDrop?.(e)}
      {...interaction}
      role="button"
      aria-label={`${view.name}, ${perm.type}`}
    >
      <span className="wafer-icon" style={{ color: theme.accent }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d={TYPE_ICON[view.type]} />
        </svg>
      </span>
      <span className="flex-1 min-w-0">
        <span className="wafer-name">{view.name}</span>
        <span className="wafer-sub">
          {perm.type}
          {view.subtypes.length ? ` · ${view.subtypes[0]}` : ''}
        </span>
      </span>
      {perm.counters > 0 ? <span className="wafer-counters num">{perm.counters}</span> : null}
    </div>
  );
}

export function BattlefieldZone({
  s,
  player,
  creatureProps,
  noncreatureProps,
  registerCard,
}: {
  s: GameState;
  player: PlayerId;
  creatureProps: (perm: Perm) => Omit<PermSlotProps, 's' | 'perm' | 'cardRef'>;
  noncreatureProps: (perm: Perm) => Omit<PermSlotProps, 's' | 'perm' | 'cardRef'>;
  registerCard?: (uid: number, el: HTMLDivElement | null) => void;
}) {
  const creatures = s.battlefield
    .filter((p) => p.controller === player && p.type === 'creature')
    .sort((a, b) => a.uid - b.uid);
  const noncreatures = s.battlefield
    .filter((p) => p.controller === player && p.type !== 'creature')
    .sort((a, b) => a.uid - b.uid);

  return (
    <div className="flex flex-col gap-1.5 min-w-0 flex-1">
      <div className="bf-creatures flex items-end gap-2 flex-wrap">
        {creatures.map((perm) => (
          <CreatureSlot
            key={perm.uid}
            s={s}
            perm={perm}
            {...creatureProps(perm)}
            cardRef={(el) => registerCard?.(perm.uid, el)}
          />
        ))}
        {creatures.length === 0 && noncreatures.length === 0 ? (
          <span className="bf-empty-hint text-[11px] italic px-2" style={{ color: 'var(--ink-faint)' }}>
            — no forces on this field —
          </span>
        ) : null}
      </div>
      {noncreatures.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {noncreatures.map((perm) => (
            <NoncreatureSlot
              key={perm.uid}
              s={s}
              perm={perm}
              {...noncreatureProps(perm)}
              cardRef={(el) => registerCard?.(perm.uid, el)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
