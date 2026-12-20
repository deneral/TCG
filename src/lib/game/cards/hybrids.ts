import type { CardDef } from '../types';

// ============================================================
// HYBRID CARDS (14) — Phase 3 multi-domain deckbuilding.
//
// A hybrid carries `domain` + `secondaryDomain`. It is legal ONLY in
// a deck whose primary+secondary pair equals the card's pair (either
// order), and it always counts toward the deck's primary quota.
// Every hybrid rewards playing the two philosophies together in a
// way no single-domain card does — see docs/PHASE3_DECKBUILDING.md
// for the ten combination identities.
// ============================================================

export const HYBRID_CARDS: CardDef[] = [
  // ---- Flame + Umbral — Sacrificial Warfare (deaths feed the charge) ----
  {
    id: 'HYB-C01',
    name: 'Ashen Revenant',
    type: 'creature',
    domain: 'flame',
    secondaryDomain: 'umbral',
    subtypes: ['Spirit', 'Warrior'],
    expansion: 'core',
    essence: 4,
    atk: 4,
    hp: 4,
    triggers: [
      {
        event: 'died',
        effects: [
          { t: 'damageSovereign', n: 2, who: 'opp' },
          { t: 'echo', n: 1 },
        ],
        text: 'When this creature is destroyed, deal 2 damage to the opposing Sovereign and gain 1 Echo.',
      },
    ],
    rarity: 'rare',
    text: 'When this creature is destroyed, deal 2 damage to the opposing Sovereign and gain 1 Echo.',
    flavor: 'The Court raised it to fight. The Dominion lit it to win.',
  },
  {
    id: 'HYB-RS01',
    name: 'Bloodfire Ritual',
    type: 'ritual',
    domain: 'flame',
    secondaryDomain: 'umbral',
    subtypes: ['Ritual'],
    expansion: 'core',
    essence: 3,
    ritual: {
      model: 'countdown',
      counters: 2,
      interval: 'creation',
      autoSac: true,
      final: [
        { t: 'returnFromDiscard', to: 'battlefield', maxEssence: 3, pick: 'auto-best' },
        { t: 'buffOwn', grantKw: [{ id: 'haste' }], dur: 'dawn' },
      ],
      finalText: 'return a creature costing 3 or less Essence to the battlefield; your creatures gain Haste until Dawn',
    },
    rarity: 'uncommon',
    text: 'Countdown 2 (Creation). When the last counter is removed: return a creature costing 3 or less Essence from your discard pile to the battlefield, and your creatures gain Haste until Dawn.',
    flavor: 'What the grave releases, the pyre accelerates.',
  },

  // ---- Wilds + Radiant — Living Fortress (growth behind walls) ----
  {
    id: 'HYB-T01',
    name: 'Bastion Grove',
    type: 'temple',
    domain: 'wilds',
    secondaryDomain: 'radiant',
    subtypes: ['Temple', 'Plant'],
    expansion: 'core',
    essence: 4,
    triggers: [
      {
        event: 'creation',
        cond: 'control3Creatures',
        effects: [{ t: 'buffOwn', grantKw: [{ id: 'guard' }], dur: 'dawn' }],
        text: 'At your Creation, if you control 3 or more creatures, your creatures gain Guard until Dawn.',
      },
    ],
    rarity: 'rare',
    text: 'At your Creation, if you control 3 or more creatures, your creatures gain Guard until Dawn.',
    flavor: 'The wall has roots. The roots have oaths.',
  },
  {
    id: 'HYB-C08',
    name: 'Grovewarden Paladin',
    type: 'creature',
    domain: 'radiant',
    secondaryDomain: 'wilds',
    subtypes: ['Mortal', 'Knight', 'Plant'],
    expansion: 'core',
    essence: 4,
    atk: 3,
    hp: 5,
    keywords: [{ id: 'vigilance' }],
    triggers: [
      {
        event: 'creation',
        cond: 'control3Creatures',
        effects: [{ t: 'buff', atk: 1, hp: 1, target: { kind: 'self' }, dur: 'perm' }],
        text: 'At your Creation, if you control 3 or more creatures, this creature gains +1/+1 permanently.',
      },
    ],
    rarity: 'uncommon',
    text: 'Vigilance. At your Creation, if you control 3 or more creatures, this creature gains +1/+1 permanently.',
    flavor: 'The forest took the oath. Now it keeps the watch.',
  },

  // ---- Astral + Umbral — Forbidden Knowledge (foresight over the discard pile) ----
  {
    id: 'HYB-M01',
    name: 'Rite of Forbidden Lore',
    type: 'miracle',
    domain: 'astral',
    secondaryDomain: 'umbral',
    subtypes: ['Miracle'],
    expansion: 'core',
    essence: 3,
    effects: [
      { t: 'scry', n: 2 },
      { t: 'returnFromDiscard', to: 'hand', maxEssence: 2, pick: 'auto-best' },
    ],
    rarity: 'uncommon',
    text: 'Foresee 2, then return a creature costing 2 or less Essence from your discard pile to your hand.',
    flavor: 'The index of the dead is one shelf below the index of the future.',
  },
  {
    id: 'HYB-R01',
    name: 'Ledger of Unwritten Names',
    type: 'relic',
    domain: 'astral',
    secondaryDomain: 'umbral',
    subtypes: ['Relic'],
    expansion: 'core',
    essence: 3,
    triggers: [
      {
        event: 'creation',
        oncePerTurn: true,
        cond: 'discardHasCreature',
        effects: [{ t: 'echo', n: 1 }],
        text: 'At your Creation, if your discard pile has a creature card, gain 1 Echo.',
      },
    ],
    rarity: 'uncommon',
    text: 'At your Creation, if your discard pile has a creature card, gain 1 Echo.',
    flavor: 'Every name it holds is a debt the future has already agreed to pay.',
  },

  // ---- Flame + Astral — Calculated Warfare (burn with precision) ----
  {
    id: 'HYB-M02',
    name: 'Mirrored Volley',
    type: 'miracle',
    domain: 'flame',
    secondaryDomain: 'astral',
    subtypes: ['Miracle'],
    expansion: 'core',
    essence: 2,
    effects: [
      { t: 'damage', n: 2, target: { kind: 'chosen-creature-or-sovereign' } },
      { t: 'scry', n: 1 },
    ],
    rarity: 'uncommon',
    text: 'Deal 2 damage to target creature or Sovereign. Foresee 1.',
    flavor: 'Aim with one eye, calculate with the other.',
  },

  // ---- Radiant + Astral — Absolute Order (denial plus doctrine) ----
  {
    id: 'HYB-I01',
    name: 'Conclave Verdict',
    type: 'intervention',
    domain: 'radiant',
    secondaryDomain: 'astral',
    subtypes: ['Intervention'],
    expansion: 'core',
    essence: 3,
    effects: [
      { t: 'counter' },
      { t: 'heal', n: 2, who: 'self' },
    ],
    counterRestriction: 'any',
    rarity: 'uncommon',
    text: 'Counter target spell on the stack. You heal 2.',
    flavor: 'Overruled — with all the warmth of a closed gate.',
  },

  // ---- Flame + Wilds — Stalking Predators (the hunt rewards the pack) ----
  {
    id: 'HYB-C04',
    name: 'Direclaw Alpha',
    type: 'creature',
    domain: 'flame',
    secondaryDomain: 'wilds',
    subtypes: ['Beast'],
    expansion: 'core',
    essence: 4,
    atk: 3,
    hp: 4,
    keywords: [{ id: 'challenge' }],
    static: { atk: 1, subtypes: ['Beast'], text: 'Your other Beasts get +1 Attack.' },
    rarity: 'rare',
    text: 'Challenge. Your other Beasts get +1 Attack.',
    flavor: 'It does not chase. It selects, and the pack closes the mathematics.',
  },

  // ---- Flame + Radiant — Crusade of Fire (oath-forged aggression) ----
  {
    id: 'HYB-C05',
    name: 'Dawnfire Crusader',
    type: 'creature',
    domain: 'radiant',
    secondaryDomain: 'flame',
    subtypes: ['Mortal', 'Knight'],
    expansion: 'core',
    essence: 3,
    atk: 3,
    hp: 3,
    keywords: [{ id: 'vigilance' }],
    triggers: [
      {
        event: 'attacked',
        effects: [{ t: 'buff', atk: 1, target: { kind: 'self' }, dur: 'dawn' }],
        text: 'When this creature attacks, it gets +1 Attack until Dawn.',
      },
    ],
    rarity: 'uncommon',
    text: 'Vigilance. When this creature attacks, it gets +1 Attack until Dawn.',
    flavor: 'The lamp is a standard. The standard is on fire.',
  },
  {
    id: 'HYB-M04',
    name: 'Oathfire Charge',
    type: 'miracle',
    domain: 'flame',
    secondaryDomain: 'radiant',
    subtypes: ['Miracle'],
    expansion: 'core',
    essence: 3,
    effects: [
      { t: 'buffOwn', atk: 1, hp: 1, grantKw: [{ id: 'firstStrike' }], dur: 'dawn' },
    ],
    rarity: 'uncommon',
    text: 'Your creatures get +1/+1 and gain First Strike until Dawn.',
    flavor: 'Sworn at dawn, delivered by noon.',
  },

  // ---- Wilds + Astral — Communion (spells that take root) ----
  {
    id: 'HYB-C06',
    name: 'Starsong Druid',
    type: 'creature',
    domain: 'wilds',
    secondaryDomain: 'astral',
    subtypes: ['Mortal', 'Druid'],
    expansion: 'core',
    essence: 3,
    atk: 3,
    hp: 3,
    triggers: [
      {
        event: 'miracleCast',
        effects: [{ t: 'token', n: 1, atk: 1, hp: 1, subtypes: ['Spirit'], name: 'Spirit', token: 'TKN-SPIRIT' }],
        text: 'Whenever you cast a Miracle, create a 1/1 Spirit creature.',
      },
    ],
    rarity: 'uncommon',
    text: 'Whenever you cast a Miracle, create a 1/1 Spirit creature.',
    flavor: 'Each verse lands, germinates, and stands up.',
  },

  // ---- Wilds + Umbral — Rot and Renewal (death becomes growth) ----
  {
    id: 'HYB-M03',
    name: 'Compost the Fallen',
    type: 'miracle',
    domain: 'wilds',
    secondaryDomain: 'umbral',
    subtypes: ['Miracle'],
    expansion: 'core',
    essence: 4,
    effects: [
      { t: 'sacrifice', target: { kind: 'chosen-creature-own' } },
      { t: 'buffOwn', atk: 1, hp: 1, dur: 'perm' },
    ],
    rarity: 'uncommon',
    text: 'Sacrifice a creature you control: your other creatures get +1/+1 permanently.',
    flavor: 'The Court signs the death; the forest files it as fertilizer.',
  },

  // ---- Radiant + Umbral — Last Rites (the martyr is a contract) ----
  {
    id: 'HYB-C07',
    name: 'Funeral Knight',
    type: 'creature',
    domain: 'radiant',
    secondaryDomain: 'umbral',
    subtypes: ['Mortal', 'Knight', 'Spirit'],
    expansion: 'core',
    essence: 3,
    atk: 2,
    hp: 4,
    keywords: [{ id: 'guard' }],
    triggers: [
      {
        event: 'died',
        effects: [
          { t: 'heal', n: 3, who: 'self' },
          { t: 'echo', n: 1 },
        ],
        text: 'When this creature is destroyed, you heal 3 and gain 1 Echo.',
      },
    ],
    rarity: 'uncommon',
    text: 'Guard. When this creature is destroyed, you heal 3 and gain 1 Echo.',
    flavor: 'He was buried standing, facing the enemy, invoice in hand.',
  },
];
