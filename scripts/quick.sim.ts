import { test } from 'vitest';
import { simulateChampionMatrix } from '@/lib/sim/simulate';
import { TEST_DECKS } from '@/lib/game/decks';

// Fast iteration harness: compact deck/pacing metrics. Run: GAMES=6 npm run quick
const GAMES = Number(process.env.GAMES ?? 6);
const SEED = Number(process.env.SEED ?? 90000);
test('quick', () => {
  const t0 = Date.now();
  const res = simulateChampionMatrix(GAMES, SEED, Number(process.env.LEVEL ?? 3) as 1 | 2 | 3 | 4 | 5);
  const deck = new Map<string, { w: number; g: number }>();
  let games = 0, turns = 0, starter = 0, decided = 0, early = 0, e10 = 0, draws = 0, caps = 0;
  for (const r of res) {
    for (const m of r.matches) {
      games++;
      turns += m.turns;
      if (m.winner === 'draw') { draws++; continue; }
      decided++;
      if (m.winner === m.startingPlayer) starter++;
      if (m.turns < 8) early++;
      if (m.turns <= 14) e10++;
      if (m.termination !== 'defeat') caps++;
    }
    for (const [id, w] of [[r.deckA, r.winsA], [r.deckB, r.winsB]] as [string, number][]) {
      const d = deck.get(id) ?? { w: 0, g: 0 };
      d.w += w; d.g += r.games; deck.set(id, d);
    }
  }
  const champ = new Map<string, { w: number; g: number }>();
  for (const td of TEST_DECKS) {
    const d = deck.get(td.id)!;
    const s = champ.get(td.champion) ?? { w: 0, g: 0 };
    s.w += d.w; s.g += d.g; champ.set(td.champion, s);
  }
  const dt = new Map<string, { t: number; g: number }>();
  for (const r of res) for (const m of r.matches) for (const id of [r.deckA, r.deckB]) { const d = dt.get(id) ?? { t: 0, g: 0 }; d.t += m.turns; d.g++; dt.set(id, d); }
  const f = (x: number) => (100 * x).toFixed(1);
  console.log(`QUICK games=${games} avgTurns=${(turns / games).toFixed(1)} FPA=${f(starter / decided)} early<8=${f(early / decided)} <=14=${f(e10 / decided)} draws=${draws} nonDefeat=${caps} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  console.log('DECKS ' + TEST_DECKS.map((d) => `${d.id}:${f(deck.get(d.id)!.w / deck.get(d.id)!.g)}`).join(' '));
  if (process.env.MATRIX) {
    const ids = TEST_DECKS.map((d) => d.id);
    const m: Record<string, number> = {};
    for (const r of res) { const dec = r.winsA + r.winsB; if (dec) { m[r.deckA + r.deckB] = r.winsA / dec; m[r.deckB + r.deckA] = r.winsB / dec; } }
    console.log('MATRIX    ' + ids.join('    '));
    for (const a of ids) console.log('MATRIX ' + a + '  ' + ids.map((b) => (a === b ? '  -  ' : f(m[a + b] ?? 0).padStart(5))).join(' '));
  }
  console.log('LEN   ' + TEST_DECKS.map((d) => `${d.id}:${(dt.get(d.id)!.t / dt.get(d.id)!.g).toFixed(1)}`).join(' '));
  console.log('CHAMPS ' + [...champ].map(([k, v]) => `${k}:${f(v.w / v.g)}`).join(' '));
}, 600000);
