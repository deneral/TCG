import { getCard, isSovereignCandidate, SOVEREIGN_CANDIDATES } from './registry';
import type { ColorId, PlayerId } from './types';
import { colorsOfCard, colorsOfSovereign, COLOR_META, colorLabel } from './colors';
import { CFG } from './constants';

// ============================================================
// Seventeen preconstructed decks (Phase 5): ten mono-color decks
// (two per color) and seven multicolor decks. Every deck is
// exactly 39 main-deck cards + 1 Sovereign creature (the 40th
// card), selected separately and never duplicated inside the 39.
//
// Phase 5 rules (docs/PHASE5_IMPLEMENTATION_REPORT.md):
// - the Sovereign is any creature card, commanding from the
//   Sovereign zone (its statics are active, its activated
//   abilities usable under normal costs/timing);
// - a card is legal when it shares AT LEAST ONE color with the
//   Sovereign (partial matching allowed); Neutral/colorless
//   cards are legal in every deck;
// - no Neutral card limit, no domain-card minimum.
//
// The Sovereigns of the mono decks are the five legendary Avatars;
// the multicolor decks are commanded by the seven prismatic
// Sovereigns (cards/multicolor.ts).
// ============================================================

export interface TestDeck {
  id: string;
  name: string;
  /** the Sovereign creature card id (never also in the 39-card list) */
  sovereign: string;
  archetype: string;
  description: string;
  list: [string, number][]; // [cardId, copies] — exactly 39 cards
}

export const TEST_DECKS: TestDeck[] = [
  {
    id: 'A',
    name: 'Cinder Vanguard',
    sovereign: 'WAR-C16',
    archetype: 'Aggro',
    description: 'Low curve, Haste and burn: Pyreborn Berserkers and Emberwing Drakes pressure early, Ashfall Salvo and Koreth\'s Starfire finish.',
    list: [
      ['WAR-C02', 2],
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
    sovereign: 'WAR-C16',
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
    sovereign: 'NAT-C16',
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
      ['NAT-C15', 2],
      ['NAT-C12', 1],
    ],
  },
  {
    id: 'D',
    name: 'Titanwood',
    sovereign: 'NAT-C16',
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
    sovereign: 'DEA-C16',
    archetype: 'Sacrifice engine',
    description: 'Death-toll value: Reapers punish every loss, sacrifice outlets feed the graveyard, and the Thane\'s Harvest of Silence buys value.',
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
    sovereign: 'DEA-C16',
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
    sovereign: 'AST-C12',
    archetype: 'Spell tempo',
    description: 'Cheap Miracles feed Stormglass Savants and Skyfracture Drakes; the earliest Ascendant Power in the set.',
    list: [
      ['AST-C01', 2],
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
    sovereign: 'AST-C12',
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
    sovereign: 'RAD-C16',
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
    sovereign: 'RAD-C16',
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
      ['RAD-C03', 2],
      ['RAD-I01', 1],
      ['RAD-C04', 1],
    ],
  },
];

// ------------------------------------------------------------
// Phase 4 — multicolor test decks (test configurations, not
// mandatory default player decks; kept out of TEST_DECKS so the
// single-identity balance matrix stays comparable).
// ------------------------------------------------------------

