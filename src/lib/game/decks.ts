import { getCard, isChampionCandidate, CHAMPION_CANDIDATES } from './registry';
import type { ColorId, PlayerId } from './types';
import { colorsOfCard, colorsOfChampion, COLOR_META, colorLabel } from './colors';
import { CFG } from './constants';

// ============================================================
// Twenty preconstructed decks (The Five Realms core set):
// one introductory and one advanced mono-domain deck per domain,
// plus one deck for each of the ten two-domain combinations.
// Every deck is exactly 39 main-deck cards + 1 Champion creature
// (the 40th card), selected separately and never duplicated
// inside the 39.
//
// Rules:
// - the Champion is any creature card, commanding from the
//   Champion zone (its statics are active, its activated
//   abilities usable under normal costs/timing);
// - a card is legal when it shares AT LEAST ONE color with the
//   Champion (partial matching allowed); Neutral/colorless
//   cards are legal in every deck;
// - no Neutral card limit, no domain-card minimum.
// ============================================================

export interface TestDeck {
  id: string;
  name: string;
  /** the Champion creature card id (never also in the 39-card list) */
  champion: string;
  archetype: string;
  description: string;
  list: [string, number][]; // [cardId, copies] — exactly 39 cards
}

export const TEST_DECKS: TestDeck[] = [
  {
    id: 'A',
    name: 'Cinder Vanguard',
    champion: 'EMB-C018',
    archetype: 'Aggro',
    description: 'A blunt Ember assault: cheap Haste creatures, burn to the face, and Sieges that finish the race.',
    list: [
      ['EMB-C001', 3],
      ['EMB-C002', 3],
      ['EMB-C003', 3],
      ['EMB-C004', 2],
      ['EMB-C005', 3],
      ['EMB-C006', 2],
      ['EMB-C008', 3],
      ['EMB-C010', 2],
      ['EMB-C013', 2],
      ['EMB-C014', 2],
      ['EMB-C016', 2],
      ['EMB-C017', 1],
      ['EMB-S001', 3],
      ['EMB-S004', 3],
      ['EMB-S006', 2],
      ['EMB-S009', 1],
      ['EMB-T001', 1],
      ['EMB-R003', 1],
    ],
  },
  {
    id: 'B',
    name: 'Ashen Warhost',
    champion: 'EMB-C021',
    archetype: 'Midrange combat',
    description: 'Koreth leads a disciplined midrange host: combat-tempo creatures, anthem temples and punishing rites.',
    list: [
      ['EMB-C004', 2],
      ['EMB-C005', 2],
      ['EMB-C011', 2],
      ['EMB-C012', 2],
      ['EMB-C013', 2],
      ['EMB-C015', 3],
      ['EMB-C014', 2],
      ['EMB-C016', 2],
      ['EMB-C017', 2],
      ['EMB-C019', 1],
      ['EMB-C022', 1],
      ['EMB-S002', 3],
      ['EMB-S003', 2],
      ['EMB-S007', 2],
      ['EMB-S008', 2],
      ['EMB-S010', 2],
      ['EMB-T003', 2],
      ['EMB-T004', 1],
      ['EMB-R002', 2],
      ['EMB-R004', 2],
    ],
  },
  {
    id: 'C',
    name: 'Wildwood Pack',
    champion: 'VRD-C017',
    archetype: 'Creature swarm',
    description: 'Go wide with Spirits and Beasts; the Alpha and the Matriarch reward a crowded battlefield.',
    list: [
      ['VRD-C001', 3],
      ['VRD-C002', 3],
      ['VRD-C003', 2],
      ['VRD-C006', 3],
      ['VRD-C008', 3],
      ['VRD-C009', 2],
      ['VRD-C011', 2],
      ['VRD-C012', 2],
      ['VRD-C013', 2],
      ['VRD-C014', 1],
      ['VRD-S001', 3],
      ['VRD-S002', 3],
      ['VRD-S004', 2],
      ['VRD-S008', 2],
      ['VRD-S011', 2],
      ['VRD-C011', 1],
      ['VRD-T001', 2],
      ['VRD-R003', 1],
    ],
  },
  {
    id: 'D',
    name: 'Titanwood',
    champion: 'VRD-C020',
    archetype: 'Growth ramp and titans',
    description: 'Ylva commands ramp into enormous Titans: temporary Essence grows forests that eat siege lines.',
    list: [
      ['VRD-C005', 2],
      ['VRD-C007', 3],
      ['VRD-C009', 2],
      ['VRD-C010', 2],
      ['VRD-C011', 2],
      ['VRD-C012', 2],
      ['VRD-C013', 2],
      ['VRD-C015', 3],
      ['VRD-C018', 2],
      ['VRD-C019', 2],
      ['VRD-C021', 1],
      ['VRD-S006', 3],
      ['VRD-S007', 2],
      ['VRD-S009', 2],
      ['VRD-S010', 3],
      ['VRD-T004', 2],
      ['VRD-R001', 2],
      ['VRD-R002', 1],
      ['VRD-R004', 1],
    ],
  },
  {
    id: 'E',
    name: 'Hollow Legion',
    champion: 'UMB-C009',
    archetype: 'Death value',
    description: 'Trade early, profit from every death: Hollowblade holds the line while the Graveyard fills.',
    list: [
      ['UMB-C001', 3],
      ['UMB-C002', 2],
      ['UMB-C003', 3],
      ['UMB-C004', 3],
      ['UMB-C005', 3],
      ['UMB-C007', 2],
      ['UMB-C008', 2],
      ['UMB-C011', 2],
      ['UMB-C013', 2],
      ['UMB-C014', 2],
      ['UMB-C017', 1],
      ['UMB-S001', 2],
      ['UMB-S004', 2],
      ['UMB-S005', 3],
      ['UMB-S006', 3],
      ['UMB-S008', 2],
      ['UMB-T001', 1],
      ['UMB-R001', 1],
    ],
  },
  {
    id: 'F',
    name: 'Court of Silence',
    champion: 'UMB-C020',
    archetype: 'Attrition control',
    description: 'The Thane\u2019s court: cheap removal, deathtouch walls and Graveyard value until nothing of the enemy remains.',
    list: [
      ['UMB-C001', 3],
      ['UMB-C004', 3],
      ['UMB-C006', 2],
      ['UMB-C007', 2],
      ['UMB-C008', 2],
      ['UMB-C011', 2],
      ['UMB-C012', 2],
      ['UMB-C014', 2],
      ['UMB-C019', 2],
      ['UMB-C012', 1],
      ['UMB-S003', 2],
      ['UMB-S004', 3],
      ['UMB-S005', 3],
      ['UMB-S006', 2],
      ['UMB-S009', 2],
      ['UMB-S010', 2],
      ['UMB-T002', 1],
      ['UMB-T004', 1],
      ['UMB-R001', 1],
      ['UMB-R004', 1],
    ],
  },
  {
    id: 'G',
    name: 'Archive Scribes',
    champion: 'ARC-C017',
    archetype: 'Spell tempo',
    description: 'Cheap card-flow: every Intervention keeps the quills moving while the Templar reads the board.',
    list: [
      ['ARC-C002', 2],
      ['ARC-C003', 3],
      ['ARC-C005', 3],
      ['ARC-C006', 3],
      ['ARC-C007', 2],
      ['ARC-C008', 2],
      ['ARC-C010', 2],
      ['ARC-C011', 2],
      ['ARC-C012', 2],
      ['ARC-C016', 1],
      ['ARC-S003', 3],
      ['ARC-S004', 2],
      ['ARC-S005', 2],
      ['ARC-S008', 3],
      ['ARC-S011', 2],
      ['ARC-S012', 2],
      ['ARC-T001', 1],
      ['ARC-T003', 1],
      ['ARC-R002', 1],
    ],
  },
  {
    id: 'H',
    name: 'Starbound Wardens',
    champion: 'ARC-C020',
    archetype: 'Tempo control',
    description: 'Echo of Eternity leads the Assembly\u2019s tempo plan: card flow, Warded flyers and a few precise counters.',
    list: [
      ['ARC-C002', 3],
      ['ARC-C005', 2],
      ['ARC-C009', 2],
      ['ARC-C011', 2],
      ['ARC-C012', 2],
      ['ARC-C013', 2],
      ['ARC-C015', 2],
      ['ARC-C016', 2],
      ['ARC-C018', 2],
      ['ARC-C019', 1],
      ['ARC-S001', 2],
      ['ARC-S002', 2],
      ['ARC-S004', 2],
      ['ARC-S005', 2],
      ['ARC-S006', 2],
      ['ARC-C011', 1],
      ['ARC-S012', 1],
      ['ARC-S013', 2],
      ['ARC-T002', 2],
      ['ARC-T003', 1],
      ['ARC-R002', 1],
      ['ARC-R003', 1],
    ],
  },
  {
    id: 'I',
    name: 'Dawn Bastion',
    champion: 'RAD-C015',
    archetype: 'Defense and healing',
    description: 'A simple wall of light: Guard creatures, honest healing and a stubborn refusal to lose.',
    list: [
      ['RAD-C001', 3],
      ['RAD-C002', 3],
      ['RAD-C003', 2],
      ['RAD-C005', 3],
      ['RAD-C006', 2],
      ['RAD-C007', 2],
      ['RAD-C008', 2],
      ['RAD-C009', 2],
      ['RAD-C013', 2],
      ['RAD-C016', 2],
      ['RAD-C017', 1],
      ['RAD-S001', 3],
      ['RAD-S002', 3],
      ['RAD-S003', 2],
      ['RAD-S005', 2],
      ['RAD-S008', 1],
      ['RAD-S009', 2],
      ['RAD-T001', 1],
      ['RAD-R001', 1],
    ],
  },
  {
    id: 'J',
    name: 'Radiant Crusade',
    champion: 'RAD-C022',
    archetype: 'Coordinated knights',
    description: 'Lumen\u2019s crusade: overlapping Wards, Vigilance and buffs that make every knight a fortress.',
    list: [
      ['RAD-C007', 2],
      ['RAD-C008', 2],
      ['RAD-C010', 2],
      ['RAD-C011', 2],
      ['RAD-C012', 2],
      ['RAD-C014', 2],
      ['RAD-C017', 2],
      ['RAD-C018', 2],
      ['RAD-C019', 1],
      ['RAD-C020', 1],
      ['RAD-C021', 1],
      ['RAD-S001', 2],
      ['RAD-S004', 2],
      ['RAD-S007', 2],
      ['RAD-S008', 2],
      ['RAD-S010', 2],
      ['RAD-S011', 2],
      ['RAD-S012', 1],
      ['RAD-T002', 2],
      ['RAD-T003', 2],
      ['RAD-T004', 1],
      ['RAD-R002', 2],
    ],
  },
  {
    id: 'K',
    name: 'Emberroot Swarm',
    champion: 'MUL-EV-C01',
    archetype: 'Ember aggression + Verdant swarms',
    description: 'Kaelis leads a beast-horde that burns and overgrows in the same breath.',
    list: [
      ['EMB-C002', 3],
      ['EMB-C003', 2],
      ['EMB-C008', 2],
      ['EMB-C014', 2],
      ['EMB-S001', 2],
      ['EMB-S009', 2],
      ['VRD-C008', 2],
      ['VRD-C009', 2],
      ['VRD-C013', 2],
      ['VRD-C016', 1],
      ['VRD-S008', 3],
      ['VRD-S011', 2],
      ['MUL-EV-C02', 3],
      ['MUL-EV-C03', 2],
      ['MUL-EV-S01', 2],
      ['MUL-EV-S02', 2],
      ['MUL-EV-S03', 3],
      ['MUL-EV-T01', 1],
      ['MUL-EV-R01', 1],
    ],
  },
  {
    id: 'L',
    name: 'Ashen Toll',
    champion: 'MUL-EU-C01',
    archetype: 'Ember pressure + Umbral sacrifice',
    description: 'Morrigane collects: every death is paid out in fire, every burn feeds the Court.',
    list: [
      ['EMB-C005', 2],
      ['EMB-C010', 2],
      ['EMB-S004', 2],
      ['UMB-C001', 2],
      ['UMB-C002', 2],
      ['UMB-C003', 2],
      ['UMB-C008', 2],
      ['UMB-C011', 2],
      ['UMB-S001', 2],
      ['UMB-S002', 2],
      ['UMB-S004', 2],
      ['UMB-S005', 2],
      ['UMB-S011', 2],
      ['UMB-T001', 1],
      ['UMB-R004', 1],
      ['MUL-EU-C02', 2],
      ['MUL-EU-C03', 2],
      ['MUL-EU-S01', 3],
      ['MUL-EU-S02', 2],
      ['MUL-EU-T01', 1],
      ['MUL-EU-R01', 1],
    ],
  },
  {
    id: 'M',
    name: 'Starlit Legion',
    champion: 'MUL-EA-C01',
    archetype: 'Ember tempo + Arcane card flow',
    description: 'Vesperion\u2019s spellblade legion: cheap burn, cheap card flow and fliers that arrive ahead of schedule.',
    list: [
      ['ARC-C002', 3],
      ['ARC-C005', 2],
      ['ARC-C012', 2],
      ['ARC-C016', 2],
      ['ARC-S001', 2],
      ['EMB-C006', 2],
      ['EMB-C004', 2],
      ['EMB-C013', 2],
      ['EMB-C014', 2],
      ['EMB-C022', 1],
      ['EMB-S001', 2],
      ['EMB-S006', 2],
      ['EMB-T002', 2],
      ['MUL-EA-C02', 2],
      ['MUL-EA-C03', 2],
      ['MUL-EA-C04', 2],
      ['MUL-EA-S01', 2],
      ['MUL-EA-S02', 3],
      ['MUL-EA-R01', 1],
      ['ARC-T001', 1],
    ],
  },
  {
    id: 'N',
    name: 'Dawnfire Charge',
    champion: 'MUL-ER-C01',
    archetype: 'Ember aggression + Radiant resilience',
    description: 'Aurelian\u2019s dawnriders hit hard and heal harder — a charge that refuses to trade down.',
    list: [
      ['EMB-C003', 3],
      ['EMB-C004', 2],
      ['EMB-C005', 2],
      ['EMB-C008', 2],
      ['EMB-C013', 2],
      ['EMB-S003', 2],
      ['EMB-S004', 1],
      ['RAD-C008', 1],
      ['RAD-C009', 2],
      ['RAD-C012', 2],
      ['RAD-C015', 1],
      ['RAD-S001', 2],
      ['RAD-S007', 2],
      ['RAD-S010', 2],
      ['MUL-ER-C02', 2],
      ['MUL-ER-C03', 2],
      ['MUL-ER-C04', 2],
      ['MUL-ER-S01', 3],
      ['MUL-ER-S02', 2],
      ['MUL-ER-T01', 1],
      ['MUL-ER-R01', 1],
    ],
  },
  {
    id: 'O',
    name: 'Rotgarden',
    champion: 'MUL-VU-C01',
    archetype: 'Umbral recursion + Verdant generation',
    description: 'Vessaly\u2019s garden: sacrifice the harvest, regrow it, sacrifice it again.',
    list: [
      ['VRD-C001', 3],
      ['VRD-C003', 2],
      ['VRD-C012', 2],
      ['VRD-S002', 2],
      ['VRD-S006', 2],
      ['VRD-R004', 1],
      ['UMB-C007', 2],
      ['UMB-C008', 2],
      ['UMB-C011', 2],
      ['UMB-C015', 2],
      ['UMB-C020', 1],
      ['UMB-S005', 2],
      ['UMB-S006', 3],
      ['UMB-S010', 2],
      ['MUL-VU-C03', 2],
      ['MUL-VU-C04', 2],
      ['MUL-VU-S01', 3],
      ['MUL-VU-S02', 2],
      ['MUL-VU-T01', 1],
      ['MUL-VU-R01', 1],
    ],
  },
  {
    id: 'P',
    name: 'Grove Archmages',
    champion: 'MUL-VA-C01',
    archetype: 'Verdant ramp + Arcane card flow',
    description: 'Sylphaeris accelerates reality: ramp into draw into a board that out-knowledges everything.',
    list: [
      ['ARC-C002', 2],
      ['ARC-C005', 2],
      ['ARC-C008', 2],
      ['ARC-C017', 1],
      ['ARC-S003', 2],
      ['ARC-S004', 2],
      ['ARC-S008', 1],
      ['VRD-C005', 3],
      ['VRD-C010', 2],
      ['VRD-C011', 2],
      ['VRD-C015', 2],
      ['VRD-S006', 3],
      ['VRD-S010', 1],
      ['VRD-T001', 1],
      ['MUL-VA-C02', 2],
      ['MUL-VA-C03', 2],
      ['MUL-VA-C04', 2],
      ['MUL-VA-S01', 2],
      ['MUL-VA-S02', 3],
      ['MUL-VA-T01', 1],
      ['MUL-VA-R01', 1],
    ],
  },
  {
    id: 'Q',
    name: 'Dawnlight Grove',
    champion: 'MUL-VR-C01',
    archetype: 'Radiant protection + Verdant development',
    description: 'Aurvane\u2019s pastoral fortress: a growing board that refuses to shrink.',
    list: [
      ['RAD-C005', 2],
      ['RAD-C008', 2],
      ['RAD-C010', 2],
      ['RAD-C016', 1],
      ['RAD-C003', 3],
      ['RAD-S001', 3],
      ['RAD-S009', 2],
      ['VRD-C008', 3],
      ['VRD-C009', 2],
      ['VRD-C011', 2],
      ['VRD-C017', 2],
      ['VRD-S001', 2],
      ['VRD-T001', 2],
      ['MUL-VR-C02', 2],
      ['MUL-VR-C03', 2],
      ['MUL-VR-C04', 1],
      ['MUL-VR-S01', 2],
      ['MUL-VR-S02', 1],
      ['MUL-VR-T01', 1],
      ['MUL-VR-R01', 1],
      ['VRD-C012', 1],
    ],
  },
  {
    id: 'R',
    name: 'Damned Scribes',
    champion: 'MUL-UA-C01',
    archetype: 'Umbral attrition + Arcane card flow',
    description: 'Morvax drafts the enemy\u2019s surrender: discard their hand, out-draw them, close the ledger.',
    list: [
      ['ARC-C002', 2],
      ['ARC-C005', 2],
      ['ARC-C013', 2],
      ['ARC-S002', 2],
      ['ARC-S008', 1],
      ['ARC-S013', 2],
      ['UMB-C005', 3],
      ['UMB-C006', 1],
      ['UMB-C012', 2],
      ['UMB-C015', 2],
      ['UMB-C019', 2],
      ['UMB-S006', 1],
      ['UMB-S008', 3],
      ['UMB-R001', 1],
      ['MUL-UA-C02', 2],
      ['MUL-UA-C03', 2],
      ['MUL-UA-C04', 2],
      ['MUL-UA-S01', 2],
      ['MUL-UA-S02', 3],
      ['MUL-UA-T01', 1],
      ['MUL-UA-R01', 1],
    ],
  },
  {
    id: 'S',
    name: 'Twilight Court',
    champion: 'MUL-UR-C01',
    archetype: 'Umbral drain + Radiant healing',
    description: 'Seraphelle\u2019s twilight: drain the enemy, heal the ledger, win the long arithmetic.',
    list: [
      ['RAD-C005', 2],
      ['RAD-C012', 2],
      ['RAD-C016', 2],
      ['RAD-C017', 1],
      ['RAD-S001', 3],
      ['RAD-S004', 2],
      ['RAD-S009', 2],
      ['RAD-S011', 2],
      ['UMB-C004', 2],
      ['UMB-C007', 2],
      ['UMB-C009', 3],
      ['UMB-S002', 2],
      ['UMB-S004', 2],
      ['MUL-UR-C02', 2],
      ['MUL-UR-C03', 2],
      ['MUL-UR-C04', 2],
      ['MUL-UR-S01', 3],
      ['MUL-UR-T01', 1],
      ['RAD-T001', 1],
      ['MUL-UR-R01', 1],
    ],
  },
  {
    id: 'T',
    name: 'Warden Stars',
    champion: 'MUL-AR-C01',
    archetype: 'Arcane control + Radiant protection',
    description: 'Seraphel\u2019s sky-watch: counters, Wards and healing until the stars sign the verdict.',
    list: [
      ['ARC-C009', 3],
      ['ARC-C010', 2],
      ['ARC-C011', 2],
      ['ARC-C014', 2],
      ['ARC-S002', 3],
      ['ARC-S006', 2],
      ['RAD-C006', 2],
      ['RAD-C010', 2],
      ['RAD-C011', 2],
      ['RAD-C014', 1],
      ['RAD-S001', 2],
      ['RAD-S004', 2],
      ['RAD-T003', 2],
      ['MUL-AR-C02', 1],
      ['MUL-AR-C03', 2],
      ['MUL-AR-C04', 2],
      ['MUL-AR-S01', 3],
      ['MUL-AR-S02', 2],
      ['MUL-AR-T01', 1],
      ['MUL-AR-R01', 1],
    ],
  },
];

