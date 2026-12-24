'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CardDef, GameState, StackItem } from '@/lib/game/types';
import { getCard, CARD_MAP } from '@/lib/game/registry';
import { DomainSigil } from '@/components/CardView';
import { CardFrame } from '@/components/ui/CardFrame';
import { DOMAIN_THEMES } from '@/components/ui/tokens';
import { useCardInteraction } from '@/components/ui/useCardInteraction';

// ============================================================
// StackPanel — a graphical card stack (Phase 4).
// Real spell cards are layered on top of one another: the newest
// spell is fully visible on the right with a gold highlight,
// older items peek out from underneath, and the pile communicates
// its depth. Abilities, triggers and Ascendant Powers stay in the
// same LIFO sequence but use a dedicated non-card treatment so
// they are never mistaken for spell cards.
//
// Everything is driven by GameState.stack — there is no separate
// visual stack. Interactions:
//   · tap a highlighted spell while counter-targeting → counter it
//   · tap or long-press any item otherwise → inspect it
//     (spells open the card inspector; Champion abilities open Champion details)
// Leaving items animate out: resolution lifts the card away,
// countering shatters it in red (driven by the counteredUid hint).
// ============================================================

const KIND_BADGE: Record<StackItem['kind'], { label: string; color: string }> = {
  spell: { label: 'spell', color: '#d4af37' },
  ability: { label: 'ability', color: '#9b8ec4' },
  trigger: { label: 'trigger', color: '#7fc4c9' },
};

/** How many items are rendered as physical slots before collapsing deeper ones. */
const VISIBLE_MAX = 5;
/** Horizontal overlap between neighbouring stack slots (px). */
const OVERLAP = 30;

interface Ghost {
  key: string;
  mode: 'resolve' | 'counter';
  /** slot index the item occupied before leaving (for positioning) */
  slot: number;
  def: CardDef | null;
  name: string;
}

function isSpellCard(item: StackItem): boolean {
  return item.kind === 'spell' && !!item.cardId && !!CARD_MAP[item.cardId];
}

/** One physical slot of the pile: a real card for spells, a plaque otherwise. */
function StackSlot({
  item,
  depth,
  slot,
  total,
  counterTargetable,
  mine,
  onStackItemClick,
  onInspectItem,
}: {
  item: StackItem;
  /** 0 = top of the stack (resolves first) */
  depth: number;
  slot: number;
  total: number;
  counterTargetable: boolean;
  mine: boolean;
  onStackItemClick?: (uid: number) => void;
  onInspectItem?: (item: StackItem) => void;
}) {
  const kind = KIND_BADGE[item.kind];
  const spellDef = isSpellCard(item) ? getCard(item.cardId!) : null;
  const isTop = depth === 0;

  const interaction = useCardInteraction({
    onTap: () => {
      if (counterTargetable) onStackItemClick?.(item.uid);
      else onInspectItem?.(item);
    },
    onLongPress: () => onInspectItem?.(item),
    // spells on the stack magnify while you decide whether to respond
    peek: () => (spellDef ? { def: spellDef } : null),
  });

  const offset = slot > 0 ? `margin-left: -${OVERLAP}px;` : '';
  void offset;

  if (spellDef) {
    return (
      <div
        className={[
          'stack-slot',
          'stack-slot-card',
          isTop ? 'stack-slot-top' : '',
          counterTargetable ? 'stack-counterable' : '',
        ].join(' ')}
        style={{ marginLeft: slot > 0 ? -OVERLAP : 0, zIndex: total - depth }}
        {...interaction}
        role="button"
        aria-label={`${item.name}, stack spell, resolves ${depth + 1}${depth === 0 ? 'st (next)' : 'th'}`}
        title={`${item.name} — ${mine ? 'you' : 'opponent'} · resolves ${depth + 1}${depth === 0 ? 'st (next)' : 'th'}`}
      >
        <CardFrame def={spellDef} size="xs" variant="battle" compactRules />
        {isTop ? <span className="stack-top-tag">resolves first</span> : null}
        {counterTargetable ? <span className="stack-counter-tag">⟲ tap to counter</span> : null}
      </div>
    );
  }

  // abilities / triggers / Ascendant Powers: a dedicated non-card treatment
  const sourceDef = item.cardId && CARD_MAP[item.cardId] ? CARD_MAP[item.cardId] : null;
  const theme = sourceDef ? DOMAIN_THEMES[sourceDef.domain] : null;
  return (
    <div
      className={[
        'stack-slot',
        'stack-slot-ability',
        isTop ? 'stack-slot-top' : '',
        counterTargetable ? 'stack-counterable' : '',
      ].join(' ')}
      style={{
        marginLeft: slot > 0 ? -OVERLAP : 0,
        zIndex: total - depth,
        borderColor: isTop ? 'rgba(212,175,55,0.8)' : 'rgba(168,158,131,0.35)',
      }}
      {...interaction}
      role="button"
      aria-label={`${item.name}, stack ${item.kind}, resolves ${depth + 1}${depth === 0 ? 'st (next)' : 'th'}`}
      title={`${item.name} — ${mine ? 'you' : 'opponent'} · resolves ${depth + 1}${depth === 0 ? 'st (next)' : 'th'}`}
    >
      <span
        className="rounded-full px-1.5 py-[1px] text-[9px] uppercase tracking-wider num shrink-0"
        style={{ color: kind.color, border: `1px solid ${kind.color}55` }}
      >
        {kind.label}
      </span>
      {sourceDef ? <DomainSigil domain={sourceDef.domain} size={13} /> : null}
      <span className="stack-ability-name" style={{ color: theme ? theme.soft : 'var(--ink-soft)' }}>
        {item.name}
      </span>
      {isTop ? <span className="stack-top-tag">resolves first</span> : null}
    </div>
  );
}

