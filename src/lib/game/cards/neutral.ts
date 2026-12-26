import type { CardDef } from '../types';
import { cardFactory, K, T } from './util';

// ============================================================
// NEUTRAL — 20 cards (The Five Realms core set)
// Colorless travelers, mercenaries and roadside wonders, legal in
// every deck. Neutral offers generic utility but never replaces
// domain strengths: no counters, weak draw, weak healing, weak
// buffs — everything a step below the domain versions.
// 9 creatures / 4 temples / 7 interventions.
// ============================================================

const { C, T: TP, S } = cardFactory('neutral');

export const NEUTRAL_CARDS: CardDef[] = [
  // ---------- Creatures (9) ----------
  C('NEU-C001', 'Borderland Scout', 1, 1, 2, 'common', '', { subtypes: ['Mortal', 'Ranger'] }),
  C('NEU-C002', 'Wayfarer Guide', 2, 2, 3, 'common', '', { subtypes: ['Mortal', 'Ranger'] }),
  C('NEU-C003', 'Caravan Guard', 3, 2, 4, 'common', 'Guard.', { subtypes: ['Mortal', 'Soldier'], kw: [K.guard()] }),
  C('NEU-C004', 'Wandering Bard', 3, 2, 3, 'common', 'When summoned, heal 1.', {
    subtypes: ['Mortal'],
    triggers: [{ event: 'summoned', effects: [{ t: 'heal', n: 1, who: 'self' }], text: 'When summoned, heal 1.' }],
  }),
  C('NEU-C005', 'Hedge Knight', 4, 4, 4, 'common', '', { subtypes: ['Mortal', 'Knight'] }),
  C('NEU-C006', 'Gilded Mercenary', 5, 5, 4, 'uncommon', '', { subtypes: ['Mortal', 'Knight'] }),
  C('NEU-C007', 'Stone Sentinel', 5, 4, 6, 'uncommon', 'Guard.', { subtypes: ['Construct'], kw: [K.guard()] }),
  C('NEU-C008', 'Gilded Champion', 6, 6, 7, 'uncommon', 'Ward 1.', { subtypes: ['Mortal', 'Knight', 'Champion'], kw: [K.ward(1)] }),
  C('NEU-C009', 'Colossus of the Crossroads', 7, 6, 7, 'rare', 'Ward 1.', { subtypes: ['Construct', 'Titan'], kw: [K.ward(1)] }),

  // ---------- Temples (4) ----------
  TP('NEU-T001', 'Crossroads Shrine', 3, 'uncommon', '1 Essence, exhaust: target creature you control gets +1 Attack and Haste until Dusk.', {
    subtypes: ['Shrine'],
    activated: [{
      name: 'Blessing of the Road',
      essence: 1,
      exhaust: true,
      timing: 'any',
      target: T.ownCreature(),
      effects: [
        { t: 'buff', atk: 1, target: T.chosen(), dur: 'dusk' },
        { t: 'grantKw', kw: [K.haste()], target: T.chosen(), dur: 'dusk' },
      ],
      text: '1 Essence, exhaust: target creature you control gets +1 Attack and Haste until Dusk.',
    }],
  }),
  TP('NEU-T002', 'Crossroads Observatory', 3, 'uncommon', 'Once per turn, pay 1 Essence: draw a card, then discard a card.', {
    subtypes: ['Tower'],
    activated: [{
      name: 'Star Charts',
      essence: 1,
      oncePerTurn: true,
      timing: 'any',
      effects: [
        { t: 'draw', n: 1, who: 'self' },
        { t: 'discardChoice', n: 1, who: 'self' },
      ],
      text: 'Once per turn, pay 1 Essence: draw a card, then discard a card.',
    }],
  }),
  TP('NEU-T003', 'Wayside Inn', 3, 'common', 'Once per turn, pay 1 Essence: heal 1.', {
    subtypes: ['Holding'],
    activated: [{
      name: 'A Warm Meal',
      essence: 1,
      oncePerTurn: true,
      timing: 'any',
      effects: [{ t: 'heal', n: 1, who: 'self' }],
      text: 'Once per turn, pay 1 Essence: heal 1.',
    }],
  }),
  TP('NEU-T004', 'Mercenary Outpost', 4, 'uncommon', 'Once per turn, pay 2 Essence: create a 1/1 Spirit creature.', {
    subtypes: ['Holding'],
    activated: [{
      name: 'Hire a Blade',
      essence: 2,
      oncePerTurn: true,
      timing: 'dawn',
      effects: [{ t: 'token', n: 1, atk: 1, hp: 1, subtypes: ['Spirit'], name: 'Spirit', token: 'TKN-SPIRIT' }],
      text: 'Once per turn, pay 2 Essence: create a 1/1 Spirit creature.',
    }],
  }),

  // ---------- Interventions (7) ----------
  S('NEU-S001', 'Roadside Repast', 2, 'common', 'Heal 2.', {
    effects: [{ t: 'heal', n: 2, who: 'self' }],
  }),
  S('NEU-S002', 'Traveler\u2019s Resolve', 2, 'common', 'Target creature gets +0/+2 until Dusk.', {
    effects: [{ t: 'buff', hp: 2, target: T.anyCreature(), dur: 'dusk' }],
  }),
  S('NEU-S003', 'Sharpened Steel', 2, 'common', 'Target creature gets +1/+1 permanently.', {
    effects: [{ t: 'buff', atk: 1, hp: 1, target: T.anyCreature(), dur: 'perm' }],
  }),
  S('NEU-S004', 'Purge the Profane', 3, 'uncommon', 'Destroy target Temple or Rite.', {
    effects: [{ t: 'destroyPerm', target: T.anyPermanent() }],
  }),
  S('NEU-S005', 'Scout the Path', 3, 'common', 'Draw a card.', {
    effects: [{ t: 'draw', n: 1, who: 'self' }],
  }),
  S('NEU-S006', 'Second Wind', 3, 'uncommon', 'Heal 4.', {
    effects: [{ t: 'heal', n: 4, who: 'self' }],
  }),
  S('NEU-S007', 'Fortunate Bargain', 2, 'common', 'Gain 3 temporary Essence.', {
    effects: [{ t: 'essence', n: 3, temp: true }],
  }),
];
