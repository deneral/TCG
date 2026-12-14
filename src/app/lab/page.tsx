'use client';
import Link from 'next/link';

import { useState } from 'react';
import { TEST_DECKS } from '@/lib/game/decks';
import { simulateSeries, simulateRoundRobin, simulateSovereignMatrix, type SeriesResult } from '@/lib/sim/simulate';
import { DomainSigil } from '@/components/CardView';
import { SOVEREIGN_MAP, DOMAIN_OF_SOVEREIGN } from '@/lib/game/registry';
import { DOMAIN_THEMES } from '@/components/ui/tokens';
import type { AiLevel } from '@/lib/ai/profiles';

// ============================================================
// Balance lab — a professional testing & analysis environment.
// Preserved: pair / round-robin / sovereign-matrix modes, game
// counts, AI levels, progress reporting, result tables, per-deck
// summary, last-match data and JSON export.
// ============================================================

export default function Lab() {
  const [mode, setMode] = useState<'pair' | 'rr' | 'matrix'>('pair');
  const [deckA, setDeckA] = useState('A');
  const [deckB, setDeckB] = useState('E');
  const [games, setGames] = useState(20);
  const [level, setLevel] = useState<AiLevel>(3);
  const [results, setResults] = useState<SeriesResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);

  const run = async () => {
    setRunning(true);
    setResults(null);
    setProgress(0);
    await new Promise((r) => setTimeout(r, 30));
    const out: SeriesResult[] = [];
    if (mode === 'pair') {
      const a = TEST_DECKS.find((d) => d.id === deckA)!;
      const b = TEST_DECKS.find((d) => d.id === deckB)!;
      out.push(simulateSeries(a, b, games, 101, level, level));
      setProgress(1);
    } else if (mode === 'rr') {
      const all = simulateRoundRobin(games, 501, level, (d, t) => {
        setProgress(d / t);
      });
      out.push(...all);
    } else {
      const all = simulateSovereignMatrix(games, 501, level, (d, t) => {
        setProgress(d / t);
      });
      out.push(...all);
    }
    setResults(out);
    setRunning(false);
  };

  const exportJson = () => {
    if (!results) return;
    const blob = new Blob([JSON.stringify(results, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'echoes-of-eternity-balance-run.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalGames = results?.reduce((n, r) => n + r.games, 0) ?? 0;

  return (
    <main className="min-h-[100dvh] px-4 py-6 safe-pad" style={{ maxWidth: 1400, margin: '0 auto' }}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <div className="display text-2xl gold-bright">Balance lab</div>
          <div className="text-xs" style={{ color: 'var(--ink-dim)' }}>
            AI vs AI series across the five domains · 10 archetype decks · 5 skill levels — developer tool
          </div>
        </div>
        <Link className="btn btn-ghost" href="/">
          ◂ Back to the table
        </Link>
      </div>
      <div className="divider mb-5" />

      {/* controls */}
      <div className="panel p-4 mb-6 flex flex-wrap items-center gap-3">
        <div className="flex gap-1.5">
          <ModeButton active={mode === 'pair'} onClick={() => setMode('pair')} label="Single matchup" />
          <ModeButton active={mode === 'rr'} onClick={() => setMode('rr')} label="Round robin (10 decks)" />
          <ModeButton active={mode === 'matrix'} onClick={() => setMode('matrix')} label="Sovereign matrix" />
        </div>
        {mode === 'pair' ? (
          <>
            <DeckPicker value={deckA} onChange={setDeckA} label="Deck A" />
            <span className="gold display">vs</span>
            <DeckPicker value={deckB} onChange={setDeckB} label="Deck B" />
          </>
        ) : null}
        <label className="text-xs flex items-center gap-2" style={{ color: 'var(--ink-dim)' }}>
          games/pair:
          <input
            className="ctl num"
            type="number"
            min={5}
            max={200}
            step={5}
            value={games}
            onChange={(e) => setGames(Number(e.target.value) || 20)}
            style={{ width: 74 }}
          />
        </label>
        <label className="text-xs flex items-center gap-2" style={{ color: 'var(--ink-dim)' }}>
          AI level:
          <select
            className="ctl"
            value={level}
            onChange={(e) => setLevel(Number(e.target.value) as AiLevel)}
          >
            {[1, 2, 3, 4, 5].map((l) => (
              <option key={l} value={l}>
                {l} {l === 5 ? '(slow search)' : ''}
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn-primary" onClick={run} disabled={running}>
          {running ? `Simulating… ${(progress * 100).toFixed(0)}%` : 'Run series ▸'}
        </button>
        {results ? (
          <button className="btn btn-ghost" onClick={exportJson}>
            ⬇ Export JSON
          </button>
        ) : null}
      </div>

      {running ? (
        <div className="panel p-5 text-center text-sm" style={{ color: 'var(--ink-dim)' }}>
          {mode === 'rr'
            ? `round robin — ${games} games per pairing, ${(TEST_DECKS.length * (TEST_DECKS.length - 1)) / 2} pairings`
            : mode === 'matrix'
              ? `Sovereign matrix — ${games} games per matchup, 55 deck matchups`
              : `playing ${games} games…`}
          <div className="hpbar mt-3" style={{ maxWidth: 420, margin: '12px auto 0' }}>
            <div style={{ width: `${progress * 100}%`, background: 'linear-gradient(90deg,#d4af37,#8a6d2f)' }} />
          </div>
        </div>
      ) : null}

      {/* results */}
      {results && results.length > 0 ? (
        <div className="flex flex-col gap-6">
          {/* metric cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <MetricCard label="Games simulated" value={String(totalGames)} />
            <MetricCard
              label="Avg turns"
              value={(results.reduce((n, r) => n + r.avgTurns * r.games, 0) / Math.max(1, totalGames)).toFixed(1)}
              hint="target 8–14"
            />
            <MetricCard
              label="In 40–60% band"
              value={`${results.filter((r) => r.winRateA >= 0.4 && r.winRateA <= 0.6).length}/${results.length}`}
              hint="pairings viable"
            />
            <MetricCard
              label="Draws"
              value={String(results.reduce((n, r) => n + r.draws, 0))}
            />
          </div>

          {/* series table */}
          <div className="panel p-4 overflow-x-auto">
            <div className="display text-sm gold mb-3">Series results ({totalGames} games)</div>
            <table className="labo">
              <thead>
                <tr>
                  <th>Matchup</th>
                  <th>Games</th>
                  <th>Wins A</th>
                  <th>Wins B</th>
                  <th>Draws</th>
                  <th>Win rate A</th>
                  <th>Win-rate bar</th>
                  <th>Avg turns</th>
                  <th>&lt;5 turns</th>
                  <th>≥10 turns</th>
                  <th>Powers A/B</th>
                  <th>Echoes A/B</th>
                  <th>Starter wins</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => {
                  const a = TEST_DECKS.find((d) => d.id === r.deckA)!;
                  const b = TEST_DECKS.find((d) => d.id === r.deckB)!;
                  const wr = (r.winRateA * 100).toFixed(1);
                  const band = r.winRateA >= 0.4 && r.winRateA <= 0.6;
                  return (
                    <tr key={i}>
                      <td>
                        {a.name} <span style={{ color: 'var(--ink-dim)' }}>vs</span> {b.name}
                      </td>
                      <td className="num">{r.games}</td>
                      <td className="num">{r.winsA}</td>
                      <td className="num">{r.winsB}</td>
                      <td className="num">{r.draws}</td>
                      <td style={{ color: band ? 'var(--wilds)' : 'var(--flame)', fontWeight: 700 }} className="num">
                        {wr}%{band ? '' : ' ⚠'}
                      </td>
                      <td>
                        <div className="wr-bar">
                          <div
                            style={{
                              width: `${Math.max(2, r.winRateA * 100)}%`,
                              background: band
                                ? 'linear-gradient(90deg,#58b368,#2e7a3d)'
                                : 'linear-gradient(90deg,#e2543e,#8f2b1f)',
                            }}
                          />
                        </div>
                      </td>
                      <td className="num">{r.avgTurns.toFixed(1)}</td>
                      <td className="num">{r.gamesBeforeTurn5}</td>
                      <td className="num">{r.gamesTurn10Plus}</td>
                      <td className="num">
                        {r.avgPowersA.toFixed(1)} / {r.avgPowersB.toFixed(1)}
                      </td>
                      <td className="num">
                        {r.avgEchoesGenA.toFixed(1)} / {r.avgEchoesGenB.toFixed(1)}
                      </td>
                      <td className="num">{(r.startAdvantageA * 100).toFixed(0)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="text-[10px] mt-3" style={{ color: 'var(--ink-dim)' }}>
              Target bands: archetype win rate 45–55% (green = inside the broader 40–60% viable band), average
              match 8–14 turns, games ending before turn 5 uncommon, turn-10+ games viable.
            </div>
          </div>

          {/* per-deck summary */}
          {results.length > 1 ? (
            <div className="panel p-4 overflow-x-auto">
              <div className="display text-sm gold mb-3">Deck summary across all pairings</div>
              <table className="labo">
                <thead>
                  <tr>
                    <th>Deck</th>
                    <th>Sovereign</th>
                    <th>Domain</th>
                    <th>Games</th>
                    <th>Wins</th>
                    <th>Win rate</th>
                    <th>Win-rate bar</th>
                    <th>Avg echoes</th>
                    <th>Avg powers</th>
                    <th>Avg Essence spent</th>
                  </tr>
                </thead>
                <tbody>
                  {TEST_DECKS.map((d) => {
                    let wins = 0;
                    let played = 0;
                    let echoes = 0;
                    let man = 0;
                    let ess = 0;
                    for (const r of results) {
                      if (r.deckA === d.id) {
                        wins += r.winsA;
                        played += r.games;
                        echoes += r.avgEchoesGenA * r.games;
                        man += r.avgPowersA * r.games;
                        ess += r.avgEssenceSpentA * r.games;
                      }
                      if (r.deckB === d.id) {
                        wins += r.winsB;
                        played += r.games;
                        echoes += r.avgEchoesGenB * r.games;
                        man += r.avgPowersB * r.games;
                        ess += r.avgEssenceSpentB * r.games;
                      }
                    }
                    if (played === 0) return null;
                    const wr = wins / played;
                    const band = wr >= 0.45 && wr <= 0.55;
                    const sov = SOVEREIGN_MAP[d.sovereign]!;
                    const theme = DOMAIN_THEMES[sov.domain];
                    return (
                      <tr key={d.id}>
                        <td>
                          {d.name} ({d.archetype})
                        </td>
                        <td>
                          <span className="flex items-center gap-1.5">
                            <DomainSigil domain={sov.domain} size={12} />
                            <span style={{ color: theme.soft }}>{sov.name.split(',')[0]}</span>
                          </span>
                        </td>
                        <td>{DOMAIN_OF_SOVEREIGN[d.sovereign]}</td>
                        <td className="num">{played}</td>
                        <td className="num">{wins}</td>
                        <td style={{ color: band ? 'var(--wilds)' : 'var(--flame)', fontWeight: 700 }} className="num">
                          {(wr * 100).toFixed(1)}%
                        </td>
                        <td>
                          <div className="wr-bar">
                            <div
                              style={{
                                width: `${Math.max(2, wr * 100)}%`,
                                background: band
                                  ? 'linear-gradient(90deg,#58b368,#2e7a3d)'
                                  : 'linear-gradient(90deg,#e2543e,#8f2b1f)',
                              }}
                            />
                          </div>
                        </td>
                        <td className="num">{(echoes / played).toFixed(1)}</td>
                        <td className="num">{(man / played).toFixed(1)}</td>
                        <td className="num">{(ess / played).toFixed(0)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="text-[10px] mt-3" style={{ color: 'var(--ink-dim)' }}>
                Target band for overall deck win rate: 45–55%.
              </div>
            </div>
          ) : (
            <div className="panel p-4" style={{ maxWidth: 720 }}>
              <div className="display text-sm gold mb-3">Last game log (per-match data)</div>
              <LastMatchLog result={results[0]} />
            </div>
          )}
        </div>
      ) : !running ? (
        <div className="panel p-10 text-center" style={{ color: 'var(--ink-dim)' }}>
          <div className="display text-lg mb-2">No results yet</div>
          <div className="text-xs">
            Choose a mode and run a series — results, metric cards and summaries appear here.
          </div>
        </div>
      ) : null}
    </main>
  );
}

function ModeButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button className={`btn ${active ? 'btn-primary' : 'btn-ghost'}`} onClick={onClick} aria-pressed={active}>
      {label}
    </button>
  );
}

function MetricCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="panel p-4">
      <div className="text-[10px] uppercase tracking-[0.18em]" style={{ color: 'var(--ink-dim)' }}>
        {label}
      </div>
      <div className="display text-2xl num mt-1" style={{ color: 'var(--gold-bright)' }}>
        {value}
      </div>
      {hint ? (
        <div className="text-[10px] mt-0.5" style={{ color: 'var(--ink-faint)' }}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}

function DeckPicker({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const d = TEST_DECKS.find((x) => x.id === value)!;
  const sov = SOVEREIGN_MAP[d.sovereign]!;
  return (
    <label className="flex items-center gap-2 text-xs">
      <span style={{ color: 'var(--ink-dim)' }}>{label}</span>
      <select className="ctl" value={value} onChange={(e) => onChange(e.target.value)}>
        {TEST_DECKS.map((t) => (
          <option key={t.id} value={t.id}>
            {t.id} — {t.name}
          </option>
        ))}
      </select>
      <DomainSigil domain={sov.domain} size={12} />
    </label>
  );
}

function LastMatchLog({ result }: { result: SeriesResult }) {
  const last = result.matches[result.matches.length - 1];
  if (!last) return <div className="text-xs italic">no games</div>;
  const rows: string[][] = [
    ['Winner', last.winner === 0 ? 'Deck A' : last.winner === 1 ? 'Deck B' : 'draw'],
    ['Turns', String(last.turns)],
    ['Started', last.startingPlayer === 0 ? 'A' : 'B'],
    ['Termination', last.termination],
    ['Final health', `${last.finalHealth[0]} / ${last.finalHealth[1]}`],
    ['Essence spent', `${last.stats[0].essenceSpent} / ${last.stats[1].essenceSpent}`],
    ['Echoes generated', `${last.stats[0].echoesGenerated} / ${last.stats[1].echoesGenerated}`],
    ['Echoes spent', `${last.stats[0].echoesSpent} / ${last.stats[1].echoesSpent}`],
    ['Cards drawn', `${last.stats[0].cardsDrawn} / ${last.stats[1].cardsDrawn}`],
    ['Ascendant Powers', `${last.stats[0].powers} / ${last.stats[1].powers}`],
    ['Creatures lost', `${last.stats[0].creaturesLost} / ${last.stats[1].creaturesLost}`],
    ['Damage to Sovereign', `${last.stats[0].damageDealtToSovereign} / ${last.stats[1].damageDealtToSovereign}`],
  ];
  return (
    <table className="labo">
      <tbody>
        {rows.map((r) => (
          <tr key={r[0]}>
            <td>{r[0]}</td>
            <td className="num">{r[1]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
