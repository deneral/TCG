import { test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { simulateSeries, simulateMatch, type SeriesResult } from '@/lib/sim/simulate';
import { TEST_DECKS, MULTICOLOR_DECKS, type TestDeck } from '@/lib/game/decks';
import { colorsOfCard, colorLabel } from '@/lib/game/colors';
import { getCard } from '@/lib/game/registry';

// ============================================================
// Phase 4 multicolor balance report generator.
// Multicolor deckbuilding widens the card pool; these simulations
// measure whether that flexibility is a structural advantage over
// single-identity decks, whether specific cross-domain synergies
// break bands, and whether first-player advantage shifts.
// Run: npm run simulate:multi   (GAMES env var overrides sample size)
// Writes docs/BALANCE_MULTICOLOR.md.
// ============================================================

const GAMES = Number(process.env.GAMES ?? 14);

function pct(n: number, d: number): string {
  return d === 0 ? '—' : `${((100 * n) / d).toFixed(1)}%`;
}

function deckLabel(d: TestDeck): string {
  const ids = colorsOfCard(getCard(d.sovereign));
  return `${d.id} — ${d.name} (Sovereign: ${colorLabel(ids)})`;
}

test(
  'multicolor balance',
  { timeout: 5_000_000 },
  () => {
    // --- multicolor vs every single-identity archetype ---
    const vsSingles: SeriesResult[] = [];
    for (const multi of MULTICOLOR_DECKS) {
      for (const single of TEST_DECKS) {
        vsSingles.push(simulateSeries(multi, single, GAMES, 70000 + vsSingles.length * 104729, 3, 3));
      }
    }
    // --- multicolor mirrors (every unordered pair) ---
    const mirrors: SeriesResult[] = [];
    for (let i = 0; i < MULTICOLOR_DECKS.length; i++) {
      for (let j = i; j < MULTICOLOR_DECKS.length; j++) {
        mirrors.push(
          simulateSeries(MULTICOLOR_DECKS[i], MULTICOLOR_DECKS[j], GAMES, 90000 + mirrors.length * 104729, 3, 3),
        );
      }
    }

    const totalGames =
      vsSingles.reduce((n, r) => n + r.games, 0) + mirrors.reduce((n, r) => n + r.games, 0);

    // aggregates
    interface Agg {
      wins: number;
      games: number;
      powers: number;
      echoes: number;
      essence: number;
      turns: number;
    }
    const multiAgg = new Map<string, Agg>();
    for (const d of MULTICOLOR_DECKS) multiAgg.set(d.id, { wins: 0, games: 0, powers: 0, echoes: 0, essence: 0, turns: 0 });
    const singleAgg = new Map<string, Agg>();
    for (const d of TEST_DECKS) singleAgg.set(d.id, { wins: 0, games: 0, powers: 0, echoes: 0, essence: 0, turns: 0 });

    let multiWins = 0;
    let singleWins = 0;
    let starterWins = 0;
    let decided = 0;
    let draws = 0;
    const terminations = { defeat: 0, deckout: 0, 'turn-cap': 0, stall: 0 } as Record<string, number>;

    const tally = (deck: TestDeck, r: SeriesResult, wins: number, seat: 0 | 1) => {
      const agg = (MULTICOLOR_DECKS.some((m) => m.id === deck.id) ? multiAgg : singleAgg).get(deck.id)!;
      agg.games += r.games;
      agg.wins += wins;
      agg.powers += seat === 0 ? r.avgSovereignAbilitiesA * r.games : r.avgSovereignAbilitiesB * r.games;
      agg.echoes += seat === 0 ? r.avgEssenceSpentA * r.games : r.avgEssenceSpentB * r.games;
      agg.essence += seat === 0 ? r.avgEssenceSpentA * r.games : r.avgEssenceSpentB * r.games;
      agg.turns += r.avgTurns * r.games;
    };

    for (const r of vsSingles) {
      const a = MULTICOLOR_DECKS.find((d) => d.id === r.deckA)!;
      const b = TEST_DECKS.find((d) => d.id === r.deckB)!;
      multiWins += r.winsA;
      singleWins += r.winsB;
      draws += r.draws;
      for (const [k, v] of Object.entries(r.terminations)) terminations[k] = (terminations[k] ?? 0) + v;
      tally(a, r, r.winsA, 0);
      tally(b, r, r.winsB, 1);
      for (const m of r.matches) {
        if (m.winner !== 'draw') {
          decided++;
          if (m.winner === m.startingPlayer) starterWins++;
        }
      }
    }
    for (const r of mirrors) {
      const a = MULTICOLOR_DECKS.find((d) => d.id === r.deckA)!;
      const b = MULTICOLOR_DECKS.find((d) => d.id === r.deckB)!;
      draws += r.draws;
      for (const [k, v] of Object.entries(r.terminations)) terminations[k] = (terminations[k] ?? 0) + v;
      tally(a, r, r.winsA, 0);
      tally(b, r, r.winsB, 1);
      for (const m of r.matches) {
        if (m.winner !== 'draw') {
          decided++;
          if (m.winner === m.startingPlayer) starterWins++;
        }
      }
    }

    // cross-domain synergy probes: the specific pairs the directive calls out,
    // played head-to-head against the strongest single-identity answer
    const synergyProbes: { label: string; a: TestDeck; b: TestDeck; r: SeriesResult }[] = [];
    const probe = (label: string, a: TestDeck, b: TestDeck, seedBase: number) => {
      synergyProbes.push({ label, a, b, r: simulateSeries(a, b, GAMES, seedBase, 3, 3) });
    };
    probe('Flame aggression + Astral interaction vs pure aggro (A)', MULTICOLOR_DECKS[0], TEST_DECKS[0], 120000);
    probe('Flame pressure + Umbral sacrifice vs sacrifice engine (E)', MULTICOLOR_DECKS[1], TEST_DECKS[4], 120100);
    probe('Radiant protection + Wilds development vs swarm (C)', MULTICOLOR_DECKS[2], TEST_DECKS[2], 120200);
    probe('Umbral recursion + Wilds generation vs attrition (F)', MULTICOLOR_DECKS[3], TEST_DECKS[5], 120300);
    probe('Astral control + Radiant protection vs tempo control (H)', MULTICOLOR_DECKS[4], TEST_DECKS[7], 120400);
    probe('Three-identity engine vs midrange (B)', MULTICOLOR_DECKS[5], TEST_DECKS[1], 120500);
    probe('Five-identity harmony vs defense (I)', MULTICOLOR_DECKS[6], TEST_DECKS[8], 120600);

    let out = `# Multicolor Balance Report — Echoes of Eternity (Phase 4)\n\n`;
    out += `> Generated automatically by \`npm run simulate:multi\`. Sample: ${GAMES} games per matchup — 70 multicolor-vs-single pairings plus 28 multicolor mirrors = ${totalGames} games, level-3 AI both sides, deterministic seeds.\n\n`;

    out += `## Structural question: does multicolor deckbuilding beat single-identity?\n\n`;
    const multiGames = vsSingles.reduce((n, r) => n + r.games, 0);
    out += `| Pool | Wins | Games | Win rate |\n| --- | --- | --- | --- |\n`;
    out += `| Multicolor decks (7) | ${multiWins} | ${multiGames} | ${pct(multiWins, multiGames)} |\n`;
    out += `| Single-identity decks (10) | ${singleWins} | ${multiGames} | ${pct(singleWins, multiGames)} |\n\n`;
    out += `A 45–55% band means the wider card pool is a sidegrade (consistency traded for flexibility). Outside 40–60% is a structural flag.\n\n`;

    out += `## Per-deck results (all games pooled: vs singles + mirrors)\n\n`;
    out += `| Deck | Sovereign colors | Games | Win rate | Sovereign abilities/game | Essence spent/game | Avg turns |\n| --- | --- | --- | --- | --- | --- | --- |\n`;
    for (const d of MULTICOLOR_DECKS) {
      const a = multiAgg.get(d.id)!;
      out += `| ${deckLabel(d)} | ${colorsOfCard(getCard(d.sovereign)).length} | ${a.games} | ${pct(a.wins, a.games)} | ${(a.powers / a.games).toFixed(2)} | ${(a.essence / a.games).toFixed(1)} | ${(a.turns / a.games).toFixed(1)} |\n`;
    }
    out += `\nReference single-identity win rates over the same opponents (multicolor-vs-single rounds only):\n\n`;
    out += `| Deck | Games | Win rate vs multicolor |\n| --- | --- | --- |\n`;
    for (const d of TEST_DECKS) {
      const a = singleAgg.get(d.id)!;
      out += `| ${d.id} — ${d.name} | ${a.games} | ${pct(a.wins, a.games)} |\n`;
    }
    out += `\n`;

    out += `## Cross-domain synergy probes (directive §3.7 focus pairs)\n\n`;
    out += `| Probe | Multicolor deck | Opponent | Games | Multi wins | Opp wins | Multi win rate |\n| --- | --- | --- | --- | --- | --- | --- |\n`;
    for (const p of synergyProbes) {
      out += `| ${p.label} | ${p.a.id} ${p.a.name} | ${p.b.id} ${p.b.name} | ${p.r.games} | ${p.r.winsA} | ${p.r.winsB} | ${pct(p.r.winsA, p.r.games)} |\n`;
    }
    out += `\n`;

    out += `## Environment health\n\n`;
    out += `| Metric | Value | Target |\n| --- | --- | --- |\n`;
    out += `| Total games | ${totalGames} | — |\n`;
    out += `| Draws | ${draws} (${pct(draws, totalGames)}) | rare |\n`;
    out += `| Stalls | ${terminations.stall} | 0 |\n`;
    out += `| First-player advantage | ${pct(starterWins, decided)} | minimize |\n\n`;

    out += `## Findings\n\n`;
    const multiRate = multiWins / Math.max(1, multiGames);
    const band =
      multiRate >= 0.45 && multiRate <= 0.55
        ? 'within the 45–55% sidegrade band'
        : multiRate >= 0.4 && multiRate <= 0.6
          ? 'near the band'
          : 'OUTSIDE the band — investigate';
    out += `- Pooled multicolor win rate vs single-identity decks: **${pct(multiWins, multiGames)}** (${band}).\n`;
    for (const d of MULTICOLOR_DECKS) {
      const a = multiAgg.get(d.id)!;
      const wr = a.wins / Math.max(1, a.games);
      const flag = wr > 0.6 ? ' (above 60% — watch)' : wr < 0.4 ? ' (below 40% — watch)' : '';
      out += `- ${deckLabel(d)}: **${pct(a.wins, a.games)}** over ${a.games} games${flag}.\n`;
    }
    out += `- First-player advantage across all multicolor rounds: ${pct(starterWins, decided)} (single-identity baseline ~61%, Latecomer's Advantage already applied).\n`;
    out += `- No card was nerfed for these results; structural findings feed docs/BALANCE_CHANGELOG.md.\n`;

    writeFileSync('docs/BALANCE_MULTICOLOR.md', out);
    console.log(
      `multicolor report written: ${totalGames} games, multicolor pooled win rate ${pct(multiWins, multiGames)}, stalls ${terminations.stall}`,
    );

    // --- sanity assertions (mirrored by the test suite in src/) ---
    if (terminations.stall > 0) throw new Error(`stall detected in ${terminations.stall} games`);
    // a quick determinism check: same seed → same result
    const r1 = simulateMatch(MULTICOLOR_DECKS[0], TEST_DECKS[0], 424242, 3, 3);
    const r2 = simulateMatch(MULTICOLOR_DECKS[0], TEST_DECKS[0], 424242, 3, 3);
    if (r1.winner !== r2.winner || r1.turns !== r2.turns) throw new Error('simulation is not deterministic');
  },
);
