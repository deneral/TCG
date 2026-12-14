import type { SovereignDef } from '../types';

// ============================================================
// The five Sovereigns of the Shattered Realms (core set).
// Sovereigns are pure data: passives listen for generic events and
// resolve shared Effects; Ascendant Powers are shared Effect lists
// resolved by the engine's generic power resolver. Adding a Sovereign
// = adding an entry here (+ test expectations); the engine, testing
// and simulation infrastructure discover it automatically.
//
// Migrated sovereigns (aureth / sylvara / morvath) preserve the exact
// behavior of the original gods — only terminology changed.
// ============================================================

export const SOVEREIGNS: SovereignDef[] = [
  {
    id: 'aureth',
    name: 'Aureth, the Ashen Crown',
    title: 'Sovereign of the Dominion of Flame',
    domain: 'flame',
    health: 27,
    passive: {
      id: 'aureth-bloodshed',
      name: 'Bloodshed',
      text: 'The first time each turn one of your creatures destroys an opposing creature in combat, that creature gets +1 Attack until Dawn.',
      event: 'ownCombatKill',
      oncePerTurn: true,
      effects: [{ t: 'buff', atk: 1, target: { kind: 'event' }, dur: 'dawn' }],
    },
    power: {
      name: 'Wrath of the Ashen Crown',
      echoCost: 4,
      text: 'Pay 4 Echoes: your creatures get +2 Attack until Dawn.',
      effects: [{ t: 'buffOwn', atk: 2, dur: 'dawn' }],
    },
    flavor: 'Steel answers steel. Everything else is negotiation.',
  },
  {
    id: 'sylvara',
    name: 'Sylvara, the Evergrowing',
    title: 'Sovereign of the Wilds of the Eternal',
    domain: 'wilds',
    health: 27,
    passive: {
      id: 'sylvara-growth',
      name: 'Eternal Growth',
      text: 'The first time each turn you summon a creature costing 3 or more Essence, it gets +1 Health.',
      event: 'ownSummon',
      oncePerTurn: true,
      cond: { minEssenceCost: 3 },
      effects: [{ t: 'buff', hp: 1, target: { kind: 'event' }, dur: 'perm' }],
    },
    power: {
      name: 'Verdant Awakening',
      echoCost: 4,
      text: 'Pay 4 Echoes: create two 1/1 Spirit creatures with no abilities.',
      effects: [{ t: 'token', n: 2, atk: 1, hp: 1, subtypes: ['Spirit'], name: 'Spirit', token: 'TKN-SPIRIT' }],
    },
    flavor: 'What is planted in patience is harvested in wrath.',
  },
  {
    id: 'morvath',
    name: 'Morvath, the Last Silence',
    title: 'Sovereign of the Umbral Court',
    domain: 'umbral',
    health: 27,
    passive: {
      id: 'morvath-remembrance',
      name: 'Endless Remembrance',
      text: 'The first time each turn one of your creatures is destroyed, you may pay 1 Essence to draw a card, then discard a card.',
      event: 'ownCreatureDied',
      oncePerTurn: true,
      costEssence: 1,
      effects: [
        { t: 'draw', n: 1, who: 'self' },
        { t: 'discardWorst', n: 1 },
      ],
    },
    power: {
      name: 'Beyond the Veil',
      echoCost: 4,
      text: 'Pay 4 Echoes: return a creature costing 2 or less Essence from your discard pile to your hand.',
      effects: [{ t: 'returnFromDiscard', to: 'hand', maxEssence: 2, pick: 'auto-best' }],
    },
    flavor: 'Every end is a ledger. I have read them all.',
  },
  {
    id: 'zephyrion',
    name: 'Zephyrion, the Starbound Sage',
    title: 'Sovereign of the Astral Conclave',
    domain: 'astral',
    health: 27,
    passive: {
      id: 'zephyrion-attunement',
      name: 'Astral Attunement',
      text: 'The first time each turn you cast a Miracle, gain 1 Echo.',
      event: 'miracleCast',
      oncePerTurn: true,
      effects: [{ t: 'echo', n: 1 }],
    },
    power: {
      name: "Conclave's Insight",
      echoCost: 4,
      text: 'Pay 4 Echoes: draw 2 cards, then gain 1 Echo.',
      effects: [
        { t: 'draw', n: 2, who: 'self' },
        { t: 'echo', n: 1 },
      ],
    },
    flavor: 'I have read the sky until the sky started reading back.',
  },
  {
    id: 'luminara',
    name: 'Luminara, the Dawnkeeper',
    title: 'Sovereign of the Radiant Order',
    domain: 'radiant',
    health: 27,
    passive: {
      id: 'luminara-vigil',
      name: 'Steadfast Vigil',
      text: 'At your Creation, if you control 3 or more creatures, heal 2.',
      event: 'creation',
      oncePerTurn: true,
      cond: { control3Creatures: true },
      effects: [{ t: 'heal', n: 2, who: 'self' }],
    },
    power: {
      name: 'Radiant Bastion',
      echoCost: 4,
      text: 'Pay 4 Echoes: heal 4 Health, and your creatures get +0/+2 until Dawn.',
      effects: [
        { t: 'heal', n: 4, who: 'self' },
        { t: 'buffOwn', hp: 2, dur: 'dawn' },
      ],
    },
    flavor: 'The dawn returns every single morning. So do we.',
  },
];

export const SOVEREIGN_MAP: Record<string, SovereignDef> = Object.fromEntries(
  SOVEREIGNS.map((sv) => [sv.id, sv]),
);
