'use client';

import type { GameState } from '@/lib/game/types';

// ============================================================
// PhaseBar — the three-phase turn is always obvious:
// Creation → Combat → Dawn, with the live Combat step
// and a contextual prompt for the pending decision.
// ============================================================

const PHASES = [
  { id: 'creation', label: 'Creation', hint: 'Turn start — Essence refills, then deploy, cast, activate' },
  { id: 'combat', label: 'Combat', hint: 'Attackers, blockers, damage' },
  { id: 'dawn', label: 'Dawn', hint: 'End of turn — response window and hand limit' },
] as const;

const STEP_LABEL: Record<string, string> = {
  'declare-attackers': 'declare attackers',
  'attackers-response': 'response window',
  'declare-blockers': 'declare blockers',
  'blockers-response': 'response window',
  'first-strike': 'first strike damage',
  'pre-normal-damage': 'damage assignment',
  'normal-damage': 'combat damage',
  'post-combat': 'combat ends',
  'before-combat': 'muster',
  'dawn-window': 'end of turn',
  'dawn-hand': 'hand limit',
};

export function PhaseBar({
  s,
  compact = false,
}: {
  s: GameState;
  compact?: boolean;
}) {
  const idx = PHASES.findIndex((p) => p.id === s.phase);
  const activePhase = idx >= 0 ? PHASES[idx] : null;
  const stepLabel = s.step ? STEP_LABEL[s.step] ?? s.step : null;

  return (
    <div className="flex items-center gap-3 min-w-0">
      <span className="chip num shrink-0" title="Turn number">
        Turn <b className="gold">{s.turn}</b>
      </span>
      <div className="flex items-center rounded-full p-[3px] gap-[3px]" style={{ background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(212,175,55,0.2)' }}>
        {PHASES.map((p, i) => {
          const active = p.id === s.phase;
          const past = idx >= 0 && i < idx;
          return (
            <span
              key={p.id}
              className="phase-seg display"
              data-state={active ? 'active' : past ? 'past' : 'future'}
              title={p.hint}
            >
              {p.label}
            </span>
          );
        })}
      </div>
      {stepLabel && (s.phase === 'combat' || s.phase === 'dawn') ? (
        <span className="chip shrink-0 phase-step-chip" style={{ color: 'var(--flame)', borderColor: 'rgba(226,84,62,0.4)' }}>
          {stepLabel}
        </span>
      ) : null}
      {!compact && s.pending ? (
        <span className="text-xs truncate" style={{ color: 'var(--ink-dim)' }}>
          {s.pending.prompt}
        </span>
      ) : null}
      {activePhase ? null : null}
    </div>
  );
}
