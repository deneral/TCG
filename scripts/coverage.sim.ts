import { test } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { testAllCards } from '@/lib/testing/cardHarness';
import { testAllSovereigns } from '@/lib/testing/sovereignHarness';
import { ALL_CARDS, SOVEREIGNS, contentErrors } from '@/lib/game/registry';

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
  const sovResults = testAllSovereigns();

  const totalScenarios = cardResults.reduce((n, r) => n + r.scenarios.length, 0);
  const passedScenarios = cardResults.reduce(
    (n, r) => n + r.scenarios.filter((s) => s.ok).length,
    0,
  );
  const cardsPassing = cardResults.filter((r) => r.pass).length;
  const cardsFailing = cardResults.filter((r) => !r.pass);

  const sovScenarios = sovResults.reduce((n, r) => n + r.scenarios.length, 0);
  const sovScenariosPassed = sovResults.reduce((n, r) => n + r.scenarios.filter((s) => s.ok).length, 0);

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

  // sovereign report
  let sov = `# Sovereign Test Coverage Report\n\n`;
  sov += `> Generated automatically by \`npm run report:coverage\` from the live Sovereign registry.\n\n`;
  sov += `## Summary\n\n`;
  sov += `| Metric | Value |\n| --- | --- |\n`;
  sov += `| Total Sovereigns | ${SOVEREIGNS.length} |\n`;
  sov += `| Sovereigns tested | ${sovResults.length} |\n`;
  sov += `| Sovereigns passing | ${sovResults.filter((r) => r.pass).length} |\n`;
  sov += `| Scenario executions | ${sovScenarios} |\n`;
  sov += `| Scenarios passing | ${sovScenariosPassed} |\n\n`;
  sov += `Each Sovereign is verified on: passive firing + once-per-turn + reset + conditions + optional cost, `;
  sov += `and Ascendant Power cost/timing/resolution/stack/once-per-turn, plus the full 5×5 matchup matrix `;
  sov += `(both seats, seeded, level-3 AI) in the automated test suite.\n\n`;
  sov += `## Per-Sovereign results\n\n`;
  sov += `| Sovereign | Domain | Passive | Ascendant Power | Scenarios | Status |\n`;
  sov += `| --- | --- | --- | --- | --- | --- |\n`;
  for (const r of sovResults) {
    const sovDef = SOVEREIGNS.find((x) => x.id === r.sovereignId)!;
    const failed = r.scenarios.filter((s) => !s.ok);
    sov += `| ${r.sovereignId} — ${r.name} | ${r.domain} | ${sovDef.passive.name} | ${sovDef.power.name} | ${r.scenarios.length} | ${failed.length === 0 ? 'PASS' : 'FAIL'} |\n`;
  }
  sov += `\n## Failures\n\n`;
  const failedSovs = sovResults.filter((r) => !r.pass);
  if (failedSovs.length === 0) {
    sov += `None — every registered Sovereign passes its passive + Ascendant Power profile.\n`;
  } else {
    for (const r of failedSovs) {
      sov += `### ${r.sovereignId} — ${r.name}\n\n`;
      for (const s of r.scenarios.filter((x) => !x.ok)) {
        sov += `- \`${s.name}\`: ${s.error}\n`;
      }
      sov += `\n`;
    }
  }
  writeFileSync('docs/SOVEREIGN_COVERAGE.md', sov);

  // enforce green coverage in CI too
  if (cardsFailing.length > 0 || failedSovs.length > 0) {
    throw new Error(
      `Coverage failures: ${cardsFailing.map((c) => c.cardId).join(', ')} / ${failedSovs.map((c) => c.sovereignId).join(', ')}`,
    );
  }
}, 1_200_000);
