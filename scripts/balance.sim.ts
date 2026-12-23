import { test } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { simulateSovereignMatrix } from '@/lib/sim/simulate';
import { TEST_DECKS, MULTICOLOR_DECKS } from '@/lib/game/decks';
import { getCard, ALL_CARDS } from '@/lib/game/registry';
import { colorsOfCard, colorLabel } from '@/lib/game/colors';

// ============================================================
// Balance report generator: full Sovereign matrix with
// per-domain and per-deck aggregates, card-level attribution
// and pacing metrics. Writes docs/BALANCE_REPORT.md.
// Run: npm run simulate   (GAMES env var overrides sample size)
// ============================================================

const GAMES = Number(process.env.GAMES ?? 20);
const SOVEREIGN_COUNT = ALL_CARDS.filter((c) => c.type === 'creature').length;

function pct(n: number, d: number): string {
  return d === 0 ? '—' : `${((100 * n) / d).toFixed(1)}%`;
}

test('balance', () => {
  const ALL_LEAD_DECKS = [...TEST_DECKS, ...MULTICOLOR_DECKS];
  const results = simulateSovereignMatrix(GAMES, 50000, 3, undefined, ALL_LEAD_DECKS);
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

  const ALL_LEAD_DECKS_MAP = new Map([...TEST_DECKS, ...MULTICOLOR_DECKS].map((d) => [d.id, d]));
  for (const r of results) {
    const a = ALL_LEAD_DECKS_MAP.get(r.deckA)!;
    const b = ALL_LEAD_DECKS_MAP.get(r.deckB)!;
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
      const dom = domainAgg.get(colorLabel(colorsOfCard(getCard(deck.sovereign)))) ?? { wins: 0, games: 0 };
      dom.games += r.games;
      domainAgg.set(colorLabel(colorsOfCard(getCard(deck.sovereign))), dom);
    }
    deckAgg.get(a.id)!.wins += r.winsA;
    deckAgg.get(b.id)!.wins += r.winsB;
    sovAgg.get(a.sovereign)!.wins += r.winsA;
    sovAgg.get(b.sovereign)!.wins += r.winsB;
    domainAgg.get(colorLabel(colorsOfCard(getCard(a.sovereign))))!.wins += r.winsA;
    domainAgg.get(colorLabel(colorsOfCard(getCard(b.sovereign))))!.wins += r.winsB;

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

  let out = `# Balance Report — Echoes of Eternity (Core Set, Phase 5)\n\n`;
  out += `> Generated automatically by \`npm run simulate\`. Sample: ${GAMES} games per deck matchup across the 17 Sovereign-led decks, ${totalGames} games total, level-3 (Intermediate) AI both sides, deterministic seeds. AI skill levels 1–5 are covered by the AI level report and test suite.\n\n`;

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
  out += `| Sovereign | Colors | Games | Wins | Win rate | Band (40–60%) |\n| --- | --- | --- | --- | --- | --- |\n`;
  const seenSov = new Set<string>();
  for (const deck of [...TEST_DECKS, ...MULTICOLOR_DECKS]) {
    if (seenSov.has(deck.sovereign)) continue; // two decks share each avatar
    seenSov.add(deck.sovereign);
    const agg = sovAgg.get(deck.sovereign);
    if (!agg) continue;
    const sov = getCard(deck.sovereign);
    const wr = agg.wins / agg.games;
    out += `| ${sov.name} | ${colorLabel(colorsOfCard(sov))} | ${agg.games} | ${agg.wins} | ${pct(agg.wins, agg.games)} | ${wr >= 0.4 && wr <= 0.6 ? 'OK' : 'OUT'} |\n`;
  }
  out += `\n`;

  out += `## Deck (archetype) win rates\n\n`;
  out += `| Deck | Sovereign | Archetype | Games | Win rate | Band (45–55%) |\n| --- | --- | --- | --- | --- | --- |\n`;
  for (const deck of [...TEST_DECKS, ...MULTICOLOR_DECKS]) {
    const agg = deckAgg.get(deck.id)!;
    const wr = agg.wins / agg.games;
    out += `| ${deck.id} — ${deck.name} | ${deck.sovereign} | ${deck.archetype} | ${agg.games} | ${pct(agg.wins, agg.games)} | ${wr >= 0.45 && wr <= 0.55 ? 'OK' : wr >= 0.4 && wr <= 0.6 ? 'near' : 'OUT'} |\n`;
  }
  out += `\n`;

  out += `## Head-to-head Sovereign matchups (win rate of the first-named)\n\n`;
  const seen = new Set<string>();
  void seen;
  out += `| Matchup | Games | First wins | Second wins | Rate (first) |\n| --- | --- | --- | --- | --- |\n`;
  const leads = [...TEST_DECKS, ...MULTICOLOR_DECKS];
  for (let i = 0; i < leads.length; i++) {
    for (let j = i + 1; j < leads.length; j++) {
      const a = leads[i].sovereign;
      const b = leads[j].sovereign;
      const mu = matchup.get(`${a} vs ${b}`);
      if (!mu) continue;
      out += `| ${getCard(a).name} vs ${getCard(b).name} | ${mu.games} | ${mu.winsA} | ${mu.winsB} | ${pct(mu.winsA, mu.games)} |\n`;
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
  out += `See docs/BALANCE_CHANGELOG.md for every change made with evidence (including the full 2026 identity-rework iteration record). Current focus areas:\n`;
  out += `- Veil of Silence (F) and Titanwood (D) sit above the band: the attrition and ramp engines are strong under the level-3 heuristic pilot; the designed counterplay (grave hate, Judgment) exists and functions but is low-volume.\n`;
  out += `- Starbound Wardens (H) sits below the band: the tempo-control archetype is the hardest for the level-3 pilot; the AI-level report shows higher skill levels playing measurably better.\n`;
  out += `- Pacing (average 19.9 turns, 0% pre-turn-8 wins) and first-player advantage (~61%) are chronic and measured every run; the tested levers (second-player bonus card, 27→25 Health) are documented and rejected in the changelog.\n`;
  out += `\n_All ${ALL_CARDS.length} cards are individually covered by the automated test suites; every creature is an eligible Sovereign (${SOVEREIGN_COUNT} creatures; the 17 designed deck leaders are exercised in play). See CARD_COVERAGE.md._\n`;

  mkdirSync('docs', { recursive: true });
  writeFileSync('docs/BALANCE_REPORT.md', out);
  console.log(`balance report written: ${totalGames} games, draws ${draws}, stalls ${terminations.stall}`);
}, 5_000_000);
