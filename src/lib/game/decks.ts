import { getCard, SOVEREIGN_MAP, DOMAIN_OF_SOVEREIGN } from './registry';
import type { PlayerId } from './types';
import { CFG } from './constants';

// ============================================================
// Ten test decks (two per Sovereign) + deck construction validation.
// Curve target 0-1:6, 2:9, 3:9, 4:7, 5:5, 6+:4 (starting point)
// ============================================================

export interface TestDeck {
  id: string;
  name: string;
  sovereign: string;
  archetype: string;
  description: string;
  list: [string, number][]; // [cardId, copies]
}

export const TEST_DECKS: TestDeck[] = [
  {
    id: 'A',
    name: 'Cinder Vanguard',
    sovereign: 'aureth',
    archetype: 'Aggro',
    description: 'Fast creatures, aggressive keywords, burn to close the game early.',
    list: [
      ['WAR-C01', 3], ['WAR-M01', 3],
      ['WAR-C02', 3], ['WAR-C03', 3], ['WAR-C04', 3],
      ['WAR-C05', 3], ['WAR-C06', 3], ['WAR-C09', 3],
      ['WAR-C10', 2], ['FLM-C17', 2], ['WAR-M03', 1], ['WAR-R01', 2],
      ['WAR-C13', 3], ['WAR-M05', 2],
      ['WAR-C14', 3], ['WAR-C16', 1],
    ],
  },
  {
    id: 'B',
    name: 'Ashen Warhost',
    sovereign: 'aureth',
    archetype: 'Midrange combat',
    description: 'Temples, combat pumps, ritual burn and premium finishers that win the long fight.',
    list: [
      ['WAR-C01', 2], ['WAR-M01', 2], ['FLM-M06', 2],
      ['WAR-C03', 2], ['WAR-C12', 3], ['WAR-T02', 2], ['FLM-I05', 2],
      ['WAR-C05', 2], ['WAR-C07', 3], ['WAR-T01', 2], ['WAR-M02', 2],
      ['WAR-C10', 2], ['FLM-C17', 2], ['WAR-T03', 2], ['WAR-M03', 1],
      ['WAR-C13', 2], ['WAR-R03', 2], ['WAR-RS01', 1],
      ['WAR-C14', 2], ['WAR-C15', 2],
    ],
  },
  {
    id: 'C',
    name: 'Verdant Swarm',
    sovereign: 'sylvara',
    archetype: 'Creature swarm',
    description: 'Go wide with tokens and small spirits; overwhelm the ground.',
    list: [
      ['NAT-C01', 3], ['NAT-M01', 3],
      ['NAT-C02', 3], ['WLD-C17', 3], ['NAT-C04', 3],
      ['NAT-C05', 3], ['NAT-C07', 3], ['NAT-I01', 3],
      ['NAT-C06', 3], ['NAT-T01', 2], ['NAT-M02', 2],
      ['WLD-C18', 2], ['NAT-C15', 3],
      ['NAT-C12', 3], ['NAT-T04', 1],
    ],
  },
  {
    id: 'D',
    name: 'Titanwood',
    sovereign: 'sylvara',
    archetype: 'Large creatures and development',
    description: 'Grow into colossi; shrines and equipment protect the investment.',
    list: [
      ['NAT-C01', 3], ['NAT-M01', 3],
      ['WLD-C17', 3], ['NAT-T03', 3], ['WLD-M06', 3],
      ['NAT-C14', 3], ['NAT-T02', 2], ['NAT-R01', 2], ['WLD-M07', 2],
      ['NAT-C06', 3], ['NAT-T01', 2], ['NEU-C02', 2],
      ['WLD-C18', 2], ['NAT-C10', 3],
      ['NAT-C12', 2], ['NAT-C13', 2],
    ],
  },
  {
    id: 'E',
    name: 'Umbral Mound',
    sovereign: 'morvath',
    archetype: 'Sacrifice',
    description: 'Trade creatures for Echoes; Bone Altar and Dark Harvest pay the toll.',
    list: [
      ['DEA-C01', 3],
      ['DEA-C02', 3], ['DEA-C13', 3], ['DEA-M01', 3],
      ['DEA-C06', 3], ['DEA-C04', 3], ['DEA-C09', 2], ['DEA-C14', 3],
      ['DEA-T02', 2], ['DEA-C08', 2], ['DEA-C11', 3],
      ['DEA-C10', 2], ['DEA-M04', 2], ['DEA-T01', 1],
      ['DEA-T03', 2], ['DEA-R01', 1], ['DEA-RS02', 1], ['DEA-C16', 1],
    ],
  },
  {
    id: 'F',
    name: 'Veil of Silence',
    sovereign: 'morvath',
    archetype: 'Control and recursion',
    description: 'Removal, attrition and graveyard recursion to outlast any assault.',
    list: [
      ['DEA-C01', 2],
      ['DEA-C02', 2], ['DEA-C13', 2], ['DEA-M01', 3],
      ['DEA-C03', 3], ['DEA-C04', 3], ['DEA-C14', 3], ['DEA-C08', 2],
      ['DEA-C06', 3], ['DEA-C11', 3], ['DEA-C07', 2], ['DEA-C10', 2],
      ['DEA-M03', 2], ['DEA-I01', 3], ['DEA-T02', 2],
      ['DEA-M04', 2], ['DEA-C16', 1],
    ],
  },
  {
    id: 'G',
    name: 'Conclave Scribes',
    sovereign: 'zephyrion',
    archetype: 'Spell synergy',
    description: 'Cheap Miracles and card selection; every cast feeds the Echo engine.',
    list: [
      ['AST-C01', 3], ['AST-M01', 3],
      ['AST-C04', 3], ['AST-C03', 3], ['AST-C02', 3],
      ['AST-C06', 3], ['AST-C07', 3], ['AST-M05', 2],
      ['AST-I01', 2], ['AST-I04', 2], ['AST-M02', 2],
      ['AST-C10', 3], ['AST-C09', 2],
      ['AST-T04', 1], ['AST-T02', 1], ['AST-I02', 1],
      ['AST-C16', 1], ['AST-R01', 1], ['AST-C13', 1],
    ],
  },
  {
    id: 'H',
    name: 'Starbound Titans',
    sovereign: 'zephyrion',
    archetype: 'Tempo control',
    description: 'Bounce, counters and big Ward bodies; out-tempo then out-value.',
    list: [
      ['AST-C07', 3], ['AST-C02', 3], ['AST-C11', 3],
      ['AST-C06', 2], ['AST-C01', 2], ['AST-C13', 2],
      ['AST-C10', 2], ['AST-C09', 2], ['AST-C14', 2],
      ['AST-C12', 1], ['AST-I02', 2], ['AST-I04', 2],
      ['AST-M02', 3], ['AST-M04', 2], ['AST-M01', 2],
      ['AST-T02', 2], ['AST-T04', 1], ['AST-RS02', 2],
      ['AST-R03', 1], ['NEU-I01', 1],
    ],
  },
  {
    id: 'I',
    name: 'Dawn Bastion',
    sovereign: 'luminara',
    archetype: 'Defense and healing',
    description: 'Guard walls, lifelink and relentless healing; win the long war of attrition.',
    list: [
      ['RAD-C01', 3], ['RAD-C03', 3], ['NAT-C03', 3],
      ['RAD-C04', 3], ['RAD-C08', 2], ['WAR-M04', 2],
      ['RAD-T01', 2], ['RAD-C07', 2], ['WAR-C11', 3],
      ['RAD-R01', 2], ['RAD-M01', 2], ['RAD-I01', 2],
      ['RAD-M02', 2], ['RAD-RS01', 2], ['RAD-C09', 2],
      ['NAT-C09', 2], ['RAD-C10', 2], ['RAD-C16', 1],
    ],
  },
  {
    id: 'J',
    name: 'Radiant Crusade',
    sovereign: 'luminara',
    archetype: 'Coordinated knights',
    description: 'Knights and Clerics under the Banner; buff, guard and grind them down.',
    list: [
      ['RAD-C02', 3], ['RAD-C05', 3], ['RAD-C06', 3],
      ['RAD-C10', 2], ['RAD-C11', 2], ['RAD-C12', 2],
      ['RAD-R03', 3], ['RAD-C16', 1], ['RAD-T03', 2],
      ['RAD-T02', 2], ['RAD-R02', 2], ['WAR-I01', 2],
      ['NAT-M05', 2], ['RAD-M02', 2], ['RAD-M03', 1],
      ['RAD-RS03', 2], ['RAD-C07', 2], ['RAD-C09', 2],
      ['NEU-C02', 1], ['RAD-I03', 1],
    ],
  },
];

