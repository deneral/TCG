'use client';

import { useState } from 'react';
import type { GameState, PlayerId } from '@/lib/game/types';
import { SOVEREIGN_MAP } from '@/lib/game/registry';

// ============================================================
// Match report: winner, starting player, turns, final Health,
// Essence spent, Echoes, Ascendant Powers, key events.
// ============================================================

export function MatchReport({
  s,
  onRematch,
  onExit,
}: {
  s: GameState;
  onRematch: () => void;
  onExit: () => void;
}) {
  const [showLog, setShowLog] = useState(false);
  const report = s.stats;
  const sovs: [string, string] = [
    SOVEREIGN_MAP[s.players[0].sovereignId]!.name,
    SOVEREIGN_MAP[s.players[1].sovereignId]!.name,
  ];

  const rows: string[][] = [
    ['Winner', ...sovs.map((_, i) => (report.winner === i ? 'winner' : report.winner === 'draw' ? 'draw' : '—'))],
    ['Starting player', ...sovs.map((_, i) => (report.startingPlayer === i ? 'started' : 'second'))],
    ['Final Health', ...report.finalHealth.map((h) => String(Math.max(0, h)))],
    ['Essence spent', ...report.stats.map((st) => String(st.essenceSpent))],
    ['Essence available (total)', ...report.stats.map((st) => String(st.essenceTotal))],
    ['Echoes generated', ...report.stats.map((st) => String(st.echoesGenerated))],
    ['Echoes spent', ...report.stats.map((st) => String(st.echoesSpent))],
    ['Cards drawn', ...report.stats.map((st) => String(st.cardsDrawn))],
    ['Creatures lost', ...report.stats.map((st) => String(st.creaturesLost))],
    ['Creatures destroyed (enemy)', ...report.stats.map((st) => String(st.creaturesKilled))],
    ['Spells cast', ...report.stats.map((st) => String(st.spellsCast))],
    ['Interventions cast', ...report.stats.map((st) => String(st.interventionsCast))],
    ['Ascendant Powers', ...report.stats.map((st) => String(st.powers))],
    ['Damage dealt to Sovereign', ...report.stats.map((st) => String(st.damageDealtToSovereign))],
  ];

  const p = (i: PlayerId) => (i === 0 ? 'You' : 'AI');

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 overflow-y-auto" style={{ background: 'rgba(6,4,2,0.88)' }}>
      <div className="panel p-6 w-[560px] max-w-full">
        <div className="display text-2xl gold text-center">
          {report.winner === 'draw'
            ? 'A draw — the Sovereigns withdraw'
            : `${report.winner === 0 ? 'Victory' : 'Defeat'}`}
        </div>
        <div className="text-center text-xs mb-4" style={{ color: 'var(--ink-dim)' }}>
          {report.winner === 'draw'
            ? 'Simultaneous fall'
            : `${sovs[report.winner as 0 | 1]} prevails after ${report.turns} turns`}
        </div>
        <div className="divider my-3" />
        <table className="labo w-full">
          <thead>
            <tr>
              <th>Metric</th>
              <th>{sovs[0]} ({p(0)})</th>
              <th>{sovs[1]} ({p(1)})</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]}>
                <td>{r[0]}</td>
                <td>{r[1]}</td>
                <td>{r[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {report.keyEvents.length > 0 ? (
          <>
            <div className="display text-sm gold mt-4 mb-1">Key moments</div>
            <div className="flex flex-col gap-1">
              {report.keyEvents.slice(-14).map((e, i) => (
                <div key={i} className="logline logline-effect" style={{ fontSize: 11 }}>
                  <span className="gold" style={{ fontSize: 10, marginRight: 4 }}>T{e.turn}</span>
                  {e.text}
                </div>
              ))}
            </div>
          </>
        ) : null}
        <div className="divider my-4" />
        <div className="flex justify-between gap-2">
          <button className="btn btn-ghost" onClick={() => setShowLog((v) => !v)}>
            {showLog ? 'Hide transcript' : 'Full transcript'}
          </button>
          <div className="flex gap-2">
            <button className="btn btn-primary" onClick={onRematch}>
              Rematch (new seed)
            </button>
            <button className="btn" onClick={onExit}>
              Leave table
            </button>
          </div>
        </div>
        {showLog ? (
          <div className="mt-3 max-h-64 overflow-y-auto flex flex-col gap-1">
            {s.log.map((l, i) => (
              <div key={i} className={`logline logline-${l.kind}`}>
                <span className="gold" style={{ fontSize: 10, marginRight: 4 }}>
                  {l.turn}
                </span>
                {l.text}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
