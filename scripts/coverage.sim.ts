import { test } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { testAllCards } from '@/lib/testing/cardHarness';
import { ALL_CARDS, contentErrors, SOVEREIGN_CANDIDATES } from '@/lib/game/registry';

// ============================================================
// Coverage report generator: runs the per-card and per-Sovereign
// harnesses over the live registries and writes
// docs/CARD_COVERAGE.md and docs/SOVEREIGN_COVERAGE.md.
// New content is discovered automatically.
// ============================================================

function pct(n: number, d: number): string {
  return d === 0 ? '—' : `${((100 * n) / d).toFixed(1)}%`;
}

test('coverage', () => {
  const cardResults = testAllCards();

  const totalScenarios = cardResults.reduce((n, r) => n + r.scenarios.length, 0);
  const passedScenarios = cardResults.reduce(
    (n, r) => n + r.scenarios.filter((s) => s.ok).length,
    0,
  );
  
  const cardsFailing = cardResults.filter((r) => !r.pass);
  const cardsPassing = cardResults.length - cardsFailing.length;

  let out = `# Card Test Coverage Report\n\n`;
  out += `> Generated automatically by \`npm run report:coverage\` — the harness discovers cards from the registry, so this report always reflects the live card pool.\n\n`;
  out += `## Summary\n\n`;
  out += `| Metric | Value |\n| --- | --- |\n`;
  out += `| Total registered cards | ${ALL_CARDS.length} |\n`;
  out += `| Cards tested | ${cardResults.length} |\n`;
  out += `| Cards passing | ${cardsPassing} |\n`;
  out += `| Cards failing | ${cardsFailing.length} |\n`;
  out += `| Coverage | ${pct(cardResults.length, ALL_CARDS.length)} |\n`;
  out += `| Test scenarios executed | ${totalScenarios} |\n`;
  out += `| Scenarios passing | ${passedScenarios} |\n`;
  out += `| Content validation errors | ${contentErrors().length} |\n`;
  out += `| Regression status | ${cardsFailing.length === 0 ? 'PASS' : 'FAIL'} |\n\n`;

  out += `## Scenario types per card\n\n`;
  out += `Every card runs the applicable subset of: \`definition\`, \`play-and-resolve\` (effect oracle), `;
  out += `\`reject-insufficient-essence\`, \`reject-missing-target\`, \`reject-wrong-timing\`, type-specific suites `;
  out += `(\`creature-sickness-and-combat\`, \`temple-limit\`, \`equipment-auto-attach\`, \`ritual-counters\`, \`spell-to-discard\`, `;
  out += `\`intervention-response-window\`, \`recursion-from-discard\`), \`trigger-<event>\` for each registered trigger, and `;
  out += `\`activated-<name>\` for each activated ability.\n\n`;

  out += `## Per-card results\n\n`;
  out += `| Card ID | Name | Domain | Type | Scenarios | Status |\n`;
  out += `| --- | --- | --- | --- | --- | --- |\n`;
  for (const r of cardResults) {
    const failed = r.scenarios.filter((s) => !s.ok);
    out += `| ${r.cardId} | ${r.name} | ${r.domain} | ${r.type} | ${r.scenarios.length} | ${failed.length === 0 ? 'PASS' : 'FAIL'} |\n`;
  }

  out += `\n## Failures\n\n`;
  if (cardsFailing.length === 0) {
    out += `None — every registered card passes its full scenario profile.\n`;
  } else {
    for (const r of cardsFailing) {
      out += `### ${r.cardId} — ${r.name}\n\n`;
      for (const s of r.scenarios.filter((x) => !x.ok)) {
        out += `- \`${s.name}\`: ${s.error}\n`;
      }
      out += `\n`;
    }
  }

  mkdirSync('docs', { recursive: true });
  writeFileSync('docs/CARD_COVERAGE.md', out);

  // sovereign report (Phase 5: the Sovereign pool is every creature)
  const withAbilities = SOVEREIGN_CANDIDATES.filter((c) => (c.activated ?? []).length > 0);
  const withStatics = SOVEREIGN_CANDIDATES.filter((c) => !!c.static);
  let sov = `# Sovereign Test Coverage Report (Phase 5)\n\n`;
  sov += `> Generated automatically by \`npm run report:coverage\`. Since Phase 5 any creature card can be a Sovereign; this report summarizes the eligible pool.\n\n`;
  sov += `## Summary\n\n`;
  sov += `| Metric | Value |\n| --- | --- |\n`;
  sov += `| Eligible Sovereign creatures | ${SOVEREIGN_CANDIDATES.length} |\n`;
  sov += `| With activated abilities (Sovereign-zone usable) | ${withAbilities.length} |\n`;
  sov += `| With static/passive effects (always active) | ${withStatics.length} |\n\n`;
  sov += `Every creature is exercised as a Sovereign by the sovereignRules suite (game creation smoke test); ability- and static-bearing creatures are additionally verified through enumeration, activation, exhaustion, once-per-turn tracking and immunity scenarios, plus the avatar/prismatic matchup matrix (both seats, seeded, level-3 AI).\n\n`;
  sov += `## Sovereign-relevant creatures\n\n`;
  sov += `| Card | Colors | Activated abilities | Static |\n`;
  sov += `| --- | --- | --- | --- |\n`;
  for (const c of SOVEREIGN_CANDIDATES) {
    const abilities = c.activated ?? [];
    if (abilities.length === 0 && !c.static) continue;
    const colors = (c.colors ?? (c.domain !== 'neutral' ? [c.domain] : [])).join('/');
    sov += `| ${c.name} (${c.id}) | ${colors || 'Colorless'} | ${abilities.map((ab) => ab.name).join(', ') || '—'} | ${c.static ? 'yes' : '—'} |\n`;
  }
  writeFileSync('docs/SOVEREIGN_COVERAGE.md', sov);

  // enforce green coverage in CI too
  if (cardsFailing.length > 0) {
    throw new Error(
      `Coverage failures: ${cardsFailing.map((c) => c.cardId).join(', ')}`,
    );
  }
}, 1_200_000);