export function expandDeck(deck: TestDeck): string[] {
  const out: string[] = [];
  for (const [cardId, n] of deck.list) {
    for (let i = 0; i < n; i++) out.push(cardId);
  }
  return out;
}

// ------------------------------------------------------------
// Deck construction validation
// ------------------------------------------------------------

export interface DeckValidation {
  ok: boolean;
  errors: string[];
  counts: {
    total: number;
    domain: number;
    neutral: number;
    curve: Record<string, number>;
  };
}

export function validateDeck(cardIds: string[], sovereignId: string): DeckValidation {
  const errors: string[] = [];
  const sov = SOVEREIGN_MAP[sovereignId];
  if (!sov) errors.push('Exactly one Sovereign must be selected');
  const domain = DOMAIN_OF_SOVEREIGN[sovereignId];
  const counts = new Map<string, number>();
  let domainCount = 0;
  let neutralCount = 0;
  const curve: Record<string, number> = {};
  for (const id of cardIds) {
    const def = getCard(id);
    counts.set(id, (counts.get(id) ?? 0) + 1);
    if (def.domain === 'neutral') neutralCount++;
    else if (sov && def.domain !== domain) {
      errors.push(`${def.name} belongs to another domain`);
    } else {
      domainCount++;
    }
    const bucket = def.essence >= 6 ? '6+' : String(def.essence);
    curve[bucket] = (curve[bucket] ?? 0) + 1;
  }
  if (cardIds.length !== CFG.deckSize) {
    errors.push(`Deck must contain exactly ${CFG.deckSize} cards (has ${cardIds.length})`);
  }
  for (const [id, n] of counts) {
    const def = getCard(id);
    if (def.legendary && n > 1) errors.push(`Legendary ${def.name} allows only 1 copy (has ${n})`);
    else if (n > CFG.maxCopiesPerCard) errors.push(`${def.name} allows only ${CFG.maxCopiesPerCard} copies (has ${n})`);
  }
  if (sov && domainCount < CFG.minDomainCards) {
    errors.push(`At least ${CFG.minDomainCards} domain cards required (has ${domainCount})`);
  }
  if (neutralCount > CFG.maxNeutralCards) {
    errors.push(`At most ${CFG.maxNeutralCards} neutral cards allowed (has ${neutralCount})`);
  }
  return {
    ok: errors.length === 0,
    errors,
    counts: { total: cardIds.length, domain: domainCount, neutral: neutralCount, curve },
  };
}

/** Human player id for a game (0 by default). */
export function humanPlayerDefault(): PlayerId {
  return 0;
}
