import type { CardDef } from '../types';
import { cardFactory, K, T, countdown } from './util';

// ============================================================
// THE RADIANT ORDER — 40 cards (The Five Realms core set)
// Identity: protection. Healing, Guard, Ward, defensive buffs,
// health bonuses, lifelink, board resilience.
// Forbidden: counterInterventions, ramp, discard, direct damage,
// graveyard recursion, efficient unrestricted creature destruction.
// 21 creatures / 4 temples / 12 interventions / 3 rites.
// ============================================================

const { C, T: TP, S, R } = cardFactory('radiant');

export const RADIANT_CARDS: CardDef[] = [
  // ---------- Creatures (21) ----------
  C('RAD-C001', 'Order Squire', 1, 1, 2, 'common', 'Guard.', { subtypes: ['Mortal', 'Soldier'], kw: [K.guard()] }),
  C('RAD-C002', 'Initiate of the Dawn', 1, 1, 2, 'common', '', { subtypes: ['Mortal', 'Cleric'] }),
  C('RAD-C003', 'Shieldbearer', 2, 1, 4, 'common', 'Guard.', { subtypes: ['Mortal', 'Soldier'], kw: [K.guard()] }),
  C('RAD-C005', 'Sunfield Healer', 2, 1, 3, 'common', 'When summoned, heal 2.', {
    subtypes: ['Mortal', 'Cleric'],
    triggers: [{ event: 'summoned', effects: [{ t: 'heal', n: 2, who: 'self' }], text: 'When summoned, heal 2.' }],
  }),
  C('RAD-C006', 'Radiant Cleric', 3, 2, 3, 'uncommon', 'When summoned, heal 3.', {
    subtypes: ['Mortal', 'Cleric'],
    triggers: [{ event: 'summoned', effects: [{ t: 'heal', n: 3, who: 'self' }], text: 'When summoned, heal 3.' }],
  }),
  C('RAD-C007', 'Lightbound Knight', 3, 3, 3, 'uncommon', 'When this creature blocks, it gets +1/+1 until Dusk.', {
    subtypes: ['Mortal', 'Knight'],
    triggers: [{ event: 'blocked', effects: [{ t: 'buff', atk: 1, hp: 1, target: T.self(), dur: 'dusk' }], text: 'When this creature blocks, it gets +1/+1 until Dusk.' }],
  }),
  C('RAD-C008', 'Golden Lion Knight', 3, 2, 4, 'common', 'Guard.', { subtypes: ['Mortal', 'Knight'], kw: [K.guard()] }),
  C('RAD-C009', 'Dawnlance Cavalier', 4, 4, 3, 'uncommon', 'Vigilance. When this creature deals combat damage to the opposing Champion, heal 2.', {
    subtypes: ['Mortal', 'Knight'],
    kw: [K.vigilance()],
    triggers: [{ event: 'dealtDamageToChampion', effects: [{ t: 'heal', n: 2, who: 'self' }], text: 'When this creature deals combat damage to the opposing Champion, heal 2.' }],
  }),
  C('RAD-C010', 'Aegis Champion', 4, 3, 5, 'uncommon', 'Ward 1.', { subtypes: ['Mortal', 'Knight'], kw: [K.ward(1)] }),
  C('RAD-C011', 'Choir of Light', 4, 3, 3, 'uncommon', 'When summoned, your creatures get +0/+1 permanently.', {
    subtypes: ['Spirit'],
    triggers: [{ event: 'summoned', effects: [{ t: 'buffOwn', hp: 1, dur: 'perm' }], text: 'When summoned, your creatures get +0/+1 permanently.' }],
  }),
  C('RAD-C012', 'Dawnshield Paladin', 4, 2, 6, 'uncommon', 'Ward 1. Guard.', { subtypes: ['Mortal', 'Knight'], kw: [K.ward(1), K.guard()] }),
  C('RAD-C013', 'Templar of the Sacred Oath', 4, 2, 5, 'uncommon', 'Guard. When summoned, heal 2.', {
    subtypes: ['Mortal', 'Knight'],
    kw: [K.guard()],
    triggers: [{ event: 'summoned', effects: [{ t: 'heal', n: 2, who: 'self' }], text: 'When summoned, heal 2.' }],
  }),
  C('RAD-C014', 'Radiant Justiciar', 5, 3, 5, 'uncommon', 'Vigilance, Lifelink.', { subtypes: ['Mortal', 'Knight'], kw: [K.vigilance(), K.lifelink()] }),
  C('RAD-C015', 'Dawnbringer Paladin', 5, 4, 4, 'rare', 'Vigilance. Lifelink. When summoned, heal 2.', {
    subtypes: ['Mortal', 'Knight'],
    kw: [K.vigilance(), K.lifelink()],
    triggers: [{ event: 'summoned', effects: [{ t: 'heal', n: 2, who: 'self' }], text: 'When summoned, heal 2.' }],
  }),
  C('RAD-C016', 'Vanguard of the Order', 5, 4, 5, 'uncommon', 'Guard. Vigilance.', { subtypes: ['Mortal', 'Knight'], kw: [K.guard(), K.vigilance()] }),
  C('RAD-C017', 'Guardian of the Seven Gates', 6, 4, 7, 'uncommon', 'Guard.', { subtypes: ['Mortal', 'Soldier'], kw: [K.guard()] }),
  C('RAD-C018', 'Sunward Avenger', 6, 5, 6, 'rare', 'When this creature blocks, it gets +1 Attack permanently.', {
    subtypes: ['Mortal', 'Knight'],
    triggers: [{ event: 'blocked', effects: [{ t: 'buff', atk: 1, target: T.self(), dur: 'perm' }], text: 'When this creature blocks, it gets +1 Attack permanently.' }],
  }),
  C('RAD-C019', 'Radiant Colossus', 7, 6, 7, 'rare', 'Guard.', { subtypes: ['Construct', 'Titan'], kw: [K.guard()] }),
  C('RAD-C020', 'Sunwing Seraph', 7, 5, 6, 'rare', 'Flying, Lifelink.', { subtypes: ['Spirit', 'Titan'], kw: [K.flying(), K.lifelink()] }),
  C('RAD-C021', 'The Eternal Protector', 8, 5, 9, 'rare', 'Guard, Ward 2.', { subtypes: ['Construct', 'Titan'], kw: [K.guard(), K.ward(2)] }),
  C('RAD-C022', 'Lumen, Avatar of Dawn', 8, 7, 8, 'rare', 'Vigilance. When summoned, heal 5. Light of Dawn — 2 Essence, once per turn: heal 2 and your creatures get +0/+1 until Dusk.', {
    subtypes: ['Spirit', 'Avatar', 'Champion'],
    legendary: true,
    kw: [K.vigilance()],
    triggers: [{ event: 'summoned', effects: [{ t: 'heal', n: 5, who: 'self' }], text: 'When summoned, heal 5.' }],
    activated: [{
      name: 'Light of Dawn',
      essence: 2,
      oncePerTurn: true,
      timing: 'any',
      effects: [
        { t: 'heal', n: 2, who: 'self' },
        { t: 'buffOwn', hp: 1, dur: 'dusk' },
      ],
      text: '2 Essence, once per turn: heal 2 and your creatures get +0/+1 until Dusk.',
    }],
  }),

  // ---------- Temples (4) ----------
  TP('RAD-T001', 'Citadel of the Dawn', 3, 'common', 'Your Creatures get +0/+1.', {
    subtypes: ['Citadel'],
    static: { hp: 1, text: 'Your Creatures get +0/+1.' },
  }),
  TP('RAD-T002', 'Hall of Oaths', 3, 'rare', 'Once per turn, when you summon a creature, it gets +0/+1 permanently and gains Guard until Dusk.', {
    subtypes: ['Hall'],
    triggers: [{
      event: 'allySummoned',
      oncePerTurn: true,
      effects: [
        { t: 'buff', hp: 1, target: T.event(), dur: 'perm' },
        { t: 'grantKw', kw: [K.guard()], target: T.event(), dur: 'dusk' },
      ],
      text: 'Once per turn, when you summon a creature, it gets +0/+1 permanently and gains Guard until Dusk.',
    }],
  }),
  TP('RAD-T003', 'Sanctuary of the Seven Oaths', 5, 'rare', 'Once per turn, when one of your creatures survives combat damage, heal 2.', {
    subtypes: ['Sanctuary'],
    triggers: [{
      event: 'survivedCombat',
      oncePerTurn: true,
      effects: [{ t: 'heal', n: 2, who: 'self' }],
      text: 'Once per turn, when one of your creatures survives combat damage, heal 2.',
    }],
  }),
  TP('RAD-T004', 'Cathedral of the First Light', 6, 'rare', 'Your creatures have +1 Health and Vigilance.', {
    subtypes: ['Cathedral'],
    static: { hp: 1, grantKw: [K.vigilance()], text: 'Your creatures have +1 Health and Vigilance.' },
  }),

  // ---------- Interventions (12) ----------
  S('RAD-S001', 'Gentle Restoration', 1, 'common', 'Heal 3.', {
    effects: [{ t: 'heal', n: 3, who: 'self' }],
  }),
  S('RAD-S002', 'Guardian\u2019s Resolve', 1, 'common', 'Target creature gets +0/+3 until Dusk.', {
    effects: [{ t: 'buff', hp: 3, target: T.anyCreature(), dur: 'dusk' }],
  }),
  S('RAD-S003', 'Blessing of Light', 1, 'common', 'Target creature gets +0/+2 and gains Guard until Dusk.', {
    effects: [
      { t: 'buff', hp: 2, target: T.anyCreature(), dur: 'dusk' },
      { t: 'grantKw', kw: [K.guard()], target: T.anyCreature(), dur: 'dusk' },
    ],
  }),
  S('RAD-S004', 'Righteous Shield', 2, 'uncommon', 'Target creature gains Guard and Ward 1 until Dusk.', {
    effects: [{ t: 'grantKw', kw: [K.guard(), K.ward(1)], target: T.anyCreature(), dur: 'dusk' }],
  }),
  S('RAD-S005', 'Divine Shelter', 2, 'common', 'Target creature gets +0/+3 and Ward 1 until Dusk.', {
    effects: [
      { t: 'buff', hp: 3, target: T.anyCreature(), dur: 'dusk' },
      { t: 'grantKw', kw: [K.ward(1)], target: T.anyCreature(), dur: 'dusk' },
    ],
  }),
  S('RAD-S006', 'Funeral Light', 2, 'uncommon', 'Exile up to 2 creature cards from the opposing player\u2019s Graveyard, then heal 2.', {
    effects: [
      { t: 'exileGraveyard', n: 2, who: 'opp' },
      { t: 'heal', n: 2, who: 'self' },
    ],
  }),
  S('RAD-S007', 'Judgment of Dawn', 3, 'uncommon', 'Destroy target attacking creature.', {
    effects: [{ t: 'destroy', target: T.attacker() }],
  }),
  S('RAD-S008', 'Rallying Hymn', 3, 'common', 'Your creatures get +1/+1 until Dusk.', {
    effects: [{ t: 'buffOwn', atk: 1, hp: 1, dur: 'dusk' }],
  }),
  S('RAD-S009', 'Sacred Renewal', 3, 'uncommon', 'Heal 4 and remove all marked damage from target creature.', {
    effects: [
      { t: 'heal', n: 4, who: 'self' },
      { t: 'cleanDamage', target: T.anyCreature() },
    ],
  }),
  S('RAD-S010', 'Radiant Benediction', 4, 'uncommon', 'Target creature gets +1/+2 and Lifelink until Dusk.', {
    effects: [
      { t: 'buff', atk: 1, hp: 2, target: T.anyCreature(), dur: 'dusk' },
      { t: 'grantKw', kw: [K.lifelink()], target: T.anyCreature(), dur: 'dusk' },
    ],
  }),
  S('RAD-S011', 'Unbroken Formation', 4, 'uncommon', 'Your creatures get +0/+2 until Dusk.', {
    effects: [{ t: 'buffOwn', hp: 2, dur: 'dusk' }],
  }),
  S('RAD-S012', 'Last Stand', 5, 'rare', 'Your creatures cannot be destroyed by damage until Dusk.', {
    effects: [{ t: 'shieldOwn' }],
  }),

  // ---------- Rites (3) ----------
  R('RAD-R001', 'Vigil of the Golden Guard', 3, 'uncommon', 'Dawn countdown 2. When the last counter is removed, your creatures get +0/+2 permanently.', {
    subtypes: ['Vigil'],
    rite: countdown('dawn', 2, [{ t: 'buffOwn', hp: 2, dur: 'perm' }], 'your creatures get +0/+2 permanently'),
  }),
  R('RAD-R002', 'Dawnstar Beacon', 5, 'rare', 'Dawn countdown 3. When the last counter is removed, your creatures get +1/+1 permanently.', {
    subtypes: ['Beacon'],
    rite: countdown('dawn', 3, [{ t: 'buffOwn', atk: 1, hp: 1, dur: 'perm' }], 'your creatures get +1/+1 permanently'),
  }),
  R('RAD-R003', 'The Everlasting Sanctuary', 6, 'rare', 'Dusk countdown 3. When the last counter is removed, heal 8 and your creatures gain Ward 1 until your next Dusk.', {
    subtypes: ['Sanctuary'],
    rite: countdown('dusk', 3, [
      { t: 'heal', n: 8, who: 'self' },
      { t: 'buffOwn', grantKw: [K.ward(1)], dur: 'next-dusk' },
    ], 'heal 8 and your creatures gain Ward 1 until your next Dusk'),
  }),
];
