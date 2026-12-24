import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ART_IDS } from '../artIndex.generated';
import { ALL_CARDS } from '../../game/registry';

describe('illustration index', () => {
  it('matches the files present in public/art (run `npm run report:art` after adding art)', () => {
    const dir = join(process.cwd(), 'public/art');
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.webp') && !f.includes('@')).map((f) => f.replace('.webp', '')) : [];
    const known = new Set(ALL_CARDS.map((c) => c.id));
    expect([...ART_IDS].sort()).toEqual(files.filter((f) => known.has(f)).sort());
  });
});
