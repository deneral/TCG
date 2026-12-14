'use client';

import type { GameState, StackItem } from '@/lib/game/types';
import { getCard } from '@/lib/game/registry';
import { DomainSigil } from '@/components/CardView';
import { DOMAIN_THEMES } from '@/components/ui/tokens';
import { useCardInteraction } from '@/components/ui/useCardInteraction';
import type { CardDef } from '@/lib/game/types';

// ============================================================
// StackPanel — a dedicated, visually organized stack presentation.
// LIFO resolution order, controller, kind, counterability.
// Tap a highlighted spell to counter it; long-press to inspect.
// ============================================================

const KIND_BADGE: Record<StackItem['kind'], { label: string; color: string }> = {
  spell: { label: 'spell', color: '#d4af37' },
  ability: { label: 'ability', color: '#9b8ec4' },
  trigger: { label: 'trigger', color: '#7fc4c9' },
  power: { label: 'power', color: '#f0d48a' },
};

function StackChip({
  item,
  i,
  total,
  clickable,
  mine,
  onStackItemClick,
  onInspect,
}: {
  item: StackItem;
  i: number;
  total: number;
  clickable: boolean;
  mine: boolean;
  onStackItemClick?: (uid: number) => void;
  onInspect?: (def: CardDef) => void;
}) {
  const kind = KIND_BADGE[item.kind];
  const def = item.cardId ? getCard(item.cardId) : null;
  const domain = def ? DOMAIN_THEMES[def.domain] : null;
  const interaction = useCardInteraction({
    onTap: clickable ? () => onStackItemClick?.(item.uid) : undefined,
    onLongPress: def ? () => onInspect?.(def) : undefined,
  });
  return (
    <div
      className={['stack-item', clickable ? 'playable' : '', i === 0 ? 'stack-top' : ''].join(' ')}
      style={{
        cursor: clickable ? 'crosshair' : undefined,
        borderColor: i === 0 ? 'rgba(212,175,55,0.75)' : undefined,
        opacity: 1 - (i / Math.max(total, 4)) * 0.35,
      }}
      {...interaction}
      title={`${item.name} — ${mine ? 'you' : 'opponent'}`}
    >
      <span
        className="shrink-0 rounded-full px-1.5 py-[1px] text-[9px] uppercase tracking-wider num"
        style={{ color: kind.color, border: `1px solid ${kind.color}55` }}
      >
        {kind.label}
      </span>
      {def ? <DomainSigil domain={def.domain} size={13} /> : null}
      <b className="truncate" style={{ color: domain ? domain.soft : undefined }}>
        {item.name}
      </b>
      <span className="text-[10px] shrink-0" style={{ color: 'var(--ink-dim)' }}>
        {item.controller === (mine ? 1 : 0) ? 'opponent' : 'you'} · resolves {i + 1}
        {i === 0 ? 'st' : i === 1 ? 'nd' : i === 2 ? 'rd' : 'th'}
      </span>
      {clickable ? (
        <span className="text-[10px] shrink-0" style={{ color: 'var(--gold-bright)' }}>
          ⟲ counter target
        </span>
      ) : null}
    </div>
  );
}

export function StackPanel({
  s,
  validCounterTargets,
  onStackItemClick,
  onInspect,
  attackerCount,
  blockerCount,
  myId,
}: {
  s: GameState;
  validCounterTargets: number[];
  onStackItemClick?: (uid: number) => void;
  onInspect?: (def: CardDef) => void;
  attackerCount: number;
  blockerCount: number;
  myId: number;
}) {
  const stack = [...s.stack].reverse(); // LIFO: top first
  return (
    <div className="flex items-center gap-3 min-w-0 flex-1">
      <div
        className="text-[9px] uppercase tracking-[0.22em] shrink-0 pr-2"
        style={{ color: 'var(--ink-faint)', borderRight: '1px solid rgba(212,175,55,0.18)' }}
      >
        Stack
      </div>
      {stack.length === 0 ? (
        <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--ink-dim)' }}>
          {attackerCount > 0 ? (
            <span style={{ color: 'var(--flame)' }}>⚔ {attackerCount} attacker{attackerCount > 1 ? 's' : ''} declared</span>
          ) : null}
          {blockerCount > 0 ? (
            <span style={{ color: 'var(--echo)' }}>🛡 {blockerCount} blocker{blockerCount > 1 ? 's' : ''} assigned</span>
          ) : null}
          {attackerCount === 0 && blockerCount === 0 ? <span className="italic">empty — resolves top-first (LIFO)</span> : null}
        </div>
      ) : (
        <div className="flex flex-col gap-1 flex-1 min-w-0 max-h-[110px] overflow-y-auto">
          {stack.map((item, i) => (
            <StackChip
              key={item.uid}
              item={item}
              i={i}
              total={stack.length}
              clickable={validCounterTargets.includes(item.uid)}
              mine={item.controller === myId}
              onStackItemClick={onStackItemClick}
              onInspect={onInspect}
            />
          ))}
        </div>
      )}
    </div>
  );
}
