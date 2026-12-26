import type { CardDef, Effect } from '../types';
import { cardFactory, K, T, countdown } from './util';

// ============================================================
// THE VERDANT WILDS — 40 cards (The Five Realms core set)
// Identity: growth. Ramp, tokens, creature swarms, permanent buffs,
// large creatures, Trample, Reach, creature synergies.
// Forbidden: counterInterventions, direct damage, discard,
// unrestricted creature destruction, bounce and exile effects.
// 21 creatures / 4 temples / 11 interventions / 4 rites.
// ============================================================

const { C, T: TP, S, R } = cardFactory('verdant');

const spiritToken: Effect = { t: 'token', n: 1, atk: 1, hp: 1, subtypes: ['Spirit'], name: 'Spirit', token: 'TKN-SPIRIT' };

export const VERDANT_CARDS: CardDef[] = [
  // ---------- Creatures (21) ----------
  C('VRD-C001', 'Rootling', 1, 1, 2, 'common', '', { subtypes: ['Plant'] }),
  C('VRD-C002', 'Sunpetal Faerie', 1, 1, 1, 'common', 'Flying.', { subtypes: ['Spirit'], kw: [K.flying()] }),
  C('VRD-C003', 'Whispering Dryad', 2, 2, 3, 'uncommon', 'When summoned, create a 1/1 Spirit creature.', {
    subtypes: ['Plant', 'Druid'],
    triggers: [{ event: 'summoned', effects: [{ ...spiritToken }], text: 'When summoned, create a 1/1 Spirit creature.' }],
  }),
  C('VRD-C004', 'Wildseed Nurturer', 2, 2, 2, 'uncommon', 'When you summon another creature, that creature gets +1 Health permanently.', {
    subtypes: ['Mortal', 'Druid'],
    triggers: [{ event: 'allySummoned', effects: [{ t: 'buff', hp: 1, target: T.event(), dur: 'perm' }], text: 'When you summon another creature, that creature gets +1 Health permanently.' }],
  }),
  C('VRD-C005', 'Elderbark Druid', 2, 1, 3, 'common', 'When summoned, gain 1 temporary Essence.', {
    subtypes: ['Plant', 'Druid'],
    triggers: [{ event: 'summoned', effects: [{ t: 'essence', n: 1, temp: true }], text: 'When summoned, gain 1 temporary Essence.' }],
  }),
  C('VRD-C006', 'Wildwood Tracker', 2, 2, 2, 'common', 'Reach.', { subtypes: ['Mortal', 'Ranger'], kw: [K.reach()] }),
  C('VRD-C007', 'Mossborn Elk', 2, 3, 2, 'common', '', { subtypes: ['Beast'] }),
  C('VRD-C008', 'Grove Shepherd', 3, 2, 3, 'common', 'When summoned, create a 1/1 Spirit creature and gain 1 temporary Essence.', {
    subtypes: ['Mortal', 'Druid'],
    triggers: [{ event: 'summoned', effects: [{ ...spiritToken }, { t: 'essence', n: 1, temp: true }], text: 'When summoned, create a 1/1 Spirit creature and gain 1 temporary Essence.' }],
  }),
  C('VRD-C009', 'Briarback Bear', 3, 3, 3, 'common', '', { subtypes: ['Beast'] }),
  C('VRD-C010', 'Grove Nymph', 3, 1, 4, 'common', 'At your Dawn, gain 1 temporary Essence.', {
    subtypes: ['Spirit'],
    triggers: [{ event: 'dawn', effects: [{ t: 'essence', n: 1, temp: true }], text: 'At your Dawn, gain 1 temporary Essence.' }],
  }),
  C('VRD-C011', 'Ironroot Guardian', 4, 3, 5, 'common', 'Guard.', { subtypes: ['Plant'], kw: [K.guard()] }),
  C('VRD-C012', 'Spore Colonist', 4, 2, 2, 'uncommon', 'When summoned, create two 1/1 Spirit creatures.', {
    subtypes: ['Plant'],
    triggers: [{ event: 'summoned', effects: [{ t: 'token', n: 2, atk: 1, hp: 1, subtypes: ['Spirit'], name: 'Spirit', token: 'TKN-SPIRIT' }], text: 'When summoned, create two 1/1 Spirit creatures.' }],
  }),
  C('VRD-C013', 'Thornback Matriarch', 4, 3, 4, 'rare', 'At your Dawn, if you control three or more creatures, create a 1/1 Spirit creature.', {
    subtypes: ['Beast'],
    triggers: [{ event: 'dawn', cond: 'control3Creatures', effects: [{ ...spiritToken }], text: 'At your Dawn, if you control three or more creatures, create a 1/1 Spirit creature.' }],
  }),
  C('VRD-C014', 'Thornmane Alpha', 4, 4, 3, 'uncommon', 'Your other Beasts get +1 Attack.', {
    subtypes: ['Beast'],
    static: { atk: 1, subtypes: ['Beast'], text: 'Your other Beasts get +1 Attack.' },
  }),
  C('VRD-C015', 'Ancient Forest Titan', 6, 5, 6, 'uncommon', 'Trample.', { subtypes: ['Plant', 'Titan'], kw: [K.trample()] }),
  C('VRD-C016', 'Stampede Herald', 5, 4, 4, 'rare', 'When you declare an attack with two or more creatures, your creatures get +1 Attack until Dusk.', {
    subtypes: ['Beast'],
    triggers: [{ event: 'attackDeclared2', effects: [{ t: 'buffOwn', atk: 1, dur: 'dusk' }], text: 'When you declare an attack with two or more creatures, your creatures get +1 Attack until Dusk.' }],
  }),
  C('VRD-C017', 'Alpha of the Wild Pack', 5, 4, 5, 'rare', 'Your other Beasts get +1/+1.', {
    subtypes: ['Beast'],
    static: { atk: 1, hp: 1, subtypes: ['Beast'], text: 'Your other Beasts get +1/+1.' },
  }),
  C('VRD-C018', 'Elder Treant', 7, 6, 8, 'rare', 'Guard. Reach.', { subtypes: ['Plant', 'Titan'], kw: [K.guard(), K.reach()] }),
  C('VRD-C019', 'Emerald Behemoth', 7, 6, 8, 'uncommon', 'Trample. Reach.', { subtypes: ['Beast', 'Titan'], kw: [K.trample(), K.reach()] }),
  C('VRD-C020', 'Ylva, Avatar of the Wild', 7, 7, 7, 'rare', 'Vigilance. When summoned, create two 1/1 Spirit creatures. Call of the Wild — 3 Essence, once per turn: create a 1/1 Spirit creature.', {
    subtypes: ['Beast', 'Avatar', 'Champion'],
    legendary: true,
    kw: [K.vigilance()],
    triggers: [{ event: 'summoned', effects: [{ t: 'token', n: 2, atk: 1, hp: 1, subtypes: ['Spirit'], name: 'Spirit', token: 'TKN-SPIRIT' }], text: 'When summoned, create two 1/1 Spirit creatures.' }],
    activated: [{
      name: 'Call of the Wild',
      essence: 3,
      oncePerTurn: true,
      timing: 'any',
      effects: [{ ...spiritToken }],
      text: '3 Essence, once per turn: create a 1/1 Spirit creature.',
    }],
  }),
  C('VRD-C021', 'Heart of the Wildwood', 8, 7, 8, 'rare', 'Trample. When summoned, create two 2/2 Beasts.', {
    subtypes: ['Plant', 'Titan'],
    kw: [K.trample()],
    triggers: [{ event: 'summoned', effects: [{ t: 'token', n: 2, atk: 2, hp: 2, subtypes: ['Beast'], name: 'Beast', token: 'TKN-AMBUSH' }], text: 'When summoned, create two 2/2 Beasts.' }],
  }),

  // ---------- Temples (4) ----------
  TP('VRD-T001', 'Elderwood Sanctuary', 3, 'uncommon', 'Your Creatures get +0/+1.', {
    subtypes: ['Grove'],
    static: { hp: 1, text: 'Your Creatures get +0/+1.' },
  }),
  TP('VRD-T002', 'Heart of the Ancient Forest', 4, 'rare', 'Once per turn, when you summon a creature, you may pay 1 Essence to give it +1 Health permanently.', {
    subtypes: ['Grove'],
    triggers: [{
      event: 'allySummoned',
      oncePerTurn: true,
      costEssence: 1,
      effects: [{ t: 'buff', hp: 1, target: T.event(), dur: 'perm' }],
      text: 'Once per turn, when you summon a creature, you may pay 1 Essence to give it +1 Health permanently.',
    }],
  }),
  TP('VRD-T003', 'Greatroot Enclave', 5, 'rare', 'Once per turn, when you summon a Creature costing 4 or more, create a 1/1 Spirit creature.', {
    subtypes: ['Grove'],
    triggers: [{
      event: 'allySummoned',
      oncePerTurn: true,
      cond: 'summonedCost4',
      effects: [{ ...spiritToken }],
      text: 'Once per turn, when you summon a Creature costing 4 or more, create a 1/1 Spirit creature.',
    }],
  }),
  TP('VRD-T004', 'Worldtree Sanctuary', 7, 'rare', 'Your creatures have +1/+1. At your Dawn, gain 1 temporary Essence.', {
    subtypes: ['Grove'],
    static: { atk: 1, hp: 1, text: 'Your creatures have +1/+1.' },
    triggers: [{ event: 'dawn', effects: [{ t: 'essence', n: 1, temp: true }], text: 'At your Dawn, gain 1 temporary Essence.' }],
  }),

  // ---------- Interventions (11) ----------
  S('VRD-S001', 'Nature\u2019s Ward', 1, 'common', 'Target creature gets +2 Health until Dusk.', {
    effects: [{ t: 'buff', hp: 2, target: T.anyCreature(), dur: 'dusk' }],
  }),
  S('VRD-S002', 'Bloomburst', 2, 'common', 'Create two 1/1 Spirit creatures.', {
    effects: [{ t: 'token', n: 2, atk: 1, hp: 1, subtypes: ['Spirit'], name: 'Spirit', token: 'TKN-SPIRIT' }],
  }),
  S('VRD-S003', 'Overgrowth', 2, 'common', 'Target creature gets +4 Health permanently.', {
    effects: [{ t: 'buff', hp: 4, target: T.anyCreature(), dur: 'perm' }],
  }),
  S('VRD-S004', 'Bramble Snare', 2, 'uncommon', 'Target attacking creature gets -3 Attack until Dusk.', {
    effects: [{ t: 'buff', atk: -3, target: T.attacker(), dur: 'dusk' }],
  }),
  S('VRD-S005', 'Snapping Vines', 2, 'uncommon', 'Destroy target attacking creature with Essence cost 3 or less.', {
    effects: [{ t: 'destroy', target: { kind: 'chosen-attacker', maxEssenceCost: 3 } }],
  }),
  S('VRD-S006', 'Natural Expansion', 2, 'uncommon', 'Gain 4 temporary Essence.', {
    effects: [{ t: 'essence', n: 4, temp: true }],
  }),
  S('VRD-S007', 'Wildheart Awakening', 3, 'uncommon', 'Target creature gets Trample and +2 Attack until Dusk.', {
    effects: [
      { t: 'buff', atk: 2, target: T.anyCreature(), dur: 'dusk' },
      { t: 'grantKw', kw: [K.trample()], target: T.anyCreature(), dur: 'dusk' },
    ],
  }),
  S('VRD-S008', 'Call of the Pack', 3, 'uncommon', 'Create three 1/1 Beasts.', {
    effects: [{ t: 'token', n: 3, atk: 1, hp: 1, subtypes: ['Beast'], name: 'Beast', token: 'TKN-BEASTCUB' }],
  }),
  S('VRD-S009', 'Roots of the World', 4, 'uncommon', 'Your maximum Essence increases by 1 (up to 12). Create a 1/1 Spirit creature.', {
    effects: [
      { t: 'essenceRamp', n: 1 },
      { ...spiritToken },
    ],
  }),
  S('VRD-S010', 'Ancient Growth', 4, 'uncommon', 'Target creature gets +2/+2 permanently.', {
    effects: [{ t: 'buff', atk: 2, hp: 2, target: T.anyCreature(), dur: 'perm' }],
  }),
  S('VRD-S011', 'Overwhelming Numbers', 5, 'uncommon', 'Your creatures get +1/+1 until Dusk.', {
    effects: [{ t: 'buffOwn', atk: 1, hp: 1, dur: 'dusk' }],
  }),

  // ---------- Rites (4) ----------
  R('VRD-R001', 'Seed of Ages', 3, 'uncommon', 'Dawn countdown 3. When the last counter is removed, create a 5/5 Grown Treant creature.', {
    subtypes: ['Ceremony'],
    rite: countdown('dawn', 3, [{ t: 'token', n: 1, atk: 5, hp: 5, subtypes: ['Plant', 'Titan'], name: 'Grown Treant', token: 'TKN-TREANT' }], 'create a 5/5 Grown Treant creature'),
  }),
  R('VRD-R002', 'Rite of Renewal', 3, 'uncommon', 'Dusk countdown 2. When the last counter is removed, your creatures get +1/+1 permanently.', {
    subtypes: ['Ceremony'],
    rite: countdown('dusk', 2, [{ t: 'buffOwn', atk: 1, hp: 1, dur: 'perm' }], 'your creatures get +1/+1 permanently'),
  }),
  R('VRD-R003', 'The Great Migration', 4, 'rare', 'Dawn countdown 2. When the last counter is removed, create three 2/2 Beasts.', {
    subtypes: ['Ceremony'],
    rite: countdown('dawn', 2, [{ t: 'token', n: 3, atk: 2, hp: 2, subtypes: ['Beast'], name: 'Beast', token: 'TKN-AMBUSH' }], 'create three 2/2 Beasts'),
  }),
  R('VRD-R004', 'Worldroot Awakening', 6, 'rare', 'Dusk countdown 3. When the last counter is removed, your creatures get +2/+2 permanently.', {
    subtypes: ['Ceremony'],
    rite: countdown('dusk', 3, [{ t: 'buffOwn', atk: 2, hp: 2, dur: 'perm' }], 'your creatures get +2/+2 permanently'),
  }),
];