/** The ten mono-domain decks (A–J): intro + advanced per domain. */
export const MONO_DECKS: TestDeck[] = TEST_DECKS.filter((d) => /^[A-J]$/.test(d.id));

/** The ten two-domain decks (K–T): one per color pair. */
export const MULTICOLOR_DECKS: TestDeck[] = TEST_DECKS.filter((d) => /^[K-T]$/.test(d.id));

/** true when the card is legal with the Champion's colors (deckbuilder helper alias). */
export const cardLegalForChampion = cardIsLegal;

/** Expand a deck's [cardId, copies] list into a flat array of card ids. */
export function expandDeck(deck: TestDeck): string[] {
  const out: string[] = [];
  for (const [id, n] of deck.list) for (let i = 0; i < n; i++) out.push(id);
  return out;
}

// ------------------------------------------------------------
// Deck construction rules & validation
// ------------------------------------------------------------

/** true when the card is legal with the Champion's colors */
export function cardIsLegal(cardId: string, championCardId: string): boolean {
  const champColors = new Set<ColorId>(colorsOfChampion(championCardId));
  const own = colorsOfCard(getCard(cardId));
  return own.length === 0 || own.some((c) => champColors.has(c));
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
    /** card ids that do not match the Champion's colors (kept in the deck; flagged illegal) */
    illegal: { cardId: string; name: string; cardColors: ColorId[] }[];
  };
}