export const MULTICOLOR_DECKS: TestDeck[] = [
  {
    id: 'K',
    name: 'Starlit Legion',
    sovereign: 'MUL-C01',
    archetype: 'Flame aggression + Astral interaction',
    description: 'Flame aggression with Astral interaction: Haste beaters rush in while Refute, Phase Shield and draw keep the path clear.',
    list: [
      ['WAR-C02', 2],
      ['FLM-C18', 3],
      ['AST-C03', 3],
      ['AST-C17', 3],
      ['WAR-C04', 3],
      ['FLM-C20', 3],
      ['AST-M01', 3],
      ['AST-M05', 3],
      ['WAR-M03', 3],
      ['AST-I01', 3],
      ['AST-C13', 1],
      ['AST-I03', 2],
      ['WAR-C10', 2],
      ['AST-C18', 2],
      ['FLM-M07', 2],
      ['WAR-C13', 1],
    ],
  },
  {
    id: 'L',
    name: 'Ashen Toll',
    sovereign: 'MUL-C02',
    archetype: 'Flame pressure + Umbral sacrifice',
    description: 'Flame pressure with Umbral sacrifice: Blood Tithes and Dark Harvest convert expendable bodies into burn.',
    list: [
      ['DEA-C02', 3],
      ['UMB-C18', 3],
      ['WAR-C12', 3],
      ['UMB-C19', 3],
      ['UMB-I05', 2],
      ['WAR-C08', 3],
      ['DEA-M04', 3],
      ['DEA-C13', 3],
      ['WAR-C05', 2],
      ['UMB-C17', 2],
      ['DEA-C14', 2],
      ['WAR-M02', 2],
      ['DEA-C08', 2],
      ['WAR-RS04', 2],
      ['DEA-C06', 2],
      ['DEA-C16', 1],
      ['UMB-M06', 1],
    ],
  },
  {
    id: 'M',
    name: 'Dawnlight Grove',
    sovereign: 'MUL-C03',
    archetype: 'Radiant protection + Wilds development',
    description: 'Radiant protection over Wilds board development: a fast grove of knights and beasts, shielded by Judgment and anthems.',
    list: [
      ['NAT-C01', 2],
      ['WLD-C17', 3],
      ['NAT-C04', 3],
      ['RAD-C05', 3],
      ['NAT-C07', 3],
      ['RAD-I02', 3],
      ['WAR-M04', 3],
      ['NAT-C02', 2],
      ['WAR-C11', 2],
      ['WLD-C19', 2],
      ['RAD-C09', 2],
      ['RAD-M02', 2],
      ['WLD-M07', 2],
      ['NAT-T03', 2],
      ['NAT-C15', 2],
      ['RAD-C15', 1],
      ['RAD-RS01', 1],
      ['RAD-T02', 1],
    ],
  },
  {
    id: 'N',
    name: 'Rotgarden',
    sovereign: 'MUL-C04',
    archetype: 'Umbral recursion + Wilds generation',
    description: 'Umbral recursion with Wilds creature generation: the garden regrows everything the Court buries.',
    list: [
      ['DEA-C01', 2],
      ['UMB-C18', 3],
      ['DEA-C13', 3],
      ['NAT-C04', 3],
      ['WLD-C18', 3],
      ['DEA-C14', 3],
      ['DEA-C06', 3],
      ['UMB-I05', 3],
      ['NAT-C07', 2],
      ['WLD-C19', 2],
      ['UMB-C19', 2],
      ['DEA-C11', 2],
      ['NAT-M02', 2],
      ['DEA-M04', 2],
      ['DEA-T02', 1],
      ['NAT-C11', 1],
      ['NAT-C16', 1],
      ['DEA-C12', 1],
    ],
  },
  {
    id: 'O',
    name: 'Astral Bastion',
    sovereign: 'MUL-C05',
    archetype: 'Astral control + Radiant protection',
    description: 'Astral control with Radiant protection: counters and card advantage behind flying paladins that actually close games.',
    list: [
      ['AST-C02', 2],
      ['AST-C03', 3],
      ['AST-C17', 3],
      ['AST-C18', 3],
      ['RAD-C10', 3],
      ['AST-I01', 3],
      ['AST-M01', 3],
      ['AST-C04', 2],
      ['RAD-C05', 2],
      ['AST-C09', 2],
      ['RAD-C09', 2],
      ['AST-I03', 2],
      ['RAD-I02', 2],
      ['AST-M02', 2],
      ['RAD-M02', 2],
      ['AST-T03', 1],
      ['RAD-T02', 1],
      ['AST-C12', 1],
    ],
  },
  {
    id: 'P',
    name: 'Nightbloom Communion',
    sovereign: 'MUL-C06',
    archetype: 'Three-identity value engine',
    description: 'A three-identity communion: Wilds growth, Umbral recursion and Radiant endurance feeding one another.',
    list: [
      ['NAT-C01', 2],
      ['DEA-C13', 3],
      ['NAT-C04', 3],
      ['WLD-C17', 3],
      ['RAD-C03', 3],
      ['DEA-C14', 3],
      ['RAD-C05', 3],
      ['WLD-C19', 2],
      ['DEA-C11', 2],
      ['RAD-C08', 2],
      ['UMB-I05', 2],
      ['WLD-M07', 2],
      ['DEA-M02', 2],
      ['RAD-M02', 2],
      ['NAT-T03', 2],
      ['DEA-T02', 1],
      ['RAD-C15', 1],
      ['NAT-C16', 1],
    ],
  },
  {
    id: 'Q',
    name: 'Concord of Realms',
    sovereign: 'MUL-C07',
    archetype: 'Five-identity harmony',
    description: 'All five colors under Ilyara\'s banner: the cheapest efficient tools of every domain in one aggressive midrange harmony.',
    list: [
      ['FLM-C18', 3],
      ['WAR-C02', 3],
      ['DEA-C01', 2],
      ['AST-C03', 3],
      ['NAT-C04', 3],
      ['RAD-C05', 3],
      ['WLD-C17', 2],
      ['AST-C17', 2],
      ['DEA-C13', 2],
      ['RAD-C04', 2],
      ['WAR-M03', 2],
      ['AST-M01', 2],
      ['UMB-I05', 2],
      ['RAD-M02', 2],
      ['DEA-M04', 2],
      ['AST-I01', 2],
      ['RAD-C09', 1],
      ['NAT-T03', 1],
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
// Deck legality (Phase 5) — one authoritative implementation
// ------------------------------------------------------------

/**
 * A card is legal in a deck when it shares at least one color with the
 * Sovereign's colors, or when it is Neutral/colorless.
 */
export function cardLegalForSovereign(cardId: string, sovereignCardId: string): boolean {
  const sovColors = new Set<ColorId>(colorsOfSovereign(sovereignCardId));
  const own = colorsOfCard(getCard(cardId));
  return own.length === 0 || own.some((c) => sovColors.has(c));
}

export interface DeckValidation {
  ok: boolean;
  errors: string[];
  counts: {
    total: number;
    /** colorless (Neutral) cards */
    neutral: number;
    curve: Record<string, number>;
    /** copies per color (a multicolor card counts for each of its colors) */
    perColor: Record<ColorId, number>;
    /** card ids that do not match the Sovereign's colors (kept in the deck; flagged illegal) */
    illegal: { cardId: string; name: string; cardColors: ColorId[] }[];
  };
}

/**
 * Validate a 39-card main deck against its Sovereign creature.
 * Cards are never removed by validation — illegal cards are flagged with
 * clear explanations (migration-safe reporting).
 */
export function validateDeck(cardIds: string[], sovereignCardId: string): DeckValidation {
  const errors: string[] = [];
  const sovDef = getCard(sovereignCardId);
  if (!sovDef || !isSovereignCandidate(sovereignCardId)) {
    errors.push('The Sovereign must be a creature card');
  }
  const sovColors = new Set<ColorId>(sovDef ? colorsOfCard(sovDef) : []);
  const counts = new Map<string, number>();
  let neutralCount = 0;
  const curve: Record<string, number> = {};
  const perColor = Object.fromEntries(['flame', 'wilds', 'umbral', 'astral', 'radiant'].map((c) => [c, 0])) as Record<ColorId, number>;
  const illegalMap = new Map<string, { cardId: string; name: string; cardColors: ColorId[] }>();
  let sovereignInDeck = 0;
  for (const id of cardIds) {
    const def = getCard(id);
    counts.set(id, (counts.get(id) ?? 0) + 1);
    if (id === sovereignCardId) sovereignInDeck++;
    const ids = colorsOfCard(def);
    if (ids.length === 0) {
      neutralCount++;
    } else if (ids.some((x) => sovColors.has(x))) {
      for (const x of ids) perColor[x]++;
    } else {
      const label = ids.map((x) => COLOR_META[x].name).join(' + ');
      errors.push(
        `${def.name} (${label}) shares no color with ${sovDef ? sovDef.name : 'the Sovereign'} (${colorLabel([...sovColors])}) — remove it or choose a matching Sovereign`,
      );
      if (!illegalMap.has(id)) illegalMap.set(id, { cardId: id, name: def.name, cardColors: ids });
    }
    const bucket = def.essence >= 6 ? '6+' : String(def.essence);
    curve[bucket] = (curve[bucket] ?? 0) + 1;
  }
  if (sovereignInDeck > 0) {
    errors.push(
      `${sovDef ? sovDef.name : 'The Sovereign'} is selected as your Sovereign — it cannot also appear in the 39-card main deck (${sovereignInDeck} cop${sovereignInDeck === 1 ? 'y' : 'ies'} found)`,
    );
  }
  if (cardIds.length !== CFG.deckSize) {
    errors.push(`Deck must contain exactly ${CFG.deckSize} cards (has ${cardIds.length})`);
  }
  for (const [id, n] of counts) {
    const def = getCard(id);
    if (def.legendary && n > 1) errors.push(`Legendary ${def.name} allows only 1 copy (has ${n})`);
    else if (n > CFG.maxCopiesPerCard) errors.push(`${def.name} allows only ${CFG.maxCopiesPerCard} copies (has ${n})`);
  }
  return {
    ok: errors.length === 0,
    errors,
    counts: {
      total: cardIds.length,
      neutral: neutralCount,
      curve,
      perColor,
      illegal: [...illegalMap.values()],
    },
  };
}

/** The colors a deck may use: its Sovereign's colors. */
export function deckColors(sovereignCardId: string): ColorId[] {
  return colorsOfSovereign(sovereignCardId);
}

/** Every creature card eligible as a Sovereign (data-driven). */
export function sovereignCandidates(): string[] {
  return SOVEREIGN_CANDIDATES.map((c) => c.id);
}

/** Human player id for a game (0 by default). */
export function humanPlayerDefault(): PlayerId {
  return 0;
}
