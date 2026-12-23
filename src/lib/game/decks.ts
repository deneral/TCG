import { getCard, SOVEREIGN_MAP, DOMAIN_OF_SOVEREIGN } from './registry';
import type { PlayerId } from './types';
import { CFG } from './constants';

// ============================================================
// Ten preconstructed decks (two per Sovereign) + deck construction
// validation. 2026 identity rework (docs/SOVEREIGN_DESIGN.md §8):
// each pair shares domain identity but executes a different plan —
// proactive board development vs interaction, aggression vs
// attrition, spell tempo vs hard control.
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
    description: 'Low curve, Haste and burn: Pyreborn Berserkers and Emberwing Drakes pressure early, Ashfall Salvo and Wrath of the Ashen Crown finish.',
    list: [
      ['WAR-C02', 3],
      ['WAR-C04', 3],
      ['WAR-C12', 2],
      ['WAR-C03', 1],
      ['WAR-C05', 3],
      ['WAR-C06', 3],
      ['FLM-C20', 3],
      ['FLM-C18', 3],
      ['WAR-C08', 1],
      ['FLM-C17', 2],
      ['WAR-C13', 2],
      ['FLM-C19', 2],
      ['WAR-M03', 3],
      ['FLM-M07', 2],
      ['WAR-I02', 2],
      ['WAR-R01', 1],
      ['WAR-T02', 2],
      ['WAR-C01', 2],
    ],
  },
  {
    id: 'B',
    name: 'Ashen Warhost',
    sovereign: 'aureth',
    archetype: 'Midrange combat',
    description: 'Equipment champions under Haste and anthem temples; Blades and Aegis keep the midgame grinding in your favor.',
    list: [
      ['WAR-C03', 2],
      ['WAR-C04', 2],
      ['WAR-C12', 2],
      ['WAR-C05', 2],
      ['WAR-C09', 3],
      ['FLM-C18', 2],
      ['WAR-C10', 3],
      ['FLM-C17', 3],
      ['WAR-C13', 2],
      ['WAR-C14', 1],
      ['FLM-C19', 1],
      ['WAR-C16', 1],
      ['WAR-T01', 2],
      ['WAR-T03', 2],
      ['WAR-T04', 1],
      ['WAR-R02', 2],
      ['WAR-R03', 2],
      ['WAR-M02', 2],
      ['WAR-M05', 1],
      ['FLM-M07', 1],
      ['WAR-RS03', 1],
      ['WAR-C06', 2],
    ],
  },
  {
    id: 'C',
    name: 'Verdant Swarm',
    sovereign: 'sylvara',
    archetype: 'Creature swarm',
    description: 'Go wide with Spirits and Beasts; Thornback Matriarch and Stampede Herald reward a crowded battlefield.',
    list: [
      ['NAT-C01', 3],
      ['NAT-C02', 3],
      ['WLD-C17', 3],
      ['NAT-C04', 3],
      ['NAT-M02', 3],
      ['WLD-C18', 2],
      ['NAT-C06', 2],
      ['WLD-C19', 2],
      ['NAT-C10', 2],
      ['WLD-C20', 2],
      ['NAT-C07', 2],
      ['NAT-T03', 2],
      ['NAT-T04', 1],
      ['NAT-R01', 2],
      ['NAT-I03', 2],
      ['WLD-M07', 1],
      ['NAT-I01', 1],
      ['NAT-C16', 1],
      ['NAT-C15', 2],
      ['NAT-C12', 1],
    ],
  },
  {
    id: 'D',
    name: 'Titanwood',
    sovereign: 'sylvara',
    archetype: 'Growth ramp and titans',
    description: 'Plant the engines, armor the investment, win with the largest creatures in the set.',
    list: [
      ['WLD-C17', 3],
      ['NAT-C04', 2],
      ['NAT-C14', 2],
      ['NAT-C08', 3],
      ['NAT-C05', 2],
      ['NAT-C06', 1],
      ['NAT-C15', 2],
      ['NAT-C10', 1],
      ['NAT-C12', 1],
      ['NAT-C16', 1],
      ['NAT-C13', 1],
      ['NAT-C11', 1],
      ['NAT-M03', 2],
      ['NAT-I02', 2],
      ['NAT-M01', 2],
      ['WLD-M07', 1],
      ['NAT-T01', 1],
      ['NAT-T03', 1],
      ['NAT-T04', 1],
      ['NAT-R03', 1],
      ['NAT-RS01', 2],
      ['NAT-RS03', 1],
      ['NEU-C01', 2],
      ['NAT-R02', 1],
      ['NAT-I01', 1],
      ['WLD-I05', 2],
    ],
  },
  {
    id: 'E',
    name: 'Umbral Mound',
    sovereign: 'morvath',
    archetype: 'Sacrifice engine',
    description: 'Death-toll value: Reapers punish every loss, sacrifice outlets feed Echoes, and Echoes buy Soul Reave and Behemoths.',
    list: [
      ['UMB-C18', 2],
      ['DEA-C01', 1],
      ['DEA-C02', 3],
      ['DEA-C13', 2],
      ['DEA-C06', 2],
      ['UMB-C17', 3],
      ['UMB-C19', 3],
      ['DEA-C14', 3],
      ['DEA-C09', 1],
      ['UMB-C20', 2],
      ['DEA-C16', 1],
      ['DEA-C08', 2],
      ['DEA-C10', 1],
      ['DEA-C03', 2],
      ['DEA-T02', 1],
      ['UMB-I05', 3],
      ['DEA-M04', 2],
      ['DEA-M01', 2],
      ['UMB-M06', 1],
      ['DEA-C05', 2],
      ['DEA-T01', 1],
    ],
  },
  {
    id: 'F',
    name: 'Veil of Silence',
    sovereign: 'morvath',
    archetype: 'Attrition control',
    description: 'Removal density, hand attack and recursion: answer everything, out-value everything.',
    list: [
      ['DEA-C01', 2],
      ['DEA-C13', 3],
      ['DEA-C03', 3],
      ['DEA-C04', 2],
      ['DEA-C14', 2],
      ['DEA-C06', 2],
      ['DEA-C08', 2],
      ['DEA-C07', 2],
      ['DEA-C09', 2],
      ['DEA-C10', 2],
      ['DEA-C11', 1],
      ['DEA-C16', 1],
      ['DEA-C05', 1],
      ['DEA-M01', 1],
      ['DEA-M03', 1],
      ['DEA-I01', 1],
      ['DEA-I03', 1],
      ['DEA-M02', 2],
      ['DEA-M04', 1],
      ['DEA-M05', 1],
      ['DEA-RS02', 1],
      ['DEA-T03', 1],
      ['DEA-RS01', 1],
      ['DEA-T04', 1],
      ['DEA-R02', 1],
      ['DEA-RS03', 1],
      ['DEA-C02', 1],
    ],
  },
  {
    id: 'G',
    name: 'Conclave Scribes',
    sovereign: 'zephyrion',
    archetype: 'Spell tempo',
    description: 'Cheap Miracles feed Stormglass Savants and Skyfracture Drakes; the earliest Ascendant Power in the set.',
    list: [
      ['AST-C01', 3],
      ['AST-C04', 2],
      ['AST-C03', 2],
      ['AST-C02', 3],
      ['AST-C06', 3],
      ['AST-C17', 3],
      ['AST-C18', 3],
      ['AST-C07', 2],
      ['AST-C09', 2],
      ['AST-C10', 1],
      ['AST-M01', 3],
      ['AST-M05', 3],
      ['AST-M02', 2],
      ['AST-I01', 2],
      ['AST-I04', 1],
      ['AST-R01', 2],
      ['AST-T01', 1],
      ['AST-I03', 1],
      ['AST-C16', 1],
    ],
  },
  {
    id: 'H',
    name: 'Starbound Wardens',
    sovereign: 'zephyrion',
    archetype: 'Tempo control',
    description: 'Counters, bounce and Ward bodies deny the board; flying finishers close the lock.',
    list: [
      ['AST-C07', 3],
      ['AST-C02', 3],
      ['AST-C11', 3],
      ['AST-C06', 2],
      ['AST-C13', 1],
      ['AST-C04', 2],
      ['AST-C18', 2],
      ['AST-C10', 2],
      ['AST-C09', 1],
      ['AST-C14', 2],
      ['AST-C12', 1],
      ['AST-C15', 1],
      ['AST-I02', 2],
      ['AST-I04', 2],
      ['AST-I01', 2],
      ['AST-M02', 3],
      ['AST-M04', 1],
      ['AST-M01', 1],
      ['AST-T02', 1],
      ['AST-T04', 1],
      ['AST-RS02', 2],
      ['AST-T01', 1],
      ['NEU-I01', 1],
    ],
  },
  {
    id: 'I',
    name: 'Dawn Bastion',
    sovereign: 'luminara',
    archetype: 'Defense and healing',
    description: 'Guard walls and Judgment buy time; Dawnlance Cavaliers and the Seraph of the Vigil close the game.',
    list: [
      ['RAD-C03', 3],
      ['NAT-C03', 2],
      ['RAD-C04', 3],
      ['RAD-C06', 2],
      ['RAD-C05', 2],
      ['RAD-C09', 3],
      ['RAD-C10', 2],
      ['RAD-C11', 2],
      ['RAD-C12', 1],
      ['RAD-C15', 1],
      ['RAD-C16', 1],
      ['RAD-C14', 2],
      ['RAD-C13', 1],
      ['RAD-C07', 1],
      ['RAD-M02', 2],
      ['RAD-I02', 2],
      ['RAD-M03', 1],
      ['RAD-I03', 1],
      ['RAD-T01', 1],
      ['RAD-T02', 2],
      ['RAD-R02', 1],
      ['RAD-R01', 1],
      ['RAD-RS03', 1],
      ['NAT-M05', 1],
      ['RAD-RS04', 1],
    ],
  },
  {
    id: 'J',
    name: 'Radiant Crusade',
    sovereign: 'luminara',
    archetype: 'Coordinated knights',
    description: 'The morning watch takes the field: oath-locked knights, anthems and lifelink pressure.',
    list: [
      ['RAD-C02', 2],
      ['RAD-C05', 3],
      ['RAD-C06', 2],
      ['WAR-C11', 3],
      ['RAD-C13', 1],
      ['RAD-C14', 2],
      ['RAD-C07', 1],
      ['RAD-C09', 2],
      ['RAD-C10', 2],
      ['RAD-C11', 2],
      ['NAT-C09', 1],
      ['RAD-C15', 1],
      ['RAD-R03', 2],
      ['RAD-T03', 1],
      ['RAD-T02', 1],
      ['WAR-M04', 2],
      ['WAR-I01', 2],
      ['RAD-M02', 2],
      ['RAD-I02', 1],
      ['RAD-M01', 1],
      ['RAD-RS04', 1],
      ['RAD-C03', 3],
      ['RAD-I01', 1],
      ['RAD-C04', 1],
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
