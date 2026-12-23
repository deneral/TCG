import type { CardDef } from '../types';

// ============================================================
// Prismatic Sovereigns (Phase 5) — multicolor legendary creatures.
//
// Since any creature may be selected as a Sovereign, multicolor
// creatures command multicolor decks: a card is legal when it
// shares at least one color with the Sovereign. These seven
// legendaries are the designed Sovereigns of the seven multicolor
// test decks (K–Q): their activated abilities are their signature
// powers, usable from the Sovereign zone under normal costs,
// timing and restrictions (and usable on the battlefield like any
// creature's activated ability when they are cast instead).
//
// They are ordinary cards as well: a deck whose Sovereign shares
// at least one of their colors may include them in the 39.
// ============================================================

export const MULTICOLOR_CARDS: CardDef[] = [
  {
    id: 'MUL-C01',
    name: 'Vesperion, the Starlit Flame',
    type: 'creature',
    domain: 'flame',
    colors: ['flame', 'astral'],
    subtypes: ['Avatar', 'Dragon'],
    expansion: 'core',
    essence: 5,
    atk: 4,
    hp: 4,
    legendary: true,
    keywords: [{ id: 'flying' }],
    activated: [
      {
        name: 'Starfire',
        essence: 2,
        oncePerTurn: true,
        timing: 'any',
        target: { kind: 'chosen-creature-or-sovereign' },
        effects: [{ t: 'damage', n: 1, target: { kind: 'chosen' } }],
        text: '2 Essence, once per turn: deal 1 damage to target creature or opposing Sovereign.',
      },
    ],
    rarity: 'rare',
    text: 'Flying. Starfire — 2 Essence, once per turn: deal 1 damage to target creature or opposing Sovereign.',
    flavor: 'A dragon bred from a falling star; it still remembers how to land.',
  },
  {
    id: 'MUL-C02',
    name: 'Morrigane, the Ashen Toll',
    type: 'creature',
    domain: 'umbral',
    colors: ['umbral', 'flame'],
    subtypes: ['Undead', 'Avatar'],
    expansion: 'core',
    essence: 5,
    atk: 4,
    hp: 4,
    legendary: true,
    activated: [
      {
        name: 'Ashen Tithe',
        essence: 2,
        timing: 'creation',
        target: { kind: 'chosen-creature-own' },
        effects: [
          { t: 'sacrifice', target: { kind: 'chosen' } },
          { t: 'damageSovereign', n: 3, who: 'opp' },
        ],
        text: '2 Essence: sacrifice target creature you control and deal 3 damage to the opposing Sovereign.',
      },
    ],
    rarity: 'rare',
    text: 'Ashen Tithe — 2 Essence: sacrifice target creature you control and deal 3 damage to the opposing Sovereign.',
    flavor: 'The Court accepts all currencies. Morrigane prefers to collect in person.',
  },
  {
    id: 'MUL-C03',
    name: 'Aurvane, the Dawnlight Hart',
    type: 'creature',
    domain: 'radiant',
    colors: ['wilds', 'radiant'],
    subtypes: ['Beast', 'Avatar'],
    expansion: 'core',
    essence: 5,
    atk: 3,
    hp: 5,
    legendary: true,
    keywords: [{ id: 'vigilance' }],
    activated: [
      {
        name: 'Blessing of Dawn',
        essence: 2,
        oncePerTurn: true,
        timing: 'any',
        effects: [{ t: 'buffOwn', atk: 1, hp: 1, dur: 'dawn' }],
        text: '2 Essence, once per turn: your creatures get +1/+1 until Dawn.',
      },
    ],
    rarity: 'rare',
    text: 'Vigilance. Blessing of Dawn — 2 Essence, once per turn: your creatures get +1/+1 until Dawn.',
    flavor: 'Where its hooves strike, the morning arrives early.',
  },
  {
    id: 'MUL-C04',
    name: 'Vessaly, the Rotgarden Matron',
    type: 'creature',
    domain: 'umbral',
    colors: ['umbral', 'wilds'],
    subtypes: ['Plant', 'Avatar'],
    expansion: 'core',
    essence: 5,
    atk: 4,
    hp: 4,
    legendary: true,
    keywords: [{ id: 'deathtouch' }],
    activated: [
      {
        name: 'Rotgarden Regrowth',
        essence: 3,
        oncePerTurn: true,
        timing: 'creation',
        effects: [{ t: 'returnFromDiscard', to: 'battlefield', maxEssence: 2, pick: 'auto-best' }],
        text: '3 Essence, once per turn: return a creature costing 2 or less Essence from your discard pile to the battlefield.',
      },
    ],
    rarity: 'rare',
    text: 'Deathtouch. Rotgarden Regrowth — 3 Essence, once per turn: return a creature costing 2 or less Essence from your discard pile to the battlefield.',
    flavor: 'Everything she buries comes back kinder.',
  },
  {
    id: 'MUL-C05',
    name: 'Seraphel, the Warden Star',
    type: 'creature',
    domain: 'astral',
    colors: ['astral', 'radiant'],
    subtypes: ['Angel', 'Avatar'],
    expansion: 'core',
    essence: 6,
    atk: 4,
    hp: 6,
    legendary: true,
    keywords: [{ id: 'flying' }, { id: 'vigilance' }],
    activated: [
      {
        name: 'Aegis of Stars',
        essence: 2,
        oncePerTurn: true,
        timing: 'any',
        effects: [{ t: 'buffOwn', grantKw: [{ id: 'ward', x: 1 }], dur: 'dawn' }],
        text: '2 Essence, once per turn: your creatures gain Ward 1 until Dawn.',
      },
    ],
    rarity: 'rare',
    text: 'Flying. Vigilance. Aegis of Stars — 2 Essence, once per turn: your creatures gain Ward 1 until Dawn.',
    flavor: 'She was charted before she was born. The sky plans ahead.',
  },
  {
    id: 'MUL-C06',
    name: 'The Nightbloom Heart',
    type: 'creature',
    domain: 'wilds',
    colors: ['wilds', 'umbral', 'radiant'],
    subtypes: ['Plant', 'Avatar'],
    expansion: 'core',
    essence: 6,
    atk: 5,
    hp: 5,
    legendary: true,
    activated: [
      {
        name: 'Nightbloom Communion',
        essence: 3,
        oncePerTurn: true,
        timing: 'creation',
        effects: [
          { t: 'token', n: 1, atk: 1, hp: 1, subtypes: ['Spirit'], name: 'Spirit', token: 'TKN-SPIRIT' },
          { t: 'heal', n: 1, who: 'self' },
        ],
        text: '3 Essence, once per turn: create a 1/1 Spirit creature and heal 1.',
      },
    ],
    rarity: 'rare',
    text: 'Nightbloom Communion — 3 Essence, once per turn: create a 1/1 Spirit creature and heal 1.',
    flavor: 'A flower that opens only where three domains leak into one another.',
  },
  {
    id: 'MUL-C07',
    name: 'Ilyara, Concord of Realms',
    type: 'creature',
    domain: 'flame',
    colors: ['flame', 'wilds', 'umbral', 'astral', 'radiant'],
    subtypes: ['Avatar', 'Champion'],
    expansion: 'core',
    essence: 7,
    atk: 6,
    hp: 6,
    legendary: true,
    keywords: [{ id: 'flying' }],
    activated: [
      {
        name: 'Harmony of Realms',
        essence: 4,
        oncePerTurn: true,
        timing: 'any',
        effects: [
          { t: 'draw', n: 1, who: 'self' },
          { t: 'heal', n: 1, who: 'self' },
        ],
        text: '4 Essence, once per turn: draw a card and heal 1.',
      },
    ],
    rarity: 'rare',
    text: 'Flying. Harmony of Realms — 4 Essence, once per turn: draw a card and heal 1.',
    flavor: 'The Sundering disagreed with her, and she has been correcting it ever since.',
  },
];
