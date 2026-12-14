import { test } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { simulateLadder } from '@/lib/sim/simulate';
import { AI_LEVELS, type AiLevel } from '@/lib/ai/profiles';

// ============================================================
// AI level evaluation: the five-level skill ladder plays
// head-to-head (seats alternated, mixed decks). Writes
// docs/AI_LEVELS.md. Run: npm run report:ai
// ============================================================

const GAMES = Number(process.env.AI_GAMES ?? 10);

function pct(n: number, d: number): string {
  return d === 0 ? '—' : `${((100 * n) / d).toFixed(1)}%`;
}

test('ai-levels', () => {
  const pairs: [AiLevel, AiLevel][] = [
    [5, 1], [5, 3], [4, 3], [4, 2], [3, 1], [2, 1],
  ];
  let out = `# AI Skill Level Report\n\n`;
  out += `> Generated automatically by \`npm run report:ai\`. ${GAMES} games per pairing, seats alternated, mixed decks, deterministic seeds.\n\n`;
  out += `The ladder (1 Beginner → 5 Expert) must show measurably different decision quality:\n\n`;
  for (const l of AI_LEVELS) {
    out += `- **Level ${l.level} — ${l.name}**: ${l.description}\n`;
  }
  out += `\n## Head-to-head results\n\n`;
  out += `| Matchup | Games | Level A wins | Level B wins | Draws | A win rate |\n| --- | --- | --- | --- | --- | --- |\n`;
  for (const [a, b] of pairs) {
    const r = simulateLadder(a, b, GAMES, 9000 + a * 10 + b);
    out += `| Lv ${a} vs Lv ${b} | ${r.winsA + r.winsB + r.draws} | ${r.winsA} | ${r.winsB} | ${r.draws} | ${pct(r.winsA, r.winsA + r.winsB)} |\n`;
    console.log(`Lv${a} vs Lv${b}: ${r.winsA}-${r.winsB}-${r.draws}`);
  }
  out += `\n## Interpretation\n\n`;
  out += `Higher levels must beat lower levels consistently; the level-5 search plays only its own decisions through `;
  out += `Monte-Carlo sampling, so its games are slower but measurably stronger. Level equality (same level both sides) `;
  out += `approximates a 50% mirror — see the balance report for symmetric samples.\n`;
  mkdirSync('docs', { recursive: true });
  writeFileSync('docs/AI_LEVELS.md', out);
}, 3_000_000);
