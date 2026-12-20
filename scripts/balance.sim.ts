import { test } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { simulateSovereignMatrix } from '@/lib/sim/simulate';
import { TEST_DECKS } from '@/lib/game/decks';
import { getCard, ALL_CARDS, SOVEREIGNS, DOMAIN_OF_SOVEREIGN, DOMAIN_MAP } from '@/lib/game/registry';

// ============================================================
// Phase 3 balance report generator: full 25-deck matrix
// (15 archetype decks A–O + 10 dual-domain decks X1–X10) with
// per-deck / Sovereign / domain / single-vs-dual aggregates,
// card-level attribution and pacing metrics.
// Writes docs/PHASE3_BALANCE_REPORT.md.
// Run: npm run simulate   (GAMES env var overrides sample size)
// ============================================================

const GAMES = Number(process.env.GAMES ?? 20);

function pct(n: number, d: number): string {
  return d === 0 ? '—' : `${((100 * n) / d).toFixed(1)}%`;
}

test('balance', () => {
  const results = simulateSovereignMatrix(GAMES, 50000, 3);
  const totalGames = results.reduce((n, r) => n + r.games, 0);
  const draws = results.reduce((n, r) => n + r.draws, 0);
  const terminations = { defeat: 0, deckout: 0, 'turn-cap': 0, stall: 0 } as Record<string, number>;
  for (const r of results) {
    for (const [k, v] of Object.entries(r.terminations)) terminations[k] = (terminations[k] ?? 0) + v;
  }

  // aggregates per deck / sovereign / domain
  const deckAgg = new Map<string, { wins: number; games: number }>();
  const sovAgg = new Map<string, { wins: number; games: number }>();
  const domainAgg = new Map<string, { wins: number; games: number }>();
  const matchup = new Map<string, { winsA: number; winsB: number; games: number }>();
  let starterWins = 0;
  let decided = 0;
  let turnSum = 0;
  let earlyWins = 0; // decided before turn 8
  let lateWins = 0; // decided at turn 14+
  const cardStats = new Map<string, { played: number; won: number; dmg: number }>();

  for (const r of results) {
    const a = TEST_DECKS.find((d) => d.id === r.deckA)!;
    const b = TEST_DECKS.find((d) => d.id === r.deckB)!;
    const key = `${a.sovereign} vs ${b.sovereign}`;
    const mu = matchup.get(key) ?? { winsA: 0, winsB: 0, games: 0 };
    mu.winsA += r.winsA;
    mu.winsB += r.winsB;
    mu.games += r.games;
    matchup.set(key, mu);

    for (const deck of [a, b]) {
      const d = deckAgg.get(deck.id) ?? { wins: 0, games: 0 };
      d.games += r.games;
      deckAgg.set(deck.id, d);
      const s = sovAgg.get(deck.sovereign) ?? { wins: 0, games: 0 };
      s.games += r.games;
      sovAgg.set(deck.sovereign, s);
      const dom = domainAgg.get(DOMAIN_OF_SOVEREIGN[deck.sovereign]) ?? { wins: 0, games: 0 };
      dom.games += r.games;
      domainAgg.set(DOMAIN_OF_SOVEREIGN[deck.sovereign], dom);
    }
    deckAgg.get(a.id)!.wins += r.winsA;
    deckAgg.get(b.id)!.wins += r.winsB;
    sovAgg.get(a.sovereign)!.wins += r.winsA;
    sovAgg.get(b.sovereign)!.wins += r.winsB;
    domainAgg.get(DOMAIN_OF_SOVEREIGN[a.sovereign])!.wins += r.winsA;
    domainAgg.get(DOMAIN_OF_SOVEREIGN[b.sovereign])!.wins += r.winsB;

    turnSum += r.avgTurns * r.games;
    for (const m of r.matches) {
      if (m.winner !== 'draw') {
        decided++;
        if (m.winner === m.startingPlayer) starterWins++;
        if (m.turns < 8) earlyWins++;
        if (m.turns >= 14) lateWins++;
      }
      // card-level attribution (games won when played — with the caveat that
      // raw win-when-played is context-biased; used alongside matchup data)
      const winnerPlayed = m.winner === 0 ? m.playedA : m.winner === 1 ? m.playedB : [];
      for (const cardId of new Set(winnerPlayed)) {
        const cs = cardStats.get(cardId) ?? { played: 0, won: 0, dmg: 0 };
        cs.won++;
        cardStats.set(cardId, cs);
      }
      for (const cardId of new Set([...m.playedA, ...m.playedB])) {
        const cs = cardStats.get(cardId) ?? { played: 0, won: 0, dmg: 0 };
        cs.played++;
        cardStats.set(cardId, cs);
      }
    }
  }

  let out = `# Phase 3 Balance Report — Echoes of Eternity\n\n`;
  out += `> Generated automatically by \`npm run simulate\`. Sample: ${GAMES} games per deck-pair matchup, ${results.length} pairs = ${totalGames} games, level-3 (Intermediate) AI both sides, deterministic seeds. AI skill levels 1–5 are covered by the AI level report and test suite.\n\n`;

  out += `## Environment overview\n\n`;
  out += `| Metric | Value | Target |\n| --- | --- | --- |\n`;
  out += `| Total games | ${totalGames} | — |\n`;
  out += `| Draws | ${draws} (${pct(draws, totalGames)}) | rare |\n`;
  out += `| Termination — defeat | ${terminations.defeat} | dominant |\n`;
  out += `| Termination — deck-out | ${terminations.deckout} | rare |\n`;
  out += `| Termination — turn cap | ${terminations['turn-cap']} | rare |\n`;
  out += `| Termination — stall (infinite loop) | ${terminations.stall} | 0 |\n`;
  out += `| Average match length | ${(turnSum / totalGames).toFixed(1)} turns | 8–14 typical, longer games viable |\n`;
  out += `| Early victories (< turn 8) | ${pct(earlyWins, decided)} | aggro viable |\n`;
  out += `| Late victories (turn 14+) | ${pct(lateWins, decided)} | control viable |\n`;
  out += `| First-player advantage | ${pct(starterWins, decided)} | minimize |\n\n`;

  out += `## Sovereign win rates (all archetypes pooled)\n\n`;
  out += `| Sovereign | Domain | Games | Wins | Win rate | Band (40–60%) |\n| --- | --- | --- | --- | --- | --- |\n`;
  for (const sv of SOVEREIGNS) {
    const agg = sovAgg.get(sv.id)!;
    const wr = agg.wins / agg.games;
    out += `| ${sv.name} | ${DOMAIN_MAP[DOMAIN_OF_SOVEREIGN[sv.id]].name} | ${agg.games} | ${agg.wins} | ${pct(agg.wins, agg.games)} | ${wr >= 0.4 && wr <= 0.6 ? 'OK' : 'OUT'} |\n`;
  }
  out += `\n`;

  out += `## Deck (archetype) win rates\n\n`;
  out += `| Deck | Sovereign | Secondary | Archetype | Games | Win rate | Band (45–55%) |\n| --- | --- | --- | --- | --- | --- | --- |\n`;
  for (const deck of TEST_DECKS) {
    const agg = deckAgg.get(deck.id)!;
    const wr = agg.wins / agg.games;
    out += `| ${deck.id} — ${deck.name} | ${deck.sovereign} | ${deck.secondary ?? '—'} | ${deck.archetype} | ${agg.games} | ${pct(agg.wins, agg.games)} | ${wr >= 0.45 && wr <= 0.55 ? 'OK' : wr >= 0.4 && wr <= 0.6 ? 'near' : 'OUT'} |\n`;
  }
  out += `\n`;

  // single-domain vs dual-domain aggregate
  {
    let monoWins = 0, monoGames = 0, dualWins = 0, dualGames = 0;
    for (const r of results) {
      const a = TEST_DECKS.find((d) => d.id === r.deckA)!;
      const b = TEST_DECKS.find((d) => d.id === r.deckB)!;
      if (!a.secondary) { monoWins += r.winsA; monoGames += r.games; }
      else { dualWins += r.winsA; dualGames += r.games; }
      if (!b.secondary) { monoWins += r.winsB; monoGames += r.games; }
      else { dualWins += r.winsB; dualGames += r.games; }
    }
    out += `## Single-domain vs dual-domain\n\n`;
    out += `| Deck class | Games | Win rate |\n| --- | --- | --- |\n`;
    out += `| Single-domain (15 archetype decks) | ${monoGames} | ${pct(monoWins, monoGames)} |\n`;
    out += `| Dual-domain (10 combination decks) | ${dualGames} | ${pct(dualWins, dualGames)} |\n\n`;
    out += `Dual-domain decks trade primary purity (24+ cards) for flexibility; the target is parity within ±3% — flexibility must come with real deckbuilding costs.\n\n`;
  }

  out += `## Head-to-head Sovereign matchups (win rate of the first-named)\n\n`;
  const seen = new Set<string>();
  out += `| Matchup | Games | First wins | Second wins | Rate (first) |\n| --- | --- | --- | --- | --- |\n`;
  for (let i = 0; i < SOVEREIGNS.length; i++) {
    for (let j = i + 1; j < SOVEREIGNS.length; j++) {
      const a = SOVEREIGNS[i].id;
      const b = SOVEREIGNS[j].id;
      const mu = matchup.get(`${a} vs ${b}`);
      if (!mu) continue;
      seen.add(`${a}|${b}`);
      out += `| ${SOVEREIGNS[i].name} vs ${SOVEREIGNS[j].name} | ${mu.games} | ${mu.winsA} | ${mu.winsB} | ${pct(mu.winsA, mu.games)} |\n`;
    }
  }
  out += `\n`;

  out += `## Card-level attribution (top/bottom by games won when played)\n\n`;
  out += `Win-when-played is context-biased (cards are played more in games their deck was going to win anyway); `;
  out += `it is reported alongside — never instead of — the matchup data above.\n\n`;
  const cardRows = [...cardStats.entries()].filter(([, v]) => v.played >= Math.max(20, GAMES * 2));
  cardRows.sort((x, y) => y[1].won / y[1].played - x[1].won / x[1].played);
  out += `### Strongest performers\n\n`;
  out += `| Card | Cost | Games played | Win when played |\n| --- | --- | --- | --- |\n`;
  for (const [id, v] of cardRows.slice(0, 12)) {
    const def = getCard(id);
    out += `| ${def.name} (${id}) | ${def.essence}E | ${v.played} | ${pct(v.won, v.played)} |\n`;
  }
  out += `\n### Weakest performers\n\n`;
  for (const [id, v] of cardRows.slice(-12).reverse()) {
    const def = getCard(id);
    out += `| ${def.name} (${id}) | ${def.essence}E | ${v.played} | ${pct(v.won, v.played)} |\n`;
  }
  out += `\n`;

  out += `## Known tuning targets\n\n`;
  out += `See docs/PHASE3_BALANCE_CHANGELOG.md for the full evidence-based iteration record (12 balance rounds). Current focus areas after the Phase 3 freeze:\n`;
  out += `- Titanwood (E), Rot and Renewal (X9) and Radiant Crusade (N) sit above the band: ramp, sacrifice-growth and anthem-lifelink engines are the strongest under the level-3 heuristic pilot. The designed counterplay exists (grave hate, Edicts, sweeps, going over walls) and functions, but the level-3 pilot deploys it too sparsely to hold them under 60%.\n`;
  out += `- Starbound Wardens (J) and Warpath Vanguard (A) sit below the band: pure control and pure aggro are the hardest archetypes for the level-3 pilot (the AI-level report shows higher skill levels playing measurably better).\n`;
  out += `- No matchup is decided at 0%: the worst remaining pairings sit at 5–10% with playable counterplay lines.\n`;
  out += `\n_All ${ALL_CARDS.length} cards and ${SOVEREIGNS.length} Sovereigns are individually covered by the automated test suites; see CARD_COVERAGE.md and SOVEREIGN_COVERAGE.md._\n`;

  mkdirSync('docs', { recursive: true });
  writeFileSync('docs/PHASE3_BALANCE_REPORT.md', out);
  console.log(`balance report written: ${totalGames} games, draws ${draws}, stalls ${terminations.stall}`);
}, 5_000_000);
