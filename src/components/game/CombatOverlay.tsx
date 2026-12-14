'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CombatState } from '@/lib/game/types';

// ============================================================
// CombatOverlay — SVG arrows over the battlefield: attacker →
// target (Sovereign or Guard creature) and blocker → attacker
// relationships. Positions are computed from live DOM anchors
// inside effects (never during render) and refreshed after
// entry animations and resizes.
// ============================================================

interface ArrowPath {
  d: string;
  kind: 'attack' | 'block';
}

interface Pt {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function CombatOverlay({
  containerRef,
  anchorsRef,
  sovereignRef0,
  sovereignRef1,
  combat,
  myId,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>;
  anchorsRef: React.RefObject<Map<number, HTMLDivElement>>;
  sovereignRef0: React.RefObject<HTMLDivElement | null>;
  sovereignRef1: React.RefObject<HTMLDivElement | null>;
  combat: CombatState | undefined;
  myId: number;
}) {
  const [arrows, setArrows] = useState<ArrowPath[]>([]);
  const lastSerialized = useRef('');

  const compute = () => {
    const container = containerRef.current;
    const anchors = anchorsRef.current;
    if (!container || !anchors || !combat) return;
    const cb = container.getBoundingClientRect();

    const centerOf = (el: HTMLElement): Pt => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - cb.left, y: r.top + r.height / 2 - cb.top, w: r.width, h: r.height };
    };
    const edgePoint = (from: Pt, to: Pt): { x: number; y: number } => {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const len = Math.hypot(dx, dy) || 1;
      return {
        x: from.x + (dx / len) * (from.w / 2 + 2),
        y: from.y + (dy / len) * (from.h / 2 + 2),
      };
    };

    const built: ArrowPath[] = [];
    for (const a of combat.attackers) {
      const fromEl = anchors.get(a.uid);
      if (!fromEl) continue;
      const from = centerOf(fromEl);
      const toEl =
        a.target === 'sovereign'
          ? myId === 0
            ? sovereignRef1.current
            : sovereignRef0.current
          : anchors.get(a.target);
      if (!toEl) continue;
      const to = centerOf(toEl);
      const p1 = edgePoint(from, to);
      const p2 = edgePoint(to, from);
      built.push({
        d: `M${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
        kind: 'attack',
      });
    }
    for (const [blockerUid, attackerUid] of Object.entries(combat.blocks)) {
      const fromEl = anchors.get(Number(blockerUid));
      const toEl = anchors.get(attackerUid);
      if (!fromEl || !toEl) continue;
      const from = centerOf(fromEl);
      const to = centerOf(toEl);
      const p1 = edgePoint(from, to);
      const p2 = edgePoint(to, from);
      built.push({
        d: `M${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
        kind: 'block',
      });
    }

    const serialized = built.map((a) => `${a.kind}:${a.d}`).join('|');
    if (serialized !== lastSerialized.current) {
      lastSerialized.current = serialized;
      setArrows(built);
    }
  };

  // recompute after every render + once more after entry animations
  useLayoutEffect(() => {
    compute();
    const t = setTimeout(compute, 480);
    return () => clearTimeout(t);
  });

  useEffect(() => {
    const onResize = () => compute();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [combat]);

  if (!combat || arrows.length === 0) return null;

  return (
    <svg className="combat-svg" aria-hidden="true">
      <defs>
        <marker id="arrow-attack" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
          <polygon points="0 0, 7 3.5, 0 7" fill="#ff8a4a" />
        </marker>
        <marker id="arrow-block" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
          <polygon points="0 0, 7 3.5, 0 7" fill="#7fc4c9" />
        </marker>
      </defs>
      {arrows.map((a, i) => (
        <path
          key={i}
          d={a.d}
          fill="none"
          stroke={a.kind === 'attack' ? '#ff8a4a' : '#7fc4c9'}
          strokeWidth={2.6}
          opacity="0.9"
          markerEnd={`url(#arrow-${a.kind})`}
          className={a.kind === 'attack' ? 'attack-path' : 'block-path'}
        />
      ))}
    </svg>
  );
}
