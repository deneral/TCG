import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DOMAIN_TOKENS, RARITY_TOKENS, TYPE_TOKENS, SPACE_TOKENS, contrast, type DomainKey } from '../tokens';
import { DOMAINS } from '../../game/registry';

const css = readFileSync(join(__dirname, '../../../app/tokens.css'), 'utf8');
const keys = Object.keys(DOMAIN_TOKENS) as DomainKey[];

// The design system kept its legacy palette keys while the game registry
// renamed its domains (flame→ember, wilds→verdant, astral→arcane). The
// mapping keeps the registry→token-set guarantee intact for every domain.
const DESIGN_KEY: Record<string, DomainKey> = {
  ember: 'flame',
  verdant: 'wilds',
  umbral: 'umbral',
  arcane: 'astral',
  radiant: 'radiant',
  neutral: 'neutral',
};

describe('design tokens', () => {
  it('has a token set for every registered domain', () => {
    for (const d of DOMAINS) expect(DOMAIN_TOKENS[DESIGN_KEY[d.id]], d.id).toBeDefined();
  });

  it('card text is readable on its surface (WCAG AA, 4.5:1) in every domain', () => {
    for (const k of keys) expect(contrast(DOMAIN_TOKENS[k].text, DOMAIN_TOKENS[k].surface), k).toBeGreaterThanOrEqual(4.5);
  });

  it('accent colors are visible against the domain base (3:1 for UI graphics)', () => {
    for (const k of keys) expect(contrast(DOMAIN_TOKENS[k].accent, DOMAIN_TOKENS[k].base), k).toBeGreaterThanOrEqual(3);
  });

  it('rarity gems are distinguishable from card surfaces', () => {
    for (const r of Object.values(RARITY_TOKENS)) for (const k of keys) expect(contrast(r.gem, DOMAIN_TOKENS[k].surface)).toBeGreaterThanOrEqual(3);
  });

  it('CSS variables mirror the TypeScript tokens exactly', () => {
    for (const k of keys) {
      for (const f of ['base', 'surface', 'frame', 'accent', 'material', 'glow', 'text'] as const) {
        expect(css, `--${k}-${f}`).toContain(`--${k}-${f}: ${DOMAIN_TOKENS[k][f]};`);
      }
    }
    for (const [r, v] of Object.entries(RARITY_TOKENS)) expect(css).toContain(`--rarity-${r}: ${v.gem};`);
  });

  it('keeps rules text legible and touch targets at the iPad minimum', () => {
    expect(TYPE_TOKENS.scale.cardRules).toBeGreaterThanOrEqual(12);
    expect(SPACE_TOKENS.touch).toBeGreaterThanOrEqual(44);
  });
});
