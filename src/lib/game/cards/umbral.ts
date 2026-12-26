import type { CardDef } from '../types';
import { cardFactory, K, T, countdown } from './util';

// ============================================================
// THE UMBRAL COURT — 40 cards (The Five Realms core set)
// Identity: death. Creature destruction, sacrifice, death triggers,
// graveyard recursion, discard, deathtouch, life drain, attrition.
// Forbidden: counterInterventions, ramp, broad defensive
// protection, efficient creature-wide buffs.
// 21 creatures / 4 temples / 11 interventions / 4 rites.
// ============================================================

const { C, T: TP, S, R } = cardFactory('umbral');

export const UMBRAL_CARDS: CardDef[] = [
  // ---------- Creatures (21) ----------
  C('UMB-C001', 'Grave Sparrow', 1, 1, 1, 'common', 'When this creature is destroyed, draw a card.', {
    subtypes: ['Beast'],
    triggers: [{ event: 'died', effects: [{ t: 'draw', n: 1, who: 'self' }], text: 'When this creature is destroyed, draw a card.' }],
  }),
  C('UMB-C002', 'Crypt Rat', 1, 1, 1, 'common', 'When this creature is destroyed, deal 1 damage to the opposing Champion.', {
    subtypes: ['Beast'],
    triggers: [{ event: 'died', effects: [{ t: 'damageChampion', n: 1, who: 'opp' }], text: 'When this creature is destroyed, deal 1 damage to the opposing Champion.' }],
  }),
  C('UMB-C003', 'Wraithblade Raider', 2, 2, 2, 'common', 'Haste. When this creature is destroyed, deal 1 damage to the opposing Champion.', {
    subtypes: ['Undead', 'Soldier'],
    kw: [K.haste()],
    triggers: [{ event: 'died', effects: [{ t: 'damageChampion', n: 1, who: 'opp' }], text: 'When this creature is destroyed, deal 1 damage to the opposing Champion.' }],
  }),
  C('UMB-C004', 'Hollowblade', 2, 2, 2, 'common', 'Deathtouch.', { subtypes: ['Undead', 'Soldier'], kw: [K.deathtouch()] }),
  C('UMB-C005', 'Bonecaller', 2, 2, 2, 'uncommon', 'When summoned, return a creature costing 1 or less Essence from your Graveyard to your hand.', {
    subtypes: ['Undead', 'Cleric'],
    triggers: [{ event: 'summoned', effects: [{ t: 'returnFromGraveyard', to: 'hand', maxEssence: 1, pick: 'auto-best' }], text: 'When summoned, return a creature costing 1 or less Essence from your Graveyard to your hand.' }],
  }),
  C('UMB-C006', 'Doomsayer', 2, 2, 2, 'uncommon', 'When this creature is destroyed, your opponent discards a card at random.', {
    subtypes: ['Mortal', 'Cleric'],
    triggers: [{ event: 'died', effects: [{ t: 'discardRandom', n: 1, who: 'opp' }], text: 'When this creature is destroyed, your opponent discards a card at random.' }],
  }),
  C('UMB-C007', 'Gravebound Acolyte', 2, 1, 3, 'common', 'When another creature you control dies, heal 1.', {
    subtypes: ['Undead', 'Cleric'],
    triggers: [{ event: 'allyDied', effects: [{ t: 'heal', n: 1, who: 'self' }], text: 'When another creature you control dies, heal 1.' }],
  }),
  C('UMB-C008', 'Carrion Scavenger', 3, 3, 3, 'uncommon', 'When another creature you control is destroyed, this creature gets +1 Attack permanently.', {
    subtypes: ['Undead', 'Beast'],
    triggers: [{ event: 'allyDied', effects: [{ t: 'buff', atk: 1, target: T.self(), dur: 'perm' }], text: 'When another creature you control is destroyed, this creature gets +1 Attack permanently.' }],
  }),
  C('UMB-C009', 'Bloodless Knight', 3, 3, 2, 'common', 'Lifelink.', { subtypes: ['Undead', 'Knight'], kw: [K.lifelink()] }),
  C('UMB-C010', 'Carrion Lord', 4, 3, 4, 'uncommon', 'When another creature dies, this creature gets +1 Attack until Dusk. Once per turn.', {
    subtypes: ['Undead', 'Noble'],
    triggers: [{ event: 'anyCreatureDied', oncePerTurn: true, effects: [{ t: 'buff', atk: 1, target: T.self(), dur: 'dusk' }], text: 'When another creature dies, this creature gets +1 Attack until Dusk. Once per turn.' }],
  }),
  C('UMB-C011', 'Ashborn Reaper', 4, 3, 3, 'uncommon', 'Deathtouch. When this creature is destroyed, return a creature costing 2 or less Essence from your Graveyard to your hand.', {
    subtypes: ['Undead'],
    kw: [K.deathtouch()],
    triggers: [{ event: 'died', effects: [{ t: 'returnFromGraveyard', to: 'hand', maxEssence: 2, pick: 'auto-best' }], text: 'When this creature is destroyed, return a creature costing 2 or less Essence from your Graveyard to your hand.' }],
  }),
  C('UMB-C012', 'Wailing Specter', 4, 3, 3, 'rare', 'Flying. When this creature deals combat damage to the opposing Champion, your opponent discards a card at random.', {
    subtypes: ['Undead', 'Spirit'],
    kw: [K.flying()],
    triggers: [{ event: 'dealtDamageToChampion', effects: [{ t: 'discardRandom', n: 1, who: 'opp' }], text: 'When this creature deals combat damage to the opposing Champion, your opponent discards a card at random.' }],
  }),
  C('UMB-C013', 'Dreadwing', 4, 3, 3, 'common', 'Flying.', { subtypes: ['Undead', 'Beast'], kw: [K.flying()] }),
  C('UMB-C014', 'Undying Legionnaire', 4, 4, 3, 'uncommon', 'When this creature is destroyed, you may pay 2 Essence to return it to your hand.', {
    subtypes: ['Undead', 'Soldier'],
    triggers: [{ event: 'died', costEssence: 2, effects: [{ t: 'selfToHand' }], text: 'When this creature is destroyed, you may pay 2 Essence to return it to your hand.' }],
  }),
  C('UMB-C015', 'Crypt Reaper', 5, 4, 4, 'uncommon', 'When summoned, return a creature costing 2 or less Essence from your Graveyard to your hand.', {
    subtypes: ['Undead'],
    triggers: [{ event: 'summoned', effects: [{ t: 'returnFromGraveyard', to: 'hand', maxEssence: 2, pick: 'auto-best' }], text: 'When summoned, return a creature costing 2 or less Essence from your Graveyard to your hand.' }],
  }),
  C('UMB-C016', 'Blackguard Executioner', 6, 4, 5, 'rare', 'When summoned, destroy a damaged Creature.', {
    subtypes: ['Undead', 'Soldier'],
    triggers: [{ event: 'summoned', effects: [{ t: 'destroy', target: T.damagedCreature() }], text: 'When summoned, destroy a damaged Creature.' }],
  }),
  C('UMB-C017', 'Tomb Colossus', 6, 6, 7, 'rare', 'When summoned, return a creature costing 3 or less Essence from your Graveyard to your hand.', {
    subtypes: ['Undead', 'Construct'],
    triggers: [{ event: 'summoned', effects: [{ t: 'returnFromGraveyard', to: 'hand', maxEssence: 3, pick: 'auto-best' }], text: 'When summoned, return a creature costing 3 or less Essence from your Graveyard to your hand.' }],
  }),
  C('UMB-C018', 'Charnel Wyrm', 6, 6, 6, 'rare', 'When this creature destroys another creature in combat, it gets +2/+2 permanently.', {
    subtypes: ['Undead', 'Dragon'],
    triggers: [{ event: 'combatKill', effects: [{ t: 'buff', atk: 2, hp: 2, target: T.self(), dur: 'perm' }], text: 'When this creature destroys another creature in combat, it gets +2/+2 permanently.' }],
  }),
  C('UMB-C019', 'Lord of the Hollow Throne', 7, 5, 6, 'rare', 'When another creature you control dies, draw a card. Once per turn.', {
    subtypes: ['Undead', 'Noble'],
    triggers: [{ event: 'allyDied', oncePerTurn: true, effects: [{ t: 'draw', n: 1, who: 'self' }], text: 'When another creature you control dies, draw a card. Once per turn.' }],
  }),
  C('UMB-C020', 'Thane of the Last Silence', 7, 7, 7, 'rare', 'When summoned, destroy target creature. Harvest of Silence — 3 Essence, once per turn: the opposing player discards a card at random.', {
    subtypes: ['Undead', 'Noble', 'Champion'],
    legendary: true,
    triggers: [{ event: 'summoned', effects: [{ t: 'destroy', target: T.anyCreature() }], text: 'When summoned, destroy target creature.' }],
    activated: [{
      name: 'Harvest of Silence',
      essence: 3,
      oncePerTurn: true,
      timing: 'dawn',
      effects: [{ t: 'discardRandom', n: 1, who: 'opp' }],
      text: '3 Essence, once per turn: the opposing player discards a card at random.',
    }],
  }),
  C('UMB-C021', 'The Deathless King', 8, 6, 7, 'rare', 'When summoned, destroy target creature.', {
    subtypes: ['Undead', 'Noble', 'Champion'],
    triggers: [{ event: 'summoned', effects: [{ t: 'destroy', target: T.anyCreature() }], text: 'When summoned, destroy target creature.' }],
  }),

  // ---------- Temples (4) ----------
  TP('UMB-T001', 'Catacombs of the Forgotten', 3, 'uncommon', 'Once per turn, when your creature dies, you may pay 1 Essence to draw a card, then discard a card.', {
    subtypes: ['Necropolis'],
    triggers: [{
      event: 'allyDied',
      oncePerTurn: true,
      costEssence: 1,
      effects: [
        { t: 'draw', n: 1, who: 'self' },
        { t: 'discardChoice', n: 1, who: 'self' },
      ],
      text: 'Once per turn, when your creature dies, you may pay 1 Essence to draw a card, then discard a card.',
    }],
  }),
  TP('UMB-T002', 'Bone Altar', 3, 'rare', '1 Essence, exhaust: sacrifice target creature you control, draw a card and heal 1.', {
    subtypes: ['Altar'],
    activated: [{
      name: 'Offering',
      essence: 1,
      exhaust: true,
      timing: 'any',
      target: T.ownCreature(),
      effects: [
        { t: 'sacrifice', target: T.chosen() },
        { t: 'draw', n: 1, who: 'self' },
        { t: 'heal', n: 1, who: 'self' },
      ],
      text: '1 Essence, exhaust: sacrifice target creature you control, draw a card and heal 1.',
    }],
  }),
  TP('UMB-T003', 'Crypt of Echoing Souls', 4, 'rare', 'Once per turn, when your creature is destroyed, draw a card.', {
    subtypes: ['Necropolis'],
    triggers: [{ event: 'allyDied', oncePerTurn: true, effects: [{ t: 'draw', n: 1, who: 'self' }], text: 'Once per turn, when your creature is destroyed, draw a card.' }],
  }),
  TP('UMB-T004', 'Throne of Bones', 5, 'rare', 'Your Creatures get +0/+1. Once per turn, when an opposing creature dies, heal 1.', {
    subtypes: ['Throne'],
    static: { hp: 1, text: 'Your Creatures get +0/+1.' },
    triggers: [{ event: 'enemyCreatureDied', oncePerTurn: true, effects: [{ t: 'heal', n: 1, who: 'self' }], text: 'Once per turn, when an opposing creature dies, heal 1.' }],
  }),

  // ---------- Interventions (11) ----------
  S('UMB-S001', 'Blood Tithe', 1, 'common', 'Sacrifice a creature you control: deal 3 damage to the opposing Champion.', {
    effects: [
      { t: 'sacrifice', target: T.ownCreature() },
      { t: 'damageChampion', n: 3, who: 'opp' },
    ],
  }),
  S('UMB-S002', 'Siphon Vitality', 2, 'common', 'Deal 2 damage to the opposing Champion and heal 2.', {
    effects: [
      { t: 'damageChampion', n: 2, who: 'opp' },
      { t: 'heal', n: 2, who: 'self' },
    ],
  }),
  S('UMB-S003', 'Dark Harvest', 2, 'uncommon', 'Sacrifice a creature you control: draw 2 cards.', {
    effects: [
      { t: 'sacrifice', target: T.ownCreature() },
      { t: 'draw', n: 2, who: 'self' },
    ],
  }),
  S('UMB-S004', 'Sudden Reaping', 2, 'uncommon', 'Destroy target creature that has been dealt damage this turn.', {
    effects: [{ t: 'destroy', target: T.damagedCreature() }],
  }),
  S('UMB-S005', 'Grave\u2019s Grasp', 2, 'common', 'Target creature gets -2 Health until Dusk.', {
    effects: [{ t: 'buff', hp: -2, target: T.anyCreature(), dur: 'dusk' }],
  }),
  S('UMB-S006', 'Withering Curse', 3, 'common', 'Target creature gets -2/-2 until Dusk.', {
    effects: [{ t: 'buff', atk: -2, hp: -2, target: T.anyCreature(), dur: 'dusk' }],
  }),
  S('UMB-S007', 'Blood Offering', 3, 'rare', 'Sacrifice the creature you control with the lowest Attack to destroy target creature costing 3 or less Essence.', {
    castCond: 'needOwnCreature',
    effects: [
      { t: 'sacrifice', target: { kind: 'auto-weakest-own' } },
      { t: 'destroy', target: { kind: 'chosen-creature-opp', maxEssenceCost: 3 } },
    ],
  }),
  S('UMB-S008', 'Hand of Oblivion', 4, 'uncommon', 'Your opponent discards a card at random.', {
    effects: [{ t: 'discardRandom', n: 1, who: 'opp' }],
  }),
  S('UMB-S009', 'Death\u2019s Grasp', 4, 'uncommon', 'Destroy target creature.', {
    effects: [{ t: 'destroy', target: T.anyCreature() }],
  }),
  S('UMB-S010', 'Call Beyond Death', 4, 'rare', 'Return a creature costing 3 or less Essence from your Graveyard to the battlefield.', {
    effects: [{ t: 'returnFromGraveyard', to: 'battlefield', maxEssence: 3, pick: 'auto-best' }],
  }),
  S('UMB-S011', 'Feast of Souls', 5, 'rare', 'Sacrifice a creature you control: draw 3 cards.', {
    effects: [
      { t: 'sacrifice', target: T.ownCreature() },
      { t: 'draw', n: 3, who: 'self' },
    ],
  }),

  // ---------- Rites (4) ----------
  R('UMB-R001', 'The Hollow Pact', 3, 'rare', 'Dawn countdown 2. When the last counter is removed, return two creatures costing 2 or less Essence from your Graveyard to your hand.', {
    subtypes: ['Pact'],
    rite: countdown('dawn', 2, [{ t: 'returnFromGraveyard', to: 'hand', maxEssence: 2, pick: 'auto-best', n: 2 }], 'return two creatures costing 2 or less Essence from your Graveyard to your hand'),
  }),
  R('UMB-R002', 'Rite of the Forgotten', 3, 'uncommon', 'Enters with 2 counters. Once per turn: remove one counter, draw a card, then discard a card at random. Sacrifice when it has no counters.', {
    subtypes: ['Pact'],
    activated: [{
      name: 'Remember',
      essence: 0,
      oncePerTurn: true,
      timing: 'dawn',
      effects: [
        { t: 'removeCounter', n: 1 },
        { t: 'draw', n: 1, who: 'self' },
        { t: 'discardRandom', n: 1, who: 'self' },
      ],
      text: 'Once per turn: remove one counter, draw a card, then discard a card at random.',
    }],
    rite: { model: 'activation', counters: 2, autoSac: true, finalText: 'the last memory is spent' },
  }),
  R('UMB-R003', 'Rite of the Long Night', 4, 'rare', 'Dawn countdown 2. When the last counter is removed, deal 3 damage to all creatures.', {
    subtypes: ['Ceremony'],
    rite: countdown('dawn', 2, [{ t: 'damageAllCreatures', n: 3, who: 'all' }], 'deal 3 damage to all creatures'),
  }),
  R('UMB-R004', 'March of the Dead', 6, 'rare', 'Dusk countdown 2. When the last counter is removed, return three creatures costing 3 or less Essence from your Graveyard to the battlefield.', {
    subtypes: ['Ceremony'],
    rite: countdown('dusk', 2, [{ t: 'returnFromGraveyard', to: 'battlefield', maxEssence: 3, pick: 'auto-best', n: 3 }], 'return three creatures costing 3 or less Essence from your Graveyard to the battlefield'),
  }),
];
