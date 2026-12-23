'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CombatState, PlayerId } from '@/lib/game/types';
import { combatArrows, type BlockPair, type CombatArrow } from '@/lib/game/combatArrows';

// ============================================================
// CombatOverlay — SVG arrows over the battlefield (Phase 4).
// Attack arrows (attacker → Sovereign / Guard) and block arrows
// (blocker → attacker) are resolved by combatArrows(): destinations
// come from the ACTUAL controller of each attacking creature, never
// from the viewer's seat. Confirmed assignments come from
// GameState.combat; the human player's provisional assignments are
// passed separately and only affect the drawing — the rules engine
// is never mutated for presentation.
// Geometry: arrows run edge-to-edge (center-to-rectangle-border
// intersection), so they never cross card centers and arrowheads
// stay visible at the target's edge. Positions recompute on every
// layout pass, after entry animations, on resize/scroll and through
// a ResizeObserver on the battlefield container.
// ============================================================

interface Pt {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Intersection of the segment (center of `from` → `to`) with `from`'s border. */
function rectEdge(from: Pt, to: { x: number; y: number }): { x: number; y: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === 0) return { x: from.x, y: from.y };
  const hw = from.w / 2 + 2;
  const hh = from.h / 2 + 2;
  const sx = dx === 0 ? Infinity : hw / Math.abs(dx);
  const sy = dy === 0 ? Infinity : hh / Math.abs(dy);
  const s = Math.min(sx, sy);
  return { x: from.x + dx * s, y: from.y + dy * s };
}

/** Pull a point back towards `from` so the arrowhead tip lands on the edge. */
function pullBack(tip: { x: number; y: number }, from: { x: number; y: number }, px: number) {
  const dx = tip.x - from.x;
  const dy = tip.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: tip.x - (dx / len) * px, y: tip.y - (dy / len) * px };
}

export function CombatOverlay({
  containerRef,
  anchorsRef,
  sovereignRef0,
  sovereignRef1,
  combat,
  controllerOf,
  provisionalBlocks = [],
}: {
  containerRef: React.RefObject<HTMLDivElement | null>;
  anchorsRef: React.RefObject<Map<number, HTMLDivElement>>;
  /** banner of player 0 (the human) */
  sovereignRef0: React.RefObject<HTMLDivElement | null>;
  /** banner of player 1 (the opponent) */
  sovereignRef1: React.RefObject<HTMLDivElement | null>;
  combat: CombatState | undefined;
  /** controller lookup for battlefield uids (arrows resolve owners through this) */
  controllerOf: (uid: number) => PlayerId | undefined;
  /** pending blocker assignments from the UI (drawn, never committed) */
  provisionalBlocks?: BlockPair[];
}) {
  const [paths, setPaths] = useState<{ d: string; arrow: CombatArrow }[]>([]);
  const lastSerialized = useRef('');

  const compute = () => {
    const container = containerRef.current;
    const anchors = anchorsRef.current;
    if (!container || !anchors) return;
    const cb = container.getBoundingClientRect();

    // data-level arrow resolution (pure — also covered by unit tests);
    // anchors double as the "perm is rendered" check
    const arrows = combatArrows(
      combat,
      controllerOf,
      (uid) => anchors.has(uid),
      provisionalBlocks,
    );

    const centerOf = (el: HTMLElement): Pt => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - cb.left, y: r.top + r.height / 2 - cb.top, w: r.width, h: r.height };
    };

    const built: { d: string; arrow: CombatArrow }[] = [];
    for (const arrow of arrows) {
      const fromEl = anchors.get(arrow.fromUid);
      if (!fromEl) continue;
      const from = centerOf(fromEl);
      let toEl: HTMLElement | null = null;
      if (arrow.toUid === 'sovereign') {
        // the destination Sovereign banner is resolved from the arrow data —
        // toPlayer comes from the attacker's actual controller
        toEl = arrow.toPlayer === 0 ? sovereignRef0.current : sovereignRef1.current;
      } else {
        toEl = anchors.get(arrow.toUid) ?? null;
      }
      if (!toEl) continue;
      const to = centerOf(toEl);
      // edge-to-edge: leave the attacker's border, arrive at the target's border
      const p1 = rectEdge(from, to);
      const tip = rectEdge(to, from);
      const p2 = pullBack(tip, p1, 6); // keep the arrowhead visible at the edge
      built.push({
        d: `M${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
        arrow,
      });
    }

    // include the provisional flag: a provisional arrow and its confirmed
    // successor share the same key and geometry, and the state must still
    // update so the confirmed treatment replaces the provisional one
    const serialized = built.map((b) => `${b.arrow.key}:${b.arrow.provisional ? 'p' : 'c'}:${b.d}`).join('|');
    if (serialized !== lastSerialized.current) {
      lastSerialized.current = serialized;
      setPaths(built);
    }
  };

  // recompute after every render, once more after entry animations, and on
  // reliable layout changes (ResizeObserver + resize/scroll) — no fixed-timeout-only updates
  useLayoutEffect(() => {
    compute();
    const t = setTimeout(compute, 480);
    const t2 = setTimeout(compute, 900);
    let ro: ResizeObserver | null = null;
    const container = containerRef.current;
    if (container && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => compute());
      ro.observe(container);
      // observe anchors as they register (cards entering/leaving the battlefield)
      for (const el of anchorsRef.current?.values() ?? []) ro.observe(el);
    }
    return () => {
      clearTimeout(t);
      clearTimeout(t2);
      ro?.disconnect();
    };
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
  }, [combat, provisionalBlocks]);

  if (!combat || paths.length === 0) return null;

  return (
    <svg className="combat-svg" aria-hidden="true">
      <defs>
        <marker id="arrow-attack" markerWidth="8" markerHeight="8" refX="6.4" refY="4" orient="auto">
          <polygon points="0 0, 8 4, 0 8" fill="#ff7043" />
        </marker>
        <marker id="arrow-block" markerWidth="8" markerHeight="8" refX="6.4" refY="4" orient="auto">
          <polygon points="0 0, 8 4, 0 8" fill="#56d4dd" />
        </marker>
        <marker id="arrow-block-prov" markerWidth="8" markerHeight="8" refX="6.4" refY="4" orient="auto">
          <polygon points="0 0, 8 4, 0 8" fill="#8fe4ec" />
        </marker>
      </defs>
      {paths.map(({ d, arrow }) => (
        <path
          key={arrow.key}
          d={d}
          fill="none"
          stroke={arrow.kind === 'attack' ? '#ff7043' : arrow.provisional ? '#8fe4ec' : '#56d4dd'}
          strokeWidth={arrow.kind === 'attack' ? 3 : 2.4}
          strokeLinecap="round"
          strokeDasharray={arrow.kind === 'attack' ? undefined : arrow.provisional ? '4 5' : '8 5'}
          opacity={arrow.provisional ? 0.8 : 0.95}
          markerEnd={`url(#${arrow.kind === 'attack' ? 'arrow-attack' : arrow.provisional ? 'arrow-block-prov' : 'arrow-block'})`}
          className={[
            arrow.kind === 'attack' ? 'attack-path' : 'block-path',
            arrow.provisional ? 'block-path-provisional' : '',
          ].join(' ')}
        />
      ))}
    </svg>
  );
}