export function StackPanel({
  s,
  validCounterTargets,
  onStackItemClick,
  onInspectItem,
  attackerCount,
  blockerCount,
  myId,
  counteredUid,
}: {
  s: GameState;
  validCounterTargets: number[];
  onStackItemClick?: (uid: number) => void;
  /** tap/long-press inspection: spells open the card, Champion abilities open Champion details */
  onInspectItem?: (item: StackItem) => void;
  attackerCount: number;
  blockerCount: number;
  myId: number;
  /** uid of the spell most recently targeted by a counter (drives the counter animation) */
  counteredUid?: number | null;
}) {
  const stack = s.stack;
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const prevRef = useRef<StackItem[]>([]);
  const pileRef = useRef<HTMLDivElement>(null);

  // diff the stack: items that left animate out (resolve / counter ghosts).
  // counteredUid is read inside the effect (no ref writes during render).
  useLayoutEffect(() => {
    const prev = prevRef.current;
    const nowIds = new Set(stack.map((i) => i.uid));
    const removed = prev.filter((i) => !nowIds.has(i.uid));
    if (removed.length > 0 && prev.length > 0) {
      const spawns: Ghost[] = removed.map((item) => ({
        key: `ghost-${item.uid}-${Date.now()}-${Math.random()}`,
        mode: item.uid === counteredUid ? 'counter' : 'resolve',
        slot: Math.max(0, Math.min(prev.findIndex((x) => x.uid === item.uid), VISIBLE_MAX - 1)),
        def: item.cardId && CARD_MAP[item.cardId] ? CARD_MAP[item.cardId] : null,
        name: item.name,
      }));
      setGhosts((gs) => [...gs, ...spawns]);
      setTimeout(() => {
        setGhosts((gs) => gs.filter((g) => !spawns.some((sp) => sp.key === g.key)));
      }, 560);
    }
    prevRef.current = stack;
  }, [stack, counteredUid]);

  // keep the top card accessible in deep stacks: scroll to the newest item
  useEffect(() => {
    const el = pileRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [stack.length]);

  // LIFO display: top (last pushed, resolves first) at the right end of the pile.
  const reversed = [...stack].reverse(); // index 0 = top
  const visible = reversed.slice(0, VISIBLE_MAX);
  const hiddenCount = Math.max(0, stack.length - VISIBLE_MAX);
  const slotOf = (depth: number) => (depth === 0 ? 0 : Math.min(depth, VISIBLE_MAX - 1) + (hiddenCount > 0 ? 1 : 0));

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
            <span style={{ color: 'var(--gold)' }}>🛡 {blockerCount} blocker{blockerCount > 1 ? 's' : ''} assigned</span>
          ) : null}
          {attackerCount === 0 && blockerCount === 0 ? <span className="italic">empty — resolves top-first (LIFO)</span> : null}
        </div>
      ) : (
        <div className="stack-pile min-w-0 flex-1" ref={pileRef}>
          {hiddenCount > 0 ? (
            <div className="stack-depth-edge" style={{ zIndex: 0 }} title={`${hiddenCount} deeper item${hiddenCount > 1 ? 's' : ''} under the visible pile`}>
              <span className="num">+{hiddenCount}</span>
            </div>
          ) : null}
          {visible.map((item, depth) => (
            <StackSlot
              key={item.uid}
              item={item}
              depth={depth}
              slot={slotOf(depth)}
              total={visible.length + (hiddenCount > 0 ? 1 : 0)}
              counterTargetable={validCounterTargets.includes(item.uid)}
              mine={item.controller === myId}
              onStackItemClick={onStackItemClick}
              onInspectItem={onInspectItem}
            />
          ))}
          {ghosts.map((g) => (
            <div
              key={g.key}
              className={[
                'stack-ghost',
                g.mode === 'counter' ? 'stack-ghost-counter' : 'stack-ghost-resolve',
              ].join(' ')}
              style={{ marginLeft: g.slot > 0 ? -OVERLAP : 0, zIndex: 60 + g.slot }}
              aria-hidden="true"
            >
              {g.def ? (
                <CardFrame def={g.def} size="xs" variant="battle" compactRules />
              ) : (
                <span className="stack-ability-name">{g.name}</span>
              )}
            </div>
          ))}
          <span className="stack-count num" title={`${stack.length} item${stack.length > 1 ? 's' : ''} on the stack`}>
            {stack.length}
          </span>
        </div>
      )}
    </div>
  );
}
