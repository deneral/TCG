import { test } from 'vitest';
import { ALL_CARDS } from '@/lib/game/registry';
test('dump', () => {
  const rows = ALL_CARDS.map((c) => `${c.id}|${c.domain}|${c.type[0]}${c.type.slice(1,3)}|${c.essence}|${c.atk ?? ''}/${c.hp ?? ''}|${c.rarity[0]}|${c.name}|${(c.text||'').replace(/\n/g,' ')}`);
  console.log('DUMP\n' + rows.join('\n'));
});
