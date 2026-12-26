import type { CardDef } from '../types';
import { cardFactory, K, T, countdown } from './util';

// ============================================================
// THE EMBER DOMINION — 40 cards (The Five Realms core set)
// Identity: aggression. Low-cost creatures, Haste, First Strike,
// direct damage, attack bonuses, damage-based removal.
// Forbidden: counterInterventions, ramp, healing, graveyard
// recursion, unrestricted creature destruction.
// 22 creatures / 4 temples / 10 interventions / 4 rites.
// ============================================================

const { C, T: TP, S, R } = cardFactory('ember');

export const EMBER_CARDS: CardDef[] = [
  // ---------- Creatures (22) ----------
  C('EMB-C001', 'Warfront Recruit', 1, 1, 2, 'common', '', { subtypes: ['Mortal', 'Soldier'] }),
  C('EMB-C002', 'Ashen Footman', 1, 1, 1, 'common', 'Haste.', { subtypes: ['Mortal', 'Soldier'], kw: [K.haste()] }),
  C('EMB-C003', 'Vanguard Skirmisher', 2, 2, 2, 'uncommon', 'Haste.', { subtypes: ['Mortal', 'Soldier'], kw: [K.haste()] }),
  C('EMB-C004', 'Dawnblade Duelist', 2, 2, 2, 'common', 'First Strike.', { subtypes: ['Mortal', 'Soldier'], kw: [K.firstStrike()] }),
  C('EMB-C005', 'Ashen Herald', 2, 2, 2, 'common', 'When this creature is destroyed, deal 1 damage to the opposing Champion.', {
    subtypes: ['Mortal'],
    triggers: [{ event: 'died', effects: [{ t: 'damageChampion', n: 1, who: 'opp' }], text: 'When this creature is destroyed, deal 1 damage to the opposing Champion.' }],
  }),
  C('EMB-C006', 'Flamecrest Archer', 2, 2, 1, 'common', 'When summoned, deal 1 damage to the opposing Champion.', {
    subtypes: ['Mortal', 'Soldier'],
    triggers: [{ event: 'summoned', effects: [{ t: 'damageChampion', n: 1, who: 'opp' }], text: 'When summoned, deal 1 damage to the opposing Champion.' }],
  }),
  C('EMB-C007', 'Scoria Brute', 3, 3, 2, 'common', 'Haste.', { subtypes: ['Beast'], kw: [K.haste()] }),
  C('EMB-C008', 'Redmane Raider', 3, 3, 3, 'common', 'Cannot block.', { subtypes: ['Mortal', 'Soldier'], kw: [K.cannotBlock()] }),
  C('EMB-C009', 'Warshriek Harrier', 3, 2, 3, 'uncommon', 'Flying.', { subtypes: ['Beast'], kw: [K.flying()] }),
  C('EMB-C010', 'Ember Martyr', 3, 3, 3, 'uncommon', 'When this creature is destroyed, deal 2 damage to the opposing Champion.', {
    subtypes: ['Mortal'],
    triggers: [{ event: 'died', effects: [{ t: 'damageChampion', n: 2, who: 'opp' }], text: 'When this creature is destroyed, deal 2 damage to the opposing Champion.' }],
  }),
  C('EMB-C011', 'Pyreborn Berserker', 3, 3, 2, 'uncommon', 'When another creature you control is destroyed, this creature gets +1/+1 permanently.', {
    subtypes: ['Mortal', 'Berserker'],
    triggers: [{ event: 'allyDied', effects: [{ t: 'buff', atk: 1, hp: 1, target: T.self(), dur: 'perm' }], text: 'When another creature you control is destroyed, this creature gets +1/+1 permanently.' }],
  }),
  C('EMB-C012', 'Slagforged Raider', 3, 3, 3, 'common', 'Haste.', { subtypes: ['Construct'], kw: [K.haste()] }),
  C('EMB-C013', 'Molten Berserker', 4, 4, 2, 'uncommon', 'First Strike.', { subtypes: ['Mortal', 'Berserker'], kw: [K.firstStrike()] }),
  C('EMB-C014', 'Cinderstorm Drake', 4, 3, 3, 'uncommon', 'Flying. Haste.', { subtypes: ['Dragon'], kw: [K.flying(), K.haste()] }),
  C('EMB-C015', 'Cinderpelt Ravager', 4, 4, 4, 'common', 'Trample.', { subtypes: ['Beast'], kw: [K.trample()] }),
  C('EMB-C016', 'Bloodbound Colossus', 5, 4, 5, 'rare', 'Trample. When this creature destroys another creature in combat, deal 2 damage to the opposing Champion.', {
    subtypes: ['Construct'],
    kw: [K.trample()],
    triggers: [{ event: 'combatKill', effects: [{ t: 'damageChampion', n: 2, who: 'opp' }], text: 'When this creature destroys another creature in combat, deal 2 damage to the opposing Champion.' }],
  }),
  C('EMB-C017', 'Furnace Warlord', 5, 4, 4, 'rare', 'Trample. When this creature attacks, your other creatures get +1 Attack until Dusk.', {
    subtypes: ['Mortal', 'Soldier'],
    kw: [K.trample()],
    triggers: [{ event: 'attacked', effects: [{ t: 'buffOwn', atk: 1, dur: 'dusk', excludeEvent: true }], text: 'When this creature attacks, your other creatures get +1 Attack until Dusk.' }],
  }),
  C('EMB-C018', 'Blazeborn Champion', 6, 5, 4, 'uncommon', 'Haste. When summoned, deal 2 damage to the opposing Champion.', {
    subtypes: ['Mortal', 'Champion'],
    kw: [K.haste()],
    triggers: [{ event: 'summoned', effects: [{ t: 'damageChampion', n: 2, who: 'opp' }], text: 'When summoned, deal 2 damage to the opposing Champion.' }],
  }),
  C('EMB-C019', 'Warlord of the Crimson Host', 6, 5, 5, 'rare', 'Haste. When this creature attacks, your other creatures get +1 Attack until Dusk.', {
    subtypes: ['Mortal', 'Champion'],
    kw: [K.haste()],
    triggers: [{ event: 'attacked', effects: [{ t: 'buffOwn', atk: 1, dur: 'dusk' }], text: 'When this creature attacks, your other creatures get +1 Attack until Dusk.' }],
  }),
  C('EMB-C020', 'Dragon of the Ashen Peaks', 7, 6, 5, 'rare', 'Flying. Haste.', { subtypes: ['Dragon'], kw: [K.flying(), K.haste()] }),
  C('EMB-C021', 'Koreth, Avatar of War', 8, 8, 8, 'rare', 'Trample. Vigilance. When summoned, deal 3 damage to the opposing Champion. Ashen Onslaught — 2 Essence, once per turn: deal 1 damage to the opposing Champion.', {
    subtypes: ['Avatar', 'Champion'],
    legendary: true,
    kw: [K.trample(), K.vigilance()],
    triggers: [{ event: 'summoned', effects: [{ t: 'damageChampion', n: 3, who: 'opp' }], text: 'When summoned, deal 3 damage to the opposing Champion.' }],
    activated: [{
      name: 'Ashen Onslaught',
      essence: 2,
      oncePerTurn: true,
      timing: 'any',
      effects: [{ t: 'damageChampion', n: 1, who: 'opp' }],
      text: '2 Essence, once per turn: deal 1 damage to the opposing Champion.',
    }],
  }),
  C('EMB-C022', 'Worldfire Dragon', 8, 7, 6, 'rare', 'Flying. When summoned, deal 2 damage to each opposing Creature.', {
    subtypes: ['Dragon'],
    kw: [K.flying()],
    triggers: [{ event: 'summoned', effects: [{ t: 'damageAllCreatures', n: 2, who: 'opp' }], text: 'When summoned, deal 2 damage to each opposing Creature.' }],
  }),

  // ---------- Temples (4) ----------
  TP('EMB-T001', 'Pit of Reckoning', 2, 'uncommon', 'When a creature you control destroys a creature in combat, deal 2 damage to the opposing Champion.', {
    subtypes: ['Arena'],
    triggers: [{ event: 'anyCombatKill', effects: [{ t: 'damageChampion', n: 2, who: 'opp' }], text: 'When a creature you control destroys a creature in combat, deal 2 damage to the opposing Champion.' }],
  }),
  TP('EMB-T002', 'Ashen Barracks', 3, 'uncommon', 'Your Creatures with Haste get +1 Attack.', {
    subtypes: ['Keep'],
    static: { atk: 1, hasKw: ['haste'], text: 'Your Creatures with Haste get +1 Attack.' },
  }),
  TP('EMB-T003', 'Arena of Endless War', 4, 'rare', 'Your creatures have Haste.', {
    subtypes: ['Arena'],
    static: { grantKw: [K.haste()], text: 'Your creatures have Haste.' },
  }),
  TP('EMB-T004', 'Fortress of the Red Sun', 5, 'rare', 'Whenever one of your creatures attacks, it gets +1 Attack until Dusk.', {
    subtypes: ['Fortress'],
    triggers: [{ event: 'attacked', effects: [{ t: 'buff', atk: 1, target: T.event(), dur: 'dusk' }], text: 'Whenever one of your creatures attacks, it gets +1 Attack until Dusk.' }],
  }),

  // ---------- Interventions (10) ----------
  S('EMB-S001', 'Flameburst', 1, 'common', 'Deal 1 damage to target creature or Champion.', {
    effects: [{ t: 'damage', n: 1, target: T.creatureOrChampion() }],
  }),
  S('EMB-S002', 'Duelist\u2019s Edge', 2, 'common', 'Target creature gets +2 Attack and gains First Strike until Dusk.', {
    effects: [
      { t: 'buff', atk: 2, target: T.anyCreature(), dur: 'dusk' },
      { t: 'grantKw', kw: [K.firstStrike()], target: T.anyCreature(), dur: 'dusk' },
    ],
  }),
  S('EMB-S003', 'Last Ember', 2, 'common', 'Target creature gets +3 Attack until Dusk.', {
    effects: [{ t: 'buff', atk: 3, target: T.anyCreature(), dur: 'dusk' }],
  }),
  S('EMB-S004', 'Ashen Retribution', 2, 'uncommon', 'Deal 2 damage to target creature or Champion. If it is a creature, it cannot block until Dusk.', {
    effects: [
      { t: 'damage', n: 2, target: T.creatureOrChampion() },
      { t: 'grantKw', kw: [K.cannotBlock()], target: T.anyCreature(), dur: 'dusk' },
    ],
  }),
  S('EMB-S005', 'Cinder Storm', 3, 'common', 'Deal 1 damage to all creatures.', {
    effects: [{ t: 'damageAllCreatures', n: 1, who: 'all' }],
  }),
  S('EMB-S006', 'Piercing Inferno', 3, 'common', 'Deal 4 damage to target creature.', {
    effects: [{ t: 'damage', n: 4, target: T.anyCreature() }],
  }),
  S('EMB-S007', 'Dragon\u2019s Breath', 3, 'uncommon', 'Deal 2 damage to target creature and 2 damage to the opposing Champion.', {
    effects: [
      { t: 'damage', n: 2, target: T.anyCreature() },
      { t: 'damageChampion', n: 2, who: 'opp' },
    ],
  }),
  S('EMB-S008', 'Volcanic Rupture', 4, 'uncommon', 'Deal 3 damage to each attacking creature.', {
    effects: [{ t: 'damageAttackers', n: 3, who: 'opp' }],
  }),
  S('EMB-S009', 'Unrelenting Assault', 5, 'uncommon', 'Your creatures get +2 Attack until Dusk.', {
    effects: [{ t: 'buffOwn', atk: 2, dur: 'dusk' }],
  }),
  S('EMB-S010', 'Ashfall Salvo', 4, 'rare', 'Deal 2 damage to each opposing creature and 3 damage to the opposing Champion.', {
    effects: [
      { t: 'damageAllCreatures', n: 2, who: 'opp' },
      { t: 'damageChampion', n: 3, who: 'opp' },
    ],
  }),

  // ---------- Rites (4) ----------
  R('EMB-R001', 'Blood Pact Sigil', 2, 'uncommon', 'When a creature you control destroys a creature in combat, sacrifice this and deal 2 damage to the opposing Champion.', {
    subtypes: ['Sigil'],
    triggers: [{ event: 'anyCombatKill', effects: [{ t: 'damageChampion', n: 2, who: 'opp' }, { t: 'sacrifice', target: T.self() }], text: 'When a creature you control destroys a creature in combat, sacrifice this and deal 2 damage to the opposing Champion.' }],
    rite: { model: 'condition', counters: 0, finalText: 'sacrificed after the pact is fulfilled' },
  }),
  R('EMB-R002', 'Oath of Ruin', 3, 'uncommon', 'Dawn countdown 3. When the last counter is removed, your creatures get +1 Attack permanently.', {
    subtypes: ['Oath'],
    rite: countdown('dawn', 3, [{ t: 'buffOwn', atk: 1, dur: 'perm' }], 'your creatures get +1 Attack permanently'),
  }),
  R('EMB-R003', 'Siege of Cinders', 3, 'rare', 'Dawn countdown 2. When the last counter is removed, deal 5 damage to the opposing Champion.', {
    subtypes: ['Siege'],
    rite: countdown('dawn', 2, [{ t: 'damageChampion', n: 5, who: 'opp' }], 'deal 5 damage to the opposing Champion'),
  }),
  R('EMB-R004', 'The Final Inferno', 6, 'rare', 'Dusk countdown 2. When the last counter is removed, deal 3 damage to each opposing Creature and 4 damage to the opposing Champion.', {
    subtypes: ['Oath'],
    rite: countdown('dusk', 2, [
      { t: 'damageAllCreatures', n: 3, who: 'opp' },
      { t: 'damageChampion', n: 4, who: 'opp' },
    ], 'deal 3 damage to each opposing Creature and 4 damage to the opposing Champion'),
  }),
];
