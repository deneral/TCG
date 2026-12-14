'use client';

import type { CardDef, GameState, Perm } from '@/lib/game/types';
import { KEYWORD_TEXT } from '@/lib/game/types';
import { TYPE_LABEL, DOMAIN_LABEL } from '@/lib/game/registry';
import { CardFrame } from './CardFrame';
import { DomainSigil } from '../CardView';

// ============================================================
// CardInspector — tablet-friendly card inspection.
// Large artwork, complete rules, keywords with explanations,
// cost / domain / type, live permanent state. Opening it never
// triggers a card action (separate long-press gesture).
// ============================================================

export interface InspectState {
  def: CardDef;
  perm?: Perm;
  stateNote?: string;
}

export function CardInspector({
  inspection,
  onClose,
}: {
  inspection: InspectState | null;
  onClose: () => void;
}) {
  if (!inspection) return null;
  const { def, perm, stateNote } = inspection;
  const s: GameState | null = null;
  void s;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      style={{ background: 'rgba(4, 3, 2, 0.82)', backdropFilter: 'blur(3px)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect ${def.name}`}
    >
      <div
        className="max-w-[820px] w-full max-h-full overflow-y-auto flex items-start justify-center gap-6 flex-col md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-1 min-w-0 flex justify-center md:justify-end" style={{ maxWidth: 320 }}>
          <CardFrame def={def} size="lg" showFlavor />
        </div>
        <div className="flex-1 min-w-0 panel p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="display text-xl gold-bright leading-tight">{def.name}</div>
              <div className="flex items-center gap-2 mt-1 text-xs" style={{ color: 'var(--ink-dim)' }}>
                <DomainSigil domain={def.domain} size={13} />
                {DOMAIN_LABEL[def.domain]}
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close inspection">
              ✕ Close
            </button>
          </div>
          <div className="divider my-3" />
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="chip chip-essence">
              <span className="dot" /> Essence {def.essence}
            </span>
            {def.echo ? (
              <span className="chip chip-echo">
                <span className="dot" /> Echo {def.echo}
              </span>
            ) : null}
            <span className="chip">{TYPE_LABEL[def.type]}{def.subtypes.length ? ` — ${def.subtypes.join(' ')}` : ''}</span>
            {def.legendary ? <span className="chip" style={{ color: 'var(--gold-bright)' }}>✦ Legendary — one copy per battlefield</span> : null}
            {def.equipment ? <span className="chip">Equipment</span> : null}
            <span className="chip">{def.rarity}</span>
            {perm ? (
              <span className="chip">
                current {perm.baseAtk + perm.buffs.reduce((n, b) => n + b.atk, 0)}/{perm.baseHp + perm.buffs.reduce((n, b) => n + b.hp, 0)}
                {perm.markedDamage > 0 ? ` · −${perm.markedDamage} damage marked` : ''}
                {perm.counters > 0 ? ` · ${perm.counters} counters` : ''}
              </span>
            ) : null}
            {stateNote ? <span className="chip">{stateNote}</span> : null}
          </div>

          <div
            className="mt-4 p-4 rounded-lg text-sm leading-relaxed"
            style={{
              background: 'linear-gradient(175deg, rgba(233,220,190,0.94), rgba(210,195,160,0.92))',
              color: '#241c0e',
              boxShadow: 'inset 0 0 14px rgba(87,66,30,0.25)',
              fontFamily: 'var(--serif)',
            }}
          >
            {def.text || 'No additional rules text.'}
          </div>

          {(def.keywords ?? []).length > 0 ? (
            <div className="mt-4">
              <div className="display text-sm gold mb-2">Keywords</div>
              <div className="flex flex-col gap-2">
                {(def.keywords ?? []).map((k, i) => (
                  <div key={i} className="text-xs leading-snug" style={{ color: 'var(--ink-soft)' }}>
                    <b className="gold">{KEYWORD_TEXT[k.id].split(' — ')[0]}</b>
                    {' — '}
                    {KEYWORD_TEXT[k.id].split(' — ')[1]?.replace('X', String(k.x ?? 1))}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {def.flavor ? (
            <div className="mt-4 text-xs italic" style={{ color: 'var(--ink-dim)' }}>
              “{def.flavor}”
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
