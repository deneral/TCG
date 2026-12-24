'use client';

import { useEffect, useState } from 'react';
import type { CardDef } from '@/lib/game/types';
import { CardView } from '@/components/CardView';

// ============================================================
// HandRow — polished card-hand interaction: fanned layout with
// controlled overlap, obvious playable/selected states, every
// card inspectable. Adapts to hand size and screen width.
// The compact variant serves the iPhone-landscape layout:
// smaller resting cards, tighter fan, more overlap.
// ============================================================

export function HandRow({
  hand,
  playOptions,
  selectedUid,
  onTapCard,
  onInspectCard,
  inWindow,
  draggableUids,
  onCardDragStart,
  onCardDragEnd,
  compact = false,
}: {
  hand: { uid: number; def: CardDef }[];
  playOptions: Map<number, boolean>;
  selectedUid: number | null;
  onTapCard: (uid: number) => void;
  onInspectCard: (def: CardDef) => void;
  inWindow: boolean;
  /** Intervention cards that may be dragged onto the battlefield to cast */
  draggableUids?: Set<number>;
  onCardDragStart?: (uid: number) => void;
  onCardDragEnd?: () => void;
  /** compact fan for the phone-landscape layout */
  compact?: boolean;
}) {
  const [width, setWidth] = useState(1024);
  useEffect(() => {
    const update = () => setWidth(window.innerWidth);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const n = hand.length;
  // visual width of a resting (scaled) card in the fan
  const cardW = compact ? 96 : 140;
  const restingScale = compact ? 0.72 : 0.88;
  const lift = compact ? 22 : 28;
  const rowMinHeight = compact ? 100 : 190;
  // intelligent overlap: fit the hand in ~86% of the viewport
  const maxRow = Math.max(compact ? 260 : 320, width * (compact ? 0.94 : 0.86));
  const minStep = cardW * (compact ? 0.34 : 0.42);
  const step = n > 1 ? Math.min(cardW + 10, Math.max(minStep, (maxRow - cardW) / (n - 1))) : cardW;
  const rowWidth = n === 0 ? 0 : cardW + step * (n - 1);

  if (n === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-xs italic" style={{ color: 'var(--ink-dim)' }}>
        — empty hand —
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-end justify-center min-h-0 overflow-visible">
      <div className="relative" style={{ width: rowWidth, height: '100%', minHeight: rowMinHeight }}>
        {hand.map((c, i) => {
          const playable = (playOptions.get(c.uid) ?? false) && inWindow;
          const mid = (n - 1) / 2;
          const rotate = (i - mid) * (n > 7 ? (compact ? 0.7 : 1.1) : compact ? 1.1 : 1.8);
          const isSel = selectedUid === c.uid;
          const draggable = !!draggableUids?.has(c.uid);
          return (
            <div
              key={c.uid}
              className="absolute"
              draggable={draggable}
              onDragStart={(e) => {
                if (!draggable) return;
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(c.uid));
                onCardDragStart?.(c.uid);
              }}
              onDragEnd={() => onCardDragEnd?.()}
              style={{
                bottom: isSel ? lift : 4,
                left: i * step - 8,
                zIndex: isSel ? 40 : i,
                transform: `rotate(${rotate}deg) scale(${isSel ? (compact ? 1.02 : 1.06) : restingScale})`,
                transformOrigin: '50% 100%',
                transition: 'transform 0.18s ease, bottom 0.18s ease',
              }}
            >
              <CardView
                def={c.def}
                playable={playable}
                dimmed={!playable && inWindow}
                selected={isSel}
                size="sm"
                onClick={() => onTapCard(c.uid)}
                onInspect={() => onInspectCard(c.def)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
