import { test } from 'vitest';
import { appendFileSync } from 'node:fs';
import { simulateSeries } from '@/lib/sim/simulate';
import { TEST_DECKS } from '@/lib/game/decks';
// Level-5 spot check. Run: DECKS=E,G OPP=A,F,I GAMES=3 npx vitest run -c vitest.sim.config.ts l5
const mine = (process.env.DECKS ?? 'E').split(',');
const opp = (process.env.OPP ?? 'A,F,I').split(',');
const GAMES = Number(process.env.GAMES ?? 2);
test('l5', () => {
  for (const m of mine) for (const o of opp) {
    if (m === o) continue;
    const a = TEST_DECKS.find((d) => d.id === m)!, b = TEST_DECKS.find((d) => d.id === o)!;
    const t0 = Date.now();
    const r = simulateSeries(a, b, GAMES, Number(process.env.SEED ?? 4242) + (m.charCodeAt(0) * 131 + o.charCodeAt(0) * 17) * 1009, 5, 5);
    appendFileSync(process.env.OUT ?? '/tmp/l5_results.txt', `L5 ${m} ${o} ${r.winsA} ${r.winsB}\n`);
    console.log(`L5 ${m} vs ${o}: ${r.winsA}-${r.winsB} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
}, 900000);