/**
 * Validate a 39-card main deck against its Champion creature.
 * Cards are never removed by validation — illegal cards are flagged with
 * clear explanations (migration-safe reporting).
 */
export function validateDeck(cardIds: string[], championCardId: string): DeckValidation {
  const errors: string[] = [];
  const champDef = getCard(championCardId);
  if (!champDef || !isChampionCandidate(championCardId)) {
    errors.push('The Champion must be a creature card');
  }
  const champColors = new Set<ColorId>(champDef ? colorsOfCard(champDef) : []);
  const counts = new Map<string, number>();
  let neutralCount = 0;
  const curve: Record<string, number> = {};
  const perColor = Object.fromEntries(['ember', 'verdant', 'umbral', 'arcane', 'radiant'].map((c) => [c, 0])) as Record<ColorId, number>;
  const illegalMap = new Map<string, { cardId: string; name: string; cardColors: ColorId[] }>();
  let championInDeck = 0;
  for (const id of cardIds) {
    const def = getCard(id);
    counts.set(id, (counts.get(id) ?? 0) + 1);
    if (id === championCardId) championInDeck++;
    const ids = colorsOfCard(def);
    if (ids.length === 0) {
      neutralCount++;
    } else if (ids.some((x) => champColors.has(x))) {
      for (const x of ids) perColor[x]++;
    } else {
      const label = ids.map((x) => COLOR_META[x].name).join(' + ');
      errors.push(
        `${def.name} (${label}) shares no color with ${champDef ? champDef.name : 'the Champion'} (${colorLabel([...champColors])}) — remove it or choose a matching Champion`,
      );
      if (!illegalMap.has(id)) illegalMap.set(id, { cardId: id, name: def.name, cardColors: ids });
    }
    const bucket = def.essence >= 6 ? '6+' : String(def.essence);
    curve[bucket] = (curve[bucket] ?? 0) + 1;
  }
  if (championInDeck > 0) {
    errors.push(
      `${champDef ? champDef.name : 'The Champion'} is selected as your Champion — it cannot also appear in the 39-card main deck (${championInDeck} cop${championInDeck === 1 ? 'y' : 'ies'} found)`,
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

/** The colors a deck may use: its Champion's colors. */
export function deckColors(championCardId: string): ColorId[] {
  return colorsOfChampion(championCardId);
}

/** Every creature card eligible as a Champion (data-driven). */
export function championCandidates(): string[] {
  return CHAMPION_CANDIDATES.map((c) => c.id);
}

/** Human player id for a game (0 by default). */
export function humanPlayerDefault(): PlayerId {
  return 0;
}
