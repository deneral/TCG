'use client';

import { useEffect, useState } from 'react';
import type { GameState } from '@/lib/game/types';
import { getCard, TYPE_LABEL } from '@/lib/game/registry';
import { eff } from '@/lib/game/core';
import { CardFrame } from './CardFrame';
import type { PeekPayload } from './peek';

// ============================================================
// CardPeek — the magnified card for the iPhone-landscape UI.
// Press and hold any card: a large, readable copy floats above
// the battlefield while the finger stays down; release (or slide)
// closes it, and holding longer promotes to the full inspector.
// The overlay never takes pointer events, so the pressed card
// keeps receiving the gesture it started.
// ============================================================

/** Size the magnified card by the viewport: big, but it must fit. */
function peekCardWidth(): number {
  if (typeof window === 'undefined') return 260;
  const vh = window.innerHeight;
  const vw = window.innerWidth;
  // card height ≈ 1.4 × width — cap by ~72% of the viewport height
  // and by ~40% of its width (landscape phone: width is plentiful).
  return Math.round(Math.max(168, Math.min(vh * 0.5, vw * 0.4, 292)));
}

export function CardPeek({
  s,
  payload,
  onClose,
}: {
  s: GameState | null;
  payload: PeekPayload;
  onClose: () => void;
}) {
  const [cw, setCw] = useState(() => peekCardWidth());

  // keep size honest if the orientation changes mid-peek
  useEffect(() => {
    const update = () => setCw(peekCardWidth());
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Esc also closes (keyboard devices on small windows)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const { def, perm, championOf } = payload;

  // live battlefield state: effective stats, damage, counters
  let liveDef = def;
  let damage = 0;
  let counters = 0;
  let exhausted = false;
  let sick = false;
  if (perm && s) {
    const e = eff(s, perm);
    const view = getCard(perm.cardId);
    liveDef = { ...view, keywords: e.kws, atk: e.atk, hp: e.hp };
    damage = perm.markedDamage;
    counters = perm.counters;
    exhausted = perm.exhausted;
    sick = perm.sick;
  }

  const notes: string[] = [];
  if (championOf !== undefined) notes.push('Champion — command zone');
  if (sick) notes.push('summoning sickness');
  if (exhausted) notes.push('exhausted');
  if (damage > 0) notes.push(`−${damage} damage marked`);
  if (counters > 0) notes.push(`${counters} counters`);

  return (
    <div
      className="peek-overlay"
      aria-label={`Magnified ${def.name}`}
      role="dialog"
    >
      <div className="peek-card-wrap" style={{ ['--cw-lg' as string]: `${cw}px` }}>
        <CardFrame
          def={liveDef}
          size="lg"
          showFlavor
          damage={damage}
          counters={counters}
          exhausted={exhausted}
          sick={sick}
          compactRules={false}
          ariaLabel={`${def.name}${perm ? `, ${liveDef.atk} attack, ${liveDef.hp} health` : ''} — magnified`}
        />
        {notes.length > 0 ? (
          <div className="peek-notes">
            {notes.map((n) => (
              <span key={n} className="peek-note-chip">{n}</span>
            ))}
          </div>
        ) : null}
        <div className="peek-hint">
          <span className="peek-hint-type">{TYPE_LABEL[def.type]}</span>
          <span>release to close · keep holding for details</span>
        </div>
      </div>
    </div>
  );
}
