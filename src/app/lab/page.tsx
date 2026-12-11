'use client';
import Link from 'next/link';

import { useState } from 'react';
import { TEST_DECKS } from '@/lib/game/decks';
import { simulateSeries, simulateRoundRobin, simulateSovereignMatrix, type SeriesResult } from '@/lib/sim/simulate';
import { DomainSigil } from '@/components/CardView';
import { SOVEREIGN_MAP, DOMAIN_OF_SOVEREIGN } from '@/lib/game/registry';
import type { AiLevel } from '@/lib/ai/profiles';

// ============================================================
// Balance lab: AI vs AI batch runs with win rates, match
// duration and the target bands — five Sovereigns, ten decks,
// selectable AI skill level.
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
    <main className="min-h-screen px-4 py-8" style={{ maxWidth: 1150, margin: '0 auto' }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="display text-2xl gold">Balance lab</div>
          <div className="text-xs" style={{ color: 'var(--ink-dim)' }}>
            AI vs AI series across the five domains · 10 archetype decks · 5 skill levels
          </div>
        </div>
        <Link className="btn btn-ghost" href="/">
          ◂ Back to the table
        </Link>
      </div>
      <div className="divider mb-5" />

      {/* controls */}
      <div className="panel p-4 mb-6 flex flex-wrap items-center gap-3">
        <div className="flex gap-1">
          <button className={`btn ${mode === 'pair' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setMode('pair')}>
            Single matchup
          </button>
          <button className={`btn ${mode === 'rr' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setMode('rr')}>
            Round robin (10 decks)
          </button>
          <button className={`btn ${mode === 'matrix' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setMode('matrix')}>
            Sovereign matrix
          </button>
        </div>
        {mode === 'pair' ? (
          <>
            <DeckPicker value={deckA} onChange={setDeckA} label="Deck A" />
            <span className="gold">vs</span>
            <DeckPicker value={deckB} onChange={setDeckB} label="Deck B" />
          </>
        ) : null}
        <label className="text-xs flex items-center gap-2">
          games/pair:
          <input
            type="number"
            min={5}
            max={200}
            step={5}
            value={games}
            onChange={(e) => setGames(Number(e.target.value) || 20)}
            style={{ width: 70, background: 'rgba(0,0,0,.4)', border: '1px solid var(--gold-faint)', borderRadius: 6, padding: '4px 8px', color: 'var(--ink)' }}
          />
        </label>
        <label className="text-xs flex items-center gap-2">
          AI level:
          <select
            value={level}
            onChange={(e) => setLevel(Number(e.target.value) as AiLevel)}
            style={{ background: 'rgba(0,0,0,.4)', border: '1px solid var(--gold-faint)', borderRadius: 6, padding: '4px 8px', color: 'var(--ink)' }}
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
            Export JSON
          </button>
        ) : null}
      </div>

      {running ? (
        <div className="panel-flat p-4 text-center text-sm" style={{ color: 'var(--ink-dim)' }}>
          {mode === 'rr' ? `round robin — ${games} games per pairing, ${TEST_DECKS.length * (TEST_DECKS.length - 1) / 2} pairings` : mode === 'matrix' ? `Sovereign matrix — ${games} games per matchup, 55 deck matchups` : `playing ${games} games…`}
          <div className="hpbar mt-2" style={{ maxWidth: 420, margin: '10px auto 0' }}>
            <div style={{ width: `${progress * 100}%`, background: 'linear-gradient(90deg,#d4af37,#8a6d2f)' }} />
          </div>
        </div>
      ) : null}

      {/* results */}
      {results && results.length > 0 ? (
        <div className="flex flex-col gap-6">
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
                      <td>{r.games}</td>
                      <td>{r.winsA}</td>
                      <td>{r.winsB}</td>
                      <td>{r.draws}</td>
                      <td style={{ color: band ? 'var(--wilds)' : 'var(--flame)', fontWeight: 700 }}>
                        {wr}%{band ? '' : ' ⚠'}
                      </td>
                      <td>{r.avgTurns.toFixed(1)}</td>
                      <td>{r.gamesBeforeTurn5}</td>
                      <td>{r.gamesTurn10Plus}</td>
                      <td>
                        {r.avgPowersA.toFixed(1)} / {r.avgPowersB.toFixed(1)}
                      </td>
                      <td>
                        {r.avgEchoesGenA.toFixed(1)} / {r.avgEchoesGenB.toFixed(1)}
                      </td>
                      <td>{(r.startAdvantageA * 100).toFixed(0)}%</td>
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
                    return (
                      <tr key={d.id}>
                        <td>
                          {d.name} ({d.archetype})
                        </td>
                        <td>
                          <span className="flex items-center gap-1">
                            <DomainSigil domain={sov.domain} size={12} />
                            {sov.name.split(',')[0]}
                          </span>
                        </td>
                        <td>{DOMAIN_OF_SOVEREIGN[d.sovereign]}</td>
                        <td>{played}</td>
                        <td>{wins}</td>
                        <td style={{ color: band ? 'var(--wilds)' : 'var(--flame)', fontWeight: 700 }}>
                          {(wr * 100).toFixed(1)}%
                        </td>
                        <td>{(echoes / played).toFixed(1)}</td>
                        <td>{(man / played).toFixed(1)}</td>
                        <td>{(ess / played).toFixed(0)}</td>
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
            <div className="panel p-4">
              <div className="display text-sm gold mb-3">Last game log (per-match data)</div>
              <LastMatchLog result={results[0]} />
            </div>
          )}
        </div>
      ) : null}
    </main>
  );
}

function DeckPicker({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const d = TEST_DECKS.find((x) => x.id === value)!;
  return (
    <label className="flex items-center gap-2 text-xs">
      <span style={{ color: 'var(--ink-dim)' }}>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          background: 'rgba(0,0,0,.4)',
          border: '1px solid var(--gold-faint)',
          borderRadius: 6,
          padding: '5px 8px',
          color: 'var(--ink)',
        }}
      >
        {TEST_DECKS.map((t) => (
          <option key={t.id} value={t.id}>
            {t.id} — {t.name}
          </option>
        ))}
      </select>
      <DomainSigil domain={SOVEREIGN_MAP[d.sovereign]!.domain} size={12} />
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
            <td>{r[1]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
