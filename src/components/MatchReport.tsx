'use client';

import { useState } from 'react';
import type { GameState, PlayerId } from '@/lib/game/types';
import { SOVEREIGN_MAP } from '@/lib/game/registry';
import { DOMAIN_THEMES } from '@/components/ui/tokens';
import { SovereignPortrait } from '@/components/ui/CardArtwork';

// ============================================================
// MatchReport — victory / defeat presentation with per-Sovereign
// statistics and key moments.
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
  const sov0 = SOVEREIGN_MAP[s.players[0].sovereignId]!;
  const sov1 = SOVEREIGN_MAP[s.players[1].sovereignId]!;
  const sovs = [sov0, sov1];
  const iWon = report.winner === 0;
  const draw = report.winner === 'draw';

  const rows: string[][] = [
    ['Winner', ...sovs.map((_, i) => (report.winner === i ? 'victor' : draw ? 'draw' : '—'))],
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

  const p = (i: PlayerId) => (i === 0 ? 'you' : 'AI');

  return (
    <div
      className="fixed inset-0 z-[85] flex items-start justify-center p-4 overflow-y-auto"
      style={{ background: 'rgba(4,3,2,0.9)', backdropFilter: 'blur(4px)' }}
      role="dialog"
      aria-modal="true"
    >
      <div className="panel p-6 w-[720px] max-w-full my-auto">
        {/* banner */}
        <div className="text-center">
          <div
            className="display text-3xl phase-banner"
            style={{
              color: draw ? 'var(--ink)' : iWon ? 'var(--gold-bright)' : 'var(--flame)',
              textShadow: '0 2px 12px rgba(212,175,55,0.35)',
            }}
          >
            {draw ? 'A draw — the Sovereigns withdraw' : iWon ? 'Victory' : 'Defeat'}
          </div>
          <div className="glow-line my-3" style={{ maxWidth: 260, margin: '10px auto' }} />
          <div className="text-xs" style={{ color: 'var(--ink-dim)' }}>
            {draw
              ? 'Simultaneous fall of two thrones'
              : `${sovs[report.winner as 0 | 1].name} prevails after ${report.turns} turn${report.turns === 1 ? "" : "s"}`}
          </div>
        </div>

        {/* sovereigns face-off */}
        <div className="flex items-center justify-center gap-4 my-5">
          {sovs.map((sov, i) => {
            const theme = DOMAIN_THEMES[sov.domain];
            return (
              <div key={sov.id} className="flex flex-col items-center gap-1.5">
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    overflow: 'hidden',
                    border: `2px solid ${theme.accent}`,
                    boxShadow: report.winner === i ? `0 0 22px ${theme.glow}` : '0 2px 8px rgba(0,0,0,.6)',
                    opacity: report.winner === null || report.winner === i || draw ? 1 : 0.5,
                  }}
                >
                  <SovereignPortrait domain={sov.domain} seedKey={sov.id} />
                </div>
                <span className="text-xs font-semibold" style={{ color: theme.soft }}>
                  {sov.name.split(',')[0]}
                </span>
                <span className="text-[10px]" style={{ color: 'var(--ink-faint)' }}>
                  {p(i as PlayerId)} · {Math.max(0, report.finalHealth[i])} ♥
                </span>
              </div>
            );
          })}
        </div>

        <div className="divider my-3" />
        <div className="report-tiles" aria-label="Match highlights">
          {rows
            .filter((r) => ['Damage dealt to Sovereign', 'Creatures destroyed (enemy)', 'Spells cast', 'Ascendant Powers'].includes(r[0]))
            .map((r) => (
              <div key={r[0]} className="report-tile">
                <div className="report-tile-label">{r[0].replace(' (enemy)', '')}</div>
                <div className="report-tile-vals num">
                  <span>{r[1]}</span>
                  <i>you · AI</i>
                  <span>{r[2]}</span>
                </div>
              </div>
            ))}
        </div>
        <details className="report-details">
          <summary>Full statistics</summary>
        <div className="divider my-3" />
        <table className="labo w-full">
          <thead>
            <tr>
              <th>Metric</th>
              <th>{sovs[0].name.split(',')[0]}</th>
              <th>{sovs[1].name.split(',')[0]}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]}>
                <td>{r[0]}</td>
                <td className="num">{r[1]}</td>
                <td className="num">{r[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </details>

        {report.keyEvents.length > 0 ? (
          <>
            <div className="display text-sm gold mt-4 mb-1">Key moments</div>
            <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
              {report.keyEvents.slice(-14).map((e, i) => (
                <div key={i} className="logline logline-effect" style={{ fontSize: 11 }}>
                  <span className="gold num" style={{ fontSize: 10, marginRight: 4 }}>T{e.turn}</span>
                  {e.text}
                </div>
              ))}
            </div>
          </>
        ) : null}

        <div className="divider my-4" />
        <div className="flex flex-wrap justify-between gap-2">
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
                <span className="gold num" style={{ fontSize: 10, marginRight: 4 }}>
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
