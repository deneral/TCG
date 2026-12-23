import type { SovereignDef } from '../types';

// ============================================================
// The five Sovereigns of the Shattered Realms (core set).
// Sovereigns are pure data: passives listen for generic events and
// resolve shared Effects; Ascendant Powers are shared Effect lists
// resolved by the engine's generic power resolver. Adding a Sovereign
// = adding an entry here (+ test expectations); the engine, testing
// and simulation infrastructure discover it automatically.
//
// 2026 identity rework (see docs/SOVEREIGN_DESIGN.md):
// - Aureth: Bloodshed now grows the killer permanently; the Wrath is
//   the closing burn (reach over Guard walls) instead of a team attack
//   buff that duplicated eight domain cards.
// - Sylvara: Eternal Growth is +1/+1 (the growth theme made literal);
//   the Verdant Awakening is the Overrun alpha strike.
// - Morvath: the Toll pays on any death (sacrifices included); Beyond
//   the Veil returns to the battlefield — the payoff the sacrifice
//   archetype lacked, answerable by graveyard hate.
// - Zephyrion: passive/power kept (already the healthiest expression
//   of spell-tempo economy); the domain no longer duplicates them.
// - Luminara: the Bastion adds Guard until Dawn — defense as an
//   active decision.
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
      text: 'The first time each turn one of your creatures destroys an opposing creature in combat, that creature gets +1 Attack permanently.',
      event: 'ownCombatKill',
      oncePerTurn: true,
      effects: [{ t: 'buff', atk: 1, target: { kind: 'event' }, dur: 'perm' }],
    },
    power: {
      name: 'Wrath of the Ashen Crown',
      echoCost: 4,
      text: 'Pay 4 Echoes: deal 2 damage to the opposing Sovereign and 2 damage to each opposing creature.',
      effects: [
        { t: 'damageSovereign', n: 2, who: 'opp' },
        { t: 'damageAllCreatures', n: 2, who: 'opp' },
      ],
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
      text: 'The first time each turn you summon a creature costing 5 or more Essence, it gets +1/+1 permanently.',
      event: 'ownSummon',
      oncePerTurn: true,
      cond: { minEssenceCost: 5 },
      effects: [{ t: 'buff', atk: 1, hp: 1, target: { kind: 'event' }, dur: 'perm' }],
    },
    power: {
      name: 'Verdant Awakening',
      echoCost: 4,
      text: 'Pay 4 Echoes: create a 1/1 Spirit creature, then your creatures get +1/+1 and Trample until Dawn.',
      effects: [
        { t: 'token', n: 1, atk: 1, hp: 1, subtypes: ['Spirit'], name: 'Spirit', token: 'TKN-SPIRIT' },
        { t: 'buffOwn', atk: 1, hp: 1, grantKw: [{ id: 'trample' }], dur: 'dawn' },
      ],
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
      id: 'morvath-toll',
      name: 'Toll of the Last Silence',
      text: 'The first time each turn a creature you control is sacrificed or destroyed by your own effect, gain 1 Echo.',
      event: 'ownCreatureDied',
      oncePerTurn: true,
      cond: { selfCaused: true },
      effects: [{ t: 'echo', n: 1 }],
    },
    power: {
      name: 'Beyond the Veil',
      echoCost: 4,
      text: 'Pay 4 Echoes: return a creature costing 6 or less Essence from your discard pile to the battlefield.',
      effects: [{ t: 'returnFromDiscard', to: 'battlefield', maxEssence: 6, pick: 'auto-best' }],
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
      text: 'Pay 4 Echoes: draw 2 cards, then deal 1 damage to each opposing creature.',
      effects: [
        { t: 'draw', n: 2, who: 'self' },
        { t: 'damageAllCreatures', n: 1, who: 'opp' },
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
      name: 'Morning Watch',
      text: 'At your Creation, if you control 3 or more creatures, heal 2 and your creatures get +1 Attack until Dawn.',
      event: 'creation',
      oncePerTurn: true,
      cond: { control3Creatures: true },
      effects: [
        { t: 'heal', n: 2, who: 'self' },
        { t: 'buffOwn', atk: 1, dur: 'dawn' },
      ],
    },
    power: {
      name: 'Radiant Bastion',
      echoCost: 4,
      text: 'Pay 4 Echoes: heal 3 Health, and your creatures get +0/+2 and gain Guard until Dawn.',
      effects: [
        { t: 'heal', n: 3, who: 'self' },
        { t: 'buffOwn', hp: 2, grantKw: [{ id: 'guard' }], dur: 'dawn' },
      ],
    },
    flavor: 'The dawn returns every single morning. So do we.',
  },
];

export const SOVEREIGN_MAP: Record<string, SovereignDef> = Object.fromEntries(
  SOVEREIGNS.map((sv) => [sv.id, sv]),
);
